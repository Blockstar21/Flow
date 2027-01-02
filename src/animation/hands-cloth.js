// Fingers, skirts, capes and gear that move
/* hands: the model's clips leave the fingers stiff and splayed like claws. Every frame the fingers curl to a relaxed half-closed hand, close into a fist
   when guarding, striking or holding a win fist, and open flatter for a palm (the open hand in the salute, casting palms). The thumb folds in with them. */
const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'];
function handBones(b, s) { const k = '_hb' + s; if (b[k] !== undefined) return b[k]; if (!b.root) return null; const f = n => findBone(b.root, s + 'Hand' + n);
  const fs = FINGERS.map(n => [f(n + '1'), f(n + '2'), f(n + '3')]).filter(x => x[0] && x[1]), th = [f('Thumb1'), f('Thumb2'), f('Thumb3')], hand = findBone(b.root, s + 'Hand');
  return b[k] = fs.length && hand ? { fs, th, hand, sg: 0, real: !!b.real } : null; }
const _hcA = new V3(), _hcB = new V3(), _hcC = new V3();
function curlHand(H, amt) { if (!H || amt <= .001) return;
  const i1 = H.fs[0][0].getWorldPosition(_hcA), p1 = H.fs[H.fs.length - 1][0].getWorldPosition(_hcB), ax = _hcC.subVectors(i1, p1).normalize(); /* the line across the knuckles is the curl axis */
  if (!H.sg) { /* which way round curls toward the palm: try it on the index finger once and keep the way that brings the fingertip closer to the wrist */
    const seg = H.fs[0][1], tip = H.fs[0][2] || seg, w = H.hand.getWorldPosition(new V3()), q0 = H.fs[0][0].quaternion.clone(), d0 = tip.getWorldPosition(new V3()).distanceTo(w);
    rotW(H.fs[0][0], ax, .6); H.fs[0][0].updateMatrixWorld(true); const d1 = tip.getWorldPosition(new V3()).distanceTo(w); H.fs[0][0].quaternion.copy(q0); H.fs[0][0].updateMatrixWorld(true); H.sg = d1 < d0 ? 1 : -1; }
  { /* draw the fingers together alongside the middle finger, so the hand reads as one shape instead of splayed claws */
    const m = H.fs[1] || H.fs[0], mA = m[0].getWorldPosition(new V3()), mD = m[1].getWorldPosition(new V3()).sub(mA).normalize();
    for (const fg of H.fs) { if (fg === m) continue; const p0 = fg[0].getWorldPosition(new V3()), d = fg[1].getWorldPosition(new V3()).sub(p0).normalize(), ax2 = new V3().crossVectors(d, mD), sn = ax2.length(); if (sn < 1e-4) continue; const ang = Math.asin(Math.min(1, sn)) * .75; rotW(fg[0], ax2.multiplyScalar(1 / sn), ang); } }
  const a = amt * H.sg; for (const [s1, s2, s3] of H.fs) { rotW(s1, ax, a * 1.15); if (s2) rotW(s2, ax, a * 1.35); if (s3) rotW(s3, ax, a * 1.0); }
  if (H.th[1]) { rotW(H.th[1], ax, a * .45); if (H.th[2]) rotW(H.th[2], ax, a * .55); }
  if (H.real && H.th[0] && H.th[1]) { /* the realistic hand makes a real fist: the index curls as tight as the rest and the thumb folds across the middle of the curled fingers instead of sticking out */ const k = Math.max(0, Math.min(1, (amt - .3) / .7));
    if (k > .01) { rotW(H.fs[0][0], ax, .35 * k * H.sg); if (H.fs[0][1]) rotW(H.fs[0][1], ax, .2 * k * H.sg); H.hand.updateMatrixWorld(true); const m = H.fs[1] || H.fs[0], tg = (m[2] || m[1]).getWorldPosition(new V3()).lerp(m[1].getWorldPosition(new V3()), .5), t1 = H.th[0].getWorldPosition(new V3());
      const ow = BONE_W; BONE_W = k * .9; pointBone(H.th[0], H.th[1], tg.clone().sub(t1).normalize()); H.th[0].updateMatrixWorld(true); if (H.th[2]) { const t2 = H.th[1].getWorldPosition(new V3()), tg2 = (H.fs[0][1] || H.fs[0][0]).getWorldPosition(new V3()); pointBone(H.th[1], H.th[2], tg2.sub(t2).normalize()); } BONE_W = ow; } } }
