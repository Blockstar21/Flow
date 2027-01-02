// Ruined buildings on the playing field
// ---------- Ruined rooms on the playing field: roofless buildings you can walk into through a doorway, hop through a broken window or climb through a collapsed wall ----------
// a room is laid out in its own frame: front wall (with the doorway) faces local +z, the collapsed wall is on local +x; every solid piece is an ordinary arena wall, so wall slides, wall jumps, ledge grabs, cover and the camera all work on it
const ROOM_LAYOUT = { W: 12, D: 9.5, H: 3.8, T: .9 };
const ROOMS = {};
for (const k of ['temple', 'earth', 'fire', 'water', 'poseidon', 'air', 'metal', 'plant', 'shadow', 'light', 'sand', 'zeus', 'sea', 'thor']) { const st = k === 'poseidon' ? 'water' : k; ROOMS[k] = [{ x: -27, z: -3, yaw: Math.PI / 2, style: st }, { x: 27, z: 3, yaw: -Math.PI / 2, style: st }]; }
function plankTex() { // weathered vertical boards: each plank its own shade, wavy grain, knots and dark gaps between
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
  for (let b = 0; b < 8; b++) { const v = 150 + Math.random() * 60; x.fillStyle = `rgb(${v},${v * .9 | 0},${v * .8 | 0})`; x.fillRect(b * 32, 0, 32, N);
    x.strokeStyle = 'rgba(60,40,25,.35)'; x.lineWidth = 1; for (let k = 0; k < 6; k++) { const o = b * 32 + 3 + k * 5 + Math.random() * 2; x.beginPath(); for (let y = 0; y <= N; y += 8) x.lineTo(o + Math.sin(y * .05 + k + b) * 1.6, y); x.stroke(); }
    if (Math.random() < .6) { x.fillStyle = 'rgba(50,30,18,.6)'; x.beginPath(); x.ellipse(b * 32 + 16, Math.random() * N, 3, 5, 0, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(25,15,8,.9)'; x.fillRect(b * 32, 0, 2, N); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const tpWall = (k, col, tex, sc, o = {}) => PM[k] || (PM[k] = (() => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .8 }, o)); if (tex) { triplanar(m, tex, sc); m.bumpMap = tex; m.bumpScale = o.bump ?? .15; } return m; })());
const ROOM_WALLMAT = { // the walls themselves take each realm's own material; realms not listed use the realm-tinted ruin stone
  water: () => tpWall('roomIce', 0x6aaed6, STONE_T, .16, { roughness: .2, metalness: .15, emissive: 0x0a2a44, emissiveIntensity: .4, bump: .06 }), // clear blue ice with faint frozen-in blocks
  air: () => tpWall('roomMarbleA5', 0xd8ccb4, STONE_T, .32, { roughness: .5, bump: .1 }),
  zeus: () => tpWall('roomMarbleZ2', 0xfcfaff, STONE_T, .22, { roughness: .4, bump: .06 }),
  sea: () => tpWall('roomSeaStone', 0x9ab2ae, STONE_T, .26, { roughness: .7 }),
  metal: () => tpWall('roomRust', 0xb88a66, ruinTexFor('metal'), .13, { roughness: .5, metalness: .55, bump: .1 }),
  thor: () => tpWall('roomTimber', 0x8a6a50, plankTex(), .42, { roughness: .88, bump: .2 }),
  light: () => tpWall('roomPale', 0xf2ead8, STONE_T, .22, { roughness: .5, emissive: 0x30281a, emissiveIntensity: .15 })
};
function roomWall(x, z, yaw, w, h, d, flat, mat) {
  const m = new THREE.Mesh(roomWallGeo(w, h, d, x * .37 + z * .71, flat), mat || (ROOM_WALLMAT[MAPK === 'poseidon' ? 'water' : MAPK] ? ROOM_WALLMAT[MAPK === 'poseidon' ? 'water' : MAPK]() : ruinMat)); m.castShadow = m.receiveShadow = true; m.position.set(x, 0, z); m.rotation.y = yaw; scene.add(m);
  return { m, p: new V3(x, 0, z), yaw, w, h, H: h, d, team: -1, o: null, life: Infinity, t: 0, mat: 'stone', reflect: false, arena: true, room: 1 };
}
function roomToWorld(r, lx, lz) { const c = Math.cos(r.yaw), s = Math.sin(r.yaw); return [r.x + lx * c + lz * s, r.z - lx * s + lz * c]; }
function PYR_G() { if (PYR_G.g) return PYR_G.g; let g0 = new THREE.ConeGeometry(1, 1, 4, 30, false).rotateY(Math.PI / 4).translate(0, .5, 0).toNonIndexed(); const p = g0.attributes.position, n = p.count, col = new Float32Array(n * 3), cA = new THREE.Color(0xd4ac6c).convertSRGBToLinear(), cB = new THREE.Color(0xb48c58).convertSRGBToLinear(), cS = new THREE.Color(0xe2c48a).convertSRGBToLinear(), t = new THREE.Color();
  for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r > 1e-4 && y < .86 && y > .002) { /* the top course stays clean so the gold capstone sits visibly on the point */ const wear = (Math.sin(x * 23.1 + y * 61.7 + z * 11.3) * .5 + .5) * .045 + (Math.sin(y * 188.5) > .6 ? .012 : 0) + (y > .7 && y < .86 ? (Math.sin(x * 9 + z * 7) * .5 + .5) * .05 : 0); p.setX(i, x * (1 - wear)); p.setZ(i, z * (1 - wear)); } }
  for (let i = 0; i < n; i += 3) { const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, course = Math.floor(cy * 30), v = Math.sin(course * 12.9898 + cx * 4.1 + cz * 3.3) * .5 + .5; t.copy(cA).lerp(cB, (course % 2) * .28 + v * .22); if (cy < .08) t.lerp(cS, .55 * (1 - cy / .08)); if (cy > .9) t.lerp(cS, .2); for (let j = 0; j < 3; j++) { col[(i + j) * 3] = t.r; col[(i + j) * 3 + 1] = t.g; col[(i + j) * 3 + 2] = t.b; } }
  g0.setAttribute('color', new THREE.BufferAttribute(col, 3)); g0.computeVertexNormals(); return (PYR_G.g = g0); }
// ---- the realm buildings: every realm stands its own kind of building, walled in tall weathered masses with broken, stepped-down tops, uneven thickness and a framed doorway that reads from the fight camera
const hashf = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
function roomWallGeo(w, h, d, seed, flat, rag = .75, kind) {
  const lq = FXK < .6 || MOBILE ? .6 : 1, sx = Math.max(3, Math.round(w * (kind === 'plank' ? 3 : 2.6) * lq)), sy = Math.max(2, Math.round(h * 2.2 * lq)), g = new THREE.BoxGeometry(w, h, d, sx, sy, flat ? 1 : 2).translate(0, h / 2, 0), q = g.attributes.position, hw = w / 2, hd = d / 2;
  const plank = kind === 'plank', plate = kind === 'plate', mud = kind === 'mud', ice = kind === 'ice';
  const prof = x => plank ? hashf(Math.floor((x + hw) / .34), seed) * .9 + .1 * Math.sin(x * 7)
    : plate ? Math.abs(Math.sin(x * 1.9 + seed)) * .55 + hashf(Math.floor((x + hw) / .5), seed) * .45
    : ice ? Math.abs(Math.sin(x * 4.1 + seed)) * .5 + Math.abs(Math.sin(x * 1.3 + seed * 2)) * .5
    : mud ? (.5 + .5 * Math.sin(x * 1.1 + seed)) * .8 + (.5 + .5 * Math.sin(x * 2.9 + seed)) * .2
    : (.5 + .5 * Math.sin(x * 1.3 + seed)) * (.5 + .5 * Math.sin(x * 3.7 + seed * 2.1)) * .55 + Math.max(0, Math.sin(x * .9 + seed * 3.3) - .5) * 1.1 + Math.abs(Math.sin(x * 9.1 + seed)) * .14;
  const top = x => flat ? h : Math.max(Math.min(h, .45), h - rag * prof(x) - (Math.abs(x) > hw - .6 ? rag * .45 * (1 - (hw - Math.abs(x)) / .6) : 0));
  for (let i = 0; i < q.count; i++) { let x = q.getX(i), y = q.getY(i), z = q.getZ(i); const t = y / h, ty = top(x);
    y = y >= h - 1e-3 ? ty : Math.min(y, ty); // the broken top
    const er = mud ? .45 : .28, edge = Math.max(0, 1 - Math.min(hw - Math.abs(x), ty - y) / er); // worn, rounded arrises
    let zz;
    if (plate) zz = hd + Math.sin(x * 15) * .07; // corrugated sheet
    else zz = hd * (1 + .16 * Math.sin(x * .8 + seed) + .07 * Math.sin(x * 2.3 + seed * 1.7)) - edge * (mud ? .22 : .14) + Math.sin(x * 5.3 + y * 3.1 + seed) * Math.sin(y * 4.7 - x * 2.9) * (plank ? .02 : .055) - Math.max(0, Math.sin(x * 1.9 + y * 1.4 + seed) - .75) * .5 + (t < .1 ? .08 * (1 - t / .1) : 0); // bulging, dented faces that thicken at the foot
    z = Math.sign(z || 1) * Math.max(.06, zz);
    if (!plank && !plate) x += Math.sin(y * 3 + seed + z * 4) * .035;
    q.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return g;
}
function roomKit(r, g, mat) {
  const k = { segs: [], gaps: [], g, mat };
  const col = (lx, lz, yaw, w, h, d, low) => { const [wx, wz] = roomToWorld(r, lx, lz); walls.push({ m: new THREE.Object3D(), p: new V3(wx, 0, wz), yaw: r.yaw + yaw, w, h, H: h, d, team: -1, o: null, life: Infinity, t: 0, mat: 'stone', reflect: false, arena: true, room: 1, low: !!low }); };
  k.collider = col;
  k.add = (lx, lz, yaw, w, h, d, o = {}) => { const rag = o.flat ? 0 : (o.rag ?? .75), y0 = o.y || 0;
    const m = new THREE.Mesh(roomWallGeo(w + (o.flat ? 0 : .14), h, d, lx * .37 + lz * .71 + r.x * .13, o.flat, rag, o.kind), o.mat || mat);
    m.rotation.order = 'YXZ'; m.position.set(lx, y0, lz); m.rotation.y = yaw; if (o.lean) m.rotation.x = o.lean; g.add(m);
    const ch = (o.flat ? h : h - rag * .3) + y0; if (!o.noCol && ch > .05) col(lx, lz, yaw, w, ch, d, o.low ?? (o.flat && ch <= .9));
    k.segs.push({ x: lx, z: lz, yaw, w, h: (o.flat ? h : h - rag * .35) + y0, d, flat: !!o.flat }); return m; };
  k.wall = (x0, z0, x1, z1, h, o = {}) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; return k.add(mx, mz, Math.atan2(-dz, dx), L, h, o.d ?? .9 * (.85 + hashf(mx * 7 + mz * 13, r.x) * .35), o); };
  k.run = (x0, z0, x1, z1, prof, o = {}) => { const tot = prof.reduce((a, p) => a + p[0], 0); let a = 0;
    for (const [len, h] of prof) { const t0 = a / tot, t1 = (a + len) / tot; a += len; const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0, bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
      if (h > 0) k.wall(ax, az, bx, bz, h, o); else k.gaps.push({ x: (ax + bx) / 2, z: (az + bz) / 2, yaw: Math.atan2(-(bz - az), bx - ax), w: Math.hypot(bx - ax, bz - az), door: h < 0 }); } };
  k.poly = (pts, hs, o = {}) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], h = hs[i]; if (h > 0) k.wall(ax, az, bx, bz, h, o); else k.gaps.push({ x: (ax + bx) / 2, z: (az + bz) / 2, yaw: Math.atan2(-(bz - az), bx - ax), w: Math.hypot(bx - ax, bz - az), door: h < 0 }); } };
  k.ring = (cx, cz, rad, a0, a1, n, hs, o = {}) => { const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]); } k.poly(pts, hs, o); };
  k.col = (x, z, rad, h, o = {}) => { const m = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(rad * .88, rad, h, o.seg || 14, Math.max(2, Math.round(h))), o.lump ?? .04), o.mat || mat); m.position.set(x, (o.y || 0) + h / 2, z); if (o.lean) m.rotation.z = o.lean; g.add(m);
    if (o.cap) { const c = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(rad * 1.4, rad * .9, .4, 12), .04), o.mat || mat); c.position.set(x, (o.y || 0) + h + .2, z); g.add(c); const b = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(rad * 1.25, rad * 1.35, .35, 12), .04), o.mat || mat); b.position.set(x, (o.y || 0) + .17, z); g.add(b); }
    if (!o.noCol) col(x, z, 0, rad * 1.6, h + (o.y || 0), rad * 1.6); return m; };
  k.block = (x, z, w, d, h, o = {}) => k.add(x, z, o.yaw || 0, w, h, d, Object.assign({ flat: true }, o));
  k.steps = (x, z, yaw, w, n, rise = .45, run = .7) => { const c = Math.cos(yaw), s = Math.sin(yaw); for (let i = 0; i < n; i++) { const off = (n - 1 - i) * run; k.add(x + s * off, z + c * off, yaw, w, rise * (i + 1), run + .02, { flat: true, low: true }); } };
  k.floorRect = (w, d, col2, tex, x = 0, z = 0) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: col2, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 })); if (tex) f.material.map = tex; f.position.set(x, .025, z); g.add(f); return f; };
  k.floorDisc = (rad, col2, tex, x = 0, z = 0, n = 32) => { const f = new THREE.Mesh(new THREE.CircleGeometry(rad, n).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: col2, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 })); if (tex) f.material.map = tex; f.position.set(x, .025, z); g.add(f); return f; };
  k.tops = (fn, step = .9) => { for (const s of k.segs) { if (s.flat || s.h < 1.5) continue; const n = Math.max(1, Math.floor(s.w / step)), c = Math.cos(s.yaw), sn = Math.sin(s.yaw); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; fn(s.x + t * s.w * c, s.h, s.z - t * s.w * sn, s, t); } } };
  k.faces = (fn, step = 1.2) => { for (const s of k.segs) { if (s.flat || s.h < 1) continue; const n = Math.max(1, Math.floor(s.w / step)), c = Math.cos(s.yaw), sn = Math.sin(s.yaw); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; for (const sd of [-1, 1]) fn(s.x + t * s.w * c + sd * sn * (s.d / 2 + .04), s.z - t * s.w * sn + sd * c * (s.d / 2 + .04), sd * sn, sd * c, s); } } };
  // a doorway that reads at a glance: thick jambs standing proud of the wall, a heavy lintel or arch over the opening and a worn threshold stone
  k.door = (x0, x1, z, h, fm, arch, rot) => { const cx = (x0 + x1) / 2, w = x1 - x0, out = 1, dg = new THREE.Group(); if (rot) { dg.rotation.y = rot.yaw; dg.position.set(rot.x, 0, rot.z); } g.add(dg); { const g = dg;
    if (arch === 'log') { // a timber frame: two rough posts, a heavy lintel log and corner braces
      for (const sx of [x0, x1]) { const j = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.2, .25, h + .3, 9, 5), .06), fm); j.position.set(sx, (h + .3) / 2, z + .2); g.add(j); RS.beam(g, fm, new V3(sx, h - .7, z + .25), new V3(sx + (sx === x0 ? .6 : -.6), h + .1, z + .25), .08); }
      const l = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.24, .26, w + 1.2, 9, 4), .05).rotateZ(Math.PI / 2), fm); l.position.set(cx, h + .2, z + .2); g.add(l);
      const th = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.14, .14, w + .3, 8, 2), .05).rotateZ(Math.PI / 2), fm); th.position.set(cx, .1, z + .2); g.add(th); return; }
    for (const sx of [x0, x1]) { let y = 0, i = 0; while (y < h - .05) { const sh = Math.min(h - y, .5 + hashf(i + sx * 3, z) * .3), st = new THREE.Mesh(lumpy(new THREE.BoxGeometry(.56 + hashf(i, sx) * .16, sh - .04, 1.28 + hashf(i + 9, sx) * .14, 2, 2, 2), .09, 4), fm); st.position.set(sx + (hashf(i + 3, sx) - .5) * .06, y + sh / 2, z); st.rotation.y = (hashf(i + 5, sx) - .5) * .1; g.add(st); y += sh; i++; } } // jambs of big dressed stones stacked one on another
    if (arch) { const a = new THREE.Mesh(lumpy(new THREE.TorusGeometry(w / 2, .3, 8, 20, Math.PI), .05), fm); a.position.set(cx, h, z + .32 * out); g.add(a); const a2 = a.clone(); a2.position.z = z - .32 * out; g.add(a2); const kst = new THREE.Mesh(lumpy(new THREE.DodecahedronGeometry(.34, 1), .1), fm); kst.position.set(cx, h + w / 2 + .1, z); g.add(kst); }
    else { const l = new THREE.Mesh(lumpy(new THREE.BoxGeometry(w + 1.3, .5, 1.4, 8, 2, 2), .08, 4), fm); l.position.set(cx, h + .25, z); l.rotation.z = (hashf(cx, z) - .5) * .06; g.add(l); }
    const th = new THREE.Mesh(lumpy(new THREE.BoxGeometry(w + .2, .1, 1.3, 4, 1, 2), .03), fm); th.position.set(cx, .05, z); g.add(th); } };
  return k;
}
function decoWall(g) { mergeGroup(g); scene.add(g); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return { m: g, p: g.position.clone(), yaw: 0, w: 0, h: -10, H: 0, d: 0, team: -1, o: null, life: Infinity, t: 0, mat: 'air', reflect: false, arena: true, deco: true }; }
const ROOM_STYLE = {};
function solidBox(x, z, yaw, w, h, d) { const m = new THREE.Object3D(); scene.add(m); return { m, p: new V3(x, 0, z), yaw, w, h, H: h, d, team: -1, o: null, life: Infinity, t: 0, mat: 'stone', reflect: false, arena: true, room: 1 }; }
const FIELD_EXTRA = {
  temple() { // a dry fountain in the middle of the plaza (a knee-high basin to vault, a broken statue on its plinth to hide behind) and two toppled columns lying across the flanks
    const st = ruinMat, g = new THREE.Group();
    { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(3.1 + Math.sin(t * Math.PI) * .32 + (t > .5 ? .1 : 0), t * .8)); } pts.push(new THREE.Vector2(2.7, .8), new THREE.Vector2(2.7, .15)); const b = new THREE.Mesh(lumpy(new THREE.LatheGeometry(pts, 40), .03), st); g.add(b);
      const fl = new THREE.Mesh(new THREE.CircleGeometry(2.75, 40).rotateX(-Math.PI / 2), pmat('fountainFloor', { color: 0x6a5c4a, roughness: 1 })); fl.position.y = .12; g.add(fl); }
    { const pl = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.75, .9, 1.4, 12, 3), .05), st); pl.position.y = .7; g.add(pl); const body = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.42, .55, 1.9, 12, 5), .08), st); body.position.y = 2.3; body.rotation.z = .08; g.add(body);
      const sh = new THREE.Mesh(lumpy(new THREE.SphereGeometry(.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), .1), st); sh.position.set(.05, 3.2, 0); sh.rotation.z = -.4; g.add(sh); const hd = new THREE.Mesh(lumpy(new THREE.DodecahedronGeometry(.36, 1), .12), st); hd.position.set(1.6, .45, .9); g.add(hd); }
    walls.push(decoWall(g)); walls.push(solidBox(0, 0, 0, 1.6, 3.3, 1.6));
    for (let i = 0; i < 8; i++) { if (i === 1 || i === 5) continue; const a = i / 8 * Math.PI * 2 + Math.PI / 8; walls.push(solidBox(Math.cos(a) * 3, Math.sin(a) * 3, -a + Math.PI / 2, 2.45, .8, .5)); } // the basin rim, open on two sides
    for (const sg of [-1, 1]) { const x = sg * -9.5, z = sg * 14.5, yaw = .45; const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = yaw;
      const drum = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.58, .58, 5.4, 16, 6), .03), st); drum.rotation.z = Math.PI / 2; drum.position.y = .58; c.add(drum);
      const cap = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.85, .62, .6, 14, 2), .05), st); cap.rotation.z = Math.PI / 2; cap.position.set(3, .78, 0); c.add(cap); const br = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.58, .58, 1.1, 16, 2), .05), st); br.position.set(-3.6, .6, .5); br.rotation.set(Math.PI / 2, .3, .2); c.add(br);
      walls.push(decoWall(c)); walls.push(solidBox(x, z, yaw, 6, 1.15, 1.15)); }
  }
};

