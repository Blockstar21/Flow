// Main menu: fighter cards, opponents, arenas, mode tabs

let menuPrev = [[], []];
function menuPad() {
  if (!$('settings').classList.contains('hide')) return;
  const pads = getPads();
  pads.slice(0, 2).forEach((p, pi) => {
    const now = p.buttons.map(b => b.pressed), prev = menuPrev[pi] || [];
    const ax = p.axes[0] || 0, stick = Math.abs(ax) > .6 ? Math.sign(ax) : 0;
    now.stickR = stick > 0; now.stickL = stick < 0;
    menuPrev[pi] = now;
    const edge = i => now[i] && !prev[i];
    const dir = edge(15) || (now.stickR && !prev.stickR) ? 1 : edge(14) || (now.stickL && !prev.stickL) ? -1 : 0;
    if (mode === 'local' && pads.length < 2 && pi > 0) return;
    const who = mode === 'local' ? (pads.length >= 2 ? pi : 1) : 0;
    if (dir) { sel[who] = ELK[(ELK.indexOf(sel[who]) + dir + ELK.length) % ELK.length]; renderCards(); if (NET.on) lobbyPresence(); }
    if (edge(0) && pi === 0) { unlockAudio(); if (mode === 'online') { if (NET.on && NET.host) hostStart(); } else if (!$('play').disabled) { if (mode === 'tutorial') startTutorial(); else if (mode === 'story') startStory(storySel); else if (mode === 'practice') startPractice(); else startOffline(); } }
  });
  const n = pads.length;
  const txt = mode === 'local'
    ? (n >= 2 ? '2 controllers connected. Each player uses one.' : n === 1 ? '1 controller connected. Player 1 uses keyboard and mouse, Player 2 uses the controller.' : 'Player 2 needs a controller. Pair one and press any button on it.')
    : (n ? 'Controller connected. D-pad picks your element, A starts.' : '');
  if ($('padnote').textContent !== txt) $('padnote').textContent = txt;
}
function badge(i, c) { const k = inputKind(); const t = k === 'touch' ? SLOTNAME[i] : keyFor(i, k); return `<span class="keyb"${c ? ` style="--el:${c}"` : ''}>${t}</span>`; }
addEventListener('gamepadconnected', () => { if (state === 'menu') renderCards(); });
function renderMatch() { const rep = { water: 'water', fire: 'fire', air: 'air', earth: 'earth', lightning: 'zeus', metal: 'metal', plant: 'plant', sand: 'sand', shadow: 'shadow', light: 'light' }; const sp = t => `<span class="e" style="--el:${ELS[rep[t]].css}">${TNAME[t]}</span>`; $('match').innerHTML = 'Strong hits do 50% more. ' + Object.keys(STRONG).map(t => `${sp(t)} beats ${STRONG[t].map(sp).join(' &amp; ')}`).join(' · '); }
$('gfx').textContent = 'Graphics: ' + (HI ? 'High' : 'Fast');
$('setBtn').onclick = () => showSettings(true);
$('acctBtn').onclick = () => { $('acct').classList.remove('hide'); renderAcct(); };
$('rkBtn').onclick = () => { unlockAudio(); try { localStorage.setItem('flow-nick', $('nick').value); localStorage.setItem('flow-rkfmt', $('rkFmt').value); } catch (e) {} rankedMatch(); };
try { const f = localStorage.getItem('flow-rkfmt'); if (f) $('rkFmt').value = f; } catch (e) {}
if (/^\/demo\//.test(location.pathname)) $('rkBtn').parentElement.style.display = 'none'; // the gods demo has no ranked play
$('osize').addEventListener('change', () => { if (NET.on) renderLobby(); });
$('qmBtn').onclick = () => { unlockAudio(); try { localStorage.setItem('flow-nick', $('nick').value); } catch (e) {} quickMatch(); };
renderAcctBtn(); renderRkMe(); if (ACCT) acctApi('/api/me').then(d => { if (d.ok) profIn(d); }).catch(() => {});
addEventListener('keydown', e => { if (e.code === 'Escape' && !$('settings').classList.contains('hide') && !bindWait) showSettings(false); });
applySet();
$('gfx').onclick = () => { localStorage.setItem(GFXKEY, HI ? 'low' : 'high'); location.reload(); };
function renderSkins() {
  const el = sel[0], cur = mySkin(el), list = SKINS.filter(k => !k.el || k.el === el);
  $('skins').innerHTML = list.map(k => { const ok = itemOK(k), c = k.id === 'team' ? 'linear-gradient(90deg,#5b86d6 50%,#d65b50 50%)' : k.pal ? `linear-gradient(135deg,#${k.pal.P.toString(16).padStart(6, '0')} 55%,#${k.pal.T.toString(16).padStart(6, '0')} 55%)` : '#' + k.col.toString(16).padStart(6, '0'); return `<button data-sk="${k.id}" class="${k.el ? 'mst' : ''}" aria-pressed="${k.id === cur}" ${ok ? '' : 'disabled'} style="--c:${c}"><i></i>${escH(k.n)}${ok ? '' : ` <small>🔒 ${k.el ? `${MAST_N[2]} mastery` : `Lv ${k.lv}`}</small>`}</button>`; }).join('');
  $('stats').textContent = `Wins ${STATS.wins} · Matches ${STATS.matches} · Takedowns ${STATS.kos}` + (STATS.online ? ` · Online wins ${STATS.online}` : '');
}
$('skins').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const k = SKIN(b.dataset.sk); if (k.el) EQ.sk[k.el] = k.id; else { EQ.def = k.id; delete EQ.sk[sel[0]]; } saveEQ(); renderSkins(); if (NET.on) lobbyPresence(); });
function renderFoes() {
  const opts = '<option value="random">Random</option>' + ELK.map(k => `<option value="${k}">${ICON[k]} ${HERO[k]}</option>`).join('');
  ['foe0', 'foe1', 'foe2'].forEach(id => { const v = $(id).value || localStorage.getItem('flow-' + id) || 'random'; $(id).innerHTML = opts; $(id).value = ELS[v] ? v : 'random'; });
}
['foe0', 'foe1', 'foe2', 'size'].forEach(id => $(id).addEventListener('change', () => { try { localStorage.setItem('flow-' + id, $(id).value); } catch (e) {} showPanels(); }));
$('lbBtn').onclick = async () => {
  $('lb').classList.remove('hide'); $('lbList').textContent = 'Loading…';
  try {
    const rk = await fetch('/api/ranked', { headers: ACCT ? { Authorization: 'Bearer ' + ACCT.token } : {} }).then(r => r.json()).catch(() => null);
    const r = await fetch('/api/leaderboard?me=' + CLIENT_ID); const d = await r.json();
    const row = e => `<tr${e.me ? ' style="background:#ffd27a22"' : ''}><td>${e.pos}</td><td>${escH(e.name)}</td><td>${rkBadge(e.rk)}</td><td>${e.placed ? e.rating : '–'}</td><td>${e.wins}–${e.losses}</td></tr>`;
    let rkHtml = '';
    if (rk && Array.isArray(rk.top)) {
      rkHtml = `<h4>Ranked · ${escH(rk.name)}</h4><p class="note">Ends in ${daysLeft(rk.endsAt)} days, then ratings ease halfway back to 1000. Ranks show after ${rk.place} placement matches.</p>`;
      rkHtml += rk.top.length ? `<table class="lbt"><tr><th>#</th><th>Player</th><th>Rank</th><th>Rating</th><th>W–L</th></tr>${rk.top.map(row).join('')}${rk.me ? `<tr><td colspan="5" style="text-align:center;opacity:.6">···</td></tr>` + row(rk.me) : ''}</table>` : `<p class="note">No ranked matches yet this season. Sign in, pick Online and tap Ranked.</p>`;
      if (rk.last && rk.last.top.length) rkHtml += `<p class="note">${escH(rk.last.name)} top players: ${rk.last.top.map((e, i) => `${i + 1}. ${escH(e.name)} (${escH(e.tier)})`).join(' · ')}</p>`;
    }
    rkHtml += '<h4>Online wins</h4>';
    if (!d.length) { $('lbList').innerHTML = rkHtml + 'No online wins yet. Win a match with friends to get on the board.'; return; }
    $('lbList').innerHTML = rkHtml + `<table class="lbt"><tr><th>#</th><th>Player</th><th>Wins</th><th>Played</th></tr>${d.map((e, i) => `<tr${e.me ? ' style="background:#ffd27a22"' : ''}><td>${i + 1}</td><td>${escH(e.name)}</td><td>${e.wins}</td><td>${e.matches}</td></tr>`).join('')}</table>`;
  } catch (e) { $('lbList').textContent = 'The leaderboard is not available right now.'; }
};
$('lbClose').onclick = () => $('lb').classList.add('hide');
function renderCards() {
  renderMatch();
  ['cards1', 'cards2'].forEach((id, w) => {
    $(id).innerHTML = ['zeus', 'poseidon', 'thor', ...ELK.filter(k => !ELS[k].god)].map(k => { const e = ELS[k]; return `<button class="card${e.god ? ' god' : ''}" data-el="${k}" aria-pressed="${k === sel[w]}" style="--el:${e.css}"><img class="pt${PORTRAIT[k] ? ' on' : ''}" alt="" aria-hidden="true"${PORTRAIT[k] ? ` src="${PORTRAIT[k]}"` : ''}><h3>${ICON[k]} ${HERO[k]} <small class="hn">${e.god ? 'God of ' + (k === 'zeus' ? 'Thunder' : k === 'thor' ? 'Storms' : 'the Sea') : e.name}</small></h3><ol>${e.ab.filter(a => !a.ult).map((a, i) => `<li>${badge(i)}${a.n}</li>`).join('')}</ol><p class="ultn">${badge(4, '#d97bff')}Aura special: ${e.ab[4].n}</p><p class="ultn">Aura combos: ${COMBO[k][0].n} · ${COMBO[k][1].n}</p><p class="mu">Strong vs ${strongVs(k)} · Weak vs ${weakVs(k)}</p></button>`; }).join('');
  });
}
['cards1', 'cards2'].forEach((id, w) => $(id).addEventListener('click', e => { const c = e.target.closest('.card'); if (!c) return; sel[w] = c.dataset.el; renderCards(); if (w === 0) renderSkins(); if (NET.on) lobbyPresence(); }));
function showPanels() {
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode));
  $('p2wrap').classList.toggle('hide', mode !== 'local');
  $('lvs').classList.toggle('hide', mode !== 'local');
  $('p1h').textContent = mode === 'local' ? 'Player 1 element' : 'Your element';
  $('pnlSolo').classList.toggle('hide', mode === 'online');
  $('ldiff').classList.toggle('hide', mode === 'tutorial');
  $('pnlStory').classList.toggle('hide', mode !== 'story'); if (mode === 'story') renderStory();
  $('lpbeh').classList.toggle('hide', mode !== 'practice'); $('lmap').classList.toggle('hide', mode === 'story');
  const versus = mode === 'local' && $('vs').value === 'versus', one = +$('size').value === 1;
  $('lsize').classList.toggle('hide', mode === 'tutorial' || mode === 'story' || mode === 'practice' || (mode === 'local' && !versus));
  $('foes').classList.toggle('hide', mode === 'tutorial' || mode === 'story' || versus);
  $('foe1').classList.toggle('hide', (one && mode !== 'local') || mode === 'practice');
  $('foe2').classList.toggle('hide', mode === 'local' || mode === 'practice' || +$('size').value !== 3);
  renderSkins();
  if (!$('play').disabled) $('play').textContent = mode === 'tutorial' ? 'Start tutorial' : mode === 'story' ? 'Start chapter' : mode === 'practice' ? 'Start practice' : 'Fight';
  $('pnlOnline').classList.toggle('hide', mode !== 'online');
  $('onJoin').classList.toggle('hide', NET.on);
  $('onLobby').classList.toggle('hide', !NET.on);
  if (NET.on) renderLobby();
}
$('vs').addEventListener('change', () => showPanels());
renderFoes(); try { const sv = localStorage.getItem('flow-size'); if (sv) $('size').value = sv; } catch (e) {}
for (const id of ['map', 'omap']) { const sel = $(id); for (const k of MAP_KEYS) { const o = document.createElement('option'); o.value = k; o.textContent = MAPS[k].name.replace(/^.*Realm: /, m => m.replace(': ', ' · ')); sel.append(o); } const r = document.createElement('option'); r.value = 'random'; r.textContent = 'Random realm'; sel.append(r); }
function mapNote() { const v = $('map').value, t = v === 'random' ? 'A random element realm each match.' : MAPS[v].feature ? MAPS[v].name + '. ' + MAPS[v].feature + '.' : 'The classic arena.'; $('mapnote').textContent = t; const v2 = $('omap').value; $('mapnote2').textContent = v2 === 'random' ? 'A random element realm each match.' : MAPS[v2].feature ? MAPS[v2].feature + '.' : ''; }
function previewMap(v) { if (state === 'menu' && v !== 'random') setMap(v); }
try { const sm = localStorage.getItem('flow-map'); if (sm && (MAPS[sm] || sm === 'random')) { $('map').value = sm; $('omap').value = sm; } } catch (e) {}
for (const id of ['map', 'omap']) $(id).addEventListener('change', () => { const v = $(id).value; try { localStorage.setItem('flow-map', v); } catch (e) {} previewMap(v); mapNote(); });
mapNote(); previewMap($('map').value);
document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (NET.on && b.dataset.m !== 'online') leaveRoom(); mode = b.dataset.m; showPanels(); });
$('play').addEventListener('click', () => { unlockAudio(); if (mode === 'tutorial') startTutorial(); else if (mode === 'story') startStory(storySel); else if (mode === 'practice') startPractice(); else startOffline(); lockMouse(); });
$('create').addEventListener('click', () => { unlockAudio(); const a = 'abcdefghjkmnpqrstuvwxyz'; let c = ''; for (let i = 0; i < 4; i++) c += a[Math.floor(Math.random() * a.length)]; joinRoom(c); });
$('join').addEventListener('click', () => { unlockAudio(); joinRoom($('code').value); });
$('code').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom($('code').value); });
$('nick').addEventListener('change', lobbyPresence);
$('team0').addEventListener('click', () => { myTeamPick = 0; lobbyPresence(); });
$('team1').addEventListener('click', () => { myTeamPick = 1; lobbyPresence(); });
$('start').addEventListener('click', () => { unlockAudio(); if (NET.host) { hostStart(); lockMouse(); } });
$('leave').addEventListener('click', leaveRoom);
$('quit').addEventListener('click', () => { if (NET.on) { if (NET.host) { G = { mid: NET.mid, ph: 'lobby', rid: NET.rid, sc: score, ro: [] }; NET.r.presence({ g: G }).catch(() => {}); } leaveRoom(); } else toMenu(); });
try { $('nick').value = localStorage.getItem('flow-nick') || ''; } catch (e) {}
