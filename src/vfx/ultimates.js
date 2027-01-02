// The show around each element's ultimate
// ---------- Ultimate set pieces: each element's ultimate gets its own moving show on top of the shockwave ----------
const ULTFX = [];
const ROOTGEO = (() => { // one gnarled root arching out of the ground, tapering to a point (length 1 along +x, scaled per cast)
  const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(new V3(.12 + t * .88, -.06 + Math.sin(t * Math.PI) * .16 + Math.sin(t * 11) * .012, Math.sin(t * 7.3) * .03)); }
  const cv = new THREE.CatmullRomCurve3(pts), seg = 32, rad = 6, g = new THREE.TubeGeometry(cv, seg, 1, rad, false), q = g.attributes.position;
  for (let j = 0; j <= seg; j++) { const c = cv.getPointAt(j / seg), w = (.055 * (1 - j / seg * .9)) * (1 + Math.sin(j * 1.7) * .12); for (let r = 0; r <= rad; r++) { const i = j * (rad + 1) + r; q.setXYZ(i, c.x + (q.getX(i) - c.x) * w, c.y + (q.getY(i) - c.y) * w, c.z + (q.getZ(i) - c.z) * w); } }
  g.computeVertexNormals(); return g; })();
const ULTBLADE = new THREE.MeshStandardMaterial({ color: 0xe8eef4, metalness: .7, roughness: .3, emissive: 0x3a4a5c, emissiveIntensity: .8, envMapIntensity: 1.8 });
const ROOTMAT = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x5a3e22).convertSRGBToLinear(), roughness: .9, flatShading: true, emissive: 0x0c1a06, emissiveIntensity: .4 });
const ROOTLEAF = (() => { const parts = []; for (let k = 0; k < 9; k++) { const t = .15 + k * .085, lf = new THREE.CircleGeometry(.03, 5); lf.scale(.55, 1.2, 1); lf.rotateX(-1.2 + R(-.4, .4)); lf.rotateY(R(0, 6.28)); lf.translate(.12 + t * .88, -.04 + Math.sin(t * Math.PI) * .16 + .03, R(-.03, .03)); parts.push(lf.toNonIndexed()); } return mergeGeos(parts); })();
const ROOTLEAFMAT = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x4f8a2c).convertSRGBToLinear(), roughness: .8, side: THREE.DoubleSide, flatShading: true, emissive: 0x0a2006, emissiveIntensity: .3 });
function ultFx(o, a) {
  const g = new THREE.Group(); g.position.set(o.pos.x, 0, o.pos.z); scene.add(g);
  if (a.vis === 'metal') { // blade storm: three tiers of spinning steel stars whirl outward in a spiral
    const bl = []; for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(pGeo.blade, ULTBLADE); m.scale.setScalar(1.5 - ring * .2); g.add(m); bl.push({ m, a0: k / 8 * 6.283 + ring * .4, h: .9 + ring * .7, dir: ring % 2 ? -1 : 1 }); }
    for (let k = 0; k < 3; k++) decal(o.pos, 0x2a2e34, a.rad * (.45 + k * .25), 6, .5, false, 'scratch');
    ULTFX.push({ g, t: 0, life: .95, up(u, k) {
      const e = 1 - Math.pow(1 - Math.min(1, k / .8), 3), r = 1 + (a.rad - 1) * e, sc = k > .8 ? (1 - k) / .2 : 1;
      for (const b of bl) { const ang = b.a0 + b.dir * (k * 7); b.m.position.set(Math.cos(ang) * r, b.h, Math.sin(ang) * r); b.m.rotation.set(Math.sin(ang) * .25, u.t * 40 * b.dir, 0); b.m.scale.setScalar(sc * (1.5 - (b.h - .9) / .7 * .2));
        if (PR(.35)) glow.emit(b.m.getWorldPosition(new V3()), rv(2, 1), Math.random() < .5 ? COL.light2 || COL.bolt : COL.ice, R(.15, .3), .2); }
    } });
  } else if (a.vis === 'plant') { // overgrowth: thick roots burst out of the ground in every direction, hold, then sink back
    const n = 16, roots = []; for (let k = 0; k < n; k++) { const ang = k / n * 6.283 + R(-.15, .15), len = a.rad * R(.85, 1.08), th = R(.8, 1.25);
      const r = new THREE.Group(); r.rotation.y = -ang; const m = new THREE.Mesh(ROOTGEO, ROOTMAT), lf = new THREE.Mesh(ROOTLEAF, ROOTLEAFMAT); m.castShadow = true; r.add(m, lf); r.scale.set(.001, len * th * .9, len); g.add(r); roots.push({ r, ang, len, th, d: R(0, .12) }); }
    decal(o.pos, 0x2a4a18, a.rad * .9, 7, .5, false, 'leaves'); decal(o.pos, 0x3a2a18, a.rad * .55, 7, .55, false, 'crack');
    ULTFX.push({ g, t: 0, life: (a.root || 1.6) + .9, up(u, k, dt) {
      const T = u.t, hold = u.life - .5;
      for (const q of roots) { const gk = Math.min(1, Math.max(0, (T - q.d) / .32)), e = 1 - Math.pow(1 - gk, 3), sink = T > hold ? Math.min(1, (T - hold) / .45) : 0;
        q.r.scale.set(q.len * e, q.len * q.th * .9 * e, q.len * q.th * e); q.r.position.y = -sink * 1.2;
        if (gk < 1 && PR(.8)) { const tip = q.len * e; dust.emit(new V3(o.pos.x + Math.cos(q.ang) * tip, .2, o.pos.z + Math.sin(q.ang) * tip), new V3(Math.cos(q.ang) * 3, R(2, 4), Math.sin(q.ang) * 3), Math.random() < .5 ? COL.dirt : COL.dirt2, R(.4, .8), .6, 14); } }
    } });
  } else if (a.vis === 'shadow') { // eclipse: a dome of darkness swells over everyone, a black sun hangs over it, then it collapses
    const dm = energyMat(new THREE.Color(.35, .18, .8), { dark: 1, c2: 0x05020c, bands: 4, speed: 1.2, ns: 1.6, flow: .6, pow: 1.1, a: .95, core: .5 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, 6.283, 0, Math.PI / 2), dm); g.add(dome);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 16), new THREE.MeshBasicMaterial({ color: 0x000000 })); sun.position.y = a.rad * .9; g.add(sun);
    const cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.9, .5, 2.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); cor.position.copy(sun.position); cor.scale.setScalar(7); g.add(cor);
    decal(o.pos, 0x0a0614, a.rad, 6, .75, false, 'ink');
    ULTFX.push({ g, t: 0, life: 1.7, dispose() { dome.geometry.dispose(); dm.dispose(); sun.geometry.dispose(); sun.material.dispose(); cor.material.dispose(); }, up(u, k) {
      const T = u.t, grow = 1 - Math.pow(1 - Math.min(1, T / .35), 3), out = T > 1.25 ? Math.min(1, (T - 1.25) / .45) : 0, r = a.rad * grow * (1 - out * .3);
      dome.scale.set(r, r * .8, r); dm.uniforms.op.value = 1 - out; sun.scale.setScalar(grow * (1 - out)); cor.material.opacity = (1 - out) * (.7 + Math.sin(T * 20) * .2); cor.scale.setScalar(7 * grow);
      if (PR(.6)) { const ang = R(0, 6.283), rr = R(0, r); glow.emit(new V3(o.pos.x + Math.cos(ang) * rr, .2, o.pos.z + Math.sin(ang) * rr), new V3(0, R(2, 5), 0), COL.shade, R(.4, .8), .6); }
    } });
  } else if (a.vis === 'light') { // solar flare: a pillar of sunlight slams down, then rays race out across the ground
    const pm = energyMat(new THREE.Color(2, 1.8, 1.1), { c2: 0xffc040, bands: 14, speed: 9, ns: 2, flow: 3, pow: .9, a: .9, core: .35 });
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 40, 32, 1, true), pm); pil.position.y = 20; g.add(pil);
    const rm = energyMat(new THREE.Color(1.8, 1.6, .9), { c2: 0xffe080, bands: 3, speed: 6, ns: 3, pow: .6, a: .9, core: .5 });
    const rays = []; for (let k = 0; k < 16; k++) { const ry = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), rm); ry.geometry.translate(.5, 0, 0); ry.geometry.rotateX(-Math.PI / 2); ry.rotation.y = -(k / 16 * 6.283 + R(-.1, .1)); ry.position.y = .12 + k * .002; g.add(ry); rays.push(ry); }
    decal(o.pos, 0xfff0b0, a.rad * .8, 4, .5, true, 'ring');
    ULTFX.push({ g, t: 0, life: 1.2, dispose() { pil.geometry.dispose(); pm.dispose(); rays.forEach(r => r.geometry.dispose()); rm.dispose(); }, up(u, k) {
      const T = u.t, pin = Math.min(1, T / .12), pout = T > .35 ? Math.min(1, (T - .35) / .5) : 0;
      pil.scale.set(.4 + pin * 2.6 - pout * 2.4, 1, .4 + pin * 2.6 - pout * 2.4); pm.uniforms.op.value = pin * (1 - pout);
      const re = 1 - Math.pow(1 - Math.min(1, Math.max(0, T - .1) / .5), 2), rf = T > .7 ? Math.min(1, (T - .7) / .5) : 0;
      rays.forEach((ry, i) => ry.scale.set(a.rad * 1.15 * re, 1, (.9 + (i % 2) * .5) * (1 - rf * .7))); rm.uniforms.op.value = (T > .1 ? 1 : 0) * (1 - rf);
    } });
  } else if (a.vis === 'sand') { // desert tomb: the ground turns into a spinning sinkhole of sand that drags everyone toward the middle
    const fg = new THREE.LatheGeometry([...Array(22).keys()].map(i => { const x = .04 + i / 21 * 1.02; return new THREE.Vector2(x, x > 1 ? .04 : .05 + Math.pow(x, 6) * .5); }), 64); const fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i), r = Math.hypot(x, z), ang = Math.atan2(z, x); if (r > .7) fp.setY(i, fp.getY(i) * (.55 + .45 * Math.abs(Math.sin(ang * 9 + r * 3))) + R(0, .05)); }
    paint(fg, (c, x, y, z) => { const r = Math.hypot(x, z), ang = Math.atan2(z, x), sw = Math.sin(ang * 5 + r * 16) > .25 ? 1 : 0; c.copy(HEDGE_SAND[0]).lerp(HEDGE_SAND[1], sw * .8).multiplyScalar(.25 + Math.pow(Math.min(1, r), .7) * .75); });
    const fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, transparent: true, side: THREE.DoubleSide });
    const fun = new THREE.Mesh(fg, fm); fun.receiveShadow = true; g.add(fun);
    decal(o.pos, 0x8a6a3a, a.rad, 7, .6, false, 'ripple');
    ULTFX.push({ g, t: 0, life: (a.root || 1.6) + .8, dispose() { fg.dispose(); fm.dispose(); }, up(u, k, dt) {
      const T = u.t, grow = 1 - Math.pow(1 - Math.min(1, T / .4), 3), out = T > u.life - .5 ? Math.min(1, (T - (u.life - .5)) / .5) : 0, r = a.rad * grow;
      fun.scale.set(r, .25 + grow * .8 * (1 - out), r); fun.rotation.y += dt * 3.2; fm.opacity = 1 - out;
      for (let j = 0; j < 3; j++) { const ang = R(0, 6.283), rr = R(.3, 1) * r; dust.emit(new V3(o.pos.x + Math.cos(ang) * rr, .15, o.pos.z + Math.sin(ang) * rr), new V3(-Math.sin(ang) * 6 - Math.cos(ang) * 3, R(.5, 2), Math.cos(ang) * 6 - Math.sin(ang) * 3), Math.random() < .5 ? COL.sand : COL.sand2, R(.4, .9), .7, 10); }
    } });
  } else if (a.vis === 'rock' || a.vis === 'ice') { // earthquake / glacier: waves of jagged stone or ice spires erupt outward ring by ring, then sink
    const ice = a.vis === 'ice', sp = [];
    for (let ring = 0; ring < 3; ring++) { const n = 7 + ring * 5, rr = a.rad * (.32 + ring * .3); for (let k = 0; k < n; k++) { const ang = k / n * 6.283 + ring * .37 + R(-.12, .12), m = new THREE.Mesh(SPIREGEO[k % 3], ice ? wallMat.ice : wallMat.stone);
      const h = (ice ? 2.6 : 2.8) * R(.7, 1.25) * (1.15 - ring * .18), w = (ice ? .55 : 1.5) * R(.8, 1.2); m.position.set(Math.cos(ang) * rr * R(.9, 1.1), 0, Math.sin(ang) * rr * R(.9, 1.1)); m.rotation.set(Math.sin(ang) * R(.15, .35), R(0, 6.28), -Math.cos(ang) * R(.15, .35), 'YXZ');
      m.castShadow = !ice; m.scale.set(w, .001, w); g.add(m); sp.push({ m, h, w, d: .05 + ring * .12 + R(0, .05) }); } }
    decal(o.pos, ice ? 0xbfeaff : 0x2a2016, a.rad * .95, 7, ice ? .55 : .7, ice, ice ? 'frost' : 'crack');
    ULTFX.push({ g, t: 0, life: ice ? (a.root || 2) + .7 : 1.6, up(u, k) {
      const T = u.t, hold = u.life - .45;
      for (const q of sp) { const gk = Math.min(1, Math.max(0, (T - q.d) / .14)), e = gk < 1 ? gk * (2 - gk) * 1.15 : 1, sink = T > hold ? Math.min(1, (T - hold) / .4) : 0; q.m.scale.set(q.w, Math.max(.001, q.h * Math.min(e, 1.15 - (e > 1 ? 0 : 0)) * (1 - sink)), q.w);
        if (gk > 0 && !q.fx) { q.fx = 1; const p = q.m.getWorldPosition(new V3()); if (ice) { glow.emit(p.clone().setY(.4), rv(2, 3), COL.ice, R(.5, .9), .5); dust.emit(p.clone().setY(.3), rv(2, 2), COL.ice2, R(.4, .8), .6, 6); } else { debris(p.clone().setY(.2), 'rock', 2, 5); dust.emit(p.clone().setY(.3), rv(3, 3), COL.dirt, R(.8, 1.4), .8, 12); } } }
    } });
  } else if (a.vis === 'inferno') { // inferno: a flame pillar erupts from the caster and a ring of fire rolls outward with the fireballs
    const fm = energyMat(new THREE.Color(1.7, .55, .1), { c2: 0xff2a00, bands: 5, speed: 7, ns: 3, flow: 3, pow: .8, a: .95, core: .3 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), fm); ring.geometry.translate(0, .5, 0); g.add(ring);
    const pm = energyMat(new THREE.Color(1.9, .75, .15), { c2: 0xff3a00, bands: 10, speed: 10, ns: 2.5, flow: 4, pow: .9, a: .9, core: .35 });
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(.6, 1.3, 9, 24, 1, true), pm); pil.position.y = 4.5; g.add(pil);
    decal(o.pos, 0x0c0604, a.rad * .55, 7, .7, false, 'scorch'); decal(o.pos, 0xff6a1a, a.rad * .5, 3, .55, true, 'embers');
    ULTFX.push({ g, t: 0, life: 1.1, dispose() { ring.geometry.dispose(); fm.dispose(); pil.geometry.dispose(); pm.dispose(); }, up(u, k) {
      const T = u.t, e = 1 - Math.pow(1 - Math.min(1, T / .75), 2), r = 1 + a.rad * e;
      ring.scale.set(r, 2.2 * (1 - e * .6), r); fm.uniforms.op.value = Math.min(1, T / .08) * (1 - Math.max(0, (T - .55) / .55));
      const pk = Math.min(1, T / .1), po = Math.max(0, (T - .3) / .5); pil.scale.set(1 + pk * .4 - po * .8, pk * (1 - po * .3), 1 + pk * .4 - po * .8); pm.uniforms.op.value = pk * (1 - Math.min(1, po));
      for (let j = 0; j < 4; j++) { const ang = R(0, 6.283); glow.emit(new V3(o.pos.x + Math.cos(ang) * r, .3, o.pos.z + Math.sin(ang) * r), new V3(Math.cos(ang) * 3, R(2, 5), Math.sin(ang) * 3), Math.random() < .5 ? COL.fire : COL.fire2, R(.5, 1), .45); }
    } });
  } else if (a.vis === 'storm') { // storm ultimates: a churning thundercloud rolls over the arena and lights up from inside with every strike
    g.position.set(0, 0, 0);
    const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: GT, op: { value: 0 }, c: { value: new THREE.Color(a.thor ? 0x2a3040 : 0x2a2838) }, c2: { value: new THREE.Color(a.thor ? .7 : .9, a.thor ? .85 : .85, a.thor ? 1.6 : 1.4) } },
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t;uniform float op;uniform vec3 c;uniform vec3 c2;varying vec2 vP;uniform float flv;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=vn(p)*a;p*=2.03;a*=.5;}return s;}
        void main(){float r=length(vP)/48.;float ang=atan(vP.y,vP.x)+t*.12+r*1.5;vec2 q=vec2(cos(ang),sin(ang))*r*6.;
          float n=fb(q+vec2(t*.15,0.));float a=smoothstep(.24,.55,n)*smoothstep(1.,.55,r)*op;
          vec3 col=mix(c,c*.5,n)+c2*flv*smoothstep(.45,.8,n)*1.6;
          gl_FragColor=vec4(col,min(.96,a*1.5));
          #include <encodings_fragment>
        }` });
    cm.uniforms.flv = { value: 0 };
    const cl = new THREE.Mesh(new THREE.CircleGeometry(48, 48), cm); cl.rotation.x = Math.PI / 2; cl.position.y = 26; g.add(cl);
    const cl2 = new THREE.Mesh(cl.geometry, cm); cl2.rotation.x = Math.PI / 2; cl2.position.y = 23; cl2.rotation.z = 1.7; cl2.scale.setScalar(.8); g.add(cl2);
    const life = (a.dur || 3) + 1.6;
    ULTFX.push({ g, t: 0, life, dispose() { cl.geometry.dispose(); cm.dispose(); }, up(u) {
      const T = u.t; cm.uniforms.op.value = Math.min(1, T / .6) * Math.min(1, (life - T) / .9); cm.uniforms.flv.value = STORMFLASH.v; cl.rotation.z += .002; cl2.rotation.z -= .003;
    } });
  } else { scene.remove(g); }
}
const SPIREGEO = [0, 1, 2].map(v => { const g = new THREE.ConeGeometry(.5, 1, 5 + v, 3); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y < .49) { q.setX(i, q.getX(i) * R(.75, 1.25)); q.setZ(i, q.getZ(i) * R(.75, 1.25)); q.setY(i, y + R(-.06, .06)); } } g.translate(0, .45, 0); g.computeVertexNormals(); return g; });
const HEDGE_SAND = [new THREE.Color(0xd8b070).convertSRGBToLinear(), new THREE.Color(0x9a7440).convertSRGBToLinear()];
function ultFxTick(dt) { for (let i = ULTFX.length - 1; i >= 0; i--) { const u = ULTFX[i]; u.t += dt; const k = u.t / u.life; if (k >= 1) { scene.remove(u.g); if (u.dispose) u.dispose(); ULTFX.splice(i, 1); continue; } u.up(u, k, dt); } }
function ultFxClear() { ULTFX.splice(0).forEach(u => { scene.remove(u.g); if (u.dispose) u.dispose(); }); }
// Dramatic camera for specials and Aura moves (local caster or bosses)
// ultimate cut-in: a fighter's portrait and the move's name sweep across the screen on a band in their element's colour (your team from the left, enemies from the right)
let CUTT = 0;
function ultCutin(f, a) {
  const el = $('cutin'); if (!el || XR.on || REPLAY || tut || !locals.length) return;
  if (!locals.some(L => L.f === f || L.f.pos.distanceTo(f.pos) < 60)) return;
  const mine = f.team === myTeam(), E = f.E;
  el.style.setProperty('--el', E.css); el.querySelector('b').textContent = a.n; el.querySelector('small').textContent = f.name || E.name;
  const im = el.querySelector('img'); if (PORTRAIT[f.el]) { im.src = PORTRAIT[f.el]; im.style.display = ''; } else im.style.display = 'none';
  el.className = mine ? '' : 'r'; void el.offsetWidth; el.classList.add('on'); clearTimeout(CUTT); CUTT = setTimeout(() => { el.className = mine ? '' : 'r'; }, 1300);
}
function specialCam(f, a) {
  if (REPLAY || tut || PRACTICE || CINE) return;
  if (!(a.ult || (a.ac && a.k !== 'tower'))) return;
  if (f.kind !== 'local' && !f.boss) return;
  CINE = { p: f.pos.clone(), start: performance.now(), dur: a.ult ? 900 : 600, sp: 1, follow: f };
  hitstop(a.ult ? .55 : .35, .35);
}
