// Two-player combo attacks
// Team combos: two teammates with different elements hit the same enemy within 1.6s.
const TCOMBO = {
  'air+fire': { n: 'Firestorm', col: 0xff7a2a, dmg: 8, shape: 'fire', z: { rad: 3.6, t: 3, dps: 6, burn: 1, swirl: 1 } },
  'earth+water': { n: 'Mud pit', col: 0x7a5530, dmg: 6, shape: 'rock', z: { rad: 4.2, t: 4, slow: 1, mud: 1 } },
  'lightning+water': { n: 'Electrocute', col: 0xfff3a0, dmg: 14, shape: 'bolt', fx: 'shock', thunder: 1 },
  'fire+plant': { n: 'Wildfire', col: 0xff9a2a, dmg: 6, shape: 'fire', z: { rad: 3.6, t: 3, dps: 7, burn: 1 } },
  'air+sand': { n: 'Dust devil', col: 0xd8b070, dmg: 7, shape: 'sand', z: { rad: 3.8, t: 3, dps: 3, slow: 1, swirl: 1 } },
  'light+shadow': { n: 'Twilight', col: 0xb89aff, dmg: 12, shape: 'light', fx: 'blind' },
  'lightning+metal': { n: 'Overcharge', col: 0xffe14a, dmg: 14, shape: 'bolt', fx: 'shock', thunder: 1 },
  'earth+plant': { n: 'Thornfield', col: 0x5ed16a, dmg: 6, shape: 'rock', z: { rad: 4, t: 3.5, dps: 4, slow: 1 } },
  'fire+metal': { n: 'Molten slag', col: 0xff6a2b, dmg: 10, shape: 'fire', fx: 'burn' },
  'sand+water': { n: 'Quickmud', col: 0x9a7a4a, dmg: 6, shape: 'sand', z: { rad: 4, t: 4, slow: 1, mud: 1 } },
  'air+water': { n: 'Hailstorm', col: 0xbfeaff, dmg: 10, shape: 'ice', fx: 'freeze' }
};
const TCOMBO_ANY = { n: 'Element combo', col: 0xffffff, dmg: 8 };
function teamComboCheck(v, src) {
  const now = GT.value, lh = v.lastHit;
  v.lastHit = { o: src, t: now };
  if (!lh || lh.o === src || lh.o.team !== src.team || now - lh.t > 1.6 || (v.comboCd || 0) > now || tp(lh.o.el) === tp(src.el) || tut) return null;
  v.comboCd = now + 3;
  const key = [tp(lh.o.el), tp(src.el)].sort().join('+'), c = TCOMBO[key] || TCOMBO_ANY;
  const p = v.pos.clone().add(new V3(0, 1.2, 0));
  popNum(p.clone().setY(p.y + 2), c.n + '!', '#' + new THREE.Color(c.col).getHexString());
  feed(`${lh.o.name} + ${src.name}: ${c.n}`);
  shock(v.pos.clone().setY(.08), c.col, 4.5, .5); burst(p, c.shape || srcShape(src), 22); burst(p, srcShape(lh.o), 12);
  if (c.thunder) sfxThunder(v.pos, .6);
  if (src.kind === 'local' || lh.o.kind === 'local') { STATS.combos = (STATS.combos || 0) + 1; dailyEvent('combo'); }
  if (c.z) addZone({ kind: 'combo', p: v.pos.clone().setY(0), rad: c.z.rad, t: c.z.t, team: src.team, o: src, col: c.col, dps: c.z.dps || 0, burn: c.z.burn, slow: c.z.slow, mud: c.z.mud, swirl: c.z.swirl });
  return { dmg: c.dmg, a: { fx: c.fx, tcombo: 1, root: c.fx === 'freeze' ? 1 : 0 } };
}
