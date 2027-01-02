// Poses for being hit, stunned, frozen, launched or knocked out
// a small puff of dust kicks up from the planted foot on each sprinting stride
function knockLimbs(f, b) { const e = f._kdE, p = f._kdP, lz = f._kdLz;
  { b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), sb = styleBones(b), B = b.bones, dn = e, gu = b.real ? (p > .5 ? Math.sin(Math.min(1, (p - .5) / .34) * Math.PI) : 0) : p > .62 ? Math.sin(Math.min(1, (p - .62) / .3) * Math.PI) : 0; // knocked down, the arms fling out and the legs splay instead of falling stiff like a board; getting up, one hand pushes off the floor
        const lA = _cp3.copy(sd).multiplyScalar(.95).addScaledVector(up, .25).addScaledVector(fw, -lz * .3).normalize(), rA = _cp4.copy(sd).multiplyScalar(-.95).addScaledVector(up, .25).addScaledVector(fw, -lz * .3).normalize();
        BONE_W = .7 * dn * (1 - gu); pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); BONE_W = 1;
        if (gu > .01) { const pd = _cp5.set(0, -1, 0).addScaledVector(fw, .25).normalize(); BONE_W = .85 * gu; pointBone(B.rArm, B.rFore, pd); pointBone(B.rFore, B.rHand, pd); BONE_W = 1; }
        rotW(sb.lUp, sd, -.35 * dn - .6 * gu); rotW(sb.lLeg, sd, .55 * dn + .9 * gu); rotW(sb.rUp, sd, -.08 * dn); rotW(sb.rLeg, sd, .25 * dn);
        if (b.real) { const sm2 = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), cr = sm2((p - .5) / .2) * (1 - .45 * sm2((p - .82) / .18)), hk = sm2((p - .7) / .1) * (1 - sm2((p - .93) / .07)), pz = Math.sin(Math.max(0, Math.min(1, (p - .725) / .085)) * Math.PI); if (cr > .01) { rotW(sb.lUp, sd, -.9 * cr); rotW(sb.rUp, sd, -.7 * cr); rotW(sb.lLeg, sd, 1.4 * cr); rotW(sb.rLeg, sd, 1.15 * cr); rotW(sb.sp1, sd, (.42 + .12 * pz) * cr); rotW(sb.neck, sd, -.18 * cr); b.g.position.y -= (.24 + .03 * pz) * cr; } if (hk > .01 && B.lHand) { const kd = _cp5.set(0, -1, 0).addScaledVector(fw, .55).addScaledVector(sd, .12).normalize(); BONE_W = .8 * hk; pointBone(B.lArm, B.lFore, kd); pointBone(B.lFore, B.lHand, _cp6.copy(kd).addScaledVector(fw, .3).normalize()); BONE_W = 1; } } /* the realistic body gets up the way people do: it rolls forward over bent knees with a hand on the floor, sags there a beat, then pushes off its left knee with its hand to rise out of the crouch */ /* the realistic body gets up the way people do: rolling forward over bent knees with a hand on the floor, then rising out of the crouch, not tipping up stiff */
        if (gu > .6 && !f._guD && !REPLAY && B.rHand) { f._guD = 1; const hp = B.rHand.getWorldPosition(_cp6).setY((f.floor || 0) + .1); for (let k = 0; k < (FXK < .6 ? 5 : 10); k++) { const a = Math.random() * Math.PI * 2; dust.emit(hp.clone(), new V3(Math.cos(a) * R(1, 2.2), R(.3, .9), Math.sin(a) * R(1, 2.2)), COL.dirt2, R(.3, .5), R(.4, .55), 0, .55, 1); } } }
}
// a shot that just misses: the fighter jerks the head and shoulders away from it as it goes past, with a little dip at the knees
function nearMiss(f, b, dt, busy) {
  if (f._nmCd > 0) f._nmCd -= dt;
  if (!busy && f.alive && !(f.flinch > .05) && !(f._nmT > 0) && !(f._nmCd > 0) && projs.length) { const cx = f.pos.x, cy = f.pos.y + 1.25, cz = f.pos.z;
    for (const p of projs) { if (p.rise > 0 || !p.o || p.o === f || p.o.team === f.team || (p.hit && p.hit.has(f))) continue; const dx = cx - p.pos.x, dy = cy - p.pos.y, dz = cz - p.pos.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 1.3 || d2 < .2) continue;
      const vl = Math.hypot(p.vel.x, p.vel.z); if (vl < 2) continue; const vx = p.vel.x / vl, vz = p.vel.z / vl, al = dx * vx + dz * vz; let sx = dx - vx * al, sz = dz - vz * al; const sl = Math.hypot(sx, sz); if (sl < .05) { sx = -vz; sz = vx; } else { sx /= sl; sz /= sl; }
      f._nmT = .38; f._nmCd = .9; f._nmD = (f._nmD || new V3()).set(sx, 0, sz); break; } }
  if (!(f._nmT > 0)) return; f._nmT -= dt; if (busy || f.flinch > .05) { f._nmT = 0; return; }
  const u = 1 - Math.max(0, f._nmT) / .38, k = u < .18 ? 1 - Math.pow(1 - u / .18, 3) : Math.pow(1 - (u - .18) / .82, 2), sb = styleBones(b), d = f._nmD, ax = _cp6.set(0, 1, 0).cross(_cp5.copy(d)).normalize();
  rotW(sb.sp1, ax, .15 * k); rotW(sb.sp2, ax, .12 * k); rotW(sb.neck, ax, .24 * k); b.g.position.y -= .045 * k;
}
// badly hurt: below about a third of health the fighter hunches a little over the injury with a hand pressed to the ribs, easing off at a sprint and dropping it to guard, dodge or climb
function hurtPose(f, b, dt, speed, busy) {
  const tgt = f.alive && f.hp < 35 && !busy ? 1 - Math.min(.65, Math.max(0, speed - 5) * .12) : 0; f._huW = (f._huW || 0) + (tgt - (f._huW || 0)) * (1 - Math.exp(-dt * (tgt > (f._huW || 0) ? 3 : 9))); const w = f._huW; if (w < .01) return;
  const B = b.bones, sb = styleBones(b); if (!B.lArm || !B.lFore || !B.lHand) return; b.g.updateMatrixWorld(true);
  const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), br = Math.sin((f._brP || 0)) * .03;
  rotW(sb.sp1, sd, (.1 + br) * w); rotW(sb.neck, sd, .1 * w);
  const ua = _cp3.copy(up).multiplyScalar(-.85).addScaledVector(fw, .3).addScaledVector(sd, .12).normalize(), fa = _cp4.copy(sd).multiplyScalar(-.8).addScaledVector(fw, .4).addScaledVector(up, .42).normalize();
  BONE_W = .75 * w; pointBone(B.lArm, B.lFore, ua); pointBone(B.lFore, B.lHand, fa); BONE_W = 1;
}
// knocked out: the knees give first and the arms fly up, then the body goes over loose, arms flung wide and legs splayed, instead of tipping stiff like a board
function koLimbs(f, b, kt, dt) { b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), B = b.bones, sb = styleBones(b), lz = f.koDir ? f.koDir[1] : -1;
  const bk = Math.min(1, kt / .25), st = Math.max(0, Math.min(1, (kt - .45) / .4)); BONE_W = 1 - Math.exp(-dt * (kt < .5 ? 14 : 6));
  const lA = _cp3.copy(sd).multiplyScalar(.9).addScaledVector(up, .55 - .35 * st).addScaledVector(fw, -lz * .35).normalize(), rA = _cp4.copy(sd).multiplyScalar(-.9).addScaledVector(up, .45 - .3 * st).addScaledVector(fw, -lz * .35).normalize();
  pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, _cp5.copy(lA).addScaledVector(up, .3).normalize()); pointBone(B.rFore, B.rHand, _cp6.copy(rA).addScaledVector(fw, -.25 * lz).normalize());
  if (sb.lUp && sb.lLeg && sb.lFoot) { const kn = _cp5.copy(up).multiplyScalar(-1).addScaledVector(fw, .55 * bk * (1 - st * .5)).addScaledVector(sd, .18 * st).normalize(); pointBone(sb.lUp, sb.lLeg, kn); pointBone(sb.lLeg, sb.lFoot, _cp6.copy(up).multiplyScalar(-1).addScaledVector(fw, -.45 * bk).normalize()); }
  if (sb.rUp && sb.rLeg && sb.rFoot) { const kn = _cp5.copy(up).multiplyScalar(-1).addScaledVector(fw, .3 * bk).addScaledVector(sd, -.22 * st).normalize(); pointBone(sb.rUp, sb.rLeg, kn); pointBone(sb.rLeg, sb.rFoot, _cp6.copy(up).multiplyScalar(-1).addScaledVector(fw, -.15 * bk).normalize()); }
  BONE_W = 1;
}
// set on fire, the fighter swats at the flames on the far shoulder with one hand, each slap knocking off a puff of embers and smoke; a sprint, a guard or an attack takes the hand away
function patFlames(f, b, dt, busy) {
  const on = f.burn > 0 && f.alive && !busy && srcEl(f.el) !== 'fire'; f._pfW = (f._pfW || 0) + ((on ? 1 : 0) - (f._pfW || 0)) * (1 - Math.exp(-dt * (on ? 8 : 10))); const w = f._pfW; if (w < .02) { f._pfP = 0; return; }
  const B = b.bones; if (!B.lArm || !B.lFore || !B.lHand) return; b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  const p0 = f._pfP || 0; f._pfP = p0 + dt * 2.6; const s = Math.sin(f._pfP * Math.PI * 2), hit = Math.floor(p0 + .25) !== Math.floor(f._pfP + .25);
  const ua = _cp3.copy(fw).multiplyScalar(.55).addScaledVector(sd, -.3).addScaledVector(up, -.35).normalize(), fa = _cp4.copy(sd).multiplyScalar(-.8).addScaledVector(up, .5).addScaledVector(fw, .3 + .3 * Math.max(0, s)).normalize();
  BONE_W = .85 * w; pointBone(B.lArm, B.lFore, ua); pointBone(B.lFore, B.lHand, fa); BONE_W = 1;
  if (hit && on && !REPLAY) { const hp = B.lHand.getWorldPosition(_cp5); for (let k = 0; k < (FXK < .6 ? 3 : 6); k++) glow.emit(hp.clone().add(rv(.05, .05)), new V3(R(-1.2, 1.2), R(.6, 2), R(-1.2, 1.2)), Math.random() < .5 ? COL.ember : COL.fire2, R(.04, .08), R(.25, .45), -.5); dust.emit(hp.clone(), new V3(R(-.3, .3), R(.5, 1), R(-.3, .3)), COL.smoke, R(.15, .25), R(.5, .8), -.4, .35, 1.4); }
}
// chilled by frost: the fighter shivers, a fast fine tremor through the chest and shoulders with the shoulders drawn up and the elbows tucked in to the body, and a few flakes of frost fall from the arms
function chillShiver(f, b, dt, busy) {
  const on = f.chillT > 0 && f.alive && !busy; f._csW = (f._csW || 0) + ((on ? 1 : 0) - (f._csW || 0)) * (1 - Math.exp(-dt * (on ? 7 : 4))); const w = f._csW; if (w < .02) return;
  const sb = styleBones(b), B = b.bones; b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), t = GT.value;
  const tr = (Math.sin(t * 47) * .6 + Math.sin(t * 31 + 1.3) * .4) * .035 * w; rotW(sb.sp2, fw, tr); rotW(sb.neck, fw, -tr * 1.3); rotW(sb.sp1, sd, .07 * w);
  rotW(sb.lArm, fw, -.26 * w); rotW(sb.rArm, fw, .26 * w); if (B.lFore) { rotW(B.lFore, sd, -.25 * w); rotW(B.rFore, sd, -.25 * w); }
  if (on && !REPLAY && Math.random() < dt * (FXK < .6 ? 4 : 9)) { const hp = (Math.random() < .5 ? B.lFore || sb.lArm : B.rFore || sb.rArm); if (hp) dust.emit(hp.getWorldPosition(new V3()).add(rv(.06, .05)), new V3(f.hv.x * .4 + R(-.2, .2), R(-.4, 0), f.hv.z * .4 + R(-.2, .2)), C(0xeaf6ff), R(.04, .07), R(.6, .9), 1.2, .9); }
}
// held fast by vines or sand: the feet stay put but the body fights it, twisting hard one way and the other and leaning back to wrench free, knocking chips loose round the ankles on each pull
function rootStruggle(f, b, dt, busy) {
  const on = f.root > .2 && (f.rootK === 'vine' || f.rootK === 'sandr') && !(f.streamT > 0) && f.burrow <= 0 && f.alive && !busy; f._rsW = (f._rsW || 0) + ((on ? 1 : 0) - (f._rsW || 0)) * (1 - Math.exp(-dt * (on ? 9 : 6))); const w = f._rsW; if (w < .02) { f._rsP = 0; return; }
  const sb = styleBones(b), B = b.bones; b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), up = _cp7.set(0, 1, 0).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), fw = _cp1.set(0, 0, 1).applyQuaternion(q);
  const p0 = f._rsP || 0; f._rsP = p0 + dt * 1.7; const ph = f._rsP * Math.PI * 2, tw = Math.sin(ph), pull = Math.pow(Math.abs(tw), 3);
  rotW(sb.sp1, up, .22 * tw * w); rotW(sb.sp2, up, .16 * tw * w); rotW(sb.sp1, sd, -.12 * pull * w); rotW(sb.neck, up, -.12 * tw * w);
  rotW(sb.lArm, fw, -.25 * pull * w * (tw > 0 ? 1 : .4)); rotW(sb.rArm, fw, .25 * pull * w * (tw < 0 ? 1 : .4));
  if (on && !REPLAY && Math.floor(p0 * 2 + .5) !== Math.floor(f._rsP * 2 + .5)) { const c = f.rootK === 'vine' ? C(0x5f7a34) : C(0xd9b678); for (let k = 0; k < (FXK < .6 ? 3 : 6); k++) dust.emit(f.pos.clone().setY((f.floor || 0) + .12).add(rv(.25, 0)), new V3(R(-1.2, 1.2), R(.8, 1.8), R(-1.2, 1.2)), c, R(.06, .1), R(.4, .6), 9, .9); }
}
function breakFree(f, b, dt, busy) { f._bfT -= dt; if (busy || !f.alive) { f._bfT = 0; return; } const u = 1 - Math.max(0, f._bfT) / .4, w = u < .25 ? u / .25 : Math.pow(1 - (u - .25) / .75, 2), B = b.bones;
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), fw = _cp1.set(0, 0, 1).applyQuaternion(q);
  BONE_W = .85 * w; pointBone(B.lArm, B.lFore, _cp3.copy(sd).addScaledVector(up, .35).addScaledVector(fw, .1).normalize()); pointBone(B.rArm, B.rFore, _cp4.copy(sd).multiplyScalar(-1).addScaledVector(up, .35).addScaledVector(fw, .1).normalize()); BONE_W = 1;
  rotW(styleBones(b).sp1, sd, -.12 * w); }
