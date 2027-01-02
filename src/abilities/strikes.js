// Whips, lashes, lightning, blinks and escapes
function whip(o, a, origin, aim) {
  const dir = aim.clone().normalize(); let best = null, bt = a.range;
  for (const f of fighters) {
    if (f.team === o.team || !f.alive || f.burrow > 0) continue;
    const v = f.pos.clone().add(new V3(0, 1, 0)).sub(origin), t = v.dot(dir);
    if (t < 0 || t > bt) continue;
    if (v.clone().addScaledVector(dir, -t).length() < 1.4) { best = f; bt = t; }
  }
  const end = origin.clone().addScaledVector(dir, best ? bt : a.range);
  for (let k = 0; k < 40; k++) { const q = origin.clone().lerp(end, k / 40); glow.emit(q, rv(.3), COL.ice, R(.25, .45), R(.2, .4)); dust.emit(q, rv(.6, .5), COL.ice2, R(.2, .35), .4, 6); }
  if (best) { const back = o.pos.clone().sub(best.pos).setY(0).normalize(); best.hurt(a.dmg, back, a.pull, o, a); burst(end, 'ice', 10); }
}
const haloMat = {
  bolt: new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1.2, 1.1, .5), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true, opacity: .7 }),
  fire: new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.8, .35, .12), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true }),
  ice: new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.4, .9, 1.4), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true, opacity: .6 }),
  air: new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.8, .85, .9), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true, opacity: .35 })
};
const tornInner = tornMat(0xb8a68a, .7, -1.4);
function lash(o, a, flat) {
  const org = o.pos.clone().add(new V3(0, 1.2, 0)), side = new V3(flat.z, 0, -flat.x);
  for (let k = 0; k <= 24; k++) { const t = k / 24, ang = (t - .5) * 2 * a.arc, dir = flat.clone().applyAxisAngle(UP, -ang), q = org.clone().addScaledVector(dir, a.range * (.55 + .4 * Math.sin(t * Math.PI))); glow.emit(q, dir.clone().multiplyScalar(3).add(rv(.4)), COL.ice, R(.25, .45), R(.18, .3)); dust.emit(q, rv(1, 1), COL.ice2, R(.2, .4), .35, 8); }
  for (const f of fighters) {
    if (f.team === o.team || !f.alive || f.burrow > 0) continue;
    const v = f.pos.clone().sub(o.pos); if (Math.abs(v.y) > 3) continue; v.y = 0; const d = v.length(); if (d > a.range) continue;
    if (d > 1 && Math.acos(Math.max(-1, Math.min(1, v.clone().normalize().dot(flat)))) > a.arc) continue;
    f.hurt(a.dmg, o.pos.clone().sub(f.pos).setY(0).normalize(), Math.min(a.pull, d * 1.2), o, a); burst(f.pos.clone().setY(1), 'ice', 6);
  }
  sfxImpact(org, 'ice');
}
function escape(o, a, flat, replay) {
  const p = o.pos.clone();
  if (a.mode === 'air') { if (!replay) { o.vy = 14; o.glide = true; } for (let k = 0; k < 30; k++) { const ang = k / 30 * 6.283; dust.emit(p.clone().setY(p.y + .2), new V3(Math.cos(ang) * 9, -1, Math.sin(ang) * 9), COL.air, R(.5, .9), .45, 0, .7, 2); } shock(p.clone().setY(Math.max(.08, p.y)), 0xffffff, 3, .35); sfxImpact(p, 'air'); }
  else if (a.mode === 'earth') { spawnTower(o, { h: 3.4, life: 3.5, vis: 'earth' }); if (!replay) o.vy = Math.max(o.vy, 9); }
  else if (a.mode === 'fire') { if (!replay) { o.vy = 12.5; o.kb.addScaledVector(flat, 20); } o.dashT = .45; o.dashA = { trail: 'fire' }; burst(p.clone().setY(p.y + .5), 'fire', 24); flashAt(p, 0xff7a2a, 3, .3, 10); sfxImpact(p, 'fire'); }
  else if (a.mode === 'zeus') { const from = p.clone().setY(p.y + 1); if (!replay) { o.pos.addScaledVector(flat, 9); o.pos.y += 3; const dd = Math.hypot(o.pos.x, o.pos.z); if (dd > ARENA - 1) { o.pos.x *= (ARENA - 1) / dd; o.pos.z *= (ARENA - 1) / dd; } o.vy = 6; o.glide = true; o.kb.set(0, 0, 0); o.dodgeT = .2; o.dodgeMax = .2; o.dodgeDir = flat.clone(); o._dlx = 0; o._adA = false; } /* the lightning blink gives its brief dodge its own length and direction, so the body no longer snaps into a leftover lean from the fighter's last dodge as they reappear */ const to = replay ? from.clone().addScaledVector(flat, 9).add(new V3(0, 3, 0)) : o.pos.clone().setY(o.pos.y + 1); boltLine(from, to, .25, .4); burst(to, 'bolt', 16); sfxThunder(to, .5); }
  else if (a.mode === 'water') { if (!replay) o.vy = Math.min(o.vy, -22); o.diving = a; burst(p.clone().setY(p.y + 1), 'ice', 10); }
}
const boltMat = new THREE.LineBasicMaterial({ color: new THREE.Color(2.5, 2.3, 1.2), toneMapped: false, transparent: true });
const BOLTCORE = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.9, 2.2), toneMapped: false, transparent: true, depthWrite: false });
const BOLTGLOW = new THREE.MeshBasicMaterial({ color: new THREE.Color(.7, .85, 2), toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 });
const STORMFLASH = { v: 0 };
function boltLine(a, b, life = .18, jag = .9) {
  const n = Math.max(4, Math.round(a.distanceTo(b) / 1.2)), pts = [];
  for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); if (i > 0 && i < n) p.add(rv(jag)); pts.push(p); if (i % 2 === 0) glow.emit(p, rv(.5), COL.bolt, R(.25, .45), life * 1.5); }
  // a real bolt: a hot white core and a wide blue-white glow around it, plus a fork or two, instead of a 1-pixel line
  const ln = new THREE.Group(), mc = BOLTCORE.clone(), mg = BOLTGLOW.clone(), path = pts => { const c = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(pts[i - 1], pts[i])); return c; };
  const thick = Math.min(1.4, .55 + a.distanceTo(b) / 40), add = (ps, w) => { if (ps.length < 2) return; const c = path(ps), sg = (ps.length - 1) * 2; ln.add(new THREE.Mesh(new THREE.TubeGeometry(c, sg, .06 * thick * w, 4), mc), new THREE.Mesh(new THREE.TubeGeometry(c, sg, .28 * thick * w, 6), mg)); };
  add(pts, 1);
  for (let f = 0; f < (n > 10 ? 2 : n > 5 ? 1 : 0); f++) { const k = 2 + Math.floor(Math.random() * (n - 4)), fp = [pts[k].clone()], dir = b.clone().sub(a).normalize().add(rv(.9)).normalize(); for (let j = 1; j <= 3; j++) fp.push(fp[j - 1].clone().addScaledVector(dir, R(.8, 1.6)).add(rv(jag * .6))); add(fp, .55); }
  ln.traverse(o => o.frustumCulled = false); scene.add(ln); boltLines.push({ ln, t: life, max: life, mats: [mc, mg] }); STORMFLASH.v = Math.min(1, STORMFLASH.v + .6);
  flashAt(b, 0xfff0a0, 3, life * 1.5, 12);
}
function zap(o, f, a) { f.hurt(a.dmg, f.pos.clone().sub(o.pos).setY(0).normalize(), 4, o, a); burst(f.pos.clone().setY(1), 'bolt', 10); }
function chainZap(o, a, origin, aim) {
  const dir = aim.clone().normalize(); let best = null, bt = a.range;
  for (const f of fighters) { if (f.team === o.team || !f.alive || f.burrow > 0) continue; const v = f.pos.clone().add(new V3(0, 1, 0)).sub(origin), t = v.dot(dir); if (t < 0 || t > bt) continue; if (v.clone().addScaledVector(dir, -t).length() < 2.2) { best = f; bt = t; } }
  if (!best) { boltLine(origin, origin.clone().addScaledVector(dir, 14), .15); return; }
  let from = origin, cur = best; const hit = new Set();
  for (let j = 0; j <= a.jumps && cur; j++) {
    const to = cur.pos.clone().setY(cur.pos.y + 1); boltLine(from, to, .22); zap(o, cur, a); hit.add(cur); from = to;
    let nx = null, nd = a.jr; for (const f of fighters) if (f.team !== o.team && f.alive && !hit.has(f) && f.pos.distanceTo(cur.pos) < nd) { nd = f.pos.distanceTo(cur.pos); nx = f; }
    cur = nx;
  }
  sfxThunder(best.pos, .7);
}
function blink(o, a, flat, replay) {
  const from = o.pos.clone().setY(o.pos.y + 1);
  if (a.behind && !replay) { let best = null, bd = a.behind; for (const f of fighters) if (f.team !== o.team && f.alive && f.burrow <= 0 && f.pos.distanceTo(o.pos) < bd) { bd = f.pos.distanceTo(o.pos); best = f; } if (best) { const back = new V3(-Math.sin(best.yaw), 0, -Math.cos(best.yaw)); o.pos.copy(best.pos).addScaledVector(back, 1.8); o.pos.y = Math.max(0, best.pos.y); o.yaw = best.yaw; flat = new V3(); } }
  if (GHOSTS_ON && o.body && o.body.model && !REPLAY) spawnGhost(o); o._blkT = .38; /* an afterimage stays where they vanished, and they arrive low, one hand to the floor, rising out of it */
  if (!replay) { o.pos.addScaledVector(flat, a.dist); const d = Math.hypot(o.pos.x, o.pos.z); if (d > ARENA - 1) { o.pos.x *= (ARENA - 1) / d; o.pos.z *= (ARENA - 1) / d; } o.kb.set(0, 0, 0); o.dodgeT = .2; o.dodgeMax = .2; o.dodgeDir = flat.clone(); o._adA = false; } /* the blink's brief dodge gets its own length and direction, so the body no longer snaps into a leftover lean from an earlier dodge as it reappears */
  const dest = replay ? o.pos.clone().addScaledVector(flat, a.dist) : o.pos.clone();
  if (a.vis) { burst(from, a.vis, 16); burst(dest.clone().setY(1), a.vis, 22); shock(dest.clone().setY(.08), a.vis === 'light' ? 0xfff2a0 : 0x7a5aff, a.rad, .4); if (a.vis === 'light') flashAt(dest.clone().setY(1.5), 0xfff2a0, 5, .4, 14); }
  else { boltLine(from, dest.clone().setY(dest.y + 1), .25, .5); burst(from, 'bolt', 16); burst(dest.clone().setY(1), 'bolt', 22); shock(dest.clone().setY(.08), 0xffe14a, a.rad, .4); }
  for (const f of fighters) if (f.team !== o.team && f.alive && f.pos.distanceTo(dest) < a.rad) zap(o, f, a);
}
function updateStrikes(dt) {
  STORMFLASH.v = Math.max(0, STORMFLASH.v - dt * 5); for (let i = boltLines.length - 1; i >= 0; i--) { const b = boltLines[i]; b.t -= dt; const k = Math.max(0, b.t / b.max), fl = k > .5 || Math.random() < .7 ? 1 : .35; b.mats[0].opacity = k * fl; b.mats[1].opacity = k * .55 * fl; if (b.t <= 0) { scene.remove(b.ln); b.ln.children.forEach(m => m.geometry.dispose()); b.mats.forEach(m => m.dispose()); boltLines.splice(i, 1); } }
  for (let i = strikes.length - 1; i >= 0; i--) {
    const s = strikes[i]; s.t -= dt; if (s.t > 0) continue; strikes.splice(i, 1);
    if (state !== 'play' || !s.o.alive) continue;
    const foes = fighters.filter(f => f.team !== s.o.team && f.alive);
    const tgt = foes.length ? foes[Math.floor(Math.random() * foes.length)] : null;
    const p = tgt ? tgt.pos.clone().add(new V3(R(-1.2, 1.2), 0, R(-1.2, 1.2))).setY(0) : s.o.pos.clone().add(rv(8)).setY(0);
    boltLine(p.clone().add(new V3(R(-3, 3), 40, R(-3, 3))), p, .3, 1.6); boltLine(p.clone().add(new V3(R(-3, 3), 30, R(-3, 3))), p, .2, 1.2);
    burst(p.clone().setY(.4), 'bolt', 20); burst(p.clone().setY(.2), 'rock', 6); shock(p.clone().setY(.08), 0xffe14a, s.a.rad * 1.2, .45); shakeAt(p, .6, 16); flashAt(p.clone().setY(3), 0xfff4c0, 7, .35, 30);
    for (const f of fighters) if (f.team !== s.o.team && f.alive && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < s.a.rad) zap(s.o, f, s.a);
    sfxThunder(p, 1);
  }
}
