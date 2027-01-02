// Entrances, wins, taunts, idle fidgets
// victory: a composed, grown-up finish instead of hops and waving. The fighter settles their weight, then each one closes the round in their own way:
// the nimble elements bring a fist into the open palm and give a short bow, the heavy ones set a fist over the heart, and the gods fold their arms and lift the chin.
// Then they ease into a loose, ready stance and simply breathe. No bouncing, no swaying.
const WIN_STYLE = { earth: 'fist', metal: 'fist', sand: 'fist', zeus: 'fold', poseidon: 'fold', thor: 'fold' };
const REAL_WIN = { fire: 'power', zeus: 'power', light: 'power', thor: 'power', earth: 'fold', poseidon: 'fold', shadow: 'fold', metal: 'salute', water: 'salute', plant: 'salute', air: 'salute', sand: 'fist' }; // each realistic fighter wins in their own grown-up way: a fist raised to the shoulder, arms folded, a fist pressed to the palm in salute, or a fist held to the chest
function cheerPose(f, b, fwd, side) {
  const B = b.bones, t = f.cheerT, sb = styleBones(b), sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), e = sm(f.cheerK), st = b.real ? (REAL_WIN[f.el] || 'power') : WIN_STYLE[f.el] || 'salute';
  const D = (u, s2, fw) => _cpW.set(0, u, 0).addScaledVector(side, s2).addScaledVector(fwd, fw).normalize().clone();
  /* timing: settle (0 to .5 s), gesture comes in (.4 to 1.2), held, then released into the ready stance (2.1 to 2.9) */
  const gin = sm((t - .4) / .8), gout = st === 'fold' ? 0 : sm((t - 2.1) / .8), g = gin * (1 - gout), bow = st === 'salute' ? sm((t - .8) / .5) * (1 - sm((t - 1.7) / .6)) : 0;
  let rU, rF, lU, lF;
  if (st === 'power') { rU = D(-.72, -.3, .38); rF = D(.86, .12, .28); lU = D(-1, .1, .04); lF = D(-.92, .04, .3); } /* the realistic body: a slow, controlled fist raised to the shoulder, the other arm loose at his side, chin up */
  else if (st === 'salute') { rU = D(-.5, .24, .64); rF = D(.66, .56, .5); lU = D(-.6, -.24, .58); lF = D(.72, -.46, .42); } /* right fist pressed into the upright left palm in front of the chest */
  else if (st === 'fist') { rU = D(-.6, -.38, .5); rF = D(.38, .9, -.05); lU = D(-1, .16, .06); lF = D(-.9, .06, .32); }
  else { rU = D(-.85, -.22, .3); rF = D(.16, .95, .16); lU = D(-.85, .22, .3); lF = D(.04, -.95, .1); }
  const rR = D(-.95, -.16, .12), rRF = D(-.68, -.04, .55), lR = D(-.95, .16, .12), lRF = D(-.68, .04, .55); /* loose ready stance: hands low and a little forward, elbows soft */
  { const W = e * Math.max(sm(t / .5), g); if (W > .005) { BONE_W = W; pointBone(B.rArm, B.rFore, rR.clone().lerp(rU, g).normalize()); pointBone(B.rFore, B.rHand, rRF.clone().lerp(rF, g).normalize()); pointBone(B.lArm, B.lFore, lR.clone().lerp(lU, g).normalize()); pointBone(B.lFore, B.lHand, lRF.clone().lerp(lF, g).normalize()); BONE_W = 1; } }
  /* legs: the idle clip's mid-stride stance is replaced by both feet planted, a little apart, knees soft; the gods stand widest, the heavy ones square, the nimble ones narrower with one foot a touch ahead */
  const kn = .07 * sm(t / .5), br = Math.sin(t * 2.1) * .012, pw = e * sm(t / .45);
  if (pw > .005 && sb.lUp && sb.rUp && sb.lLeg && sb.rLeg && sb.lFoot && sb.rFoot) {
    b.g.updateMatrixWorld(true); const y0 = Math.min(sb.lFoot.getWorldPosition(_cpW).y, sb.rFoot.getWorldPosition(_cpW).y);
    const wd = st === 'fold' ? .16 : st === 'fist' ? .12 : .08, lf = st === 'salute' ? .07 : 0, kf = .1 + kn;
    BONE_W = pw; pointBone(sb.lUp, sb.lLeg, D(-1, wd, kf + lf)); pointBone(sb.rUp, sb.rLeg, D(-1, -wd, kf - lf)); pointBone(sb.lLeg, sb.lFoot, D(-1, wd * .5, -kf * .7 + lf * .5)); pointBone(sb.rLeg, sb.rFoot, D(-1, -wd * .5, -kf * .7 - lf * .5)); BONE_W = 1;
    { const tL = b._toeL ?? (b._toeL = findBone(b.root, 'LeftToeBase')), tR = b._toeR ?? (b._toeR = findBone(b.root, 'RightToeBase')); BONE_W = pw; if (tL) pointBone(sb.lFoot, tL, D(-.42, wd * .6, .9)); if (tR) pointBone(sb.rFoot, tR, D(-.42, -wd * .6, .9)); BONE_W = 1; } /* feet flat, toes turned slightly out */
    b.g.updateMatrixWorld(true); const y1 = Math.min(sb.lFoot.getWorldPosition(_cpW).y, sb.rFoot.getWorldPosition(_cpW).y); b.g.position.y += (y0 - y1); /* keep the feet on the floor at the same height the idle stance had them */
  }
  if (sb.spine) rotW(sb.spine, side, .16 * bow * e);
  if (sb.sp1) rotW(sb.sp1, side, (.14 * bow - .05 * (st === 'salute' ? gout : g + gout) + br) * e);
  if (sb.neck) rotW(sb.neck, side, (.16 * bow - (st === 'salute' ? .03 : st === 'power' ? .16 : .09) * Math.max(g, gout)) * e);
  b.g.position.y += (-kn * .22 - .025 * bow + br * .4) * e;
}
// back on the feet after a knock-down: two quick swipes of the hand down the front of the clothes, and a little of the floor's dust falls away
function brushOff(f, b, dt, block) { if (!(f.brushT > 0)) return; f.brushT -= dt; if (block || !f.alive || !f.grounded || f.flinch > .2 || f.knockT > 0 || f.dodgeT > 0) { f.brushT = 0; return; }
  const B = b.bones; if (!B.lArm || !B.lFore || !B.lHand) return; const u = 1 - Math.max(0, f.brushT) / .7, w = Math.sin(Math.min(1, u) * Math.PI), sw = Math.min(1, (u * 2) % 1 * 1.25), si = Math.floor(u * 2);
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), e = sw * sw * (3 - 2 * sw);
  const ua = _cp3.copy(up).multiplyScalar(-.4 - .5 * e).addScaledVector(fw, .6 - .3 * e).addScaledVector(sd, .15 - .1 * e).normalize(), fa = _cp4.copy(sd).multiplyScalar(-.8 + .5 * e).addScaledVector(up, .1 - 1 * e).addScaledVector(fw, .5 - .15 * e).normalize();
  BONE_W = .8 * w; pointBone(B.lArm, B.lFore, ua); pointBone(B.lFore, B.lHand, fa); BONE_W = 1;
  if (!REPLAY && sw > .55 && f._brS !== si && si < 2) { f._brS = si; const hp = B.lHand.getWorldPosition(_cp5); for (let k = 0; k < (FXK < .6 ? 3 : 6); k++) dust.emit(hp.clone().add(rv(.06, .08)), new V3(R(-.4, .4) - sd.x * .5 + fw.x * .3, R(-.5, .1), R(-.4, .4) - sd.z * .5 + fw.z * .3), COL.dirt2, R(.14, .24), R(.5, .75), 1.2, .5, .9); }
}
// left standing for a few seconds the fighter fidgets now and then: rolls a shoulder, stretches the neck to one side and the other, shakes out a hand, wipes the brow in the heat or rubs the arms in the cold, so a waiting fighter never freezes like a statue
function idleFidget(f, b, dt, speed, busy) {
  if (busy || speed > .4 || !f.alive || (state !== 'play' && state !== 'count')) { f._idT = 0; f._fgT = 0; return; }
  f._idT = (f._idT || 0) + dt; if (!(f._fgT > 0)) { if (f._idT > 2.4 && (f._fgN = (f._fgN == null ? R(.5, 2.5) : f._fgN) - dt) <= 0) { f._fgN = R(2.5, 5.5); f._fgT = 1.1; f._fgK = Math.floor(Math.random() * 3); { const hot = MAPK === 'fire' || MAPK === 'sand' || WX === 'heat', cold = MAPK === 'thor' || MAPK === 'water'; if (hot && Math.random() < .5) { f._fgK = 3; f._fgT = 1.3; } else if (cold && Math.random() < .55) { f._fgK = 4; f._fgT = 1.4; } } f._fgS = Math.random() < .5 ? 1 : -1; } return; }
  f._fgT -= dt; const u = 1 - Math.max(0, f._fgT) / (f._fgK === 3 ? 1.3 : f._fgK === 4 ? 1.4 : 1.1), w = Math.sin(u * Math.PI), B = b.bones, sb = styleBones(b); b.g.updateMatrixWorld(true);
  const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), a = u * Math.PI * 2;
  if (f._fgK === 0) { const arm = f._fgS > 0 ? sb.lArm : sb.rArm; rotW(arm, sd, -.28 * w * Math.sin(a)); rotW(arm, fw, f._fgS * .18 * w * (1 - Math.cos(a)) * .5); rotW(sb.neck, fw, -f._fgS * .06 * w); }
  else if (f._fgK === 1) { rotW(sb.neck, fw, .26 * w * Math.sin(a) * f._fgS); rotW(sb.sp2, fw, .05 * w * Math.sin(a) * f._fgS); }
  else if (f._fgK === 3) { const up = _cp7.set(0, 1, 0).applyQuaternion(q), e = Math.min(1, Math.max(0, (u - .3) / .45)); BONE_W = .85 * w; pointBone(B.rArm, B.rFore, _cp3.copy(fw).multiplyScalar(.45).addScaledVector(up, .55).addScaledVector(sd, -.45).normalize()); pointBone(B.rFore, B.rHand, _cp4.copy(sd).multiplyScalar(.9 - 1.1 * e).addScaledVector(up, .15 + .25 * e).addScaledVector(fw, .35).normalize()); BONE_W = 1; rotW(sb.neck, sd, -.08 * w); } /* in the heat: the back of the hand wipes across the brow */
  else if (f._fgK === 4) { const up = _cp7.set(0, 1, 0).applyQuaternion(q), rb = Math.sin(u * Math.PI * 9) * .18; BONE_W = .8 * w; pointBone(B.lArm, B.lFore, _cp3.copy(fw).multiplyScalar(.5).addScaledVector(sd, -.15).addScaledVector(up, -.6).normalize()); pointBone(B.lFore, B.lHand, _cp4.copy(sd).multiplyScalar(-.9).addScaledVector(up, .35 + rb).addScaledVector(fw, .15).normalize()); pointBone(B.rArm, B.rFore, _cp3.copy(fw).multiplyScalar(.5).addScaledVector(sd, .15).addScaledVector(up, -.6).normalize()); pointBone(B.rFore, B.rHand, _cp4.copy(sd).multiplyScalar(.9).addScaledVector(up, .35 - rb).addScaledVector(fw, .15).normalize()); BONE_W = 1; rotW(sb.sp1, sd, .08 * w); } /* in the cold: arms wrapped round the body, rubbing the upper arms for warmth */
  else { const hd = f._fgS > 0 ? B.lHand : B.rHand, fo = f._fgS > 0 ? B.lFore : B.rFore; rotW(hd, fw, .55 * w * Math.sin(u * Math.PI * 7)); rotW(fo, sd, -.25 * w); }
}
// knocking an opponent out: a quick fist pump, the arm driving down and back with the elbow bent and the chest puffing up for a beat
function koPump(f, b, dt, busy) { f._kpT -= dt; if (busy || !f.alive) { f._kpT = 0; return; } const u = 1 - Math.max(0, f._kpT) / .7, w = u < .15 ? u / .15 : Math.pow(1 - (u - .15) / .85, 1.5), B = b.bones, sb = styleBones(b), s2 = f._kpS || 1;
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  const A = s2 > 0 ? B.lArm : B.rArm, Fo = s2 > 0 ? B.lFore : B.rFore, H = s2 > 0 ? B.lHand : B.rHand, pump = Math.sin(Math.min(1, u / .4) * Math.PI * 2) * .25;
  BONE_W = .85 * w; pointBone(A, Fo, _cp3.copy(up).multiplyScalar(-.7).addScaledVector(fw, -.35 + pump).addScaledVector(sd, s2 * .25).normalize()); pointBone(Fo, H, _cp4.copy(up).multiplyScalar(.85).addScaledVector(fw, .35).normalize()); BONE_W = 1;
  rotW(sb.sp1, sd, -.1 * w); rotW(sb.sp2, up, -s2 * .15 * w); }
