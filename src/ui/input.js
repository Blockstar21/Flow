// Keyboard, mouse, touch and controller input
// ---------- Input ----------

const keys = {};
let locked = false, mouseHeld = false, rmbHeld = false;
function getPads() { const ps = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected && !(XR.on && /oculus|meta quest|openxr/i.test(p.id || ''))); if (XR.on && XR.pad) ps.unshift(XR.pad); return ps; }
const dz = v => Math.abs(v) < .18 ? 0 : (v - Math.sign(v) * .18) / .82;
function dz2(x, y) { const m = Math.hypot(x, y); if (m < .16) return [0, 0]; const k = Math.min(1, (m - .16) / .78) / m; return [x * k, y * k]; }
function readPad(p, L) {
  const b = i => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .5);
  const prev = L.prevBtn, raw = []; for (let i = 0; i < 17; i++) raw[i] = b(i); const now = padPerm(raw);
  L.prevBtn = now;
  const edge = i => now[i] && !prev[i];
  const ms = dz2(p.axes[0] || 0, p.axes[1] || 0);
  return { mx: ms[0], mz: -ms[1], lx: dz(p.axes[2] || 0), ly: dz(p.axes[3] || 0),
    fire: [now[7], edge(3), edge(5), edge(4), false], jump: edge(0), jumpHeld: now[0], moveHeld: now[4], dodge: edge(1), heavy: edge(2), heavyUp: !now[2] && prev[2], block: now[10] || now[13], lock: edge(11), taunt: edge(12), auraDown: edge(6), auraUp: !now[6] && prev[6] };
}
const kbmLocal = () => locals.find(l => l.src === 'kbm' || l.src.kbm);
// ---------- Input buffer: a press that comes a little early (still on cooldown or mid-cast) fires as soon as it can ----------
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (state === 'menu' || !locals.length) return;
  const L = kbmLocal();
  if ((e.code === 'KeyR' || e.code === 'Digit5') && !e.repeat) auraPress(L);
  const m = { Digit1: 0, Digit2: 1, KeyQ: 1, Digit3: 2, KeyE: 2, Digit4: 3, ShiftLeft: 3, ShiftRight: 3, KeyF: 3 }[e.code];
  if (m !== undefined) pCast(L, m);
  if (e.code === 'Space') { pJump(L); e.preventDefault(); }
  if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') { pDodge(L); e.preventDefault(); }
  if (e.code === 'KeyX' && !e.repeat) pHeavyDown(L);
  if (e.code === 'KeyT' && !e.repeat) pLock(L);
  if (e.code === 'KeyG' && !e.repeat && L && L.f.alive && state === 'play') L.f.cast(11, new V3(Math.sin(L.f.yaw), 0, Math.cos(L.f.yaw)));
  if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) pLock(L); }
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyX' && state !== 'menu') pHeavyUp(kbmLocal()); if ((e.code === 'KeyR' || e.code === 'Digit5') && state !== 'menu') auraRelease(kbmLocal()); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseHeld = false; rmbHeld = false; });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; });
function lockMouse() { if (touchy) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
canvas.addEventListener('mousedown', e => {
  if (state === 'ready') { setReady(kbmLocal() || locals[0]); return; }
  if (touchy || state === 'menu') return;
  unlockAudio();
  if (!locked) lockMouse();
  if (e.button === 0) { mouseHeld = true; pCast(kbmLocal(), 0); }
  if (e.button === 2) rmbHeld = true;
  if (e.button === 1) { e.preventDefault(); pLock(kbmLocal()); }
});
addEventListener('mouseup', e => { if (e.button === 0) mouseHeld = false; if (e.button === 2) rmbHeld = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (touchy || state === 'menu') return;
  const L = kbmLocal(); if (!L) return;
  if (locked || e.buttons) { L.yaw -= e.movementX * .0026 * SET.sens; L.pitch = Math.max(-.3, Math.min(1.05, L.pitch + e.movementY * .0022 * SET.sens * (SET.invY ? -1 : 1))); }
});
// holding an attack or special button and sliding the same finger aims the camera while you keep firing
const dragAim = new Map();
const joy = { id: null, x: 0, y: 0 }, look = { id: null, x: 0, y: 0 };
$('joy').addEventListener('touchstart', e => { unlockAudio(); const t = e.changedTouches[0]; joy.id = t.identifier; e.preventDefault(); moveJoy(t); }, { passive: false });
function moveJoy(t) {
  const r = $('joy').getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return; // the stick can have no size for a moment (rotating the phone, the HUD hiding): dividing by zero would send the fighter's position to NaN and make them vanish
  let x = (t.clientX - r.left - r.width / 2) / (r.width / 2), y = (t.clientY - r.top - r.height / 2) / (r.height / 2);
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  joy.x = x; joy.y = y; $('knob').style.transform = `translate(${x * 40}px,${y * 40}px)`;
}
canvas.addEventListener('touchstart', e => { unlockAudio(); for (const t of e.changedTouches) if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; } e.preventDefault(); }, { passive: false });
addEventListener('touchmove', e => {
  const L = locals[0];
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) moveJoy(t);
    { const da = dragAim.get(t.identifier); if (da && L) { L.yaw -= (t.clientX - da.x) * .0072 * SET.sens; L.pitch = Math.max(-.3, Math.min(1.05, L.pitch + (t.clientY - da.y) * .005 * SET.sens * (SET.invY ? -1 : 1))); da.x = t.clientX; da.y = t.clientY; } }
    if (t.identifier === look.id && L) { L.yaw -= (t.clientX - look.x) * .0072 * SET.sens; L.pitch = Math.max(-.3, Math.min(1.05, L.pitch + (t.clientY - look.y) * .005 * SET.sens * (SET.invY ? -1 : 1))); look.x = t.clientX; look.y = t.clientY; }
  }
}, { passive: false });
addEventListener('touchend', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; $('knob').style.transform = ''; }
    if (t.identifier === look.id) look.id = null;
    dragAim.delete(t.identifier);
  }
});
addEventListener('touchcancel', () => { dragAim.clear(); joy.id = look.id = null; joy.x = joy.y = 0; $('knob').style.transform = ''; });
let touchFire = null;
$('tbtns').addEventListener('touchstart', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); unlockAudio(); if (/^[0-4]$/.test(b.dataset.i || '')) { const t0 = e.changedTouches[0]; dragAim.set(t0.identifier, { x: t0.clientX, y: t0.clientY }); } if (b.dataset.i === '0') touchFire = e.changedTouches[0].identifier; if (b.dataset.i === '4') { auraTouch = e.changedTouches[0].identifier; auraPress(locals[0]); return; } if (b.dataset.i === 'b') { blockTouch = e.changedTouches[0].identifier; return; } if (b.dataset.i === 'j') jumpTouch = e.changedTouches[0].identifier; if (b.dataset.i === '3') moveTouch = e.changedTouches[0].identifier; if (b.dataset.i === 'h') { heavyTouch = e.changedTouches[0].identifier; pHeavyDown(locals[0]); return; } b.dataset.i === 'j' ? pJump(locals[0]) : b.dataset.i === 'd' ? pDodge(locals[0]) : pCast(locals[0], +b.dataset.i); }, { passive: false });
let auraTouch = null, blockTouch = null, jumpTouch = null, moveTouch = null, heavyTouch = null;
addEventListener('touchend', e => { for (const t of e.changedTouches) { if (t.identifier === touchFire) touchFire = null; if (t.identifier === auraTouch) { auraTouch = null; auraRelease(locals[0]); } if (t.identifier === blockTouch) blockTouch = null; if (t.identifier === jumpTouch) jumpTouch = null; if (t.identifier === moveTouch) moveTouch = null; if (t.identifier === heavyTouch) { heavyTouch = null; pHeavyUp(locals[0]); } } });
$('tbtns').addEventListener('click', e => { const b = e.target.closest('button'); if (b && (b.dataset.i === 'b' || b.dataset.i === 'h')) { if (b.dataset.i === 'h') pHeavy(locals[0]); return; } if (b) b.dataset.i === 'j' ? pJump(locals[0]) : b.dataset.i === 'd' ? pDodge(locals[0]) : pCast(locals[0], +b.dataset.i); });

