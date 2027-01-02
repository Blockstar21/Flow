// Poses for attacks, charges, blocks and ultimates
// Aura special wind-up: gather the power with arms crossed and a low coil, then burst open (arms skyward for storms, both palms pushed at the target for waves and volleys, flung wide for blasts) and hold it
function ultPose(f, b, fwd, d, k) {
  const B = b.bones, sb = styleBones(b), sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), back = x => { const c = 1.6, y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; };
  const side = _cp2.set(fwd.z, 0, -fwd.x), a = f.castA, gather = sm(k / .3), rel = Math.max(0, Math.min(1, (k - .3) / .18)), r = back(rel), coil = gather * (1 - sm(rel));
  // gather: forearms crossed in front of the chest
  const lG = _cp3.copy(fwd).multiplyScalar(.55).addScaledVector(side, -.55).add(_cp1.set(0, -.25, 0)).normalize(), rG = _cp4.copy(fwd).multiplyScalar(.55).addScaledVector(side, .55).add(_cp1.set(0, -.25, 0)).normalize();
  const lGF = _cp5.copy(fwd).multiplyScalar(.2).addScaledVector(side, -.9).add(_cp1.set(0, .35, 0)).normalize(), rGF = _cp6.copy(fwd).multiplyScalar(.2).addScaledVector(side, .9).add(_cp1.set(0, .35, 0)).normalize();
  // release direction per kind of special
  let lR, rR;
  if (a.k === 'storm') { lR = new V3(0, 1, 0).addScaledVector(side, .28).addScaledVector(fwd, .1).normalize(); rR = new V3(0, 1, 0).addScaledVector(side, -.28).addScaledVector(fwd, .1).normalize(); }
  else if (a.k === 'proj' || a.k === 'spread') { lR = d.clone().addScaledVector(side, .14).normalize(); rR = d.clone().addScaledVector(side, -.14).normalize(); }
  else { lR = new V3(0, .55, 0).addScaledVector(side, .85).addScaledVector(fwd, .2).normalize(); rR = new V3(0, .55, 0).addScaledVector(side, -.85).addScaledVector(fwd, .2).normalize(); }
  const lA = lG.clone().lerp(lR, r).normalize(), rA = rG.clone().lerp(rR, r).normalize(), lF = lGF.clone().lerp(lR, r).normalize(), rF = rGF.clone().lerp(rR, r).normalize();
  pointBone(B.lArm, B.lFore, lA); pointBone(B.lFore, B.lHand, lF); pointBone(B.rArm, B.rFore, rA); pointBone(B.rFore, B.rHand, rF);
  // body: coil down and curl in, then rise with the chest open
  const kn = .38 * coil; rotW(sb.lUp, side, -kn * 1.4); rotW(sb.rUp, side, -kn * 1.4); rotW(sb.lLeg, side, kn * 2.6); rotW(sb.rLeg, side, kn * 2.6); rotW(sb.lFoot, side, -kn * 1.2); rotW(sb.rFoot, side, -kn * 1.2);
  if (sb.sp1) rotW(sb.sp1, side, .3 * coil - .16 * sm(rel) * (a.k === 'storm' ? 1.4 : 1));
  if (sb.neck) rotW(sb.neck, side, .2 * coil - (a.k === 'storm' ? .28 : .1) * sm(rel));
  b.g.position.y += -kn * .3 + .07 * Math.sin(Math.min(1, rel * 1.4) * Math.PI);
}
// breaking out of ice, vines or sand: the hold bursts apart, ice into glinting chunks, vines into torn leaves, sand into a spray, and the fighter throws the arms wide as they tear free
function shellBurst(f, k) { const c = f.pos.clone().setY(f.pos.y + 1), n = FXK < .6 ? 10 : 22; f._bfT = .4;
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, y = R(-.9, .9), p = c.clone().add(new V3(Math.cos(a) * .7, y, Math.sin(a) * .7)), v = new V3(Math.cos(a) * R(2.5, 5), R(1.5, 4.5), Math.sin(a) * R(2.5, 5));
    if (k === 'ice') { dust.emit(p, v, C(i % 3 ? 0xcfeeff : 0xffffff), R(.1, .2), R(.5, .8), 12, .9); if (i % 3 === 0) glow.emit(p, v.clone().multiplyScalar(.7), C(0xdff6ff), R(.05, .09), R(.2, .4), 8); }
    else if (k === 'vine') dust.emit(p, v.multiplyScalar(.7), C(i % 2 ? 0x4a6a24 : 0x6f8f3a), R(.1, .16), R(.9, 1.4), 3, .95);
    else dust.emit(p, v, C(0xd9b678), R(.12, .3), R(.5, .8), 9, .8, .6); } }
