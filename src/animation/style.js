// How each element stands and moves, and the math that bends bones
// sp: chest (Spine2) scale, arm/leg: limb thickness, hd: head scale, lean: spine pitch, spread: legs apart, knee: crouch,
// bob: [amp, freq] idle bounce or float, sway: hip sway, guard: arm stance, rs: run speed feel
const STYLE = {
  earth: { sp: [1.16, 1.04, 1.12], arm: 1.18, leg: 1.12, hd: .93, lean: .1, spread: .14, knee: .16, bob: [.015, 2], sway: 0, guard: 'low', rs: .88 },
  metal: { sp: [1.14, 1.03, 1.1], arm: 1.14, leg: 1.1, hd: .94, lean: 0, spread: .09, knee: .06, bob: [0, 0], sway: 0, guard: 'stiff', rs: .9 },
  fire: { sp: [1.06, 1, 1.04], arm: 1.05, leg: 1, hd: .98, lean: .12, spread: .08, knee: .12, bob: [.035, 7], sway: 0, guard: 'fists', rs: 1.06 },
  air: { sp: [.9, 1.02, .9], arm: .92, leg: .94, hd: 1.02, lean: -.04, spread: .04, knee: 0, bob: [.08, 2.2], sway: .04, guard: 'open', rs: 1.1, float: 1 },
  water: { sp: [.98, 1, .98], arm: .98, leg: 1, hd: 1, lean: .02, spread: .1, knee: .1, bob: [.02, 1.6], sway: .12, guard: 'flow', rs: 1 },
  plant: { sp: [.96, 1, .96], arm: .96, leg: 1, hd: 1, lean: .03, spread: .06, knee: .08, bob: [.015, 1.2], sway: .08, guard: 'flow', rs: .96 },
  shadow: { sp: [.92, 1, .92], arm: .94, leg: .96, hd: 1, lean: .22, spread: .1, knee: .3, bob: [.01, 3], sway: .05, guard: 'claw', rs: 1.08 },
  light: { sp: [1, 1.02, 1], arm: 1, leg: 1, hd: 1, lean: -.07, spread: .05, knee: 0, bob: [.03, 1.8], sway: 0, guard: 'open', rs: 1.04, float: 1 },
  sand: { sp: [1.04, 1, 1.04], arm: 1.04, leg: 1.04, hd: .98, lean: .14, spread: .18, knee: .24, bob: [.01, 2], sway: .06, guard: 'low', rs: .98 },
  zeus: { sp: [1.1, 1.03, 1.06], arm: 1.1, leg: 1.04, hd: .96, lean: -.05, spread: .1, knee: .04, bob: [.01, 1.5], sway: 0, guard: 'stiff', rs: 1 },
  poseidon: { sp: [1.12, 1.03, 1.08], arm: 1.12, leg: 1.06, hd: .95, lean: 0, spread: .12, knee: .06, bob: [.012, 1.3], sway: .05, guard: 'low', rs: .95 }
};
const _mkP = [0, 1, 2, 3].map(() => new V3()), _sq = new THREE.Quaternion(), _sq2 = new THREE.Quaternion(), _sq3 = new THREE.Quaternion(), _sv = new V3(), _sf = new V3(), _ss = new V3();
// rotate a bone about a world axis, keeping the animation underneath
let _stTint = null;
function rotW(bone, axis, ang) {
  if (!bone || !ang) return;
  _sq.setFromAxisAngle(axis, ang);
  bone.getWorldQuaternion(_sq2); _sq2.premultiply(_sq);
  bone.parent.getWorldQuaternion(_sq).invert();
  bone.quaternion.copy(_sq.multiply(_sq2));
}
function styleBones(b) {
  if (b.sb) return b.sb; if (!b.root) return {}; // model not loaded yet: no bones to find, so every pose and effect that asks for them simply skips
  const f = n => findBone(b.root, n);
  return b.sb = { hips: f('Hips'), spine: f('Spine'), sp1: f('Spine1'), sp2: f('Spine2'), neck: f('Neck'), lUp: f('LeftUpLeg'), rUp: f('RightUpLeg'), lLeg: f('LeftLeg'), rLeg: f('RightLeg'), lArm: f('LeftArm'), rArm: f('RightArm'), lFoot: f('LeftFoot'), rFoot: f('RightFoot') };
}
const _cpW = new V3();
// standing still right at the edge of a raised platform or step, facing the drop: the fighter rocks back on the heels and the arms circle for balance
function floorAt(x, z, y) { let fl = 0; for (const w of walls) { if (w.h <= 0 || w.mat === 'air' || w.h > y + .05) continue; const c = Math.cos(w.yaw), s = Math.sin(w.yaw), dx = x - w.p.x, dz = z - w.p.z; if (Math.abs(dx * c - dz * s) < w.w / 2 + .05 && Math.abs(dx * s + dz * c) < w.d / 2 + .05) fl = Math.max(fl, w.h); } return fl; }
const _cp1 = new V3(), _cp2 = new V3(), _cp3 = new V3(), _cp4 = new V3(), _cp5 = new V3(), _cp6 = new V3(), _cp7 = new V3();
function styleTick(f, dt, speed, busy) {
  const b = f.body, S = b.real ? STYLE_REAL : STYLE[f.el]; if (!b.model || !S) return;
  const B = styleBones(b);
  // body build: the mixer rewrites scale each frame, so scale on top of it
  if (B.sp2) { B.sp2.scale.x *= S.sp[0]; B.sp2.scale.y *= S.sp[1]; B.sp2.scale.z *= S.sp[2]; }
  if (B.neck) { B.neck.scale.x /= S.sp[0]; B.neck.scale.y /= S.sp[1]; B.neck.scale.z /= S.sp[2]; B.neck.scale.multiplyScalar(S.hd); }
  if (S.arm !== 1) for (const a of [B.lArm, B.rArm]) if (a) { a.scale.x *= S.arm / S.sp[0]; a.scale.z *= S.arm / S.sp[2]; }
  if (S.leg !== 1) for (const l of [B.lUp, B.rUp]) if (l) { l.scale.x *= S.leg; l.scale.z *= S.leg; }
  // stance: fades out while casting, and the legs straighten as you speed up
  { const still = Math.max(0, 1 - speed / 4); f._gwS = (f._gwS ?? 0) + ((f.grounded && f.alive ? still : 0) - (f._gwS ?? 0)) * (1 - Math.exp(-dt * 12)); f._awS = (f._awS ?? 0) + (Math.max(0, 1 - speed / 9) * (f.grounded ? 1 : .4) - (f._awS ?? 0)) * (1 - Math.exp(-dt * 12)); } /* the fighter's own stance (knee bend, foot spread, sway, guard) blends in and out over a few frames as they leave the ground, land or burst into a dodge, instead of switching off in a single frame */
  const w = 1 - (f.castBlend || 0); if (w <= 0.01 || !f.alive) return;
  const yaw = b.g.rotation.y, t = GT.value + (f._ph ??= Math.random() * 6);
  _sf.set(Math.sin(yaw), 0, Math.cos(yaw)); _ss.set(_sf.z, 0, -_sf.x);
  const gw = f._gwS * w; /* the fighter's own stance (knee bend, foot spread, sway) blends in and out over a few frames as they leave the ground, land or burst into a dodge, instead of switching off in a single frame */
  if (S.lean) rotW(B.sp1, _ss, S.lean * w);
  if (S.sway && gw) { const sw = Math.sin(t * 1.3) * S.sway * gw; rotW(B.hips, UP, sw); rotW(B.sp1, UP, -sw * .7); }
  if (gw && (S.spread || S.knee)) {
    rotW(B.lUp, _sf, -S.spread * gw); rotW(B.rUp, _sf, S.spread * gw);
    if (S.knee) { const k = S.knee * gw; rotW(B.lUp, _ss, -k * 1.4); rotW(B.rUp, _ss, -k * 1.4); rotW(B.lLeg, _ss, k * 2.6); rotW(B.rLeg, _ss, k * 2.6); rotW(B.lFoot, _ss, -k * 1.2); rotW(B.rFoot, _ss, -k * 1.2); b.g.position.y -= k * .32; }
  }
  if (S.bob[0]) { const a = S.bob[0] * (S.float ? w : gw); const sb = Math.sin(t * S.bob[1]); b.g.position.y += S.float ? (sb * .5 + .5) * a : sb * sb * a; }
  // arm stance while standing or walking
  const aw = f._awS * w;
  if (busy || aw < .05 || !b.bones.rArm) return;
  const bb = b.bones; BONE_W = aw * .7;
  let mi = 0;
  const arms = (l1, l2, r1, r2) => { pointBone(bb.lArm, bb.lFore, l1); pointBone(bb.lFore, bb.lHand, l2); pointBone(bb.rArm, bb.rFore, r1); pointBone(bb.rFore, bb.rHand, r2); };
  const mk = (fw, sd, up) => { const v = _mkP[mi++]; return v.set(0, up, 0).addScaledVector(_sf, fw).addScaledVector(_ss, sd).normalize(); };
  if (S.guard === 'fists') { const p = Math.sin(t * 7) * .1; arms(mk(.35, .35, -1), mk(1, .15, .9 + p), mk(.35, -.35, -1), mk(1, -.15, .9 - p)); }
  else if (S.guard === 'low') arms(mk(.2, .55, -1), mk(.9, .2, -.2), mk(.2, -.55, -1), mk(.9, -.2, -.2));
  else if (S.guard === 'claw') arms(mk(.6, .4, -.8), mk(1, .3, -.1), mk(.6, -.4, -.8), mk(1, -.3, -.1));
  else if (S.guard === 'stiff') arms(mk(0, .22, -1), mk(.1, .22, -1), mk(0, -.22, -1), mk(.1, -.22, -1));
  else if (S.guard === 'open') { const o = Math.sin(t * 1.5) * .1; arms(mk(.1, .9, -.6 + o), mk(.2, 1, -.35 + o), mk(.1, -.9, -.6 + o), mk(.2, -1, -.35 + o)); }
  else if (S.guard === 'flow') { const o = Math.sin(t * 1.3), q = Math.cos(t * 1.3); arms(mk(.4 + o * .2, .5, -.7), mk(.9, .3 + q * .3, -.1 + o * .2), mk(.4 - o * .2, -.5, -.7), mk(.9, -.3 + q * .3, -.1 - o * .2)); }
  BONE_W = 1;
}
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _v1 = new V3(), _v2 = new V3();
function pointBone(bone, child, dir) {
  if (!bone || !child) return;
  bone.updateMatrixWorld(true);
  bone.getWorldPosition(_v1); child.getWorldPosition(_v2);
  _v2.sub(_v1).normalize();
  _q1.setFromUnitVectors(_v2, dir);
  bone.getWorldQuaternion(_q2); _q2.premultiply(_q1);
  bone.parent.getWorldQuaternion(_q3).invert();
  if (BONE_W >= 1) bone.quaternion.copy(_q3.multiply(_q2)); else bone.quaternion.slerp(_q3.multiply(_q2), BONE_W);
}
let BONE_W = 1;
// arms and hands ease toward each new pose over a few hundredths of a second, so switching attack sides, starting or ending a cast never pops the arm across in a single frame
// turn one direction toward another at an even angular speed (a straight lerp between far-apart directions rushes through the middle)
function slerpDir(a, b, t) { const d = Math.max(-1, Math.min(1, a.dot(b))), ang = Math.acos(d); if (ang < 1e-4) return b.clone(); const ax = new V3().crossVectors(a, b); if (ax.lengthSq() < 1e-8) ax.set(0, 1, 0); return a.clone().applyAxisAngle(ax.normalize(), ang * t); }
function armSmooth(f, dt) {
  const B = f.body && f.body.bones; if (!B || !B.rArm || !f.body.model) return;
  const list = f.body._arms || (f.body._arms = [B.lArm, B.lFore, B.lHand, B.rArm, B.rFore, B.rHand].filter(Boolean)), ez = Math.max(0, f.armEase || 0) / .14, k = 1 - Math.exp(-dt * (26 - 16 * ez)); if (f.armEase > 0) f.armEase -= dt;
  if (!f.body._armQ || f.body._armQ.length !== list.length) { f.body._armQ = list.map(o => o.quaternion.clone()); return; }
  for (let i = 0; i < list.length; i++) { const q = f.body._armQ[i]; q.slerp(list[i].quaternion, k); list[i].quaternion.copy(q); }
}
