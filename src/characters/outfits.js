// Outfits, capes, shoulder pads and helmets per element and skin
// ---------- Character looks: per-element outfits, skin outfits, eyes that glow with Aura, cloth that moves ----------
const GEARM = {};
const gm = (k, o) => GEARM[k] || (GEARM[k] = new THREE.MeshStandardMaterial(o));
function capeGeo(w, h) {
  // curved to wrap around the back, flaring wider toward the hem
  // with soft vertical folds that deepen toward the hem and a hem that ripples, so it reads as heavy cloth instead of a flat sheet
  const g = new THREE.PlaneGeometry(w, h, 18, 14); g.translate(0, -h / 2, 0);
  const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = -q.getY(i) / h, u = q.getX(i) / (w / 2), fold = Math.sin(u * Math.PI * 3.5 + .6) * w * (.018 + .05 * t) + Math.sin(u * Math.PI * 7.3) * w * .008 * t; q.setX(i, q.getX(i) * (1 + t * .28)); q.setZ(i, u * u * w * .32 * (1 - t * .35) - fold); if (t > .9) q.setY(i, q.getY(i) + Math.sin(u * Math.PI * 3.5 + .6) * h * .03 * (t - .9) / .1); }
  g.computeVertexNormals(); g.userData.base = Float32Array.from(q.array); return g;
}
function capeMat(col, em, trim) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(col).convertSRGBToLinear().lerp(new THREE.Color(col), .35), emissive: em, emissiveIntensity: em ? .8 : 0, roughness: .8, side: THREE.DoubleSide });
  const tc = new THREE.Color(trim).convertSRGBToLinear();
  m.onBeforeCompile = sh => { sh.uniforms.uTrim = { value: tc }; sh.fragmentShader = 'uniform vec3 uTrim;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  { float uu = vUv.x * 2. - 1., tt = 1. - vUv.y, fv = sin(uu * 10.996 + .6); diffuseColor.rgb *= 1. - .26 * max(0., fv) * (.25 + tt) + .08 * max(0., -fv) * tt; }\n  { float yy = vUv.y; diffuseColor.rgb *= mix(.72, 1.06, smoothstep(1., .35, yy)); float band = smoothstep(.115, .1, yy) * smoothstep(.03, .045, yy); diffuseColor.rgb = mix(diffuseColor.rgb, uTrim, band * .9); diffuseColor.rgb *= 1. - smoothstep(.03, .0, yy) * .4; }'); };
  m.customProgramCacheKey = () => 'cape';
  m.defines = { USE_UV: '' };
  return m;
}
const OUTFIT = {
  earth: { build: [1.08, 1.02, 1.08], pads: 'rock', chest: 'rock', head: null, cape: null, aura: 'dust' },
  fire: { build: [1, 1, 1], pads: null, bracers: 'ember', head: 'flame', cape: { col: 0x7a1e0a, em: 0x3a0800, w: .34, h: .5 }, aura: 'embers' },
  air: { build: [.95, 1.03, .95], pads: null, head: 'hood', cape: { col: 0xe8eef2, w: .48, h: .85, robe: 1 }, aura: 'wisps' },
  water: { build: [1, 1, 1], pads: 'shell', head: null, cape: { col: 0x1f6f9a, em: 0x002a44, w: .42, h: .7 }, aura: 'mist' },
  zeus: { build: [1.06, 1.04, 1.06], pads: 'gold', head: 'laurel', cape: { col: 0xf4f0e6, w: .5, h: .85, robe: 1 }, aura: 'sparks' },
  poseidon: { build: [1.08, 1.04, 1.08], pads: 'shell', head: 'crown', cape: { col: 0x146a6a, em: 0x003030, w: .5, h: .85 }, aura: 'mist' }
};
// Unlockable skins change the whole outfit: a headpiece, the cape and the shoulder plates
const SKIN_GEAR = {
  shadow: { head: 'hood', cape: 0x14141a, pads: null },
  frost: { head: 'icecrown', cape: 0xcfeaff },
  magma: { head: 'horns', cape: 0x2a0800, capeEm: 0xff3a00, bracers: 'ember' },
  jade: { pads: 'jade', cape: 0x1f7a52 },
  gold: { head: 'crown', pads: 'gold', cape: 0xb8862a },
  galaxy: { head: 'halo', cape: 0x1a0a3a, capeEm: 0x4a2aaa, stars: 1 },
  chrome: { pads: 'chrome', cape: 0x9aa4ae, head: 'crest' },
  obsidian: { head: 'horns', cape: 0x0c0a12, capeEm: 0x5a1aaa },
  aurora: { head: 'halo', pads: 'chrome', cape: 0x0a3a40, capeEm: 0x1affc0 }
};
function crag(n, sd) { const r = x => 1 - Math.abs(Math.sin(x)); return Math.sin(n.x * 3.1 + sd) * Math.sin(n.y * 2.7 + sd * 1.7) * Math.sin(n.z * 3.4 + sd * .6) * .55 + (r(n.x * 6.3 + n.y * 2.1 + sd) * r(n.z * 5.7 - n.y * 3.3 + sd * 2.3) - .35) * .45 + Math.sin(n.x * 13 + n.z * 11 + sd * 3) * Math.sin(n.y * 12 - sd) * .08; }
function rockGeo(r, k = .22, sd = 1, det = 3) {
  const g = new THREE.IcosahedronGeometry(r, det), q = g.attributes.position, v = new V3(), n = new V3(), col = new Float32Array(q.count * 3);
  const cuts = []; for (let j = 0; j < 6; j++) { const a = sd * 2.39 + j * 2.1, b = Math.sin(sd * 1.7 + j * 1.3) * 1.2; cuts.push([new V3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)), r * (.78 + .12 * Math.sin(sd + j * 3.7))]); }
  for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); n.copy(v).normalize(); const c = crag(n, sd); v.multiplyScalar(1 + c * k);
    for (const [pn, d] of cuts) { const t = v.dot(pn); if (t > d) v.addScaledVector(pn, d - t); } // chiselled faces
    let cut = 0; for (const [pn, d] of cuts) cut = Math.max(cut, 1 - Math.min(1, Math.abs(v.dot(pn) - d) / (r * .06)));
    v.y *= .92; q.setXYZ(i, v.x, v.y, v.z);
    // stone colouring: layered strata, dark crevices, pale chipped edges on the cut faces and moss settling on the tops
    const strata = Math.sin(v.y / r * 9 + Math.sin(n.x * 5 + sd) * 1.4) * .07, crev = Math.min(0, c) * 1.3, sh = .7 + Math.max(-.38, Math.min(.32, c * .8 + crev)) + strata + cut * .16 + Math.sin(n.x * 21 + n.z * 17 + sd) * .04;
    const moss = Math.max(0, Math.min(1, (n.y - .55) * 3.2 + Math.sin(n.x * 13 + n.z * 11 + sd * 3) * .35)) * (1 - cut);
    col[i * 3] = sh * 1.05 * (1 - moss * .55); col[i * 3 + 1] = sh * (1 - moss * .55) + moss * .5; col[i * 3 + 2] = sh * .92 * (1 - moss * .7) + moss * .08; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return smoothNormals(g);
}
// stone for Earth's armor: grey-brown rock whose vertex colours carry the strata, crevices, chipped edges and moss
function rockvMat() { if (GEARM.rockv) return GEARM.rockv;
  return GEARM.rockv = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x857a70).convertSRGBToLinear(), roughness: .92, vertexColors: true }); }
