// How bots decide what to do
// ---------- Bot brain ----------
function brain(f, dt) {
  f.botHop = (f.botHop || 0) - dt; f._bsT = (f._bsT || 0) - dt;
  if (f.dummy) { if (f.pwalk) { const t = GT.value * .6; f.mv.set(Math.cos(t), 0, Math.sin(t * 1.3)).normalize(); if (Math.hypot(f.pos.x, f.pos.z) > 14) f.mv.set(-f.pos.x, 0, -f.pos.z).normalize(); f.yaw = Math.atan2(f.mv.x, f.mv.z); } else f.mv.set(0, 0, 0); return; }
  f.think -= dt; f.botCd -= dt;
  if (f.think <= 0) {
    f.think = diff === 0 ? R(.7, 1.3) : R(.35, .9);
    let best = null, bd = 1e9;
    for (const o of fighters) if (o.team !== f.team && o.alive && !(o.vanish > 0 && o.pos.distanceTo(f.pos) > 3)) { const d = o.pos.distanceTo(f.pos) + (o.kind !== 'bot' && diff === 2 ? -3 : 0) - (typeMult(f.el, o.el) > 1 ? 5 : 0); if (d < bd) { bd = d; best = o; } }
    f.target = best;
    if (Math.random() < .35) f.strafe *= -1;
    f.want = f.el === 'fire' ? R(7, 13) : R(11, 19);
  }
  const t = f.target;
  if (!t || !t.alive || state !== 'play') { f.mv.set(0, 0, 0); return; }
  const to = new V3(t.pos.x - f.pos.x, 0, t.pos.z - f.pos.z), d = to.length(); to.normalize();
  const perp = new V3(-to.z, 0, to.x);
  const radial = d > f.want + 2 ? 1 : d < f.want - 2 ? -1 : 0;
  f.mv.copy(to).multiplyScalar(radial).addScaledVector(perp, f.strafe * .85);
  f._losT = (f._losT || 0) - dt; if (f._losT <= 0) { f._losT = .25; f._los = losBlocked(f.pos, t.pos); } if (f._los) f.mv.copy(to).addScaledVector(perp, f.strafe * .3); // no clear shot past a wall: close in and work round it instead of shooting the stone
  if (Math.hypot(f.pos.x, f.pos.z) > ARENA - 4) f.mv.addScaledVector(f.pos.clone().setY(0).normalize(), -1.5);
  botSteer(f, to);
  if (f.mv.lengthSq() > 1) f.mv.normalize();
  if (f.castT <= 0) f.yaw = Math.atan2(to.x, to.z);
  if (f.botCd > 0 || f.blind > 0) return;
  const th = threat(f), E = f.E, rate = [.28, .55, 1][diff];
  if (th && diff === 2 && f.dodgeCd > 0 && f.botBlock <= 0 && f.flow > 30 && Math.random() < .3) { f.botBlock = .5; f.blockStart = GT.value - .3; return; }
  if (th && diff > 0 && f.dodgeCd <= 0 && Math.random() < .25 * rate) { f.dodge(perp.clone().multiplyScalar(f.strafe)); f.botCd = R(.4, .8); return; }
  if (f.aura >= 100) { const u = E.ab[4]; const near = u.k === 'quake' ? d < u.rad * .8 : d < 22; if (near && f.cast(4, u.k === 'quake' ? to : to.clone().add(new V3(0, 0, 0)))) { f.botCd = R(.5, 1); return; } }
  if (diff > 0 && f.aura >= 55 && f.aura < 100 && d < 26 && Math.random() < .25 && f.cast(6, to)) { f.botCd = R(.6, 1.1); return; }
  if (diff > 0 && d < 2.5 && t.blocking && f.cd[13] <= 0 && f.flow > 20 && Math.random() < dt * 4 * rate) { f.cast(13, t.pos.clone().sub(f.pos).setY(0).normalize()); f.botCd = R(.5, .9); return; }
  if (diff > 0 && d < 24 && f.cd[7] <= 0 && f.flow > 50 && Math.random() < dt * 1.5 * rate) { const lead0 = t.pos.clone().add(new V3(0, 1, 0)).sub(f.pos.clone().add(new V3(0, 1.4, 0))).normalize(); if (f.cast(7, lead0)) { f.botCd = R(.5, 1); return; } }
  for (const i of [3, 2, 1, 0]) {
    const a = E.ab[i]; if (f.cd[i] > 0 || f.flow < a.c + 5) continue;
    let use = false, aim;
    const lead = t.pos.clone().addScaledVector(t.v, Math.min(1.2, d / (a.spd || 40))).add(new V3(0, 1, 0));
    const err = [.18, .1, .035][diff] * d;
    lead.x += R(-err, err); lead.z += R(-err, err);
    const shoot = lead.sub(f.pos.clone().add(new V3(0, 1.4, 0))).normalize();
    if (a.k === 'proj') { use = d < a.spd * (a.life || 2.2) * .7 && Math.random() < dt * 24 * rate; aim = shoot; }
    else if (a.k === 'stream') { use = d < 10 && Math.random() < rate * .4; aim = shoot; }
    else if (a.k === 'lash') { use = d < a.range * .9 && Math.random() < dt * 20 * rate; aim = to; }
    else if (a.k === 'whip') { use = d > 6 && d < a.range * .9 && Math.random() < rate * .25; aim = shoot; }
    else if (a.k === 'spread') { use = d < a.spd * a.life * .9 && Math.random() < rate * .3; aim = shoot; }
    else if (a.k === 'wall') { use = (th && Math.random() < .5 * rate) || (d < 22 && Math.random() < dt * 2); aim = to; }
    else if (a.k === 'armor') { use = (f.hp < 75 && d < 14 && Math.random() < .3 * rate) || (a.aura && d < 4); aim = to; }
    else if (a.k === 'dash' || a.k === 'leap') { if (th && Math.random() < .5 * rate) { use = true; aim = perp.clone().multiplyScalar(f.strafe); } else if (d > 26 && Math.random() < .2) { use = true; aim = to; } }
    else if (a.k === 'vanish' || a.k === 'sandstorm') { use = d < 14 && Math.random() < (th ? .5 : .1) * rate; aim = to; }
    else if (a.k === 'aegis') { use = (th || f.hp < 70) && Math.random() < .4 * rate; aim = to; }
    else if (a.k === 'quicksand') { use = d < 16 && Math.random() < .3 * rate; aim = to; }
    else if (a.k === 'blink') { use = d > 6 && d < 18 && Math.random() < .15 * rate; aim = to; }
    else if (a.k === 'burrow') { use = (th && Math.random() < .35 * rate) || (d < 6 && Math.random() < .3); aim = to; }
    if (use && f.cast(i, aim)) { f.botCd = R(.35, .9) / rate; break; }
  }
}
