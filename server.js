// Flow: serves the game and relays online rooms over WebSocket.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
// Compressed copies of static files, kept in memory (keyed by path + mtime) so each is compressed once
const ZCACHE = new Map(), COMPRESS = new Set(['.html', '.js', '.json', '.css', '.webmanifest', '.svg']);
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
function handleApi(req, res, u) {
  const json = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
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
      saveLB(); json(200, { ok: true });
    });
    return;
  }
  json(404, { ok: false });
}

const srv = http.createServer((req, res) => {
  let u;
  try { u = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end(); }
  if (u === '/demo') { res.writeHead(301, { Location: '/demo/' }); return res.end(); }
  if (u.endsWith('/')) u += 'index.html';
  if (u === '/health') { res.writeHead(200); return res.end('ok'); }
  if (u.startsWith('/api/')) return handleApi(req, res, u);
  const f = path.normalize(path.join(PUB, u));
  if (!f.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(f), key = f + ':' + st.mtimeMs, etag = '"' + st.size.toString(36) + '-' + Math.floor(st.mtimeMs).toString(36) + '"';
    const head = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400', ETag: etag, Vary: 'Accept-Encoding' };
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
      r.add(ws); ws.room = m.room; ws.pres = {};
      send(ws, { t: 'peers', peers: [...r].map(c => ({ peer: c.id, presence: c.pres })) });
      bcast(r, ws, { t: 'p', peer: ws.id, d: ws.pres });
    } else if (m.t === 'pres' && ws.room && m.d && typeof m.d === 'object' && !Array.isArray(m.d)) {
      for (const k of Object.keys(m.d)) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        if (m.d[k] === null) delete ws.pres[k]; else ws.pres[k] = m.d[k];
      }
      bcast(rooms.get(ws.room), ws, { t: 'p', peer: ws.id, d: ws.pres });
    } else if (m.t === 'leave') leave(ws);
  });
  ws.on('close', () => leave(ws));
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    try { ws.ping(); } catch (e) {}
  }
}, 30000);

const PORT = process.env.PORT || 3000;
srv.listen(PORT, () => console.log('Flow on port ' + PORT));
