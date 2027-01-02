// Aura specials: combos, heavies, escapes and ground pounds
const DODGE_COST = 8; // under half of the cheapest movement ability (20)
const COMBO = {
  earth: [{ n: 'Stone tower', d: 'Raises a rock pillar under you', k: 'tower', ac: 35, cd: 4, h: 6, life: 9, vis: 'earth' },
          { n: 'Mega boulder', d: 'A huge boulder that smashes everything near it', k: 'proj', ac: 25, cd: 1, shape: 'rock', big: 2.2, dmg: 22, spd: 30, r: 1.4, kb: 16, splash: 5, grav: 7, life: 2.5 }],
  fire:  [{ n: 'Magma tower', d: 'Raises a burning pillar under you', k: 'tower', ac: 35, cd: 4, h: 6, life: 9, vis: 'fire' },
          { n: 'Meteor', d: 'A giant fireball that explodes and burns', k: 'proj', ac: 25, cd: 1, shape: 'fire', big: 2.8, dmg: 22, spd: 34, r: 1.3, kb: 12, splash: 4.5, fx: 'burn', life: 2 }],
  air:   [{ n: 'Cloud tower', d: 'Lifts you up on a spinning cloud pillar', k: 'tower', ac: 35, cd: 4, h: 7, life: 9, vis: 'air' },
          { n: 'Sky blade', d: 'A huge slicing wave that passes through enemies', k: 'proj', ac: 25, cd: 1, shape: 'air', big: 3, dmg: 16, spd: 40, r: 1.8, kb: 18, pierce: 1, tick: 99, life: 1.4 }],
  water: [{ n: 'Ice tower', d: 'Freezes a crystal pillar under you', k: 'tower', ac: 35, cd: 4, h: 6, life: 9, vis: 'water' },
          { n: 'Glacier lance', d: 'A giant ice spear that freezes enemies in place', k: 'proj', ac: 25, cd: 1, shape: 'ice', big: 3, dmg: 20, spd: 44, r: 1.1, kb: 10, fx: 'freeze', root: 1.5, life: 1.6 }],
  zeus: [{ n: 'Storm tower', d: 'Raises a thundercloud pillar under you', k: 'tower', ac: 35, cd: 4, h: 7, life: 9, vis: 'zeus' },
         { n: 'Thunderbolt', d: 'A massive bolt that explodes and stuns everyone near it', k: 'proj', ac: 25, cd: 1, shape: 'bolt', big: 2.5, dmg: 22, spd: 80, r: 1.2, kb: 12, splash: 4.5, fx: 'shock', life: 1 }],
  poseidon: [{ n: 'Coral tower', d: 'Raises a coral pillar of the deep under you', k: 'tower', ac: 35, cd: 4, h: 6, life: 9, vis: 'poseidon' },
         { n: 'Leviathan', d: 'A giant sea beast that leaps out and crushes enemies', k: 'proj', ac: 25, cd: 1, shape: 'dolphin', big: 2.6, dmg: 22, spd: 30, r: 1.6, kb: 20, splash: 4.5, grav: 6, life: 2.2 }]
};
const HEAVY = {};
function heavyOf(el, fin) {
  const k = el + (fin ? ':F' : ':H');
  if (!HEAVY[k]) { const b = ELS[el].ab[0]; HEAVY[k] = { ...b, n: fin ? 'Combo finisher' : 'Heavy ' + b.n.toLowerCase(), c: Math.round(b.c * 1.8 + 4), cd: fin ? .5 : 1.1, dmg: b.dmg * (fin ? 2.6 : 2), kb: (b.kb || 4) * (fin ? 2.2 : 1.7) + 4, big: fin ? 2 : 1.6, r: b.r * 1.5, spd: b.spd * .85, heavy: 1, fin: fin ? 1 : 0, splash: fin ? Math.max(b.splash || 0, 3.5) : b.splash, range: b.range && b.range * (fin ? 1.5 : 1.35), arc: b.arc && b.arc * 1.2, pull: b.pull && b.pull * 1.4 }; }
  return HEAVY[k];
}
const ESC = {
  air: { n: 'Wind jump', d: 'A gust launches you high. Hold Jump to glide down', k: 'escape', c: 10, cd: 6, mode: 'air' },
  earth: { n: 'Rock lift', d: 'A rock pillar bursts up under you, lifting you and blocking shots', k: 'escape', c: 10, cd: 6, mode: 'earth' },
  fire: { n: 'Flame rocket', d: 'Rocket up and forward, leaving a burning trail', k: 'escape', c: 10, cd: 6, mode: 'fire' },
  water: { n: 'Puddle dive', d: 'Dive into a puddle, slide fast underwater, then pop up and splash enemies', k: 'escape', c: 10, cd: 6, mode: 'water', dmg: 6, rad: 3 }
};
ESC.zeus = { n: 'Sky flash', d: 'Flash through the air in a bolt of lightning, then glide down', k: 'escape', c: 10, cd: 6, mode: 'zeus' };
ESC.poseidon = { n: 'Geyser dive', d: 'Dive into the sea floor, race underwater, then erupt in a geyser that launches you and splashes enemies', k: 'escape', c: 10, cd: 6, mode: 'water', dmg: 8, rad: 3.5, geyser: 1 };
const escOf = el => ESC[el] || ESC[ELS[el].type === 'lightning' ? 'air' : ELS[el].type] || ESC.air;
const POUND = { n: 'Ground pound', d: 'Slam down from the air and knock nearby enemies away', k: 'pound', c: 10, cd: 1.2, dmg: 7, rad: 3.8, kb: 12 };
function abil(el, i) { return i < 5 ? ELS[el].ab[i] : i < 7 ? COMBO[el][i - 5] : i < 9 ? heavyOf(el, i === 8) : i === 10 ? POUND : i === 11 ? TAUNT : i === 12 ? counterOf(el) : i === 13 ? GRAB : escOf(el); }
