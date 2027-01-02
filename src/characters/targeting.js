// Lock-on and the follow camera
function pickLock(L, exclude) {
  const fwd = new V3(); L.cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  let best = null, bs = Infinity;
  for (const f of fighters) { if (f.team === L.f.team || !f.alive || f.burrow > 0 || f === exclude) continue; const v = f.pos.clone().sub(L.f.pos).setY(0), dd = v.length(); if (dd > 55) continue; const ang = Math.acos(Math.max(-1, Math.min(1, v.normalize().dot(fwd)))); const sc = ang * 30 + dd; if (sc < bs) { bs = sc; best = f; } }
  return best;
}
function pLock(L) { if (!L || state === 'menu') return; L.lock = L.lock ? null : pickLock(L); if (L.lock) callout(L, 'Locked on ' + L.lock.name); }
function updateCam(L, dt) {
  if (cineCam(L, dt)) return;
  const focus = L.f.alive ? L.f : fighters.find(f => f.team === L.f.team && f.alive) || L.f;
  const fwd = new V3(Math.sin(L.yaw), 0, Math.cos(L.yaw)), right = new V3(-Math.cos(L.yaw), 0, Math.sin(L.yaw));
  const tgt = focus.pos.clone(); tgt.y = Math.max(0, tgt.y) + 1.7;
  const dist = 6.4, cp = Math.cos(L.pitch);
  const want = tgt.clone().addScaledVector(fwd, -dist * cp).addScaledVector(right, 1.1); want.y += Math.sin(L.pitch) * dist;
  want.y = Math.max(.6, want.y);
  let hitT = 1; for (let k = 1; k <= 12 && hitT === 1; k++) { const t = k / 12; tmp.lerpVectors(tgt, want, t); for (const w of walls) { if (w.h <= 0 || tmp.y > w.h || w.mat === 'air') continue; const c = Math.cos(w.yaw), s = Math.sin(w.yaw), dx = tmp.x - w.p.x, dz = tmp.z - w.p.z; if (Math.abs(dx * c - dz * s) < w.w / 2 + .3 && Math.abs(dx * s + dz * c) < w.d / 2 + .3) { hitT = Math.max(.22, t - .1); break; } } }
  if (hitT < 1) want.lerpVectors(tgt, want, hitT);
  L.camPos.lerp(want, 1 - Math.exp(-(hitT < 1 ? 26 : 12) * dt));
  { const fv = 62 + (L.f.sprint ? 5 : 0) + (L.f.slideT > 0 ? 3 : 0); if (Math.abs(L.cam.fov - fv) > .05) { L.cam.fov += (fv - L.cam.fov) * Math.min(1, dt * 6); L.cam.updateProjectionMatrix(); } }
  const sk = (L.shake || 0); L.shake = sk * Math.exp(-7 * dt);
  L.cam.position.copy(L.camPos); if (sk > .01) L.cam.position.add(rv(sk * .28));
  L.cam.rotation.set(-L.pitch + .08 + (sk > .01 ? R(-1, 1) * sk * .012 : 0), L.yaw + Math.PI, 0);
}