// shared bits for the realm rooms
function frondGeo(len, w) { const ge = new THREE.PlaneGeometry(w, len, 4, 10).translate(0, len / 2, 0), q = ge.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), t = y / len; q.setX(i, x * (1 - t * .8) * (.55 + .45 * Math.sin(Math.PI * Math.min(1, t * 1.4))) + Math.sign(x) * .02); q.setZ(i, -t * t * len * .55 - Math.abs(x) * .4); } ge.computeVertexNormals(); return ge; } // a palm frond: narrow at the stalk, broad then tapering to a point, arching down and folded along its spine
const RS = {
  rock(g, mat, x, y, z, r) { const m = new THREE.Mesh(lumpy(new THREE.DodecahedronGeometry(r, FXK < .6 || MOBILE || r < .25 ? 0 : 1), .18), mat); m.position.set(x, y, z); m.rotation.set(R(0, 3), R(0, 3), R(0, 3)); g.add(m); return m; },
  post(g, mat, x, z, h, r = .2, lean = 0) { const m = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(r * .85, r, h, 8, 4), .06), mat); m.position.set(x, h / 2, z); m.rotation.z = lean; g.add(m); return m; },
  beam(g, mat, a, b, r = .14) { const c = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, .5).add(new V3(0, -.08, 0)), b]); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 8, r, 7), mat); g.add(m); return m; },
  rubble(g, mat, n, cx, cz, sp, r0 = .15, r1 = .4) { for (let k = 0; k < n; k++) RS.rock(g, mat, cx + R(-sp, sp), R(.06, .16), cz + R(-sp, sp) * .6, R(r0, r1)); },
  pot(g, mat, x, z, s = 1) { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2((.18 + Math.sin(t * Math.PI) * .2 - (t > .85 ? (t - .85) * .8 : 0)) * s, t * .62 * s)); } const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), mat); m.position.set(x, 0, z); g.add(m); return m; },
  drum(g, mat, x, z, lying) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .95, 16, 1), mat); if (lying) { m.rotation.z = Math.PI / 2; m.position.set(x, .34, z); } else m.position.set(x, .475, z); g.add(m); return m; },
  cols(g, mat, H, r = .55) { const { W, D } = ROOM_LAYOUT; for (const [cx, cz] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2]]) { const c = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(r, r * 1.12, H + .3, 12, 4), .04), mat); c.position.set(cx, (H + .3) / 2, cz); g.add(c); } },
  floor(g, col, tex) { const { W, D } = ROOM_LAYOUT, f = new THREE.Mesh(new THREE.PlaneGeometry(W - .4, D - .4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: col, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 })); if (tex) f.material.map = tex; f.position.y = .025; g.add(f); return f; },
  glowMat: (k, c, i = 1.6) => pmat(k, { color: c, emissive: c, emissiveIntensity: i, roughness: .5 })
};
const ROOM_MAT = {
  temple: () => ruinMat, earth: () => tpWall('roomField', 0x9a8670, STONE_T, .3, { roughness: .92 }), fire: () => tpWall('roomBrick', 0x5a463e, STONE_T, .22, { roughness: .95 }),
  water: () => ROOM_WALLMAT.water(), air: () => tpWall('roomMarbleA4', new THREE.Color(1.02, .95, .84), STONE_T, .32, { roughness: .5, bump: .1 }) /* warm veined marble, so the Air realm's walls stand apart from its white clouds and pale floor */, metal: () => ROOM_WALLMAT.metal(), plant: () => tpWall('roomMossStone', 0x7e8a6a, STONE_T, .26, { roughness: .95 }),
  shadow: () => tpWall('roomCrypt', 0x5e5a66, STONE_T, .24, { roughness: .85 }), light: () => tpWall('roomPaleL', new THREE.Color(1.5, 1.42, 1.25), STONE_T, .22, { roughness: .5, emissive: 0x30281a, emissiveIntensity: .2 }), sand: () => tpWall('roomMud', 0xc89a6a, STONE_T, .14, { roughness: .97, bump: .08 }),
  zeus: () => tpWall('roomMarbleZ3', new THREE.Color(1.5, 1.5, 1.52), STONE_T, .22, { roughness: .4, bump: .06 }), sea: () => ROOM_WALLMAT.sea(), thor: () => ROOM_WALLMAT.thor()
};
const ROOM_BUILD = {
  temple(k, g) { // a sandstone townhouse with two storeys of wall still standing in places: a round arch over the door, a window broken out of the back, the side wall fallen in, a stair-dais in the corner and the sockets of the old upper floor
    const st = k.mat, wood = pmat('roomBeam', { color: 0x5a3e28, roughness: .9 }), hw = 6, hd = 4.75;
    k.floorRect(12.4, 9.9, 0x8c7a62, ruinTexFor(MAPK));
    k.run(-6.45, -hd, 6.45, -hd, [[3.2, 5.3], [1.5, 3.7], [2.2, 1.05], [1.4, 4.1], [4.6, 4.9]]);
    k.run(-hw, -hd + .45, -hw, hd - .45, [[3.1, 5.1], [2.3, 3.0], [3.1, 4.6]]);
    k.run(hw, -hd + .45, hw, hd - .45, [[2.6, 4.3], [1.3, 2.4], [2.7, 0], [2.3, 1.2]]);
    k.run(-6.45, hd, 6.45, hd, [[4.1, 4.9], [2.7, 3.9], [2.4, -1], [1.1, 4.5], [2.6, 3.0]]);
    k.door(.35, 2.75, hd, 2.5, st, true);
    k.block(-hw + 2.2, -hd + 1.7, 3.5, 2.5, 1.8); k.steps(-hw + 2.2, -1.45, 0, 1.7, 3);
    for (const [cx, cz] of [[-hw, -hd], [hw, -hd], [-hw, hd]]) k.col(cx, cz, .62, cx < 0 && cz < 0 ? 5.6 : 4.7, { noCol: true });
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, .9, 6).rotateX(Math.PI / 2), wood); b.position.set(-5 + i * 1.25, 3, -hd + .7); g.add(b); } // beam ends of the fallen upper floor
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, .9, 6).rotateZ(Math.PI / 2), wood); b.position.set(-hw + .7, 3, -3.4 + i * 1.3); g.add(b); }
    RS.beam(g, wood, new V3(3.9, 4.4, -hd + .3), new V3(1.2, .25, -.9), .17); RS.beam(g, wood, new V3(-hw + .4, 3.1, 1.2), new V3(-2.2, .2, 2.6), .15);
    { const d = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.42, .42, .8, 14, 2), .04), st); d.rotation.set(0, .5, Math.PI / 2); d.position.set(-1.2, .42, 2.4); g.add(d); }
    const clay = pmat('roomClay', { color: 0xb86a3a, roughness: .85 }); for (const [x, z, s] of [[4.8, -3.6, 1.1], [4.1, -3.9, .8], [-1.5, -3.8, 1]]) RS.pot(g, clay, x, z, s);
  },
  earth(k, g) { // a miner's hut built against the canyon wall: the back is raw rock with a timbered mine mouth cut into it, fieldstone walls, a timber-framed door, a rock ledge reached by steps and a ladder, and boulders tumbled in where the side fell
    const wood = pmat('roomTimberE', { color: 0x4a3220, roughness: .92 }), rk = ruinMat, cliff = pmat('canyonRock', { color: 0x9a6e4a, roughness: 1, flatShading: true }), hw = 5.5, hd = 4.25;
    k.floorRect(11.4, 8.9, 0x8a6446, ruinTexFor(MAPK));
    for (const [x, z, w, d, h] of [[-4, -hd - .5, 4.8, 2.4, 5.6], [.8, -hd - .7, 4.6, 2.6, 4.4], [5, -hd - .4, 3.8, 2.2, 6]]) { k.collider(x, z, 0, w, h, d); // the canyon wall itself: a fractured rock mass with a broken crest, boulders fallen at its foot
      const m = new THREE.Mesh(lumpy(roomWallGeo(w + .4, h + .5, d + .3, x * 1.7, false, 1.7), .09), cliff); m.position.set(x, 0, z); g.add(m);
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(lumpy(new THREE.DodecahedronGeometry(R(.5, .9), 1), .3, 3), rk); b.scale.set(R(1.2, 1.8), R(.6, .9), 1); b.position.set(x + R(-w, w) * .4, R(.25, .4), z + d / 2 + R(.2, .7)); b.rotation.y = R(0, 3); g.add(b); } }
    { const mx = -4, mz = -hd + .72; RS.post(g, wood, mx - 1, mz, 2.5, .17); RS.post(g, wood, mx + 1, mz, 2.5, .17); RS.beam(g, wood, new V3(mx - 1.3, 2.55, mz), new V3(mx + 1.3, 2.55, mz), .2);
      const v = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.4), pmat('roomVoid', { color: 0x050403, roughness: 1 })); v.position.set(mx, 1.2, mz - .05); g.add(v); const l = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), RS.glowMat('roomLantern', 0xffb050, 2.4)); l.position.set(mx + .9, 2.2, mz + .2); g.add(l); }
    k.run(-hw, -hd + .7, -hw, hd - .45, [[3.2, 3.9], [1.6, 2.3], [3, 3.5]]);
    k.run(hw, -hd + .7, hw, hd - .45, [[2.2, 3.2], [3.6, 0], [1.6, 1.0]]);
    k.run(-5.95, hd, 5.95, hd, [[3.9, 3.6], [1.95, 2.8], [2.6, -1], [3.45, 3.3]]);
    k.door(-.1, 2.5, hd, 2.5, wood, 'log');
    RS.beam(g, wood, new V3(-hw, 3.7, -hd + .9), new V3(-hw, 3.4, hd - .5), .14); RS.post(g, wood, hw, -1.1, 3.4, .16, .08); RS.post(g, wood, hw, 1.9, 2.6, .16, -.2); RS.beam(g, wood, new V3(hw - .1, 3.3, -1.1), new V3(hw + .9, .3, 2.2), .12);
    k.block(3.4, -hd + 2.2, 3.2, 2.2, 1.8, { mat: rk }); k.steps(1.45, -hd + 2.2, -Math.PI / 2, 1.6, 3);
    for (const sx of [4.1, 4.9]) RS.beam(g, wood, new V3(sx, 0, -hd + 3.55), new V3(sx, 1.95, -hd + 3.35), .05); for (let i = 1; i < 5; i++) RS.beam(g, wood, new V3(4.1, i * .4, -hd + 3.55 - i * .04), new V3(4.9, i * .4, -hd + 3.55 - i * .04), .04);
    { const c = new THREE.Group(), iron = pmat('roomIron', { color: 0x4a4440, roughness: .6, metalness: .6, side: THREE.DoubleSide }); const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(new THREE.Vector2(.55 + t * .2, t * .7)); } const bk = new THREE.Mesh(new THREE.LatheGeometry(pts, 8), iron); bk.scale.set(1.3, 1, .9); c.add(bk);
      for (const sx of [-.5, .5]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(.26, .06, 6, 12), iron); wh.position.set(sx, -.1, .7); c.add(wh); } c.rotation.set(0, .7, 1.45); c.position.set(-2.4, .75, 1.6); g.add(c); }
    for (let i = 0; i < 6; i++) RS.rock(g, rk, hw + R(-1.2, 1.4), R(.3, .55), R(-1.4, 1.6), R(.45, .85));
  },
  fire(k, g) { // a burnt-out forge hall built in an L round an open smithy yard: charred brick, a tall round chimney with the furnace still glowing at its foot, a raised hearth, roof timbers fallen in and an anvil out in the yard
    const br = k.mat, ch = pmat('roomChar', { color: 0x221814, roughness: 1 }), em = RS.glowMat('roomEmber', 0xff5a14, 2.2), iron = pmat('roomIron', { color: 0x4a4440, roughness: .6, metalness: .6 }), hw = 6, hd = 4.5;
    k.floorRect(12.4, 4.9, 0x3a2a24, null, 0, -2.05); k.floorRect(8.4, 4.1, 0x3a2a24, null, -2, 2.45);
    k.run(-6.45, -hd, 6.45, -hd, [[4, 4.7], [2.4, 3.1], [3.4, 4.3], [2.65, 3.6]]);
    k.run(-hw, -hd + .45, -hw, hd - .45, [[3.8, 4.2], [1.9, 0], [2.4, 2.7]]);
    k.run(hw, -hd + .45, hw, .4, [[4.45, 3.9]]);
    k.run(6.45, .4, 2, .4, [[1.3, 3.8], [2.6, -1], [.55, 3.8]]);
    k.run(2, .85, 2, hd - .45, [[1.2, 3.6], [1.2, 1.1], [1.25, 3.4]]);
    k.run(-6.45, hd, 2.45, hd, [[3.6, 4.1], [2.4, -1], [2.9, 3.6]]);
    k.door(-2.85, -.45, hd, 2.5, ch, 'log'); k.door(2.55, 5.15, .4, 2.7, ch, 'log');
    k.run(2.45, hd, 6.45, hd, [[1.6, 1.1], [1.2, 0], [1.2, .9]], { d: .6 }); k.run(hw, .85, hw, hd + .2, [[1.9, 1.0], [1.95, 0]], { d: .6 });
    { const cx = 4.4, cz = -3.3, pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(1.3 - t * .4 + (i % 3 === 0 ? .05 : 0), t * 8)); } const c = new THREE.Mesh(lumpy(new THREE.LatheGeometry(pts, 16), .03), br); c.position.set(cx, 0, cz); g.add(c);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, b2 = new THREE.Mesh(lumpy(new THREE.DodecahedronGeometry(.32, 0), .2), br); b2.position.set(cx + Math.cos(a) * .9, 8 + R(-.3, .2), cz + Math.sin(a) * .9); g.add(b2); }
      const mo = new THREE.Mesh(new THREE.CircleGeometry(.65, 16, 0, Math.PI), em); mo.position.set(cx, .05, cz + 1.31); g.add(mo); const mo2 = new THREE.Mesh(new THREE.TorusGeometry(.75, .16, 6, 12, Math.PI), ch); mo2.position.set(cx, .05, cz + 1.33); g.add(mo2); k.collider(cx, cz, 0, 2.5, 8, 2.5); }
    k.block(-3.6, -3.1, 3, 1.8, .9); for (let i = 0; i < 9; i++) { const e = RS.rock(g, i % 2 ? ch : em, -3.6 + R(-1.1, 1.1), .95, -3.1 + R(-.6, .6), R(.15, .28)); e.scale.y = .5; }
    { const h = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.5, 1.5, 1.4, 12, 2, true), .06), pmat('roomIronD', { color: 0x2a2624, roughness: .7, metalness: .5, side: THREE.DoubleSide })); h.position.set(-3.6, 3.3, -3.3); g.add(h); }
    for (const [a, b, r2] of [[new V3(-hw, 4.2, -3.8), new V3(-1.5, .3, -.6), .18], [new V3(hw, 3.9, -1), new V3(1, .25, -2.2), .16], [new V3(-2, 4, -hd), new V3(-3.8, .2, 2.4), .15]]) RS.beam(g, ch, a, b, r2);
    { const an = new THREE.Group(); const b = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.34, .44, .7, 8, 2), .05), ch); b.position.y = .35; an.add(b); const t = new THREE.Mesh(new THREE.CapsuleGeometry(.24, .8, 4, 8), iron); t.rotation.z = Math.PI / 2; t.position.y = .86; an.add(t); an.position.set(4.2, 0, 2.5); an.rotation.y = .4; g.add(an); }
    RS.drum(g, ch, 5.2, 1.6); RS.rubble(g, ch, 8, -hw, 0, 1.4, .2, .45);
  },
  water(k, g) { // a snow-house of clear ice: a round chamber whose dome has fallen in (only its ribs still reach up), a low tunnel entrance under an ice vault, one side caved in under a snow drift, frozen pillars and a snow bench to stand on
    const ice = k.mat, icl = pmat('roomIcicle', { color: 0xdff4ff, roughness: .08, metalness: .1, emissive: 0x3a7aa0, emissiveIntensity: .4 }), snow = pmat('roomSnow', { color: 0xf2f8ff, roughness: .9 }), cz = -.6, R0 = 4.7, n = 12;
    k.floorDisc(R0 + .2, 0x9cc8e0, null, 0, cz);
    k.ring(0, cz, R0, Math.PI / 2 + Math.PI / n, Math.PI / 2 + Math.PI / n + Math.PI * 2, n, [3.4, 4.0, 4.4, 4.8, 5.0, 5.1, 4.7, 1.1, 0, 2.9, 3.5, -1], { kind: 'ice', d: 1.05 });
    for (const sx of [-1.6, 1.6]) k.wall(sx, cz + R0 - .4, sx, cz + R0 + 2.3, 2.6, { kind: 'ice', d: .8, rag: .5 });
    for (let i = 0; i < 4; i++) { const a = new THREE.Mesh(lumpy(new THREE.TorusGeometry(1.6, .28, 6, 14, Math.PI), .08), ice); a.position.set(0, 2.25, cz + R0 + .1 + i * .7); g.add(a); }
    for (let i = 0; i < 5; i++) { const a = Math.PI * (1.05 + i * .22), x0 = Math.cos(a) * (R0 - .2), z0 = cz + Math.sin(a) * (R0 - .2), len = R(.45, .75); const c = new THREE.CatmullRomCurve3([new V3(x0, 4.4, z0), new V3(x0 * (1 - len * .5), 5.6, cz + (z0 - cz) * (1 - len * .5)), new V3(x0 * (1 - len), 6.1, cz + (z0 - cz) * (1 - len))]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, .22, 6), ice)); }
    k.tops((x, y, z) => { if (Math.random() < .4) return; if (Math.random() < .55) { const ic = new THREE.Mesh(new THREE.ConeGeometry(R(.06, .12), R(.4, 1.1), 6), icl); ic.rotation.x = Math.PI; ic.position.set(x + R(-.3, .3), y - .5, z); g.add(ic); } const sn = new THREE.Mesh(lumpy(new THREE.SphereGeometry(R(.4, .6), 9, 6), .15), snow); sn.scale.set(1.2, .3, .8); sn.position.set(x, y - .05, z); g.add(sn); }, .8);
    k.block(-2.3, -3, 2.8, 1.7, .9, { mat: snow }); k.block(-2.3, -1.75, 2.4, .8, .45, { mat: snow });
    for (let i = 0; i < 5; i++) { const sn = new THREE.Mesh(lumpy(new THREE.SphereGeometry(1, 12, 8), .15), snow); sn.scale.set(R(1.2, 1.8), R(.35, .6), 1.1); sn.position.set(R0 + R(-.8, 1.4), 0, cz + R(-1.5, 1)); g.add(sn); }
    for (const [x, z, h] of [[1.8, -2.4, 2.2], [2.6, .8, 1.4], [-3.2, 1.2, 1.8]]) { const p = new THREE.Mesh(new THREE.ConeGeometry(.35, h, 7), icl); p.position.set(x, h / 2, z); g.add(p); }
    RS.drum(g, icl, 2.2, -.4); RS.drum(g, icl, 1.4, 1.2, true);
  },
  air(k, g) { // an open sky pavilion on a raised marble platform: a ring of slender gold-banded columns, a lattice screen across the back, the roof gone but for its gilded beams, one column snapped and one fallen across the floor
    const wh = pmat('roomMarbleW', { color: 0xa89878, roughness: .45 }), gold = pmat('roomGold', { color: 0xd8b050, roughness: .3, metalness: .85 }), silk = pmat('roomSilk', { color: 0x8ac8ff, roughness: .7, side: THREE.DoubleSide }), P = .42;
    k.block(0, 0, 11.8, 9, P, { mat: wh }); k.block(0, -2.3, 4.6, 2.8, P * 2, { mat: wh }); k.floorRect(11.2, 8.4, 0xdcd8d0, null).position.y = P + .02;
    const cols = [[-5.3, -4, 6.4], [-1.8, -4, 6.4], [1.8, -4, 6.4], [5.3, -4, 6.4], [-5.3, 0, 6.4], [-5.3, 4, 6.4], [-1.8, 4, 2.6], [1.8, 4, 6.4], [5.3, 4, 6.4]];
    for (const [x, z, h] of cols) { k.col(x, z, .34, h, { y: P, cap: h > 5, seg: 18, lump: .02, mat: wh }); for (const y of [P + .5, P + h - .3]) if (y < P + h) { const b = new THREE.Mesh(new THREE.TorusGeometry(.36, .05, 6, 16), gold); b.rotation.x = Math.PI / 2; b.position.set(x, y, z); g.add(b); } }
    { const c = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.32, .34, 4.6, 18, 4), .02), wh); c.rotation.set(0, .45, Math.PI / 2); c.position.set(3.4, P + .34, .9); g.add(c); k.collider(3.4, .9, -.45, 4.6, P + .7, .7); for (let i = 0; i < 4; i++) RS.rock(g, wh, 5.3 + R(-.5, .5), P + .1, R(-.5, .5), R(.15, .3)); }
    { const top = P + 6.6; for (const z of [-4, 4]) RS.beam(g, gold, new V3(-5.5, top, z), new V3(z > 0 ? -2.4 : 5.5, top, z), .16); RS.beam(g, gold, new V3(-5.3, top, -4), new V3(-5.3, top, 4), .16); RS.beam(g, gold, new V3(1.8, top, 4), new V3(5.3, top, 4), .16); RS.beam(g, gold, new V3(5.3, top, -4), new V3(5.3, top - .2, -.6), .14); for (const x of [-1.8, 1.8]) RS.beam(g, wh, new V3(x, top + .1, -4), new V3(x, top + .1, x < 0 ? 0 : 4), .12); }
    k.run(-5.8, -4.5, 5.8, -4.5, [[2.6, 4.8], [6.2, 1.5], [2.6, 4.5]], { d: .55, rag: .5, mat: wh });
    for (let i = 0; i < 11; i++) { const x = -2.9 + i * .58; if (i === 7 || i === 8) continue; const b = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 2.6, 5), wh); b.position.set(x, 2.8, -4.5); g.add(b); }
    for (const y of [1.6, 2.7, 3.9]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 5.8, 6).rotateZ(Math.PI / 2), gold); b.position.set(y > 3 ? -1.2 : 0, y, -4.5); b.scale.y = y > 3 ? .6 : 1; g.add(b); }
    k.run(-5.8, -3.6, -5.8, -.5, [[3.1, 3.4]], { d: .55, rag: .6, mat: wh });
    for (const bx of [-3.6, -.2, 3.6]) { const pl = new THREE.PlaneGeometry(1, 2.6, 3, 8), q = pl.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getY(i) * 2.4 + bx) * .16); pl.computeVertexNormals(); const b = new THREE.Mesh(pl, silk); b.position.set(bx, P + 5.2, bx > 0 ? 4 : -4); g.add(b); }
    { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(.25 + Math.pow(t, 1.6) * .75, (1 - t) * 1.3)); } const bell = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), pmat('roomBronze', { color: 0x9a6a38, roughness: .35, metalness: .8, side: THREE.DoubleSide })); bell.rotation.z = 1.9; bell.position.set(-3.4, P * 2 + .6, -2.6); g.add(bell); }
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(lumpy(new THREE.SphereGeometry(R(.6, 1.1), 10, 8), .15), pmat('roomCloud', { color: 0xffffff, roughness: 1, transparent: true, opacity: .8 })); c.scale.y = .4; c.position.set(R(-6, 6), P + .15, R(-4.5, 4.5)); g.add(c); }
  },
  metal(k, g) { // a long rusted factory shed of corrugated sheet on a steel frame: a roller shutter jammed half open over the main door, sheets torn away down one side leaving bare girders, a catwalk up steel stairs, roof trusses and a crane hook on its chain
    const rust = k.mat, st = pmat('roomSteel', { color: 0x6a6e74, roughness: .45, metalness: .8 }), oil = pmat('roomOil', { color: 0x0e0c0a, roughness: .08, metalness: .3 }), hw = 7, hd = 3.75, P = { kind: 'plate', d: .3, rag: .9 };
    k.floorRect(14.4, 7.9, 0x4a4440, ruinTexFor(MAPK));
    k.run(-7, -hd, 7, -hd, [[3.5, 4.9], [3.5, 3.4], [3.5, 4.9], [3.5, 2.7]], P);
    k.run(-hw, -hd, -hw, hd, [[7.5, 4.8]], P);
    k.run(hw, -hd, hw, hd, [[2, 4.0], [3.5, 0], [2, 1.4]], P);
    k.run(-7, hd, 7, hd, [[4.2, 4.7], [3.8, -1], [2.5, 3.8], [1.5, 0], [2, 3.0]], P);
    const ibeam = (x, z, h) => { const gg = new THREE.Group(); for (const dz of [-.16, .16]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.34, h, .05), st); f.position.set(0, h / 2, dz); gg.add(f); } const web = new THREE.Mesh(new THREE.BoxGeometry(.05, h, .32), st); web.position.y = h / 2; gg.add(web); gg.position.set(x, 0, z); g.add(gg); k.collider(x, z, 0, .45, h, .45); };
    for (const x of [-7, -3.5, 0, 3.5, 7]) for (const z of [-hd, hd]) if (!(z > 0 && x === 0)) ibeam(x, z, x === 7 && z < 0 ? 4.4 : 5.4); ibeam(7, -.5, 5.4); ibeam(-2.9, hd, 5.4); ibeam(1.1, hd, 5.4);
    for (const y of [1.5, 3.2]) RS.beam(g, st, new V3(7, y, -hd + .2), new V3(7, y - (y > 2 ? .9 : 0), hd - .2), .07);
    { const sh = new THREE.Mesh(roomWallGeo(3.9, .8, .1, 3, true, 0, 'plate'), st); sh.position.set(-.9, 4.2, hd + .3); sh.rotation.x = .25; g.add(sh); const dr = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 4, 12).rotateZ(Math.PI / 2), st); dr.position.set(-.9, 5.1, hd + .3); g.add(dr); }
    for (const x of [-3.5, 0, 3.5]) { RS.beam(g, st, new V3(x, 5.3, -hd), new V3(x, 5.3, hd), .08); RS.beam(g, st, new V3(x, 5.3, -hd), new V3(x, 6.4, 0), .06); RS.beam(g, st, new V3(x, 6.4, 0), new V3(x, 5.3, hd), .06); }
    RS.beam(g, st, new V3(5.2, 5, -hd), new V3(3.6, .3, .6), .09); RS.beam(g, st, new V3(-7, 5.6, 0), new V3(7, 5.6, 0), .1);
    { const c = new THREE.CatmullRomCurve3([new V3(1.5, 5.55, 0), new V3(1.55, 4, .05), new V3(1.4, 2.6, 0)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, .045, 5), st)); const hk = new THREE.Mesh(new THREE.TorusGeometry(.22, .07, 6, 12, Math.PI * 1.4), pmat('roomRed', { color: 0xa02a1a, roughness: .5, metalness: .4 })); hk.position.set(1.4, 2.4, 0); g.add(hk); }
    k.block(-5.2, -2.7, 3.2, 1.6, 1.8, { mat: st }); k.steps(-3.25, -2.7, Math.PI / 2, 1.4, 3);
    for (const x of [-6.7, -5.2, -3.7]) RS.post(g, st, x, -1.95, 2.9, .04); RS.beam(g, st, new V3(-6.7, 2.85, -1.95), new V3(-3.7, 2.85, -1.95), .04);
    RS.drum(g, rust, 4.6, -2.8); RS.drum(g, st, 5.3, -2.2); RS.drum(g, rust, 2.6, 1.8, true); { const pd = new THREE.Mesh(new THREE.CircleGeometry(1.2, 20).rotateX(-Math.PI / 2), oil); pd.position.set(1.6, .035, 2); g.add(pd); }
    for (let i = 0; i < 5; i++) { const sh = new THREE.Mesh(roomWallGeo(R(1.2, 2), .9, .08, i, true, 0, 'plate'), rust); sh.rotation.set(-Math.PI / 2 + R(-.2, .2), R(0, 3), 0); sh.position.set(hw + R(-1, 1.6), .1, R(-1.5, 1.5)); g.add(sh); }
  },
  plant(k, g) { // a ruined cloister the jungle has taken back: a front arcade of round arches (two of them fallen), a tall apse at the back with a great tree growing up through it, roots climbing every wall and moss on every top
    const ms = k.mat, bark = pmat('roomBark', { color: 0x4a3420, roughness: .95 }), moss = pmat('roomMossD', { color: 0x3a6a24, roughness: 1 }), leaf = pmat('roomLeaf', { color: 0x3e8a34, roughness: .8 }), shroom = RS.glowMat('roomShroom', 0x9ef07a, .9), hw = 6, hd = 4.75;
    k.floorRect(12.4, 9.9, 0x5a5232, ruinTexFor(MAPK));
    const px = [-5.9, -2.95, 0, 2.95, 5.9]; for (const x of px) k.add(x, hd, 0, 1.15, x === 5.9 ? 3.2 : 4.9, 1.15, { rag: .35 });
    for (let i = 0; i < 4; i++) { const cx = (px[i] + px[i + 1]) / 2; if (i === 1 || i === 3) { k.gaps.push({ x: cx, z: hd, yaw: 0, w: 1.8 }); continue; } const a = new THREE.Mesh(lumpy(new THREE.TorusGeometry(.92, .26, 8, 16, Math.PI), .05), ms); a.position.set(cx, 3.05, hd); a.scale.z = 2.2; g.add(a); k.add(cx, hd, 0, 2.95, 1.1, 1, { y: 3.9, noCol: true, rag: .45 }); }
    k.run(-hw, -hd + .45, -hw, hd - .6, [[3.4, 5.1], [2.1, 2.7], [3.1, 4.5]]);
    k.run(hw, -hd + .45, hw, hd - .6, [[2.8, 4.7], [2.4, 0], [3.4, 3.3]]);
    k.run(-6.45, -hd, -2.6, -hd, [[3.85, 5.3]]); k.run(2.6, -hd, 6.45, -hd, [[3.85, 5.0]]);
    k.ring(0, -hd, 2.7, Math.PI, Math.PI * 2, 6, [5.5, 5.9, 3.4, 2.3, 5.7, 5.3]);
    k.block(0, -hd - .9, 4.2, 1.6, .45);
    { const tx = .4, tz = -hd - 1.4, t = new THREE.CatmullRomCurve3([new V3(tx, 0, tz), new V3(tx - .3, 2.5, tz + .2), new V3(tx + .4, 5, tz - .2), new V3(tx, 7.8, tz)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(t, 14, .5, 10), bark)); k.collider(tx, tz, 0, 1.1, 8, 1.1);
      for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(R(1.4, 2.1), 3), .25, 5), leaf); c.position.set(tx + R(-2.4, 2.4), R(7, 9), tz + R(-2, 2)); c.scale.y = .7; g.add(c); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3, c = new THREE.CatmullRomCurve3([new V3(tx, .6, tz), new V3(tx + Math.cos(a) * 1.2, .3, tz + Math.sin(a) * 1.2), new V3(tx + Math.cos(a) * 2.4, .06, tz + Math.sin(a) * 2.4)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, .16, 6), bark)); } }
    k.faces((x, z, nx, nz, s) => { if (Math.random() > .3) return; const c = new THREE.CatmullRomCurve3([new V3(x + nx * .5, 0, z + nz * .5), new V3(x + nx * .1 + R(-.4, .4), s.h * .5, z + nz * .1), new V3(x + R(-.4, .4), s.h - .2, z)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, R(.05, .1), 5), bark)); }, 1.4);
    k.tops((x, y, z, s) => { if (Math.random() < .35) return; const m = new THREE.Mesh(lumpy(new THREE.SphereGeometry(R(.35, .55), 10, 6), .3, 4), moss); m.scale.set(1.4, .16, .8); m.rotation.y = s.yaw; m.position.set(x, y - .18, z); g.add(m); if (Math.random() < .12) { const c = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(R(.3, .5), 2), .3, 5), leaf); c.scale.y = .6; c.position.set(x, y - .05, z); g.add(c); } }, 1);
    for (const [cx, cz] of [[-hw + .9, hd - 1.2], [hw - .9, -hd + .9], [-hw + 1, -hd + 1]]) for (let i = 0; i < 4; i++) { const sx = cx + R(-.5, .5), sz = cz + R(-.5, .5), h = R(.25, .6); RS.post(g, pmat('roomStem', { color: 0xe8e0c8, roughness: .8 }), sx, sz, h, .05); const cap = new THREE.Mesh(new THREE.SphereGeometry(R(.14, .26), 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), shroom); cap.position.set(sx, h, sz); g.add(cap); }
    for (const [x, z] of [[-1.4, 5.4], [4.4, 5.5]]) for (let i = 0; i < 3; i++) { const v = new THREE.Mesh(lumpy(new THREE.BoxGeometry(.6, .45, .9, 2, 2, 2), .15), ms); v.position.set(x + R(-.6, .6), .22, z + R(-.3, .3)); v.rotation.set(R(-.4, .4), R(0, 3), R(-.3, .3)); g.add(v); }
  },
  shadow(k, g) { // a tall mausoleum behind an iron-railed yard: a gabled front with a two-column porch up a flight of steps, a narrow black doorway, one side cracked open onto a crypt stair, gravestones leaning in the yard and candles in the niches
    const cs = k.mat, iron = pmat('roomIronB', { color: 0x1a1a20, roughness: .5, metalness: .7 }), flame = RS.glowMat('roomCandle', 0xffb048, 2.4), wax = pmat('roomWax', { color: 0xe8e0c8, roughness: .7 });
    k.floorRect(8.4, 8.4, 0x34303a, ruinTexFor(MAPK), 0, -1.6);
    k.run(-4.45, -5.6, 4.45, -5.6, [[3, 5.9], [2.9, 4.0], [3, 5.6]]);
    k.run(-4, -5.15, -4, 1.95, [[2.8, 5.7], [1.6, 2.6], [2.7, 5.3]]);
    k.run(4, -5.15, 4, 1.95, [[2.2, 5.5], [2.4, 0], [2.5, 4.5]]);
    k.run(-4.45, 2.4, 4.45, 2.4, [[3.25, 5.7], [2.4, -1], [3.25, 5.5]]);
    k.door(-1.2, 1.2, 2.4, 2.8, cs, false);
    { const sh = new THREE.Shape(); sh.moveTo(-4.6, 0); sh.lineTo(0, 2); sh.lineTo(1.1, 1.5); sh.lineTo(1.6, .5); sh.lineTo(2.6, .3); sh.lineTo(3.2, 0); sh.lineTo(-4.6, 0); const pd = new THREE.Mesh(lumpy(new THREE.ExtrudeGeometry(sh, { depth: .9, bevelEnabled: false }), .02), cs); pd.position.set(0, 5.45, 2.0); g.add(pd); }
    for (const sx of [-1.9, 1.9]) k.col(sx, 3.6, .3, 5.3, { y: .84, cap: true, seg: 14 }); RS.beam(g, cs, new V3(-2.5, 6.55, 3.6), new V3(2.5, 6.55, 3.6), .26);
    k.block(0, 3.2, 4.8, 1.5, .84); k.block(0, 4.3, 5.4, .8, .42);
    const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .28); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; RS.post(g, iron, x, z, 1.35, .03); const tip = new THREE.Mesh(new THREE.ConeGeometry(.06, .2, 5), iron); tip.position.set(x, 1.45, z); g.add(tip); }
      for (const y of [.25, 1.15]) RS.beam(g, iron, new V3(x0, y, z0), new V3(x1, y, z1), .03); k.collider((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), L, 1.3, .22); };
    fence(-6.3, 5.4, -1.7, 5.4); fence(1.7, 5.4, 6.3, 5.4); fence(-6.3, -5.4, -6.3, -1.2); fence(-6.3, 1.2, -6.3, 5.4); fence(6.3, -5.4, 6.3, 1.4); fence(6.3, 3.6, 6.3, 5.4);
    for (const [x, z, ry] of [[-5.2, 3.7, .1], [-3.5, 4.8, .2], [4.9, 4.6, -.1], [5.3, -4.4, .15]]) { const gs = new THREE.Mesh(lumpy(new THREE.CapsuleGeometry(.35, .6, 4, 8), .06), cs); gs.scale.set(1, 1, .3); gs.rotation.set(R(-.15, .15), ry, R(-.12, .12)); gs.position.set(x, .55, z); g.add(gs); k.collider(x, z, ry, .8, 1.05, .3); }
    { const v = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4).rotateX(-Math.PI / 2), pmat('roomVoid', { color: 0x050403, roughness: 1 })); v.position.set(2.9, .04, -1.9); g.add(v); for (let i = 0; i < 3; i++) { const s2 = new THREE.Mesh(lumpy(new THREE.BoxGeometry(1.5, .12, .35, 2, 1, 1), .05), cs); s2.position.set(2.9, .02 - i * .05, -1.4 - i * .3); g.add(s2); } }
    { const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(.55, 0), new THREE.Vector2(.62, .7), new THREE.Vector2(0, .7)]; const cof = new THREE.Mesh(new THREE.LatheGeometry(pts, 6), cs); cof.scale.set(1, 1, 2.6); cof.rotation.y = Math.PI / 6; cof.position.set(-1.4, 0, -2.6); g.add(cof); }
    for (const [cx, cz] of [[-3.45, -3], [-3.45, .5], [-1.5, -5.05], [1.8, -5.05]]) { const c = RS.post(g, wax, cx, cz, R(.25, .45), .05); c.position.y += 1.3; const f = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 5), flame); f.scale.y = 1.8; f.position.set(cx, c.position.y + c.geometry.parameters.height / 2 + .07, cz); g.add(f); }
    { const t = new THREE.CatmullRomCurve3([new V3(-6.9, 0, -3), new V3(-6.6, 2.8, -3.2), new V3(-5.6, 5, -2.5), new V3(-4, 5.8, -1.6)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(t, 12, .2, 6), pmat('roomDead', { color: 0x2a2420, roughness: 1 }))); }
  },
  light(k, g) { // a six-sided crystal shrine: pale walls split open by glowing crystal, a wide arched entrance facing the plaza, a hexagonal altar platform in the middle carrying a great crystal, gold-ringed pilasters at every corner and a shaft of light pouring down
    const pale = k.mat, cr = pmat('roomCrystal', { color: 0xfff2c8, roughness: .1, metalness: .2, emissive: 0xffcf70, emissiveIntensity: .8, transparent: true, opacity: .9 }), gold = pmat('roomGold', { color: 0xd8b050, roughness: .3, metalness: .85 }), cz = -.3, R0 = 4.9;
    k.floorDisc(R0, 0xe8dcc0, ruinTexFor(MAPK), 0, cz, 6).rotation.y = Math.PI / 6;
    const v = i => { const a = Math.PI / 2 + Math.PI / 6 + i * Math.PI / 3; return [Math.cos(a) * R0, cz + Math.sin(a) * R0]; };
    const E = [[[4.9, 4.5]], [[1.8, 4.2], [1.8, 0], [1.3, 1.2]], [[1.6, 4.8], [1.7, 1.2], [1.6, 4.6]], [[4.9, 4.7]], [[2.2, 3.7], [2.7, 2.4]], [[1.25, 4.6], [2.4, -1], [1.25, 4.3]]];
    for (let i = 0; i < 6; i++) { const [ax, az] = v(i), [bx, bz] = v(i + 1); k.run(ax, az, bx, bz, E[i]); }
    for (let i = 0; i < 6; i++) { const [x, z] = v(i); k.col(x, z, .5, 5.2 - (i % 2) * .6, { noCol: true }); for (const y of [.5, 4.2 - (i % 2) * .6]) { const b = new THREE.Mesh(new THREE.TorusGeometry(.52, .06, 6, 18), gold); b.rotation.x = Math.PI / 2; b.position.set(x, y, z); g.add(b); } }
    k.door(-1.2, 1.2, cz + R0 * Math.cos(Math.PI / 6), 2.6, pale, true);
    for (let i = 0; i < 3; i++) k.block(0, cz, 3.7, 2.14, .45, { yaw: i * Math.PI / 3 });
    { const ob = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), cr); ob.scale.set(.55, 1.8, .55); ob.position.set(0, .45 + 1.8, cz); g.add(ob); k.collider(0, cz, 0, .9, 3.6, .9); }
    const cluster = (x, y, z, s) => { for (let j = 0; j < 6; j++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), cr); c.scale.set(.18 * s, R(.6, 1.3) * s, .18 * s); c.position.set(x + R(-.3, .3) * s, y + c.scale.y * .7, z + R(-.3, .3) * s); c.rotation.set(R(-.5, .5), R(0, 3), R(-.5, .5)); g.add(c); } };
    k.faces((x, z, nx, nz, s) => { if (Math.random() < .35) cluster(x + nx * .1, R(0, s.h * .5), z + nz * .1, R(.6, 1.1)); }, 1.6); k.tops((x, y, z) => { if (Math.random() < .4) cluster(x, y - .3, z, R(.7, 1.2)); }, 1.4);
    { const sh = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 9, 18, 1, true), pmat('roomShaft', { color: 0xfff0c0, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide, emissive: 0xffe0a0, emissiveIntensity: 1 })); sh.position.set(0, 4.5, cz); g.add(sh); }
  },
  sand(k, g) { // a mudbrick courtyard house: a low compound wall with a gateway under a palm awning, the house itself at the back with beam ends jutting from its walls, a stair climbing the courtyard wall so you can walk along its top, a clay oven, jars and a palm in the yard
    const mud = k.mat, wood = pmat('roomPalmWood', { color: 0x7a5a3a, roughness: .9 }), clay = pmat('roomClay', { color: 0xb86a3a, roughness: .85 }), frond = pmat('roomFrondD', { color: 0x4f6a26, roughness: .8, side: THREE.DoubleSide }), sandM = pmat('roomSand', { color: 0xdcb77a, roughness: 1 }), M = { kind: 'mud', rag: .35 }, MH = { kind: 'mud', rag: .5 };
    k.floorRect(13.4, 10.4, 0xc8a070, ruinTexFor(MAPK));
    k.run(-6.95, -5, 1.5, -5, [[8.45, 4.1]], MH); k.run(1.5, -5, 6.95, -5, [[5.45, 2.3]], M);
    k.run(-6.5, -4.55, -6.5, -1, [[3.55, 4.0]], MH); k.run(-6.5, -1, -6.5, 4.55, [[1.6, 2.3], [1.5, 0], [2.45, 2.2]], M);
    k.run(6.5, -4.55, 6.5, 4.55, [[5.5, 2.3], [1.6, 0], [2, 2.1]], M);
    k.run(-6.95, 5, 6.95, 5, [[5.9, 2.3], [2.8, -1], [1.2, 1.4], [1.0, 0], [2.05, 2.2]], M);
    k.run(-6.5, -1, 1.95, -1, [[2.4, 3.9], [1.9, -1], [1.5, 3.8], [1.0, 1.3], [1.65, 3.7]], MH);
    k.run(1.5, -4.55, 1.5, -1.45, [[1.4, 3.9], [1.1, 1.2], [.6, 3.8]], MH);
    k.door(-4.1, -2.2, -1, 2.3, wood, 'log');
    for (const sx of [-1.25, 1.95]) k.col(sx, 5, .45, 3, { mat: mud, noCol: true }); RS.beam(g, wood, new V3(-1.6, 2.9, 5), new V3(2.3, 2.9, 5), .12);
    RS.post(g, wood, -1.3, 7, 2.6, .08); RS.post(g, wood, 2, 7, 2.6, .08);
    for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(frondGeo(2.6, .55), frond); f.rotation.order = 'YXZ'; f.rotation.set(-1.25, Math.PI + R(-.2, .2), R(-.15, .15)); f.position.set(-1.5 + i * .44, 2.8, 4.9 + R(0, .3)); g.add(f); }
    for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.1, .12, .9, 6), .1).rotateX(Math.PI / 2), wood); b.position.set(-6 + i * 1, 3.35, -.75); g.add(b); }
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.1, .12, .9, 6), .1).rotateZ(Math.PI / 2), wood); b.position.set(1.75, 3.35, -4.2 + i * 1.3); g.add(b); }
    k.steps(5.55, -3.6, 0, 1.0, 4);
    { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(Math.cos(t * Math.PI / 2) * .9, Math.sin(t * Math.PI / 2) * 1.1)); } const ov = new THREE.Mesh(lumpy(new THREE.LatheGeometry(pts, 14), .05), clay); ov.position.set(-5.4, 0, -3.7); g.add(ov); }
    { const tx = -3.6, tz = 2.4, t = new THREE.CatmullRomCurve3([new V3(tx, 0, tz), new V3(tx + .3, 2.5, tz), new V3(tx + .9, 5, tz + .2), new V3(tx + 1.4, 6.6, tz + .3)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(t, 12, .2, 8), wood)); k.collider(tx, tz, 0, .5, 6, .5);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, f = new THREE.Mesh(frondGeo(3, .75), frond); f.rotation.order = 'YXZ'; f.rotation.set(-1.1 + R(-.2, .2), a, 0); f.position.set(tx + 1.4, 6.5, tz + .3); g.add(f); } }
    for (const [x, z, sc] of [[-6, 4.2, 1.2], [-5.4, 4.4, .9], [5.8, 4.3, 1.1], [.8, -1.5, .8], [-.2, -4.4, 1]]) RS.pot(g, clay, x, z, sc);
    for (let i = 0; i < 4; i++) { const sd = new THREE.Mesh(lumpy(new THREE.SphereGeometry(1, 12, 8), .1), sandM); sd.scale.set(R(1.2, 2), R(.3, .5), 1); sd.position.set(R(2, 5.5), 0, -4.4); g.add(sd); }
  },
  zeus(k, g) { // a marble temple ringed by a full colonnade on a stepped platform: tall fluted columns (some snapped, some fallen), a walled inner sanctum with its doorway framed in gold, a gold brazier burning inside and column drums scattered where they fell
    const mb = k.mat, gold = pmat('roomGold', { color: 0xd8b050, roughness: .3, metalness: .85 }), fl = RS.glowMat('roomZFlame', 0x9fd8ff, 2.2), P = .42;
    k.block(0, 0, 14, 11, P); k.block(0, 0, 13, 10, P * 2); k.floorRect(12.6, 9.6, 0xcfcac0, ruinTexFor(MAPK)).position.y = P * 2 + .02;
    const fluted = (h, r) => { const ge = new THREE.CylinderGeometry(r * .9, r, h, 24, 4), q = ge.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(z, x), f = 1 - .05 * Math.max(0, Math.cos(a * 12)); q.setX(i, x * f); q.setZ(i, z * f); } ge.computeVertexNormals(); return ge; };
    const C = []; for (const x of [-5.8, -2.9, 0, 2.9, 5.8]) for (const z of [-4.6, 4.6]) C.push([x, z]); for (const x of [-5.8, 5.8]) for (const z of [-1.5, 1.5]) C.push([x, z]);
    const broken = { '-2.9,4.6': 2.4, '5.8,-1.5': 3.6, '2.9,-4.6': 1.6 }, gone = { '0,4.6': 1, '-5.8,1.5': 1 };
    for (const [x, z] of C) { const key = x + ',' + z; if (gone[key]) continue; const h = broken[key] || 7.6; const c = new THREE.Mesh(fluted(h, .46), mb); c.position.set(x, P * 2 + h / 2, z); g.add(c); k.collider(x, z, 0, .72, P * 2 + h, .72);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(.6, .66, .3, 20), mb); b.position.set(x, P * 2 + .15, z); g.add(b); if (h > 7) { const cap = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.78, .5, .45, 16), .02), mb); cap.position.set(x, P * 2 + h + .2, z); g.add(cap); } else for (let i = 0; i < 4; i++) RS.rock(g, mb, x + R(-.6, .6), P * 2 + h + .05, z + R(-.6, .6), R(.12, .25)); }
    { const top = P * 2 + 8.05; for (const [a, b] of [[[-5.8, -4.6], [-2.9, -4.6]], [[0, -4.6], [5.8, -4.6]], [[-5.8, 4.6], [-5.8, -1.5]], [[2.9, 4.6], [5.8, 4.6]], [[5.8, 4.6], [5.8, 1.5]], [[-5.8, -4.6], [-5.8, -1.5]]]) { const m = new THREE.Mesh(lumpy(new THREE.BoxGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]) + .9, .6, .9, 6, 1, 1), .02), mb); m.position.set((a[0] + b[0]) / 2, top, (a[1] + b[1]) / 2); m.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); g.add(m); } }
    for (const [x, z, ry] of [[1.6, 6.1, .3], [-.8, 5.9, 1.2], [-7.3, 2.2, .8], [4.6, -1.9, 1.7]]) { const d = new THREE.Mesh(fluted(.85, .46), mb); d.rotation.set(Math.PI / 2, 0, ry); d.position.set(x, (x > 0 && z < 0 ? P * 2 : 0) + .46, z); g.add(d); }
    k.run(-3.55, -2.3, 3.55, -2.3, [[7.1, 5.6]]); k.run(-3.1, -1.85, -3.1, 1.6, [[1.4, 5.2], [1.1, 0], [.95, 3.1]]); k.run(3.1, -1.85, 3.1, 1.6, [[3.45, 5.4]]); k.run(-3.55, 2.05, 3.55, 2.05, [[2.35, 5.3], [2.4, -1], [2.35, 4.7]]);
    k.door(-1.2, 1.2, 2.05, 3.1, mb, false); for (const sx of [-1.2, 1.2]) { const b = new THREE.Mesh(new THREE.TorusGeometry(.42, .05, 6, 16), gold); b.rotation.x = Math.PI / 2; b.position.set(sx, 2.9, 2.05); g.add(b); }
    { const tp = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, l = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, 1.1, 5), gold); l.position.set(Math.cos(a) * .22, .5, Math.sin(a) * .22); l.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25); tp.add(l); } const bowl = new THREE.Mesh(new THREE.SphereGeometry(.4, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gold); bowl.position.y = 1.15; tp.add(bowl); const f = new THREE.Mesh(new THREE.ConeGeometry(.3, .9, 8), fl); f.position.y = 1.55; tp.add(f); tp.position.set(0, P * 2 + .45, -1); g.add(tp); }
    k.block(0, -1, 1.6, 1.6, P * 2 + .45);
  },
  sea(k, g) { // a sunken shrine half swallowed by the seabed and leaning where it settled: a broken gateway arch before the door, a round apse at the back holding a giant clam, bronze portholes, coral crusting every wall and kelp swaying out of the floor
    const ss = k.mat, coral = [pmat('roomCoral1', { color: 0xff6a5a, roughness: .7 }), pmat('roomCoral2', { color: 0xffa04a, roughness: .7 }), pmat('roomCoral3', { color: 0xc060d0, roughness: .7 })], kelp = pmat('roomKelp', { color: 0x2e7a4a, roughness: .7 }), shell = pmat('roomShell', { color: 0xe8d8c8, roughness: .5 }), bronze = pmat('roomBronze', { color: 0x9a6a38, roughness: .35, metalness: .8, side: THREE.DoubleSide }), hw = 5, hd = 4.25, S = { y: -.5, rag: .8 };
    k.floorRect(10.4, 8.9, 0xb8a888, ruinTexFor(MAPK));
    k.run(-5.45, hd, 5.45, hd, [[3.2, 4.9], [1.1, 2.3], [2.4, -1], [1.2, 3.1], [3, 4.6]], Object.assign({ lean: .045 }, S));
    k.run(-hw, -hd + .45, -hw, hd - .45, [[2.9, 5.1], [2.3, 0], [2.2, 3.5]], Object.assign({ lean: -.05 }, S));
    k.run(hw, -hd + .45, hw, hd - .45, [[3.2, 5.3], [1.3, 2.1], [2.9, 4.7]], Object.assign({ lean: .06 }, S));
    k.run(-5.45, -hd, -2.8, -hd, [[2.65, 5.3]], S); k.run(2.8, -hd, 5.45, -hd, [[2.65, 5.0]], S);
    k.ring(0, -hd, 2.8, Math.PI, Math.PI * 2, 6, [5.1, 5.5, 3.5, 5.3, 5.7, 4.9], S);
    k.door(-1.15, 1.25, hd, 2.4, ss, true);
    for (const sx of [-1.8, 1.8]) k.col(sx, hd + 1.8, .38, sx < 0 ? 4.4 : 2.6, { y: -.4, lean: sx * .03 }); { const a = new THREE.Mesh(lumpy(new THREE.TorusGeometry(1.8, .3, 8, 16, Math.PI * .55), .06), ss); a.position.set(0, 3.7, hd + 1.8); a.rotation.z = Math.PI * .45; g.add(a); }
    for (const z of [-2, 1.4]) { const r2 = new THREE.Mesh(new THREE.TorusGeometry(.42, .08, 8, 18), bronze); r2.rotation.y = Math.PI / 2; r2.position.set(hw - .5, 2.5, z); g.add(r2); const gl = new THREE.Mesh(new THREE.CircleGeometry(.4, 16), pmat('roomPortGlass', { color: 0x0a2a30, roughness: .1, metalness: .5 })); gl.rotation.y = -Math.PI / 2; gl.position.set(hw - .52, 2.5, z); g.add(gl); }
    k.block(0, -hd - 1.2, 3.6, 1.8, .45);
    { const cl = new THREE.Group(); const lo = new THREE.Mesh(new THREE.SphereGeometry(.9, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shell); cl.add(lo); const up = new THREE.Mesh(new THREE.SphereGeometry(.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), shell); up.rotation.x = -.7; up.position.set(0, .1, -.45); cl.add(up); const pe = new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 10), RS.glowMat('roomPearl', 0xf0f4ff, 1.4)); pe.position.y = .1; cl.add(pe); cl.position.set(0, .45 + .7, -hd - 1.3); g.add(cl); }
    const branch = (x, y, z, m, s) => { for (let j = 0; j < 4; j++) { const a = R(0, 6.28), c = new THREE.CatmullRomCurve3([new V3(x, y, z), new V3(x + Math.cos(a) * .2 * s, y + .4 * s, z + Math.sin(a) * .2 * s), new V3(x + Math.cos(a) * .35 * s, y + .8 * s, z + Math.sin(a) * .35 * s)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 6, .05 * s, 5), m)); } };
    k.tops((x, y, z) => { if (Math.random() < .5) branch(x, y - .2, z, coral[(Math.random() * 3) | 0], R(.8, 1.4)); }, 1.1); k.faces((x, z) => { if (Math.random() < .25) branch(x, R(.2, 2), z, coral[(Math.random() * 3) | 0], R(.6, 1.1)); }, 1.5);
    for (let i = 0; i < 8; i++) { const x = R(-hw + .8, hw - .8), z = R(-hd + .8, hd - .8), c = new THREE.CatmullRomCurve3([new V3(x, 0, z), new V3(x + R(-.3, .3), 1.2, z + R(-.3, .3)), new V3(x + R(-.5, .5), 2.4, z + R(-.5, .5)), new V3(x + R(-.4, .4), R(3, 4.2), z + R(-.4, .4))]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 10, .06, 5), kelp)); }
    { const an = new THREE.Group(), ir = pmat('roomRustA', { color: 0x6a4030, roughness: .7, metalness: .5 }); const sh = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 2.6, 8), ir); sh.position.y = 1.3; an.add(sh); const ar = new THREE.Mesh(new THREE.TorusGeometry(.75, .1, 6, 16, Math.PI), ir); ar.rotation.z = Math.PI; ar.position.y = .4; an.add(ar); an.rotation.set(.3, .4, .5); an.position.set(-hw - .2, .3, .2); g.add(an); }
  },
  thor(k, g) { // a Norse longhouse: long timber walls bowed like a ship's hull, tall gable ends with crossed dragon-head bargeboards, a door in the long side and one in the end, raised sleeping benches down the walls, a long firepit and the last rafters of the roof
    const tim = k.mat, wood = pmat('roomTimberD', { color: 0x4a3426, roughness: .9 }), snow = pmat('roomSnow', { color: 0xf2f8ff, roughness: .9 }), st = ruinMat, em = RS.glowMat('roomEmber', 0xff5a14, 2.2), T = { kind: 'plank', rag: .9, d: .7 };
    const bow = (x, s) => s * (3.1 + .7 * (1 - (x / 7.5) ** 2)), xs = [-7.5, -5.2, -3, -1.25, 1.25, 3.2, 5.3, 7.5];
    k.floorRect(15, 7.6, 0x6a5a4c, null);
    k.poly(xs.map(x => [x, bow(x, -1)]), [3.4, 3.8, 3.9, 3.9, 2.3, 3.8, 3.5], T);
    k.poly(xs.map(x => [x, bow(x, 1)]), [3.5, 3.7, 3.8, -1, 3.8, 1.1, 3.4], T);
    k.run(-7.5, -3.1, -7.5, 3.1, [[6.2, 3.9]], T); k.run(7.5, -3.1, 7.5, 3.1, [[2.1, 3.9], [2, -1], [2.1, 3.9]], T);
    k.door(-1.25, 1.25, bow(0, 1) - .03, 2.5, wood, 'log'); k.door(-1, 1, 0, 2.4, wood, 'log', { yaw: Math.PI / 2, x: 7.5, z: 0 });
    for (const sx of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-3.3, 0); sh.lineTo(0, 2.7); sh.lineTo(3.3, 0); sh.lineTo(-3.3, 0); const gb = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .25, bevelEnabled: false }), tim); gb.rotation.y = Math.PI / 2; gb.position.set(sx * 7.5 - .12, 3.7, 0); g.add(gb);
      for (const sz of [-1, 1]) { const bb = new THREE.Mesh(lumpy(new THREE.BoxGeometry(.18, 4.6, .32, 1, 8, 1), .03), wood); bb.position.set(sx * 7.75, 5.15, sz * 1.52); bb.rotation.x = -sz * .89; g.add(bb); const hd2 = new THREE.Mesh(new THREE.ConeGeometry(.2, .85, 6), wood); hd2.rotation.x = sz * .7; hd2.position.set(sx * 7.75, 6.85, -sz * .45); g.add(hd2); } }
    RS.beam(g, wood, new V3(-7.5, 6.35, 0), new V3(-.6, 6.35, 0), .17); RS.beam(g, wood, new V3(1.4, 6.3, 0), new V3(7.5, 6.35, 0), .17); RS.beam(g, wood, new V3(-.6, 6.35, 0), new V3(.6, .3, 1.6), .16);
    for (const x of [-5, -2.6, 2.6, 5]) for (const sz of [-1, 1]) if (!(x === 2.6 && sz > 0)) RS.beam(g, wood, new V3(x, 6.3, 0), new V3(x, 3.6, bow(x, sz) * .95), .1);
    k.block(0, bow(0, -1) + .95, 9, .95, .45, { mat: wood }); k.block(-4.6, bow(-4.6, 1) - .9, 3.2, .85, .45, { mat: wood }); k.block(4.4, bow(4.4, 1) - .9, 2.8, .85, .45, { mat: wood });
    for (let i = 0; i < 16; i++) { const t = i / 15; RS.rock(g, st, -2 + t * 4, .14, (i % 2 ? -.6 : .6), .22); } for (let i = 0; i < 6; i++) { const e = RS.rock(g, em, R(-1.6, 1.6), .08, R(-.35, .35), .18); e.scale.y = .4; }
    for (const [x, z] of [[-4.2, -3.45], [-1.8, -3.75], [2.6, -3.75], [4.8, -3.35]]) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .06, 18), pmat('roomShield' + (x > 0 ? 'R' : 'B'), { color: x > 0 ? 0x8a2a20 : 0x2a4a7a, roughness: .7 })); sh.rotation.x = Math.PI / 2; sh.position.set(x, 2.2, z + .45); g.add(sh); }
    k.tops((x, y, z, s) => { if (Math.random() < .3) return; const sn = new THREE.Mesh(lumpy(new THREE.SphereGeometry(R(.4, .6), 8, 5), .15), snow); sn.scale.set(1.3, .28, .7); sn.rotation.y = s.yaw; sn.position.set(x, y - .1, z); g.add(sn); }, .9);
    { const pp = RS.post(g, wood, -1.85, bow(-1.85, 1) + .6, 4.4, .22); const hd = new THREE.Mesh(new THREE.ConeGeometry(.24, .9, 6), wood); hd.rotation.z = -1.1; hd.position.set(-1.5, 4.55, bow(-1.85, 1) + .6); g.add(hd); const ey = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 5), em); ey.position.set(-1.3, 4.65, bow(-1.85, 1) + .75); g.add(ey); }
  }
};
// every realm gets a centrepiece on the plaza and two pieces of fallen cover across the flanks, built from its own materials
function fieldSet(centre, cW, cH, flank, fW, fH, fD) {
  const g = new THREE.Group(); centre(g); walls.push(decoWall(g)); walls.push(solidBox(0, 0, 0, cW, cH, cW));
  for (const sg of [-1, 1]) { const x = sg * -9.5, z = sg * 14.5, yaw = .45, c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = yaw; flank(c, sg); walls.push(decoWall(c)); walls.push(solidBox(x, z, yaw, fW, fH, fD)); }
}
const logFlank = (mat, r = .6, len = 5.6) => c => { const t = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(r, r * 1.08, len, 14, 6), .05), mat); t.rotation.z = Math.PI / 2; t.position.y = r; c.add(t); for (let k = 0; k < 4; k++) RS.rock(c, mat, R(-len / 2, len / 2), .15, R(-1, 1), R(.15, .3)); };
Object.assign(FIELD_EXTRA, {
  fire() { const ch = pmat('roomChar', { color: 0x221814, roughness: 1 }), em = RS.glowMat('roomEmber', 0xff5a14, 2.2); fieldSet(g => { // a great iron brazier on a stepped stone base, burning in the middle of the caldera
      const b = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(1.3, 1.6, .7, 12, 2), .04), ruinMat); b.position.y = .35; g.add(b); const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(.3 + Math.pow(t, .7) * .9, .7 + t * 1.4)); } const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), pmat('roomIron', { color: 0x4a4440, roughness: .6, metalness: .6, side: THREE.DoubleSide })); g.add(bowl);
      for (let k = 0; k < 7; k++) { const e = RS.rock(g, k % 2 ? ch : em, R(-.6, .6), 1.9, R(-.6, .6), R(.2, .35)); } const f = new THREE.Mesh(new THREE.ConeGeometry(.6, 1.6, 10), RS.glowMat('roomFlame', 0xff8a30, 2.6)); f.position.y = 2.7; g.add(f); }, 2.4, 2.1, logFlank(ch, .5), 5.6, 1, 1); },
  water() { const ice = pmat('roomIcicle', { color: 0xdff4ff, roughness: .08, metalness: .1, emissive: 0x3a7aa0, emissiveIntensity: .4 }), snow = pmat('roomSnow', { color: 0xf2f8ff, roughness: .9 }); fieldSet(g => { // a frozen fountain: a spray of ice caught mid-air rising out of a snow-filled basin
      const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(2.4 + Math.sin(t * Math.PI) * .25, t * .7)); } pts.push(new THREE.Vector2(2.1, .7), new THREE.Vector2(2.1, .1)); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), ROOM_WALLMAT.water())); const sn = new THREE.Mesh(new THREE.CircleGeometry(2.15, 32).rotateX(-Math.PI / 2), snow); sn.position.y = .5; g.add(sn);
      for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(R(.15, .35), R(1.5, 3.4), 6), ice); c.position.set(R(-.5, .5), c.geometry.parameters.height / 2 + .4, R(-.5, .5)); c.rotation.set(R(-.25, .25), 0, R(-.25, .25)); g.add(c); } }, 1.6, 3.2, logFlank(snow, .55), 5.6, 1.1, 1.1); },
  air() { const wh = pmat('roomMarbleW', { color: 0xa89878, roughness: .45 }), gold = pmat('roomGold', { color: 0xd8b050, roughness: .3, metalness: .85 }); fieldSet(g => { // a great bronze sky-bell hung from a gilded frame on a round marble dais
      const d = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2, .4, 24), wh); d.position.y = .2; g.add(d); for (const sx of [-1.3, 1.3]) RS.post(g, wh, sx, 0, 3.6, .16); RS.beam(g, gold, new V3(-1.5, 3.6, 0), new V3(1.5, 3.6, 0), .1);
      const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(.25 + Math.pow(t, 1.6) * .85, (1 - t) * 1.6)); } const bell = new THREE.Mesh(new THREE.LatheGeometry(pts, 22), pmat('roomBronze', { color: 0x9a6a38, roughness: .35, metalness: .8, side: THREE.DoubleSide })); bell.position.y = 1.9; g.add(bell); }, 2.6, 3.6, logFlank(wh, .45), 5.6, .9, .9); },
  metal() { const st = pmat('roomSteel', { color: 0x6a6e74, roughness: .45, metalness: .8 }); fieldSet(g => { // a boiler tank toppled on its side, riveted bands and a burst pipe
      const t = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 2.6, 6, 18), ROOM_WALLMAT.metal()); t.rotation.z = Math.PI / 2; t.rotation.y = .6; t.position.y = 1.1; g.add(t); for (const k of [-1, 0, 1]) { const b = new THREE.Mesh(new THREE.TorusGeometry(1.13, .06, 6, 24), st); b.rotation.y = .6 + Math.PI / 2; b.position.set(Math.cos(.6) * k * 1.1, 1.1, -Math.sin(.6) * k * 1.1); g.add(b); }
      RS.beam(g, st, new V3(.3, 2.1, .2), new V3(.6, 3.2, .8), .18); }, 2.6, 2.3, c => { RS.beam(c, st, new V3(-2.8, .3, 0), new V3(2.8, .9, 0), .32); RS.beam(c, st, new V3(-2.6, .2, .6), new V3(2.2, .25, .7), .14); }, 5.6, 1.1, 1); },
  plant() { const bark = pmat('roomBark', { color: 0x4a3420, roughness: .95 }), moss = pmat('roomMoss', { color: 0x4f8a2e, roughness: 1 }); fieldSet(g => { // the broad stump of a fallen giant tree, roots gripping the paving, moss on its rim and a young sapling growing out of the top
      const st = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(1.4, 1.7, 1.8, 16, 4), .07), bark); st.position.y = .9; g.add(st); const m = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(1.42, 1.42, .1, 16), .1), moss); m.position.y = 1.82; g.add(m);
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, c = new THREE.CatmullRomCurve3([new V3(Math.cos(a) * 1.4, .9, Math.sin(a) * 1.4), new V3(Math.cos(a) * 2.2, .25, Math.sin(a) * 2.2), new V3(Math.cos(a) * 2.9, .05, Math.sin(a) * 2.9)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, .18, 6), bark)); } }, 3, 1.85, logFlank(bark, .7, 6), 6, 1.4, 1.4); },
  shadow() { const st = ruinMat, iron = pmat('roomIronB', { color: 0x1a1a20, roughness: .5, metalness: .7 }); fieldSet(g => { // a weeping stone angel on a tall plinth over an open grave
      const pl = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.8, .95, 1.6, 8, 2), .04), st); pl.position.y = .8; g.add(pl); const body = new THREE.Mesh(lumpy(new THREE.ConeGeometry(.55, 2, 10, 4), .06), st); body.position.y = 2.6; g.add(body); const hd = new THREE.Mesh(lumpy(new THREE.SphereGeometry(.24, 10, 8), .05), st); hd.position.set(0, 3.7, .12); g.add(hd);
      for (const sd of [-1, 1]) { const w = new THREE.Mesh(lumpy(new THREE.SphereGeometry(.8, 10, 8, 0, Math.PI), .08), st); w.scale.set(.25, 1.1, .7); w.position.set(sd * .35, 3, -.3); w.rotation.y = sd * .5; g.add(w); } }, 1.9, 4, c => { const cof = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.6, .66, .8, 6), .03), st); cof.scale.set(1, 1, 4); cof.rotation.x = Math.PI / 2; cof.rotation.z = Math.PI / 2; cof.position.y = .45; c.add(cof); for (let k = 0; k < 6; k++) RS.post(c, iron, -2.6 + k * 1.05, -1, 1.2, .03); }, 5, .9, 1.5); },
  light() { const cr = pmat('roomCrystal', { color: 0xfff2c8, roughness: .1, metalness: .2, emissive: 0xffcf70, emissiveIntensity: .8, transparent: true, opacity: .9 }), gold = pmat('roomGold', { color: 0xd8b050, roughness: .3, metalness: .85 }); fieldSet(g => { // a tall crystal obelisk floating just above a gold ring, with smaller shards orbiting it
      const r = new THREE.Mesh(new THREE.TorusGeometry(1.4, .12, 8, 32), gold); r.rotation.x = Math.PI / 2; r.position.y = .15; g.add(r); const ob = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), cr); ob.scale.set(.6, 2.4, .6); ob.position.y = 2.8; g.add(ob);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, sh = new THREE.Mesh(new THREE.OctahedronGeometry(.2, 0), cr); sh.scale.y = 2; sh.position.set(Math.cos(a) * 1.3, 2 + Math.sin(a * 2) * .5, Math.sin(a) * 1.3); g.add(sh); } }, 1.4, 5, c => { for (let k = 0; k < 7; k++) { const sh = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), cr); sh.scale.set(.3, R(.7, 1.3), .3); sh.position.set(-2.5 + k * .8, sh.scale.y * .7, R(-.3, .3)); sh.rotation.set(R(-.4, .4), R(0, 3), R(-.4, .4)); c.add(sh); } }, 5.6, 1.4, .9); },
  sand() { const clay = pmat('roomClay', { color: 0xb86a3a, roughness: .85 }), wood = pmat('roomPalmWood', { color: 0x7a5a3a, roughness: .9 }); fieldSet(g => { // a desert well: a round mudbrick wall, a timber frame with a rope and bucket, and jars waiting beside it
      const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(1.35 + Math.sin(t * Math.PI) * .12, t * .9)); } pts.push(new THREE.Vector2(1, .9), new THREE.Vector2(1, .1)); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), ruinMat)); const wa = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), pmat('roomWellWater', { color: 0x1a3a44, roughness: .05, metalness: .3 })); wa.position.y = .4; g.add(wa);
      for (const sx of [-1.2, 1.2]) RS.post(g, wood, sx, 0, 2.6, .08); RS.beam(g, wood, new V3(-1.3, 2.5, 0), new V3(1.3, 2.5, 0), .07); RS.pot(g, clay, 1.9, .9, 1); RS.pot(g, clay, 1.7, 1.6, .8); }, 2.8, 1, c => { const ob = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.35, .6, 5.6, 4, 6), .03), ruinMat); ob.rotation.z = Math.PI / 2; ob.rotation.x = Math.PI / 4; ob.position.y = .5; c.add(ob); }, 5.6, 1.1, 1.1); },
  zeus() { const mb = pmat('roomMarbleZ', { color: 0xe8e4dc, roughness: .35, metalness: .05 }), gold = pmat('roomGold', { color: 0xd8b050, roughness: .3, metalness: .85 }); fieldSet(g => { // a colossal bearded marble head toppled from a statue, lying on its side with a gold wreath, and the shattered plinth beside it
      const hd = new THREE.Mesh(lumpy(new THREE.SphereGeometry(1.4, 18, 14), .08), mb); hd.scale.set(1, 1.15, .95); hd.rotation.z = 1.2; hd.position.set(0, 1.25, 0); g.add(hd); const bd = new THREE.Mesh(lumpy(new THREE.ConeGeometry(1.1, 1.6, 12, 4), .12), mb); bd.rotation.z = 1.2 + Math.PI; bd.position.set(1.2, .9, .4); g.add(bd);
      const wr = new THREE.Mesh(new THREE.TorusGeometry(1.25, .1, 6, 24, Math.PI * 1.4), gold); wr.rotation.set(.2, .4, 1.2); wr.position.set(-.2, 1.5, 0); g.add(wr); RS.rubble(g, mb, 7, -1.6, -1, 1, .2, .45); }, 2.8, 2.6, logFlank(mb, .55), 5.6, 1.1, 1.1); },
  sea() { const ir = pmat('roomRustA', { color: 0x6a4030, roughness: .7, metalness: .5 }), coral = pmat('roomCoral1', { color: 0xff6a5a, roughness: .7 }); fieldSet(g => { // a giant ship's anchor driven into the plaza, its chain coiled round the stock and coral grown over the flukes
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 4.2, 10), ir); sh.position.y = 2.1; sh.rotation.z = .12; g.add(sh); const ar = new THREE.Mesh(new THREE.TorusGeometry(1.4, .22, 8, 20, Math.PI), ir); ar.rotation.z = Math.PI; ar.position.y = .9; g.add(ar); const st = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, 2.4, 8), ir); st.rotation.z = Math.PI / 2; st.position.y = 3.6; g.add(st);
      for (let k = 0; k < 8; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.18, .05, 6, 10), ir); ring.position.set(Math.cos(k) * .6, .1 + k * .02, Math.sin(k) * .6); ring.rotation.set(Math.PI / 2, 0, k); g.add(ring); } for (const sx of [-1.3, 1.3]) { const cr = RS.rock(g, coral, sx, .9, 0, .3); cr.scale.set(1, 1.6, 1); } }, 1.6, 4, c => { const m = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.32, .4, 6, 10, 6), .05), pmat('roomMast', { color: 0x5a4030, roughness: .9 })); m.rotation.z = Math.PI / 2; m.position.y = .4; c.add(m); RS.rubble(c, coral, 5, 0, 0, 2.5, .12, .25); }, 6, .8, .9); },
  thor() { const wood = pmat('roomTimberD', { color: 0x4a3426, roughness: .9 }), snow = pmat('roomSnow', { color: 0xf2f8ff, roughness: .9 }); fieldSet(g => { // a tall carved rune stone with glowing runes, snow drifted round its foot
      const rs = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.55, .9, 4, 6, 6), .07), ruinMat); rs.scale.set(1.3, 1, .6); rs.position.y = 2; g.add(rs); const ru = RS.glowMat('roomRune', 0x7ac8ff, 2);
      for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.12, .025, 4, 8, Math.PI * R(1, 1.8)), ru); r.position.set(R(-.3, .3), 1 + k * .6, .5); g.add(r); } const sn = new THREE.Mesh(lumpy(new THREE.SphereGeometry(1.4, 12, 8), .1), snow); sn.scale.y = .25; g.add(sn); }, 1.8, 4, logFlank(wood, .55), 5.6, 1.1, 1.1); }
});
var ROOMLIGHTS = null;
function spawnRooms() {
  if (ROOMLIGHTS) { for (const l of ROOMLIGHTS) scene.remove(l); ROOMLIGHTS = null; }
  if (FIELD_EXTRA[MAPK]) FIELD_EXTRA[MAPK]();
  const list = ROOMS[MAPK]; if (!list) return;
  for (const r of list) { const g = new THREE.Group(); g.position.set(r.x, 0, r.z); g.rotation.y = r.yaw;
    const k = roomKit(r, g, (ROOM_MAT[r.style] || ROOM_MAT.temple)()); (ROOM_BUILD[r.style] || ROOM_BUILD.temple)(k, g); roomSpills(k, g); walls.push(decoWall(g)); if (r.style === 'shadow') { const pl = new THREE.PointLight(0x9a86d8, 1.1, 11, 1.6); pl.position.set(r.x + Math.sin(r.yaw) * -1.5, 2.6, r.z + Math.cos(r.yaw) * -1.5); scene.add(pl); (ROOMLIGHTS || (ROOMLIGHTS = [])).push(pl); } } /* a cold moonlit glow inside the Shadow realm's ruins, so their rooms read as stone instead of black holes */
  fieldTerrain(); dressField();
}
