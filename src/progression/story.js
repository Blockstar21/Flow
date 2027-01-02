// Story mode: chapters, stages and checkpoints
// ---------- Story mode: a campaign through every realm. Each chapter is a run of stages (waves, a lieutenant duel or a hold-the-line fight) that ends with the realm's boss ----------
// Optional per-chapter fields: vg (the realm's minions: n, br = brute name, el), lt (lieutenant: n, el), plan (stage kinds), b (story lines per stage kind + win).
// Speakers in b: 'sage' (Kaelo, your mentor and ally), 'lt', 'boss', 'you'. Chapters without these fields get sensible defaults.
const STORY = [
  { m: 'earth', boss: 'earth', n: 'Gaia, the Stone Titan', t: 'The Stone Canyon trembles. Its guardian will not let you pass without a fight.',
    vg: { n: 'Rockling', br: 'Boulder Brute' }, lt: { n: 'Korrun, the Quarry Warden', el: 'sand' },
    b: { waves: [['sage', 'The Aura Crystal has shattered, and its shards fell into every realm.'], ['sage', 'Every guardian who caught a shard went mad with its power. Gaia holds the first one, here in the Stone Canyon.'], ['sage', 'Her rocklings guard the pass. Clear them, and I will fight at your side.']],
      duel: [['lt', "Gaia's canyon, Gaia's rules. Nobody passes the quarry while I stand."], ['sage', 'Korrun wants you alone. Keep your distance and punish his big swings.']],
      boss: [['boss', 'You broke my warden. Now the mountain itself will break you!'], ['sage', 'Her stone skin shrugs off light blows. Keep moving, build your Aura, then hit her with your best.']],
      win: [['sage', 'The first shard is ours. Feel that? The Flow in the canyon is calm again.'], ['sage', 'Next is the Ember Caldera. Ignis has been feeding his shard with lava.']] } },
  { m: 'fire', boss: 'fire', n: 'Ignis, Lord of Embers', t: 'Lava vents roar in the Ember Caldera. Ignis feeds on the heat.',
    vg: { n: 'Ember Imp', br: 'Magma Brute' }, lt: { n: 'Brakka, the Kiln Keeper', el: 'metal' },
    b: { waves: [['sage', 'The Caldera is hotter than I have ever felt it. His shard is cooking the whole realm.'], ['sage', 'Ember imps swarm the vents. Watch for the glowing ground and stay off it.']],
      duel: [['lt', 'Ignis gave me his forge to guard. I will hammer you flat on my anvil.'], ['sage', 'Brakka is slow but armored. Fast feet beat heavy steel.']],
      boss: [['boss', 'The shard burns so beautifully. I will never give it up!'], ['sage', 'Ignis gets stronger the longer he burns. Hit hard and do not let up.']],
      win: [['sage', 'Two shards home. The lava is settling already.'], ['sage', 'The winds above the clouds are howling. Zephyr is next.']] } },
  { m: 'air', boss: 'air', n: 'Zephyr, the Sky Warden', t: 'High in the Sky Sanctum, the winds answer only to Zephyr.',
    vg: { n: 'Gale Sprite', br: 'Storm Brute' }, plan: ['waves', 'hold', 'boss'],
    b: { waves: [['sage', 'Welcome to the Sky Sanctum. Ride the updrafts and the gale sprites cannot touch you.'], ['sage', 'Zephyr knows we are here. Clear the landing.']],
      hold: [['boss', 'You want my shard? Then survive my storm, little ground walker.'], ['sage', 'They will keep coming until the storm breaks. Hold the line with me!']],
      boss: [['boss', 'Enough! I will scatter you across the sky myself.'], ['sage', 'He never stays still. Lock on and be patient.']],
      win: [['sage', 'Three shards. The sky is clear again.'], ['sage', 'But the lagoon below has frozen solid. Glacia must be next.']] } },
  { m: 'water', boss: 'water', n: 'Glacia, the Frozen Queen', t: 'The Frozen Lagoon is slick with ice. Keep your footing.', minion: 1,
    vg: { n: 'Frost Wisp', br: 'Glacier Brute' }, lt: { n: 'Rime, the Ice Fencer', el: 'air' },
    b: { waves: [['sage', "The Frozen Lagoon was a warm sea once. Glacia's shard turned it to ice."], ['sage', 'Frost wisps on the ice. Careful, it is hard to stop once you start sliding.']],
      duel: [['lt', 'The Queen asked for silence. I will give her yours.'], ['sage', 'Rime is quick. Block, then strike when the blade misses.']],
      boss: [['boss', 'Warmth is weakness. Stay here with me, frozen forever.'], ['sage', 'Her guard keeps her safe. Break it first, then the queen.']],
      win: [['sage', 'Four shards, and I can hear the waves again.'], ['sage', 'Something is growing out of control in the old ruins. Sylva.']] } },
  { m: 'plant', boss: 'plant', n: 'Sylva, the Root Mother', t: 'The Overgrown Ruins are alive. Sylva heals as fast as you can hurt her.', minion: 1,
    vg: { n: 'Thorn Sprout', br: 'Bramble Brute' }, lt: { n: 'Bramblejack, the Root Knight', el: 'earth' },
    b: { waves: [['sage', "These ruins were a city once. Sylva's roots swallowed it whole."], ['sage', 'Thorn sprouts everywhere. Cut us a path.']],
      duel: [['lt', 'Mother Sylva grows. I make sure no one cuts her down.'], ['sage', 'Bramblejack hides behind walls of root. Go around them, not through.']],
      boss: [['boss', 'Every leaf here is mine. Every wound I take, the forest heals.'], ['sage', 'She heals fast. Long combos beat small pokes.']],
      win: [['sage', 'Five shards. We are halfway there.'], ['sage', 'The desert is next. Anubar hides inside the sandstorm.']] } },
  { m: 'sand', boss: 'sand', n: 'Anubar, the Dune King', t: 'The Buried Pyramids hide a king who vanishes into the storm.', minion: 1,
    vg: { n: 'Dune Jackal', br: 'Sandstone Brute' }, plan: ['waves', 'hold', 'boss'],
    b: { waves: [['sage', "The Buried Pyramids. Anubar's shard keeps the storm raging day and night."], ['sage', 'Dune jackals hunt in packs. Stay close to me.']],
      hold: [['boss', 'The storm is my army. Outlast it, if you can.'], ['sage', 'The sand hides them until they are close. Back to back, and hold out!']],
      boss: [['boss', 'No one leaves my desert. The dunes remember every name.'], ['sage', 'He sinks into the sand. Wait for him to rise, then strike.']],
      win: [['sage', 'Six shards. The storm has finally stopped.'], ['sage', 'The Rust Forge is still burning. Forgeheart never sleeps.']] } },
  { m: 'metal', boss: 'metal', n: 'Forgeheart, the Iron Colossus', t: 'The Rust Forge never cools. Its colossus never tires.', minion: 1,
    vg: { n: 'Rivet Drone', br: 'Anvil Brute' }, lt: { n: 'Ingot, the Smelter', el: 'fire' },
    b: { waves: [['sage', 'The Rust Forge. Forgeheart is turning his shard into an army of iron.'], ['sage', 'Rivet drones on the line. Scrap them!']],
      duel: [['lt', 'I poured every blade in this forge. You will be the next thing I melt.'], ['sage', 'Ingot burns hot. Do not let him pin you against a wall.']],
      boss: [['boss', 'I am iron. I am endless. The forge never stops.'], ['sage', 'He is the toughest yet. Guard well and save your Aura for the opening.']],
      win: [['sage', 'Seven shards. The hammers have gone quiet.'], ['sage', 'Now the graveyard, where Nox waits in the dark.']] } },
  { m: 'shadow', boss: 'shadow', n: 'Nox, the Shade', t: 'In the Dark Graveyard you cannot trust your eyes.', minion: 1,
    vg: { n: 'Gloom Shade', br: 'Grave Brute' }, lt: { n: 'Vesper, the Lantern Thief', el: 'light' },
    b: { waves: [['sage', 'The Dark Graveyard. Trust your ears here, not your eyes.'], ['sage', 'Gloom shades in the fog. Stay close.']],
      duel: [['lt', 'I steal the light of everyone who wanders in here. Yours looks bright.'], ['sage', 'Vesper blinds with stolen light. Look away from the flash, then strike back.']],
      boss: [['boss', 'You cannot fight what you cannot see.'], ['sage', 'Nox vanishes, but every attack gives him away. Watch for the glow.']],
      win: [['sage', 'Eight shards. The fog is lifting.'], ['sage', "Solara's temple is blinding the whole sky. Shield your eyes."]] } },
  { m: 'light', boss: 'light', n: 'Solara, the Radiant One', t: 'The Crystal Temple blazes with light. Do not look straight at Solara.', minion: 1,
    vg: { n: 'Prism Sentry', br: 'Crystal Brute' }, plan: ['waves', 'hold', 'boss'],
    b: { waves: [['sage', 'The Crystal Temple. Solara thinks her light makes her a god.'], ['sage', 'Prism sentries guard the steps. Break through.']],
      hold: [['boss', 'Bask in my light, little one. Let it burn away everything you are.'], ['sage', 'Hold out until her beams fade. Never stand still!']],
      boss: [['boss', 'Kneel before the light!'], ['sage', 'Her beams follow you. Dodge sideways, never straight back.']],
      win: [['sage', 'Nine shards. Only two remain, and gods hold both of them.'], ['sage', 'Poseidon has risen from the sea. He wants his shard back.']] } },
  { m: 'sea', boss: 'poseidon', n: 'Poseidon, Lord of the Sea', t: 'The sea god rises to test you himself.', minion: 1,
    vg: { n: 'Tide Caller', br: 'Reef Brute' }, lt: { n: 'Nerith, Herald of the Deep', el: 'shadow' },
    b: { waves: [['sage', "The sea itself is angry. Poseidon's shard is pulling at every tide."], ['sage', 'His tide callers rise from the water. Push them back!']],
      duel: [['lt', 'The Lord of the Sea is coming. I am only the wave before the storm.'], ['sage', 'Nerith strikes from the dark of the deep. Keep your guard up.']],
      boss: [['boss', 'Mortal. You carry nine shards that belong to the gods.'], ['sage', 'This is a god, champion. Use everything you have learned, right now.']],
      win: [['sage', 'Ten shards. Only Zeus remains.'], ['sage', 'He took the largest shard first. He wants them all, to rule every realm.']] } },
  { m: 'zeus', boss: 'zeus', n: 'Zeus, King of Olympus', t: 'Climb Olympus and face the king of the gods.', minion: 1,
    vg: { n: 'Storm Sentinel', br: 'Thunder Brute' }, lt: { n: 'Talos, the Bronze Guardian', el: 'metal' }, plan: ['waves', 'hold', 'duel', 'boss'],
    b: { waves: [['sage', 'Olympus. Zeus sees everything from up here. He knows we have come.'], ['sage', 'Storm sentinels at the gate. Clear them!']],
      hold: [['boss', 'You climb my mountain carrying stolen shards? Then face my storm.'], ['sage', 'The whole sky is against us. Hold out until the lightning stops!']],
      duel: [['lt', 'No mortal has passed the bronze gate. You will not be the first.'], ['sage', 'Talos is a living wall. Look for the gaps in his armor.']],
      boss: [['boss', 'Ten shards, and the throne of every realm. Hand them over.'], ['sage', 'This is it, for every realm. Finish it!']],
      win: [['sage', 'Every shard is home. The Aura Crystal shines whole again.'], ['sage', 'The realms are safe, and they have you to thank. Rest now, champion. You earned it.']] } },
  { m: 'thor', boss: 'thor', n: 'Thor, Thunder of the North', t: 'A storm rolls in from the north. The god of thunder wants to test the one who beat Olympus.', minion: 1,
    vg: { n: 'Frost Thrall', br: 'Rime Giant', el: 'water' }, lt: { n: 'Ulfgar, the Storm Herald', el: 'metal' },
    b: { waves: [['sage', 'Snow, in the middle of the sea? This storm is not from any of our realms.'], ['sage', 'Frost thralls from the far North. Someone sent them to find you.']],
      duel: [['lt', 'Thor heard a mortal beat the king of Olympus. He sent me to see if it is true.'], ['sage', 'Ulfgar fights like a northern warrior: heavy blows, no fear. Make him miss.']],
      boss: [['boss', 'So you are the one who humbled Zeus. Show me, champion. Show me everything!'], ['sage', 'His hammer always comes back. Dodge it twice, then close in.']],
      win: [['boss', 'Ha! A worthy fight. The North will sing about you.'], ['sage', 'Even the god of thunder salutes you. Every realm knows your name now, champion.']] } }
];
const STAGEN = { waves: 'Vanguard', hold: 'Hold the line', duel: 'Lieutenant', boss: 'Boss' };
const STAGEGOAL = { waves: 'Defeat every wave', hold: 'Survive the onslaught', duel: 'Win the duel alone', boss: 'Defeat the boss' };
const SAGE = 'Kaelo';
let STORYCH = null, storySel = 0, STG = null, BEAT = null;
function storyProg() { try { return Math.max(0, Math.min(STORY.length, +localStorage.getItem('flow-story') || 0)); } catch (e) { return 0; } }
function storyCP() { try { const c = JSON.parse(localStorage.getItem('flow-story-cp') || 'null'); return c && STORY[c.ch] && c.st > 0 && c.st < storyPlan(c.ch).length ? c : null; } catch (e) { return null; } }
function storySetCP(c) { try { if (c) localStorage.setItem('flow-story-cp', JSON.stringify(c)); else localStorage.removeItem('flow-story-cp'); } catch (e) {} }
function storyBaseEl(C) { return C.boss === 'poseidon' ? 'water' : ELS[C.boss] ? C.boss : 'earth'; }
function storyPlan(ch) { const C = STORY[ch]; return Array.isArray(C.plan) && C.plan.length ? C.plan : ['waves', C.lt ? 'duel' : 'hold', 'boss']; }
function storyShards() { const z = STORY.findIndex(c => c.boss === 'zeus'); return z >= 0 ? z + 1 : STORY.length; }
function storyShort(n) { return String(n || '').split(',')[0]; }
function storyRealm(C) { const nm = (MAPS[C.m] || {}).name || ''; return nm.split(': ')[1] || nm; }
function storyLines(ch, k) {
  const C = STORY[ch], b = (C.b && C.b[k]) || null, bs = storyShort(C.n);
  if (b && b.length) return b;
  if (k === 'waves') return [['sage', `${storyRealm(C)}. ${bs}'s servants guard the way. Clear them out.`]];
  if (k === 'hold') return [['boss', `You want my shard? Then survive what comes next.`], ['sage', 'They will keep coming. Hold the line with me!']];
  if (k === 'duel') return [['lt', `${bs} sent me to end you here.`], ['sage', 'You face this one alone. Stay sharp.']];
  if (k === 'boss') return [['boss', C.t]];
  return [['sage', ch === STORY.length - 1 ? 'Every realm is safe again.' : `Another shard is home. Next: ${storyShort(STORY[ch + 1].n)}.`]];
}
function renderStory() {
  const box = $('storylist'); if (!box) return;
  const done = storyProg(), cp = storyCP(); storySel = Math.min(storySel, done, STORY.length - 1);
  box.innerHTML = STORY.map((c, i) => {
    const lock = i > done, E = ELS[c.boss] || ELS.earth, pl = storyPlan(i), at = cp && cp.ch === i ? cp.st : -1;
    const dots = pl.map((k, j) => `<i class="${i < done || j < at ? 'on' : ''}${j === at ? ' at' : ''}${k === 'boss' ? ' bs' : ''}" title="${STAGEN[k] || k}"></i>`).join('');
    return `<button class="chap${i === storySel ? ' sel' : ''}${lock ? ' lock' : ''}${i < done ? ' won' : ''}" data-ch="${i}" ${lock ? 'disabled' : ''} style="--el:${E.css}"><span class="cn">Chapter ${i + 1}${i < done ? ' · cleared' : lock ? ' · locked' : at > 0 ? ' · stage ' + (at + 1) + '/' + pl.length : ''}</span><b>${c.n}</b><span>${(MAPS[c.m] || {}).name || ''}</span><span class="sdots">${dots}</span></button>`;
  }).join('');
  box.querySelectorAll('.chap').forEach(b => b.onclick = () => { storySel = +b.dataset.ch; renderStory(); });
  const note = $('storynote'); note.textContent = '';
  const C = STORY[storySel], pl = storyPlan(storySel);
  const head = document.createElement('div'); head.className = 'shead';
  const SH = storyShards(); head.textContent = done >= STORY.length ? `Story complete: all ${SH} Aura shards recovered. Replay any chapter.` : `Aura shards recovered: ${Math.min(done, SH)} of ${SH}` + (done >= SH ? ' · bonus chapter unlocked' : ''); note.append(head);
  const p = document.createElement('div'); p.textContent = C.t; note.append(p);
  const st = document.createElement('div'); st.className = 'sstages';
  pl.forEach((k, j) => { const s = document.createElement('span'); s.textContent = `${j + 1}. ${k === 'duel' && C.lt ? 'Duel: ' + storyShort(C.lt.n) : k === 'boss' ? 'Boss: ' + storyShort(C.n) : STAGEN[k] || k}`; st.append(s); });
  note.append(st);
  if (cp && cp.ch === storySel) {
    const r = document.createElement('div'); r.className = 'sresume'; r.append(`Continues from stage ${cp.st + 1}: ${STAGEN[pl[cp.st]] || ''}. `);
    const a = document.createElement('button'); a.className = 'alt'; a.textContent = 'Restart chapter'; a.onclick = () => { storySetCP(null); renderStory(); }; r.append(a); note.append(r);
  }
}
function startStory(ch) { const cp = storyCP(); startStage(ch, cp && cp.ch === ch ? cp.st : 0); }
function storyAlly() { return sel[0] === 'air' ? 'water' : 'air'; }
function startStage(ch, st) {
  beatClose(true);
  READYQ = true;
  const C = STORY[ch], pl = storyPlan(ch), k = pl[st] || 'boss', base = storyBaseEl(C), V = C.vg || {};
  STORYCH = ch; diff = +$('diff').value; score = [0, 0];
  setMap(MAPS[C.m] ? C.m : 'temple');
  const nm = botNamer(), me = { id: 'p1', n: 'You', el: sel[0], t: 0, sk: mySkin(), fx: myFx(), ti: myTitle() }, ally = { id: 'b0', n: SAGE, el: storyAlly(), t: 0, b: 1 };
  const mn = V.n || ((ELS[base] || ELS.earth).name + ' Acolyte'), brn = V.br || ((ELS[base] || ELS.earth).name + ' Brute');
  const mel = ELS[V.el] ? V.el : base;
  const ro = [me], waves = [], spec = {};
  if (k === 'boss') {
    ro.push(ally, { id: 'boss', n: storyShort(C.n), el: C.boss, t: 1, b: 1 });
    if (C.minion) { const mel = C.boss === 'poseidon' ? 'water' : C.boss; ro.push({ id: 'b2', n: nm(mel), el: mel, t: 1, b: 1 }); }
  } else if (k === 'duel') {
    const L = C.lt || { n: 'Champion of ' + storyRealm(C), el: base };
    ro.push({ id: 'lt', n: storyShort(L.n), el: ELS[L.el] ? L.el : base, t: 1, b: 1 });
  } else if (k === 'hold') {
    ro.push(ally); const n = 3;
    for (let i = 0; i < n; i++) { const id = 'm' + i; ro.push({ id, n: mn, el: C.boss === 'zeus' && i === 2 ? 'water' : mel, t: 1, b: 1 }); spec[id] = 'm'; }
  } else {
    ro.push(ally);
    const w1 = ch >= 4 ? 3 : 2, w2 = ch >= 7 ? 3 : 2; let n = 0;
    const add = (w, kind) => { const id = 'w' + (n++); ro.push({ id, n: kind === 'br' ? brn : mn, el: mel, t: 1, b: 1 }); spec[id] = kind; (waves[w] = waves[w] || []).push(id); };
    for (let i = 0; i < w1; i++) add(0, 'm');
    for (let i = 0; i < w2; i++) add(1, 'm');
    add(1, 'br');
  }
  buildFromRoster(ro);
  // stats: minions take more damage and hit softer, brutes and lieutenants are mini bosses
  for (const f of fighters) {
    const s = spec[f.id];
    if (s === 'm') { f.sm = { hp: .42 + ch * .025, dmg: .55 + ch * .025 }; f.body.g.scale.multiplyScalar(.86); }
    else if (s === 'br') { f.sm = { hp: 1 + ch * .05, dmg: .8 + ch * .03 }; f.body.g.scale.multiplyScalar(1.2); }
    if (f.id === 'lt') { f.boss = { hp: 1.45 + ch * .09, dmg: .95 + ch * .025 }; f.body.g.scale.multiplyScalar(1.2); }
  }
  const b = fighters.find(f => f.id === 'boss');
  if (b) { b.boss = { hp: 2.4 + ch * .14, dmg: 1 + ch * .03 }; b.body.g.scale.multiplyScalar(1.4); b.name = storyShort(C.n); }
  STG = { ch, st, k, n: pl.length, waves, wave: 0, hold: k === 'hold' ? Math.round(36 + ch * 1.5) : 0, holdMax: 0, done: false, lines: storyLines(ch, k), lost: false, sb: '' };
  STG.holdMax = STG.hold;
  if (k === 'hold') for (const f of fighters) if (spec[f.id]) f.wv = 1;
  startRound();
  // later waves wait out of sight until the one before them falls
  for (let w = 1; w < waves.length; w++) for (const id of waves[w]) { const f = fighters.find(x => x.id === id); if (f) storyDormant(f); }
  for (const w of waves) for (const id of w) { const f = fighters.find(x => x.id === id); if (f) f.wv = 1; }
  storyBar();
  setTimeout(() => { if (STG && STORYCH === ch && STG.st === st) feed(`Stage ${st + 1}/${pl.length}: ${STAGEN[k]}. ${STAGEGOAL[k]}`); }, 300);
  if (k === 'boss' && b && XR.on) setTimeout(() => say(b, storyShort(C.n) + '. ' + C.t, true), 300);
}
function storyDormant(f) { f.alive = false; f.hp = 0; f.dormant = true; f._wasAlive = false; f.hiddenNow = true; f.body.g.visible = false; if (f.body.blob) f.body.blob.visible = false; }
function storyRise(f, p) {
  f.dormant = false; f.reset(p, Math.PI); f.body.g.visible = true; f.hiddenNow = false; f._wasAlive = true;
  const c = (ELS[f.el] || ELS.earth).col;
  shock(p.clone().setY(.08), c, 3.2, .5); burst(p.clone().setY(1), ELS[f.el] && ELS[f.el].god ? 'bolt' : 'rock', 16);
  for (let i = 0; i < 16; i++) glow.emit(p.clone().add(rv(.6, .2)).setY(R(.1, 1.8)), new V3(0, R(1, 4), 0), new THREE.Color(c), R(.1, .22), R(.4, .8));
}
function storySpawnPoint(i, n) {
  const L = locals[0], c = L ? L.f.pos : new V3(), a = (L ? L.f.yaw : 0) + (i - (n - 1) / 2) * .6;
  const p = new V3(c.x + Math.sin(a) * 15, 0, c.z + Math.cos(a) * 15);
  p.x = Math.max(-34, Math.min(34, p.x)); p.z = Math.max(-34, Math.min(34, p.z)); return p;
}
// called by checkRound when the enemy team is wiped out; true means the stage goes on
function storyRefill() {
  if (!STG || STG.done) return false;
  if (STG.k === 'waves' && STG.wave + 1 < STG.waves.length) {
    STG.wave++;
    for (const f of fighters) if (f.team === 1 && !f.alive && !f.dormant) { f.body.g.visible = false; f.hiddenNow = true; }
    const ids = STG.waves[STG.wave];
    ids.forEach((id, i) => { const f = fighters.find(x => x.id === id); if (f) storyRise(f, storySpawnPoint(i, ids.length)); });
    const br = ids.map(id => fighters.find(x => x.id === id)).find(f => f && f.sm && f.sm.hp >= 1);
    banner(`Wave ${STG.wave + 1}`, br ? br.name + ' joins the fight' : ''); setTimeout(() => { if (state === 'play' && STG) banner(''); }, 1600);
    feed(`Wave ${STG.wave + 1} of ${STG.waves.length}`); sfxGong(false); storyBar();
    return true;
  }
  if (STG.k === 'hold') return true;
  return false;
}
function storyTick(dt) {
  if (!STG || state !== 'play') return;
  if (STG.k === 'hold' && !STG.done) {
    STG.hold -= dt;
    for (const f of fighters) if (f.wv && f.team === 1 && !f.alive) { f.reT = (f.reT || 0) + dt; if (f.reT > 2.6) { f.reT = 0; const i = fighters.indexOf(f) % 3; storyRise(f, storySpawnPoint(i, 3)); } }
    if (STG.hold <= 0) {
      STG.done = true; STG.hold = 0; feed('The onslaught breaks!');
      for (const f of fighters) if (f.team === 1 && f.alive) { burst(f.pos.clone().setY(1), 'rock', 12); f.hp = 0; f.alive = false; }
      checkRound();
    }
  }
  storyBar();
}
function storyBar() {
  const el = $('stagebar'); if (!el) return;
  if (!STG || STORYCH == null) { if (!el.classList.contains('hide')) el.classList.add('hide'); return; }
  let s = `Chapter ${STG.ch + 1} · Stage ${STG.st + 1}/${STG.n} · ${STAGEN[STG.k]}`;
  if (STG.k === 'waves') s += ` · Wave ${STG.wave + 1}/${STG.waves.length}`;
  if (STG.k === 'hold') { const t = Math.max(0, Math.ceil(STG.hold)); s += ` · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
  if (STG.k === 'waves' || STG.k === 'hold') { const left = fighters.filter(f => f.team === 1 && f.alive).length; if (STG.k === 'waves') s += ` · ${left} left`; }
  if (s !== STG.sb) { STG.sb = s; el.textContent = ''; const i = s.indexOf(' · '), c = document.createElement('span'); c.className = 'sbch'; c.textContent = s.slice(0, i + 3); el.append(c, s.slice(i + 3)); }
  el.classList.remove('hide');
  if (STG.k === 'hold') el.style.setProperty('--p', (1 - STG.hold / Math.max(1, STG.holdMax)).toFixed(3)); else el.style.setProperty('--p', '0');
}
function storyEnd(won) {
  if (STORYCH == null || !STG) return;
  STG.lost = !won;
  if (!won || STG.st < STG.n - 1) return;
  addXP(150, 'chapter cleared'); dailyEvent('story'); storySetCP(null);
  const p = storyProg(); try { if (STORYCH + 1 > p) localStorage.setItem('flow-story', String(STORYCH + 1)); } catch (e) {}
  storySel = Math.min(STORY.length - 1, STORYCH + 1);
  setTimeout(() => feed(STORY[STORYCH].boss === 'zeus' ? 'You conquered Olympus!' : STORYCH === STORY.length - 1 ? 'Story complete!' : `Chapter ${STORYCH + 1} cleared. Next: ${STORY[Math.min(STORY.length - 1, STORYCH + 1)].n}`), 500);
}
// after the end-of-stage banner: next stage, the chapter's ending, or a retry
function storyAdvance() {
  if (!STG || STORYCH == null) return false;
  const ch = STG.ch, st = STG.st;
  if (STG.lost) {
    if (XR.on) return false;
    timer = 1e9;
    beatOpen([['sage', STG.k === 'boss' ? `${storyShort(STORY[ch].n)} is too strong for now. Catch your breath and try again.` : 'We will not give up that easily. Ready to go again?']], null, { choice: [['Retry stage', () => startStage(ch, st)], ['Leave', () => toMenu()]] });
    return true;
  }
  if (st + 1 < STG.n) { storySetCP({ ch, st: st + 1 }); startStage(ch, st + 1); return true; }
  if (XR.on) return false;
  timer = 1e9;
  beatOpen(storyLines(ch, 'win'), () => toMenu(), { last: ch === STORY.length - 1 ? 'Finish' : 'Continue' });
  return true;
}
