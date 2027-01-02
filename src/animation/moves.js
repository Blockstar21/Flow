// Poses for running, jumping, dodging, climbing, landing
// ---------- Per-element builds and stances: body proportions on the bones, a resting stance, and how each one moves ----------
// in the air: a real jump pose instead of a slowed-down run: one knee drives up with the arms swinging up on the way up, both knees tuck at the top, and the legs reach down with the arms out for balance on the way down
function airPose(f, b) {
  const sb = styleBones(b), B = b.bones, sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), W = sm(f._airW), vy = f.vy || 0;
  const up = sm((vy - 1) / 7), down = sm((-vy - 2) / 10), top = Math.max(0, 1 - up - down);
  b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  // legs: lead knee up (rising), both tucked (top), reaching down (falling)
  const lead = .42 * up + .3 * top + .1 * down, trail = .1 * up + .22 * top + .05 * down, kneeL = .72 * up + .62 * top + .22 * down, kneeT = .3 * up + .55 * top + .12 * down; /* a trained fighter's jump: the lead knee drives, the legs stay long under the body instead of balling up at the top */
  rotW(sb.lUp, side, -lead * W); rotW(sb.lLeg, side, kneeL * W); rotW(sb.rUp, side, -trail * W + .18 * up * W); rotW(sb.rLeg, side, kneeT * W);
  rotW(sb.lFoot, side, -.3 * kneeL * W); rotW(sb.rFoot, side, -.3 * kneeT * W);
  if (sb.sp1) rotW(sb.sp1, side, (.12 * top - .06 * up + .05 * down) * W);
  // arms: swing up and forward on the way up, out to the sides on the way down
  const aUpL = _cp3.set(0, .2, 0).addScaledVector(fwd, .55).addScaledVector(side, .3).normalize(), aUpR = _cp4.set(0, .2, 0).addScaledVector(fwd, .55).addScaledVector(side, -.3).normalize(); /* the arms lift forward for balance, not up over the head */
  const aDnL = _cp5.set(0, -.25, 0).addScaledVector(side, .95).addScaledVector(fwd, .15).normalize(), aDnR = _cp6.set(0, -.25, 0).addScaledVector(side, -.95).addScaledVector(fwd, .15).normalize();
  const wa = W * .55 * Math.max(up, down, top * .6); if (wa > .01) { const lA = aUpL.clone().lerp(aDnL, sm(down + top * .5)).normalize(), rA = aUpR.clone().lerp(aDnR, sm(down + top * .5)).normalize();
    BONE_W = wa; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, lA.clone().add(UP.clone().multiplyScalar(.3)).normalize()); pointBone(B.rFore, B.rHand, rA.clone().add(UP.clone().multiplyScalar(.3)).normalize()); BONE_W = 1; }
  // a long drop: the arms wheel round for balance and the legs pedal, so a big fall reads as a fall instead of a frozen pose
  f._fallT = vy < -11 ? (f._fallT || 0) + (f._dtA || .016) : Math.max(0, (f._fallT || 0) - (f._dtA || .016) * 4); const fw = sm((f._fallT - .25) / .3) * W;
  if (fw > .01 && B.lArm) { const ph = (f._wph = (f._wph || 0) + (f._dtA || .016) * 11); const mk = (sd, o) => _cp5.set(0, Math.cos(ph + o) * .8, 0).addScaledVector(fwd, Math.sin(ph + o) * .8).addScaledVector(side, sd * .55).normalize(); BONE_W = fw * .85; pointBone(B.lArm, B.lFore, mk(1, 0).clone()); pointBone(B.rArm, B.rFore, mk(-1, Math.PI).clone()); BONE_W = 1; const pd = Math.sin(ph * .9) * .45 * fw; rotW(sb.lUp, side, -pd); rotW(sb.rUp, side, pd); }
  { const hs = Math.hypot(f.hv.x, f.hv.z), lj = sm((hs - 8.5) / 3) * W * (1 - down) * (1 - sm((f._fallT || 0) / .3)); if (lj > .01) { const sw = (f._ljS = f._ljS ?? (Math.random() < .5 ? 1 : -1)), fl = sw > 0 ? sb.lUp : sb.rUp, bl = sw > 0 ? sb.rUp : sb.lUp, fk = sw > 0 ? sb.lLeg : sb.rLeg, bk = sw > 0 ? sb.rLeg : sb.lLeg; // a running long jump: the legs scissor wide, lead leg reaching out front and the back leg trailing, with the chest driving forward
    rotW(fl, side, -.55 * lj); rotW(fk, side, -.45 * lj); rotW(bl, side, .7 * lj); rotW(bk, side, .55 * lj); if (sb.sp1) rotW(sb.sp1, side, .12 * lj); } else if (f.grounded) f._ljS = null; }
}
// dodging: knees tuck and the arms come in close, so a dive or sidestep reads as a quick evasive move instead of a stiff tilt
function dodgePose(f, b) {
  const sb = styleBones(b), B = b.bones, e = Math.sin(Math.max(0, f.dodgeT) / (f.dodgeMax || .35) * Math.PI);
  b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x), k = .5 * e;
  rotW(sb.lUp, side, -k * 1.5); rotW(sb.rUp, side, -k * 1.2); rotW(sb.lLeg, side, k * 2.4); rotW(sb.rLeg, side, k * 2.2);
  if (sb.sp1) rotW(sb.sp1, side, .2 * e);
  const lA = _cp3.copy(fwd).multiplyScalar(.5).add(_cp5.set(0, -.6, 0)).addScaledVector(side, .35).normalize(), rA = _cp4.copy(fwd).multiplyScalar(.5).add(_cp5.set(0, -.6, 0)).addScaledVector(side, -.35).normalize();
  BONE_W = e * .8; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, _cp6.copy(fwd).addScaledVector(side, -.3).normalize()); pointBone(B.rFore, B.rHand, _cp6.copy(fwd).addScaledVector(side, .3).normalize()); BONE_W = 1;
}
// sprinting: the chest drives forward and the head stays up, so top speed looks like a sprint rather than a fast jog
function sprintPose(f, b) {
  const sb = styleBones(b), w = f._sprW; b.g.updateMatrixWorld(true);
  const side = _cp2.set(Math.cos(b.g.rotation.y), 0, -Math.sin(b.g.rotation.y));
  if (sb.spine) rotW(sb.spine, side, .1 * w); if (sb.sp1) rotW(sb.sp1, side, .12 * w); if (sb.neck) rotW(sb.neck, side, -.14 * w);
  if (sb.lArm && b.bones.lFore) { rotW(b.bones.lFore, side, -.55 * w); rotW(b.bones.rFore, side, -.55 * w); rotW(b.bones.lHand, side, -.2 * w); rotW(b.bones.rHand, side, -.2 * w); } // the elbows bend tight so the arms pump like a sprinter's instead of swinging loose
}
// in a gale or a storm the fighters lean into the wind: a touch standing still, bent well forward running against it, near upright running with it, and the head ducks a little
function windLean(f, b, dt, busy) {
  const on = (WX === 'gale' || WX === 'storm') && f.alive && f.grounded && !busy; let tgt = 0;
  if (on) { const sp = Math.hypot(f.hv.x, f.hv.z), ag = sp > .5 ? Math.max(0, -f.hv.x / sp) : 0, wi = sp > .5 ? Math.max(0, f.hv.x / sp) : 0; tgt = (WX === 'gale' ? 1 : .75) * (.07 + .16 * ag * Math.min(1, sp / 6) - .05 * wi * Math.min(1, sp / 6)); }
  f._wlA = (f._wlA || 0) + (tgt - (f._wlA || 0)) * (1 - Math.exp(-dt * 5)); const a = f._wlA; if (Math.abs(a) < .003) return;
  const sb = styleBones(b), ax = _cp6.set(0, 0, 1); rotW(sb.sp1, ax, a * .55); rotW(sb.sp2, ax, a * .45); rotW(sb.neck, ax, a * .35);
}
// stepping up onto a raised slab or kerb: the body no longer pops up to the new height; the lead knee lifts over the edge, the trunk leans into the step and the hips rise onto it a moment later
function stepUpPose(f, b, dt) { const k = f._suY; f._suY *= Math.exp(-dt * 11); if (!f.grounded || !f.alive) { f._suY = 0; return; } const w = Math.min(1, k / .3), sb = styleBones(b); b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q);
  b.g.position.y -= k * .8; const ld = (f.stepSide || 1) > 0 ? 'l' : 'r', tr = ld === 'l' ? 'r' : 'l'; rotW(sb[ld + 'Up'], sd, -.9 * w); rotW(sb[ld + 'Leg'], sd, 1.1 * w); rotW(sb[tr + 'Leg'], sd, .35 * w); rotW(sb.sp1, sd, .16 * w); }
