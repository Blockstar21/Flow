// The 12 elements: names, colors and the numbers behind every ability
// ---------- Elements and abilities ----------

const ELS = {
  earth: { name: 'Earth', css: '#e0a050', col: 0xc98a45, ab: [
    { n: 'Rock spikes', d: 'Stomp the ground to send a line of rock spikes bursting toward enemies. Slow but hits hard and launches them', c: 12, k: 'proj', cd: 1, dmg: 13, spd: 30, r: 1.3, kb: 8, lift: 9, shape: 'spikeline', ground: 1, pierce: true, tick: 99, life: .6, anim: 'stomp' },
    { n: 'Stone wall', d: 'Wall of rock that blocks enemy attacks', c: 25, k: 'wall', cd: 7, life: 6, w: 6, h: 3.2, d2: 1.2, mat: 'stone' },
    { n: 'Stone armor', d: 'Rock skin: take 65% less damage and barely get knocked back', c: 25, k: 'armor', cd: 11, dur: 4.5, red: .65, vis: 'stone' },
    { n: 'Burrow', d: 'Dive underground, move fast, then burst up and launch enemies', c: 25, k: 'burrow', cd: 8, dur: 1.5, dmg: 14, rad: 4.5 },
    { n: 'Earthquake', d: 'Shockwave with rock spikes that launches everyone around you', ult: 1, k: 'quake', cd: 1, dmg: 30, rad: 10, kb: 14, vis: 'rock' }]},
  fire: { name: 'Fire', css: '#ff6a2b', col: 0xff5a1f, ab: [
    { n: 'Flame jabs', d: 'Rapid punches that throw short bursts of flame and set enemies on fire', c: 4, k: 'proj', cd: .26, dmg: 4.5, spd: 55, r: .42, kb: 2, shape: 'fire', fx: 'burn', life: .34, anim: 'jab' },
    { n: 'Flamethrower', d: 'Steady stream of flame for a moment. Aim while it burns', c: 30, k: 'stream', cd: 4.5, dur: 1.3, rate: 20, dmg: 2.6, spd: 24, r: .55, kb: .8, shape: 'fire', fx: 'burn', life: .45, jitter: .14 },
    { n: 'Heat shield', d: 'Blazing shell: take less damage and scorch anyone close', c: 25, k: 'armor', cd: 10, dur: 4, red: .4, vis: 'fire', aura: 14, rad: 3.4 },
    { n: 'Fire jet', d: 'Rocket forward and leave a burning trail behind you', c: 20, k: 'dash', cd: 3.5, pow: 32, up: 7, trail: 'fire' },
    { n: 'Inferno', d: 'Ring of fireballs blasting out in every direction', ult: 1, k: 'spread', cd: 1, count: 16, arc: Math.PI * 15 / 16, flat: 1, dmg: 10, spd: 30, r: .6, kb: 7, shape: 'fire', fx: 'burn', life: .9 }]},
  air: { name: 'Air', css: '#dfe9ff', col: 0xdfe9ff, ab: [
    { n: 'Gust sweep', d: 'Spinning sweep that sends a wide wave of wind through enemies, knocking them far back', c: 9, k: 'proj', cd: .8, dmg: 7.5, spd: 34, r: 1.7, kb: 19, shape: 'gust', pierce: true, tick: 99, life: .55, anim: 'spin' },
    { n: 'Tornado', d: 'Slow twister that sucks enemies in and lifts them', c: 30, k: 'proj', cd: 6, dmg: 4, spd: 10, r: 1.7, kb: 2, shape: 'tornado', life: 4, pierce: true, tick: .35, lift: 7, pull: 7 },
    { n: 'Wind barrier', d: 'Wall of wind that throws enemy attacks back at them', c: 22, k: 'wall', cd: 6, life: 4, w: 7, h: 4, d2: .6, mat: 'air', reflect: 1 },
    { n: 'Air leap', d: 'Huge jump. Keep holding to hover, then glide down. Landing slams a gust that knocks enemies away', c: 20, k: 'leap', cd: 4, up: 17, fwd: 14, slam: { dmg: 8, rad: 4.5, kb: 14 } },
    { n: 'Cyclone', d: 'Three tornadoes that pull and lift everything in their path', ult: 1, k: 'spread', cd: 1, count: 3, arc: .35, dmg: 5, spd: 12, r: 2, kb: 3, shape: 'tornado', life: 4.5, pierce: true, tick: .3, lift: 9, pull: 8 }]},
  water: { name: 'Water', css: '#5cc8ff', col: 0x3fb2ff, ab: [
    { n: 'Water lash', d: 'Two-hand whip that lashes everyone in an arc in front of you, pulls them in and chills them. Three hits freeze', c: 10, k: 'lash', cd: .75, dmg: 9, range: 9.5, arc: .75, pull: 8, fx: 'freeze', anim: 'lash' },
    { n: 'Water whip', d: 'Lash of water that grabs the first enemy in front of you and yanks them in', c: 22, k: 'whip', cd: 3.5, range: 17, dmg: 12, pull: 20 },
    { n: 'Ice wall', d: 'Wall of ice that blocks enemy attacks', c: 25, k: 'wall', cd: 7, life: 6, w: 6, h: 3.5, d2: 1, mat: 'ice' },
    { n: 'Wave slide', d: 'Surf forward on a wave that bowls over anyone in your way', c: 20, k: 'dash', cd: 3.5, pow: 36, up: 0, ram: { dmg: 9, kb: 14 } },
    { n: 'Glacier', d: 'Freezing blast that locks every nearby enemy in ice', ult: 1, k: 'quake', cd: 1, dmg: 22, rad: 9, kb: 6, fx: 'freeze', root: 2, vis: 'ice' }]},
  zeus: { name: 'Lightning', god: 1, type: 'lightning', css: '#ffe14a', col: 0xffd21a, ab: [
    { n: 'Lightning bolt', d: 'Lightning-fast bolt that stuns for a split second', c: 9, k: 'proj', cd: .65, dmg: 9, spd: 90, r: .55, kb: 4, shape: 'bolt', fx: 'shock', life: .7, anim: 'overhead' },
    { n: 'Chain lightning', d: 'Zaps the enemy you aim at, then jumps to two more nearby', c: 25, k: 'chain', cd: 3.5, range: 26, dmg: 11, jumps: 2, jr: 11, fx: 'shock' },
    { n: 'Storm shield', d: 'Crackling shell: take less damage and shock anyone close', c: 25, k: 'armor', cd: 10, dur: 4, red: .4, vis: 'storm', aura: 10, rad: 3.4 },
    { n: 'Thunder step', d: 'Teleport forward in a flash and shock enemies where you land', c: 22, k: 'blink', cd: 4, dist: 12, dmg: 9, rad: 3.6, fx: 'shock' },
    { n: 'Wrath of Zeus', d: 'Lightning rains down on every enemy for three seconds', ult: 1, k: 'storm', cd: 1, dmg: 12, rad: 3.2, strikes: 9, dur: 3, fx: 'shock' }]},
  poseidon: { name: 'Sea', god: 1, type: 'water', css: '#22d3b0', col: 0x15b89a, ab: [
    { n: 'Trident', d: 'Thrown trident that pierces through every enemy in a line', c: 10, k: 'proj', cd: .75, dmg: 10, spd: 50, r: .6, kb: 7, shape: 'trident', pierce: true, tick: 99, life: 1.1, anim: 'throw' },
    { n: 'Dolphin strike', d: 'Three dolphins leap out of the ground and crash into enemies', c: 28, k: 'dolphins', cd: 5, count: 3, dmg: 10, kb: 12 },
    { n: 'Tidal wall', d: 'Wall of seawater that blocks enemy attacks', c: 25, k: 'wall', cd: 7, life: 6, w: 7, h: 3.6, d2: 1, mat: 'sea' },
    { n: 'Riptide', d: 'Ride a rushing current that bowls over anyone in your way', c: 20, k: 'dash', cd: 3.5, pow: 40, up: 0, ram: { dmg: 10, kb: 18 } },
    { n: 'Tsunami', d: 'A giant wave rolls forward and washes everyone away', ult: 1, k: 'proj', cd: 1, shape: 'tsunami', dmg: 24, spd: 20, r: 6, kb: 24, pierce: true, tick: 99, life: 2.6, ground: 1 }]}
};
// ---------- Five more elements: Metal, Plant, Shadow, Light, Sand ----------
Object.assign(ELS, {
  metal: { name: 'Metal', type: 'metal', css: '#b8c4d0', col: 0x9fb0c4, spd: .92, ab: [
    { n: 'Blade throw', d: 'Spinning steel blade. Slow to swing but hits hard', c: 9, k: 'proj', cd: .7, dmg: 10.5, spd: 46, r: .6, kb: 6, shape: 'blade', life: 1, anim: 'throw' },
    { n: 'Blade fan', d: 'Fan of five blades that shreds everything close in front of you', c: 26, k: 'spread', cd: 4.5, count: 5, arc: .45, flat: 1, dmg: 8, spd: 40, r: .5, kb: 5, shape: 'blade', life: .55 },
    { n: 'Iron skin', d: 'Coat yourself in steel: take 60% less damage and shrug off knockback', c: 25, k: 'armor', cd: 11, dur: 4, red: .6, vis: 'metal' },
    { n: 'Rail charge', d: 'Charge forward like a train and flatten anyone in the way', c: 20, k: 'dash', cd: 3.8, pow: 33, up: 0, ram: { dmg: 11, kb: 16 } },
    { n: 'Blade storm', d: 'A ring of blades bursts out and shreds every nearby enemy', ult: 1, k: 'quake', cd: 1, dmg: 24, rad: 9, kb: 14, vis: 'metal' }]},
  thor: { name: 'Thunder', god: 1, type: 'lightning', css: '#7fc8ff', col: 0x5aa8e8, ab: [
    { n: 'Hammer throw', d: 'Hurl your hammer through every enemy in a line. It flies back to your hand and hits again on the way', c: 10, k: 'proj', cd: .8, dmg: 10, spd: 44, r: .65, kb: 9, shape: 'hammer', pierce: true, tick: 99, life: 1.5, ret: 1, fx: 'shock', anim: 'throw' },
    { n: 'Thunderclap', d: 'Slam the hammer down: lightning strikes all around you and stuns everyone close', c: 25, k: 'quake', cd: 4.5, dmg: 12, rad: 6, kb: 12, fx: 'shock', vis: 'thor', bolts: 5 },
    { n: 'Storm guard', d: 'Wrap yourself in a storm: take half damage and shock anyone close', c: 25, k: 'armor', cd: 10, dur: 4, red: .5, vis: 'storm', aura: 6, rad: 3.2 },
    { n: 'Thunder leap', d: 'Leap high on the storm and crash down with a lightning strike that knocks enemies away', c: 20, k: 'leap', cd: 4, up: 15, fwd: 15, slam: { dmg: 10, rad: 5, kb: 14, bolt: 1, fx: 'shock' } },
    { n: 'Ragnarok', d: 'The sky splits open: a storm of lightning hammers every enemy for three seconds', ult: 1, k: 'storm', cd: 1, dmg: 12, rad: 3.6, strikes: 12, dur: 3, fx: 'shock' }]},
  plant: { name: 'Plant', type: 'plant', css: '#5ed16a', col: 0x3fbf55, ab: [
    { n: 'Thorn shot', d: 'Quick volley of thorns', c: 6, k: 'proj', cd: .45, dmg: 6, spd: 58, r: .4, kb: 2.5, shape: 'thorn', life: .8, anim: 'jab' },
    { n: 'Vine snare', d: 'Vines race along the ground and trap the first enemy they reach', c: 24, k: 'proj', cd: 4.5, dmg: 8, spd: 24, r: 1.1, kb: 1, shape: 'vine', ground: 1, fx: 'freeze', root: 1.5, life: 1 },
    { n: 'Bramble wall', d: 'A thorny hedge grows out of the ground and blocks attacks', c: 25, k: 'wall', cd: 7, life: 6, w: 6.5, h: 3.2, d2: 1.2, mat: 'plant' },
    { n: 'Bloom step', d: 'Vault forward and leave a flower bed that heals your team', c: 22, k: 'leap', cd: 6, up: 11, fwd: 12, bloom: { heal: 6, rad: 3.6, dur: 4 } },
    { n: 'Overgrowth', d: 'Roots burst out and trap every nearby enemy, and your team heals', ult: 1, k: 'quake', cd: 1, dmg: 18, rad: 9, kb: 4, fx: 'freeze', root: 1.6, vis: 'plant', heal: 18 }]},
  shadow: { name: 'Shadow', type: 'shadow', css: '#9a7cff', col: 0x6a4ad0, ab: [
    { n: 'Shadow claw', d: 'Fast slash of darkness', c: 8, k: 'proj', cd: .5, dmg: 7.5, spd: 62, r: .5, kb: 3, shape: 'shade', life: .42, anim: 'jab' },
    { n: 'Vanish', d: 'Turn invisible for a few seconds. Your next hit deals 50% more', c: 26, k: 'vanish', cd: 9, dur: 3 },
    { n: 'Shade cloak', d: 'Wrap yourself in shadow and take less damage', c: 24, k: 'armor', cd: 10, dur: 3.5, red: .45, vis: 'shadow' },
    { n: 'Shadow step', d: 'Teleport behind the nearest enemy', c: 22, k: 'blink', cd: 5, dist: 10, behind: 18, dmg: 6, rad: 2.6, vis: 'shadow' },
    { n: 'Eclipse', d: 'Darkness swallows everyone near you and slows them', ult: 1, k: 'quake', cd: 1, dmg: 22, rad: 9.5, kb: 8, fx: 'blind', vis: 'shadow' }]},
  light: { name: 'Light', type: 'light', css: '#fff2a8', col: 0xffe680, ab: [
    { n: 'Light dart', d: 'Very fast bolt of light', c: 8, k: 'proj', cd: .5, dmg: 7, spd: 88, r: .4, kb: 3, shape: 'light', life: .6, anim: 'overhead' },
    { n: 'Laser beam', d: 'A steady laser you can sweep across enemies', c: 30, k: 'stream', cd: 5, dur: 1.2, rate: 24, dmg: 2.1, spd: 70, r: .35, kb: .5, shape: 'light', life: .35, jitter: .01 },
    { n: 'Radiant shield', d: 'Shields you and nearby teammates for a few seconds', c: 28, k: 'aegis', cd: 11, dur: 3.5, red: .35, rad: 8, vis: 'light' },
    { n: 'Flash', d: 'Blink forward in a burst of light that blinds enemies where you land', c: 22, k: 'blink', cd: 4.5, dist: 11, dmg: 6, rad: 3.6, fx: 'blind', vis: 'light' },
    { n: 'Solar flare', d: 'A blinding explosion of light all around you', ult: 1, k: 'quake', cd: 1, dmg: 22, rad: 10, kb: 10, fx: 'blind', vis: 'light' }]},
  sand: { name: 'Sand', type: 'sand', css: '#e8c27a', col: 0xd8a85a, ab: [
    { n: 'Sand blast', d: 'Burst of stinging sand', c: 7, k: 'proj', cd: .55, dmg: 7.5, spd: 50, r: .55, kb: 5, shape: 'sand', life: .75, anim: 'throw' },
    { n: 'Quicksand', d: 'Turn the ground where you aim into quicksand that slows and hurts enemies', c: 26, k: 'quicksand', cd: 6, range: 16, rad: 4, dur: 5, dps: 3 },
    { n: 'Sandstorm', d: 'Whip up a storm that hides you and slows enemies near you', c: 26, k: 'sandstorm', cd: 10, dur: 3.5, rad: 4.5 },
    { n: 'Dune surf', d: 'Ride a wave of sand forward', c: 20, k: 'dash', cd: 3.5, pow: 34, up: 2, trail: 'sand' },
    { n: 'Desert tomb', d: 'The ground swallows every nearby enemy and holds them in place', ult: 1, k: 'quake', cd: 1, dmg: 22, rad: 9, kb: 4, fx: 'freeze', root: 1.6, vis: 'sand' }]}
});
const ELK = Object.keys(ELS);
