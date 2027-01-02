// Counters, grabs, throws, charged heavies and beam clashes
// ---------- Counters, charged heavies, grabs and throws, beam clashes ----------
const COUNTERC = {};
function counterOf(el) { if (!COUNTERC[el]) { const h = heavyOf(el, false); COUNTERC[el] = { ...h, n: 'Counter', c: 0, cd: .4, dmg: h.dmg * .7, counter: 1 }; } return COUNTERC[el]; }
const GRAB = { n: 'Grab', d: 'Grab a close enemy and throw them. Goes through blocks', k: 'grab', c: 14, cd: 2.2, range: 2.6, dmg: 9 };
const THROW = {
  earth: { n: 'Ground slam', up: 6, kb: 10, dmg: 4, root: .6, fx: 'rock' }, fire: { n: 'Flame toss', up: 5, kb: 22, fx: 'fire', burn: 1 },
  air: { n: 'Sky toss', up: 17, kb: 6, fx: 'air' }, water: { n: 'Frost throw', up: 4, kb: 14, fx: 'ice', root: 1.1 },
  lightning: { n: 'Shock throw', up: 6, kb: 14, fx: 'bolt', root: .7 }, metal: { n: 'Iron suplex', up: 8, kb: 8, dmg: 6, fx: 'metal' },
  plant: { n: 'Vine bind', up: 3, kb: 10, fx: 'thorn', root: 1.4 }, shadow: { n: 'Shadow toss', up: 6, kb: 18, fx: 'shade', blink: 1 },
  light: { n: 'Flash throw', up: 6, kb: 14, fx: 'light', blind: 1 }, sand: { n: 'Sand bury', up: 2, kb: 6, fx: 'sand', root: 1.3 }
};
function doGrab(o, a, flat) {
  let best = null, bd = 1e9;
  for (const f of fighters) { if (f.team === o.team || !f.alive || f.burrow > 0) continue; const v = f.pos.clone().sub(o.pos); const d = Math.hypot(v.x, v.z); if (d < a.range && Math.abs(v.y) < 1.8 && (v.x * flat.x + v.z * flat.z) / (d || 1) > .2 && d < bd) { bd = d; best = f; } }
  const hp = o.pos.clone().addScaledVector(flat, 1).setY(o.pos.y + 1.2);
  if (!best) { popNum(hp.clone().setY(hp.y + 1.4), 'Missed grab', '#bbb'); o._thT = .4; o._thMiss = true; return; }
  o._thT = .55; o._thMiss = false;
  const T = THROW[tp(o.el)] || THROW.earth;
  if (best.dodgeT > 0) return;
  popNum(best.pos.clone().add(new V3(0, 2.8, 0)), T.n + '!', '#' + new THREE.Color(o.E.col).getHexString());
  burst(best.pos.clone().setY(best.pos.y + 1), T.fx, 20); shock(best.pos.clone().setY(.08), o.E.col, 3, .4);
  if (T.blink) { o.pos.set(best.pos.x - flat.x * 1.4, o.pos.y, best.pos.z - flat.z * 1.4); }
  const dir = flat.clone(); if (T.blink) dir.negate();
  best.hurt(a.dmg + (T.dmg || 0), dir, T.kb, o, { grab: 1, fx: T.burn ? 'burn' : T.blind ? 'blind' : undefined, heavy: 1 });
  if (best.auth) { best.vy = Math.max(best.vy, T.up); if (T.root) { if (!(best.root > 0)) best.rootK = 'stun'; best.root = Math.max(best.root, T.root); } if (T.up >= 10) { best.launched = 1.2; best.jug = 0; } }
}
// Beam clash: two streams meet head-on and both sides mash to win the push.
let CLASH = null;
function clashCheck(dt) {
  if (state !== 'play' || REPLAY) { if (CLASH && state !== 'play') endClash(null); return; }
  if (CLASH) return clashTick(dt);
  for (const a of fighters) {
    if (!(a.streamT > 0) || !a.alive || a.streamA && a.streamA.clashOff) continue;
    for (const b of fighters) {
      if (b.team === a.team || !(b.streamT > 0) || !b.alive) continue;
      const v = b.pos.clone().sub(a.pos); v.y = 0; const d = v.length(); if (d > 26 || d < 2) continue; v.divideScalar(d);
      if (a.aim.x * v.x + a.aim.z * v.z > .8 && -(b.aim.x * v.x + b.aim.z * v.z) > .8) { startClash(a, b); return; }
    }
  }
}
function startClash(a, b) {
  CLASH = { a, b, t: 2.8, s: .5, fx: 0 }; a.mash = 0; b.mash = 0; a.streamT = b.streamT = 99;
  banner('CLASH!', 'Mash attack to win the push'); sfxClash(a.pos.clone().lerp(b.pos, .5));
  for (const f of [a, b]) { const L = locals.find(l => l.f === f); if (L) rumble(L, .5, .5, 300); }
}
function clashTick(dt) {
  const C = CLASH, a = C.a, b = C.b;
  if (!a.alive || !b.alive) return endClash(null);
  for (const f of [a, b]) { f.root = Math.max(f.root, .1); f.rootK = 'stun'; f.streamT = 99; f.castT = .1; if (f.kind === 'bot') f.mash = (f.mash || 0) + dt * (3 + diff * 2.2) * R(.6, 1.4); if (f.kind === 'puppet') f.mash = Math.max(f.mash || 0, f.mashNet || 0); }
  const ma = a.mash || 0, mb = b.mash || 0, tgt = .5 + Math.max(-.42, Math.min(.42, (ma - mb) * .05));
  C.s += (tgt - C.s) * Math.min(1, dt * 4); C.t -= dt;
  const p = a.pos.clone().lerp(b.pos, C.s).setY(1.4); C.p = p;
  for (let k = 0; k < 6; k++) { glow.emit(p.clone().add(rv(.4, .4)), rv(6, 3), Math.random() < .5 ? C2(a) : C2(b), R(.3, .7), R(.2, .4), 0, .9); }
  if ((C.fx -= dt) <= 0) { C.fx = .12; flashAt(p, 0xffffff, 3, .12, 12); }
  if (C.t <= 0) endClash(ma >= mb ? a : b);
}
const C2 = f => new THREE.Color(f.E.col);
function endClash(w) {
  const C = CLASH; CLASH = null; if (!C) return;
  C.a.streamT = 0; C.b.streamT = 0; C.a.castT = 0; C.b.castT = 0;
  banner('');
  if (!w) return;
  const l = w === C.a ? C.b : C.a, dir = l.pos.clone().sub(w.pos).setY(0).normalize();
  w._cwT = .6;
  burst((C.p || l.pos).clone(), srcShape(w), 30); shock(l.pos.clone().setY(.08), w.E.col, 5, .5); sfxThunder(l.pos, .5);
  popNum(l.pos.clone().add(new V3(0, 3, 0)), w.name + ' wins the clash!', '#ffd27a');
  l.hurt(20, dir, 18, w, { heavy: 1, fx: w.streamA && w.streamA.fx });
}
function clashMash(L) {
  if (!CLASH || (CLASH.a !== L.f && CLASH.b !== L.f)) return false;
  const now = performance.now(); if (now - (L.mashLast || 0) > 70) { L.f.mash = (L.f.mash || 0) + 1; rumble(L, .1, .3, 40); } L.mashLast = now; return true;
}
// Charged heavy: hold heavy to charge, release to fire
function pHeavyDown(L) { if (!L || !L.f.alive || state !== 'play' || L.chgOn) return; L.chgOn = true; L.chg = 0; }
function pHeavyUp(L) {
  if (!L || !L.chgOn) return; L.chgOn = false; const c = L.chg || 0; L.chg = 0; L.f.charging = 0;
  L.f.nextMods = c > 1.05 ? 32 : c > .45 ? 16 : 0; pHeavy(L); L.f.nextMods = 0;
}
function chargeTick(L, dt) {
  if (!L.chgOn) return; const f = L.f;
  if (!f.alive || state !== 'play') { L.chgOn = false; f.charging = 0; return; }
  const was = L.chg; L.chg = Math.min(1.4, L.chg + dt); f.charging = L.chg;
  if ((was <= .45 && L.chg > .45) || (was <= 1.05 && L.chg > 1.05)) { popNum(f.pos.clone().add(new V3(0, 2.8, 0)), L.chg > 1.05 ? 'Max charge!' : 'Charged', '#ffd27a'); rumble(L, .3, .5, 90); shock(f.pos.clone().setY(.08), f.E.col, L.chg > 1.05 ? 3 : 2, .3); }
  for (let _pn = PN(dt * 30); _pn > 0; _pn--) { const hp = f.pos.clone().add(new V3(R(-.6, .6), R(.6, 1.8), R(-.6, .6))); glow.emit(hp, f.pos.clone().add(new V3(0, 1.3, 0)).sub(hp).multiplyScalar(2.5), C2(f), R(.1, .2) * (1 + L.chg), .4, 0, .9); }
}
// when two attacks meet, the clash shows both elements colliding, and some pairs react: fire and water burst into steam, lightning and water crackle across a splash, fire and plant flare into embers, light and shadow flash black and white, sand and wind whip up a dust storm
const CLASHK = { fire: 'fire', ice: 'water', water: 'water', tsunami: 'water', dolphin: 'water', trident: 'water', sea: 'water', bolt: 'bolt', hammer: 'bolt', vine: 'plant', thorn: 'plant', rock: 'earth', spikeline: 'earth', blade: 'metal', shade: 'shadow', light: 'light', sand: 'sand', air: 'air', gust: 'air' };
function clashFx(mid, p, q) {
  const ka = CLASHK[p.a.shape] || 'air', kb = CLASHK[q.a.shape] || 'air', has = (x, y) => (ka === x && kb === y) || (ka === y && kb === x);
  const ca = new THREE.Color(p.o.E ? p.o.E.col : 0xffffff), cb = new THREE.Color(q.o.E ? q.o.E.col : 0xffffff);
  for (let k = 0; k < 18; k++) { const c = (k % 2 ? ca : cb).clone().multiplyScalar(1.5); glow.emit(mid.clone(), rv(7, 1), c, R(.1, .2), R(.2, .4), 8); }
  shock(mid.clone(), ca.getHex(), 1.5, .28); shock(mid.clone(), cb.getHex(), 1.1, .22); flashAt(mid, 0xfff0c0, 2.5, .2, 8);
  if (has('fire', 'water')) { for (let k = 0; k < 34; k++) dust.emit(mid.clone().add(rv(1)), new V3(R(-3, 3), R(1, 4), R(-3, 3)), new THREE.Color(.8, .83, .86), R(.5, 1), R(1.2, 2), -1.2, .3, 2.5); popAt(mid, 'Steam!', '#e8f4ff'); }
  else if (has('bolt', 'water')) { for (let k = 0; k < 14; k++) glow.emit(mid.clone(), rv(10, 2), k % 2 ? COL.bolt : COL.ice, R(.06, .12), R(.15, .3), 14); for (let k = 0; k < 3; k++) boltLine && boltLine(mid.clone().add(rv(1.2)), mid.clone().add(rv(2.5, -.5))); popAt(mid, 'Shock splash!', '#bfe6ff'); }
  else if (has('fire', 'plant')) { for (let k = 0; k < 30; k++) glow.emit(mid.clone().add(rv(.4)), new V3(R(-3, 3), R(2, 6), R(-3, 3)), Math.random() < .5 ? COL.fire : COL.ember, R(.08, .16), R(.6, 1.1), -1.5); popAt(mid, 'Wildfire!', '#ffb066'); }
  else if (has('light', 'shadow')) { flashAt(mid, 0xffffff, 5, .3, 14); shock(mid.clone(), 0x000000, 2.4, .35); shock(mid.clone(), 0xffffff, 2, .3); }
  else if (has('sand', 'air')) { for (let k = 0; k < 30; k++) dust.emit(mid.clone().add(rv(.5)), new V3(R(-5, 5), R(.5, 2.5), R(-5, 5)), Math.random() < .5 ? COL.sand || COL.dirt2 : COL.dirt2, R(.3, .6), R(.8, 1.4), 0, .7, 1.8); }
  else if (has('earth', 'metal') || (ka === kb && ka === 'metal')) { for (let k = 0; k < 16; k++) glow.emit(mid.clone(), rv(9, 2), new THREE.Color(1.6, 1.3, .7), R(.04, .08), R(.2, .4), 18); }
}