// hasted: running looks light and eager, the body leaning further into the stride with a little lift in each step, and faint afterimages trailing behind
function hasteLean(f, b, dt, speed, busy) {
  const on = f.haste > 0 && f.alive && !busy && speed > 3; f._hlW = (f._hlW || 0) + ((on ? 1 : 0) - (f._hlW || 0)) * (1 - Math.exp(-dt * 6)); const w = f._hlW; if (w < .02) return;
  const sb = styleBones(b); b.g.updateMatrixWorld(true); const sd = _cp2.set(1, 0, 0).applyQuaternion(b.g.getWorldQuaternion(_sq3)); rotW(sb.sp1, sd, .1 * w); rotW(sb.neck, sd, -.06 * w); b.g.position.y += Math.abs(Math.sin((f._mf && f._mf.ph) || GT.value * 9)) * .03 * w;
}
// with Aura full the fighter carries the power: standing taller, chest lifted and shoulders drawn back, arms held a little off the body, and every second or so a faint ring of the element's light pulses out from the feet
function auraStance(f, b, dt, speed, busy) {
  const on = f.aura >= 100 && f.alive && !busy && speed < 6; f._asW = (f._asW || 0) + ((on ? 1 : 0) - (f._asW || 0)) * (1 - Math.exp(-dt * 3)); const w = f._asW; if (w < .02) return;
  const sb = styleBones(b); b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q), fw = _cp1.set(0, 0, 1).applyQuaternion(q);
  rotW(sb.sp1, sd, -.07 * w); rotW(sb.sp2, sd, -.05 * w); rotW(sb.neck, sd, .04 * w); rotW(sb.lArm, fw, .1 * w); rotW(sb.rArm, fw, -.1 * w);
  if (on && !REPLAY && (f._asP = (f._asP || 0) - dt) <= 0 && (f.floor || 0) < .1) { f._asP = 1.3; const m = new THREE.Mesh(shockGeo, new THREE.MeshBasicMaterial({ color: (ELS[f.el] && ELS[f.el].col) || 0xffffff, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); m.position.set(f.pos.x, .05, f.pos.z); m.renderOrder = 2; m.scale.setScalar(.06); scene.add(m); shocks.push({ m, t: 0, life: .9, size: 1.3, r0: .06, op: .35 }); }
}
// out of Flow after a burst of dodges: the fighter flags for a moment, shoulders sagging and the head dipping, hands hanging lower and the breath coming hard, lifting again as the Flow returns
function flowSag(f, b, dt, speed, busy) {
  const on = f.flow < 20 && f.alive && !busy && speed < 7; const tgt = on ? Math.min(1, (20 - f.flow) / 12) : 0; f._fsW = (f._fsW || 0) + (tgt - (f._fsW || 0)) * (1 - Math.exp(-dt * 4)); const w = f._fsW; if (w < .02) return;
  const sb = styleBones(b); b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q), fw = _cp1.set(0, 0, 1).applyQuaternion(q);
  rotW(sb.sp2, sd, .08 * w); rotW(sb.neck, sd, .1 * w); rotW(sb.lArm, fw, -.08 * w); rotW(sb.rArm, fw, .08 * w); b.g.position.y -= .02 * w;
}
// a grab and throw: both hands shoot forward and clutch, then the whole body heaves round with the throw, the chest twisting and the arms sweeping across and up in a full follow-through; a missed grab closes on nothing and the hands pull back empty
function throwPose(f, b, dt) { const mx = f._thMiss ? .4 : .55; f._thT -= dt; if (!f.alive || f.knockT > 0) { f._thT = 0; return; } const u = 1 - Math.max(0, f._thT) / mx, B = b.bones, sb = styleBones(b);
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  const reach = u < .25 ? u / .25 : f._thMiss ? 1 - (u - .25) / .75 : Math.max(0, 1 - (u - .25) / .2), heave = f._thMiss ? 0 : u < .25 ? 0 : Math.sin(Math.min(1, (u - .25) / .75) * Math.PI), sw = f._thMiss ? 0 : Math.min(1, Math.max(0, (u - .25) / .45));
  const w = Math.max(reach, heave);
  const la = _cp3.copy(fw).addScaledVector(sd, .18 - .9 * sw).addScaledVector(up, -.1 + .7 * sw).normalize(), ra = _cp4.copy(fw).addScaledVector(sd, -.18 - .9 * sw).addScaledVector(up, -.1 + .75 * sw).normalize();
  BONE_W = .9 * w; pointBone(B.lArm, B.lFore, la); pointBone(B.lFore, B.lHand, la); pointBone(B.rArm, B.rFore, ra); pointBone(B.rFore, B.rHand, ra); BONE_W = 1;
  rotW(sb.sp1, up, -.5 * heave * (sw - .3)); rotW(sb.sp2, up, -.3 * heave * (sw - .3)); rotW(sb.sp1, sd, .18 * reach - .1 * heave); b.g.position.y -= .06 * reach; }