// walking off a slab or low wall: instead of snapping into a jump tuck, the lead foot reaches down for the lower ground with the trailing knee still bent on the edge, and the knees soak up the small drop when it lands
function stepDownPose(f, b, dt, busy) { const sb = styleBones(b); b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q), ld = (f.stepSide || 1) > 0 ? 'r' : 'l', tr = ld === 'l' ? 'r' : 'l';
  if (f._sdT > 0) { f._sdT -= dt; if (busy || !f.alive || f.vy > .5 || f.launched > 0 || f.dodgeT > 0 || f.dashT > 0) { f._sdT = 0; return; }
    if (f.grounded) { f._sdT = 0; f._sdL = .22; f._sdK = Math.min(1, .45 + (f._sdH || .4)); if (!REPLAY && (f._sdH || 0) > .25) footPuff(f, ld === 'l' ? 1 : 0, .8); }
    else { const w = Math.min(1, (.4 - f._sdT) / .08); rotW(sb[ld + 'Up'], sd, -.4 * w); rotW(sb[ld + 'Leg'], sd, .08 * w); rotW(sb[ld + 'Foot'], sd, .25 * w); rotW(sb[tr + 'Up'], sd, .15 * w); rotW(sb[tr + 'Leg'], sd, .75 * w); rotW(sb.sp1, sd, -.06 * w); return; } }
  if (f._sdL > 0) { f._sdL -= dt; const u = 1 - Math.max(0, f._sdL) / .22, k = Math.sin(u * Math.PI) * (f._sdK || .6); b.g.position.y -= .1 * k; rotW(sb.lUp, sd, -.22 * k); rotW(sb.rUp, sd, -.22 * k); rotW(sb.lLeg, sd, .4 * k); rotW(sb.rLeg, sd, .4 * k); rotW(sb.sp1, sd, .1 * k); } }
// steering in the air: pushing sideways mid-jump banks the body into the drift and the legs swing a little the other way, pushing ahead tips the chest forward, pulling back leans it back, so air control shows on the body
function airSteer(f, b, dt, aw) { const m = f.mv || _cp5.set(0, 0, 0), on = aw > .3 && f.alive && !f.grounded; b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q);
  const ml = Math.min(1, Math.hypot(m.x, m.z)), lz = on && ml > .2 ? (m.x * fw.x + m.z * fw.z) : 0, lx = on && ml > .2 ? (m.x * sd.x + m.z * sd.z) : 0, e = 1 - Math.exp(-dt * 7);
  f._asX = (f._asX || 0) + (lx - (f._asX || 0)) * e; f._asZ = (f._asZ || 0) + (lz - (f._asZ || 0)) * e; const ax = f._asX, az = f._asZ; if (Math.abs(ax) + Math.abs(az) < .02) return;
  const sb = styleBones(b), w = Math.min(1, aw); rotW(sb.hips, fw, -ax * .2 * w); rotW(sb.hips, sd, az * .12 * w); rotW(sb.sp1, fw, -ax * .08 * w); rotW(sb.lUp, fw, ax * .22 * w); rotW(sb.rUp, fw, ax * .22 * w); }
// jump take-off: the push-off leg stays driven straight down and back with the toes pointed for a moment after leaving the ground, and the body stretches tall out of it, before the knees come up into the jump
function takeoffPose(f, b, dt, busy) { f._toT -= dt; if (!f.alive || f.grounded && f._toT < .15) { f._toT = 0; f._toK = 1; return; } if (busy) { f._toK = Math.max(0, (f._toK ?? 1) - dt / .06); if (f._toK <= 0) { f._toT = 0; f._toK = 1; return; } } else f._toK = 1; /* an air dash or flip that cuts a jump short lets the push-off leg fold away over a few frames instead of vanishing */ const u = 1 - Math.max(0, f._toT) / .22, w = u < .2 ? (u / .2) * (u / .2) * (3 - 2 * u / .2) : 1 - Math.pow((u - .2) / .8, 1.6), sb = styleBones(b); /* the push-off leg extends over a few frames from the first instant of the jump instead of kicking half-way out on the first frame */ b.g.updateMatrixWorld(true);
  const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q), pu = (f.stepSide || 1) > 0 ? 'l' : 'r'; const wk = w * f._toK; rotW(sb[pu + 'Up'], sd, .55 * wk); rotW(sb[pu + 'Leg'], sd, -.35 * wk); rotW(sb[pu + 'Foot'], sd, .55 * wk); rotW(sb.sp1, sd, -.08 * wk); rotW(sb.neck, sd, -.06 * wk); }
// coming out of a ground dodge: the fighter skids into a low crouch with one hand dropped to touch the floor on the side they dodged toward, a scuff of dust under the palm, then springs back up into the stance
function dodgeRecover(f, b, dt, busy) { f._drT -= dt; if (busy || !f.alive || !f.grounded || f.dodgeT > 0 || f.flinch > .1 || f.knockT > 0) { f._drT = 0; return; } const u = 1 - Math.max(0, f._drT) / .34, w = u < .25 ? Math.sin(u / .25 * Math.PI / 2) : 1 - Math.pow((u - .25) / .75, 2) * (3 - 2 * (u - .25) / .75), B = b.bones, sb = styleBones(b);
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), d = f.dodgeDir || fw, lx = d.x * sd.x + d.z * sd.z, s = Math.abs(lx) > .3 ? Math.sign(lx) : ((f.stepSide || 1) > 0 ? 1 : -1);
  b.g.position.y -= .16 * w; rotW(sb.sp1, sd, .22 * w); rotW(sb.sp1, fw, -s * .12 * w); rotW(sb.lUp, sd, -.45 * w); rotW(sb.rUp, sd, -.45 * w); rotW(sb.lLeg, sd, .75 * w); rotW(sb.rLeg, sd, .75 * w);
  const A = s > 0 ? B.lArm : B.rArm, Fo = s > 0 ? B.lFore : B.rFore, H = s > 0 ? B.lHand : B.rHand, dn = _cp3.copy(up).multiplyScalar(-.85).addScaledVector(sd, s * .5).addScaledVector(fw, .15).normalize(); BONE_W = .85 * w; pointBone(A, Fo, dn); pointBone(Fo, H, dn); BONE_W = 1;
  if (u > .22 && !f._drD && !REPLAY && H) { skidPair(f, Math.atan2(d.x, d.z), .55, -.35); f._drD = 1; const hp = H.getWorldPosition(_cp4).setY((f.floor || 0) + .06); for (let k = 0; k < (FXK < .6 ? 4 : 8); k++) dust.emit(hp.clone().add(rv(.1, 0)), new V3(R(-1, 1) - d.x * .8, R(.3, .9), R(-1, 1) - d.z * .8), COL.dirt2, R(.15, .28), R(.3, .5), 2, .55, 1.4); }
  if (u < .1) f._drD = 0; }
