// Flow: serves the game and relays online rooms over WebSocket.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
// Compressed copies of static files, kept in memory (keyed by path + mtime) so each is compressed once
const ZCACHE = new Map(), COMPRESS = new Set(['.html', '.js', '.json', '.glb', '.css', '.webmanifest', '.svg']);
const { WebSocketServer } = require('ws');

const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.glb': 'model/gltf-binary', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const MAX_ROOM = 8;

// ---- Leaderboard (online match results), stored as JSON on a volume when DATA_DIR is set
const DATA_DIR = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(__dirname, 'data');
const LB_FILE = path.join(DATA_DIR, 'leaderboard.json');
let LB = Object.create(null);
try { const raw = JSON.parse(fs.readFileSync(LB_FILE, 'utf8')); for (const k of Object.keys(raw)) if (/^[a-z0-9]{12,32}$/.test(k)) LB[k] = raw[k]; } catch (e) {}
let lbTimer = null;
function saveLB() { if (lbTimer) return; lbTimer = setTimeout(() => { lbTimer = null; try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(LB_FILE + '.tmp', JSON.stringify(LB)); fs.renameSync(LB_FILE + '.tmp', LB_FILE); } catch (e) { console.error('lb save', e.message); } }, 1000); }
const lastPost = new Map();
function lbTop(me) { return Object.entries(LB).map(([id, e]) => ({ me: id === me, name: e.name, wins: e.wins, matches: e.matches })).sort((a, b) => b.wins - a.wins || (b.wins / Math.max(1, b.matches)) - (a.wins / Math.max(1, a.matches))).slice(0, 25); }
// ---- Player accounts (name + password), profiles synced across devices, friends, ranked rating
const crypto = require('crypto');
const ACC_FILE = path.join(DATA_DIR, 'accounts.json');
let ACC = Object.create(null); // key: lower-case name
try { const raw = JSON.parse(fs.readFileSync(ACC_FILE, 'utf8')); for (const k of Object.keys(raw)) if (/^[a-z0-9_]{3,16}$/.test(k)) ACC[k] = raw[k]; } catch (e) {}
const TOKENS = new Map(); for (const k in ACC) for (const t of ACC[k].tokens || []) TOKENS.set(t, k);
let accTimer = null;
function saveACC() { if (accTimer) return; accTimer = setTimeout(() => { accTimer = null; try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(ACC_FILE + '.tmp', JSON.stringify(ACC)); fs.renameSync(ACC_FILE + '.tmp', ACC_FILE); } catch (e) { console.error('acc save', e.message); } }, 1000); }
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
function cleanProf(p) {
  const o = {}; if (!p || typeof p !== 'object') return o;
  for (const k of ['wins', 'matches', 'kos', 'online', 'xp', 'story', 'combos', 'orbs']) if (Number.isFinite(+p[k])) o[k] = Math.max(0, Math.min(1e7, Math.floor(+p[k])));
  if (p.daily && typeof p.daily === 'object' && typeof p.daily.d === 'string' && p.daily.d.length <= 12) { const pr = {}; if (p.daily.p && typeof p.daily.p === 'object') for (const k of Object.keys(p.daily.p).slice(0, 12)) if (/^[a-z]{1,12}$/.test(k)) pr[k] = Math.max(0, Math.min(999, +p.daily.p[k] || 0)); o.daily = { d: p.daily.d, p: pr, done: Array.isArray(p.daily.done) ? p.daily.done.filter(x => typeof x === 'string').slice(0, 6) : [] }; }
  if (p.mast && typeof p.mast === 'object' && !Array.isArray(p.mast)) { const m = {}; for (const k of Object.keys(p.mast).slice(0, 16)) if (/^[a-z]{1,10}$/.test(k) && Number.isFinite(+p.mast[k])) m[k] = Math.max(0, Math.min(1e7, Math.floor(+p.mast[k]))); o.mast = m; }
  if (p.eq && typeof p.eq === 'object' && !Array.isArray(p.eq)) { const id = v => typeof v === 'string' && /^[a-z0-9-]{1,16}$/.test(v) ? v : undefined, e = { t: Math.max(0, Math.min(9e15, +p.eq.t || 0)), def: id(p.eq.def), ti: id(p.eq.ti), fx: id(p.eq.fx), sk: {} }; if (p.eq.sk && typeof p.eq.sk === 'object') for (const k of Object.keys(p.eq.sk).slice(0, 16)) if (/^[a-z]{1,10}$/.test(k) && id(p.eq.sk[k])) e.sk[k] = p.eq.sk[k]; o.eq = e; }
  return o;
}
function mergeProf(a, b) {
  const o = Object.assign({}, a);
  for (const k of ['wins', 'matches', 'kos', 'online', 'xp', 'story', 'combos', 'orbs']) o[k] = Math.max(a[k] || 0, b[k] || 0);
  if (b.mast) { const m = Object.assign({}, a.mast || {}); for (const k in b.mast) m[k] = Math.max(m[k] || 0, b.mast[k] || 0); o.mast = m; }
  if (b.eq && (b.eq.t || 0) >= ((a.eq && a.eq.t) || 0)) o.eq = b.eq;
  if (b.daily && (!a.daily || b.daily.d > a.daily.d)) o.daily = b.daily;
  else if (b.daily && a.daily && b.daily.d === a.daily.d) { const p = Object.assign({}, a.daily.p); for (const k in b.daily.p) p[k] = Math.max(p[k] || 0, b.daily.p[k]); o.daily = { d: a.daily.d, p, done: [...new Set([...(a.daily.done || []), ...(b.daily.done || [])])] }; }
  return o;
}
const ONLINE = new Map(); // account key -> ws
function acctOf(req) { const h = req.headers.authorization || ''; const t = h.startsWith('Bearer ') ? h.slice(7) : ''; return t && TOKENS.get(t) || null; }
function pub(k) { const a = ACC[k]; return Object.assign({ name: a.name, prof: a.prof || {}, friends: (a.friends || []).filter(f => ACC[f]).map(f => ACC[f].name) }, RK.info(k)); }
function friendList(k) {
  return (ACC[k].friends || []).filter(f => ACC[f]).map(f => { const ws = ONLINE.get(f), room = ws && ws.room && /^tf-[a-z0-9]{1,6}$/.test(ws.room) ? ws.room.slice(3) : null; const xp = (ACC[f].prof || {}).xp || 0; return { name: ACC[f].name, online: !!ws, room, xp, tier: RK.rankFor(f).name }; });
}
// Quick match (casual): rooms the server made
const QM = new Map(); // code -> { members: Set(accountKey|clientId), at }
// Ranked queue, ratings, tiers and seasons
const RK = require('./ranked')({ ACC, saveACC, DATA_DIR, ONLINE, send: (ws, o) => send(ws, o) });
function handleAcct(req, res, u, json, body) {
  const k = acctOf(req);
  if (u === '/api/register' || u === '/api/login') {
    const name = String(body.name || '').trim(), pw = String(body.pass || '');
    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return json(400, { ok: false, err: 'Names are 3 to 16 letters, numbers or _' });
    if (pw.length < 4 || pw.length > 64) return json(400, { ok: false, err: 'Passwords need at least 4 characters' });
    const key = name.toLowerCase();
    if (u === '/api/register') {
      if (ACC[key]) return json(409, { ok: false, err: 'That name is taken' });
      const salt = crypto.randomBytes(12).toString('hex');
      ACC[key] = { name, salt, hash: hashPw(pw, salt), tokens: [], prof: cleanProf(body.prof), rating: 1000, friends: [], created: Date.now() };
    } else {
      const a = ACC[key]; if (!a || hashPw(pw, a.salt) !== a.hash) return json(401, { ok: false, err: 'Wrong name or password' });
      if (body.prof) a.prof = mergeProf(a.prof || {}, cleanProf(body.prof));
    }
    const tok = crypto.randomBytes(18).toString('hex'), a = ACC[key];
    a.tokens = [...(a.tokens || []), tok].slice(-6); TOKENS.set(tok, key);
    saveACC(); return json(200, Object.assign({ ok: true, token: tok }, pub(key)));
  }
  if (!k) return json(401, { ok: false, err: 'Sign in first' });
  if (u === '/api/me') return json(200, Object.assign({ ok: true }, pub(k)));
  if (u === '/api/sync') { ACC[k].prof = mergeProf(ACC[k].prof || {}, cleanProf(body.prof)); saveACC(); return json(200, Object.assign({ ok: true }, pub(k))); }
  if (u === '/api/logout') { const t = (req.headers.authorization || '').slice(7); TOKENS.delete(t); ACC[k].tokens = (ACC[k].tokens || []).filter(x => x !== t); saveACC(); return json(200, { ok: true }); }
  if (u === '/api/friends') return json(200, { ok: true, friends: friendList(k) });
  if (u === '/api/friends/add' || u === '/api/friends/remove') {
    const f = String(body.name || '').trim().toLowerCase();
    if (u.endsWith('add')) { if (!ACC[f]) return json(404, { ok: false, err: 'No player with that name' }); if (f === k) return json(400, { ok: false, err: 'That is you' }); ACC[k].friends = [...new Set([...(ACC[k].friends || []), f])].slice(0, 100); }
    else ACC[k].friends = (ACC[k].friends || []).filter(x => x !== f);
    saveACC(); return json(200, { ok: true, friends: friendList(k) });
  }
  json(404, { ok: false });
}
const QQ = []; // quick match queue of ws
function qmTick() {
  for (let i = QQ.length - 1; i >= 0; i--) if (QQ[i].readyState !== 1 || !QQ[i].qm) QQ.splice(i, 1);
  // two pools: "any size" (6 -> 3v3, 4 -> 2v2, 2 -> 1v1 after a short wait) and "3v3 trios" (6 at once, or after a wait
  // whoever is there plays 3v3 and the host fills the empty spots with bots)
  const now = Date.now(), go = (pool, n, sz) => {
    const grp = pool.slice(0, n); grp.forEach(w => QQ.splice(QQ.indexOf(w), 1));
    const code = 'q' + crypto.randomBytes(3).toString('hex').slice(0, 5);
    QM.set(code, { members: new Set(grp.map(w => w.acct || w.id)), at: now });
    grp.forEach((w, i) => { w.qm = null; send(w, { t: 'qm-go', code, n, sz, host: i === 0, team: i % 2 }); });
  };
  const pool = f => QQ.filter(w => (w.qm.fmt === '3') === f);
  for (let p = pool(true); p.length >= 6; p = pool(true)) go(p, 6, 3);
  { const p = pool(true); if (p.length >= 2 && now - p[0].qm.at > 10000) go(p, p.length, 3); }
  for (let p = pool(false); p.length >= 6; p = pool(false)) go(p, 6, 3);
  { const p = pool(false); if (p.length >= 4 && now - p[0].qm.at > 4000) go(p, 4, 2); }
  { const p = pool(false); if (p.length >= 2 && now - p[0].qm.at > 8000) go(p, 2, 1); }
  for (const w of QQ) if (now - w.qm.at > 30000 && !w.qm.told) { w.qm.told = true; send(w, { t: 'qm-none' }); }
  for (const [c, q] of QM) if (now - q.at > 3 * 3600e3) QM.delete(c);
}
setInterval(qmTick, 1000);
function handleApi(req, res, u) {
  const json = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  if (u === '/api/ranked' && req.method === 'GET') return json(200, RK.board(acctOf(req)));
  if (/^\/api\/(register|login|me|sync|logout|friends(\/add|\/remove)?)$/.test(u)) {
    if (req.method === 'GET') return handleAcct(req, res, u, json, {});
    let body = ''; req.on('data', c => { body += c; if (body.length > 8192) req.destroy(); });
    req.on('end', () => { let d = {}; try { d = JSON.parse(body || '{}') || {}; } catch (e) { return json(400, { ok: false }); } try { handleAcct(req, res, u, json, d); } catch (e) { console.error(e); json(500, { ok: false }); } });
    return;
  }
  if (u === '/api/leaderboard' && req.method === 'GET') { const me = new URL(req.url, 'http://x').searchParams.get('me') || ''; return json(200, lbTop(me)); }
  if (u === '/api/result' && req.method === 'POST') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 1024) req.destroy(); });
    req.on('end', () => {
      let d; try { d = JSON.parse(body); } catch (e) { return json(400, { ok: false }); }
      const id = String(d && d.id || ''); if (!/^[a-z0-9]{12,32}$/.test(id)) return json(400, { ok: false });
      const now = Date.now(); if (now - (lastPost.get(id) || 0) < 20000) return json(429, { ok: false }); lastPost.set(id, now);
      const name = String(d.name || 'Player').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Player';
      const e = LB[id] || (LB[id] = { name, wins: 0, matches: 0 });
      e.name = name; e.matches++; if (d.win === true) e.wins++;
      saveLB();
      json(200, { ok: true });
    });
    return;
  }
  json(404, { ok: false });
}

