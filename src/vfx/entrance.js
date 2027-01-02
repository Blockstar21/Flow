// Effects when fighters enter a round
// Compile every effect shader once per realm before the fight, so the first fireball or wall doesn't stutter (phones especially)
const WARMED = new Set();
function warmShaders() {
  const key = MAPK + ':' + (HI ? 1 : 0) + ':' + WX + ':' + PHASE; if (WARMED.has(key)) return; WARMED.add(key);
  const grp = new THREE.Group(), geo = new THREE.BoxGeometry(.01, .01, .01), seen = new Set();
  const addM = m => { if (!m || seen.has(m)) return; seen.add(m); if (m.isSpriteMaterial) grp.add(new THREE.Sprite(m)); else if (m.isLineBasicMaterial) grp.add(new THREE.Line(geo, m)); else if (m.isMaterial) grp.add(new THREE.Mesh(geo, m)); };
  for (const reg of [pMat, shellMats, haloMat, towerMat, wallMat, debMat, PM, GEARM, travMat]) for (const k in reg) addM(reg[k]);
  for (const m of [boltMat, ruinMat, runeMat]) addM(m);
  grp.position.set(0, -50, 0); scene.add(grp);
  const L = locals[0];
  try { renderer.compile(scene, L ? L.cam : menuCam); } catch (e) {}
  scene.remove(grp); geo.dispose();
}
// round-start entrances: every fighter arrives in their element's style (a lightning strike, a pillar of fire, rocks bursting up, a splash, swirling leaves, rising shadow, a beam of light, a sand twister, a shower of sparks, a whirlwind)
function entranceFx(f) {
  if (!f.body || XR.on) return; const p = f.pos.clone(), g0 = p.clone().setY((p.y || 0) + .08), E = f.E, el = f.el, n = FXK < .6 ? .5 : 1;
  const up = (k, c, sp, h, sz, life, grav) => { for (let i = 0; i < k * n; i++) glow.emit(p.clone().add(new V3(R(-.5, .5), R(0, h), R(-.5, .5))), new V3(R(-sp, sp), R(1, 4) * sp, R(-sp, sp)), c, R(sz * .6, sz), R(life * .6, life), grav); };
  const swirl = (k, c, r, h) => { for (let i = 0; i < k * n; i++) { const a = R(0, 6.28), y = R(0, h); dust.emit(new V3(p.x + Math.cos(a) * r, (p.y || 0) + y, p.z + Math.sin(a) * r), new V3(-Math.sin(a) * 5, R(1, 3), Math.cos(a) * 5), c, R(.12, .25), R(.5, .9), 0, .8, 1.2); } };
  shock(g0.clone(), E.col, 2.4, .45); flashAt(p.clone().setY(p.y + 1), E.col, 3, .3, 10);
  if (el === 'zeus' || el === 'thor') { boltLine(p.clone().add(new V3(R(-1, 1), 22, R(-1, 1))), p.clone().setY(p.y + .2), .3, 1.4); boltLine(p.clone().add(new V3(R(-2, 2), 18, R(-2, 2))), p.clone().setY(p.y + 1), .25); decal(g0, 0x0c0a08, 1.6, 4, .6, false, 'scorch'); up(24, COL.bolt, 2, 1.5, .14, .3, 10); }
  else if (el === 'fire') { up(40, COL.fire, .5, 2.5, .3, .9, -2); up(16, COL.ember, 1, 1, .12, 1.2, -1); decal(g0, 0x0e0805, 1.5, 5, .7, false, 'scorch'); }
  else if (el === 'earth') { debris(g0, 'rock', Math.round(10 * n), 7); decal(g0, 0x1c140e, 1.8, 5, .7, false, 'crack'); for (let i = 0; i < 16 * n; i++) dust.emit(g0.clone().add(rv(.6, 0)), new V3(R(-3, 3), R(1, 3), R(-3, 3)), COL.dirt2, R(.3, .6), R(.6, 1), 2, .7, 1.4); }
  else if (el === 'water' || el === 'poseidon') { for (let i = 0; i < 30 * n; i++) { const a = R(0, 6.28); glow.emit(g0.clone(), new V3(Math.cos(a) * R(2, 4), R(4, 8), Math.sin(a) * R(2, 4)), i % 2 ? COL.ice : (COL.sea || COL.ice2), R(.08, .15), R(.5, .8), 14, .9); } decal(g0, 0x1d4a6a, 1.8, 4, .55, false, 'wet'); }
  else if (el === 'plant') { swirl(30, COL.leaf, 1.1, 2.2); swirl(14, COL.leaf2, .8, 1.6); decal(g0, 0x2f6a28, 1.6, 6, .8, false, 'leaves'); }
  else if (el === 'shadow') { for (let i = 0; i < 30 * n; i++) dust.emit(g0.clone().add(rv(.7, 0)), new V3(R(-.4, .4), R(1, 3), R(-.4, .4)), new THREE.Color(.12, .06, .22), R(.4, .8), R(.8, 1.3), -1, .85, 1.6); decal(g0, 0x0a0612, 1.8, 6, .8, false, 'ink'); }
  else if (el === 'light') { for (let i = 0; i < 30 * n; i++) glow.emit(p.clone().add(new V3(R(-.4, .4), R(0, 8), R(-.4, .4))), new V3(0, R(-6, -2), 0), COL.light || COL.bolt, R(.1, .2), R(.3, .6), 0); decal(g0, 0xffe9a0, 1.8, 3, .9, true, 'ring'); }
  else if (el === 'sand') { swirl(40, COL.sand || COL.dirt2, 1, 2.6); decal(g0, 0x8a6a3a, 1.7, 5, .6, false, 'ripple'); }
  else if (el === 'metal') { for (let i = 0; i < 30 * n; i++) glow.emit(p.clone().setY(p.y + R(.5, 2)), new V3(R(-4, 4), R(1, 5), R(-4, 4)), new THREE.Color(1.6, 1.3, .7), R(.04, .08), R(.3, .6), 18); decal(g0, 0x2a2e34, 1.3, 5, .6, false, 'scratch'); }
  else swirl(30, COL.air, 1.2, 2.5);
}
