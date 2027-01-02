// Online rooms: joining, lobby, keeping players in sync
// ---------- Online rooms ----------

// Talks to this site's own server at /ws. The interface (join, peers, presence, onPeers, leave) matches the room API the game logic uses.
function wsRoom() {
  return new Promise((res, rej) => {
    if (!/^https?:$/.test(location.protocol)) return rej(new Error('no server'));
    let ws;
    try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); } catch (e) { return rej(e); }
    let myId = null, cur = null;
    const to = setTimeout(() => { try { ws.close(); } catch (e) {} rej(new Error('timeout')); }, 5000);
    const send = o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
    const api = {
      closed: false, send, onQM: null,
      join(name) {
        return new Promise((ok, no) => {
          if (ws.readyState !== 1) return no(new Error('closed'));
          const peers = new Map(), subs = new Set(), mine = {};
          let snap = [], joined = false;
          const mk = (peer, presence) => Object.freeze({ peer, presence: presence || {}, isMe: peer === myId, sameTab: peer === myId });
          const rebuild = () => { snap = Object.freeze([...peers.values()]); };
          const notify = (j, l) => subs.forEach(fn => { try { fn({ peers: snap, joined: j, left: l, updated: [] }); } catch (e) { console.error(e); } });
          const room = {
            name,
            peers: () => snap,
            presence(patch) {
              for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; }
              if (peers.has(myId)) { peers.set(myId, mk(myId, { ...mine })); rebuild(); }
              send({ t: 'pres', d: patch });
              return Promise.resolve();
            },
            onPeers(fn) { subs.add(fn); setTimeout(() => fn({ peers: snap, joined: snap, left: [], updated: [] })); return () => subs.delete(fn); },
            leave() { send({ t: 'leave' }); cur = null; subs.clear(); return Promise.resolve(); },
            _msg(m) {
              if (m.t === 'peers') { peers.clear(); for (const p of m.peers || []) peers.set(p.peer, mk(p.peer, p.peer === myId ? { ...mine } : p.presence)); rebuild(); notify(snap, []); if (!joined) { joined = true; ok(room); } }
              else if (m.t === 'p' && m.peer !== myId) { const isNew = !peers.has(m.peer); peers.set(m.peer, mk(m.peer, m.d)); rebuild(); const pp = peers.get(m.peer); subs.forEach(fn => { try { fn({ peers: snap, joined: isNew ? [pp] : [], left: [], updated: isNew ? [] : [pp] }); } catch (e) { console.error(e); } }); }
              else if (m.t === 'left') { const p = peers.get(m.peer); if (p) { peers.delete(m.peer); rebuild(); notify([], [p]); } }
              else if ((m.t === 'full' || m.t === 'deny') && !joined) { cur = null; no(new Error(m.t)); }
            },
            _closed() { const all = snap.filter(p => p.peer !== myId); peers.clear(); rebuild(); notify([], all); }
          };
          cur = room;
          send({ t: 'join', room: name });
          setTimeout(() => { if (!joined) no(new Error('timeout')); }, 6000);
        });
      }
    };
    ws.onopen = () => { clearTimeout(to); if (ACCT) send({ t: 'hello', token: ACCT.token }); res(api); };
    ws.onerror = () => { clearTimeout(to); rej(new Error('error')); };
    ws.onclose = () => { api.closed = true; if (cur) { const c = cur; cur = null; c._closed(); onNetClosed(); } };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t === 'welcome') myId = m.id; else if (m.t === 'pong') { const r = performance.now() - m.k; if (r >= 0 && r < 5000) NET.rtt = NET.rtt ? NET.rtt * .7 + r * .3 : r; } else if (typeof m.t === 'string' && /^(qm|rq|rk)/.test(m.t)) { (api.onQM || netMsg)(m); } else if (cur) cur._msg(m); };
  });
}
const NET = { room: null, kind: '', r: null, me: null, on: false, host: false, code: '', seq: 0, casts: [], castAt: [], last: {}, mid: '', rid: 0, sendT: 0, joinedAt: 0, rtt: 0, pingT: 0 };
let G = null; // host's match state, shared in presence
let myTeamPick = 0, lobbyQ = 0;
async function ensureRoom() {
  if (NET.room && !NET.room.closed) return NET.room;
  try { NET.room = await wsRoom(); NET.kind = 'ws'; return NET.room; } catch (e) {}
  try { NET.room = window.claude && window.claude.use ? await window.claude.use('room') : null; NET.kind = 'claude'; } catch (e) { NET.room = null; }
  return NET.room;
}
function onNetClosed() {
  if (!NET.on) return;
  NET.r = null; NET.on = false; NET.host = false; G = null;
  if (state !== 'menu') toMenu();
  feed('Lost connection to the room');
  showPanels(); $('onnote').textContent = 'The connection dropped. Create or join a room to play again.';
}
function netCast(f, i, o, d, mods) {
  if (!NET.on || !f.auth) return;
  NET.casts.push([++NET.seq, f.id, i, r2(o.x), r2(o.y), r2(o.z), r2(d.x), r2(d.y), r2(d.z), mods | 0]);
  NET.castAt.push(performance.now()); if (NET.casts.length > 8) { NET.casts.shift(); NET.castAt.shift(); }
}
function netPeers() { return NET.r ? NET.r.peers().filter(p => p.presence && typeof p.presence.n === 'string') : []; }
function hostPeer() { const ps = netPeers().slice().sort((a, b) => ((a.presence.j || 0) - (b.presence.j || 0)) || (a.peer < b.peer ? -1 : 1)); return ps[0] || null; }
function lobbyPresence() { if (NET.r) { NET.r.presence({ n: (($('nick').value || 'Player').trim() || 'Player').slice(0, 16), el: sel[0], t: myTeamPick, j: NET.joinedAt, sk: mySkin(), ti: myTitle(), fx: myFx(), rk: ACCT && ACCT.tier ? String(ACCT.tier).slice(0, 16) : null }).catch(() => {}); setTimeout(renderLobby, 50); } }
async function joinRoom(code) {
  code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);
  if (!code) { $('onnote').textContent = 'Type the room code your friend gave you.'; return; }
  $('onnote').textContent = 'Joining…';
  const room = await ensureRoom();
  if (!room) { $('onnote').textContent = 'Could not reach the game server. Check your connection and try again.'; return; }
  try { NET.r = await room.join('tf-' + code); } catch (e) { $('onnote').textContent = e && e.message === 'full' ? 'That room is full (8 players).' : e && e.message === 'deny' ? 'That is a ranked match room, so only its players can join.' : 'Could not join that room right now. Try again in a moment.'; return; }
  NET.code = code; NET.on = true; NET.joinedAt = Date.now(); NET.last = {}; NET.mid = ''; NET.rid = 0; NET.casts = []; NET.castAt = []; G = null;
  NET.r.onPeers(ch => {
    const me = ch.peers.find(p => p.isMe && p.sameTab); if (me) NET.me = me.peer;
    if (state === 'menu' && !lobbyQ) lobbyQ = setTimeout(() => { lobbyQ = 0; if (state === 'menu') renderLobby(); }, 200);
    if (state !== 'menu') for (const p of ch.left) { const f = fighters.find(x => x.id === p.peer); if (f && f.alive) { f.alive = false; feed(f.name + ' left'); checkRound(); } }
  });
  try { localStorage.setItem('flow-nick', $('nick').value); } catch (e) {}
  lobbyPresence();
  showPanels();
}
const inRanked = () => !!(NET.on && NET.rkm && NET.rkm.code === NET.code);
const fmtName = n => n >= 6 ? '3v3' : n >= 4 ? '2v2' : '1v1';
function leaveRoom() {
  if (NET.r) NET.r.leave().catch(() => {});
  NET.rkm = null; NET.rkDone = false;
  NET.r = null; NET.on = false; NET.host = false; G = null;
  if (state !== 'menu') toMenu(); else showPanels();
}
function renderLobby() {
  if (!NET.r) return;
  const ps = netPeers(), h = hostPeer();
  NET.host = !!(h && h.isMe && h.sameTab);
  $('roomcode').textContent = NET.code;
  const list = $('plist'); list.innerHTML = '';
  ps.slice().sort((a, b) => (a.presence.t || 0) - (b.presence.t || 0)).forEach(p => {
    const d = document.createElement('div'); const t = p.presence.t ? 1 : 0;
    d.style.setProperty('--c', TEAMCSS[t]);
    const nm = document.createElement('b'); nm.textContent = String(p.presence.n).slice(0, 16) + (p.isMe && p.sameTab ? ' (you)' : '');
    const em = document.createElement('em'); em.textContent = (ELS[p.presence.el] ? ELS[p.presence.el].name : '?') + ' · ' + (t ? 'Red' : 'Blue') + (typeof p.presence.rk === 'string' && p.presence.rk ? ' · ' + p.presence.rk.slice(0, 16) : '') + (h && p.peer === h.peer ? ' · host' : '') + (tiId(p.presence.ti) && p.presence.ti !== 'newcomer' ? ' · ' + titleName(p.presence.ti) : '');
    d.append(nm, em); list.append(d);
  });
  const rkd = inRanked();
  $('start').classList.toggle('hide', !NET.host || rkd);
  for (const id of ['team0', 'team1', 'invite']) $(id).classList.toggle('hide', rkd);
  if (rkd) { $('lobnote').textContent = `Ranked ${fmtName(NET.rkm.n)}: the match starts when everyone is here. Leaving once it starts counts as a loss.`; return; }
  if (!/progress/.test($('lobnote').textContent) || NET.host) $('lobnote').textContent = NET.host ? `You are the host. Empty spots get bots so each team has ${Math.max(1, Math.min(3, +$('osize').value || 2))}.` : 'Waiting for the host to start the match.';
}
function hostStart() {
  const ps = netPeers();
  const ro = ps.map(p => ({ id: p.peer, n: String(p.presence.n).slice(0, 16), el: ELS[p.presence.el] ? p.presence.el : 'earth', t: p.presence.t ? 1 : 0, sk: typeof p.presence.sk === 'string' ? p.presence.sk.slice(0, 12) : 'team', ti: tiId(p.presence.ti), fx: fxId(p.presence.fx) }));
  const size = Math.max(Math.max(1, Math.min(3, +$('osize').value || 2)), ...[0, 1].map(t => ro.filter(e => e.t === t).length));
  const nm = botNamer(); let k = 0;
  for (const t of [0, 1]) while (ro.filter(e => e.t === t).length < size) { const el = ELK[Math.floor(Math.random() * ELK.length)]; ro.push({ id: 'bot' + k, n: nm(el), el, t, b: 1 }); k++; }
  diff = +$('diff').value;
  G = { mid: Math.random().toString(36).slice(2, 8), rid: 1, ph: 'ready', sc: [0, 0], w: -1, ro, map: pickMap($('omap').value) };
}
function fState(f) { return [r2(f.pos.x), r2(f.pos.y), r2(f.pos.z), r2(f.yaw), Math.round(f.hp), f.alive ? 1 : 0, (f.slow > 0 ? 1 : 0) | (f.burn > 0 ? 2 : 0) | (f.root > 0 ? 4 : 0) | (f.blocking ? 8 : 0) | (f.slideT > 0 ? 16 : 0) | (f.vanish > 0 ? 32 : 0) | (f.trav ? 64 : 0) | (f.root > 0 ? ({ vine: 128, sandr: 256, stun: 384 }[f.rootK] || 0) : 0) | (f.splatT > .15 && f._spD ? 512 | ((Math.round(Math.atan2(f._spD.x, f._spD.z) / (Math.PI / 4)) & 7) << 10) : 0) | ((f.charging || 0) > .05 ? 8192 : 0) | ((f.charging || 0) > 1.05 ? 16384 : 0) | ((f._trS || 0) > .5 ? 32768 : 0), Math.round(f.mash || 0)]; }
const _nv = new V3(), _np = new V3();
// half the round trip, plus a little for the 15-20 Hz update gap: how far ahead remote fighters and their attacks get predicted
function netLead() { return Math.min(.15, (NET.rtt || 80) / 2000 + .03); }
function applyState(f, s) {
  if (!Array.isArray(s) || s.length < 7) return;
  if (!f.net) f.net = { p: f.pos.clone(), yaw: 0, v: new V3(), t: 0, s: null };
  f.mashNet = +s[7] || 0; f.travNet = !!(s[6] & 64);
  const n = f.net;
  if (n.s !== s) {
    // a fresh update: estimate the fighter's velocity so we can predict where they are now, not where they were
    const now = performance.now(), nx = +s[0] || 0, ny = +s[1] || 0, nz = +s[2] || 0;
    if (n.t && n.s) { const dts = (now - n.t) / 1000; if (dts > .02) { const vx = (nx - n.p.x) / dts, vy = (ny - n.p.y) / dts, vz = (nz - n.p.z) / dts; if (vx * vx + vz * vz > 900) n.v.set(0, 0, 0); else n.v.lerp(_nv.set(vx, vy, vz), .65); } }
    n.s = s; n.t = now; n.p.set(nx, ny, nz); n.yaw = +s[3] || 0;
  }
  if (state !== 'play') return;
  const wasAlive = f.alive;
  f.hp = Math.max(0, Math.min(100, +s[4] || 0));
  f.alive = !!s[5];
  if (wasAlive && !f.alive) { feed(f.name + ' is down'); checkRound(); }
  if (s[6] & 1) f.slow = Math.max(f.slow, .2);
  if (s[6] & 2) f.burn = Math.max(f.burn, .2);
  f.root = s[6] & 4 ? Math.max(f.root, .2) : Math.min(f.root, 0); if (s[6] & 4) f.rootK = ['ice', 'vine', 'sandr', 'stun'][(s[6] >> 7) & 3]; /* online, everyone sees the same hold on a fighter: ice, vines, sand or a plain stun */
  const bl = !!(s[6] & 8); if (bl && !f.blocking) f.blockStart = GT.value; f.blocking = bl;
  if (s[6] & 16) f.slideT = Math.max(f.slideT, .15);
  f.vanish = s[6] & 32 ? Math.max(f.vanish || 0, .2) : 0;
  { const sp = !!(s[6] & 512); if (sp && !f._spNet) { const a = ((s[6] >> 10) & 7) * Math.PI / 4; f._spD = (f._spD || new V3()).set(Math.sin(a), 0, Math.cos(a)); f.splatT = Math.max(f.splatT || 0, .8); } f._spNet = sp; } /* online, everyone sees a fighter splatted flat against the wall they hit */
  if (f.kind !== 'local') f._trNet = !!(s[6] & 32768); /* online, the other players' flips, air dashes and dashes stream their motion trails too */
  if (f.kind !== 'local') f.charging = s[6] & 16384 ? 1.2 : s[6] & 8192 ? .6 : 0; /* and a fighter coiled up charging a heavy, trembling at full charge */
}
function netTick(dt) {
  if (!NET.on || !NET.r) return;
  const ps = netPeers(), h = hostPeer();
  const wasHost = NET.host;
  NET.host = !!(h && h.isMe && h.sameTab);
  if (!NET.host) {
    const g = h && h.presence.g;
    if (g && typeof g === 'object') followG(g);
  } else {
    if (!wasHost && state !== 'menu') { G = { mid: NET.mid, ph: 'lobby', rid: NET.rid, sc: score, ro: [] }; toMenu(); }
    if (G && G.ph !== 'lobby' && G.mid !== NET.mid) { NET.mid = G.mid; NET.rid = G.rid; NET.last = {}; score = [0, 0]; setMap(G.map); buildFromRoster(G.ro); startRound(); }
  }
  for (const p of ps) {
    if (p.isMe && p.sameTab) continue;
    const pr = p.presence;
    if (pr.m !== NET.mid || !NET.mid) continue;
    const f = fighters.find(x => x.id === p.peer && x.kind === 'puppet');
    if (f && pr.s) applyState(f, pr.s);
    const fromHost = h && p.peer === h.peer;
    if (fromHost && Array.isArray(pr.b)) for (const bs of pr.b) { const bf = Array.isArray(bs) && fighters.find(x => x.id === bs[0] && x.kind === 'puppet'); if (bf) applyState(bf, bs.slice(1)); }
    if (Array.isArray(pr.c)) {
      const last = NET.last[p.peer] || 0; let mx = last;
      for (const c of pr.c) {
        if (!Array.isArray(c) || !(c[0] > last)) continue;
        mx = Math.max(mx, c[0]);
        const of = fighters.find(x => x.id === c[1]);
        if (!of || of.auth || !of.alive) continue;
        if (!(c[1] === p.peer || (fromHost && String(c[1]).startsWith('bot')))) continue;
        const i = c[2] | 0; if (i < 0 || i > 13) continue;
        const aim = new V3(+c[6] || 0, +c[7] || 0, +c[8] || 0); if (aim.lengthSq() < 1e-6) continue;
        const np0 = projs.length;
        of.cast(i, aim.normalize(), new V3(+c[3] || 0, +c[4] || 0, +c[5] || 0), (c[9] | 0) & 63);
        // this cast happened a moment ago on their screen: move its projectiles forward to where they are there now
        { const ld = netLead(); for (let q = np0; q < projs.length; q++) { const pj = projs[q]; if (pj.rise > 0 || pj.o !== of) continue; pj.pos.addScaledVector(pj.vel, ld); if (pj.a.grav) { pj.vel.y -= pj.a.grav * ld; pj.pos.y -= pj.a.grav * ld * ld * .5; } pj.life -= ld; pj.t += ld; pj.m.position.copy(pj.pos); } }
      }
      NET.last[p.peer] = mx;
    }
  }
  NET.sendT -= dt;
  if (NET.sendT <= 0) {
    NET.sendT = state === 'play' ? 1 / 20 : 1 / 12;
    NET.pingT -= 1; if (NET.pingT <= 0 && NET.kind === 'ws' && NET.room && NET.room.send) { NET.pingT = 40; NET.room.send({ t: 'ping', k: performance.now() }); }
    const me = fighters.find(f => f.kind === 'local');
    // casts are resent for 1.5s (covers lost or late updates), then dropped from the payload
    { const tn = performance.now(); while (NET.castAt.length && tn - NET.castAt[0] > 1500) { NET.castAt.shift(); NET.casts.shift(); } }
    const pr = { m: NET.mid || null, rd: state === 'ready' && locals.length && locals.every(L => L.ready) ? NET.mid : null, c: NET.casts.slice(), s: me && state !== 'menu' ? fState(me) : null };
    if (NET.host && G) { pr.g = G; pr.b = fighters.filter(f => f.kind === 'bot').map(f => [f.id, ...fState(f)]); } else { pr.g = null; pr.b = null; }
    NET.r.presence(pr).catch(() => {});
  }
}
let GF = null;
function followG(g) {
  GF = g;
  if (g.ph === 'lobby') { if (state !== 'menu') toMenu(); return; }
  if (!Array.isArray(g.ro)) return;
  if (g.mid !== NET.mid) {
    if (!g.ro.some(e => e && e.id === NET.me)) { if (state === 'menu') $('lobnote').textContent = 'A match is in progress. You will be in the next one.'; return; }
    NET.mid = g.mid; NET.rid = -1; NET.last = {}; setMap(typeof g.map === 'string' && MAPS[g.map] ? g.map : 'temple'); buildFromRoster(g.ro.filter(e => e && typeof e === 'object').map(e => ({ id: String(e.id), n: String(e.n).slice(0, 16), el: e.el, t: e.t ? 1 : 0, b: e.b ? 1 : 0, sk: typeof e.sk === 'string' ? e.sk.slice(0, 12) : 'team', ti: tiId(e.ti), fx: fxId(e.fx) })));
  }
  if (state === 'ready' && g.ph !== 'ready' && g.rid === NET.rid) leaveReady();
  if (g.rid !== NET.rid) { READYQ = g.ph === 'ready'; WXNET = typeof g.wx === 'string' ? g.wx : null; NET.rid = g.rid; score = Array.isArray(g.sc) ? g.sc.slice(0, 2).map(x => x | 0) : [0, 0]; startRound(); }
  if ((g.ph === 'between' || g.ph === 'over') && (state === 'play' || state === 'count')) {
    score = Array.isArray(g.sc) ? g.sc.slice(0, 2).map(x => x | 0) : score; updatePips(); state = 'between'; lastWin = g.w === 0 || g.w === 1 ? g.w : -1;
    banner(roundText(g.w, g.ph === 'over'), `${score[0]} – ${score[1]}`);
    onRoundEnd(lastWin);
    if (g.ph === 'over') recordMatch(g.w);
  }
}
function hostAdvance() {
  if (state === 'over') { G = { mid: NET.mid, ph: 'lobby', rid: NET.rid, sc: score, ro: [] }; toMenu(); return; }
  G.rid = ++NET.rid; G.ph = 'count'; startRound();
}