const srv = http.createServer((req, res) => {
  let u;
  try { u = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end(); }
  if (u === '/demo') { res.writeHead(301, { Location: '/demo/' }); return res.end(); }
  if (u === '/vr') { res.writeHead(301, { Location: '/vr/' }); return res.end(); }
  if (u.endsWith('/')) u += 'index.html';
  if (u === '/health') { res.writeHead(200); return res.end('ok'); }
  if (u.startsWith('/api/')) return handleApi(req, res, u);
  const f = path.normalize(path.join(PUB, u));
  if (!f.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(f), key = f + ':' + st.mtimeMs, etag = '"' + st.size.toString(36) + '-' + Math.floor(st.mtimeMs).toString(36) + '"';
    const head = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' || u === '/sw.js' ? 'no-cache' : /[?&]v=/.test(req.url) ? 'public, max-age=31536000, immutable' : 'public, max-age=86400', ETag: etag, Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end(); }
    const ae = String(req.headers['accept-encoding'] || ''), enc = /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : null;
    const send = (data, ce) => { if (ce) head['Content-Encoding'] = ce; head['Content-Length'] = data.length; res.writeHead(200, head); res.end(req.method === 'HEAD' ? undefined : data); };
    const hit = ZCACHE.get(key);
    if (hit && enc && hit[enc]) return send(hit[enc], enc);
    fs.readFile(f, (err2, data) => {
      if (err2) { res.writeHead(404); return res.end('Not found'); }
      if (!enc || !COMPRESS.has(ext) || data.length < 1024) return send(data, null);
      const z = enc === 'br' ? zlib.brotliCompressSync(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }) : zlib.gzipSync(data, { level: 9 });
      const e = ZCACHE.get(key) || {}; e[enc] = z; ZCACHE.set(key, e);
      send(z, enc);
    });
  });
});