// blinded by a flash or swallowed by darkness: a forearm comes up across the eyes, the head turns down and away, and the other hand reaches out in front to feel the way
function blindPose(f, b, dt, busy) {
  const on = f.blind > 0 && f.alive && !busy; f._blW = (f._blW || 0) + ((on ? 1 : 0) - (f._blW || 0)) * (1 - Math.exp(-dt * (on ? 14 : 5))); const w = f._blW; if (w < .02) return;
  const B = b.bones, sb = styleBones(b); if (!B.rArm || !B.rFore || !B.lArm) return; b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  BONE_W = .9 * w; pointBone(B.rArm, B.rFore, _cp3.copy(fw).multiplyScalar(.55).addScaledVector(up, .35).addScaledVector(sd, -.45).normalize()); pointBone(B.rFore, B.rHand, _cp4.copy(sd).multiplyScalar(.95).addScaledVector(up, .12).addScaledVector(fw, .1).normalize());
  BONE_W = .55 * w; pointBone(B.lArm, B.lFore, _cp3.copy(fw).multiplyScalar(.8).addScaledVector(sd, .35).addScaledVector(up, -.25).normalize()); pointBone(B.lFore, B.lHand, _cp4.copy(fw).addScaledVector(up, -.05).normalize()); BONE_W = 1;
  rotW(sb.neck, sd, .2 * w); rotW(sb.neck, up, .25 * w); rotW(sb.sp1, sd, -.06 * w);
}
// shocked: the current locks the body for a moment, arms jerked stiff from the sides, the chest and head twitching in hard little spasms, with sparks crawling over the limbs
function shockJolt(f, b, dt) { f._shT -= dt; if (!f.alive) { f._shT = 0; return; } const w = Math.min(1, f._shT / .2), B = b.bones, sb = styleBones(b), t = GT.value;
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  const j = (a, b2) => (Math.sin(t * a) > .3 ? 1 : -1) * (.6 + .4 * Math.sin(t * b2));
  rotW(sb.sp2, fw, .07 * w * j(53, 17)); rotW(sb.neck, sd, .12 * w * j(61, 23)); rotW(sb.sp1, sd, -.06 * w * j(47, 29));
  BONE_W = .5 * w; pointBone(B.lArm, B.lFore, _cp3.copy(sd).multiplyScalar(.7).addScaledVector(up, -.55 + .12 * j(71, 13)).normalize()); pointBone(B.rArm, B.rFore, _cp4.copy(sd).multiplyScalar(-.7).addScaledVector(up, -.55 + .12 * j(67, 19)).normalize()); BONE_W = 1;
  if (!REPLAY && Math.random() < dt * (FXK < .6 ? 14 : 30)) { const src = [B.lHand, B.rHand, sb.neck, sb.lFoot, sb.rFoot][Math.floor(Math.random() * 5)]; if (src) { const p = src.getWorldPosition(new V3()); for (let i = 0; i < 3; i++) glow.emit(p.clone().add(rv(.08, .08)), rv(2, 2), C(i ? 0xfff3a0 : 0xffffff), R(.06, .1), R(.08, .14), 0, 1); } } }
