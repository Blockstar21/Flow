// Ability types added with the later elements
function newKinds(o, a, flat, o2, aim, replay) {
  switch (a.k) {
    case 'vanish': o.vanish = a.dur; for (let k = 0; k < 30; k++) dust.emit(o.pos.clone().add(rv(.6, 1)), rv(2, 1), COL.shade, R(.4, .8), .6, 0, .7, 2); return true;
    case 'aegis': for (const f of fighters) if (f.team === o.team && f.alive && f.pos.distanceTo(o.pos) < a.rad) { if (f.auth) { f.armor = a.dur; f.armorA = { red: a.red, vis: 'light' }; } burst(f.pos.clone().add(new V3(0, 1, 0)), 'light', 12); } shock(o.pos.clone().setY(.08), 0xfff2a0, a.rad, .5); return true;
    case 'quicksand': { const p = o.pos.clone().addScaledVector(flat, Math.min(a.range, 10)); const d = Math.hypot(p.x, p.z); if (d > ARENA - 2) p.multiplyScalar((ARENA - 2) / d); p.y = 0; addZone({ kind: 'sand', p, rad: a.rad, t: a.dur, team: o.team, o, dps: a.dps, col: 0xa8803a }); burst(p.clone().setY(.3), 'sand', 20); return true; }
    case 'sandstorm': o.vanish = a.dur; addZone({ kind: 'storm', p: o.pos.clone(), follow: o, rad: a.rad, t: a.dur, team: o.team, o, col: 0xc8a060 }); return true;
  }
  return false;
}
