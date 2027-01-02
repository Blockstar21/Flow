// Flashes, shockwaves, screen shake, hit stars
// ---------- Dynamic light, shockwaves, shake ----------

const LIGHTS = [], flashes = [], shocks = [];
for (let i = 0; i < (HI ? (MOBILE ? 2 : 6) : 0); i++) { const l = new THREE.PointLight(0xffffff, 0, 14, 2); scene.add(l); LIGHTS.push(l); }
const ELLIGHT = {};
function elLight(el) { if (!ELLIGHT[el]) { const E = ELS[el]; const c = new THREE.Color(E ? E.col : 0xffffff); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, Math.min(1, hsl.s * 1.1), Math.max(.5, hsl.l)); ELLIGHT[el] = c; } return ELLIGHT[el]; }
function flashAt(p, col, I = 3, life = .35, dist = 14) { flashes.push({ p: p.clone(), col: new THREE.Color(col), I, t: life, max: life, dist }); }
const shockGeo = new THREE.RingGeometry(.82, 1, 48).rotateX(-Math.PI / 2);
function shock(p, col, size = 4, life = .45) {
  if (size >= 3 && state === 'play' && typeof fighters !== 'undefined') for (const f of fighters) { if (!f.alive) continue; const dx = f.pos.x - p.x, dz = f.pos.z - p.z, d = Math.hypot(dx, dz); if (d > 1.6 && d < size + 3.5 && !(f._bfl > 0)) { f._bfl = .45; f._bflK = Math.min(1, (size + 3.5 - d) / 3); f._bflD = (f._bflD || new V3()).set(dx / d, 0, dz / d); } } /* fighters near a big blast flinch away from it */
  const m = new THREE.Mesh(shockGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.6), transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  m.position.set(p.x, Math.max(.06, p.y), p.z); scene.add(m); shocks.push({ m, t: 0, life, size });
}
function ripple(p, size, life, op) { const m = new THREE.Mesh(shockGeo, new THREE.MeshBasicMaterial({ color: 0x9cc8d8, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); m.position.set(p.x, .05, p.z); m.renderOrder = 2; m.scale.setScalar(.06); scene.add(m); shocks.push({ m, t: 0, life, size, r0: .06, op }); } // a thin ring of water spreading out from a foot, not the bright burst rings that attacks use
function shakeAt(p, amt, rad = 14) { for (const L of locals) { const d = L.f.pos.distanceTo(p); if (d < rad) L.shake = Math.min(1.2, (L.shake || 0) + amt * (1 - d / rad)); } }
// hit sparks: a sharp star of light and a few speed streaks pop out where a hit lands, in the attacker's element colour
const HITSTAR = (() => { const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), C = S / 2; x.translate(C, C);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, C * .5); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.2, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, C * .5, 0, 6.283); x.fill();
  x.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + (i % 2 ? .12 : 0), L = C * (i % 2 ? .62 : .98), w = i % 2 ? .07 : .1; x.beginPath(); x.moveTo(Math.cos(a) * L, Math.sin(a) * L); x.lineTo(Math.cos(a + w) * C * .14, Math.sin(a + w) * C * .14); x.lineTo(Math.cos(a - w) * C * .14, Math.sin(a - w) * C * .14); x.closePath(); x.fill(); }
  const t = new THREE.CanvasTexture(c); return t; })();