// guard broken: the block shield shatters into shards of the element's colour, and the fighter reels back with the arms flung up and apart and the chest arched, open, until they catch themselves
function guardShatter(f) { const col = C((ELS[f.el] && ELS[f.el].col) || 0xffffff), fw = new V3(Math.sin(f.yaw), 0, Math.cos(f.yaw)), c = f.pos.clone().setY(f.pos.y + 1.15).addScaledVector(fw, .9), n = FXK < .6 ? 12 : 26;
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = R(.2, .9), p = c.clone().add(new V3(Math.cos(a) * r * fw.z, Math.sin(a) * r, -Math.cos(a) * r * fw.x)); glow.emit(p, new V3(fw.x * R(1, 3) + R(-2.5, 2.5), R(-1, 3), fw.z * R(1, 3) + R(-2.5, 2.5)), i % 3 ? col : C(0xffffff), R(.07, .14), R(.35, .6), 7, .95); } }
function guardReel(f, b, dt) { f._gbT -= dt; if (!f.alive) { f._gbT = 0; return; } const u = 1 - Math.max(0, f._gbT) / .7, w = u < .15 ? u / .15 : Math.pow(1 - (u - .15) / .85, 1.6), B = b.bones, sb = styleBones(b);
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  BONE_W = .85 * w; pointBone(B.lArm, B.lFore, _cp3.copy(sd).multiplyScalar(.75).addScaledVector(up, .55).addScaledVector(fw, -.15).normalize()); pointBone(B.rArm, B.rFore, _cp4.copy(sd).multiplyScalar(-.75).addScaledVector(up, .55).addScaledVector(fw, -.15).normalize()); BONE_W = 1;
  rotW(sb.sp1, sd, -.2 * w); rotW(sb.sp2, sd, -.12 * w); rotW(sb.neck, sd, -.15 * w); b.g.position.y -= .05 * w; }