// a parry: the lead forearm snaps across the body and sweeps the blow out to the side, the chest whipping round with it, then settles back into guard
function parryPose(f, b, dt) { f._pyT -= dt; if (!f.alive || f.knockT > 0) { f._pyT = 0; return; } const u = Math.min(1, 1 - Math.max(0, f._pyT) / .35), B = b.bones, sb = styleBones(b); if (u < 0) return;
  const sw = Math.min(1, u / .3), e = sw * sw * (3 - 2 * sw), w = (u < .3 ? 1 : Math.pow(1 - (u - .3) / .7, 1.5)) * (u < .08 ? (u / .08) * (u / .08) * (3 - 2 * u / .08) : 1); /* the forearm whips across from the guard over a couple of frames instead of appearing there */
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  const ua = _cp3.copy(fw).multiplyScalar(.8 - .4 * e).addScaledVector(sd, -.2 + .85 * e).addScaledVector(up, .1).normalize(), fa = _cp4.copy(up).multiplyScalar(.75 - .25 * e).addScaledVector(fw, .3).addScaledVector(sd, -.3 + .7 * e).normalize();
  BONE_W = .95 * w; pointBone(B.lArm, B.lFore, ua); pointBone(B.lFore, B.lHand, fa); BONE_W = 1; rotW(sb.sp1, up, (.3 * e - .1) * w); rotW(sb.sp2, up, (.2 * e - .05) * w); }
// arriving from a teleport: the fighter appears low in a crouch with one hand touching the floor, then rises out of it into stance
function blinkArrive(f, b, dt) { f._blkT -= dt; if (!f.alive || f.knockT > 0) { f._blkT = 0; return; } const u = 1 - Math.max(0, f._blkT) / .38, w = u < .1 ? u / .1 : Math.pow(1 - (u - .1) / .9, 1.4), B = b.bones, sb = styleBones(b);
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  b.g.position.y -= .32 * w; rotW(sb.sp1, sd, .3 * w); rotW(sb.neck, sd, -.22 * w);
  BONE_W = .85 * w; const dn = _cp3.copy(up).multiplyScalar(-1).addScaledVector(fw, .3).addScaledVector(sd, -.2).normalize(); pointBone(B.rArm, B.rFore, dn); pointBone(B.rFore, B.rHand, dn); pointBone(B.lArm, B.lFore, _cp4.copy(sd).multiplyScalar(.7).addScaledVector(up, -.2).addScaledVector(fw, -.3).normalize()); BONE_W = 1;
  if (sb.lUp && sb.rUp) { rotW(sb.lUp, sd, -.7 * w); rotW(sb.lLeg, sd, 1 * w); rotW(sb.rUp, sd, -.35 * w); rotW(sb.rLeg, sd, .9 * w); } }
