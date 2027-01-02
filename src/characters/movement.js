// Ledge grabs, hop chains and air recovery
// ledge grab: jump at a wall or tower top just out of reach and you catch the edge, hang for a beat, then pull yourself up (Jump pulls up at once)
function ledgeGrab(f, top, nx, nz) {
  f.hangT = .3; f.hangY = top - 1.95; f.hangTop = top; f.hangN = f.hangN || new V3(); f.hangN.set(nx, 0, nz); f._hcV = Math.max(0, -(f.vy || 0)); f._hcS = GT.value; f.vy = 0; f.wallRun = 0; f.wallSlide = false; f.yaw = Math.atan2(nx, nz); if (!REPLAY) { const ex = f.pos.x + Math.sin(f.yaw) * .32, ez = f.pos.z + Math.cos(f.yaw) * .32, sx = Math.cos(f.yaw), sz = -Math.sin(f.yaw); for (const hs of [-1, 1]) for (let i = 0; i < (FXK < .6 ? 2 : 4); i++) dust.emit(new V3(ex + sx * hs * .22, top + .02, ez + sz * hs * .22), new V3(R(-.4, .4), R(.2, .8), R(-.4, .4)), COL.dirt2, R(.12, .22), R(.35, .5), 0, .6, 1); for (let i = 0; i < (FXK < .6 ? 3 : 6); i++) dust.emit(new V3(ex + R(-.3, .3), top - .05, ez + R(-.3, .3)), new V3(R(-.2, .2), -R(1, 2.5), R(-.2, .2)), COL.dirt2, R(.06, .1), R(.5, .8), 0, .6, 1); } /* catching a ledge knocks grit off the edge under both hands, and a little falls away below */
  for (let k = 0; k < 8; k++) dust.emit(f.pos.clone().setY(top).add(new V3(nx * .3, 0, nz * .3)).add(rv(.3, 0)), rv(1, 1), COL.dirt2, R(.25, .45), .4, 0, .6, 1);
  if (typeof sfxLand === 'function') sfxLand(f);
  if (f.kind === 'local') { const L = locals.find(l => l.f === f); if (L) callout(L, 'Ledge grab'); }
}
function ledgeMantle(f) {
  f.hangT = 0; if (!f.alive) return; const n = f.hangN || new V3();
  f.vy = Math.sqrt(2 * 32 * Math.max(.5, f.hangTop - f.pos.y + .45)); f.kb.copy(n).multiplyScalar(4.5); f.climbT = .6; f.mantleT = .35; f._mtD = 1; if (!REPLAY) for (let i = 0; i < (FXK < .6 ? 3 : 6); i++) dust.emit(new V3(f.pos.x - n.x * .1 + R(-.3, .3), f.hangTop + .05, f.pos.z - n.z * .1 + R(-.3, .3)), new V3(n.x * R(.3, .8), R(.4, 1), n.z * R(.3, .8)), COL.dirt2, R(.16, .28), R(.3, .45), 0, .6, 1); /* pulling up over the edge kicks a little dust off the top as the knee comes over */
}
// hop chain: jump again within a moment of landing while sprinting and you keep your speed and build a little more, up to 3 hops
function hopChain(f, L) {
  const hs = Math.hypot(f.hv.x, f.hv.z), quick = (f.gT || 0) < .16 && f.landedAt && GT.value - f.landedAt < .3;
  if (!f.sprint || hs < 6 || !quick) { f.hopN = 0; return; }
  f.hopN = Math.min(3, (f.hopN || 0) + 1); const d = new V3(f.hv.x / hs, 0, f.hv.z / hs);
  const kd = f.kb.x * d.x + f.kb.z * d.z; f.kb.addScaledVector(d, Math.max(0, 1.8 + f.hopN * 1.3 - Math.max(0, kd))); for (let k = 0; k < 8; k++) dust.emit(f.pos.clone().setY(.12).add(rv(.25, 0)), d.clone().multiplyScalar(-1.5).add(rv(.8, .6)), COL.dirt2, R(.25, .45), .4, 0, .6, 1);
  if (f.hopN >= 2 && L) callout(L, 'Hop chain x' + f.hopN);
}
// air recovery: press Jump while launched or juggled to flip out of it, once per trip into the air
function airTech(f) {
  if (!f.alive || state !== 'play' || f.techUsed || (f.launchT || 0) < .3 || f.flow < 12 || f.burrow > 0) { if (f.kind === 'local' && f.flow < 12) f.lowFlow = .4; return false; }
  f.techUsed = true; f.launched = 0; f.jug = 0; f.root = 0; f.launchT = 0; f.flow -= 12; f.flowT = .5;
  const d = f.mv && f.mv.lengthSq() > .05 ? f.mv.clone().setY(0).normalize() : new V3(-Math.sin(f.yaw), 0, -Math.cos(f.yaw));
  f.kb.multiplyScalar(.15).addScaledVector(d, 7); f.hv.multiplyScalar(.3); f.vy = Math.max(f.vy, 8); f.flipT = .5; f.flipM = .5; f.airDash = false;
  const p = f.pos.clone().setY(f.pos.y + 1); popNum(p.clone().setY(p.y + 1.6), 'Recovered!', '#bfe8ff', 1.05);
  shock(p.clone(), 0xcfeaff, 1.3, .25); for (let k = 0; k < 14; k++) dust.emit(p.clone().add(rv(.3)), rv(3, 1), COL.air, R(.3, .6), .35, 0, .6, 2);
  if (GHOSTS_ON && f.body && f.body.model) spawnGhost(f); sfxDodge(f);
  if (f.kind === 'local') { const L = locals.find(l => l.f === f); if (L) callout(L, 'Air recovery'); }
  return true;
}