// slowed: moving looks like wading, the body pitched forward and the head down, the arms swinging low and heavy, and the trailing foot scuffing the ground on each step
function slowTrudge(f, b, dt, speed, busy) {
  const on = f.slow > 0 && f.alive && !busy && speed > .5; f._stW = (f._stW || 0) + ((on ? 1 : 0) - (f._stW || 0)) * (1 - Math.exp(-dt * (on ? 6 : 5))); const w = f._stW; if (w < .02) return;
  const sb = styleBones(b); b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q), fw = _cp1.set(0, 0, 1).applyQuaternion(q);
  rotW(sb.sp1, sd, .14 * w); rotW(sb.sp2, sd, .06 * w); rotW(sb.neck, sd, .08 * w); rotW(sb.lArm, fw, -.12 * w); rotW(sb.rArm, fw, .12 * w);
  if (on && !REPLAY && (f.floor || 0) < .1 && Math.random() < dt * 5) { const ft = Math.random() < .5 ? sb.lFoot : sb.rFoot; if (ft) { const p = ft.getWorldPosition(new V3()); p.y = (f.floor || 0) + .06; dust.emit(p, new V3(-f.hv.x * .15 + R(-.3, .3), R(.2, .5), -f.hv.z * .15 + R(-.3, .3)), COL.dirt2, R(.2, .32), R(.4, .6), 0, .5, 1); } }
}
// locked in a beam clash: the fighter braces into the push, leaning hard into the beam with the free hand thrown forward to add its weight, the whole body shaking with the strain, and the feet grinding backward in a spray of dust while losing ground
function clashBrace(f, b, dt) { const C = CLASH, mine = C.a === f ? C.s : 1 - C.s, lose = Math.max(0, Math.min(1, (.5 - mine) * 2.4 + .5)) - .5, B = b.bones, sb = styleBones(b), t = GT.value;
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), sh = Math.sin(t * 41) * .02 + Math.sin(t * 29) * .015;
  rotW(sb.sp1, sd, .16 + lose * .12 + sh); rotW(sb.sp2, fw, sh * 1.5); rotW(sb.neck, sd, -.1);
  if (B.lArm && B.lFore) { BONE_W = .8; pointBone(B.lArm, B.lFore, _cp3.copy(fw).addScaledVector(sd, -.2).addScaledVector(up, .05).normalize()); pointBone(B.lFore, B.lHand, _cp4.copy(fw).addScaledVector(sd, -.3).normalize()); BONE_W = 1; }
  b.g.position.y -= .08; if (!REPLAY && lose > .05 && Math.random() < dt * 30 * lose) { const back = f.pos.clone().addScaledVector(fw, -.25).setY((f.floor || 0) + .08).add(rv(.25, 0)); dust.emit(back, new V3(-fw.x * R(1, 2.5) + R(-.5, .5), R(.3, .9), -fw.z * R(1, 2.5) + R(-.5, .5)), COL.dirt2, R(.25, .45), R(.4, .6), 0, .6, 1); } }
// winning a beam clash: both arms drive forward through the last of the push, the body lunging after them, then they pull back into stance with a sharp breath out
function clashWin(f, b, dt) { f._cwT -= dt; if (!f.alive || f.knockT > 0) { f._cwT = 0; return; } const u = 1 - Math.max(0, f._cwT) / .6, B = b.bones, sb = styleBones(b), e = u < .2 ? 1 - Math.pow(1 - u / .2, 3) : 1, w = u < .45 ? Math.min(1, u / .06) : Math.pow(1 - (u - .45) / .55, 1.6);
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  BONE_W = .9 * w; for (const [A, Fo, H, s2] of [[B.lArm, B.lFore, B.lHand, 1], [B.rArm, B.rFore, B.rHand, -1]]) { const d = _cp3.copy(fw).addScaledVector(sd, s2 * .14 * (1 - e)).addScaledVector(up, .12).normalize(); pointBone(A, Fo, d); pointBone(Fo, H, d); } BONE_W = 1;
  rotW(sb.sp1, sd, .16 * e * w); b.g.position.y -= .07 * e * w;
  if (!REPLAY && u > .5 && !f._cwB) { f._cwB = 1; const sbn = sb.neck; if (sbn) { const p = sbn.getWorldPosition(new V3()).addScaledVector(fw, .15); p.y += .1; for (let k = 0; k < 4; k++) dust.emit(p.clone(), fw.clone().multiplyScalar(R(.6, 1.2)).add(rv(.15, .1)), C(0xe8eef4), R(.06, .1), R(.4, .6), -.2, .35, 1.2); } }
  if (u < .1) f._cwB = 0; }
