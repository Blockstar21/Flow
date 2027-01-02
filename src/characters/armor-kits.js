// Each element's own armor kit
// ---------- Element armor kits: every element gets its own silhouette (helmets, shoulders, chest, waist, arms, back) ----------
const KITM = {};
function kitMat(el, k, sk) {
  const SKp = sk ? SKIN(sk) : null, pal = SKp && SKp.pal && SKp.el === el ? SKp.pal : null;
  const key = el + ':' + k + (pal ? ':' + sk : ''); if (KITM[key]) return KITM[key];
  const H = pal || HPAL[el] || HPAL.air, L = h => new THREE.Color(h).convertSRGBToLinear(), ec = L(pal && pal.G || (ELS[el] ? ELS[el].col : 0xffffff));
  const o = {
    P: { color: L(H.P), roughness: .45, metalness: H.am * .7 }, S: { color: L(H.S), roughness: .6, metalness: H.am * .3 }, D: { color: L(H.D), roughness: .5, metalness: .4 },
    T: { color: L(H.T), roughness: .36, metalness: .75 }, leather: { color: L(0x4a2c1a), roughness: .62, metalness: .1 }, sash: { color: L(H.S), roughness: .85, metalness: .05, side: THREE.DoubleSide }, glow: { color: ec.clone().multiplyScalar(.4), emissive: ec, emissiveIntensity: 1.6, roughness: .3 },
    rock: { color: L(0x6e5a48), roughness: .88 }, moss: { color: L(0x3f6a2a), roughness: .9 }, bark: { color: L(0x4a3424), roughness: .95 },
    leaf: { color: L(0x3f8a34), roughness: .7, side: THREE.DoubleSide }, wood: { color: L(0x5a3a22), roughness: .7 }, cloth: { color: L(H.P), roughness: .9, side: THREE.DoubleSide },
    ember: { color: L(0x2a1008), emissive: L(0xff5a10), emissiveIntensity: 1.2, roughness: .5 }, pearl: { color: L(0xeaf8ff), emissive: L(0x7fd8ff), emissiveIntensity: .9, roughness: .15 },
    gold: { color: L(0xe8b84a), roughness: .36, metalness: .78 }, steel: { color: L(0xc8d2dc), roughness: .34, metalness: .72 }, dark: { color: L(0x15121c), roughness: .45, metalness: .3 },
    feather: { color: L(0xf2e8cc), emissive: L(0xffe2a0), emissiveIntensity: .1, roughness: .5, side: THREE.DoubleSide }, petal: { color: L(0xff8fb1), roughness: .6, side: THREE.DoubleSide }, wing: { color: L(0xd8e0e8), roughness: .3, metalness: .7, side: THREE.DoubleSide }, beard: { color: L(0x9a3c18), roughness: .78 }, fur: { color: L(0x5c4a3a), roughness: 1, flatShading: true }, rune: { color: L(0x1a2a3a), emissive: L(0x6ac8ff), emissiveIntensity: 1.4, roughness: .4 }
  }[k] || { color: 0xffffff };
  if (pal) { // mastery skins recolor the natural pieces too (crystal rocks, autumn leaves, blue embers)
    const pc = L(pal.P), sc = L(pal.S), tc = L(pal.T), gc = L(pal.G || pal.T);
    if (k === 'rock' || k === 'bark') { o.color = sc.clone().lerp(pc, .45); if (k === 'rock') { o.emissive = gc.clone().multiplyScalar(.12); o.roughness = .5; o.metalness = .2; } }
    else if (k === 'moss' || k === 'leaf' || k === 'feather' || k === 'petal') o.color = tc.clone().lerp(pc, .25);
    else if (k === 'ember' || k === 'pearl') { o.emissive = gc; o.color = (k === 'ember' ? sc : tc).clone(); }
  }
  const km = new THREE.MeshStandardMaterial(o); /* outfit pieces get the same soft bounce light as the body, so armour, cloth and stones on a fighter's back show their colour instead of going black when the sun is in front */
  if (!o.emissiveIntensity || o.emissiveIntensity < 1) { km.onBeforeCompile = sh => { sh.uniforms.uKitFill = KITFILL; sh.fragmentShader = 'uniform vec3 uKitFill;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uKitFill * (.55 + .45 * (1. - max(dot(normal, vec3(0., 0., 1.)), 0.)));'); }; km.customProgramCacheKey = () => 'kitfill'; }
  return KITM[key] = km;
}
const KITFILL = { value: new THREE.Color(.16, .16, .17) };
const KG = {};
const kg = (k, f) => KG[k] || (KG[k] = f());
// a cloth hood: soft folds that deepen toward the hem, a gentle peak over the brow, a back that drapes lower, and a rolled hem, instead of a smooth half ball
function hoodGeo() { return kg('hoodc', () => {
  const R = .17, TH = Math.PI * .66, WS = 48, HS = 28, g = new THREE.SphereGeometry(R, WS, HS, 0, Math.PI * 2, 0, TH), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const th = Math.acos(Math.max(-1, Math.min(1, v.y / R))), ph = Math.atan2(v.z, -v.x), deep = Math.max(0, (th - Math.PI * .22) / (TH - Math.PI * .22));
    v.multiplyScalar(1 + (.045 * Math.sin(ph * 9) * deep * deep + .02 * Math.sin(ph * 4 + 1) * deep));
    if (v.z < 0) { const b = -v.z / R; v.z *= 1 + .22 * b; v.y -= .045 * b * deep; }
    const w = Math.max(0, v.z / R) * Math.max(0, v.y / R); v.y += .02 * w * w; v.z += .018 * w * w;
    p.setXYZ(i, v.x, v.y, v.z); }
  { // open the front so the face shows: drop the triangles over the face, so the hood frames it instead of covering it like an egg
    const idx = g.index.array, keep = [], c = new V3(), a = new V3(), b = new V3(), d = new V3();
    for (let i = 0; i < idx.length; i += 3) { a.fromBufferAttribute(p, idx[i]); b.fromBufferAttribute(p, idx[i + 1]); d.fromBufferAttribute(p, idx[i + 2]); c.copy(a).add(b).add(d).multiplyScalar(1 / 3).normalize(); const ex = c.x / .62, ey = (c.y + .18) / .78; if (c.z > .25 && ex * ex + ey * ey < 1) continue; keep.push(idx[i], idx[i + 1], idx[i + 2]); }
    g.setIndex(keep); }
  g.computeVertexNormals();
  const hem = []; for (let ix = 0; ix < WS; ix++) hem.push(new V3().fromBufferAttribute(p, HS * (WS + 1) + ix));
  return mergeKeep([g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hem, true, 'centripetal'), 96, .007, 8, true)]);
}); }
// a horn that tapers to a point and sweeps back in a curve, instead of a straight six-sided cone
function hornGeo() { return kg('hornc', () => { const h = .17, g = new THREE.ConeGeometry(.026, h, 18, 10).translate(0, h / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; p.setZ(i, p.getZ(i) - .075 * t * t); p.setY(i, p.getY(i) * (1 - .12 * t * t)); } g.computeVertexNormals(); return g.translate(0, -.085, 0); }); }
function extr(pts, depth, bevel = .006) { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -depth / 2); return g; }
const KGEO = {
  shell: () => kg('shell', () => { // a real pauldron: a smooth dome with thickness and a rolled lip at the edge, instead of a paper-thin half ball
    const P = [], R = .1, th = .009; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; P.push(new THREE.Vector2(Math.max(.0005, Math.sin(a) * R), Math.cos(a) * R)); }
    P.push(new THREE.Vector2(R + .006, -.004), new THREE.Vector2(R + .011, -.011), new THREE.Vector2(R + .006, -.016), new THREE.Vector2(R - th, -.008));
    for (let i = 12; i >= 0; i--) { const a = i / 12 * Math.PI / 2; P.push(new THREE.Vector2(Math.max(.0005, Math.sin(a) * (R - th)), Math.cos(a) * (R - th) - .004)); }
    return new THREE.LatheGeometry(P, 28); }),
  beard: () => kg('beard', () => { // a full beard: grooved into strands that wave down to a soft point, curving gently forward
    const h = .12, g = new THREE.ConeGeometry(.025, h, 40, 16).translate(0, h / 2, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = y / h, a = Math.atan2(z, x), r = Math.hypot(x, z); if (r < 1e-6) continue;
      const k = 1 + .14 * Math.sin(a * 13 + t * 5) * (1 - t * .5) + .05 * Math.sin(a * 5 - 1); const r2 = r * k * (1 - .25 * t * t);
      p.setXYZ(i, Math.cos(a) * r2 + .004 * Math.sin(t * 9), y, Math.sin(a) * r2 + .012 * t * t); }
    g.computeVertexNormals(); return g; }),
  braid: () => kg('braid', () => { // a plaited braid: overlapping knots that shrink toward a bound tip
    const P = []; for (let i = 0; i < 7; i++) { const t = i / 6, r = .016 * (1 - t * .45); P.push(new THREE.SphereGeometry(r, 16, 12).scale(1, 1.45, 1).rotateZ((i % 2 ? 1 : -1) * .45).translate((i % 2 ? 1 : -1) * r * .35, .012 + t * .092, 0)); }
    P.push(new THREE.TorusGeometry(.0085, .003, 8, 20).rotateX(Math.PI / 2).translate(0, .104, 0)); P.push(new THREE.ConeGeometry(.007, .025, 14).translate(0, .118, 0));
    return mergeKeep(P); }),
  cone: () => kg('cone', () => new THREE.ConeGeometry(.025, .12, 16, 3).translate(0, .06, 0)),
  thorn: () => kg('thorn', () => { const g = new THREE.ConeGeometry(.025, .12, 14, 12).translate(0, .06, 0), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), t = y / .12; q.setZ(i, q.getZ(i) * (1 - t * .25) - t * t * .035); q.setX(i, q.getX(i) * (1 + .25 * Math.sin(t * Math.PI))); } g.computeVertexNormals(); return g; }), // a hooked thorn that sweeps back toward its tip, wider at the middle, instead of a straight cone
  horn: () => kg('horn', () => { const c = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(.03, .06, -.02), new V3(.05, .1, -.08), new V3(.045, .12, -.16)]); const TS = 36, RS = 14, g = new THREE.TubeGeometry(c, TS, .018, RS), q = g.attributes.position, P = new V3(), v = new V3(); for (let i = 0; i < q.count; i++) { const t = Math.floor(i / (RS + 1)) / TS; c.getPoint(t, P); v.fromBufferAttribute(q, i).sub(P).multiplyScalar(Math.max(.04, 1 - Math.pow(t, 1.3) * .96) * (1 + .1 * Math.max(0, Math.sin(t * 44)) * (1 - t))); q.setXYZ(i, P.x + v.x, P.y + v.y, P.z + v.z); } g.computeVertexNormals(); return g; }), // a horn that tapers to a sharp point, with ridged growth rings toward the base, instead of an even six-sided tube
  helm: () => kg('helm', () => new THREE.SphereGeometry(.128, 36, 18, 0, Math.PI * 2, 0, Math.PI * .5).scale(1, .95, 1.06)),
  greathelm: () => kg('greathelm', () => { // a forged great helm: flared neck guard, a slightly tapered barrel, a rounded crown
    const V = (x, y) => new THREE.Vector2(x, y), P = [V(.001, .135), V(.05, .132), V(.085, .124), V(.108, .108), V(.118, .085), V(.121, .04), V(.123, -.04), V(.128, -.09), V(.138, -.112), V(.142, -.122), V(.132, -.124), V(.11, -.118)].reverse();
    return new THREE.LatheGeometry(P, 32); }),
  slit: () => kg('slit', () => { const arc = Math.PI * .3; return new THREE.TorusGeometry(.118, .0075, 8, 28, arc).scale(1, 1, 2.2).rotateX(Math.PI / 2).rotateY(-Math.PI / 2 + arc / 2).translate(0, 0, -.118); }), // a narrow eye slit that follows the curve of the helm, instead of a straight bar sticking out at the sides
  tasset: () => kg('tasset', () => { // a hip plate that curves around the hip and flares out at the bottom, with a raised centre ridge and a rolled rim, instead of a flat cut-out
    const NU = 12, NV = 12, th = .012, R = .17;
    const hw = v => v < .83 ? .06 - .01 * v / .83 : .05 * (1 - (v - .83) / .17) + .0015;
    const pt = (u, v, sd) => { const x = u * hw(v), y = -.18 * v; const z = -x * x / (2 * R) + .032 * v * v + .006 * Math.max(0, 1 - Math.abs(u) * 2.2) * (1 - v * .4) * (sd > 0 ? 1 : .3) + sd * th / 2; return [x, y, z]; };
    const sheet = sd => { const P = [], I = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) P.push(...pt(i / NU * 2 - 1, j / NV, sd)); for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; if (sd > 0) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
    const edge = []; for (let i = 0; i <= NU; i++) edge.push([i / NU * 2 - 1, 0]); for (let j = 1; j <= NV; j++) edge.push([1, j / NV]); for (let i = NU - 1; i >= 0; i--) edge.push([i / NU * 2 - 1, 1]); for (let j = NV - 1; j > 0; j--) edge.push([-1, j / NV]);
    const rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge.map(([u, v]) => new THREE.Vector3(...pt(u, v, 0))), true, 'centripetal'), 96, th * .62, 8, true);
    return mergeKeep([sheet(1), sheet(-1), rim]);
  }),
  fin: () => kg('fin', () => { const sh = new THREE.Shape(); sh.moveTo(.015, 0); sh.bezierCurveTo(.03, .07, .005, .14, -.04, .205); sh.bezierCurveTo(-.05, .17, -.05, .14, -.06, .12); sh.bezierCurveTo(-.06, .09, -.08, .07, -.075, .05); sh.bezierCurveTo(-.09, .04, -.105, .02, -.11, 0); sh.lineTo(.015, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: .004, bevelEnabled: true, bevelThickness: .004, bevelSize: .003, bevelSegments: 3, curveSegments: 20 }), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), sp = Math.atan2(y, -x + .02), r = .5 + .5 * Math.cos(sp * 9); q.setZ(i, z * (1 - Math.min(1, Math.hypot(x, y) * 4) * .6) + r * .003 * Math.min(1, Math.hypot(x, y) * 8)); } g.computeVertexNormals(); return g; }), // a swept fish fin with rounded lobes and fine ribs fanning from its root, thinning toward the edge, instead of a flat jagged cut-out
  wfin: () => kg('wfin', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(.05, -.004, .1, .01, .135, .1); sh.bezierCurveTo(.115, .085, .1, .08, .09, .082); sh.bezierCurveTo(.08, .07, .065, .072, .055, .074); sh.bezierCurveTo(.045, .062, .03, .06, .02, .05); sh.bezierCurveTo(.01, .03, 0, .015, 0, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: .003, bevelEnabled: true, bevelThickness: .003, bevelSize: .0025, bevelSegments: 2, curveSegments: 14 }), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), a = Math.atan2(y, x), d = Math.hypot(x, y); q.setZ(i, q.getZ(i) + Math.cos(a * 22) * .0022 * Math.min(1, d * 12) - d * d * .6); } g.computeVertexNormals(); return g; }), // a swept forearm fin with scalloped trailing edge and fine ribs fanning from the wrist, instead of a flat four-cornered plate
  flame: () => kg('flame', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(-.045, 0, -.05, .05, -.03, .085); sh.bezierCurveTo(-.026, .1, -.032, .115, -.036, .125); sh.bezierCurveTo(-.012, .11, -.008, .09, -.012, .075); sh.bezierCurveTo(-.006, .1, .004, .13, -.004, .165); sh.bezierCurveTo(.02, .14, .022, .11, .014, .085); sh.bezierCurveTo(.024, .095, .032, .108, .038, .122); sh.bezierCurveTo(.05, .08, .046, .03, .028, .012); sh.bezierCurveTo(.02, .004, .01, 0, 0, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: true, bevelThickness: .005, bevelSize: .004, bevelSegments: 4, curveSegments: 14 }), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i); q.setZ(i, q.getZ(i) - x * x * 3); } g.computeVertexNormals(); return g; }), // a sculpted flame with three curling tongues, rounded bevelled edges and a slight curve to follow the chest, instead of a flat jagged cut-out
  bolt: () => kg('bolt', () => { const sh = new THREE.Shape(); [[.02, .1], [-.03, .01], [0, .01], [-.025, -.09], [.035, .02], [.005, .02]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); const g = new THREE.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: true, bevelThickness: .005, bevelSize: .0035, bevelSegments: 3 }), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i); q.setZ(i, q.getZ(i) - x * x * 3); } g.computeVertexNormals(); return g; }), // a lightning bolt with bevelled, light-catching edges that bends with the chest, instead of a flat slab
  leafp: () => kg('leafp', () => { // a real leaf: pointed tip, folded along the midrib, finely toothed edge and a tip that curls outward, instead of a flat oval
    const NU = 10, NV = 18, P = [], I = [];
    for (let j = 0; j <= NV; j++) { const v = j / NV, w = .041 * Math.pow(Math.sin(Math.PI * Math.pow(v, .75)), .9) * (1 + .07 * Math.sin(v * 46) * v) + .002;
      for (let i = 0; i <= NU; i++) { const u = i / NU * 2 - 1; P.push(u * w, .018 - .196 * v, .011 * Math.abs(u) * (1 - v * .4) + .022 * v * v - .004 * (1 - u * u)); } }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }),
  feather: () => kg('feather', () => { // a real flight feather: a curved shaft, a vane that is narrow at the quill, widest past the middle and tapers to a rounded tip, with small splits along the edge and a cupped, curling surface, instead of a flat oval
    const L = .3, g = new THREE.PlaneGeometry(.062, L, 6, 18), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i) / .031, t = q.getY(i) / L + .5, w = Math.pow(Math.sin(Math.PI * Math.min(1, t * .92 + .04)), .7) * (t < .12 ? t / .12 : 1) * (x > 0 ? 1 : .72), split = Math.abs(x) > .6 ? .012 * Math.max(0, Math.sin(t * 38)) * Math.abs(x) : 0;
      q.setXYZ(i, x * .031 * w + (x > 0 ? 1 : -1) * 0, t * L - split, -.02 * t * t - .012 * x * x * w + .006 * Math.sin(t * 9) * x); }
    g.computeVertexNormals();
    const shaft = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map(t => new V3(0, t * L, -.02 * t * t + .002))), 12, .0025, 5);
    return mergeKeep([g, shaft]); }),
  sleeve: () => kg('sleeve', () => { // a loose cloth sleeve end: thin fabric that opens gently toward the wrist with a soft wavy hem that dips at the back, instead of a stiff flared funnel
    const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(.066 + .028 * t * t + .004 * Math.sin(t * Math.PI), -.07 + t * .2)); }
    const g = new THREE.LatheGeometry(pts, 40), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(x, z), t = (y + .07) / .2, w = 1 + t * t * (.1 * Math.sin(a * 6) + .05 * Math.sin(a * 11 + 1)); q.setXYZ(i, x * w, y - t * t * (.025 * (1 - Math.cos(a)) + .01 * Math.sin(a * 6)), z * w); }
    g.computeVertexNormals(); return g; }),
  cuff: () => kg('cuff', () => { // a bracer with real thickness and rolled rims at both ends
    const V = (x, y) => new THREE.Vector2(x, y), P = [V(.062, -.07), V(.071, -.076), V(.078, -.07), V(.082, -.06), V(.094, 0), V(.106, .056), V(.116, .064), V(.12, .072), V(.112, .078), V(.1, .07), V(.085, 0), V(.07, -.062), V(.062, -.07)];
    return new THREE.LatheGeometry(P, 28); }),
  band: () => kg('band', () => new THREE.TorusGeometry(.062, .014, 12, 36).rotateX(Math.PI / 2)),
  sash: () => kg('sash', () => { // a wrapped cloth sash: soft rolled edges, a gentle bulge and shallow folds that run around it, so the waist reads as fabric instead of a row of boxy pouches
    const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, y = (t - .5) * .12, r = .19 + Math.sin(t * Math.PI) * .006 - Math.pow(Math.abs(t - .5) * 2, 6) * .009; pts.push(new THREE.Vector2(r, y)); }
    const g = new THREE.LatheGeometry(pts, 96), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(x, z), ph = a / (Math.PI * 2) * 2 + y / .06, fr = ph - Math.floor(ph), lay = .0075 * Math.pow(fr, 1.4) * (1 - Math.pow(Math.abs(y) / .06, 8)), f = 1 + lay / .19 + .022 * Math.sin(a * 7 + y * 28) + .01 * Math.sin(a * 13 - y * 40); q.setXYZ(i, x * f * 1.22, y + .005 * Math.sin(a * 7), z * f * (z > 0 ? 1.12 : 1.02)); } // the cloth winds around the waist in overlapping turns, each with a ledge where it laps the one before, instead of one smooth inflated tube
    g.computeVertexNormals(); return g; }),
  sashTail: () => kg('sashTail', () => { // the knotted end of the sash: two tapering cloth tails that hang and curl slightly
    const g = new THREE.PlaneGeometry(.07, .26, 12, 24).translate(0, -.13, 0), q = g.attributes.position; // pleated along its length, twisting a little as it hangs, with a swallowtail cut at the end instead of a flat strip
    for (let i = 0; i < q.count; i++) { const x0 = q.getX(i), y0 = q.getY(i), t = -y0 / .26, x = x0 * (1 - t * .35), u = x0 / .035, cut = Math.max(0, (t - .82) / .18) * (1 - Math.abs(u)) * .034, z = Math.sin(t * 2.4) * .025 + Math.sin(u * Math.PI * 1.5) * .0055 * (.4 + t), tw = t * .55, c = Math.cos(tw), sn = Math.sin(tw); q.setXYZ(i, x * c - z * sn, y0 + cut, x * sn + z * c); }
    g.computeVertexNormals(); return g; }),
  bead: () => kg('bead', () => new THREE.SphereGeometry(.018, 14, 10)),
  disc: () => kg('disc', () => { // a domed medallion: a raised lens face inside a rolled bezel rim, instead of a flat coin
    const P = [], V = (x, y) => new THREE.Vector2(x, y); P.push(V(0, -.0075)); P.push(V(.058, -.0075)); P.push(V(.062, -.004)); P.push(V(.063, .003)); P.push(V(.06, .0075)); P.push(V(.054, .0075));
    for (let i = 0; i <= 10; i++) { const t = i / 10, r = .052 * (1 - t); P.push(V(r, .0075 + .016 * Math.sqrt(1 - Math.pow(1 - t, 2) * 1) * (t < 1 ? 1 : 1) * (1 - Math.pow(r / .052, 2) * .25))); }
    return new THREE.LatheGeometry(P, 36).rotateX(Math.PI / 2); }),
  mask: () => kg('mask', () => { const g = new THREE.SphereGeometry(.112, 48, 20, -Math.PI * .45, Math.PI * .9, Math.PI * .38, Math.PI * .32), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(x, z), k = 1 + .025 * Math.sin(a * 9 + y * 30) * Math.min(1, Math.abs(a) * 1.4) + .02 * Math.exp(-a * a / .02) * (y > 0 ? 1 : 0); q.setXYZ(i, x * k, y - .006 * Math.cos(a * 4.5) * (y < -.02 ? 1 : 0), z * k); } g.computeVertexNormals(); return g; }), // a cloth face wrap with soft folds that gather toward the sides, a ridge over the nose and a gently scalloped lower edge, instead of a smooth low-poly band
  scale: () => kg('scale', () => new THREE.SphereGeometry(.05, 18, 12).scale(1, 1.5, .35)),
  slab: () => kg('slab', () => slabGeo(.28, .3, .1)),
  lump: () => kg('lump', () => rockGeo(.08, .34, 2.4, 2)),
  fauldB: () => kg('fauldB', () => { /* the inside of the panel: the same cloth turned round with its normals flipped, so it keeps the fighter's own lighting from behind instead of going black */ const g = KGEO.fauld().clone(), ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g; }),
  fauld: () => kg('fauld', () => { /* one tunic panel: curved, flaring and longer at the middle, with soft folds and a slightly ragged hem; built facing +z with its top edge at the origin */
    const g = new THREE.PlaneGeometry(.165, .2, 8, 8); g.translate(0, -.1, 0); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), t = -y / .2, u = x / .0825; q.setX(i, x * (1 + t * .32)); q.setY(i, y - (1 - u * u) * .018 * t + Math.sin(u * 7.1) * .004 * t); q.setZ(i, t * .07 - u * u * .02 + Math.sin(u * 6.2 + 1) * .006 * t); } g.computeVertexNormals(); return g; }),
  belt: () => kg('belt', () => { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(.19 + Math.sin(t * Math.PI) * .004 + (t > .1 && t < .9 ? .0015 : 0), (t - .5) * .062)); } const g = new THREE.LatheGeometry(pts, 72), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setX(i, x * 1.24); q.setZ(i, z * (z > 0 ? 1.15 : 1.03)); } g.computeVertexNormals(); return g; }), // a leather belt riding above the sash, with stitched raised edges, so the model's boxy belt pouches are covered
  buckle: () => kg('buckle', () => new THREE.SphereGeometry(.03, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.25, .9, .35).rotateX(Math.PI / 2)),
  knot: () => kg('knot', () => new THREE.TorusKnotGeometry(.018, .0105, 72, 10, 2, 3).scale(1.25, 1, .62)), // a tied cloth knot with the fabric looping through itself, instead of a plain ball
  wrap: () => kg('wrap', () => { // a strip of cloth wound in a spiral up the forearm, each turn overlapping the last, instead of separate rings
    const N = 160, turns = 3.2, h = .17, w = .036, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * Math.PI * 2, y = t * h - h / 2, r = .05 + Math.sin(t * Math.PI) * .006 + Math.sin(a * 3) * .0012;
      for (const e of [-1, 1]) { const yy = y + e * w / 2 + (e > 0 ? .0 : 0), rr = r + (e > 0 ? .0035 : 0); pos.push(Math.cos(a) * rr, yy, Math.sin(a) * rr); } }
    for (let i = 0; i < N; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }),
  crag: () => kg('crag', () => { const g = rockGeo(.05, .3, 7.3, 2).scale(.75, 2.1, .6), p = g.attributes.position; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, h = g.boundingBox.max.y - y0; // a jagged stone shard that narrows to a broken point, for Earth's crown
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - y0) / h, k = 1 - t * t * .78; p.setXYZ(i, p.getX(i) * k, p.getY(i) - y0, p.getZ(i) * k); } g.computeVertexNormals(); return g; }),
  disk2: () => kg('disk2', () => new THREE.RingGeometry(.05, .09, 20))
};
// bake every kit piece on a bone into one mesh per material, so a fully kitted fighter costs a handful of draw calls on phones
function kitMerge(root, objs) {
  root.updateMatrixWorld(true);
  const byBone = new Map(), inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
  for (const o of objs) { const bo = o.parent; if (!bo) continue; if (!byBone.has(bo)) byBone.set(bo, []); byBone.get(bo).push(o); }
  for (const [bo, list] of byBone) {
    inv.copy(bo.matrixWorld).invert(); const byMat = new Map();
    for (const o of list) o.traverse(m => { if (m.isMesh) { if (!byMat.has(m.material)) byMat.set(m.material, []); byMat.get(m.material).push(m); } });
    for (const [mat, ms] of byMat) {
      const pos = [], nor = [];
      for (const m of ms) {
        rel.multiplyMatrices(inv, m.matrixWorld);
        const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); g.applyMatrix4(rel);
        const P = g.attributes.position.array, N = g.attributes.normal ? g.attributes.normal.array : null, flip = rel.determinant() < 0;
        for (let i = 0; i < P.length; i += 9) { const ord = flip ? [0, 2, 1] : [0, 1, 2]; for (const k of ord) for (let c = 0; c < 3; c++) { pos.push(P[i + k * 3 + c]); nor.push(N ? N[i + k * 3 + c] : 0); } }
        g.dispose();
      }
      const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      const mm = new THREE.Mesh(mg, mat); mm.frustumCulled = false; mm.castShadow = false; mm.userData.kit = 1; bo.add(mm);
    }
    for (const o of list) bo.remove(o);
  }
}
function kitUp(f, att0) {
  const made = [];
  try { kitBuild(f, (...a) => { const m = att0(...a); if (m && !m.userData.live) made.push(m); return m; }); } finally { kitMerge(f.body.root, made); }
}
function kitBuild(f, att) {
  const el = f.el, M = k => kitMat(el, k, f.sk), mesh = (g, m, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, m); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); return o; };
  const both = fn => { for (const sd of [-1, 1]) fn(sd < 0 ? 'Left' : 'Right', sd); };
  const ring = (bone, n, r, y, mk) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, o = mk(i, a); o.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); g.add(o); } att(bone, g, [0, y, 0]); return g; };
  const T = ELS[el] ? (ELS[el].type || el) : el;
  if (el === 'earth') {
    att('Head', mesh(KGEO.band(), M('rock'), 0, 0, 0, 1.75, 1.6, 1.75), [0, .1, 0]);
    { const cr = new THREE.Group(), hs = [.75, 1, .85, 1.25, .85, 1, .75, .65, .6]; for (let i = 0; i < 9; i++) { const a = (i - 4) * .5, c = mesh(KGEO.crag(), M('rock'), -.12 - Math.abs(i - 4) * .03, a, (i % 2 - .5) * .14, 1, hs[i], 1); c.position.set(Math.sin(a) * .1, 0, Math.cos(a) * .1 - .005); cr.add(c); } att('Head', cr, [0, .1, 0]); } // a crown of jagged stone shards, tallest at the brow, instead of four round knobs
    both(s => { for (let i = 0; i < 2; i++) { const r = mesh(kg('rockTier' + i, () => rockGeo(.088 - i * .01, .3, 2.1 + i * 1.7, 3).scale(1, .56, .95)), M('rock'), -.15 - i * .1, i * .7, 0, 1.22 - i * .14, 1.22 - i * .14, 1.22 - i * .14); r.position.set(0, -i * .085, -i * .01); att(s + 'Leg', r, [0, -i * .05, -.06 - i * .006]); } }); // stacked stone knee plates on the front of the knee, instead of a lump that sat behind it
    ring('Hips', 5, .17, -.02, (i, a) => mesh(KGEO.tasset(), M('rock'), 0, a, 0, 1.1, 1, 1.4));
    { const bp = new THREE.Group(); for (let k = 0; k < 5; k++) { const row = k < 2 ? 0 : k < 4 ? 1 : 2, col = k < 2 ? k - .5 : k < 4 ? k - 2.5 : 0, st = new THREE.Mesh(kg('backStone' + k, () => rockGeo(.074 - row * .009, .3, 5.3 + k * 1.9, 3).scale(1.2, 1, .42)), M('rock')); st.position.set(col * .11, .1 - row * .095, -.02 - row * .014 + Math.abs(col) * .022); st.rotation.set(-.12 - row * .12, col * -.5, col * (row ? .14 : -.1)); st.castShadow = true; bp.add(st); } const ms = new THREE.Mesh(kg('backMoss', () => rockGeo(.055, .38, 9.1, 2).scale(1.7, .42, .95)), M('moss')); ms.position.set(0, .155, -.04); ms.rotation.x = -.2; bp.add(ms); att('Spine2', bp, [0, .03, -.14], 1.3); } // a backplate of fitted stones following the curve of the shoulders, with a tuft of moss on top, instead of a flat stone tablet strapped to the back
  } else if (el === 'fire') {
    att('Head', mesh(KGEO.helm(), M('P')), [0, .075, -.004]);
    both((s, sd) => att('Head', mesh(KGEO.horn(), M('gold'), 0, 0, -sd * .5, sd, 1, 1), [sd * .085, .13, .02]));
    both((s, sd) => { const g = new THREE.Group(); g.add(mesh(KGEO.shell(), M('P'), 0, 0, 0, 1.15, .9, 1.15)); for (let i = 0; i < 3; i++) { const c = mesh(KGEO.thorn(), M('gold'), (i - 1) * .5, 0, -sd * .35, 1.1, i === 1 ? 1.35 : 1, 1.1); c.position.set(0, .06, (i - 1) * .045); g.add(c); } const rim = mesh(KGEO.band(), M('ember'), 0, 0, 0, 1.72, .6, 1.72); rim.position.y = -.004; g.add(rim); g.rotation.x = Math.PI; att(s + 'Arm', g, [0, .05, 0], 1.25); }); // hooked gold spikes and a glowing ember rim on Fire's shoulder guards, instead of straight cones on a plain bowl
    ring('Hips', 6, .165, -.01, (i, a) => mesh(KGEO.tasset(), i % 2 ? M('D') : M('P'), -.12, a, 0));
    att('Spine2', mesh(KGEO.flame(), M('ember'), 0, 0, 0, 1.2, 1.2, 1), [0, .07, .185]);
  } else if (el === 'water' || el === 'poseidon') {
    att('Head', mesh(KGEO.fin(), M('S'), 0, Math.PI / 2, 0, 1.2, 1.2, 1), [0, .14, .02]);
    { const ci = new THREE.Group(); ci.add(mesh(kg('circlet', () => { const g = new THREE.TorusGeometry(.1, .0055, 8, 64).rotateX(Math.PI / 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(x, z); q.setY(i, q.getY(i) + Math.cos(a) * .012 + Math.sin(a * 6) * .003 * Math.max(0, Math.cos(a))); q.setZ(i, z * 1.08); } g.computeVertexNormals(); return g; }), M('T'))); for (let i = -1; i <= 1; i++) { const pr = mesh(KGEO.bead(), M('pearl'), 0, 0, 0, i ? .6 : .9, i ? .6 : .9, i ? .6 : .9); pr.position.set(Math.sin(i * .28) * .108, .015 - Math.abs(i) * .004, Math.cos(i * .28) * .108); ci.add(pr); } att('Head', ci, [0, .112, .0], 1.12); } // a slim circlet that dips to a point at the brow with a wave edge and three pearls, fitted to the head instead of a thick ring floating around it
    both((s, sd) => att(s + 'ForeArm', mesh(KGEO.wfin(), M('S'), 0, sd * Math.PI / 2, 0, sd, 1, 1), [0, .12, -.03]));
    ring('Hips', 12, .16, -.03, (i, a) => mesh(KGEO.scale(), i % 2 ? M('S') : M('P'), -.25, a, 0));
    att('Spine2', mesh(kg('chestShell', () => KGEO.shell().clone().scale(.42, .42, .42).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2))), M('pearl'), 0, 0, 0, 1, 1, .7), [0, .07, .17]); att('Spine2', mesh(KGEO.bead(), M('glow'), 0, 0, 0, .8, .8, .8), [0, .052, .2]); // a small scallop shell with a glowing pearl at its hinge on the chest, instead of a plain flat disc
  } else if (el === 'air') {
    ring('Neck', 16, .085, .0, (i) => mesh(KGEO.bead(), i === 0 ? M('T') : M('wood'), 0, 0, 0, i === 0 ? 1.6 : 1, i === 0 ? 1.6 : 1, i === 0 ? 1.6 : 1));
    both(s => att(s + 'ForeArm', mesh(KGEO.sleeve(), M('cloth')), [0, .12, 0]));
    att('Head', mesh(KGEO.disc(), M('glow'), 0, 0, 0, .35, .35, .6), [0, .14, .1]);
    ring('Hips', 8, .17, -.02, (i, a) => mesh(KGEO.tasset(), M('S'), -.08, a, 0, 1, 1.3, 1));
  } else if (el === 'metal') {
    const hg = new THREE.Group(); hg.add(mesh(KGEO.greathelm(), M('steel'))); const sl = mesh(KGEO.slit(), M('dark')); sl.position.set(0, .02, .12); hg.add(sl); const top = mesh(KGEO.helm(), M('steel'), 0, 0, 0, .95, .6, .95); top.position.y = .1; hg.add(top); att('Head', hg, [0, .08, .005]);
    both((s, sd) => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const sh = mesh(KGEO.shell(), i % 2 ? M('P') : M('steel'), 0, 0, 0, 1.3 - i * .12, .9, 1.3 - i * .12); sh.position.y = .05 - i * .045; g.add(sh); } g.rotation.x = Math.PI; att(s + 'Arm', g, [0, .04, 0], 1.3); });
    both(s => att(s + 'Leg', mesh(KGEO.shell(), M('steel'), Math.PI / 2, 0, 0, .7, .7, .7), [0, .02, .06]));
    both(s => att(s + 'ForeArm', mesh(KGEO.cuff(), M('steel'), Math.PI, 0, 0, .75, 1, .75), [0, .14, 0]));
    ring('Hips', 6, .17, -.01, (i, a) => mesh(KGEO.tasset(), M('steel'), -.1, a, 0, 1.15, 1.1, 1));
  } else if (el === 'plant') {
    both(s => att(s + 'Arm', mesh(KGEO.lump(), M('bark'), 0, 0, 0, 1.15, 1.3, 1.15), [0, .13, 0]));
    both((s, sd) => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const l = mesh(KGEO.leafp(), i % 2 ? M('moss') : M('leaf'), -.9, (i - 1.5) * .7, 0, 1.2, 1.3, 1); l.position.set(0, .09, (i - 1.5) * .05); g.add(l); } att(s + 'Arm', g, [0, .02, 0], 1.2); });
    ring('Hips', 12, .155, -.02, (i, a) => mesh(KGEO.leafp(), i % 3 ? M('leaf') : M('moss'), -.45, a, 0, 1.4, 1.7, 1));
    ring('Neck', 10, .1, -.03, (i, a) => mesh(KGEO.leafp(), i % 2 ? M('leaf') : M('moss'), -1.1, a, 0, .9, .9, 1));
    both((s, sd) => { att(s + 'ForeArm', mesh(KGEO.wrap(), M('bark'), 0, sd > 0 ? 0 : Math.PI, 0, sd * .92, .95, .92), [0, .11, 0]); for (let i = 0; i < 3; i++) att(s + 'ForeArm', mesh(KGEO.leafp(), i % 2 ? M('moss') : M('leaf'), -1.2, i * 2.1, 0, .45, .45, .45), [Math.sin(i * 2.1) * .055, .05 + i * .05, Math.cos(i * 2.1) * .055]); }); // a vine wound around the forearm with small leaves sprouting from it, instead of two plain green rings
    for (let i = 0; i < 5; i++) att('Head', mesh(KGEO.leafp(), i % 2 ? M('petal') : M('leaf'), -.6, i * 1.25, 0, .5, .5, .5), [Math.sin(i * 1.25) * .03, .17, Math.cos(i * 1.25) * .03]);
  } else if (el === 'shadow') {
    att('Head', mesh(KGEO.mask(), M('dark')), [0, .07, .012]);
    both((s, sd) => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const c = mesh(KGEO.thorn(), M('dark'), (i - 1.5) * .45, 0, -sd * (.3 + i * .12), 1.1, 1.5 + (i % 2) * .5, 1.1); c.position.set(0, .03, (i - 1.5) * .035); g.add(c); } g.add(mesh(KGEO.shell(), M('P'), 0, 0, 0, .9, .7, .9)); att(s + 'Arm', g, [0, .05, 0], 1.2); });
    both((s, sd) => { for (let i = 0; i < 3; i++) att(s + 'Hand', mesh(KGEO.thorn(), M('glow'), -.35, 0, 0, .5, 1.3, .5), [(i - 1) * .022, .06, .015]); });
  } else if (el === 'light' || el === 'zeus') {
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) att('Spine2', mesh(KGEO.feather(), M('feather'), -.3, sd * .45, sd * (.75 + i * .24), 1.5, 1.9 - i * .17, 1.5), [sd * .07, .17, -.22]);
    att('Spine2', mesh(el === 'zeus' ? KGEO.bolt() : KGEO.disc(), M('glow'), 0, 0, 0, el === 'zeus' ? 1.1 : 1, el === 'zeus' ? 1.1 : 1, 1), [0, .075, .185]);
    if (el === 'light') att('Head', mesh(KGEO.band(), M('gold'), 0, 0, 0, 1.75, .8, 1.75), [0, .1, 0]);
    if (el === 'light') { const sb = new THREE.Group(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = mesh(kg('sunRay', () => new THREE.ConeGeometry(.007, .04, 8).translate(0, .02, 0)), M('gold'), 0, 0, -a, 1.8, i % 2 ? .9 : 1.6, .6); r.position.set(-Math.sin(a) * .052, Math.cos(a) * .052, -.004); sb.add(r); } att('Spine2', sb, [0, .075, .208]); } // a sunburst of gold rays, long and short, around Light's glowing chest medallion
  } else if (el === 'sand') {
    att('Head', mesh(KGEO.mask(), M('cloth'), 0, 0, 0, 1.04, 1, 1.04), [0, .055, .01]);
    att('Spine2', mesh(KGEO.scale(), M('T'), -.12, 0, 0, .85, .85, .85), [0, .075, .192]); // a scarab gem set flat on the breastplate, instead of a plate jutting straight out like a tongue
    both((s, sd) => att(s + 'ForeArm', mesh(KGEO.wrap(), M('cloth'), 0, sd > 0 ? 0 : Math.PI, 0, sd, 1, 1), [0, .1, 0]));
    ring('Hips', 7, .165, -.02, (i, a) => mesh(KGEO.tasset(), M('cloth'), -.1, a, 0, 1.2, 1.5, .6));
  }
  if (el === 'thor') {
    // winged steel helm with a rune band, braided red beard, fur mantle, rune-cut pauldrons, iron gloves, the belt of strength
    att('Head', mesh(KGEO.helm(), M('steel'), 0, 0, 0, 1.04, 1.02, 1.04), [0, .07, 0]);
    att('Head', mesh(KGEO.band(), M('rune'), 0, 0, 0, 1.85, .9, 1.85), [0, .095, 0]);
    both((s, sd) => { for (let i = 0; i < 3; i++) att('Head', mesh(KGEO.feather(), M('wing'), -.2, sd * 1.35, sd * (-.25 - i * .32), .85, .9 - i * .12, .85), [sd * .115, .12, -.01]); });
    att('Head', mesh(KGEO.beard(), M('beard'), Math.PI + .25, 0, 0, 2.3, 1.25, 1.5), [0, .015, .085]);
    both((s, sd) => att('Head', mesh(KGEO.braid(), M('beard'), Math.PI + .2, 0, sd * .15, .9, 1.1, .9), [sd * .03, -.03, .1]));
    ring('Neck', 9, .115, -.03, (i, a) => mesh(KGEO.lump(), M('fur'), i, a, 0, .75, .5, .75));
    both((s, sd) => { const g = new THREE.Group(); g.add(mesh(KGEO.shell(), M('steel'), 0, 0, 0, 1.1, 1.05, 1.1)); const r = mesh(KGEO.band(), M('rune'), 0, 0, 0, 1.3, .7, 1.3); r.position.y = .01; g.add(r); for (let i = 0; i < 2; i++) { const l = mesh(KGEO.shell(), M('steel'), 0, 0, 0, 1.06 - i * .07, .5, 1.02 - i * .07); l.position.y = -.03 - i * .036; l.rotation.x = .06 + i * .06; g.add(l); } g.rotation.x = Math.PI; att(s + 'Arm', g, [0, .045, 0], 1.25); }); // a rune-banded steel pauldron with two plates stepping down the arm, instead of a wide flat dish
    both(s => { att(s + 'ForeArm', mesh(KGEO.cuff(), M('leather'), Math.PI, 0, 0, .72, 1, .72), [0, .16, 0]); att(s + 'ForeArm', mesh(KGEO.band(), M('gold'), 0, 0, 0, 1.02, .7, 1.02), [0, .2, 0]); });
    // the belt of strength: a broad studded leather belt with gold edging over the waist (it hides the boxy pouches too) and a big rune buckle
    att('Hips', mesh(KGEO.sash(), M('leather'), 0, 0, 0, 1.02, .85, 1.02), [0, .005, .005]);
    for (const y of [-.05, .052]) att('Hips', mesh(kg('beltEdge', () => { const g = new THREE.TorusGeometry(.19, .0055, 8, 72).rotateX(Math.PI / 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i); q.setX(i, q.getX(i) * 1.25); q.setZ(i, z * (z > 0 ? 1.15 : 1.05)); } g.computeVertexNormals(); return g; }), M('gold')), [0, y, .005]); // slim gold edging that follows the belt's own outline, instead of two wide flat rings flaring out from the waist
    ring('Hips', 12, .232, .005, (i, a) => mesh(KGEO.bead(), M('gold'), 0, 0, 0, .75, .75, .75));
    { const bk = new THREE.Group(); bk.add(mesh(KGEO.disc(), M('gold'), 0, 0, 0, 1.15, 1.15, 1.4)); const rn = mesh(KGEO.disc(), M('rune'), 0, 0, 0, .78, .78, 1); rn.position.z = .012; bk.add(rn); att('Hips', bk, [0, .006, .228]); }
    ring('Hips', 7, .165, -.02, (i, a) => mesh(KGEO.tasset(), i % 2 ? M('S') : M('fur'), -.1, a, 0, 1.15, 1.25, 1));
  }
  if (T === 'lightning' && el !== 'zeus' && el !== 'thor') att('Spine2', mesh(KGEO.bolt(), M('glow')), [0, .06, .15]);
  att('Hips', mesh(KGEO.belt(), M({ shadow: 'D', metal: 'steel', zeus: 'gold', light: 'gold', water: 'T', poseidon: 'T' }[el] || 'leather'), 0, 0, 0, 1.07, 1.1, 1.06), [0, el === 'thor' ? .085 : .062, .005]); if (el !== 'thor') att('Hips', mesh(KGEO.buckle(), M(el === 'zeus' || el === 'light' ? 'glow' : el === 'water' || el === 'poseidon' ? 'gold' : 'T'), 0, 0, 0, 1.2, 1.3, 1), [0, .062, .244]);
  if (el !== 'thor') { /* a tunic skirt of eight cloth panels hanging from under the belt to the upper thigh, so the shirt no longer ends in a hard shelf over the trousers; the panels swing out of the way of the thighs */
    const sk = new THREE.Group(); sk.userData.skirt = 1; sk.userData.live = 1; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8, pv = new THREE.Group(); pv.position.set(Math.sin(a) * .195, .0, Math.cos(a) * .195); pv.rotation.y = a; pv.userData.a = a; pv.add(mesh(KGEO.fauld(), M('sash'))); pv.add(mesh(KGEO.fauldB(), M('sash'))); sk.add(pv); } att('Hips', sk, [0, .035, .005]); sk.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); } /* thin cloth casting shadows onto itself went black from behind */
  if (el !== 'thor') { att('Hips', mesh(KGEO.sash(), M('sash'), 0, 0, 0, 1, 1.7, 1), [0, .03, .005]); // a taller wrap that covers the whole waist up to the breastplate, so none of the model's boxy pouches peek out above the belt
    const k = new THREE.Group(); k.add(mesh(KGEO.knot ? KGEO.knot() : new THREE.SphereGeometry(.034, 12, 10), M('sash'), 0, 0, 0, 1.2, 1, .8)); att('Hips', k, [.11, .01, .17]); const kt = new THREE.Group(); kt.userData.live = 1; for (const sd of [-1, 1]) { const tl = mesh(KGEO.sashTail(), M('sash'), 0, 0, sd * .18); tl.position.set(sd * .02, -.01, .01); tl.userData.sd = sd; kt.add(tl); } if (att('Hips', kt, [.11, .01, .17])) f.body.sashTails = kt.children; } /* the two sash tails stay loose so they can swing */
}
function gearUp(f) {
  const b = f.body; if (!b.model) return;
  const O = OUTFIT[f.el] || OUTFIT.air, SG = SKIN_GEAR[f.sk] || {}, elCol = ELS[f.el] ? ELS[f.el].col : 0xffffff;
  if (b.real) { b.auraKind = O.aura; if (f.el !== 'fire') b.root.scale.set(...O.build); return; } // the realistic body wears its own outfit
  const S = 100; // bones are in centimetres
  const att = (bn, mesh, p, sc = 1) => { const bo = findBone(b.root, bn); if (!bo) return null; mesh.position.set(p[0] * S, p[1] * S, p[2] * S); mesh.scale.multiplyScalar(S * sc); mesh.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); bo.add(mesh); return mesh; };
  b.root.scale.set(...O.build);
  const pads = SG.pads !== undefined ? SG.pads : O.pads;
  if (pads) for (const side of ['Left', 'Right']) att(side + 'Arm', padMesh(pads), [0, .04, 0], pads === 'rock' ? 1.5 : pads === 'gold' || pads === 'chrome' ? 1.38 : 1.6); // metal shoulder guards sized to the shoulder, so they frame the arm instead of swallowing it
  if (f.el === 'earth') for (const side of ['Left', 'Right']) att(side + 'ForeArm', padMesh('rock'), [0, .12, 0], 1.25);
  if (f.el === 'air') att('Neck', new THREE.Mesh(new THREE.TorusGeometry(.1, .04, 14, 40).rotateX(Math.PI / 2), gm('scarf', { color: 0xdfe8ee, roughness: .9 })), [0, .02, 0]);
  if (O.chest === 'rock') if (f.el === 'metal') { // a curved steel breastplate that wraps the chest, with a raised centre ridge and a rolled collar, instead of a flat panel
    const bp = new THREE.Group(), pm = gm('chromeplate', { color: 0xeef2f6, roughness: .18, metalness: .9, side: THREE.DoubleSide });
    // Metal now wears the sculpted cuirass in polished steel (see CUIR below), instead of a shell with a rod down the middle
  } else { const cp = new THREE.Group(); for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const k = r * 3 + c, pl = new THREE.Mesh(kg('chestStone' + k, () => rockGeo(.068 - r * .006, .28, 3.1 + k * 1.3, 3).scale(1.25, 1, .38)), rockvMat()); pl.position.set((c - 1) * (.098 - r * .012), .06 - r * .085, .012 - Math.abs(c - 1) * .028 - r * .008); pl.rotation.set(r * .18, (c - 1) * .5, (c - 1) * (r ? .12 : -.08)); pl.castShadow = true; cp.add(pl); } att('Spine2', cp, [0, .0, .13], 1.4); } // a breastplate of six fitted stones following the curve of the chest, instead of one flat rectangular slab
  const CUIR = { zeus: [0xe2b84a, .26, .85, 0], light: [0xf2dc96, .26, .85, 0], fire: [0xa8200e, .32, .7, 0x3a0600], air: [0xf2a63a, .4, .25, 0x2a1200], sand: [0xb8873e, .38, .6, 0x1a0e00], plant: [0x4a3220, .82, .05, 0x020800], thor: [0x9aa6b4, .3, .8, 0], water: [0xbfe6f4, .18, .55, 0x0a2230], poseidon: [0x1f8f86, .22, .7, 0x02201c], shadow: [0x1a1424, .3, .6, 0x14062a], metal: [0xdfe5ec, .16, .92, 0] }, CU = CUIR[f.el];
  if (CU) { // a sculpted cuirass over the chest (gold for Zeus and Light, red steel for Fire, pearl for Water, sea-green bronze for Sea, black lacquer for Shadow) over the chest, with a centre ridge, a rolled collar and rims over the shoulders, so the boxy vest straps underneath no longer show
    const gc = gm('cuirass-' + f.el, { color: new THREE.Color(CU[0]).convertSRGBToLinear(), roughness: CU[1], metalness: CU[2], emissive: new THREE.Color(CU[3]), side: THREE.DoubleSide }), bp = new THREE.Group();
    const shell = new THREE.SphereGeometry(.16, 44, 24, Math.PI / 2 - 1.3, 2.6, .38, 1.5).scale(1.14, 1.08, .84), q = shell.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z0 = q.getZ(i), z = z0 > .1 ? .1 + (z0 - .1) * .35 : z0; q.setZ(i, z + .009 * Math.exp(-x * x / .0009) * (z0 > 0 ? 1 : 0) + .02 * Math.exp(-((Math.abs(x) - .058) ** 2) / .0016) * Math.exp(-((y - .025) ** 2) / .0035) - .006 * Math.exp(-((y + .045) ** 2) / .00025) * (z0 > 0 ? 1 : 0)); } // a flatter front with sculpted chest muscles and a rib line under them, so the plate reads as a breastplate instead of a round ball
    shell.computeVertexNormals(); bp.add(new THREE.Mesh(shell, gc));
    bp.add(new THREE.Mesh(new THREE.TorusGeometry(.1, .013, 10, 30, Math.PI * 1.05).rotateX(Math.PI / 2).rotateY(Math.PI * -.025).scale(.75, 1, .62).translate(0, .158, .012), gc));
    for (const sd of [-1, 1]) bp.add(new THREE.Mesh(new THREE.TorusGeometry(.075, .011, 8, 22, Math.PI * .9).rotateZ(Math.PI * .05).rotateY(Math.PI / 2).translate(sd * .115, .07, 0), gc));
    if (f.el === 'plant') for (let i = 0; i < 5; i++) { const lf = new THREE.Mesh(KGEO.leafp(), kitMat('plant', i % 2 ? 'leaf' : 'petal', f.sk)); const a = (i - 2) * .42; lf.position.set(Math.sin(a) * .11, .12 - Math.abs(i - 2) * .012, Math.cos(a) * .11 - .01); lf.rotation.set(-.9, a, 0); lf.scale.setScalar(.6); bp.add(lf); }
    att('Spine2', bp, [0, .045, .012], 1.2);
  }
  const robe = O.cape && O.cape.robe, km = robe ? null : pads === 'gold' ? gm('gold', { color: 0xe8b84a, roughness: .32, metalness: .85 }) : pads === 'chrome' || f.el === 'metal' ? gm('chrome', { color: 0xeef2f6, roughness: .18, metalness: .9 }) : GEARM['cuirass-' + f.el] || null;
  if (km) { const cop = kg('kneeCop', () => { const g = new THREE.SphereGeometry(.05, 28, 16, 0, Math.PI, Math.PI * .1, Math.PI * .8).scale(1.05, 1.2, .48), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setZ(i, q.getZ(i) + .006 * Math.exp(-x * x / .0002)); } g.computeVertexNormals(); return g; }), fan = kg('kneeFan', () => new THREE.SphereGeometry(.04, 20, 10, 0, Math.PI, Math.PI / 2, Math.PI / 2).scale(1.45, 1.1, .42)); // a domed knee guard with a centre ridge and a flared wing at its side, so the model's boxy knee pad is covered
    for (const side of ['Left', 'Right']) { const g = new THREE.Group(), c = new THREE.Mesh(cop, km), w = new THREE.Mesh(fan, km); w.position.set(0, -.045, -.004); g.add(c, w); g.rotation.y = Math.PI; att(side + 'Leg', g, [0, -.02, -.05], 1.3); const gr = new THREE.Mesh(kg('greave', () => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(.064 - t * .014 + Math.sin(t * Math.PI) * .007, .06 + t * .24)); } const gg = new THREE.LatheGeometry(pts, 28, Math.PI * .42, Math.PI * 1.16), q = gg.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(x, -z); const k = 1 + .09 * Math.exp(-a * a / .03); q.setX(i, x * k); q.setZ(i, z * k); } gg.computeVertexNormals(); return gg; }), km); gr.material = km; att(side + 'Leg', gr, [0, 0, 0], 1.12); /* a shaped shin greave with a centre ridge, curving around the front of the leg, so the model's boxy shin plates are covered */ } }
  const bracers = SG.bracers || O.bracers;
  if (bracers) { // forged vambraces: a smooth tapered shell with flared, glowing rims and ember vents along the top, instead of a ten-sided tube
    const sh = gm('vambrace', { color: 0x2a1410, emissive: 0x5a1400, emissiveIntensity: .45, roughness: .42, metalness: .55 }), em = gm('ember', { color: 0x2a1008, emissive: 0xff5a10, emissiveIntensity: 1.4, roughness: .5 });
    const body = kg('vambrace', () => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, y = (t - .5) * .17; pts.push(new THREE.Vector2(.056 + t * .01 + Math.sin(t * Math.PI) * .006, y)); } const g = new THREE.LatheGeometry(pts, 32), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(x, z), f = 1 + .05 * Math.pow(Math.max(0, Math.cos(a)), 4); q.setX(i, x * f); q.setZ(i, z * f); } g.computeVertexNormals(); return g; });
    const rimT = kg('vambraceRimT', () => new THREE.TorusGeometry(.064, .006, 10, 40).rotateX(Math.PI / 2)), rimB = kg('vambraceRimB', () => new THREE.TorusGeometry(.057, .0055, 10, 40).rotateX(Math.PI / 2)), vent = kg('vambraceVent', () => new THREE.SphereGeometry(.012, 10, 8).scale(.55, 2.4, .5));
    for (const side of ['Left', 'Right']) { const g = new THREE.Group(); g.add(new THREE.Mesh(body, sh)); const t = new THREE.Mesh(rimT, em); t.position.y = .085; g.add(t); const bm = new THREE.Mesh(rimB, em); bm.position.y = -.085; g.add(bm); for (let i = -1; i <= 1; i++) { const v = new THREE.Mesh(vent, em); v.position.set(Math.sin(i * .5) * .07, 0, Math.cos(i * .5) * .07); v.rotation.y = i * .5; g.add(v); } g.scale.set(1.08, 1.05, 1.08); att(side + 'ForeArm', g, [0, .125, 0]); } // fitted closer to the forearm, with slimmer rims, so the vambraces hug the arm instead of floating around the wrist like hoops
  }
  const head = SG.head !== undefined ? SG.head : O.head;
  if (head) { const h = att('Head', headMesh(head, SG.cape === 0x14141a ? 0x14141a : O.hood || 0xe8eef2), [0, 0, 0]); if (h) { b.headGear = h; if (h.userData.halo && SG.head === undefined) { const hc = new THREE.Color(2.4, 1.7, .6); h.userData.halo.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.color.copy(hc); } }); } } } // the element's own halo glows warm gold, matching the god of light; skins keep their own halo colour
  if (SG.flame && b.headGear && b.headGear.userData.flame) { const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color(...SG.flame), toneMapped: false, transparent: true, opacity: .92 }), fl = b.headGear.userData.flame; fl.material = fm; fl.children.forEach((c, i) => { if (i < 3) c.material = fm; }); }
  // eyes glow with Aura
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(elCol).lerp(new THREE.Color(0xffffff), .45), toneMapped: false, transparent: true, opacity: .0, depthWrite: false });
  // the eyes sit just behind the visor glass, so they are drawn pulled 6 cm toward the camera along the view ray: they shine through the visor from the front, but the back of the head still hides them
  eyeM.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position = projectionMatrix * vec4(mvPosition.xyz + normalize(-mvPosition.xyz) * .06, 1.);'); };
  eyeM.customProgramCacheKey = () => 'eyeglow';
  b.eyes = eyeM;
  b.eyeMs = []; for (const s of [-1, 1]) { const em = att('Head', new THREE.Mesh(new THREE.SphereGeometry(.012, 14, 8).scale(1.8, .6, .6).rotateZ(-s * .2), eyeM), [s * .03, .102, .095]); if (em) { em.userData.sy = em.scale.y; b.eyeMs.push(em); } } // almond eye lights
  // cape / robe
  const cp = O.cape || (SG.cape !== undefined ? { col: SG.cape, w: .42, h: .7 } : null);
  if (cp) {
    const col = SG.cape !== undefined ? SG.cape : cp.col, em = SG.capeEm !== undefined ? SG.capeEm : cp.em || 0;
    const geo = capeGeo(cp.w, cp.h), mat = capeMat(col, em, (HPAL[f.el] || HPAL.air).T);
    if (SG.stars) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#1a0a3a'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${R(.4, 1)})`; x.fillRect(R(0, 128), R(0, 128), R(1, 2.5), R(1, 2.5)); } mat.map = new THREE.CanvasTexture(cv); mat.map.encoding = THREE.sRGBEncoding; mat.color.set(0xffffff); mat.emissiveMap = mat.map; mat.emissive.set(0x8866ff); mat.emissiveIntensity = .7; }
    const cape = att('Spine2', new THREE.Mesh(geo, mat), [0, .16, -.13]);
    if (cape) { cape.castShadow = true; b.cape = cape; b.capeW = 0; }
  }
  if (SG.rock) { const rm = gm('rock-' + f.sk, { color: new THREE.Color(SG.rock[0]).convertSRGBToLinear(), emissive: new THREE.Color(SG.rock[1]).convertSRGBToLinear(), emissiveIntensity: .35, roughness: .35, metalness: .25 }); b.root.traverse(o => { if (o.isMesh && o.material === GEARM.rock) o.material = rm; }); }
  try { kitUp(f, att); } catch (e) { console.warn('kit', e); }
  if (f.el === 'thor') { const hm = new THREE.Mesh(pGeo.hammer, pMat.hammer); hm.rotation.set(0, 0, Math.PI / 2); const h = att('RightHand', hm, [0, .09, .02], .42); if (h) b.hammer = h; }
  b.auraKind = O.aura;
}
