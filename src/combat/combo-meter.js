// Combo counter and style ratings
// ---------- Combo meter with style ratings ----------
// Hits within 2s chain. Style points reward variety, juggles, counters, heavies and finishers; spamming one move earns less.
const RATINGS = [[0, 'D', '#9aa'], [6, 'C', '#8fd18f'], [13, 'B', '#6ac8ff'], [22, 'A', '#ffd34a'], [34, 'S', '#ff9a3a'], [50, 'SS', '#ff5a5a'], [72, 'SSS', '#e070ff']];
function comboHit(L, victim, a, dmg) {
  const C = L.combo, now = GT.value;
  if (now - C.last < .12) return; // streams and multi-hits count once per beat
  if (C.t <= 0) { C.n = 0; C.pts = 0; C.used.clear(); C.lastK = null; }
  C.n++; C.last = now; C.t = 2;
  const k = a ? (a.n || a.k || '') : '';
  let p = 1 + Math.min(2, dmg / 12);
  if (k && !C.used.has(k)) { p += 2; C.used.add(k); } else if (k && k === C.lastK) p *= .5;
  if (!victim.grounded) p += 1.5;
  if (a && a.counter) p += 3; if (a && (a.heavy || a.fin)) p += 2; if (a && a.ult) p += 4;
  C.lastK = k; C.pts += p;
  let r = RATINGS[0]; for (const x of RATINGS) if (C.pts >= x[0]) r = x;
  const cn = L.cmb.querySelector('.cn'), cr = L.cmb.querySelector('.cr');
  cn.textContent = C.n; L.cmb.querySelector('.cl').textContent = C.n === 1 ? 'hit' : 'hits';
  if (C.r !== r[1]) { C.r = r[1]; cr.textContent = r[1] === 'D' ? '' : r[1]; L.cmb.style.setProperty('--rc', r[2]); if (r[0] >= 22) sfxRank(r[0]); }
  L.cmb.classList.toggle('on', C.n >= 2); L.cmb.classList.remove('pop'); void L.cmb.offsetWidth; L.cmb.classList.add('pop');
  if (C.n > C.best) C.best = C.n;
}
function comboTick(L, dt) {
  const C = L.combo; if (!C || C.t <= 0) return;
  C.t -= dt; if (C.t > 0) return;
  if (C.n >= 3 && C.r && C.r !== 'D') { callout(L, `${C.n} hit combo · ${C.r} rank`); }
  L.cmb.classList.remove('on'); C.r = '';
}
