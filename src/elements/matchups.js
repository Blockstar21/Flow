// Which element beats which
// Type chart: each element is strong against the next one in this loop.
const BEATS = { water: 'fire', fire: 'air', air: 'earth', earth: 'water' };
const LOSES = { fire: 'water', air: 'fire', earth: 'air', water: 'earth' };
const tp = el => (ELS[el] && ELS[el].type) || el;
// Every type is strong against exactly 2 and weak against exactly 2 (balance pass).
const STRONG = { water: ['fire', 'sand'], fire: ['air', 'metal'], air: ['earth', 'light'], earth: ['water', 'lightning'], lightning: ['water', 'metal'], metal: ['light', 'shadow'], plant: ['earth', 'sand'], sand: ['fire', 'lightning'], shadow: ['plant', 'air'], light: ['shadow', 'plant'] };
const TNAME = { water: 'Water', fire: 'Fire', air: 'Air', earth: 'Earth', lightning: 'Lightning', metal: 'Metal', plant: 'Plant', sand: 'Sand', shadow: 'Shadow', light: 'Light' };
const typeMult = (atk, def) => (STRONG[tp(atk)] || []).includes(tp(def)) ? 1.5 : (STRONG[tp(def)] || []).includes(tp(atk)) ? .7 : 1;
const strongVs = el => (STRONG[tp(el)] || []).map(t => TNAME[t]).join(' & ');
const weakVs = el => Object.keys(STRONG).filter(t => STRONG[t].includes(tp(el))).map(t => TNAME[t]).join(' & ');
