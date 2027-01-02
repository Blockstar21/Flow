// Story dialogue scenes
// ---------- Story scenes: speaker lines shown over the arena between fights ----------
function beatWho(w) {
  const C = STORYCH != null ? STORY[STORYCH] : null;
  if (w === 'sage') return { n: 'Sage ' + SAGE, el: storyAlly(), f: fighters.find(f => f.id === 'b0') || (locals[0] && locals[0].f) };
  if (w === 'you') return { n: 'You', el: sel[0], f: locals[0] && locals[0].f };
  if (w === 'lt' && C) { const L = C.lt || {}; return { n: L.n || 'Lieutenant', el: L.el || storyBaseEl(C), f: fighters.find(f => f.id === 'lt') }; }
  if (C) return { n: C.n, el: C.boss, f: fighters.find(f => f.id === 'boss') || fighters.find(f => f.team === 1) };
  return { n: '', el: 'earth' };
}
function beatOpen(lines, done, o = {}) {
  if (!lines || !lines.length) { if (done) done(); return; }
  BEAT = { lines, i: -1, done, o, t0: 0, full: false, prev: null, hold: performance.now() + 250 };
  $('ready').classList.add('hide');
  const el = $('sbeat'); el.classList.remove('hide'); el.querySelector('.sbskip').style.display = o.choice ? 'none' : '';
  beatNext(true);
}
function beatShow() {
  const B = BEAT, el = $('sbeat'), [w, text] = B.lines[B.i], W = beatWho(w), E = ELS[W.el] || ELS.earth;
  el.style.setProperty('--el', E.css);
  const sp = W.n.split(', '); el.querySelector('.sbname').textContent = sp[0]; el.querySelector('.sbsub').textContent = sp[1] || (w === 'sage' ? 'Your mentor' : w === 'you' ? '' : E.name);
  el.querySelector('.sbpic').textContent = (sp[0].replace(/^Sage /, '')[0] || '?').toUpperCase();
  el.querySelector('.sbtext').textContent = ''; B.text = text; B.t0 = performance.now(); B.full = false;
  const last = B.i === B.lines.length - 1, ch = el.querySelector('.sbchoice'); ch.textContent = ''; ch.classList.add('hide');
  el.querySelector('.sbnext').textContent = last ? (B.o.last || (state === 'ready' ? 'Fight' : 'Continue')) : 'Next';
  el.querySelector('.sbnext').style.display = last && B.o.choice ? 'none' : '';
  el.querySelector('.sbcount').textContent = B.lines.length > 1 ? `${B.i + 1}/${B.lines.length}` : '';
  if (W.f && locals.length === 1) { if (!CINE || CINE.follow !== W.f) { locals[0].cineA = W.f.yaw + .55; locals[0].cineP = null; } CINE = { p: W.f.pos.clone(), start: performance.now(), dur: 1e7, follow: W.f, slow: 1 }; }
  const sg = el.querySelector('.sbstage'); sg.textContent = STG && STORYCH != null && state === 'ready' ? `Chapter ${STG.ch + 1} · Stage ${STG.st + 1} of ${STG.n} · ${STAGEN[STG.k]}: ${STAGEGOAL[STG.k]}` : STG && STG.lost ? 'Defeated' : STORYCH != null ? `Chapter ${STORYCH + 1} cleared` + (STORYCH < storyShards() ? ' · Aura shard recovered' : '') : '';
}
function beatNext(first) {
  const B = BEAT; if (!B) return;
  if (!first && performance.now() < B.hold) return;
  B.hold = performance.now() + 180;
  if (!first && !B.full) { B.full = true; $('sbeat').querySelector('.sbtext').textContent = B.text; beatChoices(); return; }
  if (!first && B.i === B.lines.length - 1 && B.o.choice) return;
  B.i++;
  if (B.i >= B.lines.length) { const d = B.done; beatClose(); if (d) d(); else if (state === 'ready') leaveReady(); return; }
  beatShow();
}
function beatChoices() {
  const B = BEAT; if (!B || !B.o.choice || B.i !== B.lines.length - 1) return;
  const ch = $('sbeat').querySelector('.sbchoice'); if (!ch.classList.contains('hide')) return; ch.classList.remove('hide');
  B.o.choice.forEach(([label, fn], j) => { const b = document.createElement('button'); b.className = j ? 'alt' : 'go'; b.textContent = label; b.onclick = e => { e.stopPropagation(); beatClose(); fn(); }; ch.append(b); });
  B.sel = 0;
}
function beatClose(silent) {
  if (!BEAT) return; BEAT = null;
  const el = $('sbeat'); if (el) el.classList.add('hide');
  if (CINE && CINE.slow) CINE = null;
}
function beatTick() {
  const B = BEAT; if (!B) return;
  if (!B.full && B.i >= 0) { const n = Math.floor((performance.now() - B.t0) / 22); const el = $('sbeat').querySelector('.sbtext'); if (n >= B.text.length) { B.full = true; el.textContent = B.text; beatChoices(); } else if (el.textContent.length !== n) el.textContent = B.text.slice(0, n); }
  const p = getPads()[0];
  if (p) {
    const now = [0, 1, 9, 14, 15].map(i => !!p.buttons[i] && p.buttons[i].pressed), prev = B.prev || now; B.prev = now;
    const ch = B.o.choice && !$('sbeat').querySelector('.sbchoice').classList.contains('hide');
    if (ch && ((now[3] && !prev[3]) || (now[4] && !prev[4]))) { B.sel = 1 - (B.sel || 0); [...$('sbeat').querySelector('.sbchoice').children].forEach((b, i) => b.classList.toggle('padsel', i === B.sel)); }
    else if (now[0] && !prev[0]) { if (ch) { const b = $('sbeat').querySelector('.sbchoice').children[B.sel || 0]; if (b) b.click(); } else beatNext(); }
    else if (now[2] && !prev[2] && !B.o.choice) beatSkip();
  }
}
function beatSkip() { const B = BEAT; if (!B || B.o.choice) return; const d = B.done; beatClose(); if (d) d(); else if (state === 'ready') leaveReady(); }
$('sbeat').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); beatNext(); });
$('sbeat').querySelector('.sbnext').addEventListener('click', e => { e.stopPropagation(); beatNext(); });
$('sbeat').querySelector('.sbskip').addEventListener('click', e => { e.stopPropagation(); beatSkip(); });
addEventListener('keydown', e => { if (!BEAT) return; if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') { e.preventDefault(); e.stopImmediatePropagation(); const c = $('sbeat').querySelector('.sbchoice'); if (BEAT.o.choice && !c.classList.contains('hide')) { const b = c.children[BEAT.sel || 0]; if (b) b.click(); } else beatNext(); } else if (e.code === 'Escape') { e.preventDefault(); if (BEAT.o.choice) { beatClose(); toMenu(); } else beatSkip(); } else if (BEAT.o.choice && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { BEAT.sel = 1 - (BEAT.sel || 0); [...$('sbeat').querySelector('.sbchoice').children].forEach((b, i) => b.classList.toggle('padsel', i === BEAT.sel)); } }, true);