// air dash: instead of the ground dodge's tuck, the body tips into the dash like a dive, arms swept back along the sides, legs trailing long behind with the toes pointed
function airDashPose(f, b) { const sb = styleBones(b), B = b.bones, u = 1 - Math.max(0, f.dodgeT) / (f.dodgeMax || .18), e = u < .2 ? u / .2 : 1 - Math.pow((u - .2) / .8, 1.6), d = f.dodgeDir; /* the dash stretch now unwinds all the way by the end of the dash instead of dropping its last third in one frame */ if (!d) return; b.g.updateMatrixWorld(true);
  const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), ax = _cp6.set(0, 1, 0).cross(_cp5.copy(d)).normalize();
  rotW(sb.hips, ax, .4 * e); rotW(sb.neck, ax, -.25 * e); rotW(sb.lLeg, sd, .18 * e); rotW(sb.rLeg, sd, .35 * e); rotW(sb.lFoot, sd, .4 * e); rotW(sb.rFoot, sd, .4 * e);
  const bk = _cp3.copy(d).multiplyScalar(-.85).addScaledVector(up, -.2); BONE_W = .8 * e; pointBone(B.lArm, B.lFore, _cp4.copy(bk).addScaledVector(sd, .35).normalize()); pointBone(B.rArm, B.rFore, _cp4.copy(bk).addScaledVector(sd, -.35).normalize()); pointBone(B.lFore, B.lHand, _cp4.copy(bk).addScaledVector(sd, .2).normalize()); pointBone(B.rFore, B.rHand, _cp4.copy(bk).addScaledVector(sd, -.2).normalize()); BONE_W = 1; }
