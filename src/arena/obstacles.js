// Putting an arena together for a match
function spawnArena() {
  if (tut) return;
  const stonePerm = !!ROOMS[MAPK]; // arenas with ruined rooms build their cover from the same weathered stone, and the two middle walls get a short return so they read as broken corners of old buildings
  let cs = 0; for (const [x, z, yaw, w, h, d] of (CUR.perm || ARENA_PERM)) { if (stonePerm) walls.push(...coverSet(cs++, x, z, yaw, w, h, d || 1.6)); else walls.push(Object.assign(arenaWall(x, z, yaw, w, h, d || 1.6, ruinMat), { hp: 110, hp0: 110 })); }
  if (stonePerm && !CUR.perm) for (const sg of [-1, 1]) walls.push(...coverSet(cs++, sg * 12.3, sg * 1.9, Math.PI / 2, 3.2, 2.9, 1.2));
  spawnProps(); spawnRooms();
  (CUR.shift || ARENA_SHIFT).forEach(([x, z, yaw, ph]) => { const wl = arenaWall(x, z, yaw, 7, 3.2, 1.1, stoneUp(runeMat.clone())); { const t = ruinTexFor(MAPK); if (t) wl.m.material.map = t; } wl.shift = ph; wl.k = 0; wl.h = -10; wl.m.position.y = -wl.H; runeGlyphs(wl); walls.push(wl); });
  contactAO(); causticsSet();
}
// rising rune walls: instead of the whole wall glowing like a block of green glass, a few carved glyphs on each face hold the light, so it reads as old stone with runes cut into it
const RUNETEX = (() => { const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineCap = 'round'; x.shadowColor = '#fff'; x.shadowBlur = 8; x.lineWidth = 6;
  const C = S / 2; x.beginPath(); x.arc(C, C, 46, 0, Math.PI * 2); x.stroke(); x.lineWidth = 7; x.beginPath(); x.moveTo(C, 26); x.lineTo(C, 102); x.moveTo(C, 50); x.lineTo(C - 22, 34); x.moveTo(C, 50); x.lineTo(C + 22, 34); x.moveTo(C, 78); x.lineTo(C - 20, 94); x.moveTo(C, 70); x.lineTo(C + 24, 86); x.stroke();
  const t = new THREE.CanvasTexture(c); return t; })();
const RUNEPOOL = (() => { const W = 128, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), g = x.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); return new THREE.CanvasTexture(c); })();
function runeGlyphs(wl) { const col = new THREE.Color(CUR.rune || 0xffb050), n = Math.max(2, Math.round(wl.w / 2.6)); wl.runes = [];
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: RUNETEX, color: col, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.position.set((i - (n - 1) / 2) * (wl.w / n), wl.H * (.45 + (i % 2) * .15), side * (wl.d / 2 + .02)); if (side < 0) m.rotation.y = Math.PI; m.rotation.z = R(-.2, .2); wl.m.add(m); wl.runes.push(m); }
  if (!REPLAY) { const gm = new THREE.Mesh(new THREE.PlaneGeometry(wl.w + 2.4, wl.d + 2.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: RUNEPOOL, color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); gm.position.set(wl.p.x, .04, wl.p.z); gm.rotation.y = wl.yaw; scene.add(gm); wl.glowM = gm; } } /* the runes spill a soft pool of their light onto the floor around the wall's foot */
function arenaWallTick(w, dt) {
  if (!w.shift && w.shift !== 0) return;
  const T = 14, ct = state === 'play' ? roundClock : 0, ph = ((ct + w.shift) % T + T) % T;
  const want = state === 'play' && ph > 4 && ph < 11 ? 1 : 0, prevK = w.k;
  w.k += Math.sign(want - w.k) * Math.min(Math.abs(want - w.k), dt / .9);
  w.m.position.y = -w.H * (1 - w.k); w.h = w.k > .15 ? w.H * w.k : -10;
  w.m.material.emissiveIntensity = (want ? .04 : 0) + Math.abs(want - w.k) * .1; if (w.runes) { const gl = (want ? .55 + Math.sin(GT.value * 2.4 + w.shift) * .15 : .15) + Math.abs(want - w.k) * .6; for (const r of w.runes) r.material.opacity = Math.min(1, gl); if (w.glowM) w.glowM.material.opacity = Math.min(.5, gl * .35) * Math.max(.15, w.k); } /* the stone itself only warms faintly; the light lives in the carved runes, which flare as the wall grinds up or down */
  if (w.k !== prevK && Math.random() < dt * 20) { const s2 = Math.cos(w.yaw), c2 = Math.sin(w.yaw), off = R(-w.w / 2, w.w / 2); dust.emit(new V3(w.p.x + off * s2, .2, w.p.z - off * c2), rv(2, 2), COL.dirt2, R(.6, 1.2), .7, 0, .6, 2); }
  if (w.k !== prevK && !REPLAY && Math.random() < dt * (FXK < .6 ? 8 : 16)) { const s2 = Math.cos(w.yaw), c2 = Math.sin(w.yaw), off = R(-w.w / 2, w.w / 2), side = Math.random() < .5 ? 1 : -1, top = Math.max(.1, w.m.position.y + w.H); dust.emit(new V3(w.p.x + off * s2 + c2 * side * (w.d / 2 + .05), top, w.p.z - off * c2 + s2 * side * (w.d / 2 + .05)), new V3(c2 * side * R(.5, 1.5), R(.5, 1.5), s2 * side * R(.5, 1.5)), COL.stone, R(.07, .14), R(.6, .9), 16, 1, 0); } /* grit and small stones tumble off the top edge as the wall grinds up or sinks away */
  if ((prevK === 0 && w.k > 0) || (prevK === 1 && w.k < 1)) { sfxWall(w.p); shakeAt(w.p, .25, 10); }
  if (!REPLAY && ((prevK < 1 && w.k >= 1) || (prevK > 0 && w.k <= 0))) { const s2 = Math.cos(w.yaw), c2 = Math.sin(w.yaw), n = FXK < .6 ? 10 : 22; for (let i = 0; i < n; i++) { const off = (i / (n - 1) - .5) * w.w, side = i % 2 ? 1 : -1; dust.emit(new V3(w.p.x + off * s2 + c2 * side * (w.d / 2 + .1), .1, w.p.z - off * c2 + s2 * side * (w.d / 2 + .1)), new V3(c2 * side * R(1.5, 3), R(.3, 1), s2 * side * R(1.5, 3)), COL.dirt2, R(.35, .6), R(.5, .8), 1, .55, 1.5); } } /* when a rune wall locks into place at full height, or sinks flush with the floor, a puff of dust rolls out along both sides of its base */
}
function inWall(w, p, r) {
  if (p.y > w.h + r) return false;
  const c = Math.cos(w.yaw), s = Math.sin(w.yaw), dx = p.x - w.p.x, dz = p.z - w.p.z;
  return Math.abs(dx * c - dz * s) < w.w / 2 + r && Math.abs(dx * s + dz * c) < w.d / 2 + r;
}
