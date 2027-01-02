// Weather and time of day

// Weather: rolled per round. Each one powers up two element types by 20%.
const WEATHER = {
  storm: { n: 'Thunderstorm', b: ['lightning', 'water'], fog: .55, dark: .55, col: 0x55606e },
  heat: { n: 'Heat wave', b: ['fire', 'sand'], fog: .8, dark: 1.12, col: 0xd08a4a },
  fog: { n: 'Thick fog', b: ['shadow', 'plant'], fog: .28, dark: .8, col: 0x9aa0a8 },
  gale: { n: 'Gale', b: ['air', 'earth'], fog: .85, dark: .9, col: 0xb8c4cc },
  sun: { n: 'Blazing sun', b: ['light', 'metal'], fog: 1, dark: 1.18, col: 0xfff0c0 }
};
let WX = null, WXNET = null, PHASE = 0;
function wxMult(src) { return WX && src && src.el && WEATHER[WX].b.includes(tp(src.el)) ? 1.2 : 1; }
const ATMOS_BASE = {};
function applyAtmos() {
  const M = CUR, U = skyMesh.material.uniforms, S = M.sky, W = WX ? WEATHER[WX] : null;
  const night = PHASE === 2 && !S.night, dusk = PHASE === 1;
  const k = (W ? W.dark : 1) * (night ? .55 : dusk ? .85 : 1);
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  let zen = S.zen, hor = S.hor;
  if (dusk) { zen = mix(zen, [.18, .12, .3], .5); hor = mix(hor, [1, .45, .25], .55); }
  if (night) { zen = mix(zen, [.01, .02, .06], .8); hor = mix(hor, [.08, .1, .2], .75); }
  if (W) { const wc = new THREE.Color(W.col); zen = mix(zen, [wc.r * .6, wc.g * .6, wc.b * .6], WX === 'sun' ? .1 : .45); hor = mix(hor, [wc.r, wc.g, wc.b], WX === 'sun' ? .15 : .5); }
  U.zen.value.set(...zen); U.hor.value.set(...hor); U.night.value = night ? 1 : S.night;
  U.cl.value = WX === 'storm' || WX === 'fog' ? .85 : WX === 'sun' ? .2 : S.cl;
  sun.color.set(M.sun[0]); if (dusk) sun.color.lerp(new THREE.Color(0xff9a5a), .5); if (night) sun.color.lerp(new THREE.Color(0x9ab8ff), .7);
  sun.intensity = M.sun[1] * (night ? .35 : dusk ? .75 : 1) * (W ? W.dark : 1);
  hemi.intensity = M.hemi[2] * (night ? .6 : dusk ? .85 : 1);
  scene.fog.color.set(M.fog[0]); if (W) scene.fog.color.lerp(new THREE.Color(W.col), .5); if (night) scene.fog.color.multiplyScalar(.45); else if (dusk) scene.fog.color.lerp(new THREE.Color(0xc07050), .25);
  scene.fog.near = M.fog[1] * (W ? W.fog : 1); scene.fog.far = M.fog[2] * (W ? W.fog : 1);
  renderer.toneMappingExposure = M.exp * Math.min(1.1, Math.max(.8, k));
  const tint = $('tint'), tc = night ? ['#5a6aa8', .6] : dusk ? ['#ffb48a', .4] : WX === 'storm' ? ['#8a96b0', .45] : WX === 'heat' ? ['#ffd2a0', .3] : WX === 'gale' ? ['#d8dde2', .2] : ['#fff', 0];
  if (tint) { tint.style.background = tc[0]; tint.style.opacity = tc[1]; }
  const el = $('wx');
  if (el) { el.textContent = W ? `${W.n}: ${W.b.map(t => TNAME[t]).join(' & ')} +20%` : ''; el.classList.toggle('hide', !W); }
}
function resetAtmos() { WX = null; PHASE = 0; applyAtmos(); }
function rollRound() {
  if (tut || PRACTICE || STORYCH != null) { WX = null; PHASE = STORYCH != null && STORY[STORYCH].m === 'shadow' ? 2 : 0; }
  else {
    PHASE = (score[0] + score[1]) % 3;
    if (NET.on && !NET.host) WX = WXNET && WEATHER[WXNET] ? WXNET : null;
    else { const ks = Object.keys(WEATHER); WX = Math.random() < .45 ? null : ks[Math.floor(Math.random() * ks.length)]; if (NET.on && G) G.wx = WX; }
  }
  applyAtmos();
  if (WX) setTimeout(() => feed(`${WEATHER[WX].n}! ${WEATHER[WX].b.map(t => TNAME[t]).join(' and ')} hit 20% harder`), 400);
  if (PHASE && !tut) setTimeout(() => feed(PHASE === 1 ? 'The sun is setting' : 'Night falls on the arena'), 900);
  orbSeed = NET.on ? hashStr(String(NET.mid) + ':' + NET.rid) : (Math.random() * 1e9) | 0; orbNext = 0; orbIdx = 0;
}
let wxT = 0;
function weatherTick(dt) {
  if (!WX || !locals.length) return;
  const c = locals[0].f.pos;
  if (WX === 'storm') {
    for (let i = 0; i < 6; i++) for (let _pn = PN(dt * 60); _pn > 0; _pn--) dust.emit(new V3(c.x + R(-22, 22), R(10, 16), c.z + R(-22, 22)), new V3(-2, -28, -1), C(0xa8c0e0), R(.05, .09), .55, 0, .55);
    if (Math.random() < dt * .2) { const a = R(0, 6.3), d = R(60, 140), top = new V3(c.x + Math.cos(a) * d, 70, c.z + Math.sin(a) * d); boltLine(top, top.clone().add(new V3(R(-8, 8), -R(45, 65), R(-8, 8))), .3, .5); flashAt(top.clone().setY(40), 0xdfe8ff, 3, .3, 200); sfxThunder(top, .35); stormFlash(); }
  } else if (WX === 'heat') { if (Math.random() < dt * 25) glow.emit(new V3(c.x + R(-20, 20), .3, c.z + R(-20, 20)), new V3(0, R(1, 2.5), 0), C(0xffb070), R(.08, .16), R(1.2, 2), -.3, .5); }
  else if (WX === 'fog') { if (Math.random() < dt * 8) dust.emit(new V3(c.x + R(-18, 18), R(.3, 2.5), c.z + R(-18, 18)), new V3(R(-.4, .4), 0, R(-.4, .4)), C(0xc8ccd0), R(2.5, 4.5), R(2, 3.5), 0, .18, 1.5); }
  else if (WX === 'gale') { for (let _pn = PN(dt * 30); _pn > 0; _pn--) dust.emit(new V3(c.x - 20, R(.3, 5), c.z + R(-20, 20)), new V3(R(14, 22), R(-.5, .5), R(-2, 2)), Math.random() < .4 ? COL.leaf || COL.dirt2 : COL.dirt2, R(.08, .2), R(1.2, 2), 0, .7); }
  else if (WX === 'sun') { if (Math.random() < dt * 10) glow.emit(new V3(c.x + R(-18, 18), R(1, 6), c.z + R(-18, 18)), new V3(0, R(.2, .6), 0), C(0xfff2a8), R(.06, .12), R(1.5, 2.5), 0, .6); }
}