/* hop chain: each chained sprint hop opens into a long running bound, the lead knee driven high and the trail leg stretched out behind, the opposite arm swinging through and the chest pitched over the stride; the lead leg swaps every hop and the legs gather under the body as it drops to land */
function hopBound(f, b, dt, busy) {
  const on = !busy && f.alive && !f.grounded && f.hopN > 0; f._hbW = (f._hbW || 0) + ((on ? Math.min(1, .7 + f.hopN * .15) : 0) - (f._hbW || 0)) * (1 - Math.exp(-dt * (on ? 12 : 9))); const w = f._hbW; if (w < .01) return;
  if (on) f._hbS = f.hopN % 2 ? 1 : -1; const sb = styleBones(b), B = b.bones; b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x), vy = f.vy || 0, open = w * (.55 + .45 * Math.max(0, Math.min(1, (vy + 4) / 10)));
  const lead = (f._hbS || 1) > 0, LU = lead ? sb.lUp : sb.rUp, LL = lead ? sb.lLeg : sb.rLeg, TU = lead ? sb.rUp : sb.lUp, TL = lead ? sb.rLeg : sb.lLeg, TF = lead ? sb.rFoot : sb.lFoot;
  if (LU) rotW(LU, side, -.72 * open); if (LL) rotW(LL, side, .85 * open); if (TU) rotW(TU, side, .45 * open); if (TL) rotW(TL, side, .42 * open); if (TF) rotW(TF, side, .28 * open); /* a long, low running bound rather than a high-kneed skip */
  if (sb.sp1) rotW(sb.sp1, side, .2 * w); if (sb.sp2) rotW(sb.sp2, fwd, (lead ? -1 : 1) * .1 * open);
  const FA = lead ? B.rArm : B.lArm, BA = lead ? B.lArm : B.rArm; if (FA) rotW(FA, side, -.48 * open); if (BA) rotW(BA, side, .38 * open);
}
// a sprint pivot: the body drops low into the turn, the inside hand drags along the floor and the outside leg braces wide
function pivotPose(f, b) {
  const u = 1 - Math.max(0, f.pivotT) / .24, k = Math.sin(u * Math.PI), sd0 = f.pivotS || 1, sb = styleBones(b), B = b.bones; b.g.updateMatrixWorld(true);
  const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), ins = sd0 > 0 ? 1 : -1;
  const dn = _cp3.set(0, -1, 0).addScaledVector(sd, .55 * ins).addScaledVector(fw, -.15).normalize(), arm = ins > 0 ? B.lArm : B.rArm, fore = ins > 0 ? B.lFore : B.rFore, hand = ins > 0 ? B.lHand : B.rHand;
  BONE_W = .9 * k; pointBone(arm, fore, dn); pointBone(fore, hand, dn); BONE_W = 1;
  const oUp = ins > 0 ? sb.rUp : sb.lUp, oLeg = ins > 0 ? sb.rLeg : sb.lLeg, iUp = ins > 0 ? sb.lUp : sb.rUp, iLeg = ins > 0 ? sb.lLeg : sb.rLeg; if (oUp) rotW(oUp, fw, .35 * k * ins); if (oLeg) rotW(oLeg, sd, .2 * k); if (iUp) rotW(iUp, sd, -.55 * k); if (iLeg) rotW(iLeg, sd, 1.1 * k); if (sb.sp1) rotW(sb.sp1, fw, -.25 * k * ins); // the inside knee bends deep so the body sinks low enough for the hand to reach the floor
  if (k > .5 && hand && !REPLAY && PR(FXK < .6 ? .5 : .9)) { const hp = hand.getWorldPosition(_cp4).setY((f.floor || 0) + .08); dust.emit(hp.clone(), new V3(R(-1, 1), R(.4, 1), R(-1, 1)), COL.dirt2, R(.2, .34), R(.35, .5), 0, .55, 1); glow.emit(hp.clone(), rv(2, 1.5), COL.ember, R(.03, .05), R(.1, .2), 10); }
}
// stepping up onto a ledge: the leading knee lifts high to clear the edge and the foot comes down flat on top, alternating legs up a run of steps
function stepKnee(f, b) {
  const M = f._mf; if (M._skS !== M._suId) { M._skS = M._suId; M._skL = !M._skL; } const u = 1 - Math.max(0, M.suT) / .26, k = Math.sin(Math.min(1, u * 1.3) * Math.PI) * .9, sb = styleBones(b); b.g.updateMatrixWorld(true);
  const sd = _cp2.set(1, 0, 0).applyQuaternion(b.g.getWorldQuaternion(_sq3)), up = M._skL ? sb.lUp : sb.rUp, lg = M._skL ? sb.lLeg : sb.rLeg, ft = M._skL ? sb.lFoot : sb.rFoot;
  if (up) rotW(up, sd, -.75 * k); if (lg) rotW(lg, sd, 1.05 * k); if (ft) rotW(ft, sd, -.3 * k);
}
// foot planting: standing or creeping beside a step, low wall or raised slab, the foot that is over the higher floor bends at the knee and rests on it instead of sinking into it
function footPlant(f, b, dt, busy) {
  const M = f._mf; M._fpC = (M._fpC || 0) - dt; const sp = f.hv ? Math.hypot(f.hv.x, f.hv.z) : 9, sb = styleBones(b);
  const on = !busy && f.alive && f.grounded && sp < 1.2 && !(f.knockT > 0) && !(f.flinch > 0) && !(f.slideT > 0) && !(f.dodgeT > 0) && !(M.suT > 0) && !(f.hangT > 0) && !(f.landT > 0);
  if (M._fpC <= 0) { M._fpC = .1; const pl = M._fpL, pr = M._fpR; M._fpL = M._fpR = 0; M._fpHL = M._fpHL || 0; M._fpHR = M._fpHR || 0; if (on && sb.lFoot && sb.rFoot && sb.lUp && sb.rUp) { b.g.updateMatrixWorld(true); const fl0 = f.floor || 0; for (let q = 0; q < 2; q++) { const fp = (q ? sb.rFoot : sb.lFoot).getWorldPosition(_cp5), d = floorAt(fp.x, fp.z, fl0 + .5) - fl0; if (d > .06 && d < .5) { if (q) M._fpR = d; else M._fpL = d; } } if ((M._fpH = (M._fpH || 0) + 1) && !M._fpL && pl && M._fpHL++ < 3) M._fpL = pl; else if (M._fpL) M._fpHL = 0; if (!M._fpR && pr && M._fpHR++ < 3) M._fpR = pr; else if (M._fpR) M._fpHR = 0; } } // a foot that has found the step keeps resting on it through a little idle sway at the very edge
  const e = 1 - Math.exp(-dt * 10); M._fpl = (M._fpl || 0) + ((on ? M._fpL : 0) - (M._fpl || 0)) * e; M._fpr = (M._fpr || 0) + ((on ? M._fpR : 0) - (M._fpr || 0)) * e;
  if (M._fpl < .01 && M._fpr < .01) return;
  b.g.updateMatrixWorld(true); const sd = _cp2.set(1, 0, 0).applyQuaternion(b.g.getWorldQuaternion(_sq3));
  for (let q = 0; q < 2; q++) { const d = q ? M._fpr : M._fpl; if (d < .01) continue; const up0 = q ? sb.rUp : sb.lUp, lg0 = q ? sb.rLeg : sb.lLeg, ft0 = q ? sb.rFoot : sb.lFoot; if (!M._legL && up0 && lg0 && ft0) M._legL = up0.getWorldPosition(_cp5).distanceTo(lg0.getWorldPosition(_cp6)) + lg0.getWorldPosition(_cp6).distanceTo(ft0.getWorldPosition(_cp7)); const a = Math.acos(Math.max(.35, 1 - d * .6 / (M._legL || .9))), up = q ? sb.rUp : sb.lUp, lg = q ? sb.rLeg : sb.lLeg, ft = q ? sb.rFoot : sb.lFoot; if (up) rotW(up, sd, -a); if (lg) rotW(lg, sd, 2 * a); if (ft) rotW(ft, sd, -a); }
}
// in the air the eyes go where the body is going: the chin lifts a touch on the way up, and on the way down the head tips forward to watch the landing spot, more the faster the drop
function headAir(f, b, dt, busy) {
  const M = f._mf, sb = styleBones(b), air = !busy && f.alive && !f.grounded && !(f.flipT > 0) && !(f.launched > 0) && !(f.hangT > 0) && !f.wallSlide && !f.glide && !(f.climbT > 0) && !(f.dodgeT > 0) && !(f.slideT > 0);
  const vy = f.vy || 0, want = air ? Math.max(-.22, Math.min(.5, -vy * .045)) : 0; M._haP = (M._haP || 0) + (want - (M._haP || 0)) * (1 - Math.exp(-dt * 12)); if (Math.abs(M._haP) < .005) return;
  b.g.updateMatrixWorld(true); const sd = _cp2.set(Math.cos(b.g.rotation.y), 0, -Math.sin(b.g.rotation.y)); const nk = b._neck && b._neck !== -1 ? b._neck : sb.neck, hd = b._head && b._head !== -1 ? b._head : null; if (nk) rotW(nk, sd, M._haP * .45); if (hd) rotW(hd, sd, M._haP * .55);
}
// winded: stop after a long hard run and the fighter bends over with hands on the knees to catch their breath, straightening the moment they move again
function windedPose(f, b, dt, busy) {
  const sp = f.hv ? Math.hypot(f.hv.x, f.hv.z) : 9, still = !busy && f.alive && f.grounded && sp < .4 && !(f.mv && f.mv.lengthSq() > .02) && !(f.flinch > 0) && !(f.knockT > 0) && !(f._ttK > .1);
  f._wdS = still && (f._brE || 0) > .6 ? (f._wdS || 0) + dt : 0; const want = f._wdS > .45 ? 1 : 0;
  f._wdK = (f._wdK || 0) + (want - (f._wdK || 0)) * (1 - Math.exp(-(want ? 3 : 16) * dt)); if (f._wdK < .02) return;
  const k = f._wdK, B = b.bones, sb = styleBones(b), heave = Math.sin(f._brP || 0) * .5 + .5; b.g.updateMatrixWorld(true);
  const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q);
  if (sb.spine) rotW(sb.spine, sd, (.22 + heave * .05) * k); if (sb.sp1) rotW(sb.sp1, sd, (.3 + heave * .06) * k); if (sb.neck) rotW(sb.neck, sd, -.35 * k); // bent over, head up looking ahead
  if (sb.lUp) rotW(sb.lUp, sd, -.3 * k); if (sb.rUp) rotW(sb.rUp, sd, -.3 * k); if (sb.lLeg) rotW(sb.lLeg, sd, .45 * k); if (sb.rLeg) rotW(sb.rLeg, sd, .45 * k); b.g.position.y -= .1 * k;
  const dl = _cp3.set(0, -1, 0).addScaledVector(fw, .55).addScaledVector(sd, .12).normalize(), dr = _cp4.set(0, -1, 0).addScaledVector(fw, .55).addScaledVector(sd, -.12).normalize();
  BONE_W = .85 * k; pointBone(B.lArm, B.lFore, dl); pointBone(B.rArm, B.rFore, dr); BONE_W = .7 * k; pointBone(B.lFore, B.lHand, _cp3.set(0, -1, 0).addScaledVector(fw, .2).normalize()); pointBone(B.rFore, B.rHand, _cp3.set(0, -1, 0).addScaledVector(fw, .2).normalize()); BONE_W = 1; // hands braced on the knees
}
function teeterPose(f, b, dt, busy) {
  f._ttC = (f._ttC || 0) - dt; const sp = f.hv ? Math.hypot(f.hv.x, f.hv.z) : 9;
  if (f._ttC <= 0) { f._ttC = .15; f._ttOn = 0; if (!busy && f.alive && f.grounded && (f.floor || 0) > .35 && sp < .6 && !(f.mv && f.mv.lengthSq() > .02) && !(f.knockT > 0)) { const fx = Math.sin(b.g.rotation.y), fz = Math.cos(b.g.rotation.y); if (f.floor - floorAt(f.pos.x + fx * .55, f.pos.z + fz * .55, f.pos.y) > .3) f._ttOn = 1; } }
  f._ttK = (f._ttK || 0) + ((f._ttOn ? 1 : 0) - (f._ttK || 0)) * (1 - Math.exp(-(f._ttOn ? 4 : 9) * dt)); if (f._ttK < .02) return;
  f._ttP = (f._ttP || 0) + dt * 7.5; const k = f._ttK, B = b.bones, sb = styleBones(b); b.g.updateMatrixWorld(true);
  const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q);
  if (sb.sp1) rotW(sb.sp1, sd, -(.16 + .06 * Math.sin(f._ttP * .5)) * k); // weight thrown back off the edge
  if (B.lArm) rotW(B.lArm, sd, (-.9 + Math.sin(f._ttP) * 1.1) * k); if (B.rArm) rotW(B.rArm, sd, (-.9 + Math.sin(f._ttP + Math.PI * .7) * 1.1) * k); // the arms wheel round, out of step with each other
  if (B.lArm) rotW(B.lArm, fw, .5 * k); if (B.rArm) rotW(B.rArm, fw, -.5 * k);
  if (sb.lFoot) rotW(sb.lFoot, sd, -.25 * k); if (sb.rFoot) rotW(sb.rFoot, sd, -.25 * k); // up on the heels
}
// turning: the head swings round into the new direction a beat before the body follows, the neck taking part of the turn
const _hlUp = new V3(0, 1, 0);
function headLead(f, b, dt, busy) {
  const ry = b.g.rotation.y, d0 = ry - (f._hlY ?? ry), dy = Math.atan2(Math.sin(d0), Math.cos(d0)); f._hlY = ry;
  const rate = dt > 0 ? dy / dt : 0, want = busy || !f.alive || f.knockT > 0 || f.launched > 0 || f.flipT > 0 || f.rollT > 0 ? 0 : Math.max(-.55, Math.min(.55, rate * .085));
  f._hlA = (f._hlA || 0) + (want - (f._hlA || 0)) * (1 - Math.exp(-(Math.abs(want) > Math.abs(f._hlA || 0) ? 14 : 6) * dt)); if (Math.abs(f._hlA) < .01) return;
  if (!b._head) { b._head = findBone(b.root, 'Head') || -1; b._neck = findBone(b.root, 'Neck') || -1; }
  if (b._neck !== -1) rotW(b._neck, _hlUp, f._hlA * .4); if (b._head !== -1) rotW(b._head, _hlUp, f._hlA * .6);
}
// the head keeps track of the nearest opponent: while running past or standing side-on, it turns to watch them (up to about 70 degrees), and lets go when they're behind or far away
function headWatch(f, b, dt, busy) {
  f._hwC = (f._hwC || 0) - dt; if (f._hwC <= 0) { f._hwC = .2; let best = null, bd = 18; for (const o of fighters) if (o !== f && o.alive && o.team !== f.team) { const d = Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z); if (d < bd) { bd = d; best = o; } } f._hwO = best; }
  let want = 0; const o = f._hwO;
  if (o && !busy && f.alive && !(f.knockT > 0) && !(f.launched > 0) && !(f.flipT > 0) && !(f.rollT > 0)) { const ry = b.g.rotation.y, a = Math.atan2(o.pos.x - f.pos.x, o.pos.z - f.pos.z) - ry, d = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(d) < 2.1) want = Math.max(-1.2, Math.min(1.2, d)); }
  f._hwA = (f._hwA || 0) + (want - (f._hwA || 0)) * (1 - Math.exp(-5 * dt)); if (Math.abs(f._hwA) < .02) return;
  if (!b._head) { b._head = findBone(b.root, 'Head') || -1; b._neck = findBone(b.root, 'Neck') || -1; }
  if (b._neck !== -1) rotW(b._neck, _hlUp, f._hwA * .35); if (b._head !== -1) rotW(b._head, _hlUp, f._hwA * .5);
}
// climbing: hanging from a ledge by both hands with the legs dangling, pulling up and pressing down over the edge with one knee coming up, and one hand braced on the wall while sliding down it
function climbPose(f, b) {
  const sb = styleBones(b), B = b.bones, sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  const legs = (lead, trail, kL, kT) => { rotW(sb.lUp, side, -lead); rotW(sb.lLeg, side, kL); rotW(sb.rUp, side, -trail); rotW(sb.rLeg, side, kT); };
  const arms = (lA, rA, lF, rF, w) => { BONE_W = w; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, lF || lA); pointBone(B.rFore, B.rHand, rF || rA); BONE_W = 1; };
  const upL = _cp3.set(0, 1, 0).addScaledVector(fwd, .32).addScaledVector(side, .12).normalize(), upR = _cp4.set(0, 1, 0).addScaledVector(fwd, .32).addScaledVector(side, -.12).normalize();
  if (f.hangT > 0) { const ht = GT.value - (f._hcS || 0), cs = Math.min(1, (f._hcV || 0) / 12) * Math.exp(-ht * 2.6) * Math.sin(ht * 7.5), sw = Math.sin(GT.value * 3.2) * .08 + cs * .55, hw = sm(ht / .08); arms(upL, upR, null, null, hw); /* the hands reach up onto the edge over a few frames as the ledge is caught instead of appearing there */ legs(.12 + sw, .05 - sw * .7, .35 + Math.max(0, cs) * .5, .22 + Math.max(0, -cs) * .4); b.g.rotation.x += cs * .22; return; } // catching a ledge from a fall, the legs swing on under the hands like a pendulum and settle
  const k = f.mantleT > 0 ? 1 - Math.max(0, f.mantleT) / .35 : f.climbT > 0 && !f._mtD ? 1 - Math.max(0, f.climbT) / .6 : -1; /* once a ledge pull-up has finished, the rest of its climb time no longer restarts the pull-up pose halfway through */
  if (k >= 0) { // pull up, then press down over the edge
    const dnL = _cp5.set(0, -1, 0).addScaledVector(fwd, .45).addScaledVector(side, .3).normalize(), dnR = _cp6.set(0, -1, 0).addScaledVector(fwd, .45).addScaledVector(side, -.3).normalize(), u = sm(k / .7), w = 1 - sm((k - .75) / .25);
    arms(upL.clone().lerp(dnL, u).normalize(), upR.clone().lerp(dnR, u).normalize(), null, null, w);
    const kn = Math.sin(Math.min(1, k * 1.3) * Math.PI) * w; legs(.25 * w + .9 * kn, .1 * w, .4 * w + 1.5 * kn, .3 * w); return; }
  // wall slide: the wall-side hand braced flat on the wall, the other arm out, knees bent
  const n = f.wallSlide || !f._wsN ? f.wallN : f._wsN, toWall = _cp5.set(-n.x, 0, -n.z), /* after leaving the wall in the air the brace hand and bent knees ease off instead of snapping away */ wallLeft = toWall.dot(side) > 0, brace = toWall.clone().add(_cp6.set(0, .35, 0)).normalize(), out = side.clone().multiplyScalar(wallLeft ? -1 : 1).add(_cp6.set(0, .15, 0)).normalize();
  const ww = Math.min(1, f._wslW || 0); /* the hand reaches out to the wall and the knees bend in over a few frames as the slide begins */
  if (wallLeft) arms(brace, out, null, null, .85 * ww); else arms(out, brace, null, null, .85 * ww);
  legs(.35 * ww, .15 * ww, .7 * ww, .5 * ww);
}
// sliding: lead leg stretched out ahead, the other folded underneath, one hand skimming the ground behind and the other arm forward for balance, instead of the whole body tipping back like a plank
function slidePose(f, b) {
  const sb = styleBones(b), B = b.bones, e = f.slideT > 0 ? (u => u * u * (3 - 2 * u))(Math.max(0, Math.min(1, f.slideT / .15, (.6 - f.slideT) / .2))) : (f._slE || 0) * (u => u * u * (3 - 2 * u))(Math.max(0, f._slF || 0) / .14); if (e <= .005) return;
  b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  rotW(sb.lUp, side, -1.05 * e); rotW(sb.lLeg, side, .15 * e); rotW(sb.lFoot, side, .3 * e);
  rotW(sb.rUp, side, -.25 * e); rotW(sb.rUp, fwd, -.25 * e); rotW(sb.rLeg, side, 2.1 * e); rotW(sb.rFoot, side, -.4 * e);
  if (sb.sp1) rotW(sb.sp1, side, .3 * e); if (sb.neck) rotW(sb.neck, side, .15 * e);
  const trail = _cp3.set(0, -1, 0).addScaledVector(fwd, -.45).addScaledVector(side, -.55).normalize(), lead = _cp4.copy(fwd).multiplyScalar(.85).addScaledVector(side, .35).add(_cp5.set(0, .15, 0)).normalize();
  BONE_W = e; pointBone(B.rArm, B.rFore, trail); pointBone(B.rFore, B.rHand, trail); pointBone(B.lArm, B.lFore, lead); pointBone(B.lFore, B.lHand, lead); BONE_W = 1;
  if (e > .6 && B.rHand && !REPLAY && PR(FXK < .6 ? .5 : .9)) { const hp = B.rHand.getWorldPosition(_cp5).setY((f.floor || 0) + .05); dust.emit(hp, new V3(R(-.4, .4) - f.hv.x * .05, R(.2, .6), R(-.4, .4) - f.hv.z * .05), COL.dirt2, R(.12, .24), R(.3, .45), 0, .55, 1); if (PR(.3)) glow.emit(hp.clone(), new V3(R(-1, 1), R(.5, 1.5), R(-1, 1)), COL.fire2, R(.02, .04), R(.1, .2), 9); } // the trailing hand drags along the ground, fingers scraping up grit and the odd spark
}
// gliding: arms spread wide like wings with a slow sway, body tipped forward and legs trailing together
function glidePose(f, b) {
  const sb = styleBones(b), B = b.bones, w = f._glW, t = GT.value; b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x), sw = Math.sin(t * 1.7) * .12;
  const lA = _cp3.copy(side).add(_cp5.set(0, .12 + sw, 0)).addScaledVector(fwd, -.12).normalize(), rA = _cp4.copy(side).negate().add(_cp5.set(0, .12 - sw, 0)).addScaledVector(fwd, -.12).normalize();
  BONE_W = w; pointBone(B.lArm, B.lFore, lA); pointBone(B.lFore, B.lHand, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.rFore, B.rHand, rA); BONE_W = 1;
  if (sb.sp1) rotW(sb.sp1, side, .22 * w); if (sb.neck) rotW(sb.neck, side, -.25 * w);
  rotW(sb.lUp, side, .18 * w); rotW(sb.rUp, side, .14 * w); rotW(sb.lLeg, side, .25 * w); rotW(sb.rLeg, side, .35 * w); rotW(sb.lFoot, side, .4 * w); rotW(sb.rFoot, side, .4 * w);
  b.g.rotation.z += Math.sin(t * 1.7 + 1) * .06 * w;
}
// wall running: the hand on the open side swings out for balance and the wall-side arm tucks in, with the head turned along the run
function wallRunPose(f, b, dt, on) { if (on) f._wrN = (f._wrN || new V3()).copy(f.wallN); f._wrW = (f._wrW || 0) + ((on ? 1 : 0) - (f._wrW || 0)) * (1 - Math.exp(-dt * (on ? 16 : 10))); if (f._wrW < .01 || !f._wrN) return; /* the wall-run arms blend in as the run starts and back out after a jump off, instead of snapping */
  const B = b.bones, sb = styleBones(b), w = f._wrW * (on ? Math.min(1, f.wallRun / .15) : 1); b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x), n = f._wrN, wallLeft = -(n.x * side.x + n.z * side.z) > 0;
  const open = _cp3.copy(side).multiplyScalar(wallLeft ? -1 : 1).add(_cp5.set(0, .3, 0)).addScaledVector(fwd, -.2).normalize(), tuck = _cp4.copy(fwd).multiplyScalar(.5).add(_cp5.set(0, -.4, 0)).addScaledVector(side, wallLeft ? .2 : -.2).normalize();
  BONE_W = w * .85; if (wallLeft) { pointBone(B.rArm, B.rFore, open); pointBone(B.rFore, B.rHand, open); pointBone(B.lArm, B.lFore, tuck); } else { pointBone(B.lArm, B.lFore, open); pointBone(B.lFore, B.lHand, open); pointBone(B.rArm, B.rFore, tuck); } BONE_W = 1;
  if (sb.sp1) rotW(sb.sp1, side, .15 * w);
  const p0 = f._wrP || 0; f._wrP = p0 + (f._dtA || .016) * 13; // each footfall on the wall knocks a puff off it, with whatever the wall is made of
  if (!REPLAY && on && w > .5 && Math.floor(p0 / Math.PI) !== Math.floor(f._wrP / Math.PI)) { const ft = Math.floor(f._wrP / Math.PI) % 2 ? sb.lFoot : sb.rFoot; if (ft) { const fp = ft.getWorldPosition(new V3()).addScaledVector(n, -.25), wk = WALL_FX[MAPK] || 'spark'; wallStep(f, n, ft.getWorldPosition(new V3()));
    for (let i = 0; i < (FXK < .6 ? 3 : 6); i++) dust.emit(fp.clone().add(rv(.08, .08)), n.clone().multiplyScalar(R(.8, 1.6)).add(new V3(R(-.3, .3), R(-.2, .5), R(-.3, .3))), wk === 'frost' ? COL.ice2 : wk === 'wood' ? (COL.splinter || (COL.splinter = C(0x8a6440))) : COL.dirt2, R(.14, .26), R(.3, .45), 2, .6, 1);
    if (wk === 'metal' || wk === 'spark') for (let i = 0; i < 3; i++) glow.emit(fp.clone(), n.clone().multiplyScalar(2).add(rv(1, 1.2)), COL.fire2, R(.03, .06), R(.12, .25), 10); } }
}
// flips and landing rolls: the knees pull in to the chest, the back rounds and the hands grab the shins, so the body turns over as a tight ball instead of spinning stiff like a plank
function tuckPose(f, b, k) {
  if (k <= .01) return; const sb = styleBones(b), B = b.bones; b.g.updateMatrixWorld(true);
  const q = b.g.getWorldQuaternion(_sq3), fwd = _cp1.set(0, 0, 1).applyQuaternion(q), side = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  rotW(sb.lUp, side, -1.55 * k); rotW(sb.rUp, side, -1.4 * k); rotW(sb.lLeg, side, 2.3 * k); rotW(sb.rLeg, side, 2.15 * k);
  rotW(sb.lFoot, side, .4 * k); rotW(sb.rFoot, side, .4 * k);
  if (sb.spine) rotW(sb.spine, side, .22 * k); if (sb.sp1) rotW(sb.sp1, side, .3 * k); if (sb.neck) rotW(sb.neck, side, .25 * k);
  const lA = _cp3.copy(fwd).multiplyScalar(.75).addScaledVector(up, -.45).addScaledVector(side, .3).normalize(), rA = _cp4.copy(fwd).multiplyScalar(.75).addScaledVector(up, -.45).addScaledVector(side, -.3).normalize();
  const lF = _cp5.copy(fwd).multiplyScalar(.25).addScaledVector(up, -.95).addScaledVector(side, -.12).normalize(), rF = _cp6.copy(fwd).multiplyScalar(.25).addScaledVector(up, -.95).addScaledVector(side, .12).normalize();
  BONE_W = k * .85; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, lF); pointBone(B.rFore, B.rHand, rF); BONE_W = 1;
}
// riding: low and side-on with the knees bent and the arms out for balance, swaying with the board (dash surfs and element travel on a rock, sand, metal, wave or vine board)
function surfPose(f, b, w) {
  const sb = styleBones(b), B = b.bones; b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
    const t = GT.value * 6 + (f._ph || 0); b.g.position.y -= .22 * w; b.g.rotation.z += Math.sin(t) * .06 * w;
    if (sb.hips) rotW(sb.hips, UP, .55 * w); if (sb.sp1) rotW(sb.sp1, UP, -.3 * w);
    rotW(sb.lUp, side, -.75 * w); rotW(sb.lLeg, side, 1.25 * w); rotW(sb.rUp, side, -.2 * w); rotW(sb.rLeg, side, 1.1 * w); rotW(sb.lFoot, side, -.35 * w); rotW(sb.rFoot, side, -.4 * w);
    const lA = _cp3.copy(side).multiplyScalar(.9).add(_cp5.set(0, .1, 0)).addScaledVector(fwd, .35).normalize(), rA = _cp4.copy(side).multiplyScalar(-.9).add(_cp5.set(0, -.05, 0)).addScaledVector(fwd, -.3).normalize();
    BONE_W = w * .85; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, lA); pointBone(B.rFore, B.rHand, rA); BONE_W = 1;
}
// hovering travel (Air's wind glide, Shadow's shade drift): the legs drift together behind, the body leans into the glide and the arms trail back
function hoverPose(f, b, w) {
  const sb = styleBones(b), B = b.bones, t = GT.value * 2.2 + (f._ph || 0); b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  b.g.rotation.x += .2 * w; b.g.position.y += Math.sin(t) * .05 * w;
  rotW(sb.lUp, side, (.1 + Math.sin(t) * .06) * w); rotW(sb.rUp, side, (.28 - Math.sin(t) * .06) * w); rotW(sb.lLeg, side, .35 * w); rotW(sb.rLeg, side, .6 * w); rotW(sb.lFoot, side, .55 * w); rotW(sb.rFoot, side, .55 * w);
  if (sb.neck) rotW(sb.neck, side, -.25 * w);
  const lA = _cp3.copy(fwd).multiplyScalar(-.6).addScaledVector(side, .55).add(_cp5.set(0, -.5, 0)).normalize(), rA = _cp4.copy(fwd).multiplyScalar(-.6).addScaledVector(side, -.55).add(_cp5.set(0, -.5, 0)).normalize();
  BONE_W = w * .75; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, lA); pointBone(B.rFore, B.rHand, rA); BONE_W = 1;
}
// dash moves get a body to match: a fire jet flies head-first like a rocket with the arms swept back, a wave or sand surf rides low and side-on with the arms out for balance, and Metal's rail charge drops a shoulder and drives the head down
function dashPose(f, b, w) {
  const sb = styleBones(b), B = b.bones, da = f.dashA || {}, kind = da.trail === 'fire' ? 'jet' : (da.ram && (f.el === 'metal' || f.el === 'iron')) ? 'charge' : 'surf';
  b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  if (kind === 'jet') {
    b.g.rotation.x += .95 * w; b.g.position.y += .35 * w;
    rotW(sb.lUp, side, .15 * w); rotW(sb.rUp, side, .3 * w); rotW(sb.lLeg, side, .25 * w); rotW(sb.rLeg, side, .55 * w); rotW(sb.lFoot, side, .5 * w); rotW(sb.rFoot, side, .5 * w);
    if (sb.neck) rotW(sb.neck, side, -.55 * w);
    const lA = _cp3.copy(fwd).multiplyScalar(-.85).addScaledVector(side, .35).add(_cp5.set(0, -.35, 0)).normalize(), rA = _cp4.copy(fwd).multiplyScalar(-.85).addScaledVector(side, -.35).add(_cp5.set(0, -.35, 0)).normalize();
    BONE_W = w * .85; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, lA); pointBone(B.rFore, B.rHand, rA); BONE_W = 1;
  } else if (kind === 'surf') { surfPose(f, b, w);
  } else {
    b.g.rotation.x += .38 * w; b.g.position.y -= .12 * w;
    if (sb.sp1) rotW(sb.sp1, UP, .45 * w); if (sb.spine) rotW(sb.spine, side, .15 * w); if (sb.neck) rotW(sb.neck, side, -.35 * w);
    rotW(sb.lUp, side, -.7 * w); rotW(sb.lLeg, side, .8 * w); rotW(sb.rUp, side, .35 * w); rotW(sb.rLeg, side, .35 * w);
    const lA = _cp3.copy(fwd).multiplyScalar(.55).addScaledVector(side, .25).add(_cp5.set(0, -.55, 0)).normalize(), rA = _cp4.copy(fwd).multiplyScalar(.35).addScaledVector(side, -.55).add(_cp5.set(0, -.6, 0)).normalize();
    BONE_W = w * .8; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, _cp6.copy(fwd).addScaledVector(side, -.6).add(_cp5.set(0, .2, 0)).normalize()); pointBone(B.rFore, B.rHand, _cp6.copy(fwd).addScaledVector(side, .2).normalize()); BONE_W = 1;
  }
}
// ground pound: the fists lock together overhead and the knees tuck under for the drop, then it lands in a three-point crouch with one knee and one fist on the ground before standing up
function poundPose(f, b, w) {
  const sb = styleBones(b), B = b.bones; b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  rotW(sb.lUp, side, -.9 * w); rotW(sb.lLeg, side, 1.6 * w); rotW(sb.rUp, side, -.6 * w); rotW(sb.rLeg, side, 1.8 * w); rotW(sb.lFoot, side, .3 * w); rotW(sb.rFoot, side, .3 * w);
  if (sb.sp1) rotW(sb.sp1, side, .18 * w); if (sb.neck) rotW(sb.neck, side, .25 * w);
  const lA = _cp3.set(0, 1, 0).addScaledVector(fwd, .3).addScaledVector(side, .12).normalize(), rA = _cp4.set(0, 1, 0).addScaledVector(fwd, .3).addScaledVector(side, -.12).normalize(), h = _cp5.set(0, .55, 0).addScaledVector(fwd, .8).normalize();
  BONE_W = w * .85; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, _cp6.copy(h).addScaledVector(side, -.45).normalize()); pointBone(B.rFore, B.rHand, _cp6.copy(h).addScaledVector(side, .45).normalize()); BONE_W = 1;
}
function heroLandPose(f, b) {
  const u = 1 - Math.max(0, f.heroT) / .5, sm = x => x * x * (3 - 2 * x), w = u < .1 ? sm(u / .1) : u < .55 ? 1 : 1 - sm((u - .55) / .45); if (w <= .01) return;
  const sb = styleBones(b), B = b.bones; b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  b.g.position.y -= .5 * w; b.g.rotation.x += .32 * w;
  rotW(sb.lUp, side, -1.35 * w); rotW(sb.lLeg, side, 1.75 * w); rotW(sb.lFoot, side, -.35 * w);
  rotW(sb.rUp, side, .35 * w); rotW(sb.rLeg, side, 2.0 * w); rotW(sb.rFoot, side, .9 * w);
  if (sb.neck) rotW(sb.neck, side, -.45 * w);
  const rA = _cp3.copy(fwd).multiplyScalar(.35).addScaledVector(side, -.25).add(_cp5.set(0, -1, 0)).normalize(), lA = _cp4.copy(fwd).multiplyScalar(-.55).addScaledVector(side, .7).add(_cp5.set(0, -.1, 0)).normalize();
  BONE_W = w * .9; pointBone(B.rArm, B.rFore, rA); pointBone(B.rFore, B.rHand, rA); pointBone(B.lArm, B.lFore, lA); pointBone(B.lFore, B.lHand, lA); BONE_W = 1;
}
// turning on the spot: the feet stay planted while the body turns, then a quick step catches the legs up, so standing fighters stop spinning on their heels like a turntable
function turnStep(f, b, dt, idle) {
  const y = b.g.rotation.y, last = f._tYaw == null ? y : f._tYaw; f._tYaw = y;
  let d = y - last; d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  if (!idle || Math.abs(d) > 1.2) { f._tAcc = (f._tAcc || 0) * Math.exp(-dt * 14); f._tStep = 0; }
  else if (f._tStep > 0) { f._tStep -= dt; const u = 1 - Math.max(0, f._tStep) / .24, e = u * u * (3 - 2 * u); f._tAcc = f._tFrom * (1 - e) + d * 0; }
  else { f._tAcc = (f._tAcc || 0) + d; if (Math.abs(f._tAcc) > .5) { f._tStep = .24; f._tFrom = f._tAcc; f._tSide = Math.sign(f._tAcc); } }
  const a = Math.max(-.7, Math.min(.7, f._tAcc || 0)); if (Math.abs(a) < .01 && !(f._tStep > 0)) return;
  const sb = styleBones(b); b.g.updateMatrixWorld(true);
  const side = _cp2.set(Math.cos(y), 0, -Math.sin(y));
  rotW(sb.lUp, UP, -a * .85); rotW(sb.rUp, UP, -a * .85); if (sb.sp1) rotW(sb.sp1, UP, a * .15);
  if (f._tStep > 0) { const k = Math.sin((1 - f._tStep / .24) * Math.PI), L = f._tSide > 0; rotW(L ? sb.lUp : sb.rUp, side, -.45 * k); rotW(L ? sb.lLeg : sb.rLeg, side, .85 * k); rotW(L ? sb.lFoot : sb.rFoot, side, -.25 * k); b.g.position.y += .03 * k; }
}
// starting to run from a standstill: a driving first stride, the lead knee up, the back leg pushing off long behind and the opposite arm punching forward, with a kick of dust from the back foot
function startPose(f, b) {
  const sb = styleBones(b), B = b.bones, u = 1 - Math.max(0, f.startT) / .3, sm = x => x * x * (3 - 2 * x), w = u < .25 ? sm(u / .25) : 1 - sm((u - .25) / .75); if (w <= .01) return;
  b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  b.g.rotation.x += .22 * w; b.g.position.y -= .06 * w;
  rotW(sb.lUp, side, -.8 * w); rotW(sb.lLeg, side, 1.05 * w); rotW(sb.lFoot, side, -.2 * w);
  rotW(sb.rUp, side, .5 * w); rotW(sb.rLeg, side, .3 * w); rotW(sb.rFoot, side, .45 * w);
  if (sb.neck) rotW(sb.neck, side, -.18 * w);
  const rA = _cp3.copy(fwd).multiplyScalar(.85).add(_cp5.set(0, -.2, 0)).addScaledVector(side, -.15).normalize(), lA = _cp4.copy(fwd).multiplyScalar(-.7).add(_cp5.set(0, -.55, 0)).addScaledVector(side, .25).normalize();
  BONE_W = w * .75; pointBone(B.rArm, B.rFore, rA); pointBone(B.rFore, B.rHand, _cp6.copy(rA).add(_cp5.set(0, .6, 0)).normalize()); pointBone(B.lArm, B.lFore, lA); pointBone(B.lFore, B.lHand, _cp6.copy(lA).add(_cp5.set(0, .3, 0)).addScaledVector(fwd, .5).normalize()); BONE_W = 1;
}
// braking: the lead foot plants out front, the back knee bends, the body leans back and the arms come forward for balance, then it settles into the stance
function stopPose(f, b) {
  const sb = styleBones(b), B = b.bones, u = 1 - f.stopT / .32, sm = x => x * x * (3 - 2 * x), e = (u < .2 ? sm(u / .2) : 1 - sm((u - .2) / .8)) * (f.stopK || 1); if (e <= .01) return;
  b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  rotW(sb.lUp, side, -.55 * e); rotW(sb.lLeg, side, .25 * e); rotW(sb.lFoot, side, .35 * e); rotW(sb.rUp, side, .15 * e); rotW(sb.rLeg, side, .9 * e); rotW(sb.rFoot, side, -.3 * e);
  if (sb.sp1) rotW(sb.sp1, side, -.18 * e); b.g.position.y -= .1 * e;
  const lA = _cp3.copy(fwd).multiplyScalar(.7).addScaledVector(side, .5).add(_cp5.set(0, -.15, 0)).normalize(), rA = _cp4.copy(fwd).multiplyScalar(.7).addScaledVector(side, -.5).add(_cp5.set(0, -.15, 0)).normalize();
  BONE_W = e * .8; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); BONE_W = 1;
}
// landing: the knees soak up the drop (deeper for bigger falls), the body dips and springs back, quickly enough not to slow you down
// running, the head no longer bobs and rocks with every stride: the stride's quick tilt is measured against its own slow average and most of it is taken out at the neck, so the gaze stays level while the body works underneath (leans and turns still come through)
const _hsA = new V3(), _hsQ = new THREE.Quaternion();
function headSteady(f, b, dt, sp) { const on = f.alive && f.grounded && sp > 2.2 && !(f.flinch > 0) && !(f.knockT > 0) && !(f.dodgeT > 0) && !(f.rollT > 0) ? Math.min(1, (sp - 2.2) / 1.5) : 0; f._hsW = (f._hsW || 0) + (on - (f._hsW || 0)) * Math.min(1, dt * 6); if (f._hsW < .02) { f._hsE = null; return; }
  const sb = styleBones(b), hd = b._head || (b._head = findBone(b.root, 'Head')); if (!hd || !sb.neck) return; b.g.updateMatrixWorld(true); hd.getWorldQuaternion(_hsQ); const up = _hsA.set(0, 1, 0).applyQuaternion(_hsQ), ry = b.g.rotation.y, fw = _cp1.set(Math.sin(ry), 0, Math.cos(ry)), sd = _cp2.set(fw.z, 0, -fw.x);
  const pit = Math.atan2(up.dot(fw), up.y), rol = Math.atan2(up.dot(sd), up.y), E = f._hsE || (f._hsE = { p: pit, r: rol }), k = Math.min(1, dt * 2.5); E.p += (pit - E.p) * k; E.r += (rol - E.r) * k;
  rotW(sb.neck, sd, -(pit - E.p) * .65 * f._hsW); rotW(sb.neck, fw, (rol - E.r) * .65 * f._hsW); }