function padMesh(kind) {
  if (kind === 'rock') { // a stone pauldron of three overlapping slabs stepping down the arm, instead of one big round boulder
    const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(kg('rockTier' + i, () => rockGeo(.088 - i * .01, .3, 2.1 + i * 1.7, 3).scale(1, .56, .95)), rockvMat()); r.position.set(0, .03 - i * .04, -.004 + i * .006); r.rotation.set(.1 * i, i * .7, 0); r.scale.setScalar(1 - i * .05); r.castShadow = true; g.add(r); }
    return g; }
  if (kind === 'leafpad') { // a shoulder guard of overlapping broad leaves in layers, like a living pauldron, instead of a glossy jade dome
    const g = new THREE.Group(), lm = [gm('leafpadA', { color: new THREE.Color(0x3f8a34).convertSRGBToLinear(), roughness: .65, side: THREE.DoubleSide }), gm('leafpadB', { color: new THREE.Color(0x2f6a2a).convertSRGBToLinear(), roughness: .7, side: THREE.DoubleSide }), gm('leafpadC', { color: new THREE.Color(0x6aa83a).convertSRGBToLinear(), roughness: .6, side: THREE.DoubleSide })];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5 + row; i++) { const a = (i / (4 + row) - .5) * 2.4, l = new THREE.Mesh(KGEO.leafp(), lm[(i + row) % 3]); l.position.set(Math.sin(a) * (.045 + row * .02), .07 - row * .028, Math.cos(a) * (.045 + row * .02) - .01); l.rotation.set(-.55 - row * .35, a, 0); l.scale.setScalar(.78 + row * .12); g.add(l); }
    return g; }
  const geo = kind === 'rock' ? rockGeo(.12, .3, 1.3, 4).scale(1.05, .82, 1) : /* Earth's shoulder stones: trimmed and flatter so they cap the shoulder instead of swallowing the arm */ kind === 'shell' ? kg('scallopPad', () => { // a scallop seashell: ribs fanning out from the top with a scalloped rim, instead of a smooth plain dome
      const g = KGEO.shell().clone(), q = g.attributes.position; let ymax = -1e9, ymin = 1e9; for (let i = 0; i < q.count; i++) { ymax = Math.max(ymax, q.getY(i)); ymin = Math.min(ymin, q.getY(i)); }
      for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(x, z), t = (ymax - y) / (ymax - ymin), rib = 1 + (.07 * Math.pow(Math.abs(Math.cos(a * 5.5)), 2.5) - .03) * Math.min(1, t * 1.6); q.setXYZ(i, x * rib, y + .012 * Math.pow(Math.abs(Math.cos(a * 5.5)), 2) * t * t, z * rib); }
      const col = new Float32Array(q.count * 3), cR = new THREE.Color(0xd2eef0), cG = new THREE.Color(0x3a88a0), cH = new THREE.Color(0x1c4a62), tc = new THREE.Color(); for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), y = q.getY(i), a = Math.atan2(x, z), t = (ymax - y) / (ymax - ymin), rb = Math.pow(Math.abs(Math.cos(a * 5.5)), 2.5), gl = .5 + .5 * Math.sin(t * 46); tc.copy(cG).lerp(cR, rb * .85 + gl * .12).lerp(cH, Math.max(0, .35 - t) * 1.6).convertSRGBToLinear(); col[i * 3] = tc.r; col[i * 3 + 1] = tc.g; col[i * 3 + 2] = tc.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); // banded colour: pale ribs, deeper sea-blue grooves, fine growth lines and a darker hinge, so the ribs read from across the arena
      g.computeVertexNormals(); return g.scale(1.1, 1.1, 1.1).rotateX(Math.PI).translate(0, .06, 0); }) : KGEO.shell().clone().scale(1.1, 1.1, 1.1).rotateX(Math.PI).translate(0, .06, 0); // dome over the shoulder, open side toward the elbow
  const m = { rock: rockvMat(), shell: gm('shellv', { color: 0xffffff, vertexColors: true, emissive: 0x031018, roughness: .3, metalness: .2, envMapIntensity: .9 }), gold: gm('gold', { color: 0xe8b84a, roughness: .32, metalness: .85 }), jade: gm('jade', { color: 0x2f9e6a, roughness: .2, metalness: .3 }), chrome: gm('chrome', { color: 0xeef2f6, roughness: .18, metalness: .9 }) }[kind];
  if (kind === 'gold' || kind === 'chrome') { // a layered pauldron: the dome over the shoulder with two overlapping plates (lames) stepping down toward the elbow, instead of a single smooth bowl
    const g = new THREE.Group(); g.add(new THREE.Mesh(geo, m));
    for (let i = 0; i < 2; i++) { const l = new THREE.Mesh(kg('lame' + i, () => KGEO.shell().clone().scale(.97 - i * .05, .5, .93 - i * .05).rotateX(Math.PI).translate(0, .09 + i * .036, .006 + i * .006)), m); l.rotation.x = -.06 - i * .06; g.add(l); }
    return g; }
  return new THREE.Mesh(geo, m);
}
function headMesh(kind, elCol) {
  const g = new THREE.Group();
  if (kind === 'flame') { // a crest of fire: three curling flame tongues of different heights wrapped around a hot core, flickering, instead of a single eight-sided cone
    const tongue = kg('flameTongue', () => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(.075 * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI * .5 + .0001), .6) * (1 - t) * (1 + .18 * Math.sin(t * 9)), t * .34)); } const geo = new THREE.LatheGeometry(pts, 18), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), t = y / .34, tw = t * 1.6, c = Math.cos(tw), sn = Math.sin(tw); q.setXYZ(i, x * c - z * sn + Math.sin(t * 5) * .025 * t, y, (x * sn + z * c) * .8 - t * t * .05); } geo.computeVertexNormals(); return geo; });
    const mOut = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .9, .25), toneMapped: false, transparent: true, opacity: .92 }), mIn = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, .9), toneMapped: false });
    const m = new THREE.Group();
    for (const [x, sc, rz, ry] of [[0, 1, 0, 0], [-.045, .68, .35, 1.2], [.045, .62, -.35, -1.1]]) { const t = new THREE.Mesh(tongue, mOut); t.position.x = x; t.scale.set(sc, sc, sc); t.rotation.set(0, ry, rz); m.add(t); }
    const core = new THREE.Mesh(tongue, mIn); core.scale.set(.55, .6, .55); core.position.y = .005; m.add(core);
    m.position.set(0, .14, -.02); m.rotation.x = -.4; g.add(m); g.userData.flame = m; m.material = mOut; }
  else if (kind === 'hood') { const m = new THREE.Mesh(hoodGeo(), gm('hood' + elCol, { color: elCol, roughness: .95, side: THREE.FrontSide })), inn = new THREE.Mesh(hoodGeo(), gm('hoodIn' + elCol, { color: new THREE.Color(elCol).multiplyScalar(.32), roughness: 1, side: THREE.BackSide })); m.add(inn); m.position.set(0, .055, -.03); m.rotation.x = -.5; m.scale.set(.88, .92, .9); g.add(m); } // the inside of the hood is in deep shadow, so it reads as cloth around the face instead of a pale glass bubble
  else if (kind === 'laurel' || kind === 'crown' || kind === 'icecrown' || kind === 'crest') {
    const mat = kind === 'icecrown' ? gm('ice', { color: 0xd8f2ff, emissive: 0x3a90c0, emissiveIntensity: .6, roughness: .05, flatShading: true }) : kind === 'crest' ? gm('chrome', { color: 0xeef2f6, roughness: .18, metalness: .9 }) : gm('gold', { color: 0xe8b84a, roughness: .32, metalness: .85 });
    const cy = kind === 'crown' ? .035 : 0, ring = new THREE.Mesh(new THREE.TorusGeometry(.105 - cy * .6, .014, 12, 48).rotateX(Math.PI / 2), mat); ring.position.y = .1 + cy; g.add(ring); // the crown rides higher on the head, above the brow, so it no longer crosses the eyes
    const n = kind === 'laurel' ? 0 : kind === 'crest' ? 1 : 7;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, hh = (kind === 'icecrown' ? .1 : .07) * (.75 + .55 * Math.max(0, Math.cos(a))), sp = new THREE.Mesh(kg('crownPt' + kind + i, () => { const cg = new THREE.ConeGeometry(.016, hh, kind === 'icecrown' ? 5 : 14, 4).translate(0, hh / 2, 0), q = cg.attributes.position; if (kind !== 'icecrown') for (let k = 0; k < q.count; k++) { const t = q.getY(k) / hh, w = 1 + .5 * Math.sin(t * Math.PI) * (1 - t); q.setX(k, q.getX(k) * w); q.setZ(k, q.getZ(k) * .55 * w); } cg.computeVertexNormals(); return cg; }), mat); sp.position.set(Math.sin(a) * (.105 - cy * .6), .108 + cy, Math.cos(a) * (.105 - cy * .6)); sp.rotation.y = a; sp.rotateX(.12); g.add(sp); if (kind === 'crown') { const gem = new THREE.Mesh(kg('crownGem', () => new THREE.SphereGeometry(.009, 14, 10)), gm('crownGem', { color: 0x2ad0c8, emissive: 0x0a6a66, roughness: .1, metalness: .2 })); gem.position.set(Math.sin(a) * (.109 - cy * .6), .1 + cy, Math.cos(a) * (.109 - cy * .6)); g.add(gem); } } // crown points shaped like flat leaf blades that rise tallest at the brow and lean outward, each with a sea gem at its base, instead of even round cones
    if (kind === 'crest') { const c = new THREE.Mesh(kg('crestFin', () => { const sh = new THREE.Shape(); sh.moveTo(-.1, 0); sh.bezierCurveTo(-.11, .07, -.02, .11, .05, .095); sh.bezierCurveTo(.09, .085, .115, .05, .11, 0); sh.bezierCurveTo(.06, .018, -.04, .018, -.1, 0); const eg = new THREE.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 3, curveSegments: 24 }); eg.translate(0, 0, -.006); const q = eg.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setZ(i, q.getZ(i) * (1 - y * 4) + Math.sin(x * 60) * .0015 * y * 10); } eg.computeVertexNormals(); return eg.rotateY(-Math.PI / 2); }), mat); c.position.set(0, .175, -.01); c.scale.setScalar(1.15); g.add(c); } // a swept fin crest that arcs from brow to nape and thins toward its fluted edge, instead of a flat box
    if (kind === 'laurel') { const dn = new THREE.Vector3(0, -1, 0), dv = new THREE.Vector3(), rv = new THREE.Vector3(), qt = new THREE.Quaternion(); for (let i = 0; i < 13; i++) for (const row of [-1, 1]) { const a = (i / 12 - .5) * Math.PI * 1.55 + Math.PI, sg = a > Math.PI ? 1 : -1; dv.set(Math.cos(a) * sg, .12, -Math.sin(a) * sg).normalize(); rv.set(Math.sin(a), 0, Math.cos(a)); const lf = new THREE.Mesh(KGEO.leafp(), mat); lf.quaternion.setFromUnitVectors(dn, dv); qt.setFromAxisAngle(rv, row * sg * .5); lf.quaternion.premultiply(qt); lf.position.set(Math.sin(a) * .112, .105 + row * .008, Math.cos(a) * .112); lf.scale.setScalar(.3 + (1 - Math.abs(i / 12 - .5) * 2) * .06); g.add(lf); } } // a laurel wreath of real leaves in two rows, angled up and down along the band and pointing toward the brow, instead of flattened balls
  }
  else if (kind === 'horns') { const mat = gm('horn', { color: 0x1a0a06, emissive: 0xff3a00, emissiveIntensity: .5, roughness: .4 }); for (const s of [-1, 1]) { const h = new THREE.Mesh(hornGeo(), mat); h.position.set(s * .08, .17, .02); h.rotation.z = -s * .5; g.add(h); } }
  else if (kind === 'halo') { const h = new THREE.Mesh(new THREE.TorusGeometry(.13, .01, 10, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, .8, 2.2), toneMapped: false })); h.position.y = .26; const ray = kg('haloRay', () => new THREE.ConeGeometry(.006, 1, 6).translate(0, .5, 0).rotateZ(-Math.PI / 2)), rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, .8, 2.2), toneMapped: false, transparent: true, opacity: .8 }); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = new THREE.Mesh(ray, rm); r.scale.set(i % 2 ? .03 : .06, 1, 1); r.rotation.y = a; r.position.set(Math.cos(a) * .143, 0, -Math.sin(a) * .143); h.add(r); } const inner = new THREE.Mesh(kg('haloIn', () => new THREE.TorusGeometry(.112, .0035, 6, 64).rotateX(Math.PI / 2)), rm); h.add(inner); g.add(h); g.userData.halo = h; } // a halo with a fine inner ring and a crown of tapered light rays, long and short, around the band, instead of a single plain ring
  return g;
}
