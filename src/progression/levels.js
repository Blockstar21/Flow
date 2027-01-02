// XP, levels, daily challenges, match rewards
// end-of-match reward card: XP gained, the level bar filling, anything new you unlocked
let RW = null;
function rewardToast(gain, why, l0, x0, unlocks, mast) {
  const el = $('reward'); if (!el || REPLAY) return;
  if (RW && RW.on) { RW.gain += gain; RW.why = why || RW.why; RW.un.push(...unlocks); if (mast) RW.mast = mast; }
  else RW = { on: 1, gain, why, l0, x0, un: unlocks.slice(), mast };
  const l = lvlOf(STATS.xp || 0), a = xpFor(l), b = xpFor(l + 1), pct = Math.round(((STATS.xp || 0) - a) / (b - a) * 100);
  const up = l > RW.l0, p0 = up ? 0 : Math.round((RW.x0 - xpFor(RW.l0)) / (xpFor(RW.l0 + 1) - xpFor(RW.l0)) * 100);
  el.innerHTML = `<div class="rwh"><b>+${RW.gain} XP</b><span>${escH(RW.why || '')}</span></div>
    <div class="rwl"><em>${up ? `Level up! <b>Level ${l}</b>` : `Level ${l}`}</em><small>${(STATS.xp || 0) - a} / ${b - a}</small><i><u style="width:${p0}%"></u></i></div>
    ${RW.mast ? `<div class="rwm">${escH(RW.mast)}</div>` : ''}
    ${RW.un.length ? `<div class="rwu">${RW.un.map(k => `<span><small>${k.ty}</small>${escH(k.n)}</span>`).join('')}</div><div class="rwn">Equip it from your Profile${RW.un.some(k => k.ty === 'Skin') ? ' or skin picker' : ''}</div>` : ''}`;
  el.classList.remove('hide', 'out'); void el.offsetWidth; el.classList.add('in');
  setTimeout(() => { const u = el.querySelector('.rwl u'); if (u) u.style.width = pct + '%'; }, 60);
  clearTimeout(RW.tm); RW.tm = setTimeout(() => { el.classList.add('out'); RW.on = 0; setTimeout(() => { if (!RW.on) el.classList.add('hide'); }, 450); }, RW.un.length ? 6500 : 4500);
}
// ---------- Accounts, XP levels, daily challenges, friends, quick match ----------
const lvlOf = xp => Math.floor((Math.sqrt(1 + 8 * (xp || 0) / 100) - 1) / 2) + 1;
const xpFor = l => 100 * (l - 1) * l / 2;
function addXP(n, why, pre, show) {
  if (tut || !n) return; const had = pre || unlockedKeys(), x0 = STATS.xp || 0, before = lvlOf(x0); STATS.xp = x0 + n;
  // everything you earn while fighting also counts toward the mastery of the element you are playing
  const me = typeof locals !== 'undefined' && locals[0] && locals[0].f, el = state !== 'menu' && me && MSKIN[me.el] ? me.el : null, r0 = el ? mastRank(el) : 0;
  if (el) STATS.mast[el] = mastXP(el) + n;
  saveStats();
  setTimeout(() => feed(`+${n} XP${why ? ' · ' + why : ''}`), 250);
  const after = lvlOf(STATS.xp); if (after > before) setTimeout(() => feed(`Level up! You are level ${after}`), 900);
  const got = unlockedKeys().filter(k => !had.includes(k)).map(ITEM).filter(Boolean), r1 = el ? mastRank(el) : 0;
  got.forEach((k, i) => setTimeout(() => feed(`Unlocked ${k.ty.toLowerCase()}: ${k.n}`), 1300 + i * 350));
  if (show || after > before || got.length || r1 > r0) rewardToast(n, why, before, x0, got, r1 > r0 ? `${HERO[el]} mastery: ${MAST_N[r1]}` : '');
  renderAcctBtn();
}
const DAILY_POOL = [
  { k: 'win', n: 2, t: 'Win 2 matches', xp: 120 }, { k: 'ko', n: 6, t: 'Take down 6 fighters', xp: 100 }, { k: 'combo', n: 2, t: 'Trigger 2 team combos', xp: 100 },
  { k: 'orb', n: 3, t: 'Grab 3 power-up orbs', xp: 80 }, { k: 'ult', n: 4, t: 'Use your Aura special 4 times', xp: 80 }, { k: 'parry', n: 3, t: 'Parry 3 attacks', xp: 100 },
  { k: 'online', n: 2, t: 'Finish 2 online matches', xp: 150 }, { k: 'story', n: 1, t: 'Clear a story chapter', xp: 120 }, { k: 'match', n: 3, t: 'Play 3 matches', xp: 80 }
];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function dailyToday() {
  const d = today(), r = rng32(hashStr('daily' + d)), pool = DAILY_POOL.slice(), out = [];
  while (out.length < 3) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  if (!STATS.daily || STATS.daily.d !== d) { STATS.daily = { d, p: {}, done: [] }; }
  return out;
}
function dailyEvent(k, n = 1) {
  if (tut || PRACTICE) return;
  const list = dailyToday(), D = STATS.daily;
  if (!list.some(c => c.k === k)) return;
  D.p[k] = (D.p[k] || 0) + n;
  for (const c of list) if (c.k === k && D.p[k] >= c.n && !D.done.includes(k)) { D.done.push(k); setTimeout(() => feed(`Daily challenge done: ${c.t}`), 600); addXP(c.xp, 'daily challenge'); }
  saveStats();
}
let matchRecorded = false;
function recordMatch(w) {
  if (matchRecorded || tut || !locals.length) return; matchRecorded = true;
  if (!NET.on && mode === 'local' && $('vs').value === 'versus') return;
  const had = unlockedKeys(), won = w === myTeam();
  STATS.matches++; if (won) STATS.wins++; if (won && NET.on) STATS.online++; saveStats();
  addXP(won ? 100 : 40, won ? 'Victory' : 'Match played', had, true); dailyEvent('match'); if (won) dailyEvent('win'); if (NET.on) dailyEvent('online');
  if (NET.on) { try { fetch('/api/result', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, ACCT ? { Authorization: 'Bearer ' + ACCT.token } : {}), body: JSON.stringify({ id: CLIENT_ID, name: (($('nick').value || 'Player').trim() || 'Player').slice(0, 16), win: won }) }).catch(() => {}); } catch (e) {} if (inRanked()) NET.rkDone = true; }
}
