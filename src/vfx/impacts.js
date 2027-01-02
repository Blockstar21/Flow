// Debris, scorch marks and decals
const IMPACT = { bolt: 0xffe14a, trident: 0x6fe8d0, dolphin: 0x6fe8d0, tsunami: 0x9ff0ff, sea: 0x6fe8d0, spikeline: 0xc8a26a, gust: 0xffffff, fire: 0xff7a2a, ice: 0x7ad0ff, rock: 0xc8a26a, air: 0xffffff, tornado: 0xe8dcc8 };
const TRAIL = { fire: C(0xffa040), ice: C(0x9fe0ff), rock: C(0xb08a60), air: C(0xffffff), gust: C(0xffffff) };
// Physical debris chunks (pooled) and ground decals (scorch marks, puddles, frost)
const DEBRIS = [], DECALS = [], debGeo = new THREE.DodecahedronGeometry(.16, 0), decGeo = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
const debMat = { rock: new THREE.MeshStandardMaterial({ color: 0x7a5e44, flatShading: true, roughness: .95 }), ice: new THREE.MeshStandardMaterial({ color: 0xd8f2ff, emissive: 0x3a90c0, emissiveIntensity: .5, flatShading: true, roughness: .1 }), ember: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .9, .3), toneMapped: false }), metal: new THREE.MeshStandardMaterial({ color: 0xc8d2dc, flatShading: true, roughness: .3, metalness: .7 }) };
function debris(p, kind, n, spd = 6) {
  for (let k = 0; k < n; k++) {
    if (FXK < 1 && Math.random() > FXK) continue;
    let d = DEBRIS.find(x => !x.on); if (!d) { if (DEBRIS.length >= 70) break; d = { m: new THREE.Mesh(debGeo), v: new V3(), on: false }; d.m.castShadow = true; scene.add(d.m); DEBRIS.push(d); }
    d.on = true; d.t = R(1.1, 1.8); d.m.material = debMat[kind]; d.m.visible = true; d.m.position.copy(p).add(rv(.25, .2)); d.m.scale.setScalar(R(.6, 1.5)); d.v.set(R(-1, 1), R(.6, 1.4), R(-1, 1)).multiplyScalar(spd); d.spin = R(4, 12);
  }
}
// Painted ground marks, one look per element: cracks, frost, scorch, wet splashes, ink, glyphs, ripples
const DTEX = {};
function decalTex(kind) {
  if (DTEX[kind]) return DTEX[kind];
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), h = N / 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const blob = (r, pts, jit, a) => { x.beginPath(); for (let i = 0; i <= pts; i++) { const t = i / pts * Math.PI * 2, rr = r * rnd(1 - jit, 1 + jit); i ? x.lineTo(h + Math.cos(t) * rr, h + Math.sin(t) * rr) : x.moveTo(h + Math.cos(t) * rr, h + Math.sin(t) * rr); } x.closePath(); x.fillStyle = `rgba(255,255,255,${a})`; x.fill(); };
  const soft = (r0, r1, a) => { const g = x.createRadialGradient(h, h, r0, h, h, r1); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, N, N); };
  const fork = (x0, y0, ang, len, w, depth) => { let px = x0, py = y0; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); const st = 6; for (let i = 0; i < st; i++) { ang += rnd(-.5, .5); px += Math.cos(ang) * len / st; py += Math.sin(ang) * len / st; x.lineTo(px, py); if (depth > 0 && Math.random() < .35) fork(px, py, ang + rnd(-.9, .9), len * .45, w * .6, depth - 1); } x.stroke(); };
  x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  if (kind === 'crack') { soft(0, h * .5, .5); for (let i = 0; i < 7; i++) fork(h, h, i / 7 * 6.28 + rnd(-.3, .3), h * rnd(.6, .95), 3.2, 2); }
  else if (kind === 'scorch') { soft(0, h * .95, .85); blob(h * .55, 22, .35, .6); for (let i = 0; i < 14; i++) { const a = rnd(0, 6.28), d = rnd(h * .5, h * .9); x.beginPath(); x.arc(h + Math.cos(a) * d, h + Math.sin(a) * d, rnd(2, 6), 0, 7); x.fillStyle = 'rgba(255,255,255,.5)'; x.fill(); } }
  else if (kind === 'embers') { for (let i = 0; i < 9; i++) fork(h, h, rnd(0, 6.28), h * rnd(.3, .7), 2.2, 1); soft(0, h * .3, .9); }
  else if (kind === 'frost') { soft(0, h * .7, .35); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + rnd(-.1, .1), L = h * rnd(.55, .95); x.lineWidth = 2.2; x.beginPath(); x.moveTo(h, h); x.lineTo(h + Math.cos(a) * L, h + Math.sin(a) * L); x.stroke(); for (let k = 1; k < 4; k++) { const d = L * k / 4, bx = h + Math.cos(a) * d, by = h + Math.sin(a) * d, bl = L * .22 * (1 - k / 5); x.lineWidth = 1.4; for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(a + sg * .7) * bl, by + Math.sin(a + sg * .7) * bl); x.stroke(); } } } }
  else if (kind === 'wet') { blob(h * .62, 26, .22, .55); for (let i = 0; i < 18; i++) { const a = rnd(0, 6.28), d = rnd(h * .65, h * .95); x.beginPath(); x.arc(h + Math.cos(a) * d, h + Math.sin(a) * d, rnd(1.5, 5), 0, 7); x.fillStyle = 'rgba(255,255,255,.6)'; x.fill(); } }
  else if (kind === 'ring') { x.lineWidth = 5; x.beginPath(); x.arc(h, h, h * .8, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(h, h, h * .62, 0, 7); x.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; x.save(); x.translate(h + Math.cos(a) * h * .71, h + Math.sin(a) * h * .71); x.rotate(a); x.fillStyle = '#fff'; x.fillRect(-3, -6, 6, 12); x.restore(); } x.lineWidth = 2.5; for (const o of [0, Math.PI / 3]) { x.beginPath(); for (let i = 0; i < 3; i++) { const a = o + i / 3 * 6.283; const px = h + Math.cos(a) * h * .5, py = h + Math.sin(a) * h * .5; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.stroke(); } soft(0, h * .35, .6); }
  else if (kind === 'ink') { blob(h * .48, 30, .45, .85); for (let i = 0; i < 10; i++) { const a = rnd(0, 6.28), d = rnd(h * .45, h * .9); x.beginPath(); x.arc(h + Math.cos(a) * d, h + Math.sin(a) * d, rnd(2, 7), 0, 7); x.fillStyle = 'rgba(255,255,255,.8)'; x.fill(); x.lineWidth = rnd(2, 4); x.beginPath(); x.moveTo(h + Math.cos(a) * h * .4, h + Math.sin(a) * h * .4); x.lineTo(h + Math.cos(a) * d, h + Math.sin(a) * d); x.stroke(); } }
  else if (kind === 'ripple') { for (let r = h * .9; r > 6; r -= rnd(6, 10)) { x.lineWidth = rnd(1.5, 3.5); x.strokeStyle = `rgba(255,255,255,${.25 + (1 - r / h) * .5})`; x.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * 6.28, rr = r + Math.sin(t * 5 + r) * 2; i ? x.lineTo(h + Math.cos(t) * rr, h + Math.sin(t) * rr) : x.moveTo(h + Math.cos(t) * rr, h + Math.sin(t) * rr); } x.stroke(); } soft(0, h * .5, .4); }
  else if (kind === 'leaves') { soft(0, h * .7, .35); for (let i = 0; i < 16; i++) { const a = rnd(0, 6.28), d = rnd(4, h * .85); x.save(); x.translate(h + Math.cos(a) * d, h + Math.sin(a) * d); x.rotate(rnd(0, 6.28)); x.beginPath(); x.ellipse(0, 0, rnd(3, 5), rnd(7, 11), 0, 0, 7); x.fillStyle = `rgba(255,255,255,${rnd(.6, 1)})`; x.fill(); x.restore(); } }
  else if (kind === 'scratch') { for (let i = 0; i < 9; i++) { const a = rnd(-.4, .4) + (i % 2) * Math.PI, L = rnd(h * .5, h * .9), o = rnd(-h * .4, h * .4); x.lineWidth = rnd(1, 2.5); x.beginPath(); x.moveTo(h - Math.cos(a) * L * .5 - Math.sin(a) * o, h - Math.sin(a) * L * .5 + Math.cos(a) * o); x.lineTo(h + Math.cos(a) * L * .5 - Math.sin(a) * o, h + Math.sin(a) * L * .5 + Math.cos(a) * o); x.stroke(); } soft(0, h * .3, .5); }
  else soft(0, h, 1);
  const t = new THREE.CanvasTexture(c); return DTEX[kind] = t;
}
function decal(p, col, r, life, op = .55, add = false, kind) {
  const fl = ROOMS[MAPK] ? floorAt(p.x, p.z, Math.max(0, p.y) + .3) : 0; // scorch marks and cracks land on whatever floor is under them: a platform, a step or a slab of paving, not the ground beneath it
  if (p.y > fl + 1.2) return;
  if (!add && kind === 'crack' && (col === 0x1a140e || col === 0x1c140e || col === 0x2a2016 || col === 0x3a2a18)) col = COL.dirt2.clone().multiplyScalar(col === 0x3a2a18 ? .45 : .35).convertSRGBToLinear(); /* landing, knockdown and impact cracks take a dark shade of this arena's own ground, blue-grey in ice, near-black in lava rock, instead of one brown everywhere */
  const m = new THREE.Mesh(decGeo, new THREE.MeshBasicMaterial({ color: col, map: kind ? decalTex(kind) : null, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !add }));
  m.position.set(p.x, fl + .05 + DECALS.length * .0005, p.z); m.renderOrder = 2; m.scale.setScalar(r); m.rotation.y = R(0, 6); scene.add(m); DECALS.push({ m, t: life, max: life, op });
  if (DECALS.length > (MOBILE ? 18 : 30)) { const o = DECALS.shift(); scene.remove(o.m); o.m.material.dispose(); }
}
// a scuff left on a wall where a foot kicked off it: found by looking along the push-off for the wall's real surface, so it never floats in the air
const _wmRay = new THREE.Raycaster();
function wallMark(f, n) {
  if (REPLAY || !n) return; const o = f.pos.clone().add(_cp5.set(0, .55, 0)), ms = []; for (const w of walls) if (w.m && w.m.isMesh && w.p.distanceToSquared(f.pos) < 64) ms.push(w.m); if (!ms.length) return;
  _wmRay.set(o, _cp6.copy(n).negate()); _wmRay.far = 1.4; const h = _wmRay.intersectObjects(ms, false)[0]; if (!h) return;
  const wn = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : n.clone(); if (Math.abs(wn.y) > .5) return;
  const wk = WALL_FX[MAPK], col = wk === 'frost' ? 0xd8f0ff : wk === 'metal' ? 0x1a1c20 : wk === 'sand' ? 0x5a4020 : 0x1c140e;
  const m = new THREE.Mesh(decGeo, new THREE.MeshBasicMaterial({ color: col, map: decalTex(wk === 'frost' ? 'frost' : 'crack'), transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
  m.position.copy(h.point).addScaledVector(wn, .02); m.lookAt(_cp7.copy(m.position).add(wn)); m.rotateX(Math.PI / 2); m.rotateY(R(0, 6)); m.scale.setScalar(R(.55, .7)); m.renderOrder = 2; scene.add(m); DECALS.push({ m, t: 6, max: 6, op: .6 });
  if (DECALS.length > (MOBILE ? 18 : 30)) { const e = DECALS.shift(); scene.remove(e.m); e.m.material.dispose(); }
  const nr = FXK < .6 ? 5 : 10; for (let k = 0; k < nr; k++) { const v = wn.clone().multiplyScalar(R(1.5, 3)).add(rv(1.5, 1.5)); if (wk === 'metal') glow.emit(h.point.clone(), v.multiplyScalar(1.4), k % 2 ? COL.fire2 : COL.bolt, R(.03, .07), R(.2, .35), 14); else if (wk === 'frost') glow.emit(h.point.clone(), v, COL.ice, R(.05, .1), R(.3, .5), 4); else if (wk === 'leaf') dust.emit(h.point.clone(), v, k % 2 ? COL.leaf : COL.leaf2, R(.1, .18), R(.8, 1.2), 3, .9); else if (wk === 'sand') dust.emit(h.point.clone(), v, k % 2 ? COL.sand : COL.sand2, R(.12, .22), R(.5, .8), 8, .8); else glow.emit(h.point.clone(), v, COL.dirt2, R(.04, .08), R(.4, .6), 12); } // and a burst of whatever the wall is made of: sparks off metal, frost off ice, leaves off overgrown stone, sand off the pyramids, grit off rock
}
// running along a wall, each footfall presses a short boot scuff into the stone, so a wall run leaves a line of steps along the wall that fades
function wallStep(f, n, fp) {
  if (REPLAY) return; const ms = []; for (const w of walls) if (w.m && w.m.isMesh && w.p.distanceToSquared(f.pos) < 64) ms.push(w.m); if (!ms.length) return;
  _wmRay.set(_cp5.copy(fp).addScaledVector(n, .3), _cp7.copy(n).negate()); _wmRay.far = 1.2; const h = _wmRay.intersectObjects(ms, false)[0]; if (!h) return;
  const wn = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : n.clone(); if (Math.abs(wn.y) > .4) return; const wk = WALL_FX[MAPK], col = wk === 'frost' ? 0xe0f4ff : wk === 'metal' ? 0x15171a : wk === 'sand' ? 0x5a4020 : 0x1c140e;
  const m = new THREE.Mesh(scrGeo, new THREE.MeshBasicMaterial({ color: col, map: PRINTS.m.material.map, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
  const hv = f.hv ? _cp6.set(f.hv.x, 0, f.hv.z) : _cp6.set(0, 0, 1); m.position.copy(h.point).addScaledVector(wn, .02); m.lookAt(_cp4.copy(m.position).add(wn)); { const up = new V3(0, 1, 0).applyQuaternion(m.quaternion), rt = new V3(1, 0, 0).applyQuaternion(m.quaternion); m.rotateZ(Math.atan2(hv.dot(rt), hv.dot(up)) * -1 + Math.PI); }
  m.material.opacity = .62; m.scale.set(.32, .56, 1); m.renderOrder = 2; scene.add(m); DECALS.push({ m, t: 4, max: 4, op: .62 });
  if (DECALS.length > (MOBILE ? 18 : 30)) { const e = DECALS.shift(); scene.remove(e.m); e.m.material.dispose(); }
}
// sliding down a wall, the hand and the boot dragging on it leave two short scrape streaks running down the wall, frosty on ice, dark on rock and metal
const scrGeo = new THREE.PlaneGeometry(1, 1);
function wallScrape(f, n) {
  const ms = []; for (const w of walls) if (w.m && w.m.isMesh && w.p.distanceToSquared(f.pos) < 64) ms.push(w.m); if (!ms.length) return;
  const sd = _cp4.set(-n.z, 0, n.x), wk = WALL_FX[MAPK], col = wk === 'frost' ? 0xe0f4ff : wk === 'metal' ? 0x15171a : wk === 'sand' ? 0x5a4020 : 0x1c140e;
  for (const [hy, so, ln] of [[1.25, .22, .5], [.25, -.12, .42]]) { // the hand up high and to one side, the boot low
    _wmRay.set(_cp5.copy(f.pos).add(_cp6.set(sd.x * so, hy, sd.z * so)), _cp7.copy(n).negate()); _wmRay.far = 1.3; const h = _wmRay.intersectObjects(ms, false)[0]; if (!h) continue;
    const wn = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : n.clone(); if (Math.abs(wn.y) > .4) continue;
    const m = new THREE.Mesh(scrGeo, new THREE.MeshBasicMaterial({ color: col, map: SKIDS.m.material.map, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
    m.position.copy(h.point).addScaledVector(wn, .02).y += ln * .35; m.lookAt(_cp6.copy(m.position).add(wn)); m.rotateZ(R(-.08, .08)); m.scale.set(R(.2, .26), ln * 1.15, 1); m.renderOrder = 2; scene.add(m); DECALS.push({ m, t: 5, max: 5, op: .55 });
    if (DECALS.length > (MOBILE ? 18 : 30)) { const e = DECALS.shift(); scene.remove(e.m); e.m.material.dispose(); }
  }
}
// Every element leaves its own mark where it lands
function impactFx(p, sh, big) {
  if (p.y < 1.5) tuftPush(p, 1.4 + big * 1.4, 9 + big * 10); // the blast of a landing attack shoves the grass flat around it
  const up = (n, c, sp, sz, life, grav, a = 1) => { for (let k = 0; k < n; k++) glow.emit(p.clone().setY(Math.max(.15, p.y)), new V3(R(-sp, sp), R(sp * .6, sp * 1.6), R(-sp, sp)), c, sz * R(.7, 1.3), life * R(.7, 1.2), grav, a); };
  if (sh === 'rock' || sh === 'spikeline') { debris(p, 'rock', Math.round(7 * big), 6); decal(p, 0x1c140e, 1.3 * big, 7, .7, false, 'crack'); }
  else if (sh === 'ice') { debris(p, 'ice', Math.round(6 * big), 5); decal(p, 0xdff6ff, 1.4 * big, 6, .75, false, 'frost'); decal(p, 0x3a90c0, .8 * big, 1.2, .5, true); }
  else if (sh === 'fire') { debris(p, 'ember', Math.round(5 * big), 5); decal(p, 0x0e0805, 1.25 * big, 7, .75, false, 'scorch'); decal(p, 0xff5a10, 1.1 * big, 2.2, .9, true, 'embers'); for (let k = 0; k < 6; k++) glow.emit(p.clone().add(rv(.4, 0)), new V3(R(-.3, .3), R(1.5, 3), R(-.3, .3)), COL.smoke, R(.5, .9), R(.6, 1), -.5, .25, 2); }
  else if (sh === 'tsunami' || sh === 'water' || sh === 'dolphin' || sh === 'trident' || sh === 'sea') { decal(p, 0x1d4a6a, 1.6 * big, 4, .55, false, 'wet'); for (let k = 0; k < 16; k++) glow.emit(p.clone().setY(.2), new V3(R(-3, 3), R(4, 8), R(-3, 3)), k % 2 ? COL.ice : COL.ice2, R(.15, .3), .7, 18, .9); }
  else if (sh === 'bolt') { decal(p, 0x0c0a08, 1.2 * big, 6, .65, false, 'scorch'); decal(p, 0xffe14a, 1.5 * big, .9, 1, true, 'crack'); up(14, COL.bolt || C(0xffe14a), 6, .12, .35, 20); }
  else if (sh === 'blade') { debris(p, 'metal', Math.round(4 * big), 6); decal(p, 0x2a2e34, 1 * big, 5, .6, false, 'scratch'); up(18, COL.metal, 7, .09, .45, 26); up(6, COL.light2, 4, .14, .25, 10); }
  else if (sh === 'vine' || sh === 'thorn') { decal(p, 0x2f6a28, 1.3 * big, 6, .8, false, 'leaves'); for (let k = 0; k < 10; k++) dust.emit(p.clone().setY(.4), new V3(R(-2.5, 2.5), R(2, 4.5), R(-2.5, 2.5)), k % 2 ? COL.leaf : COL.leaf2, R(.12, .22), R(1, 1.6), 3, .9); }
  else if (sh === 'shade') { decal(p, 0x0a0612, 1.4 * big, 6, .8, false, 'ink'); decal(p, 0x6a4ad0, 1.2 * big, 1.4, .7, true, 'ink'); up(10, COL.shade, 2.5, .25, .8, -2, .8); }
  else if (sh === 'light') { decal(p, 0xffe9a0, 1.6 * big, 2.4, .9, true, 'ring'); up(14, COL.light, 3, .14, .7, -3); }
  else if (sh === 'sand') { decal(p, 0x8a6a3a, 1.5 * big, 6, .6, false, 'ripple'); for (let k = 0; k < 14; k++) dust.emit(p.clone().setY(.3), new V3(R(-3, 3), R(2, 5), R(-3, 3)), k % 2 ? COL.sand : COL.sand2, R(.12, .25), R(.6, 1.1), 12, .9); }
  else if (sh === 'tornado' || sh === 'gust' || sh === 'air') { if (p.y < 1.2) decal(p, 0xffffff, 1.6 * big, 1.6, .35, true, 'ripple'); }
}
function updateDebris(dt) {
  for (const d of DEBRIS) { if (!d.on) continue; d.t -= dt; d.v.y -= 22 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.spin * dt; d.m.rotation.z += d.spin * .7 * dt;
    if (d.m.position.y < .08) { d.m.position.y = .08; d.v.y *= -.35; d.v.x *= .6; d.v.z *= .6; d.spin *= .6; }
    if (d.t < .3) d.m.scale.multiplyScalar(Math.pow(.02, dt)); if (d.t <= 0) { d.on = false; d.m.visible = false; } }
  for (let i = DECALS.length - 1; i >= 0; i--) { const e = DECALS[i]; e.t -= dt; e.m.material.opacity = e.op * Math.min(1, e.t / (e.max * .4)); if (e.t <= 0) { scene.remove(e.m); e.m.material.dispose(); DECALS.splice(i, 1); } }
}
