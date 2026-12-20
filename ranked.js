// Ranked play: a separate queue for signed-in players, Elo-style ratings with tiers and divisions,
// four-week seasons with a soft reset, and results the server settles from the match host's state.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const S0 = Date.UTC(2026, 11, 20), SLEN = 28 * 864e5; // Season 1 starts 20 Dec 2026; each season lasts 4 weeks
const PLACE = 5; // placement matches before a rank shows
const BANDS = [['Bronze', 0], ['Silver', 1100], ['Gold', 1250], ['Platinum', 1400], ['Diamond', 1550], ['Master', 1700]];
const DIVS = ['III', 'II', 'I'];
const MIN_MATCH_MS = 40000; // a real best-of-five takes longer than this
const seasonNow = (t = Date.now()) => Math.max(1, Math.floor((t - S0) / SLEN) + 1);
const seasonEnd = s => S0 + s * SLEN;
const seasonName = s => s === 0 ? 'Preseason' : 'Season ' + s;

function rankOf(r, games) {
  r = Math.round(r || 0);
  if (games < PLACE) return { tier: 'Unranked', div: '', name: 'Unranked', key: 'none', place: games, of: PLACE };
  let i = BANDS.length - 1; while (i > 0 && r < BANDS[i][1]) i--;
  const tier = BANDS[i][0];
  if (tier === 'Master') return { tier, div: '', name: 'Master', key: 'master', lo: 1700, hi: null, next: null };
  const base = i === 0 ? 950 : BANDS[i][1], d = r < base + 50 ? 0 : r < base + 100 ? 1 : 2;
  const hi = d === 2 ? BANDS[i + 1][1] : base + (d + 1) * 50;
  const next = d < 2 ? tier + ' ' + DIVS[d + 1] : BANDS[i + 1][0] === 'Master' ? 'Master' : BANDS[i + 1][0] + ' III';
  return { tier, div: DIVS[d], name: tier + ' ' + DIVS[d], key: tier.toLowerCase(), lo: base + d * 50, hi, next };
}
const rankIdx = rk => rk.key === 'none' ? -1 : rk.key === 'master' ? 99 : BANDS.findIndex(b => b[0] === rk.tier) * 3 + DIVS.indexOf(rk.div);

