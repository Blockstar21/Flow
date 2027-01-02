// Footprints, skid marks and ground that reacts
// ---------- Footprints and surfaces that react to fighters ----------
const PRINTS = (() => {
  const N = HI ? 220 : 90, g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const sole = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); const pad = (cx, cy, rx, ry, a) => { x.save(); x.translate(cx, cy); x.scale(1, ry / rx); const gr = x.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.65, `rgba(255,255,255,${a * .85})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, rx, 0, 7); x.fill(); x.restore(); }; pad(33, 102, 21, 25, 1); pad(30, 64, 13, 20, .55); pad(30, 26, 17, 20, .95); return new THREE.CanvasTexture(c); })(); // a sole-shaped print: the ball of the foot, a lighter arch, and the heel
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: sole, color: 0xffffff, transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N);
  const o = new THREE.Object3D(); o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < N; i++) { m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color(0)); }
  m.frustumCulled = false; m.renderOrder = 2; scene.add(m); // drawn after the floor mosaic in the middle of each arena, which used to cover them
  return { m, N, i: 0, life: new Float32Array(N), data: [], o };
})();
// both feet together: a jump presses a pair of prints in as the feet push off, and a landing presses a pair in where they come down (deeper looking the harder the drop)
function feetPair(f, hard) {
  if (REPLAY || !f.body || (f.floor || 0) > .1 || f.burrow > 0 || onIce(f)) return; const col = f.wetT > 0 ? 0x2a3440 : PRINTCOL[MAPK]; if (col == null) return; const sb = styleBones(f.body); if (!sb.lFoot || !sb.rFoot) return;
  for (const ft of [sb.lFoot, sb.rFoot]) { const p = ft.getWorldPosition(_cp5); addPrintAt(p.x, p.z, f.yaw + R(-.15, .15), col); if (hard > .5) addPrintAt(p.x + R(-.04, .04), p.z + R(-.04, .04), f.yaw + R(-.1, .1), col); }
}
// skid streaks: a hard stop or a skidding landing scrapes two short streaks into the ground under the feet, which fade after a few seconds
const SKIDS = (() => {
  const N = HI ? 60 : 24, g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 5; i++) { const cx = 16 + (i - 2) * 3.2, gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.25, `rgba(255,255,255,${.35 + Math.random() * .3})`); gr.addColorStop(.85, `rgba(255,255,255,${.55 + Math.random() * .35})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(cx - 1.4, 4 + Math.random() * 10, 2.8, 116 - Math.random() * 14); } // a few ragged scrape lines, faint where the slide starts and heavier where the foot dug in
  { const gr = x.createRadialGradient(16, 64, 2, 16, 64, 30); gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 128); }
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xffffff, transparent: true, opacity: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N);
  const o = new THREE.Object3D(); o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < N; i++) { m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color(0)); }
  m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
  return { m, N, i: 0, life: new Float32Array(N), data: [], o };
})();
function addSkid(f, x, z, yaw, len, wid) {
  if (REPLAY || (f.floor || 0) > .1 || f.burrow > 0 || onIce(f)) return; const col = PRINTCOL[MAPK] != null ? PRINTCOL[MAPK] : 0x5a4a3a, S = SKIDS, i = S.i; S.i = (i + 1) % S.N; S.life[i] = FXK < .6 ? 4 : 7;
  S.data[i] = { x, z, yaw, len, wid }; S.m.setColorAt(i, new THREE.Color(col)); S.m.instanceColor.needsUpdate = true;
}
function skidPair(f, ang, len, ahead) { const fx = Math.sin(ang), fz = Math.cos(ang), cx = f.pos.x + fx * (ahead + len / 2), cz = f.pos.z + fz * (ahead + len / 2); for (const sd of [-1, 1]) addSkid(f, cx + fz * sd * .13 + R(-.03, .03), cz - fx * sd * .13 + R(-.03, .03), ang + R(-.06, .06), len * R(.85, 1.1), R(.17, .22)); }
function skidsTick(dt) { const S = SKIDS, o = S.o; let dirty = false; for (let i = 0; i < S.N; i++) { if (S.life[i] <= 0) continue; S.life[i] -= dt; const d = S.data[i], k = Math.max(0, Math.min(1, S.life[i] / 2.5)); o.position.set(d.x, .044, d.z); o.rotation.set(0, d.yaw, 0); o.scale.set(d.wid * k, 1, d.len * (.6 + .4 * k)); o.updateMatrix(); S.m.setMatrixAt(i, o.matrix); dirty = true; } if (dirty) S.m.instanceMatrix.needsUpdate = true; }
const PRINTCOL = { sea: 0x5a6a60, thor: 0x8a8680, sand: 0x5a3c18, water: 0xdff4ff, fire: 0x141010, plant: 0x3a5a2a, earth: 0x5a4030, shadow: 0x0a0812, metal: 0x2a2420, light: 0xc8b890, air: 0x8a8a90, zeus: 0x8a8680 };
function addPrintAt(x, z, yaw, col) { const P = PRINTS, i = P.i; P.i = (i + 1) % P.N; P.life[i] = 9; P.data[i] = { x, z, yaw }; P.m.setColorAt(i, new THREE.Color(col)); P.m.instanceColor.needsUpdate = true; }
function addPrint(x, z, yaw, side, col) {
  const P = PRINTS, i = P.i; P.i = (i + 1) % P.N; P.life[i] = 9;
  P.data[i] = { x: x + Math.cos(yaw) * .16 * side, z: z - Math.sin(yaw) * .16 * side, yaw };
  P.m.setColorAt(i, new THREE.Color(col)); P.m.instanceColor.needsUpdate = true;
}
function printsTick(dt) {
  skidsTick(dt);
  if (CAUS) CAUS.material.uniforms.uT.value += dt * .55;
  STIR.length = 0; for (const f of fighters) { if (!f.alive || !f.hv || REPLAY) continue; const sp = Math.hypot(f.hv.x, f.hv.z); if (sp > 5.5) STIR.push(f.pos.x, f.pos.z, f.hv.x, f.hv.z, Math.min(1.6, (sp - 5.5) * .2 + .4)); }
  tuftsTick(dt);
  ivyTick(dt);
  const P = PRINTS, o = P.o; let dirty = false;
  for (let i = 0; i < P.N; i++) { if (P.life[i] <= 0) continue; P.life[i] -= dt; const d = P.data[i], k = Math.max(0, Math.min(1, P.life[i] / 2.5)); o.position.set(d.x, .045, d.z); o.rotation.set(0, d.yaw, 0); o.scale.set(.14 * k, 1, .24 * k); o.updateMatrix(); P.m.setMatrixAt(i, o.matrix); dirty = true; }
  if (dirty) P.m.instanceMatrix.needsUpdate = true;
}
function surfaceTick(f, dt) {
  if (!f.alive || !f.grounded || f.burrow > 0 || (f.floor || 0) > .1) { f.stepD = 0; return; }
  const sp = Math.hypot(f.v.x, f.v.z); if (sp < .5) return;
  f.stepD = (f.stepD || 0) + sp * dt; if (f.stepD < .78) return; f.stepD = 0; f.stepSide = -(f.stepSide || 1);
  const key = Object.keys(MAPS).find(k => MAPS[k] === CUR) || 'temple', foot = f.pos.clone().setY((f.floor || 0) + .08);
  // puddles from water attacks: splash and get wet
  for (const d of DECALS) { const c = d.m.material.color; if (c.b > c.r + .2 && d.m.position.distanceTo(foot) < d.m.scale.x * .9) { f.wetT = 2.5; for (let k = 0; k < 10; k++) dust.emit(foot.clone().add(rv(.2, 0)), new V3(R(-2, 2), R(2, 4), R(-2, 2)), COL.ice, R(.08, .16), .45, 12); shock(foot.clone(), 0x9fdcff, 1.3, .5); break; }
  }
  const wet = f.wetT > 0, ice = onIce(f), col = wet ? 0x2a3440 : PRINTCOL[key];
  const tvc = f.travK > .5 && TRAV[f.el] && !TRAV[f.el].board ? ({ bolt: 0xffe27a, fire: 0x2a1408, light: 0xfff2c4 })[TRAV[f.el].fx] : undefined; /* a thunder run or lightning streak leaves glowing yellow steps, a flame dash scorched ones, a light run bright ones */
  if (tvc === 0x2a1408 && !REPLAY) for (let k = 0; k < 3; k++) glow.emit(foot.clone().add(rv(.12, 0)), new V3(R(-.3, .3), R(.6, 1.4), R(-.3, .3)), COL.ember, R(.04, .08), R(.5, .9), -.5);
  if (!REPLAY && !f.travK && (FXK >= .6 || Math.random() < .5)) { const el = f.el; /* each fighter's own element shows in their footsteps: Fire's boots leave faint scorch and a stray ember, Plant's a few petals, the storm fighters a crackle of static, Light a glint */
    if (el === 'fire' && !wet) glow.emit(foot.clone().add(rv(.1, 0)), new V3(R(-.4, .4), R(.8, 1.8), R(-.4, .4)), COL.ember, R(.03, .06), R(.3, .5), -1);
    else if (el === 'plant') dust.emit(foot.clone().add(rv(.12, .02)), new V3(R(-.5, .5), R(.5, 1.1), R(-.5, .5)), Math.random() < .5 ? (COL._pt1 || (COL._pt1 = C(0xf0a8c8))) : (COL._pt2 || (COL._pt2 = C(0xfff2a0))), R(.05, .08), R(.6, 1), 2.5, 1, 0);
    else if (el === 'zeus' || el === 'thor') glow.emit(foot.clone().add(rv(.12, 0)), new V3(R(-1.2, 1.2), R(.3, 1), R(-1.2, 1.2)), el === 'zeus' ? COL.bolt : (COL._th || (COL._th = C(0xa8d8ff))), R(.02, .04), R(.1, .18), 0);
    else if (el === 'light') glow.emit(foot.clone().add(rv(.12, .03)), new V3(R(-.3, .3), R(.5, 1.2), R(-.3, .3)), COL._liG || (COL._liG = C(0xfff0b8)), R(.03, .05), R(.4, .6), -.5); }
  const pc = tvc != null ? tvc : f.el === 'fire' && !wet && !f.travK && col != null ? 0x1a1008 : col != null && !(ice && !wet) && !f.travK ? col : null; f._prC = pc; f._prT = .6; if (pc != null && !f._prFoot) addPrint(f.pos.x, f.pos.z, f.yaw, f.stepSide, pc); // fighters with feet leave each print where that foot actually comes down (in the motion code); this is the fallback
  if (FXK < .6 && Math.random() > FXK) return;
  if (key === 'sand') for (let k = 0; k < 5; k++) dust.emit(foot.clone().add(rv(.2, 0)), new V3(R(-1, 1), R(.5, 1.5), R(-1, 1)), COL.sand, R(.15, .3), .5, 3, .6, 1.5);
  else if (key === 'water') { if (ice) { for (let k = 0; k < 4; k++) glow.emit(foot.clone().add(rv(.3, 0)), rv(1.2, .6), COL.ice, R(.05, .1), .4, 4); if (f.stepSide > 0) shock(foot.clone(), 0xbfeaff, 1.1, .6); } else for (let k = 0; k < 4; k++) dust.emit(foot.clone().add(rv(.2, 0)), new V3(R(-.8, .8), R(.6, 1.4), R(-.8, .8)), COL.air, R(.1, .22), .55, 3, .8, 1); }
  else if (key === 'fire') for (let k = 0; k < 3; k++) glow.emit(foot.clone().add(rv(.2, 0)), new V3(R(-.6, .6), R(1, 2.5), R(-.6, .6)), Math.random() < .5 ? COL.fire : COL.fire2, R(.05, .1), R(.4, .8), -1);
  else if (key === 'plant') for (let k = 0; k < 2; k++) dust.emit(foot.clone().add(rv(.2, 0)), new V3(R(-.6, .6), R(.6, 1.2), R(-.6, .6)), Math.random() < .5 ? COL.leaf : COL.leaf2, R(.06, .12), .6, 3);
  else if (key === 'earth' || key === 'air') for (let k = 0; k < 2; k++) dust.emit(foot.clone().add(rv(.2, 0)), new V3(R(-.5, .5), R(.3, .8), R(-.5, .5)), COL.dirt2, R(.15, .3), .4, 0, .5, 1.5);
  else if (key === 'shadow') for (let k = 0; k < 2; k++) dust.emit(foot.clone().add(rv(.18, 0)), new V3(R(-.4, .4), R(.3, .7), R(-.4, .4)), COL._shM || (COL._shM = C(0x2a2038)), R(.25, .4), R(.6, .9), -.4, .45, 1.8); /* steps in the shadow realm stir up curls of dark mist */
  else if (key === 'light') for (let k = 0; k < 3; k++) glow.emit(foot.clone().add(rv(.2, .03)), new V3(R(-.5, .5), R(.6, 1.6), R(-.5, .5)), COL._liG || (COL._liG = C(0xfff0b8)), R(.03, .06), R(.4, .7), -.6); /* on the realm of light each step shakes off a few glints */
  else if (key === 'metal') { for (let k = 0; k < 2; k++) dust.emit(foot.clone().add(rv(.2, 0)), new V3(R(-.5, .5), R(.3, .7), R(-.5, .5)), COL._mtG || (COL._mtG = C(0x8a8c90)), R(.12, .2), .4, 2, .45, 1.2); if (PR(.3)) glow.emit(foot.clone(), new V3(R(-1.5, 1.5), R(1, 2), R(-1.5, 1.5)), SPARK, R(.02, .04), R(.15, .25), 14); } /* metal deck: a little grey grit and now and then a spark off a boot plate */
  else if (key === 'zeus' || key === 'thor' || key === 'temple') for (let k = 0; k < 2; k++) dust.emit(foot.clone().add(rv(.2, 0)), new V3(R(-.5, .5), R(.3, .7), R(-.5, .5)), COL._mbD || (COL._mbD = C(0xd8d0c0)), R(.12, .22), .45, 2, .4, 1.3); /* marble and stone plazas give up a pale puff of dust */
}
// Lava reacts to impacts in the Fire realm; ice cracks under heavy hits in the Water realm
function surfaceImpact(p, big) {
  if (p.y > 1.2) return;
  if (CUR === MAPS.fire) { for (let k = 0; k < 10 * big; k++) glow.emit(p.clone().setY(.2), new V3(R(-3, 3), R(4, 8), R(-3, 3)), Math.random() < .5 ? COL.fire : COL.fire2, R(.1, .22), R(.6, 1), 14); }
  else if (CUR === MAPS.water) { const f = { pos: p, grounded: true }; if (onIce(f) && big >= 1.5) { decal(p, 0xe8f8ff, 1.6 * big, 6, .5); for (let k = 0; k < 12; k++) dust.emit(p.clone().setY(.2), new V3(R(-4, 4), R(2, 5), R(-4, 4)), COL.ice, R(.1, .25), .7, 16); } }
}
