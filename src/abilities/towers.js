// Towers that rise under a fighter
const towers = [], strikes = [], boltLines = [];
const towerMat = {
  metal: new THREE.MeshStandardMaterial({ color: 0xa8b4c2, flatShading: true, roughness: .25, metalness: 1 }),
  plant: new THREE.MeshStandardMaterial({ color: 0x6a4a2a, flatShading: true, roughness: .9, emissive: 0x0a2a0a }),
  shadow: new THREE.MeshStandardMaterial({ color: 0x1a1428, flatShading: true, roughness: .5, emissive: 0x2a1450, emissiveIntensity: .6 }),
  light: new THREE.MeshStandardMaterial({ color: 0xfff8e0, flatShading: true, roughness: .1, emissive: 0xffe680, emissiveIntensity: .5, transparent: true, opacity: .85 }),
  sand: new THREE.MeshStandardMaterial({ color: 0xd8b070, flatShading: true, roughness: 1 }),
  earth: new THREE.MeshStandardMaterial({ color: 0x7d6248, flatShading: true, roughness: .95 }),
  fire: new THREE.MeshStandardMaterial({ color: 0x1c1412, emissive: 0xff3a08, emissiveIntensity: .12, flatShading: true, roughness: .55, metalness: .2 }),
  water: new THREE.MeshStandardMaterial({ color: 0xbfeaff, emissive: 0x2a6a90, emissiveIntensity: .6, roughness: .04, metalness: .1, transparent: true, opacity: .82, flatShading: true, envMapIntensity: 1.6 }),
  air: new THREE.MeshStandardMaterial({ color: 0xf4f6ff, roughness: 1, transparent: true, opacity: .55, depthWrite: false }),
  zeus: new THREE.MeshStandardMaterial({ color: 0x4a4e5e, roughness: 1, transparent: true, opacity: .8, emissive: 0x2a2a10, depthWrite: false }),
  poseidon: new THREE.MeshStandardMaterial({ color: 0xe06a5a, roughness: .7, flatShading: true, emissive: 0x15b89a, emissiveIntensity: .15 })
};
// tower pillars: each element raises its own kind of column (rock strata, molten basalt, a wind funnel, an ice crystal, a storm funnel,
// coral, riveted steel, a great tree, an obsidian spire, a light crystal, packed sandstone)
const TOWERX = {};
function towerTex(k) { if (!TOWERX[k]) { try { const f = k === 'lava' ? lavaTex() : FLOORS[k]().map; f.wrapS = f.wrapT = THREE.RepeatWrapping; f.repeat.set(1.5, 1.2); TOWERX[k] = f; } catch (e) { TOWERX[k] = null; } } return TOWERX[k]; }
const TMAT = {};
function towerMatFor(vis) {
  if (TMAT[vis]) return TMAT[vis];
  const S = (o) => new THREE.MeshStandardMaterial(o);
  const m = vis === 'earth' || vis === 'sand' || vis === 'poseidon' || vis === 'plant' ? S({ vertexColors: true, flatShading: true, roughness: .95 })
    : vis === 'fire' ? S({ color: 0x2a1a14, map: towerTex('lava'), emissiveMap: towerTex('lava'), emissive: 0xffffff, emissiveIntensity: .75, roughness: .6, flatShading: true })
    : vis === 'water' ? wallMat.ice
    : vis === 'metal' ? S({ color: 0xc8d0d8, map: towerTex('metal'), roughness: .35, metalness: .8, envMapIntensity: 1.2 })
    : vis === 'shadow' ? S({ color: 0x120a1e, roughness: .12, metalness: .5, flatShading: true, emissive: 0x3a1a6a, emissiveIntensity: .35, envMapIntensity: 1.4 })
    : vis === 'light' ? S({ color: 0xf2dca0, roughness: .08, flatShading: true, emissive: 0xffb040, emissiveIntensity: .22, envMapIntensity: 1.3, metalness: .2 })
    : vis === 'air' ? tornMat(0xf4f6ff, 1, 1) : tornMat(0x6a6e90, 1.1, -1.2);
  return TMAT[vis] = m;
}
function towerMesh(vis, r, h) {
  const funnel = vis === 'air' || vis === 'zeus', hex = vis === 'water' || vis === 'light';
  const g = funnel ? new THREE.LatheGeometry([...Array(10).keys()].map(i => new THREE.Vector2(r * (.55 + Math.pow(i / 9, 1.6) * .75), i / 9 * h)), 24)
    : hex ? new THREE.CylinderGeometry(r * .95, r * 1.05, h, 6, 4) : new THREE.CylinderGeometry(r * .92, r * 1.28, h, vis === 'metal' ? 16 : 18, vis === 'metal' ? 4 : 26);
  if (!funnel) { g.translate(0, h / 2, 0); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); if (y > .01 && y < h - .01 && vis !== 'metal' && !hex) { const a = Math.atan2(z, x), k = 1 + noise(Math.cos(a) * 1.7 + y * .3, Math.sin(a) * 1.7 - y * .4) * .14; q.setX(i, x * k); q.setZ(i, z * k); } } }
  const band = (c, y, cols, w) => c.copy(cols[((Math.floor(y / w) % cols.length) + cols.length) % cols.length]);
  const C = a => a.map(x => new THREE.Color(x).convertSRGBToLinear());
  if (vis === 'earth') { const cs = C([0x6a5038, 0x7d6248, 0x5a4a3c, 0x8a7058]); paint(g, (c, x, y, z) => { band(c, y + noise(x, z) * .4, cs, .55); c.multiplyScalar(.85 + noise(x * 3, y * 3) * .25); }); }
  else if (vis === 'sand') { const cs = C([0xd8b070, 0xc89858, 0xe0c088, 0xb88448]); paint(g, (c, x, y, z) => { band(c, y + Math.sin(Math.atan2(z, x) * 3) * .15, cs, .42); }); }
  else if (vis === 'poseidon') { const cs = C([0xe86a5a, 0xf08a5a, 0xd85a78]); paint(g, (c, x, y, z) => { c.copy(cs[(Math.floor(y * 1.3 + Math.atan2(z, x) * 2) % 3 + 3) % 3]); if (noise(x * 4, y * 4 + z * 4) > .45) c.setRGB(.12, .55, .48); }); }
  else if (vis === 'plant') { const bark = C([0x7a5636, 0x8a6440, 0x6a4a2c]); paint(g, (c, x, y, z) => { c.copy(bark[((Math.floor((Math.atan2(z, x) + 3.2) * 4 + noise(x * 2, y) * 2) % 3) + 3) % 3]); if (y > h - .25) c.setRGB(.5, .38, .22); }); }
  if (vis === 'earth' || vis === 'sand' || vis === 'poseidon' || vis === 'plant') g.computeVertexNormals();
  const m = new THREE.Mesh(g, towerMatFor(vis)); m.castShadow = !funnel; m.receiveShadow = true;
  // extra pieces that make each pillar read at a glance
  if (vis === 'plant') { const lf = pmat('tleaf', { color: new THREE.Color(0x3a7a2a).convertSRGBToLinear(), roughness: .9, flatShading: true }); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, c = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(1, 1), .3, 1.5), lf); c.position.set(Math.cos(a) * r * 1.5, h - .5 + R(-.2, .4), Math.sin(a) * r * 1.5); c.scale.set(1.3, .8, 1.3); m.add(c); }
    const rt = pmat('troot', { color: new THREE.Color(0x4a3220).convertSRGBToLinear(), roughness: .95, flatShading: true }); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + .3, rr = new THREE.Mesh(new THREE.ConeGeometry(.45, 2.4, 5), rt); rr.position.set(Math.cos(a) * r * 1.3, .4, Math.sin(a) * r * 1.3); rr.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); m.add(rr); } }
  else if (vis === 'light' || vis === 'water') { const mat = towerMatFor(vis); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + .4, sh = new THREE.Mesh(new THREE.ConeGeometry(.45, R(1.6, 3), 6).translate(0, 1, 0), mat); sh.position.set(Math.cos(a) * r * 1.05, R(0, h * .5), Math.sin(a) * r * 1.05); sh.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); m.add(sh); } }
  else if (vis === 'shadow') { const gl = energyMat(new THREE.Color(.5, .25, 1), { bands: 6, speed: 2, ns: 2, pow: 1.6, a: .6 }); const sh = new THREE.Mesh(g, gl); sh.scale.set(1.08, 1.01, 1.08); m.add(sh); for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283, sp = new THREE.Mesh(new THREE.ConeGeometry(.35, 2.2, 4).translate(0, 1.1, 0), towerMatFor('shadow')); sp.position.set(Math.cos(a) * r, h - .3, Math.sin(a) * r); sp.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); m.add(sp); } }
  else if (vis === 'metal') { const bolt = pmat('trivet', { color: 0x8a96a4, roughness: .3, metalness: 1 }); for (let ring = 1; ring < 4; ring++) { const b = new THREE.Mesh(new THREE.TorusGeometry(r * (1.28 - .36 * ring / 4) + .04, .09, 6, 24), bolt); b.rotation.x = Math.PI / 2; b.position.y = ring * h / 4; m.add(b); } }
  else if (vis === 'poseidon') { const bm = pmat('tbarn', { color: 0xe8e0d0, roughness: .8 }); for (let k = 0; k < 14; k++) { const a = R(0, 6.283), y = R(.3, h - .4), b = new THREE.Mesh(new THREE.ConeGeometry(.16, .22, 6), bm); b.position.set(Math.cos(a) * r * 1.12, y, Math.sin(a) * r * 1.12); b.rotation.set(Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57); m.add(b); } }
  if (funnel) { const cm = pmat(vis === 'air' ? 'tcloud' : 'tstorm', { color: vis === 'air' ? 0xf6f8ff : 0x4a4e62, roughness: 1, flatShading: true, emissive: vis === 'air' ? 0x202430 : 0x101018 }); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, c = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(1, 1), .25, 1.4), cm); c.position.set(Math.cos(a) * r * 1.1, h - .3, Math.sin(a) * r * 1.1); c.scale.set(1.1, .6, 1.1); m.add(c); }
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.3, r * 1.1, .5, 20), cm); disk.position.y = h - .25; m.add(disk); }
  return m;
}
function spawnTower(o, a) {
  const vis = a.vis, r = 1.7, h = a.h;
  const m = towerMesh(vis, r, h);
  const p = o.pos.clone().setY(0);
  m.position.copy(p).setY(-h); scene.add(m);
  towers.push({ m, p, r, h, t: 0, life: a.life, vis, team: o.team, top: 0 });
  shock(p.clone().setY(.08), IMPACT[vis === 'earth' ? 'rock' : vis === 'water' ? 'ice' : vis === 'fire' ? 'fire' : vis === 'zeus' ? 'bolt' : vis === 'poseidon' ? 'sea' : 'air'], 4, .5); shakeAt(p, .6, 12);
  for (let i = 0; i < 24; i++) burst(p.clone().add(new V3(R(-r, r), .3, R(-r, r))), vis === 'earth' ? 'rock' : vis === 'water' ? 'ice' : vis === 'zeus' ? 'bolt' : vis === 'poseidon' ? 'sea' : vis, 1);
}
function wallFloor(f) { let fl = 0; for (const w of walls) { if (w.h <= 0 || w.mat === 'air' || f.pos.y < w.h - .6) continue; const c = Math.cos(w.yaw), s = Math.sin(w.yaw), dx = f.pos.x - w.p.x, dz = f.pos.z - w.p.z; if (Math.abs(dx * c - dz * s) < w.w / 2 + .15 && Math.abs(dx * s + dz * c) < w.d / 2 + .15) fl = Math.max(fl, w.h); } return fl; }
function towerFloor(f) { let fl = 0; for (const t of towers) if (Math.hypot(f.pos.x - t.p.x, f.pos.z - t.p.z) < t.r + .2 && f.pos.y >= t.top - 1.2) fl = Math.max(fl, t.top); return fl; }
function towerPush(f) { for (const t of towers) { const dx = f.pos.x - t.p.x, dz = f.pos.z - t.p.z, d = Math.hypot(dx, dz), rr = t.r + .55; if (d < rr && f.pos.y < t.top - 1.2) { const k = rr / (d || 1); f.pos.x = t.p.x + dx * k; f.pos.z = t.p.z + dz * k; if (d > 1e-4 && f.hv) { const nx = dx / d, nz = dz / d, vn = f.hv.x * nx + f.hv.z * nz; if (vn < 0) { f.hv.x -= nx * vn; f.hv.z -= nz * vn; } } } } }
function updateTowers(dt) {
  for (let i = towers.length - 1; i >= 0; i--) {
    const t = towers[i]; t.t += dt; t.life -= dt;
    const k = Math.min(1, t.t / .45) * Math.min(1, Math.max(0, t.life) / .5);
    t.top = t.h * k; t.m.position.y = t.top - t.h;
    if (t.vis === 'air' || t.vis === 'zeus') t.m.rotation.y += dt * 4;
    if (t.vis === 'zeus' && Math.random() < dt * 3) boltLine(new V3(t.p.x + R(-1, 1), t.top, t.p.z + R(-1, 1)), new V3(t.p.x + R(-2, 2), R(0, t.top * .6), t.p.z + R(-2, 2)), .15);
    if (Math.random() < dt * 12) {
      const a = R(0, 6.28), q = new V3(t.p.x + Math.cos(a) * t.r, R(0, t.top), t.p.z + Math.sin(a) * t.r);
      if (t.vis === 'fire') glow.emit(q, new V3(0, R(1, 3), 0), Math.random() < .5 ? COL.fire : COL.fire2, R(.3, .6), R(.4, .7));
      else if (t.vis === 'air') dust.emit(q, new V3(-Math.sin(a) * 5, 1, Math.cos(a) * 5), COL.air, R(.4, .8), .6, 0, .6, 2);
      else if (t.vis === 'water') glow.emit(q, rv(.3), COL.ice, R(.15, .3), .6, 2);
      else if (t.vis === 'zeus') glow.emit(q, rv(2), COL.bolt, R(.15, .3), .2);
      else if (t.vis === 'poseidon') dust.emit(q, new V3(0, -1, 0), COL.sea, R(.15, .3), .6, 6);
      else dust.emit(q, rv(.4), COL.dirt, R(.2, .4), .6, 8);
    }
    if (t.life <= 0) { scene.remove(t.m); t.m.geometry.dispose(); towers.splice(i, 1); }
  }
}
