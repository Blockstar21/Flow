// Sign-in, saves synced to the account, profile page, friends
let ACCT = (() => { try { return JSON.parse(localStorage.getItem('flow-acct') || 'null'); } catch (e) { return null; } })();
let syncT = 0;
function scheduleSync() { if (!ACCT || syncT) return; syncT = setTimeout(() => { syncT = 0; acctApi('/api/sync', { prof: profOut() }).then(d => d.ok && profIn(d)).catch(() => {}); }, 2500); }
function profOut() { return { wins: STATS.wins, matches: STATS.matches, kos: STATS.kos, online: STATS.online, xp: STATS.xp || 0, story: storyProg(), combos: STATS.combos || 0, orbs: STATS.orbs || 0, daily: STATS.daily, mast: STATS.mast, eq: EQ }; }
function profIn(d) {
  const p = d.prof || {};
  for (const k of ['wins', 'matches', 'kos', 'online', 'xp', 'combos', 'orbs']) STATS[k] = Math.max(STATS[k] || 0, p[k] || 0);
  if (p.mast && typeof p.mast === 'object') for (const k in p.mast) if (MSKIN[k]) STATS.mast[k] = Math.max(mastXP(k), +p.mast[k] || 0);
  if (p.eq && typeof p.eq === 'object' && (+p.eq.t || 0) > (+EQ.t || 0)) { EQ = Object.assign({}, p.eq, { sk: Object.assign({}, p.eq.sk || {}) }); try { localStorage.setItem('flow-eq', JSON.stringify(EQ)); } catch (e) {} }
  if (p.daily && (!STATS.daily || p.daily.d >= STATS.daily.d)) { if (STATS.daily && p.daily.d === STATS.daily.d) { for (const k in p.daily.p) STATS.daily.p[k] = Math.max(STATS.daily.p[k] || 0, p.daily.p[k]); STATS.daily.done = [...new Set([...STATS.daily.done, ...(p.daily.done || [])])]; } else STATS.daily = p.daily; }
  if ((p.story || 0) > storyProg()) try { localStorage.setItem('flow-story', String(p.story)); } catch (e) {}
  try { localStorage.setItem('flow-stats', JSON.stringify(STATS)); } catch (e) {}
  if (ACCT) { ACCT.name = d.name || ACCT.name; rkIn(d); try { localStorage.setItem('flow-acct', JSON.stringify(ACCT)); } catch (e) {} }
  renderAcctBtn(); if (state === 'menu') { renderSkins(); if (mode === 'story') renderStory(); }
}
async function acctApi(u, body) {
  const r = await fetch(u, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, ACCT ? { Authorization: 'Bearer ' + ACCT.token } : {}), body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({ ok: false }));
  if (r.status === 401 && ACCT && u !== '/api/login') { ACCT = null; try { localStorage.removeItem('flow-acct'); } catch (e) {} renderAcctBtn(); }
  return d;
}
// ---------- Ranked: badges, rank card, queue ----------
function renderAcctBtn() {
  const b = $('acctBtn'); if (!b) return;
  const l = lvlOf(STATS.xp || 0);
  b.textContent = ACCT ? `Lv ${l} · ${ACCT.name}` : `Lv ${l} · Profile`;
}
// profile: title, level rewards track, effects, element mastery
function progHTML(l) {
  const track = [...SKINS, ...TITLES, ...FLAIR].filter(k => !k.el && k.lv > 1).sort((a, b) => a.lv - b.lv);
  const next = track.find(k => k.lv > l && !itemOK(k)), ti = myTitle(), fx = myFx(); // skip rewards already earned another way (the Shadow skin also unlocks with your first win)
  const tag = k => k.ty === 'Skin' ? `<i class="sw" style="--c:#${(k.col || 0x888888).toString(16).padStart(6, '0')}"></i>` : k.ty === 'Title' ? '<i class="tt">T</i>' : '<i class="fxi">✦</i>';
  return `<div class="ptitle">Title: <b>${escH(titleName(ti))}</b>${next ? `<span>Next reward at level ${next.lv}: ${escH(next.n)} (${next.ty.toLowerCase()})</span>` : '<span>Every level reward unlocked</span>'}</div>
    <h4>Level rewards</h4><div class="rtrack" id="rtrack">${track.map(k => `<div class="rc${l >= k.lv ? ' got' : ''}${next === k ? ' nx' : ''}"><small>Lv ${k.lv}</small>${tag(k)}<b>${escH(k.n)}</b><em>${k.ty}</em></div>`).join('')}</div>
    <h4>Your title</h4><div class="chips" id="tiChips">${TITLES.filter(k => !k.el || itemOK(k)).map(k => { const ok = itemOK(k); return `<button data-ti="${k.id}" aria-pressed="${k.id === ti}" ${ok ? '' : 'disabled'} title="${ok ? '' : escH(lockText(k))}">${escH(k.n)}${ok ? '' : ' <small>🔒</small>'}</button>`; }).join('')}</div><p class="note">More titles unlock as you master each element.</p>
    <h4>Your effect</h4><div class="chips" id="fxChips">${FLAIR.map(k => { const ok = itemOK(k); return `<button data-fx="${k.id}" aria-pressed="${k.id === fx}" ${ok ? '' : 'disabled'}>${escH(k.n)}${ok ? '' : ` <small>🔒 Lv ${k.lv}</small>`}</button>`; }).join('')}</div>
    <h4>Element mastery</h4><p class="note">Every XP you earn with an element counts toward its mastery: Adept unlocks a title, Expert its mastery skin, Master a second title.</p>
    <div class="mast">${['zeus', 'poseidon', 'thor', ...Object.keys(MSKIN).filter(k => !ELS[k].god)].map(el => { const r = mastRank(el), x = mastXP(el), a = MAST_XP[r], b = MAST_XP[Math.min(3, r + 1)], pc = r >= 3 ? 100 : Math.round((x - a) / (b - a) * 100); return `<div class="mr" style="--el:${ELS[el].css}"><span class="mi">${ICON[el]}</span><b>${HERO[el]}</b><em>${MAST_N[r]}</em><i><u style="width:${pc}%"></u></i><small>${r >= 3 ? 'Mastered' : `${x - a} / ${b - a} to ${MAST_N[r + 1]}`}${r < 2 ? ` · skin: ${escH(MSKIN[el][0])}` : r === 2 ? ' · skin unlocked' : ''}</small></div>`; }).join('')}</div>`;
}
function progWire() {
  const t = $('tiChips'), f = $('fxChips');
  if (t) t.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; EQ.ti = b.dataset.ti; saveEQ(); renderAcct(); if (NET.on) lobbyPresence(); };
  if (f) f.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; EQ.fx = b.dataset.fx; saveEQ(); renderAcct(); if (NET.on) lobbyPresence(); };
  const rt = $('rtrack'), nx = rt && rt.querySelector('.nx'); if (nx) rt.scrollLeft = Math.max(0, nx.offsetLeft - rt.clientWidth / 2 + nx.clientWidth / 2);
}
async function renderAcct() {
  const box = $('acctbox'); const l = lvlOf(STATS.xp || 0), x0 = xpFor(l), x1 = xpFor(l + 1);
  const daily = dailyToday(), D = STATS.daily;
  let html = `<h3>${ACCT ? escH(ACCT.name) : 'Your profile'}</h3>
    <div class="lvl"><b>Level ${l}</b><span>${(STATS.xp || 0) - x0} / ${x1 - x0} XP</span><i><em style="width:${Math.round(((STATS.xp || 0) - x0) / (x1 - x0) * 100)}%"></em></i></div>
    <p class="note">${STATS.wins} wins · ${STATS.matches} matches · ${STATS.kos} takedowns · story ${storyProg()}/${STORY.length}</p>${rkCard()}
    ${progHTML(l)}
    <h4>Daily challenges</h4><div class="daily">${daily.map(c => { const v = Math.min(c.n, D.p[c.k] || 0), done = D.done.includes(c.k); return `<div class="dch${done ? ' done' : ''}"><span>${c.t}</span><b>${done ? 'Done' : v + ' / ' + c.n}</b><small>+${c.xp} XP</small></div>`; }).join('')}</div>`;
  if (!ACCT) html += `<h4>Account</h4><p class="note">Sign in to keep your level, skins and story progress on every device, climb the Ranked seasons, and add friends.</p>
    <div class="row"><input id="aName" maxlength="16" placeholder="Name" autocomplete="username"><input id="aPass" type="password" maxlength="64" placeholder="Password" autocomplete="current-password"></div>
    <div class="row"><button class="go" id="aLogin">Sign in</button><button class="alt" id="aReg">Create account</button></div><p class="note" id="aNote"></p>`;
  else html += `<h4>Friends</h4><div id="flist" class="flist">Loading…</div><div class="row"><input id="fName" maxlength="16" placeholder="Friend's name"><button class="alt" id="fAdd">Add friend</button></div><p class="note" id="fNote"></p><div class="row"><button class="alt" id="aOut">Sign out</button></div>`;
  html += `<div class="row"><button class="go" id="aClose">Done</button></div>`;
  box.innerHTML = html;
  $('aClose').onclick = () => $('acct').classList.add('hide');
  progWire();
  if (!ACCT) {
    const go = async u => { $('aNote').textContent = '…'; const d = await acctApi(u, { name: $('aName').value, pass: $('aPass').value, prof: profOut() }).catch(() => ({ ok: false, err: 'Could not reach the server' })); if (!d.ok) { $('aNote').textContent = d.err || 'Something went wrong'; return; } ACCT = { token: d.token, name: d.name }; profIn(d); acctHello(); renderAcct(); };
    $('aLogin').onclick = () => go('/api/login'); $('aReg').onclick = () => go('/api/register');
  } else {
    $('aOut').onclick = async () => { await acctApi('/api/logout', {}).catch(() => {}); ACCT = null; try { localStorage.removeItem('flow-acct'); } catch (e) {} renderAcctBtn(); renderAcct(); };
    $('fAdd').onclick = async () => { const d = await acctApi('/api/friends/add', { name: $('fName').value }).catch(() => ({ ok: false })); $('fNote').textContent = d.ok ? 'Friend added.' : d.err || 'Could not add that friend'; if (d.ok) drawFriends(d.friends); };
    acctApi('/api/me').then(d => { if (d.ok) profIn(d); }).catch(() => {});
    acctApi('/api/friends').then(d => drawFriends(d.ok ? d.friends : null)).catch(() => drawFriends(null));
  }
}
function drawFriends(fs) {
  const el = $('flist'); if (!el) return;
  if (!fs) { el.textContent = 'Friends are not available right now.'; return; }
  if (!fs.length) { el.textContent = 'No friends yet. Add someone by their account name.'; return; }
  el.innerHTML = fs.map(f => `<div class="fr"><i class="${f.online ? 'on' : ''}"></i><b>${escH(f.name)}</b><span>Lv ${lvlOf(f.xp)} · ${f.tier}${f.online ? (f.room ? ' · in a room' : ' · online') : ''}</span>${f.room ? `<button class="alt fj" data-room="${escH(f.room)}">Join</button>` : ''}<button class="alt fx" data-n="${escH(f.name)}" aria-label="Remove">✕</button></div>`).join('');
  el.querySelectorAll('.fj').forEach(b => b.onclick = () => { $('acct').classList.add('hide'); mode = 'online'; showPanels(); joinRoom(b.dataset.room); });
  el.querySelectorAll('.fx').forEach(b => b.onclick = async () => { const d = await acctApi('/api/friends/remove', { name: b.dataset.n }).catch(() => ({})); if (d.ok) drawFriends(d.friends); });
}
function acctHello() { try { localStorage.setItem('flow-acct', JSON.stringify(ACCT)); } catch (e) {} renderAcctBtn(); if (ACCT && NET.room && NET.room.send) NET.room.send({ t: 'hello', token: ACCT.token }); }
