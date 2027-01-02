// Menu hero and fighter portraits
// Your chosen fighter stands in the arena behind the menu, in the skin you picked, turning to face the camera
let MHERO = null, MHERO_K = '';
function menuHeroTick(dt) {
  if (XR.on || typeof sel === 'undefined' || !MODEL) return;
  const el = sel[0] && ELS[sel[0]] ? sel[0] : null; let sk = 'team'; try { sk = mySkin(el); } catch (e) {}
  const k = el + '|' + sk;
  if (k !== MHERO_K) { MHERO_K = k; menuHeroDrop(); if (!el) return; try { MHERO = new F('menuhero', 0, el, '', 'bot', sk); MHERO.menuHero = true; MHERO.aura = 100; } catch (e) { console.warn('hero', e); MHERO = null; return; } }
  const f = MHERO; if (!f) return;
  const c = menuCam.position, fx = -c.x / 30, fz = -c.z / 30, rx = -fz, rz = fx, d = MOBILE ? 8.5 : 7.5, side = MOBILE ? 1.5 : 2.5;
  f.pos.set(c.x + fx * d + rx * side, 0, c.z + fz * d + rz * side); f.yaw = Math.atan2(c.x - f.pos.x, c.z - f.pos.z) - .35;
  const b = f.body; b.g.position.copy(f.pos); b.g.rotation.set(0, f.yaw, 0);
  try { f.animate(dt, 0); gearTick(f, dt, 0); if (f.halo) { f.halo.rotation.z += dt * 2; } } catch (e) {}
}
// fighter portraits for the element cards: each fighter is posed once in a small studio scene and rendered to an image
const PORTRAIT = {}, PORTQ = [];
let PORT = null;
function portraitTick() {
  if (!MODEL || XR.on) return;
  if (!PORT) { const ks = ['zeus', 'poseidon', 'thor', ...ELK.filter(k => !ELS[k].god)]; for (const k of ks) if (!PORTRAIT[k] && !PORTQ.includes(k)) PORTQ.push(k); if (!PORTQ.length) return;
    const ps = new THREE.Scene(); ps.environment = scene.environment;
    ps.add(new THREE.HemisphereLight(0xfff0e0, 0x302820, .9)); const key = new THREE.DirectionalLight(0xfff2e0, 1.5); key.position.set(-2, 3, 3); ps.add(key); const rim = new THREE.DirectionalLight(0x9ac8ff, 1.6); rim.position.set(2.5, 2, -3); ps.add(rim);
    const cam = new THREE.PerspectiveCamera(28, 256 / 320, .1, 50); cam.position.set(.4, 1.75, 4.6); cam.lookAt(0, 1.45, 0);
    PORT = { ps, cam, rt: new THREE.WebGLRenderTarget(256, 320, { samples: 0 }), buf: new Uint8Array(256 * 320 * 4), cv: document.createElement('canvas') }; PORT.cv.width = 256; PORT.cv.height = 320; }
  const el = PORTQ.shift(); if (!el) { PORT.rt.dispose(); PORT = null; return; }
  let f = null;
  try {
    f = new F('portrait', 0, el, '', 'bot', 'team'); f.menuHero = true; f.aura = 0;
    const b = f.body; scene.remove(b.g); PORT.ps.add(b.g); if (b.hand && b.hand.parent === scene) { scene.remove(b.hand); PORT.ps.add(b.hand); }
    f.pos.set(0, 0, 0); f.yaw = -.35; b.g.position.set(0, 0, 0); b.g.rotation.set(0, -.35, 0);
    f.animate(1 / 60, 0); gearTick(f, 1 / 60, 0); b.g.updateMatrixWorld(true); b.g.position.set(0, 0, 0); b.g.rotation.set(0, -.35, 0); b.g.updateMatrixWorld(true);
    if (b.ring) b.ring.visible = false; if (b.blob) b.blob.visible = false;
    const old = renderer.getRenderTarget(), oc = renderer.getClearColor(new THREE.Color()), oa = renderer.getClearAlpha(), osm = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(PORT.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(PORT.ps, PORT.cam);
    renderer.readRenderTargetPixels(PORT.rt, 0, 0, 256, 320, PORT.buf); renderer.setRenderTarget(old); renderer.setClearColor(oc, oa); renderer.shadowMap.autoUpdate = osm;
    const x = PORT.cv.getContext('2d'), img = x.createImageData(256, 320), d = img.data, B = PORT.buf, ex = (renderer.toneMappingExposure || 1) * 1.4;
    const enc = v => { v = v * ex; v = v / (1 + v * .35); return 255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055); };
    for (let y = 0; y < 320; y++) for (let xx = 0; xx < 256; xx++) { const si = ((319 - y) * 256 + xx) * 4, di = (y * 256 + xx) * 4; d[di] = enc(B[si] / 255); d[di + 1] = enc(B[si + 1] / 255); d[di + 2] = enc(B[si + 2] / 255); d[di + 3] = B[si + 3]; }
    x.putImageData(img, 0, 0); PORTRAIT[el] = PORT.cv.toDataURL('image/png');
    document.querySelectorAll(`.card[data-el="${el}"] .pt`).forEach(im => { im.src = PORTRAIT[el]; im.classList.add('on'); });
  } catch (e) { console.warn('portrait', el, e); PORTRAIT[el] = PORTRAIT[el] || ''; }
  if (f) { try { const b = f.body; PORT.ps.remove(b.g); if (b.hand) PORT.ps.remove(b.hand); b.g.traverse(o => { if (o.isMesh && o.userData.kit) o.geometry.dispose(); }); f.destroy(); } catch (e) {} }
}
function menuHeroDrop() { if (MHERO) { try { MHERO.body.g.traverse(o => { if (o.isMesh && o.userData.kit) o.geometry.dispose(); }); MHERO.destroy(); } catch (e) {} MHERO = null; } }
