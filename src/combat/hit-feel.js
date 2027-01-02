// Hit-stop and sparks when a hit lands
// ---------- Hit sparks and hit-stop ----------

let slowT = 0, slowK = 1;
function hitstop(t, k = .2) { if (t > slowT) { slowT = t; slowK = k; } }
function hitSparks(f, src, a, dmg) {
  const p = f.pos.clone().add(new V3(0, 1.15, 0)); if (src && src.pos) p.addScaledVector(src.pos.clone().sub(f.pos).setY(0).normalize(), .35);
  const big = dmg >= 15 || (a && (a.heavy || a.ult)), n = big ? 16 : 7, ec = src && src.E ? new THREE.Color(src.E.col) : COL.air;
  for (let i = 0; i < n; i++) glow.emit(p, rv(big ? 9 : 6, 1), i % 3 ? SPARK : ec, R(.08, .18), R(.12, .25), 14);
  if (big) shock(p.clone(), src && src.E ? src.E.col : 0xffffff, 1.6, .25);
  hitSpark(p, src && src.E ? src.E.col : 0xffffff, big); if (!REPLAY) bodyChips(f, p, src, big);
}
// what flies off a fighter when they're struck depends on what they're made of: sparks off Metal, grit and stone chips off Earth, a spray of sand, splashes off Water and the Sea, torn leaves off Plant, embers off Fire, wisps off Air, smoke off Shadow, motes off Light, crackles off the storm fighters
function bodyChips(f, p, src, big) { const el = f.el, n = Math.round((big ? 9 : 4) * (FXK < .6 ? .5 : 1)); if (!n) return; const bk = src && src.pos ? _cp6.copy(f.pos).sub(src.pos).setY(0).normalize() : _cp6.set(0, 0, 0);
  const v = () => new V3(bk.x * R(1.5, 3.5) + R(-1.5, 1.5), R(1, 3), bk.z * R(1.5, 3.5) + R(-1.5, 1.5)), CH = COL._ch || (COL._ch = { leaf: C(0x5aa03a), shadow: C(0x2a1e3a), light: C(0xfff4c8), sand: C(0xd8b070) });
  for (let i = 0; i < n; i++) { const q = p.clone().add(rv(.15, .15));
    if (el === 'metal') glow.emit(q, v().multiplyScalar(1.6), i % 2 ? COL.fire2 : SPARK, R(.03, .06), R(.25, .45), 16);
    else if (el === 'earth') dust.emit(q, v(), i % 2 ? COL.stone : COL.dirt, R(.06, .12), R(.4, .6), 14, 1, 0);
    else if (el === 'sand') dust.emit(q, v(), CH.sand, R(.12, .22), R(.4, .6), 8, .7, 1.2);
    else if (el === 'water' || el === 'poseidon') dust.emit(q, v(), i % 2 ? COL.foam : COL.ice, R(.06, .12), R(.3, .5), 14, .85, 0);
    else if (el === 'plant') dust.emit(q, v().multiplyScalar(.7), CH.leaf, R(.08, .14), R(.6, 1), 3, 1, 0);
    else if (el === 'fire') glow.emit(q, v().setY(R(1.5, 3)), i % 2 ? COL.ember : COL.fire2, R(.04, .08), R(.4, .7), -1.5);
    else if (el === 'shadow') dust.emit(q, v().multiplyScalar(.5), CH.shadow, R(.2, .35), R(.4, .7), -.5, .5, 1.6);
    else if (el === 'light') glow.emit(q, v().multiplyScalar(.6), CH.light, R(.04, .08), R(.4, .7), -.5);
    else if (el === 'zeus' || el === 'thor') glow.emit(q, v().multiplyScalar(1.3), i % 2 ? COL.bolt : COL.bolt2, R(.03, .06), R(.15, .3), 0);
    else dust.emit(q, v().multiplyScalar(.6), COL.airT, R(.15, .28), R(.3, .5), 0, .45, 1.6); } }
const SPARK = new THREE.Color(1, .92, .7);