// a big blast lands close by: the fighter flinches from it, turning the shoulders away, the near forearm flung up to shield the face and the knees giving a little
function blastFlinch(f, b, dt, busy) { f._bfl -= dt; if (busy || !f.alive) { f._bfl = 0; return; } const u = 1 - Math.max(0, f._bfl) / .45, w = (u < .15 ? u / .15 : Math.pow(1 - (u - .15) / .85, 1.5)) * (f._bflK || 1), B = b.bones, sb = styleBones(b);
  b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), d = f._bflD;
  const toB = _cp5.copy(d).negate(), side = toB.dot(sd) > 0 ? 1 : -1, A = side > 0 ? B.lArm : B.rArm, Fo = side > 0 ? B.lFore : B.rFore, H = side > 0 ? B.lHand : B.rHand;
  BONE_W = .85 * w; pointBone(A, Fo, _cp3.copy(toB).multiplyScalar(.6).addScaledVector(up, .55).normalize()); pointBone(Fo, H, _cp4.copy(sd).multiplyScalar(-side).addScaledVector(up, .35).addScaledVector(toB, .2).normalize()); BONE_W = 1;
  const ax = _cp6.set(0, 1, 0).cross(_cp5.copy(d)).normalize(); rotW(sb.sp1, ax, .12 * w); rotW(sb.neck, ax, .2 * w); rotW(sb.sp2, up, -side * .25 * w); b.g.position.y -= .05 * w; }
// a heavy blow straight to the front knocks the wind out: after the snap of the hit the fighter folds forward over the stomach with both forearms clutched across it, then straightens
function windKnocked(f, b) { const d = f.hitDir; if (!d) return; b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), lz = d.x * fw.x + d.z * fw.z; if (lz > -.4) return;
  const fm = f.flinchMax || .25, pr = 1 - Math.max(0, f.flinch) / fm, w = pr < .25 ? 0 : Math.sin(Math.min(1, (pr - .25) / .75) * Math.PI) * Math.min(1, -lz), B = b.bones, sb = styleBones(b); if (w < .02) return;
  rotW(sb.sp1, sd, .32 * w); rotW(sb.sp2, sd, .12 * w); rotW(sb.neck, sd, .15 * w); b.g.position.y -= .06 * w;
  BONE_W = .8 * w; pointBone(B.lArm, B.lFore, _cp3.copy(up).multiplyScalar(-.75).addScaledVector(fw, .45).addScaledVector(sd, .15).normalize()); pointBone(B.lFore, B.lHand, _cp4.copy(sd).multiplyScalar(-.85).addScaledVector(fw, .35).addScaledVector(up, .15).normalize());
  pointBone(B.rArm, B.rFore, _cp3.copy(up).multiplyScalar(-.75).addScaledVector(fw, .45).addScaledVector(sd, -.15).normalize()); pointBone(B.rFore, B.rHand, _cp4.copy(sd).multiplyScalar(.85).addScaledVector(fw, .35).addScaledVector(up, .05).normalize()); BONE_W = 1; }
// running into another fighter: instead of sliding off them stiffly, the fighter turns a shoulder into the contact, leans their weight in and braces a forearm against them
function bodyPress(f, b, dt, busy) { let tgt = 0, dx = 0, dz = 0;
  if (!busy && f.alive) { const sp = Math.hypot(f.hv.x, f.hv.z); if (sp > 1.5) for (const o of fighters) { if (o === f || !o.alive) continue; const ex = o.pos.x - f.pos.x, ez = o.pos.z - f.pos.z, d = Math.hypot(ex, ez); if (d < 1.05 && d > .05 && Math.abs(o.pos.y - f.pos.y) < 1) { const into = (f.hv.x * ex + f.hv.z * ez) / (d * sp); if (into > .5) { tgt = Math.min(1, (1.05 - d) / .4 + .4) * into; dx = ex / d; dz = ez / d; break; } } } }
  if (tgt > 0) { f._bpD = (f._bpD || new V3()).set(dx, 0, dz); } f._bpW = (f._bpW || 0) + (tgt - (f._bpW || 0)) * (1 - Math.exp(-dt * (tgt > (f._bpW || 0) ? 12 : 6))); const w = f._bpW; if (w < .02 || !f._bpD) return;
  const B = b.bones, sb = styleBones(b); b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), d = f._bpD, side = d.dot(sd) > 0 ? 1 : -1;
  const ax = _cp6.set(0, 1, 0).cross(_cp5.copy(d)).normalize(); rotW(sb.sp1, ax, .18 * w); rotW(sb.sp2, up, side * .3 * w);
  const A = side > 0 ? B.lArm : B.rArm, Fo = side > 0 ? B.lFore : B.rFore, H = side > 0 ? B.lHand : B.rHand; BONE_W = .8 * w; pointBone(A, Fo, _cp3.copy(d).multiplyScalar(.6).addScaledVector(up, -.35).normalize()); pointBone(Fo, H, _cp4.copy(d).addScaledVector(up, .4).normalize()); BONE_W = 1; }
// shoved back along the ground: rather than gliding upright, the fighter sinks into a wide braced stance, leans the chest into the push and throws the arms forward, the back foot dragging, then rises as the slide dies
function pushSlide(f, b, dt, busy) { const ks = Math.hypot(f.kb.x, f.kb.z), on = !busy && f.alive && f.grounded && ks > 4.5; let tgt = on ? Math.min(1, (ks - 4.5) / 6 + .35) : 0;
  if (on) f._psD = (f._psD || new V3()).set(f.kb.x / ks, 0, f.kb.z / ks); f._psW = (f._psW || 0) + (tgt - (f._psW || 0)) * (1 - Math.exp(-dt * (tgt > (f._psW || 0) ? 16 : 5))); const w = f._psW; if (w < .02 || !f._psD) return;
  const sb = styleBones(b), B = b.bones; b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), d = f._psD, lz = d.x * fw.x + d.z * fw.z, lx = d.x * sd.x + d.z * sd.z;
  const pl = f._pullT > 0 ? 1 : 0; if (pl) f._pullT -= dt; const ax = _cp6.set(0, 1, 0).cross(_cp5.copy(d)).normalize(); rotW(sb.sp1, ax, (pl ? .3 : -.22) * w); rotW(sb.neck, ax, (pl ? -.2 : -.1) * w); b.g.position.y -= .1 * w; /* yanked in by a whip or lash, the chest is dragged ahead of the feet and the head snaps back, instead of leaning into a shove */
  rotW(sb.lUp, fw, .14 * w); rotW(sb.rUp, fw, -.14 * w); rotW(sb.lLeg, sd, .45 * w); rotW(sb.rLeg, sd, .45 * w); rotW(sb.lUp, sd, (-.25 + lz * .2) * w); rotW(sb.rUp, sd, (-.25 - lz * .2) * w);
  const ah = _cp3.copy(d).multiplyScalar(pl ? .2 : -.7).addScaledVector(up, pl ? .35 : -.25); BONE_W = .55 * w; pointBone(B.lArm, B.lFore, _cp4.copy(ah).addScaledVector(sd, .45).normalize()); pointBone(B.rArm, B.rFore, _cp4.copy(ah).addScaledVector(sd, -.45).normalize()); BONE_W = 1; void lx; }