// picking up a power orb: the chest lifts and the arms open as its light streams into the body, then the fighter settles back
function orbTake(f, b, dt, busy) { f._orbT -= dt; if (busy || !f.alive) { f._orbT = 0; return; } const u = 1 - Math.max(0, f._orbT) / .5, w = Math.sin(Math.min(1, u) * Math.PI), B = b.bones, sb = styleBones(b);
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  rotW(sb.sp1, sd, -.12 * w); rotW(sb.neck, sd, -.12 * w);
  BONE_W = .6 * w; pointBone(B.lArm, B.lFore, _cp3.copy(sd).multiplyScalar(.85).addScaledVector(up, -.25).addScaledVector(fw, .15).normalize()); pointBone(B.rArm, B.rFore, _cp4.copy(sd).multiplyScalar(-.85).addScaledVector(up, -.25).addScaledVector(fw, .15).normalize()); BONE_W = 1;
  if (!REPLAY && u < .7 && Math.random() < dt * (FXK < .6 ? 25 : 50)) { const ch = f.pos.clone().setY(f.pos.y + 1.25), a = Math.random() * Math.PI * 2, r = R(.7, 1.1), p = ch.clone().add(new V3(Math.cos(a) * r, R(-.5, .6), Math.sin(a) * r)); glow.emit(p, ch.clone().sub(p).multiplyScalar(4), C(f._orbC || 0xffffff), R(.06, .11), .24, 0, .9); } }
// firing a shot: the release kicks back through the body, the shoulders jolting back and the chest rocking up for an instant, harder for a big heavy or an Aura special, then settling forward again
function castRecoil(f, b, dt) { f._rcT -= dt; if (!f.alive || f.knockT > 0) { f._rcT = 0; return; } const u = 1 - Math.max(0, f._rcT) / .28, w = (u < .15 ? u / .15 : Math.pow(1 - (u - .15) / .85, 2)) * (f._rcK || .5), sb = styleBones(b);
  b.g.updateMatrixWorld(true); const sd = _cp2.set(1, 0, 0).applyQuaternion(b.g.getWorldQuaternion(_sq3)); rotW(sb.sp1, sd, -.14 * w); rotW(sb.sp2, sd, -.1 * w); rotW(sb.neck, sd, .08 * w); b.g.position.y -= .03 * w; }
// travel pose, applied after the run animation so it shows: speedster arms on a dash (boards and glides have their own poses: surfPose and hoverPose)
function travPose(f, b) { const T = TRAV[f.el]; if (!T || !(f.travK > .05)) return; const TB = !!T.board;
    if (!TB && T && T.fx && !T.hover && b.bones && b.bones.rArm && !(f.castT > 0)) { const B = b.bones, sb = styleBones(b), k = f.travK; b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q); rotW(sb.sp1, sd, .22 * k); rotW(sb.neck, sd, -.25 * k); BONE_W = .8 * k; pointBone(B.lArm, B.lFore, _cp3.copy(fw).multiplyScalar(-.85).addScaledVector(up, -.45).addScaledVector(sd, .2).normalize()); pointBone(B.rArm, B.rFore, _cp4.copy(fw).multiplyScalar(-.85).addScaledVector(up, -.45).addScaledVector(sd, -.2).normalize()); pointBone(B.lFore, B.lHand, _cp3.copy(fw).multiplyScalar(-.9).addScaledVector(up, -.2).normalize()); pointBone(B.rFore, B.rHand, _cp4.copy(fw).multiplyScalar(-.9).addScaledVector(up, -.2).normalize()); BONE_W = 1; } /* a thunder run, flame dash, lightning streak or light run: the body pitches low into the dash with the arms swept straight back, head up, like a speedster */
}
// bursting up out of the ground after a burrow or a dive: both fists punch up overhead, the knees tuck in under the body, then the arms open and the legs drop for the landing
function emergePose(f, b, dt) { f._emT -= dt; if (!f.alive || f.knockT > 0) { f._emT = 0; return; } const u = 1 - Math.max(0, f._emT) / .6, w = u < .1 ? u / .1 : Math.pow(1 - (u - .1) / .9, 1.3), B = b.bones, sb = styleBones(b), op = Math.min(1, Math.max(0, (u - .35) / .4));
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  BONE_W = .9 * w; const la = _cp3.copy(up).addScaledVector(sd, .15 + .7 * op).addScaledVector(fw, .1).normalize(), ra = _cp4.copy(up).addScaledVector(sd, -.15 - .7 * op).addScaledVector(fw, .1).normalize(); pointBone(B.lArm, B.lFore, la); pointBone(B.lFore, B.lHand, la); pointBone(B.rArm, B.rFore, ra); pointBone(B.rFore, B.rHand, ra); BONE_W = 1;
  const tk = w * (1 - op); if (sb.lUp) { rotW(sb.lUp, sd, -.8 * tk); rotW(sb.lLeg, sd, 1.2 * tk); rotW(sb.rUp, sd, -.6 * tk); rotW(sb.rLeg, sd, 1.1 * tk); } rotW(sb.neck, sd, -.15 * w); }
