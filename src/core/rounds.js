// Ready check, starting and ending rounds, back to the menu
// ---------- Ready check: the first countdown of a match waits until every human player presses Ready ----------
let READYQ = false;
function enterReady() {
  state = 'ready'; banner('');
  for (const L of locals) { L.ready = false; L.rdPrev = null; }
  $('ready').classList.remove('hide'); readyShow();
  if (XR.on) banner('Ready?', 'Press A');
  else if (STG && STORYCH != null && !STG.shown && locals.length === 1) { STG.shown = 1; beatOpen(STG.lines); }
}
function leaveReady() { $('ready').classList.add('hide'); if (state === 'ready') { state = 'count'; timer = 3; tickN = -1; } }
function setReady(L) { if (!L || L.ready || state !== 'ready' || BEAT) return; L.ready = true; unlockAudio(); sfxRank(0); readyShow(); }
function readyHumans() {
  // [name, ready] for everyone who has to press Ready
  const GG = NET.host ? G : GF;
  if (NET.on && GG && Array.isArray(GG.ro)) { const ps = netPeers(); return GG.ro.filter(e => e && !e.b).map(e => { const p = ps.find(q => q.peer === e.id); const me = p && p.isMe; return [String(e.n || 'Player'), me ? locals.every(L => L.ready) : !!(p && p.presence.rd && p.presence.rd === GG.mid)]; }); }
  return locals.map((L, i) => [locals.length > 1 ? 'Player ' + (i + 1) : 'You', !!L.ready]);
}
function readyShow() {
  const hs = readyHumans(), me = locals.every(L => L.ready), pad = getPads().length > 0;
  const who = $('ready').querySelector('.who'); who.textContent = '';
  const head = document.createElement('div'); head.style.cssText = 'font-weight:800;font-size:20px'; head.textContent = me ? (hs.length > 1 ? 'Waiting for the others…' : 'Get ready…') : (hs.length > 1 ? 'Press Ready when you are set' : 'Press Start when you are ready'); who.append(head);
  if (hs.length > 1) for (const [n, r] of hs) { const d = document.createElement('div'); d.append(n + ' '); const m = document.createElement(r ? 'b' : 'span'); m.textContent = r ? '✓ Ready' : '… waiting'; d.append(m); who.append(d); }
  const hint = document.createElement('div'); hint.style.opacity = .7; hint.textContent = pad ? 'Enter / Space, or A / Start on a controller' : touchy ? 'Tap Ready' : 'Click or press Enter / Space'; who.append(hint);
  const b = $('readyBtn'); b.style.display = me ? 'none' : ''; b.textContent = hs.length > 1 ? 'Ready' : 'Start';
}
function readyTick() {
  const pads = getPads();
  for (const L of locals) {
    if (L.ready) continue;
    const pi = L.src === 'kbm' ? (locals.length === 1 ? 0 : -1) : L.src.pad, p = pi >= 0 ? pads[pi] : null; if (!p) continue;
    const now = [0, 7, 9].map(i => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .5)), prev = L.rdPrev || now; L.rdPrev = now;
    if (now.some((v, i) => v && !prev[i])) setReady(L);
  }
  READYT = (READYT || 0) + 1; if (READYT % 15 === 0) readyShow();
  const all = readyHumans().every(h => h[1]);
  if (!all) return;
  if (!NET.on) leaveReady();
  else if (NET.host && G) { G.ph = 'count'; leaveReady(); }
}
let READYT = 0;
$('ready').addEventListener('pointerdown', e => { e.preventDefault(); setReady(kbmLocal() || locals[0]); });
$('readyBtn').addEventListener('click', () => setReady(kbmLocal() || locals[0]));
addEventListener('keydown', e => { if (state === 'ready' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter')) { e.preventDefault(); setReady(kbmLocal() || locals[0]); } });
function startOffline() {
  READYQ = true;
  diff = +$('diff').value; score = [0, 0];
  setMap(pickMap($('map').value));
  buildFromRoster(offlineRoster());
  startRound();
}
function startRound() {
  lastWin = -1;
  clearArena(); recReset(); slowT = 0; roundClock = 0; spawnArena(); rollRound();
  for (const f of fighters) f.reset(spawnFor(f), f.team ? Math.PI : 0);
  for (const L of locals) { L.yaw = L.f.team ? Math.PI : 0; L.pitch = .22; L.camPos.copy(L.f.pos).add(new V3(0, 4, L.f.team ? 8 : -8)); }
  state = 'count'; timer = 3; warmShaders();
  VSARM = score[0] + score[1] === 0 && !tut && !PRACTICE && !REPLAY && !XR.on && !(STG && STG.wave > 0); if (!VSARM) vsHide();
  // fighters drop into the arena one side at a time: the other side lands while the intro camera circles them, your side lands as it swings back behind you
  { const me = locals[0] && locals[0].f; for (const f of fighters) f.entT = tut || f.alive === false ? null : VSARM && me && f.team === me.team ? -1.35 : -.05; }
  if (READYQ || (NET.on && NET.host && G && G.ph === 'ready')) { READYQ = false; enterReady(); }
  updatePips();
}
function updatePips() { [0, 1].forEach(t => [...$('pip' + t).children].forEach((s, i) => s.classList.toggle('on', i < score[t]))); }
function myTeam() { return locals[0] ? locals[0].f.team : 0; }
function roundText(w, over) {
  if (!NET.on && mode === 'local' && $('vs').value === 'versus') return (w === 0 ? 'Player 1' : 'Player 2') + (over ? ' wins the match' : ' takes the round');
  const mine = w === myTeam();
  if (STORYCH != null && over) return mine ? (STG && STG.st < STG.n - 1 ? 'Stage cleared' : 'Chapter cleared') : 'Defeated';
  return mine ? (over ? 'Victory' : 'Round won') : (over ? 'Defeat' : 'Round lost');
}
let lastWin = -1;
function checkRound() {
  if (tut || PRACTICE) return;
  if (state !== 'play' || (NET.on && !NET.host)) return;
  for (const t of [0, 1]) if (!fighters.some(f => f.team === t && f.alive)) {
    if (t === 1 && STORYCH != null && storyRefill()) return;
    const w = 1 - t; score[w]++; updatePips(); lastWin = w;
    const over = score[w] >= (STORYCH != null ? 1 : 3);
    state = over ? 'over' : 'between'; timer = tut ? (over ? 4.5 : 3.2) : over ? (STG && w === myTeam() && STG.st < STG.n - 1 ? 6.5 : 8.5) : 7.4;
    banner(roundText(w, over), `${score[0]} – ${score[1]}`);
    if (over) { recordMatch(w); storyEnd(w === myTeam()); }
    if (over && !tut && !STG && !PRACTICE) timer += 3;
    if (NET.on && G) { G.ph = state; G.sc = score.slice(); G.w = w; }
    onRoundEnd(w);
    return;
  }
}
function toMenu() {
  if (XR.on && XR.session && mode !== 'online') { const ss = XR.session; setTimeout(() => ss.end().catch(() => {}), 0); }
  document.body.classList.remove('touchplay');
  stopReplay(); recReset(); slowT = 0; STORYCH = null; STG = null; beatClose(); storyBar(); PRACTICE = null; $('pmeter').classList.add('hide');
  tut = null; $('tut').classList.add('hide'); $('top').classList.remove('hide');
  state = 'menu'; banner(''); VSARM = false; vsHide(); INTRO = null; $('ready').classList.add('hide');
  fighters.forEach(f => f.destroy()); fighters.length = 0; locals = []; $('views').innerHTML = '';
  clearArena(); previewMap($('map').value); resetAtmos();
  $('menu').classList.remove('hide'); $('hud').classList.add('hide'); $('help').classList.add('hide');
  if (document.pointerLockElement) document.exitPointerLock();
  showPanels();
  if (NET.rkDone && inRanked()) { NET.rkDone = false; setTimeout(() => { if (inRanked()) { leaveRoom(); $('onnote').textContent = (NET.rkLast ? NET.rkLast + ' ' : '') + 'Tap Ranked to play another.'; NET.rkLast = ''; } }, 0); }
}
