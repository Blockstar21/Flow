// Sea Realm and Thunder Realm
// ---------- Sea Realm: Poseidon's sunken temple, a marble platform in a bright tropical sea ----------
FLOORS.sea = () => { // pale sea-washed flagstones, wet in the cracks, with a few barnacle spots and shell inlays
  return floorVor(256, 30, 9, (x, y, n, t, e) => { const b = fbm2(x * .12 + 4, y * .12) > .62 ? 1 : 0, wet = Math.max(0, 1 - e / 6) * .25; return [(170 + n * 18) * t * (1 - wet) - b * 30, (164 + n * 16) * t * (1 - wet * .8) - b * 26, (146 + n * 14) * t * (1 - wet * .5) - b * 18]; } /* sea-washed stone a shade deeper, so the platform no longer reads as blown-out white */, (x, y, n) => [40 + n * 10, 92 + n * 14, 96 + n * 12], 2.4); };
function buildSeaRealm(g) {
  const om = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x0f7f96).convertSRGBToLinear(), roughness: .06, metalness: .1, envMapIntensity: 1.5 });
  om.onBeforeCompile = sh => {
    sh.uniforms.uT = GT;
    sh.vertexShader = 'uniform float uT;varying float vSh;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `vec2 wp=position.xy;float a1=wp.x*.05+uT*1.3,a2=wp.y*.07+uT*.9,a3=(wp.x+wp.y)*.12+uT*2.;
        vec3 objectNormal=normalize(vec3(-(cos(a1)*.05+cos(a3)*.03),-(cos(a2)*.05+cos(a3)*.03),1.));vSh=1.-smoothstep(${ARENA + 6}.,${ARENA + 40}.,length(wp));`)
      .replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.z+=(sin(a1)*.7+sin(a2)*.55+sin(a3)*.25)*(1.-vSh*.7);');
    sh.fragmentShader = 'varying float vSh;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05,.55,.5), vSh*.7);');
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800, 160, 160), om); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.3; sea.receiveShadow = true; g.add(sea);
  // a sandstone rim around the platform, and its wet foot in the water
  const shelf = new THREE.RingGeometry(ARENA + 1, ARENA + 9, 128, 3); shelf.rotateX(-Math.PI / 2);
  { const q = shelf.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), d = Math.hypot(x, z); if (d > ARENA + 4) { const k = (ARENA + 5 + noise(x * .3, z * .3) * 3.5) / d; q.setX(i, x * k); q.setZ(i, z * k); } } shelf.computeVertexNormals(); }
  const sand = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xe2cf9e).convertSRGBToLinear(), roughness: .9 }); const shm = new THREE.Mesh(shelf, sand); shm.receiveShadow = true; g.add(shm);
  const sk = new THREE.Mesh(new THREE.CylinderGeometry(ARENA + 6.5, ARENA + 3.5, 3, 64, 1, true), new THREE.MeshStandardMaterial({ color: new THREE.Color(0xb8a074).convertSRGBToLinear(), roughness: .95, side: THREE.DoubleSide })); sk.position.y = -1.5; g.add(sk);
  realmPlaza(g, 0xffffff, 0x6fe8d0, { curb: 0xd8ccb0, glow: .55, floor: 'sea' });
  // coral-covered columns around the rim, some toppled into the water
  const mb = pmat('seamarble', { color: new THREE.Color(0xe8e2d2).convertSRGBToLinear(), roughness: .5 }), bronze = pmat('verdi', { color: new THREE.Color(0x4aa890).convertSRGBToLinear(), roughness: .45, metalness: .7 });
  const corals = [0xff6a6a, 0xff9a4a, 0xc86ad8, 0xffd060, 0x5ad0c0].map((c, i) => pmat('coral' + i, { color: new THREE.Color(c).convertSRGBToLinear(), roughness: .8, flatShading: true, emissive: new THREE.Color(c).multiplyScalar(.08) }));
  const coralBlob = (x, y, z, s) => { for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(s * R(.4, .8), 1), .35, 1.4), corals[(k + Math.floor(Math.abs(x * 7))) % 5]); m.position.set(x + R(-s, s) * .6, y + R(0, s * .5), z + R(-s, s) * .6); m.scale.y = R(.6, 1.4); g.add(m); } };
  const CR = ARENA + 4.2;
  for (let i = 0; i < 14; i++) { const a = (i + .5) / 14 * 6.283, x = Math.cos(a) * CR, z = Math.sin(a) * CR, fallen = i % 4 === 2, h = fallen ? R(1.5, 3) : R(6.5, 9);
    cyl(g, .8, .95, h, mb, x, h / 2, z, 14); cyl(g, 1.15, 1.2, .4, mb, x, .2, z, 14); if (!fallen) cyl(g, 1.15, .85, .45, mb, x, h + .2, z, 14);
    else { const d = cyl(g, .8, .8, 5, mb, x * 1.12, -.2, z * 1.12, 14); d.rotation.set(Math.PI / 2, -a, 0); }
    coralBlob(x, .2, z, 1.1); if (!fallen && i % 2) coralBlob(x, h * R(.3, .6), z, .55); }
  // a giant bronze trident rising out of the sea, and rocky sea stacks
  { const a = Math.PI * .5, d = 170, x = Math.cos(a) * d, z = Math.sin(a) * d, T = new THREE.Group(); T.position.set(x, -2, z); T.rotation.z = .08; g.add(T);
    const sh2 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 62, 12), bronze); sh2.position.y = 31; T.add(sh2);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(20, 2.6, 2.6), bronze); cross.position.y = 63; T.add(cross);
    for (const sx of [-9, 0, 9]) { const pr = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, sx ? 14 : 18, 8), bronze); pr.position.set(sx, sx ? 70 : 72, 0); T.add(pr); const tip = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6, 4), bronze); tip.position.set(sx, sx ? 80 : 84, 0); T.add(tip); }
    T.traverse(o => o.castShadow = true); }
  const rk = pmat('searock', { color: new THREE.Color(0x6a6458).convertSRGBToLinear(), roughness: .95, flatShading: true });
  const tuft = pmat('seagreen', { color: new THREE.Color(0x4a8a3a).convertSRGBToLinear(), roughness: .9, flatShading: true });
  for (let i = 0; i < 12; i++) { const [x, z] = ring(R(0, 6.3), 110, 320), sx = R(7, 14), sy = R(14, 30), st = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(1, 2), .32, .9), pmat('searock2', { color: new THREE.Color(0x9a8a6c).convertSRGBToLinear(), roughness: .95, flatShading: true })); st.position.set(x, -2, z); st.scale.set(sx, sy, sx * R(.7, 1.2)); st.rotation.y = R(0, 6); st.castShadow = true; g.add(st); const cap = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(1, 1), .3, 1.2), tuft); cap.position.set(x, -2 + sy * .9, z); cap.scale.set(sx * .75, sy * .18, sx * .75); g.add(cap); }
  scatter(g, lumpy(new THREE.IcosahedronGeometry(1, 1), .3, 2), rk, 26, (o) => { const [x, z] = ring(R(0, 6.3), ARENA + 7, ARENA + 16); const s = R(1, 3); o.position.set(x, -1.1, z); o.scale.set(s, s * R(.5, .9), s); });
  g.userData.spray = true;
}
Object.assign(MAPS, {
  sea: { name: 'Sea Realm: Sunken Temple', sky: { zen: [.12, .42, .85], hor: [.72, .9, .98], gnd: [.2, .45, .5], sunC: [1, .97, .88], cl: .45, cc0: [.8, .88, .95], cc1: [1, 1, 1], night: 0 },
    sunDir: [.35, .55, .75], sun: [0xfff4dc, 2.2], hemi: [0xbfe8ff, 0x2a6070, .34], fog: [0x9ad4e0, 120, 800], exp: .7, ruin: 0xe8e2d2, runeC: 0xc8c0a8, rune: 0x6fe8d0,
    amb: { col: [.85, 1, 1], rate: 20, y: [.3, 3], vy: [.2, .8], size: [.05, .1], life: [1.5, 3], grav: .4 }, feature: 'Coral-covered columns and sea spray', build: buildSeaRealm }
});
// ---------- Thunder Realm: Thor's storm fjord, dark slate and snow under a lightning sky, longhouses and rune stones ----------
FLOORS.thor = () => floorVor(256, 26, 9, (x, y, n, t, e) => { const k = (e < 5 ? .82 + e * .036 : 1) * t, frost = Math.max(0, fbm2(x * .05 + 9, y * .05) - .2) * 60; return [(62 + n * 12) * k + frost, (68 + n * 12) * k + frost, (80 + n * 14) * k + frost * 1.05]; }, (x, y, n) => [214 + n * 20, 222 + n * 18, 232 + n * 16], 2.6);
function thorDeco(g, hF) {
  // snowy pines on the slopes
  const parts = [], tr = new THREE.CylinderGeometry(.18, .3, 3, 6).translate(0, 1.5, 0); paint(tr, c => c.setRGB(.2, .14, .1)); parts.push(tr);
  for (let k = 0; k < 5; k++) { const r = 2.3 - k * .4, hh = 2.1, cg = new THREE.ConeGeometry(r, hh, 9, 1).translate(0, 2.3 + k * 1.05, 0); cg.rotateY(k * .8); paint(cg, (c, x, y, z) => { const top = (y - (2.3 + k * 1.05 - hh / 2)) / hh, e = Math.hypot(x, z) / Math.max(.2, r); c.setRGB(.04, .1, .07); if (top > .45 || e > .85 && top > .1) c.setRGB(.86, .9, .96); }); parts.push(cg); }
  const pg = mergeGeos(parts), n = HI ? 220 : 110, pines = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: true }), n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const [x, z] = ring(R(0, 6.3), ARENA + 30, 210), sc = R(1.2, 2.6); o.position.set(x, hF(x, z) - .2, z); o.rotation.set(0, R(0, 6.3), 0); o.scale.set(sc, sc * R(.9, 1.3), sc); o.updateMatrix(); pines.setMatrixAt(i, o.matrix); }
  pines.castShadow = true; g.add(pines);
  // longhouses with turf roofs, crossed gable beams and firelight in the doorway
  const wood = pmat('nwood', { color: new THREE.Color(0x4a3222).convertSRGBToLinear(), roughness: .9 }), turf = pmat('nturf', { color: new THREE.Color(0xd8e0e8).convertSRGBToLinear(), roughness: 1, flatShading: true }), door = pmat('ndoor', { color: 0x200800, emissive: 0xff8a30, emissiveIntensity: 2 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .35, d = R(64, 80), x = Math.cos(a) * d, z = Math.sin(a) * d, y0 = hF(x, z), L = R(14, 20), W = 7, H = 3.2, h = new THREE.Group(); h.position.set(x, y0, z); h.rotation.y = -a + R(-.3, .3); g.add(h);
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, L), wood); body.position.y = H / 2; h.add(body);
    for (const sx of [-1, 1]) { const rf = new THREE.Mesh(new THREE.BoxGeometry(W * .72, .7, L + 1.2), turf); rf.position.set(sx * W * .27, H + 1.35, 0); rf.rotation.z = -sx * .62; h.add(rf); }
    for (const sz of [-1, 1]) { for (const sx of [-1, 1]) { const bm = new THREE.Mesh(new THREE.BoxGeometry(.35, 4.4, .35), wood); bm.position.set(sx * .9, H + 2.6, sz * (L / 2 + .55)); bm.rotation.z = sx * .62; h.add(bm); } }
    const dr = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, .2), door); dr.position.set(0, 1.1, L / 2 + .05); h.add(dr);
    h.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); }
  // rune stones with glowing blue carvings around the arena
  const rs = pmat('nstone', { color: new THREE.Color(0x5a5e66).convertSRGBToLinear(), roughness: .95, flatShading: true }), rg = pmat('nrune', { color: 0x0a1420, emissive: 0x6ab8ff, emissiveIntensity: 2.2 });
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 6.283, d = ARENA + R(6, 12), x = Math.cos(a) * d, z = Math.sin(a) * d, y0 = hF(x, z), h = R(3.5, 5.5), st = new THREE.Mesh(lumpy(new THREE.BoxGeometry(1.6, h, .8, 2, 4, 1), .1, .5).translate(0, h / 2, 0), rs); st.position.set(x, y0 - .2, z); st.rotation.set(R(-.08, .08), -a + Math.PI / 2, R(-.08, .08)); st.castShadow = true; g.add(st);
    for (let k = 0; k < 4; k++) { const rn = new THREE.Mesh(new THREE.BoxGeometry(.16, R(.4, .7), .05), rg); rn.position.set(R(-.4, .4), h * (.3 + k * .15), -.43); rn.rotation.z = R(-.6, .6); st.add(rn); } }
  g.userData.storm = true;
}
Object.assign(MAPS, {
  thor: { name: 'Thunder Realm: Storm Fjord', sky: { zen: [.04, .05, .09], hor: [.26, .3, .38], gnd: [.1, .11, .14], sunC: [.8, .86, 1], cl: .75, cc0: [.1, .11, .14], cc1: [.4, .44, .52], night: 0 },
    sunDir: [.4, .4, -.8], sun: [0xc8d8ff, 1.6], hemi: [0x8a9ac0, 0x22262e, .4], fog: [0x2e3644, 60, 480], exp: .72, ruin: 0x5a5e66, runeC: 0x3a3e46, rune: 0x6ab8ff,
    amb: { col: [1, 1, 1], rate: 55, y: [4, 14], vy: [-.4, -.1], size: [.05, .1], life: [4, 6], grav: .3, wind: 1.6 }, feature: 'Rune stones, longhouses and lightning over the fjord',
    build: genericRealm({ h: hillsH(22, 80), c: (c, x, y, z, sl) => { const n = noise(x * 2, z * 2) * .5 + .5; c.setRGB(.1 + n * .05, .11 + n * .05, .13 + n * .06); c.lerp(new THREE.Color(.86, .9, .96), ss(8, 22, y) * (1 - ss(.35, .7, sl)) * .95); }, inlay: 0x6ab8ff, curb: 0x3a3e46, floor: 'thor', deco: thorDeco }) }
});
MAP_KEYS = Object.keys(MAPS);