// badly hurt and on the move: the fighter favours the side they are holding, so each time that foot takes the weight the body dips short and the trunk sways off it, turning the run into a hobble
function hurtLimp(f, b, speed) { const sb = styleBones(b); if (!sb.lFoot || !sb.rFoot) return; b.g.updateMatrixWorld(true); const ly = sb.lFoot.getWorldPosition(_cp3).y, ry = sb.rFoot.getWorldPosition(_cp4).y, wl = Math.max(0, Math.min(1, (ry - ly) / .14)), w = f._huW * Math.min(1, (speed - 1) / 2) * Math.min(1, (13 - speed) / 4) * wl; if (w < .02) return;
  const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q); b.g.position.y -= .09 * w; rotW(sb.sp1, fw, .15 * w); rotW(sb.neck, sd, .12 * w); rotW(sb.lLeg, sd, .25 * w); }
// wall splat: flattened against the wall the fighter was knocked into, arms flung out to the sides against it and the head snapped back, then sliding off it with the knees buckling and the head dropping before they catch themselves
function splatPose(f, b) { const u = 1 - Math.max(0, f.splatT) / .9, sm = x => x * x * (3 - 2 * x), hit = u < .08 ? sm(u / .08) : u < .4 ? 1 : 1 - sm((u - .4) / .35), sl = u < .35 ? 0 : Math.sin(Math.min(1, (u - .35) / .65) * Math.PI); if (hit < .01 && sl < .01) return;
  const B = b.bones, sb = styleBones(b); b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q), d = f._spD, ax = _cp6.set(0, 1, 0).cross(_cp5.copy(d)).normalize();
  rotW(sb.sp1, ax, -.3 * hit); rotW(sb.neck, ax, -.35 * hit + .3 * sl); rotW(sb.lLeg, sd, .7 * sl); rotW(sb.rLeg, sd, .6 * sl); rotW(sb.lUp, sd, -.35 * sl); rotW(sb.rUp, sd, -.3 * sl); b.g.position.y -= .14 * sl;
  BONE_W = .85 * hit; pointBone(B.lArm, B.lFore, _cp3.copy(sd).multiplyScalar(.9).addScaledVector(up, .35).addScaledVector(d, -.3).normalize()); pointBone(B.rArm, B.rFore, _cp3.copy(sd).multiplyScalar(-.9).addScaledVector(up, .35).addScaledVector(d, -.3).normalize());
  pointBone(B.lFore, B.lHand, _cp4.copy(sd).multiplyScalar(.6).addScaledVector(up, .75).normalize()); pointBone(B.rFore, B.rHand, _cp4.copy(sd).multiplyScalar(-.6).addScaledVector(up, .75).normalize()); BONE_W = 1; }
// caught in a tornado: the fighter is spun round and round inside it, limbs thrown out by the whirl and the body tipping, winding down once they drop out of it
function twisterSpin(f, b, dt) { const on = f._twT > 0 && f.alive && !f.grounded; if (f._twT > 0) f._twT -= dt; f._twW = (f._twW || 0) + ((on ? 1 : 0) - (f._twW || 0)) * (1 - Math.exp(-dt * (on ? 8 : 5))); const w = f._twW; if (w < .01) return; { const A = f._twA || 0, T2 = Math.PI * 2; f._twA = on ? A + dt * 16 : A + (Math.round(A / T2) * T2 - A) * (1 - Math.exp(-dt * 6)); }
  const B = b.bones, sb = styleBones(b); b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), up = _cp7.set(0, 1, 0).applyQuaternion(q);
  rotW(sb.hips, UP, f._twA % (Math.PI * 2)); rotW(sb.hips, fw, Math.sin(f._twA * .7) * .35 * w); rotW(sb.lUp, fw, .4 * w); rotW(sb.rUp, fw, -.4 * w);
  BONE_W = .7 * w; pointBone(B.lArm, B.lFore, _cp3.copy(sd).multiplyScalar(.9).addScaledVector(up, .3).normalize()); pointBone(B.rArm, B.rFore, _cp3.copy(sd).multiplyScalar(-.9).addScaledVector(up, .3).normalize()); BONE_W = 1; }