// burrowing: a hump of broken ground rolls along over the fighter, shedding clods and leaving a cracked furrow; a dive under the sea floor pushes a swell of rings instead
function burrowTick(f, dt) { const on = f.burrow > 0 && f.alive; let m = f._brM;
  if (on && !m) { m = f._brM = new THREE.Mesh(kg('burrowMound', () => rockGeo(.55, .3, 3.3, 2).scale(1.3, .45, 1.6)), rockvMat()); m.castShadow = true; scene.add(m); }
  if (!m) return; const water = f.burrowA && f.burrowA.water; m.visible = on && !water; if (!on) return;
  m.position.set(f.pos.x, (f.floor || 0) + Math.sin(GT.value * 18) * .03 - .05, f.pos.z); m.rotation.y = f.yaw; m.rotation.z = Math.sin(GT.value * 11) * .06;
  if (!REPLAY && (f._bwS = (f._bwS || 0) - dt) <= 0) { f._bwS = .08; /* the burrow trail keeps its own beat: it shared a value with the get-up brush-off, so a burrow right after getting up could run for up to a second before leaving any trail */ if (water) ripple(f.pos, .9, .7, .45); else { addSkid(f, f.pos.x - Math.sin(f.yaw) * .5, f.pos.z - Math.cos(f.yaw) * .5, f.yaw, .7, .6); for (let k = 0; k < 2; k++) dust.emit(f.pos.clone().setY(.4).add(rv(.4, 0)), new V3(R(-1.5, 1.5), R(1.5, 3), R(-1.5, 1.5)), COL.dirt2, R(.08, .14), R(.4, .6), 10, .9); } } }
// blocking: the body sets behind the shield, knees bent and chin tucked, both forearms raised and crossed in front of the face; a hit on the shield rocks the fighter back on the heels and jars the arms in, then they push forward again
function blockPose(f, b, dt, busy) { const on = f.blocking && f.alive && !busy; f._bkW = (f._bkW || 0) + ((on ? 1 : 0) - (f._bkW || 0)) * (1 - Math.exp(-dt * (on ? 18 : 8))); if (f._bkJ > 0) f._bkJ = Math.max(0, f._bkJ - dt * 4.5); const w = f._bkW; if (w < .02) return;
  const B = b.bones, sb = styleBones(b); b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), j = Math.sin(Math.min(1, f._bkJ || 0) * Math.PI / 2) * w;
  { const hs = Math.hypot(f.hv.x, f.hv.z), mv = Math.min(1, Math.max(0, (hs - .3) / 1.2)) * w; if (mv > .02) { BONE_W = .55 * mv; pointBone(sb.lUp, sb.lLeg, _cp3.copy(up).multiplyScalar(-1).addScaledVector(sd, .16).addScaledVector(fw, .05).normalize()); pointBone(sb.rUp, sb.rLeg, _cp3.copy(up).multiplyScalar(-1).addScaledVector(sd, -.16).addScaledVector(fw, .05).normalize()); BONE_W = 1; b.g.position.y += Math.abs(Math.sin(GT.value * 11)) * .025 * mv; } } /* moving behind the shield: short low shuffling steps with the feet kept wide, instead of a full running stride */
  rotW(sb.sp1, sd, (.14 - .3 * j) * w); rotW(sb.neck, sd, .18 * w); b.g.position.y -= (.08 + .03 * j) * w; rotW(sb.lUp, sd, -.28 * w); rotW(sb.rUp, sd, -.28 * w); rotW(sb.lLeg, sd, .45 * w); rotW(sb.rLeg, sd, .45 * w); rotW(sb.lUp, fw, .08 * w); rotW(sb.rUp, fw, -.08 * w);
  if (b.real) return; /* the realistic body's arms come from the captured boxing guard */
  const ia = .55 - .2 * j; BONE_W = .9 * w; pointBone(B.lArm, B.lFore, _cp3.copy(fw).multiplyScalar(ia).addScaledVector(sd, .45).addScaledVector(up, -.35).normalize()); pointBone(B.rArm, B.rFore, _cp3.copy(fw).multiplyScalar(ia).addScaledVector(sd, -.45).addScaledVector(up, -.35).normalize());
  pointBone(B.lFore, B.lHand, _cp4.copy(up).multiplyScalar(.75).addScaledVector(sd, -.6).addScaledVector(fw, .25).normalize()); pointBone(B.rFore, B.rHand, _cp4.copy(up).multiplyScalar(.75).addScaledVector(sd, .6).addScaledVector(fw, .25).normalize()); BONE_W = 1; }
