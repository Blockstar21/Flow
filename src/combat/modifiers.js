// Attacks that change with momentum, direction or height
// mods bits: 1 momentum, 2 launcher (pull back), 4 sweep (push sideways), 8 air strike
const MODC = new Map();
function attackMods(f, i, aim) {
  if (!(i === 0 || i === 7 || i === 8)) return 0;
  let m = (i === 7 || i === 8) ? (f.nextMods || 0) : 0;
  if (f.sprint || f.slideT > 0 || f.vy < -7 || f.dashT > 0) m |= 1;
  const mv = f.mv, l = Math.hypot(mv.x, mv.z);
  if (l > .5 && i !== 8) { const ax = aim.x, az = aim.z, al = Math.hypot(ax, az) || 1, d = (mv.x * ax + mv.z * az) / (l * al); if (d < -.55) m |= 2; else if (Math.abs(d) < .45) m |= 4; }
  if (!f.grounded && f.pos.y - (f.floor || 0) > 1.2) m |= 8;
  return m;
}
function modAb(a, m) {
  const k = a.n + '|' + m + '|' + (a.heavy ? 1 : 0) + (a.fin ? 1 : 0); if (MODC.has(k)) return MODC.get(k);
  const b = { ...a }; let dm = 1;
  if (m & 1) { dm *= 1.2; b.kb = (a.kb || 4) * 1.3; b.mom = 1; }
  if (m & 2) { dm *= .9; b.launch = 1; }
  if (m & 4) { dm *= .85; if (b.r) b.r = a.r * 1.5; if (b.arc) b.arc = a.arc * 1.4; b.sweep = 1; }
  if (m & 8) { dm *= 1.1; b.airS = 1; }
  if (m & 48) { const c2 = m & 32 ? 2 : 1; dm *= c2 === 2 ? 1.7 : 1.35; b.kb = (b.kb || 4) * (c2 === 2 ? 1.6 : 1.3); b.big = (a.big || 1.6) * (c2 === 2 ? 1.5 : 1.25); if (b.r) b.r *= c2 === 2 ? 1.35 : 1.15; b.charged = c2; }
  b.dmg = (a.dmg || 0) * dm; MODC.set(k, b); return b;
}
const MODNAME = m => [(m & 32) && 'Max charge', (m & 16) && 'Charged', (m & 1) && 'Momentum', (m & 2) && 'Launcher', (m & 4) && 'Sweep', (m & 8) && 'Air strike'].filter(Boolean).join(' + ');
