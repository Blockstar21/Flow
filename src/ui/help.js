// Controls help, button glyphs, sharing
// ---------- Menu ----------
function inputKind() { return touchy && !getPads().length ? 'touch' : getPads().length ? 'pad' : 'kb'; }
function keyFor(i, kind) { return kind === 'pad' ? PADKEYS[i] : kind === 'touch' ? '' : (i === 0 ? 'Click' : KEYS[i]); }
// controls screen: draw each control as the button itself (keycaps, mouse buttons, coloured pad buttons, triggers, sticks, touch buttons) instead of naming it
const PADCOL = { A: '#4caf3a', B: '#d9412f', X: '#2f78d9', Y: '#e0b020' };
function mouseSvg(b) { const h = c => c ? 'var(--el,#ffd27a)' : '#e9e2d4'; return `<svg width="22" height="30" viewBox="0 0 22 30"><rect x="1" y="1" width="20" height="28" rx="10" fill="#e9e2d4" stroke="#857a66" stroke-width="1.5"/><path d="M11 1v11H1.2A10 10 0 0 1 11 1z" fill="${h(b === 'l')}"/><path d="M11 1v11h9.8A10 10 0 0 0 11 1z" fill="${h(b === 'r')}"/><rect x="9.5" y="4" width="3" height="6" rx="1.5" fill="${b === 'm' ? 'var(--el,#ffd27a)' : '#857a66'}"/><path d="M1 12h20M11 1v11" stroke="#857a66" stroke-width="1"/></svg>`; }
function glyph1(t, kind) {
  t = t.trim(); const lt = t.toLowerCase();
  if (kind === 'touch') { if (lt === 'left pad') return '<span class="js"></span>'; if (lt === 'drag') return '<svg width="34" height="30" viewBox="0 0 34 30"><path d="M4 15h26M24 9l6 6-6 6M10 9l-6 6 6 6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; return `<span class="tb">${t}</span>`; }
  if (kind === 'pad') {
    if (PADCOL[t]) return `<span class="pb" style="--b:${PADCOL[t]}">${t}</span>`;
    if (t === 'RT' || t === 'LT') return `<span class="tr">${t}</span>`; if (t === 'RB' || t === 'LB') return `<span class="bm">${t}</span>`;
    if (/stick$/i.test(t)) return `<span class="sk">${t[0]}</span>`; if (t === 'L3' || t === 'R3') return `<span class="sk pr">${t[0]}</span><span class="sf">press</span>`;
  }
  if (lt === 'click' || lt === 'left click') return mouseSvg('l'); if (lt === 'right click') return mouseSvg('r'); if (lt === 'middle click') return mouseSvg('m'); if (lt === 'mouse') return mouseSvg('');
  if (t === 'WASD') return '<span class="wasd"><span class="kc">W</span><span class="kc">A</span><span class="kc">S</span><span class="kc">D</span></span>';
  return `<span class="kc${t.length > 2 ? ' w' : ''}">${t}</span>`;
}
function glyph(label, kind) {
  let suf = ''; label = String(label).replace(/\s+(in the air|at a wall)$/i, (m, x) => { suf = x; return ''; });
  const parts = label.split(' + ').map(part => { let hold = ''; part = part.replace(/^Hold\s+/i, () => { hold = '<span class="hd">Hold</span>'; return ''; }); return hold + part.split(' / ').map(x => glyph1(x, kind)).join('<i class="go">or</i>'); });
  return parts.join('<i class="gp">+</i>') + (suf ? `<span class="sf">${suf}</span>` : '');
}
// a labelled drawing of the whole controller, keyboard or phone at the top of the controls screen
function layoutSVG(el, kind) {
  const E = ELS[el], ab = E.ab, esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), ec = E.css, uc = '#d97bff';
  const lab = (x, y, t, anc = 'middle', c = '#fff') => `<text x="${x}" y="${y}" text-anchor="${anc}" font-family="Rubik,system-ui" font-size="11" font-weight="700" fill="${c}" stroke="#120b07" stroke-width="3" paint-order="stroke">${esc(t)}</text>`;
  const line = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#fff6" stroke-width="1.2" fill="none"/>`;
  if (kind === 'pad') {
    const B = (x, y, l, c, t, tx, ty, anc) => `<circle cx="${x}" cy="${y}" r="11" fill="${c}" stroke="#0006" stroke-width="2"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-family="Rubik" font-size="11" font-weight="900" fill="#fff">${l}</text>` + line(x, y, tx, ty - 4) + lab(tx, ty, t, anc);
    const T = (x, y, w, h, l, t, tx, ty, anc, c) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="#3a3a44" stroke="${c || '#0006'}" stroke-width="2"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-family="Rubik" font-size="10" font-weight="800" fill="#fff">${l}</text>` + line(x, y, tx, ty - 4) + lab(tx, ty, t, anc, c || '#fff');
    const S = (x, y, l, t, tx, ty, anc) => `<circle cx="${x}" cy="${y}" r="17" fill="#22222a" stroke="#0008" stroke-width="2"/><circle cx="${x}" cy="${y}" r="10" fill="#4a4a54"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-family="Rubik" font-size="10" font-weight="800" fill="#fff">${l}</text>` + line(x, y, tx, ty - 4) + lab(tx, ty, t, anc);
    return `<svg class="lay" viewBox="0 0 560 270" width="100%"><path d="M150 70 Q280 52 410 70 Q470 78 490 150 Q512 238 466 248 Q430 254 398 206 Q370 178 280 178 Q190 178 162 206 Q130 254 94 248 Q48 238 70 150 Q90 78 150 70Z" fill="#2c2a30" stroke="#0008" stroke-width="3"/>`
      + T(160, 44, 46, 18, 'LT', ab[4].n + ' (hold for combos)', 18, 20, 'start', uc) + T(160, 64, 50, 12, 'LB', ab[3].n, 18, 56, 'start') + T(400, 44, 46, 18, 'RT', ab[0].n, 542, 20, 'end', ec) + T(400, 64, 50, 12, 'RB', ab[2].n, 542, 56, 'end')
      + S(165, 120, 'L', 'Move · press: Block', 18, 120, 'start') + S(330, 165, 'R', 'Aim · press: Lock on', 300, 262, 'middle')
      + B(410, 97, 'Y', PADCOL.Y, ab[1].n, 542, 92, 'end') + B(388, 120, 'X', PADCOL.X, 'Heavy', 350, 100, 'end') + B(432, 120, 'B', PADCOL.B, 'Dodge', 542, 128, 'end') + B(410, 143, 'A', PADCOL.A, 'Jump', 542, 166, 'end')
      + `<rect x="252" y="98" width="16" height="9" rx="4" fill="#555"/><rect x="292" y="98" width="16" height="9" rx="4" fill="#555"/>` + line(300, 98, 300, 84) + lab(300, 80, 'Controls') + `</svg>`;
  }
  if (kind === 'touch') {
    const W = 560, H = 270, sc = .82, bt = (cls, w, r, b, t, c) => { const cx = W - 16 - (r + w / 2) * sc, cy = H - 16 - (b + w / 2) * sc; const rr = w / 2 * sc, fs = Math.max(7, Math.min(11, rr * 1.9 / (t.length * .58))); return `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="#1d140c" stroke="${c}" stroke-width="3"/><text x="${cx}" y="${cy + fs * .35}" text-anchor="middle" font-family="Rubik,system-ui" font-size="${fs.toFixed(1)}" font-weight="700" fill="#fff">${esc(t)}</text>`; };
    return `<svg class="lay" viewBox="0 0 ${W} ${H}" width="100%"><rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="30" fill="#ffffff0d" stroke="#fff5" stroke-width="3"/><circle cx="92" cy="180" r="48" fill="none" stroke="#fff7" stroke-width="3"/><circle cx="92" cy="180" r="18" fill="#fff5"/>${lab(92, 120, 'Move')}<path d="M210 120h120M318 112l12 8-12 8M222 112l-12 8 12 8" stroke="#fffa" stroke-width="3" fill="none" stroke-linecap="round"/>${lab(270, 104, 'Drag to aim')}`
      + bt('b0', 96, 0, 0, ab[0].n, ec) + bt('b1', 66, 108, 8, ab[1].n, ec) + bt('b2', 66, 92, 88, ab[2].n, ec) + bt('b3', 66, 14, 108, ab[3].n, ec) + bt('b4', 70, 118, 168, ab[4].n, uc)
      + bt('bj', 56, 186, 96, 'Jump', '#fff8') + bt('bd', 60, 184, 14, 'Dodge', '#9ef0ff') + bt('bh', 56, 192, 164, 'Heavy', ec) + bt('bb', 56, 14, 184, 'Block', '#cfe8ff') + `</svg>`;
  }
  const short = (t, n = 12) => t.length > n ? t.slice(0, n - 1) + '…' : t;
  const cap = (x, y, w, t, sub, c) => `<rect x="${x}" y="${y}" width="${w}" height="40" rx="6" fill="${c || '#5a5048'}" stroke="#0008" stroke-width="1.5"/><rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="30" rx="5" fill="#ffffff22"/><text x="${x + w / 2}" y="${y + (sub ? 16 : 25)}" text-anchor="middle" font-family="Rubik" font-size="${sub ? 12 : 13}" font-weight="900" fill="${c ? '#1d140c' : '#e9e2d4'}">${t}</text>` + (sub ? `<text x="${x + w / 2}" y="${y + 31}" text-anchor="middle" font-family="Rubik" font-size="${Math.max(6.5, Math.min(8.5, (w - 6) / (sub.length * .56))).toFixed(1)}" font-weight="700" fill="#1d140c">${esc(short(sub, Math.floor(w / 4)))}</text>` : '');
  const K = KEYS, at = key => { const i = K.indexOf(key); return i > 0 ? [ab[i].n, i === 4 ? uc : ec] : null; };
  const role = { W: ['Move', '#cfe8ff'], A: ['Move', '#cfe8ff'], S: ['Move', '#cfe8ff'], D: ['Move', '#cfe8ff'], T: ['Lock on', '#e9e2d4'], X: ['Heavy', ec], C: ['Dodge', '#9ef0ff'], V: ['Block', '#cfe8ff'], Ctrl: ['Dodge', '#9ef0ff'], Space: ['Jump · air jump', '#e9e2d4'] };
  const kk = (x, y, w, t) => { const r = at(t) || role[t]; return cap(x, y, w, t, r ? r[0] : '', r ? r[1] : null); };
  let out = `<svg class="lay" viewBox="0 0 560 270" width="100%">`;
  ['Q', 'W', 'E', 'R', 'T'].forEach((t, i) => out += kk(14 + i * 64, 20, 60, t));
  ['A', 'S', 'D'].forEach((t, i) => out += kk(40 + i * 64, 66, 60, t));
  out += kk(10, 112, 80, 'Shift'); ['Z', 'X', 'C', 'V'].forEach((t, i) => out += kk(94 + i * 64, 112, 60, t));
  out += kk(10, 158, 80, 'Ctrl') + kk(94, 158, 220, 'Space');
  out += `<g transform="translate(420,64) scale(3.2)">${mouseSvg('').replace(/<\/?svg[^>]*>/g, '')}</g>`;
  out += line(442, 80, 404, 46) + lab(410, 40, short(ab[0].n, 22), 'end', ec) + line(478, 80, 512, 46) + lab(520, 40, 'Block', 'middle', '#cfe8ff') + line(455, 166, 455, 214) + lab(455, 230, 'Move the mouse to aim');
  return out + `</svg>`;
}
function helpHTML(el) {
  const E = ELS[el], kind = inputKind();
  const rows = E.ab.map((a, i) => `<span class="gl" style="--el:${a.ult ? '#d97bff' : E.css}">${glyph(kind === 'touch' ? SLOTNAME[i] : keyFor(i, kind), kind)}</span><b>${a.n}</b><span>${a.ult ? 'Needs full Aura. ' : `Costs ${a.c} Flow. `}${a.d}</span>`).join('');
  const mv = kind === 'pad' ? ['Left stick', 'Move', ''] : kind === 'touch' ? ['Left pad', 'Move', ''] : ['WASD', 'Move', ''];
  const aim = kind === 'pad' ? ['Right stick', 'Aim', ''] : kind === 'touch' ? ['Drag', 'Aim', 'Drag on the right side of the screen'] : ['Mouse', 'Aim', 'Click the game to lock the mouse'];
  const jump = kind === 'pad' ? ['A', 'Jump', ''] : kind === 'touch' ? ['Jump', 'Jump', ''] : ['Space', 'Jump', ''];
  const dodge = kind === 'pad' ? ['B', 'Dodge', 'Quick roll. You can\u2019t be hit while rolling. Costs 8 Flow (half a movement move)'] : kind === 'touch' ? ['Dodge', 'Dodge', 'Quick roll. You can\u2019t be hit while rolling. Costs 8 Flow (half a movement move)'] : ['C / Ctrl', 'Dodge', 'Quick roll. You can\u2019t be hit while rolling. Costs 8 Flow (half a movement move)'];
  const auraK = kind === 'pad' ? 'Hold LT' : kind === 'touch' ? 'Hold Aura' : 'Hold R', atkK = kind === 'pad' ? 'RT' : kind === 'touch' ? 'Attack' : 'Click', jK = kind === 'pad' ? 'A' : kind === 'touch' ? 'Jump' : 'Space';
  const C2 = COMBO[el], combos = [[auraK + ' + ' + jK, C2[0].n, `Costs 35 Aura. ${C2[0].d}`], [auraK + ' + ' + atkK, C2[1].n, `Costs 25 Aura. ${C2[1].d}`]];
  const comboRows = combos.map(r => `<span class="gl" style="--el:#d97bff">${glyph(r[0], kind)}</span><b>${r[1]}</b><span>${r[2]}</span>`).join('');
  const hv = heavyOf(el, false);
  const heavyR = [kind === 'pad' ? 'X' : kind === 'touch' ? 'Heavy' : 'X / Right… ', 'Heavy attack', `Costs ${hv.c} Flow. A slower, much stronger ${E.ab[0].n.toLowerCase()}. Hit your basic attack twice, then Heavy, for a combo finisher`];
  heavyR[0] = kind === 'pad' ? 'X' : kind === 'touch' ? 'Heavy' : 'X';
  const blockR = [kind === 'pad' ? 'Hold L3' : kind === 'touch' ? 'Hold Block' : 'Hold right click / V', 'Block', 'Take 75% less damage while it drains Flow. Block right before a hit lands to Parry: no damage, plus Flow and Aura back'];
  const lockR = [kind === 'pad' ? 'R3' : kind === 'touch' ? 'Lock on' : 'T / Tab / middle click', 'Lock on', 'Camera and aim stay on one enemy. Press again to release'];
  const es = escOf(el), escR = [jump[0] + ' in the air', es.n, `Costs ${es.c} Flow, every ${es.cd} seconds. ${es.d}`];
  const wallR = [jump[0] + ' at a wall', 'Wall jump', 'Jump again while touching a wall, pillar or the arena edge to kick off it (twice in the air)'];
  const ledgeR = [jump[0] + ' at a high ledge', 'Ledge grab', 'Jump at a wall or tower top just out of reach to catch the edge and pull yourself up. Jump again to pull up faster'];
  const hopR = [jump[0] + ' as you land', 'Hop chain', 'While sprinting, jump again right as you touch down to keep your speed and build a little more (up to 3 hops). Roll while holding a direction to go straight into a sprint'];
  const slideR = [mv[0] + ' into a wall in the air', 'Wall slide', 'Grip the wall and slide down slowly. Jump to kick off it'];
  const techR = [jump[0] + ' when launched', 'Air recovery', 'Flip out of a launch or juggle and land on your feet. Costs 12 Flow, once per trip into the air'];
  const extra = comboRows + [heavyR, blockR, lockR, mv, aim, jump, escR, wallR, slideR, ledgeR, hopR, techR, dodge].map(r => `<span class="gl" style="--el:#ffffff66">${glyph(r[0], kind)}</span><b>${r[1]}</b><span>${r[2]}</span>`).join('');
  const how = kind === 'pad' ? 'Press Start or View to open this anytime.' : kind === 'touch' ? 'Tap Controls to open this anytime. Hold Attack to keep firing.' : 'Press H to open this anytime. Hold click to keep firing.';
  return `<h3 style="color:${E.css}">${HERO[el]} controls</h3><p>${how} Flow is your stamina. Aura fills when your hits land. ${HERO[el]} hits ${strongVs(el)} 50% harder and is weak to ${weakVs(el)}.</p>${layoutSVG(el, kind)}<div class="ctl">${rows}${extra}</div><div class="row"><button class="go" id="helpclose">Got it</button></div>`;
}
function showHelp(on) {
  const L = locals[0]; if (!L) return;
  if (on) { $('helpbox').innerHTML = helpHTML(L.f.el); if (document.pointerLockElement) document.exitPointerLock(); }
  $('help').classList.toggle('hide', !on);
}
$('lockbtn').addEventListener('click', () => pLock(locals[0]));
$('helpbtn').addEventListener('click', () => showHelp($('help').classList.contains('hide')));
$('help').addEventListener('click', e => { if (e.target.id === 'helpclose' || e.target.id === 'help') showHelp(false); });
addEventListener('keydown', e => { if (e.code === 'KeyH' && state !== 'menu') showHelp($('help').classList.contains('hide')); if (e.code === 'Escape' && !$('help').classList.contains('hide')) showHelp(false); });
let helpPrev = false;
function helpPad() { const p = getPads()[0]; if (!p) return; const on = !!(p.buttons[9] && p.buttons[9].pressed) || !!(p.buttons[8] && p.buttons[8].pressed); if (on && !helpPrev && state !== 'menu') showHelp($('help').classList.contains('hide')); helpPrev = on; if (!$('help').classList.contains('hide') && p.buttons[0] && p.buttons[0].pressed && !helpPrev) {} }
async function shareLink(url, text) {
  const data = { title: 'Aura Flow', text, url };
  if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch (e) { toast(url); }
}
const baseUrl = location.origin + location.pathname;
$('share').addEventListener('click', () => shareLink(baseUrl, 'Play Aura Flow with me: a 2v2 elemental arena.'));
$('invite').addEventListener('click', () => shareLink(baseUrl + '?room=' + NET.code, `Join my Aura Flow room. Code: ${NET.code.toUpperCase()}`));
const roomParam = (new URLSearchParams(location.search).get('room') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);
if (roomParam) { mode = 'online'; $('code').value = roomParam; }
(async () => {
  const room = await ensureRoom();
  $('onnote').textContent = room ? (roomParam ? 'You were invited to room ' + roomParam.toUpperCase() + '. Type your name and tap Join.' : 'Create a room and send your friends the code, or join a friend\u2019s room. Up to 8 players.') : 'Online play needs the game\u2019s website. Open it from the shared link to play with friends.';
  if (!room) $('create').disabled = $('join').disabled = true;
})();
