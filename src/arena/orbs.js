// Power-up orbs
// ---------- Team combos, weather, day/night and power-up orbs ----------

// Power-up orbs: same schedule on every device (seeded per round).
const ORBS = [], ORB_T = {
  aura: { n: '+40 Aura', col: 0xc98bff }, shield: { n: 'Shield', col: 0x7fd8ff }, speed: { n: 'Speed boost', col: 0x9dff7a }
};
let orbSeed = 1, orbNext = 0, orbIdx = 0;
const orbGeo = new THREE.IcosahedronGeometry(.45, 1), orbRingGeo = new THREE.TorusGeometry(.75, .06, 8, 32);
// power-up orbs: a glowing glass bubble with the power's own icon spinning inside, a beam of light marking it from across the arena,
// and a glowing ring on the ground
const ORBICON = {
  aura: (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? .13 : .34; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }).center(); })(),
  shield: (() => { const s = new THREE.Shape(); s.moveTo(0, .34); s.quadraticCurveTo(.2, .3, .28, .26); s.quadraticCurveTo(.3, -.05, 0, -.34); s.quadraticCurveTo(-.3, -.05, -.28, .26); s.quadraticCurveTo(-.2, .3, 0, .34); return new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }).center(); })(),
  speed: (() => { const s = new THREE.Shape(); [[.08, .36], [-.2, -.02], [.0, -.02], [-.1, -.36], [.22, .06], [.02, .06]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }).center(); })()
};
const ORBM = {}, orbBeamGeo = new THREE.CylinderGeometry(.35, .6, 14, 16, 1, true).translate(0, 7, 0), orbPadGeo = new THREE.RingGeometry(.9, 1.35, 40).rotateX(-Math.PI / 2);
function orbMats(k) {
  if (ORBM[k]) return ORBM[k];
  const col = new THREE.Color(ORB_T[k].col);
  const beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: GT, c: { value: col.clone() } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t;uniform vec3 c;varying vec2 vU;void main(){float a=(1.-vU.y)*(1.-vU.y)*(.35+.15*sin(vU.y*30.-t*6.))*(.6+.4*sin(vU.x*6.2832*3.+t*2.));gl_FragColor=vec4(c*1.4*a,a);}' });
  return ORBM[k] = { icon: new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .55, roughness: .25, metalness: .5 }),
    bub: energyMat(col.clone().multiplyScalar(1.2), { bands: 4, speed: 2, ns: 3, pow: 2.4, a: .8, core: .05 }), beam,
    pad: new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false }) };
}
function spawnOrb(r) {
  const ks = Object.keys(ORB_T), k = ks[Math.floor(r() * ks.length)], a = r() * Math.PI * 2, d = 4 + r() * 18;
  const T = ORB_T[k], M = orbMats(k), g = new THREE.Group();
  const m = new THREE.Mesh(ORBICON[k], M.icon); m.scale.setScalar(1.25);
  const ring = new THREE.Mesh(orbGeo, M.bub); ring.scale.setScalar(1.35);
  const beam = new THREE.Mesh(orbBeamGeo, M.beam); beam.position.y = -1; const pad = new THREE.Mesh(orbPadGeo, M.pad); pad.position.y = -.93;
  g.add(m, ring, beam, pad); g.position.set(Math.cos(a) * d, 1, Math.sin(a) * d); scene.add(g);
  ORBS.push({ k, g, m, ring, pad, t: 16, id: orbIdx });
  shock(g.position.clone().setY(.08), T.col, 2.5, .5);
}
function updateOrbs(dt) {
  if (state === 'play' && !tut) {
    while (roundClock >= orbNext) { const r = rng32(orbSeed + orbIdx * 7919); if (orbIdx > 0 && ORBS.length < 3) spawnOrb(r); orbIdx++; orbNext = 7 + (orbIdx - 1) * 11; }
  }
  for (let i = ORBS.length - 1; i >= 0; i--) {
    const o = ORBS[i]; o.t -= dt;
    const by = Math.sin(GT.value * 3 + o.id) * .2; o.g.position.y = 1; o.m.position.y = o.ring.position.y = by; o.m.rotation.y += dt * 2.4; o.ring.rotation.y -= dt * .6; o.ring.scale.setScalar(1.35 * (1 + Math.sin(GT.value * 5) * .05)); o.pad.scale.setScalar(1 + (GT.value * .8 + o.id) % 1 * .25); if (o.t < 3) o.g.visible = Math.sin(o.t * 18) > -.3;
    if (Math.random() < dt * 6) glow.emit(o.g.position.clone().add(rv(.4, .4)), new V3(0, 1, 0), new THREE.Color(ORB_T[o.k].col), R(.1, .2), .7, 0, .8);
    let taker = null;
    if (state === 'play') for (const f of fighters) if (f.alive && f.pos.distanceTo(o.g.position.clone().setY(f.pos.y)) < 1.5 && Math.abs(f.pos.y - o.g.position.y) < 2.4) { taker = f; break; }
    if (taker) {
      if (taker.auth) {
        if (o.k === 'aura') taker.aura = Math.min(100, taker.aura + 40);
        else if (o.k === 'shield') { taker.armor = Math.max(taker.armor, 4); taker.armorA = { red: .45, vis: 'light' }; }
        else taker.haste = 5;
        if (taker.kind === 'local') { STATS.orbs = (STATS.orbs || 0) + 1; dailyEvent('orb'); }
      }
      taker._orbT = .5; taker._orbC = ORB_T[o.k].col;
      popNum(taker.pos.clone().add(new V3(0, 2.6, 0)), ORB_T[o.k].n, '#' + new THREE.Color(ORB_T[o.k].col).getHexString());
      burst(o.g.position.clone(), 'light', 16); shock(taker.pos.clone().setY(.08), ORB_T[o.k].col, 3, .4); sfxParry(taker.pos);
    }
    if (taker || o.t <= 0) { scene.remove(o.g); ORBS.splice(i, 1); }
  }
}
function clearOrbs() { ORBS.splice(0).forEach(o => scene.remove(o.g)); }
