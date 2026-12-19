// Flow: serves the game and relays online rooms over WebSocket.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.glb': 'model/gltf-binary', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const MAX_ROOM = 8;

const srv = http.createServer((req, res) => {
  let u;
  try { u = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end(); }
  if (u === '/demo') { res.writeHead(301, { Location: '/demo/' }); return res.end(); }
  if (u.endsWith('/')) u += 'index.html';
  if (u === '/health') { res.writeHead(200); return res.end('ok'); }
  const f = path.normalize(path.join(PUB, u));
  if (!f.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(f);
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400' });
    res.end(data);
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
