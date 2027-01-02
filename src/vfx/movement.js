// Dust, drips, afterimages and other effects that follow movement
// ---------- Movement feel you can see: leaning into turns, flips, landing rolls, skids, wall-run tilt, afterimages ----------
function moveFx(f, dt, speed) {
  const b = f.body, g = b.g;
  if (!f._mf) f._mf = { pv: new V3(), yaw: f.yaw, lx: 0, lz: 0, air: 0, vmin: 0, wasG: true };
  const M = f._mf, gr = f.grounded;
  const vx = f.auth ? f.hv.x : (f.net ? f.net.v.x : 0), vz = f.auth ? f.hv.z : (f.net ? f.net.v.z : 0);
  const fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y);
  const ax = (vx - M.pv.x) / Math.max(dt, 1e-3), az = (vz - M.pv.z) / Math.max(dt, 1e-3); M.pv.set(vx, 0, vz);
  let yr = f.yaw - M.yaw; yr = Math.atan2(Math.sin(yr), Math.cos(yr)) / Math.max(dt, 1e-3); M.yaw = f.yaw;
  // lean forward when accelerating, back when braking; bank into turns at speed
  const fwdA = Math.max(-40, Math.min(40, ax * fx + az * fz));
  let tx = gr ? fwdA * .006 : 0, tz = Math.max(-.35, Math.min(.35, -yr * speed * .012));
  if (f.wallRun > 0) tz = (f.wallN.x * fz - f.wallN.z * fx) * -.45;
  if (!gr && f.alive && !(f.launched > 0) && !(f.flipT > 0) && !(f.hangT > 0) && !f.wallSlide && !(f.dodgeT > 0)) { const vf = vx * fx + vz * fz, vs = vx * fz - vz * fx; tx = Math.max(-.16, Math.min(.2, vf * .018)); tz -= Math.max(-.22, Math.min(.22, vs * .028)); } // in the air the body tips the way it drifts: forward over a long jump, sideways when steering
  const k = 1 - Math.exp(-10 * dt); M.lx += (tx - M.lx) * k; M.lz += (tz - M.lz) * k;
  g.rotation.x += M.lx; g.rotation.z = M.lz;
  if (f.dodgeT > 0 && f._dlx) g.rotation.z -= Math.sin(Math.max(0, f.dodgeT) / (f.dodgeMax || .35) * Math.PI) * .55 * f._dlx; // a sidestep leans the way it goes, a backstep leans back, a forward dodge dives
  if (!gr && f.dodgeT > 0 && f.dodgeMax === .18 && f.dodgeDir) { const d = f.dodgeDir, ph = Math.sin(Math.max(0, f.dodgeT) / .18 * Math.PI), df = d.x * fx + d.z * fz, ds = d.x * fz - d.z * fx; g.rotation.x += .6 * df * ph; g.rotation.z -= .5 * ds * ph; // air dash: the whole body stretches out flat into the dash like a dive
    if (!M.adOn && !REPLAY) { M.adOn = 1; const c = f.pos.clone().add(new V3(0, 1, 0)), u1 = new V3(-d.z, 0, d.x), nr = FXK < .6 ? 8 : 16; for (let k = 0; k < nr; k++) { const a = k / nr * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); glow.emit(c.clone().addScaledVector(d, -.3), new V3(u1.x * ca * 4 - d.x * 2, sa * 4, u1.z * ca * 4 - d.z * 2), COL.air, R(.08, .13), R(.25, .35), 0); } } } // and a ring of wind bursts off behind it
  else M.adOn = 0;
  // skid: reversing hard at speed kicks up dust
  // hard stop: let go of the stick at a run and the fighter plants a foot and brakes
  if (gr && f.alive && f.auth && (M.spPrev || 0) > 7 && (!f.mv || f.mv.lengthSq() < .01) && !(f.stopT > 0) && !onIce(f) && !(f.slideT > 0) && !(f.dodgeT > 0)) { f.stopT = .32; f.stopK = Math.min(1, (M.spPrev - 5) / 6); if (f.body && f.body.real) f.stopK *= 2 - (REAL_MASS[f.el] || 1); /* a heavy realistic fighter lurches further when pulling up from a run, a light one stops crisp */; skidPair(f, Math.atan2(vx, vz), .5 + M.spPrev * .07, -.05); for (let k = 0; k < 6 * f.stopK; k++) dust.emit(f.pos.clone().setY((f.floor || 0) + .1).add(rv(.25, 0)), new V3(vx, 0, vz).multiplyScalar(.12).add(new V3(R(-.4, .4), R(.4, 1), R(-.4, .4))), COL.dirt2, R(.25, .45), R(.35, .5), 0, .6, 1); }
  if (gr && f.alive && !REPLAY && !(f.dodgeT > 0) && !(f.slideT > 0)) { if (speed < 1) M.rest = (M.rest || 0) + dt; else { if ((M.rest || 0) > .25 && speed > 3) { footPuff(f, 0, 1.3); footPuff(f, 1, .8); f.stretchT = Math.max(f.stretchT || 0, .12); } M.rest = 0; } } // breaking into a run from a standstill: the back foot digs in and kicks up a puff as the body springs forward
  M.spPrev = speed;
  { if (gr && speed > 3.5 && f.mv && f.mv.lengthSq() > .04 && (f.mv.x * vx + f.mv.z * vz) / (speed * Math.sqrt(f.mv.lengthSq())) < -.35) { if (!(M.skT > 0)) { M.skD = Math.atan2(vx, vz); } M.skT = .24; } M.skT = (M.skT || 0) - dt; const sk = M.skT > 0 && gr ? 1 : 0; M.sk = (M.sk || 0) + (sk - (M.sk || 0)) * (1 - Math.exp(-dt * (sk ? 18 : 7))); // reversing at a run: the fighter sits back and digs in against the slide before pushing off the other way
    if (M.sk > .01) { const lx = Math.sin(M.skD || 0), lz = Math.cos(M.skD || 0), along = lx * fx + lz * fz; g.rotation.x -= M.sk * .26 * along; g.rotation.z += M.sk * .26 * (lx * fz - lz * fx); g.position.y -= M.sk * .1; } }
  if (gr && speed > 6 && f.mv && (f.mv.x * vx + f.mv.z * vz) / speed < -.35 && Math.random() < .8) dust.emit(f.pos.clone().setY((f.floor || 0) + .1).add(rv(.3, 0)), new V3(vx, 0, vz).multiplyScalar(.15).add(new V3(0, .8, 0)), COL.dirt2, R(.3, .55), .45, 0, .6, 1);
  // landings: a roll if you come down moving fast, a squash and dust ring after a big drop
  if (!gr) { M.air += dt; M.vmin = Math.min(M.vmin, f.vy || 0); }
  else if (!M.wasG) {
    if (M.air > .5 && speed > 6.5 && !(f.slideT > 0)) { f.rollT = .42; dustRing(f.pos, 10, 2.2); }
    else { if (M.air > .25 && M.vmin < -5) { f.landK = Math.min(1, (-M.vmin - 4) / 14); f.landT = .16 + .12 * f.landK; f.landMax = f.landT; if (!REPLAY && M.vmin >= -17) dustRing(f.pos, FXK < .6 ? 5 : 8, .8 + f.landK * 1.4); } } /* an ordinary landing puffs a little dust from under the feet, scaled to the drop */
    if (M.air > .5 && speed > 6.5 && !(f.slideT > 0)) {} else if (M.vmin < -17) { dustRing(f.pos, 14, 3); if (!REPLAY && M.vmin < -21) { decal(f.pos, 0x1a140e, 1 + Math.min(.8, (-M.vmin - 21) / 10), 5, .45, false, 'crack'); debris(f.pos.clone().setY(.15), 'rock', FXK < .6 ? 3 : 6, 5); } /* a really long drop cracks the floor and knocks chips loose */ if (f.kind === 'local') { const L = locals.find(l => l.f === f); if (L) L.shake = Math.min(1, (L.shake || 0) + .2); } }
    if (M.air > .3 && f.alive && speed <= 3.5 && !(f.rollT > 0)) feetPair(f, Math.min(1, (-M.vmin || 0) / 12));
    if (M.air > .3 && speed > 3.5 && !(f.rollT > 0) && !(f.slideT > 0) && f.alive) { M.lsT = .26; M.lsD = Math.atan2(f.hv.x, f.hv.z); skidPair(f, M.lsD, .35 + speed * .06, -.1); } // landing while moving: the feet skid along the ground for a moment and draw out a streak of dust
    if (!REPLAY && M.air > .25 && (f.floor || 0) > .05 && (f.floor || 0) < .95 && f.alive) { const n = Math.round((FXK < .6 ? 5 : 10) * Math.min(1.6, .5 + (-M.vmin) / 12)); for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(1.2, 2.8); dust.emit(f.pos.clone().setY(f.floor + .05).add(new V3(Math.cos(a) * .25, 0, Math.sin(a) * .25)), new V3(Math.cos(a) * v, R(1.5, 3.2), Math.sin(a) * v), COL.pebble || (COL.pebble = C(0x7a6a58)), R(.06, .12), R(.3, .4), 14, 1, 0); } } // coming down on rubble or broken paving scatters loose stones
    { const drop = (M.y0 ?? f.pos.y) - f.pos.y; if (drop > .25 && drop < 1.4 && M.air < .45 && !(f.landT > 0) && !(f.rollT > 0) && f.alive) { f.landK = Math.min(.42, .18 + drop * .25); f.landT = .13; f.landMax = .13; if (!REPLAY) dustRing(f.pos, FXK < .6 ? 4 : 6, .7); } } // stepping off a ledge: a soft dip of the knees as the feet take the drop
    M.air = 0; M.vmin = 0;
  }
  if (M.lsT > 0) { M.lsT -= dt; if (gr && !REPLAY && speed > 2 && Math.random() < (FXK < .6 ? .45 : .9)) { const sb = styleBones(f.body), ft = Math.random() < .5 ? sb.lFoot : sb.rFoot; if (ft) { const fp = ft.getWorldPosition(_cp3).setY((f.floor || 0) + .06); dust.emit(fp.clone().add(rv(.08, 0)), new V3(Math.sin(M.lsD) * R(1.2, 2.4), R(.3, .9), Math.cos(M.lsD) * R(1.2, 2.4)), COL.dirt2, R(.22, .38), R(.35, .5), 0, .55, 1); } } }
  // coming out of a dodge on the ground: the feet plant with a scuff of dust and the knees give a little, so the move finishes with weight instead of snapping back to standing
  if (M.wasDodge && !(f.dodgeT > 0) && gr && f.alive) { if ((f.dodgeMax || 0) <= .3 && !REPLAY && f.hv && Math.hypot(f.hv.x, f.hv.z) > 4) skidPair(f, Math.atan2(f.hv.x, f.hv.z), .5, -.35); /* touching down out of an air dash, the feet scrape two short skid marks along the way they were carried */ if (!(f.landT > 0) && !((f.dodgeMax || 0) > .3 && f._drT > 0)) { f.landK = .32; f.landT = .16; f.landMax = .16; } if (!REPLAY) for (let i = 0; i < (FXK < .6 ? 3 : 6); i++) dust.emit(f.pos.clone().setY((f.floor || 0) + .08).add(rv(.25, 0)), new V3(vx * .1, R(.2, .6), vz * .1).add(rv(.6, 0)), COL.dirt2, R(.2, .32), R(.3, .42), 0, .6, 1); }
  if (gr && f.dodgeT > 0 && f.dodgeMax !== .18 && f.dodgeDir && f.alive && !REPLAY && Math.random() < (FXK < .6 ? .5 : 1)) { const sb3 = styleBones(f.body), d = f.dodgeDir; if (sb3.lFoot && sb3.rFoot) { const a1 = sb3.lFoot.getWorldPosition(_cp3), a2 = sb3.rFoot.getWorldPosition(_cp4), tr = (a1.x - f.pos.x) * d.x + (a1.z - f.pos.z) * d.z < (a2.x - f.pos.x) * d.x + (a2.z - f.pos.z) * d.z ? a1 : a2; // a ground dodge: the trailing foot drags and draws a short line of dust behind the move
      dust.emit(tr.clone().setY((f.floor || 0) + .05), new V3(-d.x * R(.6, 1.4) + R(-.3, .3), R(.2, .7), -d.z * R(.6, 1.4) + R(-.3, .3)), COL.dirt2, R(.16, .3), R(.35, .5), 0, .6, 1.2); } }
  if (f.dodgeT > 0 && !M.wasDodge) M.dgS = gr && f.dodgeMax !== .18 ? (M.dgS || new V3()).copy(f.pos) : null, M.dgOn = !!M.dgS;
  if (M.wasDodge && !(f.dodgeT > 0) && M.dgOn) { M.dgOn = false; const dx = f.pos.x - M.dgS.x, dz = f.pos.z - M.dgS.z, dl = Math.hypot(dx, dz); if (gr && dl > .9 && dl < 9) addSkid(f, M.dgS.x + dx * .55, M.dgS.z + dz * .55, Math.atan2(dx, dz), dl * .75, .2); } // a ground dodge leaves one long drag line where the trailing foot was pulled along behind it
  M.wasDodge = f.dodgeT > 0;
  if (!(f.hangT > 0)) M._htT = .16; else if (f.alive && !REPLAY && f.body && (M._htT -= dt) <= 0) { M._htT = R(.3, .75); const B = f.body.bones, sbH = styleBones(f.body), n = f.hangN; for (const hb of [B.lHand, B.rHand]) if (hb && Math.random() < .7) { const hp = hb.getWorldPosition(_cp5); for (let q = 0; q < (FXK < .6 ? 1 : 2); q++) dust.emit(hp.clone().add(rv(.05, .02)), new V3(R(-.15, .15), -R(.3, .9), R(-.15, .15)), COL.dirt2, R(.05, .09), R(.6, .9), 0, .6, 1); }
    if (n && Math.random() < .45) { const ft = Math.random() < .5 ? sbH.lFoot : sbH.rFoot; if (ft) { const fp = ft.getWorldPosition(_cp5); for (let q = 0; q < (FXK < .6 ? 2 : 3); q++) dust.emit(fp.clone().addScaledVector(n, .12).add(rv(.06, .04)), new V3(-n.x * R(.4, .9) + R(-.3, .3), R(-.2, .3), -n.z * R(.4, .9) + R(-.3, .3)), COL.dirt2, R(.1, .18), R(.35, .5), 0, .6, 1.1); } } } // hanging from a ledge: grit trickles from under the fingers now and then, and a toe scrabbling for grip on the wall knocks off a puff
  f._prT = (f._prT || 0) - dt; if (f.body && f.body.model && f.alive && !REPLAY) { const sbF = styleBones(f.body); f._prFoot = !!(sbF.lFoot && sbF.rFoot); if (f._prFoot && gr && (f.floor || 0) <= .1 && !(f.slideT > 0)) for (let q = 0; q < 2; q++) { const ft = q ? sbF.rFoot : sbF.lFoot, k = q ? 'pR' : 'pL', fp = ft.getWorldPosition(_cp5), h = fp.y - (f.floor || 0); if (h > .22) M[k] = 1; else if (h < .13 && M[k]) { M[k] = 0; if ((MAPK === 'sea' || WX === 'storm') && speed > 1.2 && (f.floor || 0) < .1 && Math.random() < (FXK < .6 ? .4 : .85)) ripple(_cp6.set(fp.x, .05, fp.z), .45 + Math.min(.3, speed * .03), .7, .5); if (speed > 4) for (let k = 0; k < (FXK < .6 ? 3 : 6); k++) dust.emit(_cp6.set(fp.x, .08, fp.z).clone(), new V3(-f.hv.x * R(.12, .25) + R(-.6, .6), R(1.2, 2.4), -f.hv.z * R(.12, .25) + R(-.6, .6)), C(k % 2 ? 0xa9cfe3 : 0xe6f4fb), R(.05, .09), R(.35, .5), 10, .8, -.2); /* running, each heel flicks a little spray back */ if (f._prT > 0 && f._prC != null && speed > 1.2) addPrintAt(fp.x - Math.sin(f.yaw) * .05, fp.z - Math.cos(f.yaw) * .05, f.yaw + (q ? .1 : -.1), f._prC); } } } if ((MAPK === 'sea' || WX === 'storm') && gr && f.alive && !REPLAY && speed < .6 && (f.floor || 0) < .1 && (M._rpT = (M._rpT || R(.4, 1.4)) - dt) <= 0) { M._rpT = R(1, 1.8); ripple(_cp6.set(f.pos.x + R(-.15, .15), .05, f.pos.z + R(-.15, .15)), .6, 1.3, .35); } // on wet stone each step sends a ring out across the water, and even standing still the shifting feet send out a slow ring now and then
  // each footprint goes down where that foot actually lands in the stride, toes turned slightly out, instead of at a fixed spacing beside the body
  // jump takeoff: the feet push off with a small puff of dust and the body stretches upward for a moment, so a jump has a launch instead of just floating up
  if (M.wasG && !gr && (f.vy || 0) > 2.5 && f.alive && !(f.dodgeT > 0) && !(f.flinch > 0) && !(f.launched > 0)) { feetPair(f, 0); f.stretchT = .2; if (!REPLAY) { const pp = f.pos.clone().setY((f.floor || 0) + .08), n = FXK < .6 ? 4 : 8; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; dust.emit(pp.clone(), new V3(Math.cos(a) * 1.3, R(.1, .4), Math.sin(a) * 1.3).addScaledVector(new V3(-vx, 0, -vz), .08), COL.dirt2, R(.2, .34), R(.3, .42), 0, .6, 1); } if ((MAPK === 'sea' || WX === 'storm') && (f.floor || 0) < .1) { const n2 = FXK < .6 ? 6 : 12; for (let i = 0; i < n2; i++) { const a = Math.random() * Math.PI * 2; dust.emit(pp.clone().add(new V3(Math.cos(a) * .2, 0, Math.sin(a) * .2)), new V3(Math.cos(a) * R(.5, 1.2) - vx * .1, R(2, 3.4), Math.sin(a) * R(.5, 1.2) - vz * .1), C(i % 3 ? 0xa9cfe3 : 0xe6f4fb), R(.05, .09), R(.4, .55), 10, .85, -.2); } ripple(pp, .6, .7, .5); } /* on the flooded floor and in storms the push-off kicks up a splash of drops and a ring on the water */ } }
  // stepping up onto a knee-high ledge: the body glides up onto it with a small forward lean instead of snapping up, and the leading foot scuffs grit off the edge
  { const fl = f.floor || 0, dF = fl - (M.flP ?? fl);
    if (gr && dF > .2 && dF < .6 && f.alive && M.air < .15) { M.suO = (M.suO || 0) - dF; M.suT = .26; M._suId = (M._suId || 0) + 1; if (!REPLAY) { const fx2 = Math.sin(f.yaw), fz2 = Math.cos(f.yaw); for (let i = 0; i < (FXK < .6 ? 3 : 6); i++) dust.emit(f.pos.clone().setY(fl + .06).add(new V3(fx2 * .35, 0, fz2 * .35)).add(rv(.22, 0)), new V3(R(-.7, .7), R(.5, 1.2), R(-.7, .7)), COL.dirt2, R(.22, .42), .4, 6, .6, 1); } }
    if (M.wasG && !gr) M.y0 = f.pos.y; M.flP = fl; }
  // running across a rubble heap or a slab of broken paving: loose pebbles skitter out from under the feet
  if (gr && f.alive && !REPLAY && speed > 4 && (f.floor || 0) > .05 && (f.floor || 0) < .95 && Math.random() < (FXK < .6 ? .25 : .55) * Math.min(1, speed / 8)) { const sb2 = styleBones(f.body), ft = Math.random() < .5 ? sb2.lFoot : sb2.rFoot; if (ft) { const fp = ft.getWorldPosition(_cp3).setY((f.floor || 0) + .05); dust.emit(fp, new V3(R(-1.6, 1.6) - f.hv.x * .1, R(1.2, 2.6), R(-1.6, 1.6) - f.hv.z * .1), COL.pebble || (COL.pebble = new THREE.Color(0x7a6a58)), R(.06, .11), R(.28, .36), 14, 1, 0); } }
  if (M.suO < -.002) { g.position.y += M.suO; M.suO *= Math.exp(-16 * dt); } else M.suO = 0;
  if (M.suT > 0) { M.suT -= dt; const ph = Math.sin(Math.max(0, M.suT) / .26 * Math.PI); g.rotation.x += ph * .12; }
  M.wasG = gr;
  // flips and rolls turn around the body's middle, not the feet
  const spin = (th, cy, ty) => { g.rotation.x += th; g.position.y += ty - cy * Math.cos(th); g.position.x -= fx * cy * Math.sin(th); g.position.z -= fz * cy * Math.sin(th); };
  if (f.flipT > 0) { f.flipT -= dt; const u = 1 - Math.max(0, f.flipT) / (f.flipM || .55), e = u * u * (3 - 2 * u); spin(-e * Math.PI * 2, .95, .95); }
  else if (f.rollT > 0) { f.rollT -= dt; const u = 1 - Math.max(0, f.rollT) / .42; spin(u * Math.PI * 2, .9, .9 - Math.sin(u * Math.PI) * .45); if (!REPLAY && gr && Math.random() < (FXK < .6 ? .45 : .85)) dust.emit(f.pos.clone().setY((f.floor || 0) + .08).add(rv(.25, 0)), new V3(-vx * .12, R(.3, .9), -vz * .12).add(rv(.4, 0)), COL.dirt2, R(.22, .38), R(.35, .5), 0, .6, 1); } // a landing roll leaves a trail of dust where the shoulders and back hit the ground
  /* no cartoon squash and stretch of the whole body on jumps and hard landings: the knees, hips and spine already carry the weight, so the fighter keeps their real proportions */
  f.stretchT = 0; f.squashT = 0; if (M.base) { g.scale.copy(M.base); M.base = null; }
  // afterimages on dashes, dodges, flips and fast traversal (desktop High graphics)
  if (GHOSTS_ON && f.alive && b.model && (f.dashT > 0 || f.dodgeT > 0 || f.flipT > 0 || (f.trav && speed > 11) || (f.haste > 0 && speed > 6 && f.grounded))) { f.ghostT = (f.ghostT || 0) - dt; if (f.ghostT <= 0) { f.ghostT = f.haste > 0 && !(f.dashT > 0 || f.dodgeT > 0 || f.flipT > 0) ? .1 : .055; spawnGhost(f); } }
}
// soaked: a wet fighter drips from the fingertips, the chin and the hem of the clothes; running, the drops are flung back off the hands
function wetDrip(f) {
  const b = f.body, sb = styleBones(b), k = Math.random(), src = k < .3 ? b.bones.lHand : k < .6 ? b.bones.rHand : k < .8 ? sb.neck : null; const p = new V3();
  if (src) { src.getWorldPosition(p); if (src === sb.neck) { p.y += .1; p.x += Math.sin(b.g.rotation.y) * .1; p.z += Math.cos(b.g.rotation.y) * .1; } } else p.set(f.pos.x + R(-.22, .22), (f.floor || 0) + R(.55, .75), f.pos.z + R(-.22, .22));
  const sp = Math.hypot(f.hv.x, f.hv.z), fl = sp > 3 && src && src !== sb.neck ? R(.15, .3) : 0;
  const v = new V3(f.hv.x * (.7 - fl * 2) + R(-.12, .12), fl ? R(.4, 1.2) : R(-.2, 0), f.hv.z * (.7 - fl * 2) + R(-.12, .12));
  dust.emit(p, v, C(0x8fb8d6), R(.045, .07), R(.45, .6), 9, .85, -.3);
  if ((MAPK === 'sea' || WX === 'storm') && (f.floor || 0) < .1 && Math.random() < .25) ripple(new V3(p.x + f.hv.x * .3, (f.floor || 0) + .03, p.z + f.hv.z * .3), .12, .4, .35);
}
// a fire fighter caught in rain, sea spray or a soaking steams: wisps rise off the head and shoulders, thicker while soaked and after a run, and stream back on the move
function fireSteam(f) {
  const b = f.body, sb = styleBones(b), src = Math.random() < .4 ? sb.neck : Math.random() < .5 ? sb.lArm : sb.rArm; if (!src) return; const p = src.getWorldPosition(new V3()); if (src === sb.neck) p.y += .14;
  dust.emit(p.add(rv(.08, .05)), new V3(f.hv.x * .35 + R(-.15, .15), R(.6, 1.2), f.hv.z * .35 + R(-.15, .15)), C(0xe2e7ec), R(.16, .28), R(.8, 1.3), -.5, f.wetT > 0 ? .4 : .28, 1.3);
}
// a lightning fighter in a storm crackles: little blue-white sparks snap off the hands, shoulders and heels, hardly at all standing still and fast on a sprint
function stormStatic(f) {
  const b = f.body, sb = styleBones(b), B = b.bones, r = Math.random(), src = r < .25 ? B.lHand : r < .5 ? B.rHand : r < .65 ? sb.lArm : r < .8 ? sb.rArm : r < .9 ? sb.lFoot : sb.rFoot; if (!src) return; const p = src.getWorldPosition(new V3()), n = FXK < .6 ? 2 : 4;
  const d = new V3(R(-1, 1), R(-.4, 1), R(-1, 1)).normalize(), q = p.clone(); for (let i = 0; i < n + 3; i++) { q.addScaledVector(d, .05).add(rv(.03, .03)); glow.emit(q.clone(), new V3(f.hv.x * .5, R(0, .5), f.hv.z * .5), C(i % 2 ? 0x9fd4ff : 0xf0f8ff), R(.07, .12), R(.1, .18), 0, 1); } /* a little forked arc a hand's width long */
}
// on the flooded floor and in storms a landing, a knock-down or a slam throws up a crown of water: a ring of drops leaping out and up, and a wide ring on the water
function waterCrown(p, sp) { const n = FXK < .6 ? 10 : 22; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R(-.15, .15), v = R(.7, 1.2) * (1.2 + sp * .5); dust.emit(new V3(p.x + Math.cos(a) * .35, .06, p.z + Math.sin(a) * .35), new V3(Math.cos(a) * v, R(2.2, 3.6) + sp * .3, Math.sin(a) * v), C(i % 3 ? 0xa9cfe3 : 0xe6f4fb), R(.06, .11), R(.45, .65), 10, .85, -.2); } ripple(p, .9 + sp * .25, .8, .55); }
// a landing, knock-down or slam also throws up what the arena floor is made of: sparks off the metal floor, embers and ash in the fire realm, a glitter of snow on ice, loose leaves in the forest, grains of sand in the desert
function groundKick(p, sp) { const n = Math.round((FXK < .6 ? 4 : 9) * Math.min(1.6, .6 + sp * .25)), y = Math.max(0, p.y) + .08;
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = R(.6, 1.2) * (1 + sp * .4), o = new V3(p.x + Math.cos(a) * .3, y, p.z + Math.sin(a) * .3);
    if (MAPK === 'metal') glow.emit(o, new V3(Math.cos(a) * v * 2, R(1.5, 3.5), Math.sin(a) * v * 2), i % 2 ? COL.fire2 : COL.bolt, R(.03, .06), R(.25, .45), 14);
    else if (MAPK === 'fire') { if (i % 2) glow.emit(o, new V3(Math.cos(a) * v * .6, R(1.2, 2.8), Math.sin(a) * v * .6), COL.ember, R(.05, .09), R(.6, 1), -.6); else dust.emit(o, new V3(Math.cos(a) * v, R(.4, 1), Math.sin(a) * v), C(0x3a3230), R(.25, .4), R(.6, .9), -.2, .45, 1.2); }
    else if (MAPK === 'water' || MAPK === 'thor') glow.emit(o, new V3(Math.cos(a) * v, R(1, 2.2), Math.sin(a) * v), C(0xeaf6ff), R(.04, .08), R(.5, .8), 3, .8);
    else if (MAPK === 'plant') { if (i % 3 === 0) dust.emit(o.setY(y + .1), new V3(Math.cos(a) * v * .7, R(1.4, 2.6), Math.sin(a) * v * .7), C(Math.random() < .5 ? 0x6f8f3a : 0x9a8a3a), R(.09, .14), R(1.2, 1.8), 1.4, .95); }
    else if (MAPK === 'sand') dust.emit(o, new V3(Math.cos(a) * v * 1.4, R(1.2, 2.4), Math.sin(a) * v * 1.4), C(0xd9b678), R(.05, .08), R(.4, .6), 9, .9); } }
