// Fighter names, icons, team names and colors, control slot names
const ICON = { fire: '🔥', water: '💧', air: '🌪️', earth: '🪨', zeus: '⚡', poseidon: '🔱' };
const HERO = { earth: 'Terra', fire: 'Blaze', air: 'Zephyr', water: 'Marina', zeus: 'Zeus', poseidon: 'Poseidon' };
const ENAMES = { fire: ['Ember', 'Cinder', 'Scorch', 'Ash', 'Pyra', 'Flare', 'Sol'], water: ['Brook', 'Tide', 'Rain', 'Coral', 'Frost', 'Misty', 'Delta'], air: ['Gale', 'Skye', 'Breeze', 'Aero', 'Wren', 'Nimbus', 'Gust'], earth: ['Flint', 'Boulder', 'Moss', 'Clay', 'Rocky', 'Granite', 'Basalt'], zeus: ['Zeus', 'Volt', 'Bolt', 'Storm', 'Thunder'], poseidon: ['Poseidon', 'Triton', 'Nereus', 'Kraken', 'Abyss'] };
function botNamer() { const used = new Set(); return el => { const pool = ENAMES[el].filter(n => !used.has(n)); const n = pool.length ? pool[Math.floor(Math.random() * pool.length)] : HERO[el]; used.add(n); return n; }; }
const DESC = { proj: 'Ranged shot', spread: 'Wide burst, close range', wall: 'Wall that blocks enemy attacks', armor: 'Take less damage for a few seconds', dash: 'Quick dash in the way you aim', leap: 'Huge jump forward', burrow: 'Hide underground, then burst out', quake: 'Shockwave all around you' };
const SLOTNAME = ['Attack', 'Special', 'Defense', 'Move', 'Aura'];
const KEYS = ['Click', 'Q', 'E', 'Shift', 'R'], PADKEYS = ['RT', 'Y', 'RB', 'LB', 'LT'];
const NAMES = ['Kestrel', 'Ash', 'Moss', 'Juniper', 'Flint', 'Sable', 'Wren', 'Cinder', 'Brook', 'Vale'];
const TEAMCOL = [0x5b86d6, 0xd65b50], TEAMCSS = ['#7fb0ff', '#ff8a80'];
