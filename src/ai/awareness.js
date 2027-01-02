// What bots can see and how they steer around walls
// bots look a short way ahead; a tall wall in the way turns them along it toward the side nearer their target (so they find doorways and breaches), and a knee-high wall gets hopped
function botSteer(f, to) {
  if (!f.mv || f.mv.lengthSq() < .01) return; const m = _bsM.copy(f.mv).normalize(), p = _bsP;
  for (const dd of [1.1, 2.2]) { p.set(f.pos.x + m.x * dd, f.pos.y + .3, f.pos.z + m.z * dd);
    for (const w of walls) { if (w.h <= 0 || w.mat === 'air' || !inWall(w, p, .45)) continue;
      if (w.h - (f.floor || 0) < 1.35) { if (f.grounded && !(f.botHop > 0)) { f.vy = 11.5; f.botHop = .6; } return; }
      const c = Math.cos(w.yaw), s = Math.sin(w.yaw), ax = w.d > w.w * 1.4 ? [s, c] : [c, -s], side = (ax[0] * to.x + ax[1] * to.z) >= 0 ? 1 : -1, sd = f._bsSide && f._bsT > 0 ? f._bsSide : side; f._bsSide = sd; f._bsT = .8;
      f.mv.set(ax[0] * sd, 0, ax[1] * sd).multiplyScalar(.95); const nx = f.pos.x - w.p.x, nz = f.pos.z - w.p.z, nl = Math.hypot(nx, nz) || 1; f.mv.x += nx / nl * .25; f.mv.z += nz / nl * .25; return; } }
}
const _bsM = new V3(), _bsP = new V3();
function losBlocked(a, b) { for (let k = 1; k < 10; k++) { const t = k / 10; _bsP.set(a.x + (b.x - a.x) * t, Math.max(a.y, b.y) + 1.3, a.z + (b.z - a.z) * t); for (const w of walls) if (w.h > 1.6 && w.mat !== 'air' && inWall(w, _bsP, .1)) return true; } return false; }

function threat(f) {
  for (const p of projs) {
    if (p.o.team === f.team) continue;
    const to = tmp.copy(f.pos).sub(p.pos); to.y = 0;
    const d = to.length();
    if (d < 9 && to.dot(new V3(p.vel.x, 0, p.vel.z)) > d * p.vel.length() * .85) return p;
  }
  return null;
}