// a long fall: after a moment of plain falling the arms start to wheel and the legs pedal, so a drop from a wall top or a big knock reads as falling, not floating
function fallFlail(f, b, dt, free) {
  f._faT = free && (f.vy || 0) < -6 ? (f._faT || 0) + dt : 0; const want = f._faT > .32 && !f.glide && !f.pound && !f.diving ? Math.min(1, (f._faT - .32) / .25) : 0;
  { const fast = free && !REPLAY && FXK >= .6 && f.body ? Math.max(0, Math.min(1, (-(f.vy || 0) - 9) / 7)) : 0; for (let q = 0; q < 2; q++) if (fast > 0 && Math.random() < dt * 22 * fast) { const a = Math.random() * Math.PI * 2, r = R(.45, .85); glow.emit(new V3(f.pos.x + Math.cos(a) * r, f.pos.y + R(-.2, 1.8), f.pos.z + Math.sin(a) * r), new V3(0, R(.3, 1), 0), COL._fsW || (COL._fsW = C(0xe8eef4)), R(.025, .045), R(.18, .3), 0, .5); } } /* in a long fall faint motes of air whip up past the body, so the speed of the drop reads at a glance (desktop and higher graphics) */
  f._faK = (f._faK || 0) + (want - (f._faK || 0)) * (1 - Math.exp(-(want ? 8 : 14) * dt)); if (f._faK < .02) return;
  f._faP = (f._faP || 0) + dt * 9; const k = f._faK * Math.min(1, f._airW || 0), B = b.bones, sb = styleBones(b); b.g.updateMatrixWorld(true);
  const q = b.g.getWorldQuaternion(_sq3), fw = _cp1.set(0, 0, 1).applyQuaternion(q), sd = _cp2.set(1, 0, 0).applyQuaternion(q), p = f._faP;
  if (B.lArm) { rotW(B.lArm, sd, Math.sin(p) * 1.3 * k); rotW(B.lArm, fw, .6 * k); } if (B.rArm) { rotW(B.rArm, sd, Math.sin(p + Math.PI) * 1.3 * k); rotW(B.rArm, fw, -.6 * k); } // arms wheeling out of step
  if (sb.lUp) rotW(sb.lUp, sd, (-.35 + Math.sin(p * .8) * .45) * k); if (sb.rUp) rotW(sb.rUp, sd, (-.35 + Math.sin(p * .8 + Math.PI) * .45) * k); if (sb.lLeg) rotW(sb.lLeg, sd, (.5 + Math.cos(p * .8) * .3) * k); if (sb.rLeg) rotW(sb.rLeg, sd, (.5 - Math.cos(p * .8) * .3) * k); // legs pedalling at nothing
  if (sb.sp1) rotW(sb.sp1, sd, -.12 * k);
}
// running hard into a wall: both hands slap flat against it to take the impact, the body leans in and pushes back off, with a puff of grit from the stone
const _brD = new V3();
function bracePose(f, b) {
  const u = 1 - Math.max(0, f._brT) / .42, k = u < .2 ? u / .2 : Math.max(0, 1 - (u - .2) / .8), B = b.bones, sb = styleBones(b); b.g.updateMatrixWorld(true);
  const toW = _brD.copy(f._brN).negate(), dir = _cp3.copy(toW).add(_cp4.set(0, .12, 0)).normalize(), q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q);
  BONE_W = .85 * k; pointBone(B.lArm, B.lFore, dir); pointBone(B.rArm, B.rFore, dir); BONE_W = .7 * k; pointBone(B.lFore, B.lHand, dir); pointBone(B.rFore, B.rHand, dir); BONE_W = 1;
  if (sb.sp1) rotW(sb.sp1, sd, .18 * k); if (sb.lUp) rotW(sb.lUp, sd, -.15 * k); if (sb.lLeg) rotW(sb.lLeg, sd, .3 * k);
  if (!f._brF && u > .18) { f._brF = 1; if (!REPLAY) for (const h of [B.lHand, B.rHand]) if (h) { const hp = h.getWorldPosition(new V3()); for (let i = 0; i < (FXK < .6 ? 3 : 6); i++) dust.emit(hp.clone().addScaledVector(toW, .06), f._brN.clone().multiplyScalar(R(.6, 1.4)).add(rv(.5, .5)), COL.dirt2, R(.14, .26), R(.3, .45), 0, .6, 1); } }
}
// knocked into the air: the body arches back and tips over, arms and legs flail loosely, and each extra hit in a juggle jolts it again
function launchPose(f, b) {
  const sb = styleBones(b), B = b.bones, w = f._lnW, t = GT.value * 7 + (f._ph || 0), jl = f._jlast !== f.jug ? (f._jlast = f.jug, f._jolt = .18) : 0; b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x), up = (f.vy || 0) > 0 ? 1 : 0, jo = Math.max(0, f._jolt || 0);
  if (sb.sp1) rotW(sb.sp1, side, (-.35 - jo * 1.5) * w); if (sb.neck) rotW(sb.neck, side, -.28 * w);
  const lA = _cp3.set(0, .55, 0).addScaledVector(side, .8).addScaledVector(fwd, Math.sin(t) * .35).normalize(), rA = _cp4.set(0, .55, 0).addScaledVector(side, -.8).addScaledVector(fwd, Math.sin(t + 2) * .35).normalize();
  BONE_W = w * .85; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, lA.clone().add(UP).normalize()); pointBone(B.rFore, B.rHand, rA.clone().add(UP).normalize()); BONE_W = 1;
  rotW(sb.lUp, side, (-.45 + Math.sin(t * .8) * .2) * w); rotW(sb.lLeg, side, .8 * w); rotW(sb.rUp, side, (.1 + Math.sin(t * .8 + 1.5) * .2) * w); rotW(sb.rLeg, side, .35 * w);
  b.g.rotation.x += (-.35 - .25 * up - jo * 1.2) * w; b.g.rotation.z += Math.sin(t * .5) * .1 * w;
  if (f._jolt > 0) f._jolt -= 1 / 60;
}
// getting hit: the head snaps and the chest gives with the blow, the knees dip and the arms fly out against the push; hit while running, the lead leg buckles and the fighter stumbles forward, arms reaching, before catching the stride
function hitPose(f, b, speed) {
  if (f.flinch > (f._flPrev || 0) + .01) { f._stbl = speed > 5 && f.grounded; f._ahW = f.grounded || f.launched > 0 ? 0 : 1; }
  f._flPrev = f.flinch; if (!(f.flinch > 0)) return;
  const fm = f.flinchMax || .25, pr = 1 - Math.max(0, f.flinch) / fm, sm = x => x * x * (3 - 2 * x), k = (b.real ? (pr < .3 ? 1 - Math.pow(1 - pr / .3, 2) : 1 - sm((pr - .3) / .7)) : pr < .2 ? 1 - Math.pow(1 - pr / .2, 3) : 1 - sm((pr - .2) / .8)) /* a realistic body takes a blow over a few frames rather than snapping in one */ * Math.min(1.3, (f.flinchK || .32) / .32) * (b.real ? REAL_MASS[f.el] || 1 : 1); /* on the realistic bodies a blow moves the heavy fighters less and the light ones more */
  if (k <= .01) return; const sb = styleBones(b), B = b.bones; b.g.updateMatrixWorld(true);
  const ry = b.g.rotation.y, fwd = _cp1.set(Math.sin(ry), 0, Math.cos(ry)), side = _cp2.set(fwd.z, 0, -fwd.x), d = f.hitDir, lz = d ? d.x * fwd.x + d.z * fwd.z : -1, lx = d ? d.x * side.x + d.z * side.z : 0;
  if (sb.sp1) { rotW(sb.sp1, side, lz * .3 * k); rotW(sb.sp1, fwd, -lx * .28 * k); } if (sb.neck) { rotW(sb.neck, side, lz * .32 * k); rotW(sb.neck, UP, -lx * .36 * k); } if (sb.sp2) rotW(sb.sp2, UP, -lx * .22 * k); if (sb.hips) rotW(sb.hips, UP, lx * .1 * k); /* a blow from the side twists the head and shoulders away from it, the hips turning the other way, instead of every hit rocking straight back */
  rotW(sb.lUp, side, -.22 * k); rotW(sb.rUp, side, -.22 * k); rotW(sb.lLeg, side, .4 * k); rotW(sb.rLeg, side, .4 * k); b.g.position.y -= .06 * k;
  f._ahW = (f._ahW || 0) + ((!f.grounded && !(f.launched > 0) ? 1 : 0) - (f._ahW || 0)) * Math.min(1, (f._dtA || .016) * 14); if (f._ahW > .01) { const ak = Math.min(1, k) * f._ahW; b.g.position.y += .06 * k * f._ahW; /* the fold eases out as they touch down mid-flinch instead of the legs snapping straight */ rotW(sb.lUp, side, lz * .55 * ak); rotW(sb.rUp, side, lz * .45 * ak); rotW(sb.lLeg, side, .35 * ak); rotW(sb.rLeg, side, .45 * ak); if (sb.lFoot) rotW(sb.lFoot, side, .3 * ak); if (sb.rFoot) rotW(sb.rFoot, side, .3 * ak); b.g.rotation.x += lz * .22 * ak; if (sb.hips) rotW(sb.hips, fwd, -lx * .2 * ak); } /* hit in mid-air there is no floor to dip into: the body folds around the blow instead, the legs swinging loose the opposite way to the chest and the whole figure tipping with the push */
  if ((f.flinchK || .32) > .45 && f.grounded && !f._stbl && lz < .2) { const st = Math.sin(Math.min(1, pr / .7) * Math.PI) * Math.min(1, ((f.flinchK || .32) - .45) / .3 + .4), ft = lx > 0 ? 'l' : 'r'; rotW(sb[ft + 'Up'], side, .5 * st); rotW(sb[ft + 'Leg'], side, .45 * st); rotW(sb[ft + 'Foot'], side, -.25 * st); // a heavy hit knocks one foot back a step to catch the weight
    if (!f._stp && pr > .45 && !REPLAY) { f._stp = 1; footPuff(f, ft === 'l' ? 1 : 0, 1.2); } }
  if (pr < .3) f._stp = 0;
  const push = _cp3.set(d ? d.x : -fwd.x, 0, d ? d.z : -fwd.z), lA = _cp4.copy(push).multiplyScalar(-.5).addScaledVector(fwd, .35).addScaledVector(side, .28).add(_cp5.set(0, -.55, 0)).normalize(), rA = _cp6.copy(push).multiplyScalar(-.5).addScaledVector(fwd, .35).addScaledVector(side, -.28).add(_cp5.set(0, -.55, 0)).normalize(); /* taking a hit, the elbows pull in to cover the body instead of the arms flying out wide */
  if (f._stbl) {
    const ks = Math.min(1, k) * .85; b.g.rotation.x += .26 * ks; rotW(sb.lUp, side, -.35 * ks); rotW(sb.lLeg, side, .8 * ks); rotW(sb.rUp, side, .3 * ks); rotW(sb.rLeg, side, .2 * ks);
    lA.copy(fwd).multiplyScalar(.8).addScaledVector(side, .45).add(_cp5.set(0, -.35, 0)).normalize(); rA.copy(fwd).multiplyScalar(.8).addScaledVector(side, -.45).add(_cp5.set(0, -.35, 0)).normalize();
  }
  BONE_W = k * .6; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); if (!f._stbl) { BONE_W = k * .45; pointBone(B.lFore, B.lHand, _cp5.set(0, .75, 0).addScaledVector(fwd, .45).addScaledVector(side, -.35).normalize()); pointBone(B.rFore, B.rHand, _cp5.set(0, .75, 0).addScaledVector(fwd, .45).addScaledVector(side, .35).normalize()); } BONE_W = 1;
}
// ice: the arms come out for balance and the knees soften; while the feet slide out from under the input the arms windmill and the body sways, and letting go on ice glides with the feet still instead of running in place
function icePose(f, b, w, slip) {
  const sb = styleBones(b), B = b.bones, t = GT.value * 9 + (f._ph || 0); b.g.updateMatrixWorld(true);
  const fwd = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = _cp2.set(fwd.z, 0, -fwd.x);
  b.g.rotation.z += Math.sin(t * .45) * (.04 + .1 * slip) * w; b.g.position.y -= .05 * w;
  rotW(sb.lUp, side, -.2 * w); rotW(sb.rUp, side, -.2 * w); rotW(sb.lLeg, side, .38 * w); rotW(sb.rLeg, side, .38 * w);
  if (sb.sp1) rotW(sb.sp1, side, .08 * w);
  const wm = slip * .75, lA = _cp3.copy(side).multiplyScalar(.85).add(_cp5.set(0, -.15 + Math.sin(t) * wm, 0)).addScaledVector(fwd, Math.cos(t) * wm).normalize(), rA = _cp4.copy(side).multiplyScalar(-.85).add(_cp5.set(0, -.15 + Math.sin(t + Math.PI) * wm, 0)).addScaledVector(fwd, Math.cos(t + Math.PI) * wm).normalize();
  BONE_W = w * .7; pointBone(B.lArm, B.lFore, lA); pointBone(B.rArm, B.rFore, rA); pointBone(B.lFore, B.lHand, _cp6.copy(lA).add(_cp5.set(0, .25, 0)).normalize()); pointBone(B.rFore, B.rHand, _cp6.copy(rA).add(_cp5.set(0, .25, 0)).normalize()); BONE_W = 1;
}
