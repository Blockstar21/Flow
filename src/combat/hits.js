// Wall splats, perfect dodges and hit marks
// perfect dodge: dodging just as an attack arrives slows time for a moment, gives back the dodge's Flow plus some Aura, and leaves a flash of afterimage
// wall splat: a fighter knocked hard into a wall, pillar or cover slams against it, takes extra damage, is stunned for a moment and bounces off, and the wall cracks
function burstChip(c, n) { dust.emit(c.clone().add(rv(.25, .3)), new V3(n.x * R(1.5, 3.5) + R(-1.2, 1.2), R(.5, 2.5), n.z * R(1.5, 3.5) + R(-1.2, 1.2)), COL.stone, R(.07, .13), R(.5, .8), 16, 1, 0); }
function wallSplat(f, w) {
  f.splatT = .9; const sp = Math.hypot(f.kb.x, f.kb.z), lh = f.lastHit, src = lh && lh.o && GT.value - lh.t < .8 ? lh.o : null; { const kl = Math.hypot(f.kb.x, f.kb.z) || 1; f._spD = (f._spD || new V3()).set(-f.kb.x / kl, 0, -f.kb.z / kl); }
  f.kb.multiplyScalar(-.22); f.vy = Math.max(f.vy, 3);
  f.hurt(Math.min(12, 4 + sp * .2), null, 0, src, { splat: 1 }); if (!f.alive) return;
  if (!(f.root > 0)) f.rootK = 'stun'; f.root = Math.max(f.root, .45); f.flinchMax = f.flinch = .42; f.flinchK = .6;
  const p = f.pos.clone().setY(f.pos.y + 1.1); popNum(p.clone().setY(p.y + 1.5), 'Wall splat!', '#ffb066', 1.25);
  for (let k = 0; k < 18; k++) dust.emit(p.clone().add(rv(.4)), rv(3, 1.5), COL.dirt2, R(.3, .6), R(.4, .7), 4, .7, 1.5);
  if (f._spD && !REPLAY) { const n = f._spD, t1 = _jr.set(-n.z, 0, n.x), c = p.clone().addScaledVector(n, -.45), nr = FXK < .6 ? 10 : 20; for (let k = 0; k < nr; k++) { const a = k / nr * Math.PI * 2, vx = Math.cos(a) * R(3.5, 5), vy = Math.sin(a) * R(3.5, 5); dust.emit(c.clone(), new V3(t1.x * vx + n.x * .6, vy, t1.z * vx + n.z * .6), COL.dirt2, R(.35, .6), .55, 2, .6, 1.4); } wallMark(f, n); for (let k = 0; k < (FXK < .6 ? 4 : 8); k++) burstChip(c, n); } /* the impact blasts a ring of dust out flat across the wall face, leaves a crack where the body hit, and knocks chips of the wall loose */
  shock(p.clone(), 0xffd8a0, 1.6, .3); if (w.hp) crackWall(w, 10); if (typeof sfxWall === 'function') sfxWall(f.pos);
  if (typeof shakeAt === 'function') shakeAt(f.pos, .45, 12); if (src && locals.some(L => L.f === src || L.f === f)) hitstop(.12, .3);
}
function perfectDodge(f) {
  f.pdUsed = true; f.flow = Math.min(100, f.flow + DODGE_COST + 6); f.aura = Math.min(100, f.aura + 12);
  popNum(f.pos.clone().add(new V3(0, 2.5, 0)), 'Perfect dodge!', '#9ef0ff', 1.3);
  const me = locals.some(L => L.f === f); if (me) { hitstop(.32, .22); const L = locals.find(l => l.f === f); if (L) callout(L, 'Perfect dodge'); }
  shock(f.pos.clone().setY(.1), 0x9ef0ff, 2, .35); for (let k = 0; k < 18; k++) glow.emit(f.pos.clone().add(new V3(R(-.4, .4), R(.3, 1.8), R(-.4, .4))), rv(3, .5), new THREE.Color(.8, 1.4, 1.8), R(.05, .1), R(.3, .5), 0);
  if (GHOSTS_ON && f.body && f.body.model) spawnGhost(f);
  if (typeof sfxParry === 'function') sfxParry(f.pos);
}
function hitMark(f, k) {
  const L = locals.find(l => l.f === f); if (!L || !L.el) return;
  let m = L.hm; if (!m) { m = L.hm = document.createElement('div'); m.innerHTML = '<i></i><i></i><i></i><i></i>'; L.el.append(m); }
  if (m.classList.contains('ko') && m.classList.contains('on') && k !== 'ko' && performance.now() - (L.hmT || 0) < 600) return;
  m.className = 'hm ' + k; void m.offsetWidth; m.classList.add('on'); L.hmT = performance.now();
  if (!AU || (L !== locals[0] && locals.length > 1 && k === 'hit')) return; const t = AU.c.currentTime + .005, o = bus(null, k === 'ko' ? .5 : .28, 0);
  if (k === 'ko') { [1, 1.5, 2].forEach((m2, i) => tone(o, t + i * .07, .3, { type: 'triangle', f0: 660 * m2, peak: .35 })); tone(o, t, .3, { f0: 90, f1: 40, peak: .9 }); }
  else { tone(o, t, .045, { type: 'triangle', f0: k === 'big' ? 1500 : 2300, f1: k === 'big' ? 1100 : 1900, peak: .5 }); if (k === 'big') tone(o, t + .05, .06, { type: 'triangle', f0: 1900, f1: 1500, peak: .35 }); }
}