// a teammate goes down nearby: the fighter's head and shoulders snap round toward them for a moment, the shoulders dropping, before turning back to the fight
function allyDown(f, b, dt, busy) { f._tmT -= dt; if (busy || !f.alive) { f._tmT = 0; return; } const u = 1 - Math.max(0, f._tmT) / 1.1, w = u < .12 ? u / .12 : u < .6 ? 1 : Math.pow(1 - (u - .6) / .4, 1.5), sb = styleBones(b);
  const dx = f._tmP.x - f.pos.x, dz = f._tmP.z - f.pos.z; let a = Math.atan2(dx, dz) - b.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); const turn = Math.max(-1.3, Math.min(1.3, a)), upA = _cp7.set(0, 1, 0);
  rotW(sb.neck, upA, turn * .55 * w); rotW(sb.sp2, upA, turn * .25 * w); b.g.updateMatrixWorld(true); const sd = _cp2.set(1, 0, 0).applyQuaternion(b.g.getWorldQuaternion(_sq3)); rotW(sb.sp1, sd, .05 * w); }
// round-start arrival: drop in from above, land in a low crouch with one hand down, look up, then rise smoothly into the stance
const ENT_FALL = .24;
function entryPose(f, b) {
  const t = f.entT, B = b.bones, sb = styleBones(b), sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  if (t < 0) { b.g.position.y += 60; return; } // not arrived yet: held out of sight above the arena
  if (t < ENT_FALL) { const u = t / ENT_FALL; b.g.position.y += 2.6 * (1 - u * u); }
  const w = t < ENT_FALL ? .3 * t / ENT_FALL : t < ENT_FALL + .07 ? .3 + .7 * sm((t - ENT_FALL) / .07) : t < .66 ? 1 : 1 - sm((t - .66) / .7);
  const hd = t < .5 ? w : w * (1 - sm((t - .5) / .25)); // the head lifts first, then the body follows
  b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  const k = .82 * w, kl = k * 1.1, kr = k * .8;
  rotW(sb.lUp, side, -kl * 1.4); rotW(sb.rUp, side, -kr * 1.4); rotW(sb.lLeg, side, kl * 2.6); rotW(sb.rLeg, side, kr * 2.6); rotW(sb.lFoot, side, -kl * 1.2); rotW(sb.rFoot, side, -kr * 1.2);
  b.g.position.y -= k * .36;
  if (sb.spine) rotW(sb.spine, side, .22 * w);
  if (sb.sp1) rotW(sb.sp1, side, .32 * w);
  if (sb.neck) rotW(sb.neck, side, .3 * hd - .12 * (w - hd));
  const rA = _cp3.set(0, -1, 0).addScaledVector(fwd, .35).addScaledVector(side, -.22).normalize(), rF = _cp4.copy(rA).addScaledVector(fwd, .25).normalize();
  const lA = _cp5.set(0, -.35, 0).addScaledVector(fwd, -.45).addScaledVector(side, .75).normalize(), lF = _cp6.copy(lA).addScaledVector(fwd, -.2).normalize();
  BONE_W = sm(w); pointBone(B.rArm, B.rFore, rA); pointBone(B.rFore, B.rHand, rF); pointBone(B.lArm, B.lFore, lA); pointBone(B.lFore, B.lHand, lF); BONE_W = 1;
}
const TAUNT = { n: 'Taunt', d: 'Show off', k: 'taunt', c: 0, cd: 2.5 };
const TAUNT_LINES = { earth: ['Unbreakable!', 'Solid as stone'], fire: ['Too hot?', 'Feel the heat'], air: ['Catch me!', 'Too slow!'], water: ['Go with the flow', 'Stay fluid'], zeus: ['Bow to the sky!', 'Thunder answers me'], poseidon: ['The sea obeys!', 'Drown in my tide'] };
