// Practice room and tutorial
// ---------- Practice room: free training with a dummy and a damage meter ----------

let PRACTICE = null;
function startPractice() {
  diff = +$('diff').value; score = [0, 0];
  setMap(pickMap($('map').value));
  const del = ELS[$('foe0').value] ? $('foe0').value : ELK[Math.floor(Math.random() * ELK.length)];
  buildFromRoster([{ id: 'p1', n: 'You', el: sel[0], t: 0, sk: mySkin(), fx: myFx(), ti: myTitle() }, { id: 'dummy', n: 'Training dummy', el: del, t: 1, b: 1 }]);
  const d = fighters[1], beh = $('pbeh').value; d.dummy = beh !== 'fight'; d.pwalk = beh === 'walk';
  PRACTICE = { log: [], beh, d, best: 0 };
  startRound();
  fighters[0].reset(new V3(0, 0, -6), 0); d.reset(new V3(0, 0, 8), Math.PI);
  state = 'play'; banner(''); $('pmeter').classList.remove('hide'); $('top').classList.add('hide');
}
function practiceTick(dt) {
  if (!PRACTICE || state !== 'play') return;
  const P = PRACTICE, f = locals[0] && locals[0].f, d = P.d;
  if (d.hp < 5 || !d.alive) { d.alive = true; d.hp = 100; d.body.g.rotation.x = 0; }
  if (f && (!f.alive || f.hp < 20)) { f.alive = true; f.hp = 100; f.body.g.rotation.x = 0; }
  const now = GT.value; while (P.log.length && P.log[0][0] < now - 5) P.log.shift();
  const sum = P.log.reduce((s, x) => s + x[1], 0), dps = sum / 5; P.best = Math.max(P.best, dps);
  const m = $('pmeter'); if (m && (P.tick = (P.tick || 0) + dt) > .2) { P.tick = 0; m.innerHTML = `<b>Practice</b> Damage (5s): ${Math.round(sum)} · DPS: ${dps.toFixed(1)} · Best: ${P.best.toFixed(1)}<br><small>Dummy: ${d.name} (${ELS[d.el].name}) · ${typeMult(f.el, d.el) > 1 ? 'you are strong against it' : typeMult(f.el, d.el) < 1 ? 'you are weak against it' : 'neutral matchup'}</small>`; }
}