/* tunic panels: each one swings outward when a thigh pushes toward it, so running, kicking and climbing never poke a knee through the cloth */
const _skA = new V3(), _skB = new V3(), _skO = new V3(), _skT = new V3(), _skQ = new THREE.Quaternion();
function skirtTick(f, b, dt) {
  if (b._sk === undefined) { b._sk = null; const h = styleBones(b).hips; if (h) h.children.forEach(c => { if (c.userData.skirt) b._sk = c; }); } const S = b._sk; if (!S) return;
  const sb = styleBones(b); if (!sb.lUp || !sb.lLeg || !sb.rUp || !sb.rLeg) return; b.g.updateMatrixWorld(true);
  const th = [[sb.lUp, sb.lLeg], [sb.rUp, sb.rLeg]].map(([u, l]) => { const p0 = u.getWorldPosition(new V3()); return [p0, l.getWorldPosition(new V3()).sub(p0).normalize()]; });
  S.getWorldQuaternion(_skQ);
  for (const pv of S.children) { if (!pv.userData.q0) pv.userData.q0 = pv.quaternion.clone(); pv.quaternion.copy(pv.userData.q0); const a = pv.userData.a;
    _skO.set(Math.sin(a), 0, Math.cos(a)).applyQuaternion(_skQ); _skO.y = 0; _skO.normalize(); let push = 0;
    for (const [, d] of th) { const k = d.dot(_skO); if (k > push) push = k; }
    const tgt = Math.min(1.1, Math.asin(Math.min(.99, push)) * 1.15); pv.userData.sw = (pv.userData.sw || 0) + (tgt - (pv.userData.sw || 0)) * Math.min(1, dt * 18);
    if (pv.userData.sw > .002) { _skT.set(0, 1, 0).cross(_skO).normalize(); rotW(pv, _skT, -pv.userData.sw); } }
}
function handCurl(f, b, dt, posing, guarding, cheer) {
  const L = handBones(b, 'Left'), Rh = handBones(b, 'Right'); if (!L && !Rh) return;
  let tl = .42, tr = .42; /* relaxed */
  if (guarding || f.blocking) { tl = tr = 1.05; }
  else if (posing) { const an = f.castAnim; if (an === 'jab' || an === 'stomp' || an === 'overhead' || an === 'grab' || an === 'spin') { tl = tr = 1.05; } else { tl = tr = .18; } }
  else if (cheer) { const st = b.real ? 'fist' : WIN_STYLE[f.el] || 'salute', g = Math.min(1, Math.max(0, (f.cheerT - .35) / .6)); if (st === 'salute') { tr = .42 + .63 * g; tl = .42 - .3 * g; } else if (st === 'fist') { tr = .42 + (b.real ? .8 : .63) * g; if (b.real) tl = .42 + .75 * g; } else { tl = tr = .42 + .2 * g; } }
  else if (f.flinch > 0 || f.knockT > 0) { tl = tr = .75; }
  else if (f.sprint || (f.hv && Math.hypot(f.hv.x, f.hv.z) > 7)) { tl = tr = .8; }
  const e = 1 - Math.exp(-dt * 14); f._hcL = (f._hcL ?? .42) + (tl - (f._hcL ?? .42)) * e; f._hcR = (f._hcR ?? .42) + (tr - (f._hcR ?? .42)) * e;
  b.g.updateMatrixWorld(true); curlHand(L, f._hcL); curlHand(Rh, f._hcR);
}
function gearTick(f, dt, speed) {
  const b = f.body; if (!b.model) return;
  if (b.eyes) b.eyes.opacity = f.aura >= 100 ? .85 + Math.sin(GT.value * 8) * .15 : .62 + f.aura / 100 * .23;
  // the eyes blink now and then, squint shut for a moment when hit, and stay wide while Aura is full
  if (b.eyeMs && b.eyeMs.length) { f._blT = (f._blT == null ? 1 + Math.random() * 3 : f._blT) - dt; if (f._blT < -.13) f._blT = 2.2 + Math.random() * 3.5 + (Math.random() < .2 ? -2 : 0);
    const bl = f._blT < 0 ? Math.sin(-f._blT / .13 * Math.PI) : 0, sq = f.flinch > 0 ? Math.min(1, f.flinch / .12) * .75 : 0, open = Math.max(.08, (1 - Math.max(bl, sq)) * (f.aura >= 100 ? 1.25 : 1) * (f.alive ? 1 : .15));
    for (const m of b.eyeMs) m.scale.y = m.userData.sy * open; }
  if (b.glowK) b.glowK.value = f.aura >= 100 ? 1.1 + Math.sin(GT.value * 8) * .35 : .12 + f.aura / 100 * .45;
  if (b.hammer) b.hammer.visible = !projs.some(q => q.o === f && q.a.ret);
  if (b.sashTails) { // the sash tails trail back when running, swing with every stride and turn, and float up on a fall
    const run = Math.min(1, speed / 9), fall = f.grounded ? 0 : Math.max(-.6, Math.min(1, -(f.vy || 0) / 12)), t = GT.value, wd = windNow(); const soak = f.wetT > 0 || WX === 'storm' ? .45 : 1; b.stW = (b.stW || 0) + ((Math.max(run * .9 + fall * .8, wd * .75)) * soak - (b.stW || 0)) * Math.min(1, dt * (soak < 1 ? 3 : 6)); /* soaked through, the tails hang heavy and swing slow */ b.stS = (b.stS || 0) + ((b.capeSw || 0) - (b.stS || 0)) * Math.min(1, dt * 5);
    for (const tl of b.sashTails) { const sd = tl.userData.sd; tl.rotation.x = b.stW * (.55 + Math.sin(t * 11 + sd) * .15) + Math.sin(t * 1.7 + sd * 2) * .06; tl.rotation.z = sd * (.18 + b.stW * .3) + b.stS * .8 + Math.sin(t * 9 + sd * 1.3) * .12 * b.stW; } }
  if (b.cape) {
    const soakC = f.wetT > 0 || WX === 'storm' ? .5 : 1, tgt = Math.min(1, Math.max(speed / 9 + (f.grounded ? 0 : .5) + (f.glide ? .4 : 0), windNow() * .85)) * soakC;
    b.capeW += (tgt - b.capeW) * Math.min(1, dt * (soakC < 1 ? 2.2 : 4)); /* a soaked cape hangs heavy and lifts less */
    const g = b.cape.geometry, P = g.attributes.position, base = g.userData.base, t = GT.value;
    { let yr = f.yaw - (b.capeYaw ?? f.yaw); yr = Math.atan2(Math.sin(yr), Math.cos(yr)) / Math.max(dt, 1e-3); b.capeYaw = f.yaw; const sw = Math.max(-.6, Math.min(.6, -yr * .09)), fall = f.grounded ? 0 : Math.max(0, Math.min(1, (-(f.vy || 0) - 4) / 12)); b.capeSw = (b.capeSw || 0) + (sw - (b.capeSw || 0)) * Math.min(1, dt * 5); b.capeF = (b.capeF || 0) + (fall - (b.capeF || 0)) * Math.min(1, dt * 6); } // the cape swings out to the side as the fighter turns and billows up while falling, trailing the body instead of hanging rigid
    for (let i = 0; i < P.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], d = -y; P.setZ(i, base[i * 3 + 2] - d * d * (.35 + b.capeW * 1.1 + b.capeF * .5) - Math.sin(t * (5 + b.capeW * 6) - d * 7 + x * 4) * d * (.03 + b.capeW * .06)); P.setX(i, x + d * d * b.capeSw * .9); P.setY(i, y + d * d * b.capeF * .55); }
    P.needsUpdate = true;
  }
  if (b.headGear && b.headGear.userData.flame) { const fl = b.headGear.userData.flame; fl.scale.set(1, 1 + Math.sin(GT.value * 18) * .15, 1); }
  if (b.headGear && b.headGear.userData.halo) b.headGear.userData.halo.rotation.y += dt;
  if (f.lastStand && f.alive && Math.random() < dt * 16) glow.emit(f.pos.clone().add(new V3(R(-.45, .45), R(.2, 1.9), R(-.45, .45))), new V3(R(-.2, .2), R(1, 2.2), R(-.2, .2)), Math.random() < .5 ? new THREE.Color(1.6, .45, .15) : new THREE.Color(1.5, .2, .1), R(.05, .1), R(.4, .7), -.6);
  // elemental particles drifting off the body (more when Aura is full)
  const rate = (f.aura >= 100 ? 18 : 5) * (f.alive ? 1 : 0);
  if (Math.random() < dt * rate) {
    const p = f.pos.clone().add(new V3(R(-.35, .35), R(.3, 1.7), R(-.35, .35))), k = b.auraKind;
    if (k === 'embers') glow.emit(p, new V3(R(-.2, .2), R(.8, 1.8), R(-.2, .2)), Math.random() < .5 ? COL.fire : COL.fire2, R(.05, .12), R(.4, .8), -1, .9);
    else if (k === 'mist') dust.emit(p, new V3(R(-.2, .2), R(.1, .4), R(-.2, .2)), COL.ice, R(.25, .5), R(.6, 1), 0, .25, 1);
    else if (k === 'dust') dust.emit(p, new V3(R(-.2, .2), R(-.4, 0), R(-.2, .2)), COL.dirt2, R(.08, .16), R(.5, .9), 2, .6);
    else if (k === 'sparks') glow.emit(p, rv(1.2), SPARK, R(.04, .08), R(.1, .2), 0, 1);
    else if (k === 'leaves') dust.emit(p, new V3(R(-.4, .4), R(-.6, -.2), R(-.4, .4)), Math.random() < .5 ? COL.leaf : COL.leaf2, R(.08, .14), R(.8, 1.2), .5, .9);
    else if (k === 'shade') dust.emit(p, new V3(R(-.2, .2), R(.2, .6), R(-.2, .2)), COL.shade2, R(.3, .6), R(.6, 1), 0, .5, 1);
    else if (k === 'motes') glow.emit(p, new V3(R(-.2, .2), R(.2, .6), R(-.2, .2)), COL.light, R(.05, .1), R(.6, 1), 0, .9);
    else if (k === 'sandgrains') dust.emit(p, new V3(R(-.4, .4), R(-.2, .2), R(-.4, .4)), COL.sand, R(.05, .1), R(.5, .9), 1, .8);
    else dust.emit(p, new V3(R(-.6, .6), R(.2, .6), R(-.6, .6)), COL.air, R(.12, .25), R(.4, .7), 0, .3, 1);
  }
  if (f.fx && f.fx !== 'none' && f.alive) flairFx(f, dt);
}