function landPose(f, b) {
  const sb = styleBones(b), u = 1 - Math.max(0, f.landT) / f.landMax, sm = x => x * x * (3 - 2 * x), w = (u < .22 ? sm(u / .22) : 1 - sm((u - .22) / .78)) * f.landK;
  if (w <= .001) return;
  b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x), k = .42 * w;
  rotW(sb.lUp, side, -k * 1.4); rotW(sb.rUp, side, -k * 1.4); rotW(sb.lLeg, side, k * 2.6); rotW(sb.rLeg, side, k * 2.6); rotW(sb.lFoot, side, -k * 1.2); rotW(sb.rFoot, side, -k * 1.2);
  if (sb.sp1) rotW(sb.sp1, side, .16 * w);
  if (b.real && f.landK > .25 && b.bones.lArm) { const B = b.bones, up = _cp3.set(0, 1, 0), aw = w * Math.min(1, (f.landK - .25) / .5); BONE_W = .55 * aw; pointBone(B.lArm, B.lFore, _cp4.copy(up).multiplyScalar(-.55).addScaledVector(side, .75).addScaledVector(fwd, .25).normalize()); pointBone(B.rArm, B.rFore, _cp4.copy(up).multiplyScalar(-.55).addScaledVector(side, -.75).addScaledVector(fwd, .25).normalize()); BONE_W = 1; if (sb.neck) rotW(sb.neck, side, .22 * aw); } /* a hard landing: the arms go out and down for balance and the head dips with the weight, then everything recovers together */
  b.g.position.y -= k * .34;
  { const B = b.bones, aw = Math.min(1, w * 1.6) * Math.min(1, .35 + f.landK); if (aw > .02 && B.lArm) { const lA = _cp3.set(0, -.55, 0).addScaledVector(side, .75).addScaledVector(fwd, .35).normalize(), rA = _cp4.set(0, -.55, 0).addScaledVector(side, -.75).addScaledVector(fwd, .35).normalize(); BONE_W = aw * .8; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, _cp5.copy(lA).addScaledVector(fwd, .4).normalize()); pointBone(B.rFore, B.rHand, _cp6.copy(rA).addScaledVector(fwd, .4).normalize()); BONE_W = 1; } } // the arms drop out wide and forward to soak up the landing, harder drops more, instead of staying stiff
  if (f.landK > .78 && b.bones.rArm) { // heavy drop: the lead hand slaps down flat on the ground, the body sinks lower over it, and grit kicks out from the palm
    const B = b.bones, hw = Math.min(1, (f.landK - .78) / .22) * Math.min(1, w * 1.4), dn = _cp3.set(0, -1, 0).addScaledVector(side, -.38).addScaledVector(fwd, .42).normalize();
    BONE_W = hw; pointBone(B.rArm, B.rFore, dn); pointBone(B.rFore, B.rHand, dn); BONE_W = 1;
    if (sb.sp1) rotW(sb.sp1, side, .22 * hw); b.g.position.y -= .12 * hw;
    if (!f._plant && u > .06 && !REPLAY && B.rHand) { f._plant = 1; const hp = B.rHand.getWorldPosition(_cp4).setY((f.floor || 0) + .12); for (let q = 0; q < (FXK < .6 ? 6 : 12); q++) { const a = Math.random() * Math.PI * 2; dust.emit(hp.clone(), new V3(Math.cos(a) * R(1.5, 3), R(.4, 1.2), Math.sin(a) * R(1.5, 3)), COL.dirt2, R(.35, .6), .5, 0, .6, 1); } decal(hp.setY(0), 0x3a3026, .32, 3, .4, false); }
  }
  if (u < .05) f._plant = 0;
}
