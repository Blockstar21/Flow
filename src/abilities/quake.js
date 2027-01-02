// Ground-slam abilities
const QHEX = { metal: 0xcfd8e2, plant: 0x5ed16a, shadow: 0x6a4ad0, light: 0xfff2a0, sand: 0xe8c27a };
function quake(o, a) {
  if (a.bolts) for (let k = 0; k < a.bolts; k++) { const ang = k / a.bolts * 6.283 + R(-.3, .3), q = o.pos.clone().add(new V3(Math.cos(ang) * a.rad * .6, 0, Math.sin(ang) * a.rad * .6)); boltLine(q.clone().add(new V3(R(-2, 2), 26, R(-2, 2))), q, .25, 1.2); decal(q, 0x0c0a08, 1.1, 5, .6, false, 'scorch'); }
  const ice = a.vis === 'ice', qc = SHAPECOL[a.vis];
  if (a.heal) for (const f of fighters) if (f.team === o.team && f.alive && f.pos.distanceTo(o.pos) < a.rad + 4) { if (f.auth) f.hp = Math.min(100, f.hp + a.heal); popNum(f.pos.clone().add(new V3(0, 2.4, 0)), '+' + a.heal, '#7ef08a'); }
  if (qc) { if (a.ult) ultFx(o, a); shock(o.pos.clone().setY(.1), QHEX[a.vis], a.rad, .7); flashAt(o.pos.clone().setY(2), QHEX[a.vis], a.vis === 'light' ? 9 : 4, .6, a.rad * 2); shakeAt(o.pos, 1, a.rad * 3); for (let k = 0; k < 90; k++) { const ang = k / 90 * Math.PI * 2, p = new V3(o.pos.x + Math.cos(ang) * 1.5, .3, o.pos.z + Math.sin(ang) * 1.5), v = new V3(Math.cos(ang) * a.rad * 2.2, R(1, 5), Math.sin(ang) * a.rad * 2.2); (a.vis === 'light' || a.vis === 'shadow' ? glow : dust).emit(p, v, COL[qc[k % 2]], R(.4, .9), .6, a.vis === 'light' || a.vis === 'shadow' ? 0 : 10, .9, 1); }
    for (const f of fighters) if (f.team !== o.team && f.alive && f.pos.distanceTo(o.pos) < a.rad) { const d = f.pos.clone().sub(o.pos).setY(0).normalize(); f.hurt(a.dmg, d, a.kb, o, a); if (f.auth && !a.root) f.vy = Math.max(f.vy, 6); }
    return; }
  if (a.ult) ultFx(o, a);
  shock(o.pos.clone().setY(.1), ice ? 0x9fe4ff : 0xd8a868, a.rad, .7); shock(o.pos.clone().setY(.1), ice ? 0xffffff : 0xffd8a0, a.rad * .6, .5); shakeAt(o.pos, 1, a.rad * 3); flashAt(o.pos.clone().setY(2), ice ? 0x9fe4ff : 0xffb060, 5, .6, a.rad * 2);
  for (let k = 0; k < 90; k++) {
    const ang = k / 90 * Math.PI * 2, p = new V3(o.pos.x + Math.cos(ang) * 1.5, .3, o.pos.z + Math.sin(ang) * 1.5);
    const v = new V3(Math.cos(ang) * a.rad * 2.2, R(2, 6), Math.sin(ang) * a.rad * 2.2);
    if (ice) { glow.emit(p, v, COL.ice, R(.4, .8), .6, 4); dust.emit(p, v.clone().multiplyScalar(.8), COL.ice2, R(.3, .6), .7, 8); }
    else { dust.emit(p, v, k % 2 ? COL.dirt : COL.stone, R(.5, 1), .6, 18); dust.emit(p, v.clone().multiplyScalar(.6), COL.dirt2, R(1.5, 2.5), .9, 0, .6, 3); }
  }
  for (let k = 0; k < 12; k++) { const ang = R(0, 6.3), d = R(2, a.rad); const m = new THREE.Mesh(ice ? pGeo.ice : pGeo.rock, ice ? pMat.ice : pMat.rock); m.position.set(o.pos.x + Math.cos(ang) * d, 0, o.pos.z + Math.sin(ang) * d); if (ice) { m.rotation.set(-Math.PI / 2, 0, 0); m.scale.setScalar(R(1.5, 3)); } else m.scale.set(R(.6, 1), R(1.2, 2.2), R(.6, 1)); m.castShadow = true; scene.add(m); spikes.push({ m, t: 0, life: R(1, 1.6) }); }
  for (const f of fighters) if (f.team !== o.team && f.alive && f.pos.distanceTo(o.pos) < a.rad) { const d = f.pos.clone().sub(o.pos).setY(0).normalize(); f.hurt(a.dmg, d, a.kb, o, a); if (f.auth) f.vy = Math.max(f.vy, ice ? 4 : 12); }
}
function gust(o, s) {
  if (s.bolt) { boltLine(o.pos.clone().add(new V3(R(-2, 2), 26, R(-2, 2))), o.pos.clone(), .3, 1.2); shock(o.pos.clone().setY(.08), 0x9fd8ff, s.rad, .45); decal(o.pos, 0x0c0a08, 1.6, 6, .65, false, 'scorch'); decal(o.pos, 0x8fd8ff, 1.8, 1, 1, true, 'crack'); shakeAt(o.pos, .6, 14); }
  for (let k = 0; k < 40; k++) { const ang = k / 40 * 6.283; dust.emit(new V3(o.pos.x, .4, o.pos.z), new V3(Math.cos(ang) * 14, 1, Math.sin(ang) * 14), COL.air, R(.5, 1), .45, 0, .7, 3); }
  for (const f of fighters) if (f.team !== o.team && f.alive && f.pos.distanceTo(o.pos) < s.rad) f.hurt(s.dmg, f.pos.clone().sub(o.pos).setY(0).normalize(), s.kb, o, s);
}
