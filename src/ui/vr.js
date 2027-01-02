// Headset play (only on the /vr/ page)
// ---------- VR (WebXR, Meta Quest): only active on the /vr/ page ----------

// First person. Left stick moves (where you look), right stick snap-turns, you aim with your right hand.
// Touch controllers are turned into a standard gamepad so every existing control path (combos, buffer, block, grabs) just works.
const VRPAGE = !!window.FLOW_VR;
const XR = { on: false, session: null, rig: null, cam: null, pad: null, turn: 0, turnHeld: false, aimDir: new V3(0, 0, -1), aimPos: new V3(), ctl: [], hud: null, hudT: 0, ban: null, banTxt: '', bodyHidden: null };
function xrInit() {
  if (XR.rig) return;
  renderer.xr.enabled = true;
  if (renderer.xr.setFoveation) renderer.xr.setFoveation(1);
  XR.rig = new THREE.Group(); scene.add(XR.rig);
  XR.cam = new THREE.PerspectiveCamera(70, 1, .05, 900); XR.rig.add(XR.cam);
  sun.shadow.camera.layers.enable(5);
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i), g = renderer.xr.getControllerGrip(i); XR.rig.add(c, g);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); halo.scale.setScalar(.2); orb.add(halo);
    g.add(orb);
    const ray = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, 0, 0), new V3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35 })); ray.scale.z = 4; ray.visible = false; c.add(ray);
    const C = { c, g, orb, halo, ray, hand: '' }; XR.ctl.push(C);
    c.addEventListener('connected', e => { C.hand = e.data.handedness; ray.visible = C.hand === 'right'; if (C.hand === 'left' && XR.hud) g.add(XR.hud); });
    c.addEventListener('disconnected', () => { C.hand = ''; });
  }
  // wrist HUD on the left hand, round banners floating ahead
  const mk = (w, h, cw, ch) => { const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const t = new THREE.CanvasTexture(cv); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); m.renderOrder = 10; m.userData = { cv, t, x: cv.getContext('2d') }; return m; };
  XR.hud = mk(.2, .12, 400, 240); XR.hud.position.set(0, .06, .07); XR.hud.rotation.set(-1.1, 0, 0);
  XR.ban = mk(2.4, .6, 960, 240); XR.ban.position.set(0, 2.2, -3.2); XR.ban.visible = false; XR.rig.add(XR.ban);
}
async function xrEnter() {
  if (!navigator.xr) { alert('VR needs the Meta Quest browser (or another WebXR browser). Open this page there.'); return; }
  try {
    xrInit();
    const ses = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
    renderer.xr.setReferenceSpaceType('local-floor');
    await renderer.xr.setSession(ses);
    XR.session = ses; XR.on = true; XR.turn = 0;
    if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    unlockAudio();
    ses.addEventListener('end', xrEnded);
    renderer.setAnimationLoop(frame);
    if (state === 'menu' && mode !== 'online' && !$('play').disabled) $('play').click();
    else if (state === 'menu') xrBanner('Waiting for the host to start');
  } catch (e) { console.warn(e); alert('Could not start VR: ' + (e && e.message || e)); }
}
function xrEnded() {
  XR.on = false; XR.session = null; renderer.setAnimationLoop(null);
  if (XR.bodyHidden) { XR.bodyHidden.traverse(o => o.layers.set(0)); XR.bodyHidden = null; }
  if (XR.ban) XR.ban.visible = false;
  last = performance.now(); requestAnimationFrame(frame);
  if (state !== 'menu' && mode !== 'online') toMenu();
  resize();
}
function xrBanner(t) {
  if (!XR.ban || XR.banTxt === t) return; XR.banTxt = t;
  const { x, cv, t: tex } = XR.ban.userData; x.clearRect(0, 0, cv.width, cv.height);
  XR.ban.visible = !!t; if (!t) return;
  x.font = '900 110px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = 'rgba(0,0,0,.75)'; x.fillStyle = '#fff';
  const lines = t.split('\n'); lines.forEach((ln, i) => { const y = cv.height / 2 + (i - (lines.length - 1) / 2) * 110; x.font = (i ? '700 64px' : '900 110px') + ' system-ui, sans-serif'; x.strokeText(ln, cv.width / 2, y); x.fillText(ln, cv.width / 2, y); });
  tex.needsUpdate = true;
}
const XRLBL = ['R Trig', 'L Trig', 'L Grip', 'X', 'Y hold'];
function xrHud(L) {
  const { x, cv, t } = XR.hud.userData, f = L.f; x.clearRect(0, 0, cv.width, cv.height);
  x.fillStyle = 'rgba(10,12,20,.78)'; x.beginPath(); x.roundRect ? x.roundRect(0, 0, cv.width, cv.height, 22) : x.rect(0, 0, cv.width, cv.height); x.fill();
  const bar = (y, v, col, lbl) => { x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(110, y, 270, 22); x.fillStyle = col; x.fillRect(110, y, 270 * Math.max(0, Math.min(1, v / 100)), 22); x.fillStyle = '#fff'; x.font = '700 22px system-ui'; x.textAlign = 'left'; x.fillText(lbl, 16, y + 19); };
  bar(16, f.hp, '#5fd36a', 'HP ' + Math.ceil(f.hp)); bar(50, f.aura, f.aura >= 100 ? '#ff7af0' : '#a26bff', 'Aura'); bar(84, f.flow, '#4fc3ff', 'Flow');
  f.E.ab.forEach((a, i) => {
    const bx = 10 + i * 77, by = 122, ok = a.ult ? f.aura >= 100 : f.cd[i] <= 0 && f.flow >= a.c;
    x.fillStyle = ok ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.06)'; x.fillRect(bx, by, 72, 106);
    if (!a.ult && f.cd[i] > 0) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(bx, by, 72, 106 * Math.min(1, f.cd[i] / a.cd)); }
    x.fillStyle = ok ? '#fff' : '#999'; x.textAlign = 'center'; x.font = '800 15px system-ui'; x.fillText(XRLBL[i], bx + 36, by + 22);
    x.font = '600 14px system-ui'; const w = a.n.split(' '); w.slice(0, 3).forEach((ww, k) => x.fillText(ww, bx + 36, by + 50 + k * 18));
  });
  t.needsUpdate = true;
}
const _xq = new THREE.Quaternion(), _xv = new V3(), _xs = new V3();
function xrTick(L, dt) {
  const f = L.f;
  if (XR.bodyHidden !== f.body.g) { if (XR.bodyHidden) XR.bodyHidden.traverse(o => o.layers.set(0)); f.body.g.traverse(o => o.layers.set(5)); XR.bodyHidden = f.body.g; const col = new THREE.Color(f.E.col); XR.ctl.forEach(C => { C.orb.material.color.copy(col).multiplyScalar(1.5); C.halo.material.color.copy(col); }); }
  // synthetic standard-mapping gamepad from the Touch controllers
  const btn = []; for (let i = 0; i < 17; i++) btn.push({ pressed: false, value: 0 });
  const set = (i, b) => { if (b) { btn[i] = { pressed: !!b.pressed || b.value > .5, value: b.value || 0 }; } };
  const axes = [0, 0, 0, 0]; let rx = 0;
  if (XR.session) for (const src of XR.session.inputSources) {
    const gp = src.gamepad; if (!gp) continue; const B = gp.buttons, A = gp.axes;
    const sx = A.length >= 4 ? A[2] : A[0] || 0, sy = A.length >= 4 ? A[3] : A[1] || 0;
    if (src.handedness === 'right') { set(7, B[0]); set(10, B[1]); set(0, B[4]); set(1, B[5]); set(2, B[3]); rx = sx; }
    else if (src.handedness === 'left') { set(3, B[0]); set(5, B[1]); set(4, B[4]); set(6, B[5]); set(11, B[3]); axes[0] = sx; axes[1] = sy; }
  }
  XR.pad = { connected: true, id: 'xr', mapping: 'standard', buttons: btn, axes };
  // snap turn
  if (Math.abs(rx) > .7) { if (!XR.turnHeld) { XR.turnHeld = true; XR.turn -= Math.sign(rx) * Math.PI / 6; } } else if (Math.abs(rx) < .3) XR.turnHeld = false;
  // the rig stands where your fighter stands; the headset adds your real height
  XR.rig.position.set(f.pos.x, f.burrow > 0 ? f.pos.y - .9 : f.pos.y, f.pos.z); XR.rig.rotation.y = XR.turn;
  XR.rig.updateMatrixWorld(true);
  const xc = renderer.xr.getCamera(); xc.getWorldDirection(_xv);
  L.yaw = Math.atan2(_xv.x, _xv.z); L.cam.position.setFromMatrixPosition(xc.matrixWorld); L.cam.quaternion.setFromRotationMatrix(xc.matrixWorld); L.cam.updateMatrixWorld(true);
  // aim with the right hand
  const R = XR.ctl.find(C => C.hand === 'right') || XR.ctl[0];
  if (R) { R.c.updateMatrixWorld(true); XR.aimPos.setFromMatrixPosition(R.c.matrixWorld); R.c.getWorldQuaternion(_xq); XR.aimDir.set(0, 0, -1).applyQuaternion(_xq).normalize(); }
  if (f.alive && f.castT <= 0 && f.mv.lengthSq() < .01) f.yaw = L.yaw;
  XR.hudT -= dt; if (XR.hudT <= 0) { XR.hudT = .12; xrHud(L); }
  const bt = $('banner').firstChild ? [...$('banner').children].map(e => e.textContent).filter(Boolean).join(' ') : ''; xrBanner(state === 'play' && !bt ? '' : bt.replace(/(\d+\s*–\s*\d+)$/, '\n$1'));
}
function xrPulse(strong, ms) {
  if (!XR.session) return;
  for (const src of XR.session.inputSources) { const h = src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0]; if (h && h.pulse) h.pulse(Math.min(1, strong), ms); }
}
if (VRPAGE) {
  document.title = 'Aura Flow VR';
  const b = document.createElement('button'); b.id = 'vrBtn'; b.className = 'go'; b.textContent = 'Enter VR';
  b.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:50;font-size:20px;padding:14px 26px';
  b.onclick = () => xrEnter(); document.body.append(b);
  const n = document.createElement('div'); n.style.cssText = 'position:fixed;right:18px;bottom:78px;z-index:50;max-width:320px;font-size:13px;background:#0009;padding:10px 12px;border-radius:10px;line-height:1.4';
  n.innerHTML = '<b>Quest controls</b><br>Left stick move, right stick turn, aim with your right hand.<br>R trigger attack, R grip block (attack while blocking = grab), A jump (again = escape), B dodge, R stick click heavy.<br>L trigger / L grip / X = specials, hold Y = Aura (release for ult), L stick click lock-on.';
  document.body.append(n);
  if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!ok) { b.textContent = 'Enter VR (needs a headset)'; } }).catch(() => {});
  setInterval(() => { b.style.display = XR.on ? 'none' : ''; n.style.display = state === 'menu' && !XR.on ? '' : 'none'; }, 500);
}