// holding a heavy to charge: the fighter coils, the chest turning away and the striking arm drawing back with the fist cocked by the hip, the other arm out in front to aim, the knees sinking deeper as it builds; at full charge the whole body trembles with it and grit lifts off the floor at the feet
function chargePose(f, b, dt, busy) { const c = f.charging || 0, tgt = !busy && f.alive && c > .05 ? Math.min(1, c / .45) * (.7 + .3 * Math.min(1, c / 1.05)) : 0; f._chW = (f._chW || 0) + (tgt - (f._chW || 0)) * (1 - Math.exp(-dt * (tgt > (f._chW || 0) ? 10 : 18))); const w = f._chW; if (w < .02) return;
  const B = b.bones, sb = styleBones(b); b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), mx = c > 1.05 ? 1 : 0, tr = mx * Math.sin(GT.value * 70) * .025;
  rotW(sb.sp2, up, (-.45 + tr) * w); rotW(sb.sp1, up, -.15 * w); rotW(sb.neck, up, .45 * w); rotW(sb.sp1, sd, .08 * w); b.g.position.y -= (.06 + .06 * Math.min(1, c / 1.05)) * w + Math.abs(tr) * .5;
  rotW(sb.lUp, sd, -.3 * w); rotW(sb.rUp, sd, -.15 * w); rotW(sb.lLeg, sd, .5 * w); rotW(sb.rLeg, sd, .45 * w); rotW(sb.lUp, fw, .1 * w); rotW(sb.rUp, fw, -.12 * w);
  BONE_W = .85 * w; pointBone(B.rArm, B.rFore, _cp3.copy(fw).multiplyScalar(-.8).addScaledVector(sd, -.35).addScaledVector(up, -.3).normalize()); pointBone(B.rFore, B.rHand, _cp4.copy(fw).multiplyScalar(.6).addScaledVector(up, .2).addScaledVector(sd, .3).normalize());
  pointBone(B.lArm, B.lFore, _cp3.copy(fw).multiplyScalar(.85).addScaledVector(sd, .25).addScaledVector(up, .05).normalize()); pointBone(B.lFore, B.lHand, _cp4.copy(fw).addScaledVector(sd, -.15).normalize()); BONE_W = 1;
  if (mx && !REPLAY && Math.random() < dt * (FXK < .6 ? 14 : 28)) { const a = Math.random() * Math.PI * 2, r = R(.4, .9); dust.emit(new V3(f.pos.x + Math.cos(a) * r, (f.floor || 0) + .05, f.pos.z + Math.sin(a) * r), new V3(-Math.sin(a) * 1.2, R(1.2, 2.4), Math.cos(a) * 1.2), COL.dirt2, R(.1, .2), R(.4, .7), -1, .5, .6); } }
const GRABK = { proj: 1, spread: 1, wall: 1, tower: 1, armor: 1, whip: 0 }, DRAWK = { proj: 1, spread: 1, wall: 1, whip: 1, stream: 1, tower: 1 };
function castAnimOf(el, a) { if (a.anim) return a.anim; const s = srcEl(el); if (s === 'earth' && GRABK[a.k]) return 'grab'; if (s === 'water' && DRAWK[a.k]) return 'draw'; return null; }