function dustRing(p, n, sp) { if (p.y < 1) tuftPush(p, .9 + sp * .55, 5 + sp * 5); if ((MAPK === 'sea' || WX === 'storm') && p.y < .2 && !REPLAY) waterCrown(p, sp); if (p.y < 1 && !REPLAY) groundKick(p, sp); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; dust.emit(p.clone().setY(Math.max(0, p.y) + .12), new V3(Math.cos(a) * sp, R(.2, .6), Math.sin(a) * sp), COL.dirt2, R(.3, .55), .45, 0, .6, 1); } }
const GHOSTS_ON = HI && !MOBILE, ghostLive = [];
function spawnGhost(f) {
  const b = f.body;
  if (!b.ghosts) {
    b.ghosts = []; const col = (ELS[f.el] ? ghostCol(f.el) : new THREE.Color(1, 1, 1)).convertSRGBToLinear().multiplyScalar(1.5); /* afterimages glow in a rich tint of the element instead of a near-white that stacked into a glare on dashes, most of all for pale Air and Light */
    for (let i = 0; i < 5; i++) {
      const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const r = THREE.SkeletonUtils.clone(b.root); const bones = [];
      r.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = false; o.frustumCulled = false; } if (o.isBone) bones.push(o); });
      const h = new THREE.Group(); h.rotation.order = 'YXZ'; h.add(r); h.visible = false; scene.add(h);
      b.ghosts.push({ h, r, m, bones, t: 0 });
    }
    b.srcBones = []; b.root.traverse(o => { if (o.isBone) b.srcBones.push(o); });
  }
  const gh = b.ghosts.find(x => x.t <= 0) || b.ghosts[0];
  gh.h.position.copy(b.g.position); gh.h.rotation.copy(b.g.rotation); gh.h.scale.copy(b.g.scale);
  gh.r.rotation.copy(b.root.rotation); gh.r.scale.copy(b.root.scale);
  for (let i = 0; i < gh.bones.length && i < b.srcBones.length; i++) { const s = b.srcBones[i], d = gh.bones[i]; d.position.copy(s.position); d.quaternion.copy(s.quaternion); d.scale.copy(s.scale); }
  gh.t = .28; gh.h.visible = true; gh.m.opacity = .35; if (!ghostLive.includes(gh)) ghostLive.push(gh);
}
function ghostTick(dt) { for (let i = ghostLive.length - 1; i >= 0; i--) { const g = ghostLive[i]; g.t -= dt; g.m.opacity = Math.max(0, g.t / .28) * .35; if (g.t <= 0) { g.h.visible = false; ghostLive.splice(i, 1); } } }
const WALL_FX = { metal: 'metal', water: 'frost', poseidon: 'frost', thor: 'wood', plant: 'leaf', sand: 'sand', sea: 'sand' };
// running close along a wall: the near hand reaches out and trails its fingers over the stone, scraping off a thin stream of grit
const _wbN = new V3(), _wbD = new V3();
function wallBrush(f, b, dt, busy) {
  let want = 0; const sp = f.hv ? Math.hypot(f.hv.x, f.hv.z) : 0;
  if (!busy && f.grounded && f.alive && sp > 4.5 && !(f.dodgeT > 0) && !(f.slideT > 0) && !(f.pivotT > 0) && !(f.knockT > 0) && !(f.flinch > 0)) { let best = .95;
    for (const w of walls) { if (w.h < 1.4 || w.mat === 'air' || w.low || f.pos.y > w.h - .5) continue; const c = Math.cos(w.yaw), s = Math.sin(w.yaw), dx = f.pos.x - w.p.x, dz = f.pos.z - w.p.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) > w.w / 2 - .25) continue;
      const gap = Math.abs(lz) - w.d / 2, sg = Math.sign(lz) || 1, par = Math.abs((f.hv.x * s + f.hv.z * c) * sg) / sp; if (gap > .3 && gap < best && par < .45) { best = gap; f._wbN = (f._wbN || new V3()).set(s * sg, 0, c * sg); want = 1; } } }
  f._wbK = (f._wbK || 0) + (want - (f._wbK || 0)) * (1 - Math.exp(-(want ? 10 : 7) * dt)); if (f._wbK < .03 || !f._wbN) return;
  const B = b.bones; b.g.updateMatrixWorld(true); const q = b.g.getWorldQuaternion(_sq3), sd = _cp2.set(1, 0, 0).applyQuaternion(q), fw = _cp1.set(0, 0, 1).applyQuaternion(q), toW = _wbN.copy(f._wbN).negate(), lft = sd.dot(toW) > 0;
  const arm = lft ? B.lArm : B.rArm, fore = lft ? B.lFore : B.rFore, hand = lft ? B.lHand : B.rHand; if (!arm || !fore) return;
  const dir = _wbD.copy(toW).multiplyScalar(.85).addScaledVector(fw, -.25).add(_cp3.set(0, -.3, 0)).normalize();
  BONE_W = .8 * f._wbK; pointBone(arm, fore, dir); pointBone(fore, hand, dir); BONE_W = 1;
  if (hand && !REPLAY && f._wbK > .6 && PR(FXK < .6 ? .3 : .75)) { const hp = hand.getWorldPosition(_cp4); dust.emit(hp.clone().addScaledVector(toW, .08), new V3(R(-.3, .3) - f.hv.x * .08, R(-.1, .4), R(-.3, .3) - f.hv.z * .08), COL.dirt2, R(.1, .22), R(.25, .4), 5, .5, 1); }
}
// dodging leaves a fading afterimage: a ghost outline of the body traced in the element's light where the fighter just stood
/* the dash afterimage, sprint-stride sparks, travel burst and perfect-dodge swirl keep a clear tint of the element; very pale elements like Air are pulled down to a sky-blue so the stacked glow reads as a silhouette instead of a white glare */
function ghostCol(el) { const c = new THREE.Color(ELS[el].col).lerp(new THREE.Color(1, 1, 1), .35), hs = {}; c.getHSL(hs); if (hs.l > .8) c.setHSL(hs.h, Math.max(hs.s, .6), .7); return c; }
function ghostTrace(f) {
  if (REPLAY || !f.body || !f.body.bones || !ELS[f.el]) return; const sb = styleBones(f.body), B = f.body.bones; f.body.g.updateMatrixWorld(true);
  const col = ghostCol(f.el), pairs = [[sb.hips, sb.sp2], [sb.sp2, sb.neck], [B.lArm, B.lFore], [B.lFore, B.lHand], [B.rArm, B.rFore], [B.rFore, B.rHand], [sb.lUp, sb.lLeg], [sb.lLeg, sb.lFoot], [sb.rUp, sb.rLeg], [sb.rLeg, sb.rFoot]], n = FXK < .6 ? 2 : 4, a = _cp3, c = _cp4;
  for (const [p, q] of pairs) { if (!p || !q) continue; p.getWorldPosition(a); q.getWorldPosition(c); for (let i = 0; i <= n; i++) glow.emit(a.clone().lerp(c, i / n), rv(.15, .1), col, R(.09, .13), R(.3, .42), 0); }
  if (sb.neck) { sb.neck.getWorldPosition(a); glow.emit(a.clone().add(new V3(0, .18, 0)), rv(.1, .1), col, .22, .38, 0); }
  // and a touch of the element itself: embers, droplets, grit, sparks, wind, leaves, smoke or glints shed off the outline
  const el = f.el, h = (sb.hips || f.body.g).getWorldPosition(a), nk = FXK < .6 ? 5 : 10;
  for (let k = 0; k < nk; k++) { const p = h.clone().add(rv(.35, .5)), r = Math.random();
    if (el === 'fire') glow.emit(p, new V3(R(-.6, .6), R(1.5, 3), R(-.6, .6)), COL.ember, R(.05, .09), R(.4, .6), -2);
    else if (el === 'water' || el === 'sea' || el === 'poseidon') glow.emit(p, new V3(R(-1.5, 1.5), R(1, 2.5), R(-1.5, 1.5)), COL.foam, R(.05, .08), R(.4, .55), 14);
    else if (el === 'earth' || el === 'sand' || el === 'metal') dust.emit(p, new V3(R(-1, 1), R(.5, 1.5), R(-1, 1)), el === 'metal' ? COL.ice2 : COL.stone, R(.08, .14), R(.4, .6), 16, .9, 0);
    else if (el === 'lightning' || el === 'zeus' || el === 'thor') glow.emit(p, rv(4, 3), r < .5 ? COL.bolt : COL.bolt2, R(.04, .07), R(.12, .22), 0);
    else if (el === 'air') { const an = k / nk * Math.PI * 2; glow.emit(h.clone().add(new V3(Math.cos(an) * .4, R(.2, 1.2) - .3, Math.sin(an) * .4)), new V3(-Math.sin(an) * 3, R(.5, 1.2), Math.cos(an) * 3), COL.air, R(.06, .1), R(.3, .45), 0); }
    else if (el === 'plant') dust.emit(p, new V3(R(-1, 1), R(.3, 1.2), R(-1, 1)), r < .5 ? COL.leaf || col : col, R(.1, .16), R(.6, .9), 3, .9, 0);
    else if (el === 'shadow') dust.emit(p, new V3(R(-.4, .4), R(.6, 1.4), R(-.4, .4)), COL.smoke, R(.3, .5), R(.5, .8), -1, .55, 1.5);
    else glow.emit(p, rv(.6, .6), col, R(.05, .09), R(.3, .5), 0); }
}
function footPuff(f, n, st = 1) {
  const sb = styleBones(f.body), ft = n % 2 ? sb.lFoot : sb.rFoot; if (!ft) return;
  const p = ft.getWorldPosition(_cp3).setY((f.floor || 0) + .06), bv = _cp4.set(-Math.sin(f.yaw), 0, -Math.cos(f.yaw)), c = f.trav && (f.el === 'fire' || f.el === 'zeus' || f.el === 'thor') ? null : COL.dirt2;
  const k = Math.max(1, Math.round((FXK < .6 ? 2 : 4) * st)); for (let i = 0; i < k; i++) dust.emit(p.clone().add(rv(.12, 0)), bv.clone().multiplyScalar(R(1, 2.4) * (.5 + st * .5)).add(new V3(R(-.5, .5), R(.4, 1.1) * (.5 + st * .5), R(-.5, .5))), c || COL.dirt2, R(.18, .32) * (.6 + st * .4), R(.3, .45), 0, .6, 1);
  if (st >= 1 && !f.trav && ELS[f.el] && Math.random() < (FXK < .6 ? .5 : 1)) { if (f._stE !== f.el) { f._stE = f.el; f._stC = ghostCol(f.el).multiplyScalar(1.2); } for (let i = 0; i < (FXK < .6 ? 2 : 3); i++) glow.emit(p.clone().add(rv(.1, .04)), new V3(R(-.6, .6), R(1.2, 2.6), R(-.6, .6)).addScaledVector(bv, R(.5, 1.2)), f._stC, R(.09, .15), R(.35, .55), 4); } // sprint steps flick up a few sparks in the fighter's own element colour
  if (MAPK === 'water' && !REPLAY && Math.random() < .7) for (let i = 0; i < (FXK < .6 ? 2 : 4); i++) glow.emit(p.clone().add(rv(.15, .02)), new V3(R(-.8, .8), R(.4, 1.2), R(-.8, .8)), COL.ice || C(0xcfeeff), R(.03, .06), R(.25, .45), 6); // on the frozen lagoon each step chips off a glitter of frost
  if (MAPK === 'fire' && !REPLAY && Math.random() < .5) glow.emit(p.clone().add(rv(.1, 0)), new V3(R(-.5, .5), R(1, 2.2), R(-.5, .5)), COL.ember, R(.04, .07), R(.3, .5), -1); // the caldera floor is hot: steps kick up a stray ember
  if ((MAPK === 'sea' || WX === 'storm') && !REPLAY && Math.random() < .6) for (let i = 0; i < (FXK < .6 ? 2 : 4); i++) glow.emit(p.clone().add(rv(.08, 0)), new V3(R(-1, 1), R(1.5, 3), R(-1, 1)), COL.foam, R(.04, .07), R(.3, .45), 14); // on the flooded temple floor each step splashes droplets
}