// Per-element tips for the tutorial
const ETIP = {
  earth: 'Earth is slow but heavy. Rock spikes travel along the ground and launch enemies. Use Stone armor when you are being focused, and Burrow to escape or ambush.',
  fire: 'Fire wins by pressure. Flame jabs are short range but very fast and set enemies on fire. Stay close, and use Fire jet to chase.',
  air: 'Air controls space. Gust sweep knocks enemies far away, Tornado pulls them in, and Wind barrier throws shots back. Hold Air leap to hover.',
  water: 'Water pulls and freezes. Water lash hits a wide arc and three hits freeze. Whip yanks a far enemy to you.',
  thor: 'Thor throws a hammer that pierces a line and flies back, hitting again. Thunderclap stuns everyone close and Thunder leap crashes down with lightning.',
  zeus: 'Lightning is the fastest projectile in the game and stuns for a split second. Chain lightning jumps between grouped enemies.',
  poseidon: 'Sea throws a piercing trident that hits everyone in a line. Riptide bowls through enemies and Tsunami washes everyone away.',
  metal: 'Metal is a little slower but hits hard. Iron skin shrugs off knockback, and Rail charge flattens anyone in the way.',
  plant: 'Plant traps and heals. Vine snare roots an enemy, Bloom step leaves a healing flower bed, and Overgrowth heals your whole team.',
  shadow: 'Shadow strikes from nowhere. Vanish makes you invisible and your next hit deals 50% more. Shadow step teleports you behind the nearest enemy.',
  light: 'Light supports and blinds. Radiant shield protects nearby teammates and Flash blinds enemies where you land.',
  sand: 'Sand controls the ground. Quicksand slows and hurts, Sandstorm hides you, and Desert tomb holds everyone near you in place.'
};
let tut = null;
const TUT = [
  { t: 'Move around', x: k => `Use ${k.move} to walk. Move a little to continue.` },
  { t: 'Attack', x: k => `Aim at the training dummy with ${k.aim} and press ${k.b(0)}. Land 3 hits.` },
  { t: 'Special move', x: k => `Press ${k.b(1)} to use ${k.n(1)}. ${k.d(1)}.` },
  { t: 'Defense', x: k => `Press ${k.b(2)} to use ${k.n(2)}. ${k.d(2)}.` },
  { t: 'Movement move', x: k => `Press ${k.b(3)} to use ${k.n(3)}. ${k.d(3)}.` },
  { t: 'Dodge', x: k => `Press ${k.dodge} to roll out of the way. While rolling, nothing can hit you. Try it now.` },
  { t: 'Flow is your stamina', x: k => `Every move spends Flow, the blue bar. Keep attacking until your Flow drops low. It refills when you stop for a moment.` },
  { t: 'Build your Aura', x: k => `Landing hits fills Aura, the purple bar above Flow. Hit the dummy until Aura is full.` },
  { t: 'Unleash your Aura special', x: k => `Aura is full. Press ${k.b(4)} to unleash ${k.n(4)}!` },
  { t: 'Element matchups', x: k => `${k.me} is strong against ${strongVs(locals[0].f.el)} and weak against ${weakVs(locals[0].f.el)}. Strong hits do 50% more damage and show a "!". This dummy is ${k.dummy}, so your ${k.me} hits it hard.`, next: 1 },
  { t: 'Playing your element', x: k => ETIP[locals[0].f.el] || '', next: 1 },
  { t: 'You are ready', x: k => `That is everything. Jump into a match against bots, or play online with friends.`, end: 1 }
];
function tutKeys() {
  const f = locals[0].f, kind = inputKind(), E = f.E;
  const b = i => `<span class="k" style="--el:${i === 4 ? '#d97bff' : E.css}">${kind === 'touch' ? E.ab[i].n : keyFor(i, kind)}</span>`;
  return { dodge: `<span class="k" style="--el:#9ef0ff">${kind === 'pad' ? 'B' : kind === 'touch' ? 'Dodge' : 'C'}</span>`, b, n: i => E.ab[i].n, d: i => E.ab[i].d, move: kind === 'pad' ? 'the left stick' : kind === 'touch' ? 'the pad on the left' : 'WASD', aim: kind === 'pad' ? 'the right stick' : kind === 'touch' ? 'a drag on the right side' : 'the mouse', dummy: ELS[tut.dummy.el].name, me: E.name };
}
function tutRender() {
  const st = TUT[tut.step];
  $('tstep').textContent = `Tutorial · step ${tut.step + 1} of ${TUT.length}`;
  $('ttitle').textContent = st.t;
  $('ttext').innerHTML = st.x(tutKeys());
  const row = $('tbtnrow'); row.innerHTML = '';
  const btn = (label, fn, cls = 'alt') => { const b = document.createElement('button'); b.className = cls; b.textContent = label; b.onclick = fn; row.append(b); };
  if (st.end) { btn('Play vs bots', () => { mode = 'solo'; toMenu(); startOffline(); lockMouse(); }, 'go'); btn('Back to menu', () => toMenu()); }
  else { if (st.next) btn('Next', () => tutNext(), 'go'); btn('Skip step', () => tutNext()); }
  if (tut.step === 8) locals[0].f.aura = Math.max(locals[0].f.aura, 100);
}
function tutNext() { if (!tut) return; tut.step = Math.min(TUT.length - 1, tut.step + 1); tut.hits = 0; feed('Step complete'); tutRender(); }
function tutEvent(type, x) {
  if (!tut) return;
  const s = tut.step;
  if (type === 'hit' && s === 1) { tut.hits++; if (tut.hits >= 3) tutNext(); }
  if (type === 'cast' && s >= 2 && s <= 4 && x === s - 1) setTimeout(tutNext, 700);
  if (type === 'cast' && s === 8 && x === 4) setTimeout(tutNext, 1200);
  if (type === 'dodge' && s === 5) setTimeout(tutNext, 600);
}
function tutTick(dt) {
  if (!tut) return;
  const f = locals[0].f, d = tut.dummy;
  if (d.hp < 40 || !d.alive) { d.alive = true; d.hp = 100; d.body.g.rotation.x = 0; }
  if (!f.alive || f.hp < 30) { f.alive = true; f.hp = 100; }
  if (tut.step === 0) { tut.walk += Math.hypot(f.v.x, f.v.z) * dt; if (tut.walk > 8) tutNext(); }
  if (tut.step === 6 && f.flow < 35) tutNext();
  if (tut.step === 7 && f.aura >= 100) tutNext();
}
function startTutorial() {
  setMap('temple');
  score = [0, 0];
  const dummyEl = ELK.find(k => typeMult(sel[0], k) > 1 && !ELS[k].god) || ELK.find(k => typeMult(sel[0], k) > 1) || 'earth';
  buildFromRoster([{ id: 'p1', n: 'You', el: sel[0], t: 0 }, { id: 'dummy', n: 'Training dummy', el: dummyEl, t: 1, b: 1 }]);
  const d = fighters[1]; d.dummy = true;
  startRound();
  fighters[0].reset(new V3(0, 0, -6), 0); d.reset(new V3(0, 0, 8), Math.PI);
  locals[0].camPos.copy(fighters[0].pos).add(new V3(0, 4, -8));
  state = 'play'; banner('');
  tut = { step: 0, hits: 0, walk: 0, dummy: d };
  $('tut').classList.remove('hide'); $('top').classList.add('hide'); $('help').classList.add('hide');
  tutRender();
}