const HITS = [], HITPOOL = [];
function hitSpark(p, col, big) {
  if (HITS.length > 14) return;
  let s = HITPOOL.pop(); if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ map: HITSTAR, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false })); s.renderOrder = 5; }
  s.material.color.set(col).lerp(new THREE.Color(1, 1, 1), .12).multiplyScalar(1.15); s.material.rotation = R(0, 6.283); s.position.copy(p); s.userData.t = 0; s.userData.max = big ? .2 : .13; s.userData.sz = big ? 2.6 : 1.5; s.visible = true; scene.add(s); HITS.push(s);
}
function hitSparkTick(dt) { for (let i = HITS.length - 1; i >= 0; i--) { const s = HITS[i], u = s.userData; u.t += dt; const k = u.t / u.max; if (k >= 1) { scene.remove(s); HITS.splice(i, 1); HITPOOL.push(s); continue; } s.scale.setScalar(u.sz * (.45 + Math.sqrt(k) * .75)); s.material.opacity = 1 - k * k; } }
function updateFx(dt, camPos) {
  GT.value += dt;
  hitSparkTick(dt);
  for (let i = shocks.length - 1; i >= 0; i--) { const s = shocks[i]; s.t += dt; const k = s.t / s.life; s.m.scale.setScalar((s.r0 ?? .5) + s.size * (1 - Math.pow(1 - k, 3))); s.m.material.opacity = (s.op ?? .9) * (1 - k); if (k >= 1) { scene.remove(s.m); s.m.material.dispose(); shocks.splice(i, 1); } }
  for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].t -= dt; if (flashes[i].t <= 0) flashes.splice(i, 1); }
  for (const s of shrines) { s.m.rotation.y += dt * .8; s.m.position.y = s.p.y + Math.sin(GT.value * 1.3 + s.p.x) * .25; if (Math.random() < dt * 10) { const q = s.m.position.clone().add(rv(.6)); (s.k === 'earth' ? dust : glow).emit(q, new V3(R(-.3, .3), R(.6, 1.6), R(-.3, .3)), s.col, R(.15, .3), R(.8, 1.4), s.k === 'water' ? -.3 : 0, .9); } }
  if (CUR === MAPS.temple) for (const fl of TFIRE) { const k = Math.sin(GT.value * 13 + fl.userData.wp.x) * .5 + Math.sin(GT.value * 7.3) * .5; fl.scale.set(1 + k * .08, 1 + k * .22, 1 + k * .08); if (Math.random() < dt * 8) glow.emit(fl.userData.wp.clone().add(rv(.5, .6)), new V3(R(-.4, .4), R(2.5, 5), R(-.4, .4)), COL.ember, R(.25, .45), R(.6, 1), -1); }
  ambientFx(dt, camPos || V0);
  if (!LIGHTS.length) return;
  const cands = [];
  // element-lit: every attack, stream, casting hand and charged-up fighter lights the arena in its element's color
  for (const p of projs) {
    if (p.a.shape === 'bolt') cands.push({ p: p.pos, col: COL.bolt, I: 2, dist: 9 });
    else if (p.a.shape === 'fire' || p.a.shape === 'ice') cands.push({ p: p.pos, col: p.a.shape === 'fire' ? FIRELIGHT : ICELIGHT, I: p.a.shape === 'fire' ? 2.2 : 1.2, dist: 9 });
    else if (p.a.shape !== 'spikeline' && p.o && p.o.el) cands.push({ p: p.pos, col: elLight(p.o.el), I: p.a.big ? 2 : 1.1, dist: p.a.big ? 12 : 7 });
  }
  for (const f of fighters) {
    if (!f.alive) continue;
    if (f.streamT > 0) cands.push({ p: f.pos.clone().add(new V3(0, 1.4, 0)).addScaledVector(f.aim, 3), col: srcEl(f.el) === 'fire' ? FIRELIGHT : elLight(f.el), I: 2.5, dist: 12 });
    else if (f.castT > 0 && f.body.hand && f.body.hand.visible) cands.push({ p: f.body.hand.position, col: elLight(f.el), I: 1.4, dist: 6 });
    else if (f.aura >= 100) cands.push({ p: f.pos.clone().setY(f.pos.y + 1.2), col: elLight(f.el), I: .6 + Math.sin(GT.value * 6) * .2, dist: 5 });
    else if (f.body && f.body.real && !window.FLOW_VR && !MOBILE) cands.push({ p: f.pos.clone().setY(f.pos.y + 1.15), col: f.body.emC || FIRELIGHT, I: .75 + Math.sin(GT.value * 11 + f.pos.x) * .12 + Math.sin(GT.value * 23) * .06, dist: 4.5 }); /* the realistic Fire's burning fists cast a warm flickering light on him and the floor round him */
  }
  for (const h of hazards) cands.push({ p: h.p.clone().setY(.6), col: FIRELIGHT, I: 1.2, dist: 5 });
  for (const f of flashes) cands.push({ p: f.p, col: f.col, I: f.I * (f.t / f.max), dist: f.dist });
  const c = camPos || V0; for (const k of cands) k.sc = k.p.distanceToSquared(c) / (k.I * k.I + .01); cands.sort((a, b) => a.sc - b.sc);
  LIGHTS.forEach((l, i) => { const k = cands[i]; if (k) { l.position.copy(k.p); l.color.copy(k.col); l.intensity = k.I; l.distance = k.dist; } else l.intensity = 0; });
}
const V0 = new V3(), POLLEN = new THREE.Color(1, .9, .6), FIRELIGHT = new THREE.Color(0xff8a3a), ICELIGHT = new THREE.Color(0x7ad0ff);
