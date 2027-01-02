// Ranked: badges, rank card, queue and server messages
const RKCOL = { none: '#8a8f98', bronze: '#c8814d', silver: '#c3ccd6', gold: '#f2c14e', platinum: '#4fd1c0', diamond: '#7aa8ff', master: '#c77dff' };
function rkIn(d) { if (!ACCT || !d || !d.rk) return; ACCT.rating = d.rating; ACCT.tier = d.tier; ACCT.rk = d.rk; ACCT.rw = d.rw; ACCT.rl = d.rl; ACCT.peak = d.peak; ACCT.season = d.season; ACCT.seasonEnd = d.seasonEnd; ACCT.hist = d.hist; renderRkMe(); }
function rkBadge(rk, big, label = true) {
  const key = rk && RKCOL[rk.key] ? rk.key : 'none', name = rk && rk.name || 'Unranked';
  const mark = key === 'none' ? '?' : key === 'master' ? '★' : rk.div || '';
  return `<span class="rkb${big ? ' big' : ''}" style="--rc:${RKCOL[key]}"><i>${mark}</i>${label ? escH(name) : ''}</span>`;
}
const daysLeft = t => Math.max(0, Math.ceil((t - Date.now()) / 864e5));
function rkCard() {
  if (!ACCT || !ACCT.rk) return '';
  const rk = ACCT.rk, w = ACCT.rw || 0, l = ACCT.rl || 0, end = ACCT.seasonEnd ? ` · ends in ${daysLeft(ACCT.seasonEnd)} days` : '';
  let line;
  if (rk.key === 'none') line = `<small>Placement matches: ${rk.place} of ${rk.of} played. Your rank shows after ${rk.of}.</small>`;
  else if (rk.hi) { const pct = Math.max(0, Math.min(100, Math.round((ACCT.rating - rk.lo) / (rk.hi - rk.lo) * 100))); line = `<div class="rkbar"><em style="width:${pct}%"></em></div><small>${Math.max(0, rk.hi - ACCT.rating)} more rating to ${escH(rk.next)}</small>`; }
  else line = `<small>Top rank. Stay above 1700 to keep it.</small>`;
  const hist = (ACCT.hist || []).slice().reverse().map(h => `<span>${escH(h.n)}: ${rkBadge({ key: h.k, name: h.t, div: (h.t.split(' ')[1] || '') })} (${h.r})</span>`).join('');
  return `<h4>Ranked · Season ${ACCT.season || 1}${end}</h4><div class="rkcard" style="--rc:${RKCOL[rk.key] || RKCOL.none}">${rkBadge(rk, true, false)}<div><b>${escH(rk.name)}</b><span>${ACCT.rating} rating</span>${line}</div></div>
    <p class="note">${w} win${w === 1 ? '' : 's'} · ${l} loss${l === 1 ? '' : 'es'} this season · best rating ${Math.max(ACCT.peak || 0, ACCT.rating)}. Leaving a ranked match early counts as a loss.</p>${hist ? `<div class="rkhist">${hist}</div>` : ''}`;
}
function renderRkMe() {
  const el = $('rkMe'); if (!el) return;
  el.innerHTML = ACCT && ACCT.rk ? `${rkBadge(ACCT.rk)} <span>${ACCT.rating}</span>` : ACCT ? '' : 'Sign in under Profile to play Ranked';
}
let RKS = null;
function rkReset(note) { RKS = null; $('rkBtn').textContent = 'Ranked'; if (note) $('onnote').textContent = note; }
async function rankedMatch() {
  if (RKS) { if (NET.room && NET.room.send) NET.room.send({ t: 'rqx' }); rkReset('Ranked search cancelled.'); return; }
  if (!ACCT) { $('onnote').textContent = 'Ranked needs an account so your rank follows you. Opening Profile so you can sign in or create one.'; setTimeout(() => { $('acct').classList.remove('hide'); renderAcct(); }, 700); return; }
  if (QMS) quickMatch();
  const room = await ensureRoom();
  if (!room || !room.send) { $('onnote').textContent = 'Ranked needs the game server. Try again in a moment.'; return; }
  RKS = { at: Date.now() }; room.onQM = netMsg;
  room.send({ t: 'hello', token: ACCT.token }); room.send({ t: 'rq', fmt: $('rkFmt').value });
  $('rkBtn').textContent = 'Cancel search'; $('onnote').textContent = 'Looking for a ranked match…';
}
function netMsg(m) { if (m.t.startsWith('qm')) qmMsg(m); else rkMsg(m); }
function rkMsg(m) {
  if (m.t === 'rk') {
    rkIn(m);
    if (m.void) { feed('This ranked match did not count, so your rating did not change'); return; }
    const sign = m.delta >= 0 ? '+' : '';
    const msg = m.left ? `You left a ranked match: ${sign}${m.delta} rating` : `Ranked ${m.win ? 'win' : 'loss'}: ${sign}${m.delta} rating`;
    setTimeout(() => feed(`${msg} · ${m.rk.name}${m.rk.key === 'none' ? ` (placement ${m.rk.place}/${m.rk.of})` : ` (${m.rating})`}`), 900);
    if (m.placed) setTimeout(() => feed(`Placed in ${m.rk.name}!`), 2200);
    else if (m.promo) setTimeout(() => feed(`Promoted to ${m.rk.name}!`), 2200);
    else if (m.demo) setTimeout(() => feed(`Dropped to ${m.rk.name}`), 2200);
    try { localStorage.setItem('flow-acct', JSON.stringify(ACCT)); } catch (e) {}
    NET.rkLast = `${msg}. You are ${m.rk.name}${m.rk.key === 'none' ? ` (placement ${m.rk.place} of ${m.rk.of})` : ' (' + m.rating + ')'}.`;
    if (state === 'menu') $('onnote').textContent = NET.rkLast;
    return;
  }
  if (!RKS) return;
  if (m.t === 'rq-need') rkReset('Ranked needs an account. Sign in under Profile, then try again.');
  else if (m.t === 'rq-moved') rkReset('You started a ranked search on another device, so this one stopped.');
  else if (m.t === 'rq-wait') { rkIn(m); $('onnote').textContent = `Looking for a ranked match near ${m.rk.name === 'Unranked' ? 'your rating' : m.rk.name}… (${m.n} searching)`; }
  else if (m.t === 'rq-slow') $('onnote').textContent = 'Not many ranked players online right now. The search is widening; keep waiting, or try Quick match.';
  else if (m.t === 'rq-go') {
    rkReset(`Ranked ${fmtName(m.n)} found. Joining…`);
    NET.qm = null; NET.rkm = { code: m.code, n: m.n, team: m.team }; myTeamPick = m.team ? 1 : 0; $('osize').value = String(Math.max(1, Math.min(3, m.n >> 1)));
    joinRoom(m.code).then(() => {
      const t0 = Date.now(), iv = setInterval(() => {
        if (!NET.on || NET.code !== m.code || state !== 'menu') return clearInterval(iv);
        if (netPeers().length >= m.n) { clearInterval(iv); renderLobby(); if (NET.host) { $('omap').value = 'random'; hostStart(); } }
        else if (Date.now() - t0 > 15000) { clearInterval(iv); leaveRoom(); $('onnote').textContent = 'A player did not connect, so the ranked match was cancelled. Your rating did not change.'; }
      }, 400);
    });
  }
}