const wss = new WebSocketServer({ server: srv, path: '/ws', maxPayload: 16 * 1024 });
const rooms = new Map();
let nid = 0;
const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
const bcast = (room, except, o) => { if (!room) return; const s = JSON.stringify(o); for (const c of room) if (c !== except && c.readyState === 1) c.send(s); };

function leave(ws) {
  if (!ws.room) return;
  const r = rooms.get(ws.room), name = ws.room;
  ws.room = null;
  RK.left(ws, name);
  if (!r) return;
  r.delete(ws);
  if (!r.size) rooms.delete(name); else bcast(r, null, { t: 'left', peer: ws.id });
}

wss.on('connection', ws => {
  ws.id = (++nid).toString(36) + Math.random().toString(36).slice(2, 7);
  ws.pres = {};
  ws.room = null;
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  send(ws, { t: 'welcome', id: ws.id });
  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && typeof m.room === 'string' && /^[a-z0-9][a-z0-9_.-]{0,47}$/.test(m.room)) {
      leave(ws);
      let r = rooms.get(m.room);
      if (!r) { r = new Set(); rooms.set(m.room, r); }
      if (r.size >= MAX_ROOM) return send(ws, { t: 'full' });
      if (!RK.canJoin(ws, m.room)) { if (!r.size) rooms.delete(m.room); return send(ws, { t: 'deny' }); }
      r.add(ws); ws.room = m.room; ws.pres = {};
      send(ws, { t: 'peers', peers: [...r].map(c => ({ peer: c.id, presence: c.pres })) });
      bcast(r, ws, { t: 'p', peer: ws.id, d: ws.pres });
    } else if (m.t === 'pres' && ws.room && m.d && typeof m.d === 'object' && !Array.isArray(m.d)) {
      for (const k of Object.keys(m.d)) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        if (m.d[k] === null) delete ws.pres[k]; else ws.pres[k] = m.d[k];
      }
      bcast(rooms.get(ws.room), ws, { t: 'p', peer: ws.id, d: ws.pres });
      if (m.d.g !== undefined) RK.watch(ws.room, rooms.get(ws.room));
    } else if (m.t === 'leave') leave(ws);
    else if (m.t === 'hello' && typeof m.token === 'string') { const k = TOKENS.get(m.token); if (k) { ws.acct = k; ONLINE.set(k, ws); } }
    else if (m.t === 'qm') { if (!QQ.includes(ws)) { ws.qm = { at: Date.now(), fmt: m.fmt === '3' ? '3' : 'any' }; QQ.push(ws); } else if (ws.qm) ws.qm.fmt = m.fmt === '3' ? '3' : 'any'; send(ws, { t: 'qm-wait', n: QQ.length }); }
    else if (m.t === 'ping' && typeof m.k === 'number') send(ws, { t: 'pong', k: m.k });
    else if (m.t === 'qmx') { ws.qm = null; const i = QQ.indexOf(ws); if (i >= 0) QQ.splice(i, 1); }
    else if (m.t === 'rq') { ws.qm = null; const i = QQ.indexOf(ws); if (i >= 0) QQ.splice(i, 1); RK.join(ws, String(m.fmt || '')); }
    else if (m.t === 'rqx') RK.leaveQ(ws);
  });
  ws.on('close', () => { leave(ws); if (ws.acct && ONLINE.get(ws.acct) === ws) ONLINE.delete(ws.acct); ws.qm = null; RK.leaveQ(ws); });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    try { ws.ping(); } catch (e) {}
  }
}, 30000);

// On shutdown (every deploy), write any pending saves so recent results aren't lost
function flushAll() {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); if (accTimer) { clearTimeout(accTimer); accTimer = null; fs.writeFileSync(ACC_FILE, JSON.stringify(ACC)); } if (lbTimer) { clearTimeout(lbTimer); lbTimer = null; fs.writeFileSync(LB_FILE, JSON.stringify(LB)); } } catch (e) { console.error('flush', e.message); }
}
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { flushAll(); process.exit(0); });

const PORT = process.env.PORT || 3000;
srv.listen(PORT, () => console.log('Flow on port ' + PORT));