function controlLocal(L, dt) {
  const f = L.f;
  chargeTick(L, dt); bufTick(L, dt); comboTick(L, dt);
  const fwd = new V3(Math.sin(L.yaw), 0, Math.cos(L.yaw)), right = new V3(-Math.cos(L.yaw), 0, Math.sin(L.yaw));
  let ix = 0, iz = 0;
  if (L.src === 'kbm' || L.src.kbm) {
    ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); iz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    if (joy.id !== null) { ix = joy.x; iz = -joy.y; }
    if (mouseHeld && locked) pCast(L, 0);
    if (touchFire !== null) pCast(L, 0);
  }
  let padBlock = false, padJump = false, padMove = false;
  const pads = getPads();
  const pi = L.src === 'kbm' ? (locals.length === 1 ? 0 : -1) : L.src.pad;
  const p = pi >= 0 ? pads[pi] : null;
  if (p) {
    const s = readPad(p, L);
    if (s.mx || s.mz) { ix = s.mx; iz = s.mz; }
    L.yaw -= (s.lx * Math.abs(s.lx) * 4 * dt + s.lx * 1.2 * dt) * SET.padSens; L.pitch = Math.max(-.3, Math.min(1.05, L.pitch + s.ly * 1.9 * dt * SET.padSens * (SET.invY ? -1 : 1)));
    if (s.auraDown) auraPress(L);
    if (s.heavy) pHeavyDown(L);
    if (s.heavyUp) pHeavyUp(L);
    if (s.lock) pLock(L);
    if (s.taunt && f.alive && state === 'play') f.cast(11, new V3(Math.sin(f.yaw), 0, Math.cos(f.yaw)));
    padBlock = s.block; padJump = s.jumpHeld; padMove = s.moveHeld;
    s.fire.forEach((on, i) => { if (on) pCast(L, i); });
    if (s.jump) pJump(L);
    if (s.auraUp) auraRelease(L);
    if (s.dodge) pDodge(L);
  }
  L.chainT = (L.chainT || 0) - dt;
  { const held = ((L.src === 'kbm' || L.src.kbm) && keys.Space) || padJump || (L === locals[0] && jumpTouch !== null);
    if (L.jumpBuf > 0) { L.jumpBuf -= dt; if (f.grounded) { L.jumpBuf = 0; pJump(L); } }
    if (L.dodgeBuf > 0) { L.dodgeBuf -= dt; if (f.dodgeCd <= 0 && tryDodge(L)) L.dodgeBuf = 0; }
    if (f.jumpCut && !held && f.vy > 0) { f.vy *= .5; f.jumpCut = false; }
    { const mh = ((L.src === 'kbm' || L.src.kbm) && (keys.ShiftLeft || keys.ShiftRight || keys.Digit4 || keys.KeyF)) || padMove || (L === locals[0] && moveTouch !== null);
      if (f.slam && f.el === 'air' && mh && !f.grounded && f.vy <= 0 && f.alive) {
        if (f.hover > 0) { f.hover -= dt; f.vy = 0; f.kb.multiplyScalar(Math.exp(-4 * dt)); for (let _pn = PN(dt * 30); _pn > 0; _pn--) dust.emit(f.pos.clone().add(rv(.7, .1)), new V3(R(-.5, .5), -R(2, 4), R(-.5, .5)), COL.air, R(.3, .6), .5, 0, .5, 2); }
        else if (f.vy < -2.2) { f.vy = -2.2; if (Math.random() < dt * 25) dust.emit(f.pos.clone().add(rv(.6, .2)), new V3(0, -2, 0), COL.air, R(.3, .6), .4, 0, .5, 2); }
      } }
    if (f.glide && !f.grounded && held && f.vy < -2.2) { f.vy = -2.2; if (Math.random() < dt * 25) dust.emit(f.pos.clone().add(rv(.6, .2)), new V3(0, -2, 0), COL.air, R(.3, .6), .4, 0, .5, 2); } }
  { const kb = L.src === 'kbm' || L.src.kbm; const want = padBlock || (kb && (rmbHeld || keys.KeyV)) || (L === locals[0] && blockTouch !== null);
    if (want && !L.wantB && !f.grounded && f.alive && state === 'play' && f.pos.y - (f.floor || 0) > 1.2 && !f.pound) f.cast(10, new V3(Math.sin(f.yaw), 0, Math.cos(f.yaw)));
    L.wantB = want;
    if (want && !f.blocking && f.grounded && f.alive && state === 'play' && f.burrow <= 0 && f.flow > 5 && f.dodgeT <= 0) { f.blocking = true; f.blockStart = GT.value; f.streamT = 0; }
    else if (!want) f.blocking = false; }
  if (L.lock) {
    if (!L.lock.alive || L.lock.burrow > 0 || !fighters.includes(L.lock)) L.lock = pickLock(L, L.lock);
    if (L.lock) { const v = L.lock.pos.clone().sub(f.pos); let dyaw = Math.atan2(v.x, v.z) - L.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); L.yaw += dyaw * Math.min(1, dt * 10); }
  }
  f.mv.copy(fwd).multiplyScalar(iz).addScaledVector(right, ix);
  if (f.mv.lengthSq() > 1) f.mv.normalize();
  { const full = f.mv.lengthSq() > .8 && !f.blocking && f.streamT <= 0 && f.alive && state === 'play';
    if (!full) f.runT = 0; else if (f.grounded) f.runT += dt;
    // momentum: come out of a roll still holding a direction and you go straight into a sprint
    if (f.chainSprint > 0) { f.chainSprint -= dt; if (full && f.dodgeT <= 0 && f.grounded) { f.chainSprint = 0; if (f.runT < .81) { f.runT = .81; f.hv.multiplyScalar(1.15); dustRing(f.pos, 8, 1.4); callout(L, 'Roll into sprint'); } } }
    f.gT = f.grounded ? (f.gT || 0) + dt : 0;
    const was = f.sprint, wasT = f.trav; f.sprint = full && f.runT > .8; f.trav = f.sprint && f.runT > 2; // sprinting and element travel are free: Flow is kept for moves, dodges and blocks
    if (f.sprint && !was) { callout(L, 'Sprint'); if (f.grounded && !REPLAY) { footPuff(f, 0, 1.6); footPuff(f, 1, 1.6); const bk = new V3(-Math.sin(f.yaw), 0, -Math.cos(f.yaw)), sd = new V3(bk.z, 0, -bk.x), c = f.pos.clone().setY((f.floor || 0) + .15).addScaledVector(bk, .3); for (let k = 0; k < (FXK < .6 ? 6 : 12); k++) { const a = (k / 11 - .5) * 2.2; dust.emit(c.clone(), bk.clone().multiplyScalar(R(2.5, 4) * Math.cos(a)).addScaledVector(sd, Math.sin(a) * R(2.5, 4)).add(new V3(0, R(.3, .9), 0)), COL.dirt2, R(.3, .5), R(.4, .55), 0, .55, 1); } } } // kicking into a sprint: both feet dig in and throw a fan of dust out behind
    if (f.trav && !wasT) { callout(L, (TRAV[f.el] || {}).n || 'Travel'); rumble(L, .1, .3, 80); if (!REPLAY && ELS[f.el]) { const ec = ghostCol(f.el).multiplyScalar(1.15), c = f.pos.clone().setY((f.floor || 0) + .25), nr = FXK < .6 ? 12 : 24; for (let k = 0; k < nr; k++) { const a = k / nr * Math.PI * 2; glow.emit(c.clone(), new V3(Math.cos(a) * R(5, 7), R(.2, .8), Math.sin(a) * R(5, 7)), ec, R(.1, .16), R(.3, .45), 0); } shock(c.clone().setY(.08), ELS[f.el].col, 2.4, .35); } } } // breaking into element travel bursts a ring of the element's light out across the ground
  if (f.streamT > 0) { f.aim.copy(L.aimDir()); f.yaw = Math.atan2(f.aim.x, f.aim.z); }
  else if (f.castT <= 0 && f.mv.lengthSq() > .01) f.yaw = Math.atan2(f.mv.x, f.mv.z);
}