module.exports = function ranked({ ACC, saveACC, DATA_DIR, send, ONLINE }) {
  const META_FILE = path.join(DATA_DIR, 'ranked.json');
  let META = { season: 0, past: [] };
  try { const m = JSON.parse(fs.readFileSync(META_FILE, 'utf8')); if (m && Number.isFinite(m.season)) META = { season: m.season, past: Array.isArray(m.past) ? m.past.slice(-12) : [] }; } catch (e) {}
  const saveMeta = () => { try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(META_FILE + '.tmp', JSON.stringify(META)); fs.renameSync(META_FILE + '.tmp', META_FILE); } catch (e) { console.error('ranked save', e.message); } };
  const games = a => (a.rw || 0) + (a.rl || 0);
  const rating = a => Math.round(Number.isFinite(a.rating) ? a.rating : 1000);
  const rankFor = a => rankOf(rating(a), META.season === 0 ? 99 : games(a));

  function topList(meKey, n) {
    const all = Object.entries(ACC).filter(([, a]) => games(a) > 0).map(([key, a]) => {
      const g = games(a), rk = rankFor(a);
      return { key, me: key === meKey, name: a.name, rating: rating(a), placed: rk.key !== 'none', rk, wins: a.rw || 0, losses: a.rl || 0 };
    }).sort((x, y) => (y.placed - x.placed) || (y.rating - x.rating) || (y.wins - x.wins));
    all.forEach((e, i) => { e.pos = i + 1; });
    return all;
  }

  // Season rollover: archive everyone's result, keep the top 10, then pull ratings halfway back to 1000
  function rollover() {
    const cur = seasonNow();
    if (META.season === cur) return;
    const top = topList(null).slice(0, 10).map(e => ({ name: e.name, rating: e.rating, tier: e.rk.name, key: e.rk.key }));
    if (top.length) META.past.push({ s: META.season, top });
    META.past = META.past.slice(-12);
    for (const k in ACC) {
      const a = ACC[k], g = games(a), r = rating(a);
      if (g > 0) a.hist = [...(a.hist || []), { s: META.season, r, t: rankFor(a).name, k: rankFor(a).key, peak: Math.max(a.peak || 0, r), w: a.rw || 0, l: a.rl || 0 }].slice(-8);
      a.rating = Math.round(1000 + (r - 1000) / 2); a.rw = 0; a.rl = 0; a.peak = a.rating; a.season = cur;
    }
    console.log('ranked: started ' + seasonName(cur) + ' (archived ' + seasonName(META.season) + ')');
    META.season = cur; saveMeta(); saveACC();
  }
  rollover();
  setInterval(rollover, 60e3);

  function info(k) {
    const a = ACC[k], rk = rankFor(a);
    return { rating: rating(a), tier: rk.name, rk, rw: a.rw || 0, rl: a.rl || 0, peak: Math.max(a.peak || 0, rating(a)), season: META.season, seasonEnd: seasonEnd(META.season), hist: (a.hist || []).map(h => Object.assign({ n: seasonName(h.s) }, h)) };
  }

  // ---- Queue
  const RQ = [], RM = new Map(); // queue of ws; code -> match
  function join(ws, fmt) {
    if (!ws.acct || !ACC[ws.acct]) return send(ws, { t: 'rq-need' });
    for (let i = RQ.length - 1; i >= 0; i--) if (RQ[i] !== ws && RQ[i].acct === ws.acct) { send(RQ[i], { t: 'rq-moved' }); RQ[i].rq = null; RQ.splice(i, 1); }
    ws.rq = { at: Date.now(), fmt: fmt === '1' || fmt === '2' || fmt === '3' ? fmt : 'any', r: rating(ACC[ws.acct]) };
    if (!RQ.includes(ws)) RQ.push(ws);
    send(ws, Object.assign({ t: 'rq-wait', n: RQ.length }, info(ws.acct)));
  }
  function leaveQ(ws) { ws.rq = null; const i = RQ.indexOf(ws); if (i >= 0) RQ.splice(i, 1); }
  const waitS = w => (Date.now() - w.rq.at) / 1000;
  const range = w => waitS(w) >= 60 ? Infinity : 100 + waitS(w) * 15; // widen the search the longer you wait
  const fits = (p, q) => p.acct !== q.acct && Math.abs(p.rq.r - q.rq.r) <= Math.min(range(p), range(q));
  const can3 = w => w.rq.fmt === '3' || w.rq.fmt === 'any', can2 = w => w.rq.fmt === '2' || w.rq.fmt === 'any', can1 = w => w.rq.fmt === '1' || (w.rq.fmt === 'any' && waitS(w) > 8);
  function go(grp) {
    grp.forEach(leaveQ);
    const n = grp.length, code = 'r' + crypto.randomBytes(3).toString('hex').slice(0, 5);
    let teams;
    if (n === 2) teams = Math.random() < .5 ? [0, 1] : [1, 0];
    else { const s = grp.slice().sort((a, b) => b.rq_r - a.rq_r), snake = n === 6 ? [0, 1, 1, 0, 0, 1] : [0, 1, 1, 0]; teams = grp.map(w => snake[s.indexOf(w)]); } // snake draft by rating so both teams are even
    const members = new Map();
    grp.forEach((w, i) => members.set(w.acct, { team: teams[i], ws: w, r0: rating(ACC[w.acct]) }));
    RM.set(code, { n, members, at: Date.now(), started: null, settled: false, left: new Set() });
    grp.forEach((w, i) => send(w, { t: 'rq-go', code, n, team: teams[i] }));
  }
  function tick() {
    for (let i = RQ.length - 1; i >= 0; i--) if (RQ[i].readyState !== 1 || !RQ[i].rq || !RQ[i].acct) RQ.splice(i, 1);
    RQ.forEach(w => { w.rq_r = w.rq.r; });
    let made = true;
    while (made) {
      made = false;
      for (const p of RQ) {
        if (can3(p)) {
          const c = RQ.filter(q => q !== p && can3(q) && fits(p, q)).sort((a, b) => Math.abs(a.rq.r - p.rq.r) - Math.abs(b.rq.r - p.rq.r)).slice(0, 5);
          if (c.length === 5 && c.every((a, i) => c.every((b, j) => i === j || fits(a, b))) && new Set([p, ...c].map(w => w.acct)).size === 6) { go([p, ...c]); made = true; break; }
        }
        if (can2(p) && (p.rq.fmt === '2' || waitS(p) > 6)) {
          const c = RQ.filter(q => q !== p && can2(q) && fits(p, q)).sort((a, b) => Math.abs(a.rq.r - p.rq.r) - Math.abs(b.rq.r - p.rq.r)).slice(0, 3);
          if (c.length === 3 && c.every((a, i) => c.every((b, j) => i === j || fits(a, b))) && new Set([p, ...c].map(w => w.acct)).size === 4) { go([p, ...c]); made = true; break; }
        }
        if (can1(p)) {
          const q = RQ.filter(q => q !== p && can1(q) && fits(p, q)).sort((a, b) => Math.abs(a.rq.r - p.rq.r) - Math.abs(b.rq.r - p.rq.r))[0];
          if (q) { go([p, q]); made = true; break; }
        }
      }
    }
    for (const w of RQ) if (waitS(w) > 45 && !w.rq.told) { w.rq.told = true; send(w, { t: 'rq-slow' }); }
    const now = Date.now();
    for (const [c, m] of RM) if ((m.settled && now - m.at > 600e3) || now - m.at > 3600e3) RM.delete(c);
  }
  setInterval(tick, 1000);

  // ---- Match tracking
  const codeOf = room => { const x = /^(?:tf|next)-(r[0-9a-f]{5})$/.exec(room || ''); return x && x[1]; };
  function canJoin(ws, room) {
    const m = RM.get(codeOf(room)); if (!m) return true;
    const mem = ws.acct && m.members.get(ws.acct); if (!mem) return false;
    mem.ws = ws; return true;
  }
  function apply(k, m, win) {
    const a = ACC[k], mem = m.members.get(k), before = rankFor(a);
    const opp = [...m.members.values()].filter(x => x.team !== mem.team), mine = [...m.members.values()].filter(x => x.team === mem.team);
    const avg = l => l.reduce((s, x) => s + x.r0, 0) / Math.max(1, l.length);
    const E = 1 / (1 + Math.pow(10, (avg(opp) - avg(mine)) / 400)), K = games(a) < PLACE ? 40 : 24;
    let d = Math.round(K * ((win ? 1 : 0) - E)); if (win && d < 1) d = 1; if (!win && d > -1) d = -1;
    a.rating = Math.max(0, rating(a) + d); if (win) a.rw = (a.rw || 0) + 1; else a.rl = (a.rl || 0) + 1;
    a.peak = Math.max(a.peak || 0, a.rating);
    const after = rankFor(a), ri = rankIdx(after), bi = rankIdx(before);
    return Object.assign({ t: 'rk', delta: d, win, prev: before.name, placed: before.key === 'none' && after.key !== 'none', promo: bi >= 0 && ri > bi, demo: bi >= 0 && ri < bi, games: games(a) }, info(k));
  }
  function tell(k, mem, msg) { const ws = mem.ws && mem.ws.readyState === 1 ? mem.ws : ONLINE.get(k); if (ws) send(ws, msg); }
  function watch(room, set) {
    const code = codeOf(room), m = code && RM.get(code); if (!m || m.settled || !set) return;
    const ps = [...set].filter(c => c.pres && typeof c.pres.n === 'string').sort((a, b) => ((+a.pres.j || 0) - (+b.pres.j || 0)) || (a.id < b.id ? -1 : 1));
    const g = ps[0] && ps[0].pres.g; if (!g || typeof g !== 'object' || !Array.isArray(g.ro)) return;
    if (!m.started && ['ready', 'count', 'play', 'between'].includes(g.ph)) {
      const humans = g.ro.filter(e => e && typeof e === 'object' && !e.b);
      const ok = humans.length === m.members.size && [...m.members.values()].every(mem => set.has(mem.ws) && humans.some(e => e.id === mem.ws.id && (e.t ? 1 : 0) === mem.team));
      if (ok) m.started = { mid: g.mid, at: Date.now() };
    }
    if (g.ph === 'over' && m.started && g.mid === m.started.mid) {
      m.settled = true;
      const w = g.w, sc = Array.isArray(g.sc) ? g.sc.map(x => x | 0) : [];
      const valid = (w === 0 || w === 1) && sc[w] >= 3 && sc[1 - w] < sc[w] && Date.now() - m.started.at >= MIN_MATCH_MS;
      for (const [k, mem] of m.members) {
        if (m.left.has(k) || !ACC[k]) continue;
        tell(k, mem, valid ? apply(k, m, mem.team === w) : Object.assign({ t: 'rk', void: true }, info(k)));
      }
      saveACC();
    }
  }
  // Leaving a ranked match after it starts counts as a loss
  function left(ws, room) {
    const m = RM.get(codeOf(room));
    if (!m || !m.started || m.settled || !ws.acct || !m.members.has(ws.acct) || m.left.has(ws.acct) || !ACC[ws.acct]) return;
    m.left.add(ws.acct);
    const msg = Object.assign(apply(ws.acct, m, false), { left: true });
    saveACC(); tell(ws.acct, m.members.get(ws.acct), msg);
  }

  function board(meKey) {
    const all = topList(meKey), top = all.slice(0, 25).map(({ key, ...e }) => e);
    const me = meKey && all.find(e => e.key === meKey && e.pos > 25);
    const last = META.past[META.past.length - 1];
    return { season: META.season, name: seasonName(META.season), endsAt: seasonEnd(META.season), place: PLACE, top, me: me ? (({ key, ...e }) => e)(me) : null, players: all.length, last: last ? { name: seasonName(last.s), top: last.top.slice(0, 3) } : null };
  }

  return { join, leaveQ, canJoin, watch, left, info, board, rankFor: k => rankFor(ACC[k]) };
};
module.exports.rankOf = rankOf;
module.exports.seasonNow = seasonNow;
