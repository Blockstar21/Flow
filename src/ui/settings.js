// Settings: volume, sensitivity, colorblind teams, remappable controls
// ---------- Settings: volume, sensitivity, colorblind teams, remappable controls ----------
const BIND_ACTS = [
  ['attack', 'Basic attack', 'Digit1', 7], ['special', 'Special', 'KeyQ', 3], ['defense', 'Defense', 'KeyE', 5], ['move', 'Movement move', 'ShiftLeft', 4], ['aura', 'Aura special', 'KeyR', 6],
  ['jump', 'Jump', 'Space', 0], ['dodge', 'Dodge', 'KeyC', 1], ['heavy', 'Heavy attack', 'KeyX', 2], ['block', 'Block', 'KeyV', 10], ['lock', 'Lock on', 'KeyT', 11], ['taunt', 'Taunt', 'KeyG', 12],
  ['fwd', 'Move forward', 'KeyW', -1], ['back', 'Move back', 'KeyS', -1], ['left', 'Move left', 'KeyA', -1], ['right', 'Move right', 'KeyD', -1]
];
const PADNAME = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Home'];
const SETDEF = { rumble: true, mblur: true, voice: true, vol: 90, music: 50, sens: 1, padSens: 1, invY: false, cb: 'off', keys: {}, pad: {} };
let SET = (() => { try { return Object.assign({}, SETDEF, JSON.parse(localStorage.getItem('flow-settings') || '{}')); } catch (e) { return Object.assign({}, SETDEF); } })();
function saveSet() { try { localStorage.setItem('flow-settings', JSON.stringify(SET)); } catch (e) {} applySet(); }
const keyLabel = c => !c ? '?' : c.startsWith('Key') ? c.slice(3) : c.startsWith('Digit') ? c.slice(5) : c === 'Space' ? 'Space' : c.replace(/Left|Right/, '').replace('Arrow', '') || c;
function keyOf(act) { const a = BIND_ACTS.find(x => x[0] === act); return SET.keys[act] || a[2]; }
// Translate a pressed key into the default key of the action it is bound to.
function transKey(code) {
  for (const [act, , def] of BIND_ACTS) if (keyOf(act) === code) return def;
  for (const [act, , def] of BIND_ACTS) if (code === def) return null; // default key of a moved action
  return code;
}
function padOf(a) { return SET.pad[a[0]] != null ? SET.pad[a[0]] : a[3]; }
// Pad: each action reads its default button; feed it the button the player chose.
function padPerm(now) {
  if (!Object.keys(SET.pad).length) return now;
  const out = now.slice();
  for (const a of BIND_ACTS) if (a[3] >= 0) out[a[3]] = !!now[padOf(a)];
  return out;
}
function bindSwap(kind, act, val) {
  const M = kind === 'k' ? SET.keys : SET.pad, A = BIND_ACTS.find(x => x[0] === act);
  const cur = kind === 'k' ? keyOf(act) : padOf(A);
  for (const B of BIND_ACTS) { if (B[0] === act || (kind === 'p' && B[3] < 0)) continue; const bv = kind === 'k' ? keyOf(B[0]) : padOf(B); if (bv === val) M[B[0]] = cur; }
  M[act] = val;
  for (const B of BIND_ACTS) if (M[B[0]] === (kind === 'k' ? B[2] : B[3])) delete M[B[0]];
}
const CBSETS = { off: [[0x5b86d6, 0xd65b50], ['#7fb0ff', '#ff8a80'], ['#4f8cff', '#ff5a4f']], rg: [[0x3b7dd8, 0xf0a030], ['#7fb0ff', '#ffc061'], ['#3b7dd8', '#f0a030']], by: [[0x20b2aa, 0xd0408a], ['#6fe0d6', '#ff8ac4'], ['#20b2aa', '#d0408a']] };
function applySet() {
  const cs = CBSETS[SET.cb] || CBSETS.off;
  TEAMCOL[0] = cs[0][0]; TEAMCOL[1] = cs[0][1]; TEAMCSS[0] = cs[1][0]; TEAMCSS[1] = cs[1][1];
  document.documentElement.style.setProperty('--blue', cs[2][0]); document.documentElement.style.setProperty('--red', cs[2][1]);
  document.body.classList.toggle('cbmode', SET.cb !== 'off');
  if (AU && AU.mg) AU.mg.gain.value = SET.vol / 100;
  if (AU && AU.music) AU.music.gain.value = SET.music / 100 * .35;
  const lab = ['attack', 'special', 'defense', 'move', 'aura'].map(keyOf).map(keyLabel); lab[0] = SET.keys.attack ? lab[0] : 'Click'; KEYS.splice(0, 5, ...lab);
  const pl = ['attack', 'special', 'defense', 'move', 'aura'].map(a => SET.pad[a] != null ? PADNAME[SET.pad[a]] : null); PADKEYS.splice(0, 5, ...pl.map((x, i) => x || ['RT', 'Y', 'RB', 'LB', 'LT'][i]));
}
let bindWait = null;
function rumble(L, strong, weak, ms) {
  if (!SET.rumble || !L) return;
  if (XR.on && L === locals[0]) { xrPulse(Math.max(strong, weak), ms); return; }
  try {
    const pads = getPads(), pi = L.src === 'kbm' ? (locals.length === 1 ? 0 : -1) : L.src.pad, p = pi >= 0 ? pads[pi] : null;
    if (p && p.vibrationActuator && p.vibrationActuator.playEffect) p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }).catch(() => {});
    else if (touchy && navigator.vibrate && strong >= .5) navigator.vibrate(Math.min(60, ms / 3));
  } catch (e) {}
}
function renderSettings() {
  const box = $('setbox'); if (!box) return;
  const row = (l, h) => `<label class="srow"><span>${l}</span>${h}</label>`;
  box.innerHTML = `<h3>Settings</h3>
  ${row('Volume', `<input type="range" min="0" max="100" id="sVol" value="${SET.vol}">`)}
  ${row('Music', `<input type="range" min="0" max="100" id="sMusic" value="${SET.music}">`)}
  ${row('Mouse / touch look speed', `<input type="range" min="30" max="250" id="sSens" value="${Math.round(SET.sens * 100)}">`)}
  ${row('Controller look speed', `<input type="range" min="30" max="250" id="sPad" value="${Math.round(SET.padSens * 100)}">`)}
  ${row('Controller rumble / phone vibration', `<input type="checkbox" id="sRum" ${SET.rumble ? 'checked' : ''}>`)}
  ${row('Motion blur and depth of field (High graphics)', `<input type="checkbox" id="sMb" ${SET.mblur ? 'checked' : ''}>`)}
  ${row('Fighter voice lines', `<input type="checkbox" id="sVoice" ${SET.voice ? 'checked' : ''}>`)}
  ${row('Invert look up/down', `<input type="checkbox" id="sInv" ${SET.invY ? 'checked' : ''}>`)}
  ${row('Colorblind teams', `<select id="sCb"><option value="off">Off (blue vs red)</option><option value="rg">Red-green safe (blue vs orange)</option><option value="by">Blue-yellow safe (teal vs pink)</option></select>`)}
  <h4>Keyboard</h4><div class="binds">${BIND_ACTS.map(a => `<button class="bind${bindWait && bindWait[0] === 'k' && bindWait[1] === a[0] ? ' wait' : ''}" data-k="${a[0]}"><span>${a[1]}</span><b>${bindWait && bindWait[0] === 'k' && bindWait[1] === a[0] ? 'Press a key…' : (a[0] === 'attack' && !SET.keys.attack ? 'Click / 1' : keyLabel(keyOf(a[0])))}</b></button>`).join('')}</div>
  <h4>Controller</h4><div class="binds">${BIND_ACTS.filter(a => a[3] >= 0).map(a => `<button class="bind${bindWait && bindWait[0] === 'p' && bindWait[1] === a[0] ? ' wait' : ''}" data-p="${a[0]}"><span>${a[1]}</span><b>${bindWait && bindWait[0] === 'p' && bindWait[1] === a[0] ? 'Press a button…' : PADNAME[padOf(a)]}</b></button>`).join('')}</div>
  <div class="row"><button class="alt" id="sReset">Reset controls</button><button class="go" id="sClose">Done</button></div>`;
  $('sCb').value = SET.cb;
  $('sVol').oninput = e => { SET.vol = +e.target.value; saveSet(); };
  $('sMusic').oninput = e => { SET.music = +e.target.value; saveSet(); };
  $('sSens').oninput = e => { SET.sens = +e.target.value / 100; saveSet(); };
  $('sPad').oninput = e => { SET.padSens = +e.target.value / 100; saveSet(); };
  $('sInv').onchange = e => { SET.invY = e.target.checked; saveSet(); };
  $('sVoice').onchange = e => { SET.voice = e.target.checked; saveSet(); };
  $('sMb').onchange = e => { SET.mblur = e.target.checked; saveSet(); };
  $('sRum').onchange = e => { SET.rumble = e.target.checked; saveSet(); if (SET.rumble) rumble(locals[0] || { src: 'kbm' }, .6, .6, 200); };
  $('sCb').onchange = e => { SET.cb = e.target.value; saveSet(); if (state === 'menu') renderCards(); };
  box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { bindWait = ['k', b.dataset.k]; renderSettings(); });
  box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { bindWait = ['p', b.dataset.p, null]; renderSettings(); });
  $('sReset').onclick = () => { SET.keys = {}; SET.pad = {}; bindWait = null; saveSet(); renderSettings(); };
  $('sClose').onclick = () => showSettings(false);
}
function showSettings(on) { bindWait = null; $('settings').classList.toggle('hide', !on); if (on) { renderSettings(); if (document.pointerLockElement) document.exitPointerLock(); } }
addEventListener('keydown', e => {
  if (!bindWait || bindWait[0] !== 'k') return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.code !== 'Escape') bindSwap('k', bindWait[1], e.code);
  bindWait = null; saveSet(); renderSettings();
}, true);
// Remap layer: runs first and re-sends the key as the default key of its action.
for (const type of ['keydown', 'keyup']) addEventListener(type, e => {
  if (!e.isTrusted || bindWait || !Object.keys(SET.keys).length) return;
  if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const t = transKey(e.code);
  if (t === e.code) return;
  e.stopImmediatePropagation();
  if (t === 'Space' || t === 'Tab' || e.code === 'Space' || e.code === 'Tab') e.preventDefault();
  if (t) dispatchEvent(new KeyboardEvent(type, { code: t, key: t, repeat: e.repeat, bubbles: true }));
}, true);
function settingsPadTick() {
  if (!bindWait || bindWait[0] !== 'p') return;
  const p = getPads()[0]; if (!p) return;
  const pressed = p.buttons.map(b => b.pressed);
  if (bindWait[2] == null) { bindWait[2] = pressed; return; }
  const i = pressed.findIndex((v, k) => v && !bindWait[2][k]); bindWait[2] = pressed;
  if (i >= 0 && i !== 16) { bindSwap('p', bindWait[1], i); bindWait = null; saveSet(); renderSettings(); }
}
