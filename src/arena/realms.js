// The list of arenas and the first four realms (Earth, Fire, Air, Water)
// ---------- Planar floor reflections (High graphics on desktop) ----------
function realmPlaza(g, tint, inlay, opt = {}) {
  const FL = opt.floor ? FLOORS[opt.floor]() : null;
  const tex = FL ? FL.map : realmStone().clone(); if (!FL) { tex.needsUpdate = true; tex.repeat.set(17, 17); }
  const PG = new THREE.RingGeometry(0, ARENA + 1.2, 128, 24); PG.rotateX(-Math.PI / 2);
  const tK = { light: .76, air: .74 }[opt.floor] || 1; /* the palest floors (Light, Air) are held back a little so they read as stone in full sun instead of glaring white */
  paint(PG, (col, x, y, z) => { const d = Math.hypot(x, z), n = noise(x * 1.7 + 9, z * 1.7) * .5 + .5; col.set(tint).multiplyScalar(tK * (.85 + n * .22 - ss(ARENA - 10, ARENA + 1, d) * .12)); });
  if (FL && FL.bump) { const nm = nrmFrom(FL.bump, 1.6 + FL.bs * 3), rm = nrmFrom(FL.bump, 1, [1.15, .8]); if (nm) { FL.nrm = nm; FL.bump = null; } if (rm) FL.rm = rm; } if (FL) { if (FL.rough < .36) FL.rough = .36; if ((FL.env ?? .5) > .55) FL.env = .55; } // floors get a real normal map and a roughness map from their height detail; polished floors stay a touch rougher so the sun doesn't blow out to white on them
  const plaza = new THREE.Mesh(PG, FL ? new THREE.MeshStandardMaterial({ map: FL.map, normalMap: FL.nrm || null, normalScale: new THREE.Vector2(1, 1), roughnessMap: FL.rm || null, bumpMap: FL.bump, bumpScale: FL.bs, vertexColors: true, roughness: FL.rough, metalness: FL.metal || 0, envMapIntensity: FL.env ?? .5, emissiveMap: FL.emi || null, emissive: FL.emi ? 0xffffff : 0x000000, emissiveIntensity: FL.emiI || 0 })
    : new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: opt.bump ?? .35, vertexColors: true, roughness: opt.rough ?? .85, metalness: opt.metal || 0, envMapIntensity: opt.env ?? .45 }));
  if (FL) g.userData.floor = plaza.material;
  plaza.position.y = .02; plaza.receiveShadow = true; g.add(plaza); reflectify(plaza.material); (g.userData.reflHide = g.userData.reflHide || []).push(plaza);
  const im = new THREE.MeshStandardMaterial({ color: inlay, emissive: inlay, emissiveIntensity: opt.glow ?? .25, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  [[9, .45], [26, .6], [ARENA - 1.5, .7]].forEach(([r, w]) => { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 160).rotateX(-Math.PI / 2), im); m.position.y = .03; m.receiveShadow = true; g.add(m); g.userData.reflHide.push(m); });
  const curbN = 84, curb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: opt.curb || tint, roughness: .85, map: FL ? realmStone() : tex }), curbN), o = new THREE.Object3D();
  for (let i = 0; i < curbN; i++) { const a = i / curbN * Math.PI * 2, r = ARENA + 1.9; o.position.set(Math.cos(a) * r, .22, Math.sin(a) * r); o.rotation.set(R(-.03, .03), -a, R(-.03, .03)); o.scale.set(1.3, .55 + R(-.06, .06), (2 * Math.PI * r / curbN) * .96); o.updateMatrix(); curb.setMatrixAt(i, o.matrix); }
  curb.castShadow = curb.receiveShadow = true; g.add(curb);
}
function scatter(g, geo, mat, n, place, shadow = true) {
  const im = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); const col = place(o, i, c); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (col) im.setColorAt(i, c); }
  im.castShadow = shadow; im.receiveShadow = true; g.add(im); return im;
}
function ring(a, d0, d1) { const d = R(d0, d1); return [Math.cos(a) * d, Math.sin(a) * d, d]; }
function glowDisk(g, x, z, r, col, y = .045) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .6, roughness: .3, transparent: true, opacity: .85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m;
}

const VENTS = [[21, 21, 0], [-21, -21, 5], [-21, 21, 2.5], [21, -21, 7.5]], VENT_T = 10, VENT_R = 2.6;
const UPDRAFTS = [[0, 26], [0, -26], [26, 0], [-26, 0]];
const ICE = [[-22, -18, 6.5], [22, 18, 6.5], [0, 25, 6], [0, -25, 6]];

const MAPS = {
  temple: { name: 'Temple Plaza', sky: { zen: [.07, .2, .55], hor: [.95, .72, .48], gnd: [.45, .38, .3], sunC: [1, 1, 1], cl: .48, cc0: [.55, .5, .55], cc1: [1, .86, .7], night: 0 },
    sunDir: [-.35, .24, .9], sun: [0xffd0a0, 2.3], hemi: [0xbcd4ff, 0x6a5238, .2], fog: [0xb4bcc6, 90, 640], exp: .92, ruin: 0xa8957a, runeC: 0x6a5a48, rune: 0xffb050,
    amb: { col: [1, .9, .6], rate: 30, y: [.3, 6], vy: [.05, .3], size: [.05, .11], life: [3, 5], grav: -.05 } },
  earth: { name: 'Earth Realm: Stone Canyon', sky: { zen: [.22, .36, .6], hor: [.98, .74, .5], gnd: [.5, .34, .22], sunC: [1, .9, .75], cl: .58, cc0: [.6, .46, .4], cc1: [1, .84, .66], night: 0 },
    sunDir: [.5, .3, .8], sun: [0xffc890, 2.4], hemi: [0xd8c0a0, 0x6a4028, .25], fog: [0xcca480, 130, 680], exp: .92, ruin: 0xa0704a, runeC: 0x5a4430, rune: 0x6dff9a,
    amb: { col: [.85, .65, .4], rate: 35, y: [.2, 5], vy: [-.05, .15], size: [.05, .1], life: [3, 5], grav: 0 },
    perm: [[-15, 0, 0, 6, 3.4], [15, 0, 0, 6, 3.4], [0, 22, 0, 3, 5.5, 3], [0, -22, 0, 3, 5.5, 3], [-30, -14, .8, 3, 5, 3], [30, 14, .8, 3, 5, 3], [-36, 18, .3, 6, 3], [36, -18, .3, 6, 3]],
    shift: [[0, 9, 0, 0], [0, -9, 0, 7], [-24, 8, 1.2, 3.5], [24, -8, 1.2, 10.5]], feature: 'Extra rock pillars to hide behind', build: buildEarthRealm },
  fire: { name: 'Fire Realm: Ember Caldera', sky: { zen: [.06, .02, .03], hor: [.75, .22, .07], gnd: [.12, .04, .02], sunC: [1, .45, .2], cl: .4, cc0: [.12, .06, .06], cc1: [.85, .3, .12], night: 0 },
    sunDir: [.6, .14, -.78], sun: [0xff8a50, 1.7], hemi: [0xff8a5a, 0x2a0c08, .4], fog: [0x40180f, 60, 430], exp: 1.0, ruin: 0x3a302c, runeC: 0x2a2020, rune: 0xff6a20,
    amb: { col: [1, .45, .12], rate: 45, y: [.2, 4], vy: [.4, 1.4], size: [.05, .12], life: [2, 4], grav: -.3 },
    feature: 'Lava vents erupt in turn. Watch for the glow', build: buildFireRealm },
  air: { name: 'Air Realm: Sky Sanctum', sky: { zen: [.12, .38, .85], hor: [.82, .9, 1], gnd: [.86, .9, .97], sunC: [1, 1, 1], cl: .52, cc0: [.75, .8, .9], cc1: [1, 1, 1], night: 0 },
    sunDir: [-.3, .5, .8], sun: [0xfff4e0, 2.1], hemi: [0xcfe4ff, 0x8a98b0, .3], fog: [0xd6e4f4, 120, 850], exp: .6, ruin: 0xe8e2d6, runeC: 0xc8c0b0, rune: 0x7ae8ff,
    amb: { col: [1, 1, 1], rate: 25, y: [.5, 8], vy: [-.1, .2], size: [.08, .16], life: [2, 4], grav: 0, wind: 3 },
    feature: 'Updraft pads launch anyone into a glide. Hold Jump to float', build: buildAirRealm },
  water: { name: 'Water Realm: Frozen Lagoon', sky: { zen: [.01, .03, .1], hor: [.08, .2, .34], gnd: [.02, .05, .09], sunC: [.6, .75, 1], cl: .62, cc0: [.05, .08, .14], cc1: [.35, .45, .6], night: 1 },
    sunDir: [-.4, .45, .78], sun: [0xa8c8ff, 1.6], hemi: [0x7898c8, 0x102030, .55], fog: [0x10263a, 80, 620], exp: 1.05, ruin: 0xbfdcef, runeC: 0x7aa8c8, rune: 0x5cc8ff,
    amb: { col: [1, 1, 1], rate: 60, y: [6, 14], vy: [-.2, 0], size: [.06, .12], life: [4, 6], grav: .25, wind: .6 },
    feature: 'Slick ice patches: harder to stop and turn on them', build: buildWaterRealm }
};
let MAP_KEYS = Object.keys(MAPS);
let CUR = MAPS.temple, MAPK = 'temple';

function buildEarthRealm(g) {
  const T = 5;
  const hF = (x, z) => { const d = Math.hypot(x, z), n = noise(x, z); let m = ss(70, 96 + n * 10, d) * (34 + n * 12 + noise(x * .3, z * .3) * 8); const q = m / T, f = q - Math.floor(q); m = (Math.floor(q) + ss(.7, 1, f)) * T; return m + ss(220, 360, d) * (40 + noise(x * .8, z * .8) * 30) + Math.max(0, d - ARENA - 3) * .02; };
  const STRATA = [[.86, .66, .44], [.74, .44, .24], [.56, .25, .14], [.84, .58, .36], [.46, .2, .12], [.7, .4, .22]];
  const strata = (c, x, y, z) => { const w = y * .55 + noise(x * .08, z * .08) * 1.6, k = Math.floor(w), f = w - k, a = STRATA[((k % 6) + 6) % 6], b = STRATA[(((k + 1) % 6) + 6) % 6], t = ss(.82, 1, f);
    c.setRGB(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); if (f < .07) c.multiplyScalar(.6); c.multiplyScalar(.9 + noise(x * .9, y * .9 + z) * .12); };
  const _sc = new THREE.Color();
  realmTerrain(g, hF, (c, x, y, z, sl) => { c.setRGB(.74, .54, .36); strata(_sc, x, y * .8, z); c.lerp(_sc, ss(.5, 4, y)); c.multiplyScalar(1 - ss(.25, .6, sl) * .25); });
  realmPlaza(g, 0xffffff, 0x6dff9a, { curb: 0xb07850, glow: .5, floor: 'earth' });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: .92 });
  scatter(g, lumpy(new THREE.DodecahedronGeometry(1, 1), .16), rockMat, 70, (o, i, c) => { const [x, z] = ring(R(0, 6.3), ARENA + 7, 92); const s = R(.8, 3.6); o.position.set(x, hF(x, z) + s * .2, z); o.scale.set(s, s * R(.5, .9), s); o.rotation.set(R(0, 3), R(0, 3), R(0, 3)); c.setHSL(R(.04, .08), R(.3, .45), R(.32, .45)); return 1; });
  const hood = lumpy(new THREE.CylinderGeometry(.7, 1.3, 1, 9, 6).translate(0, .5, 0), .2, 3);
  scatter(g, hood, rockMat, 36, (o, i, c) => { const [x, z] = ring(R(0, 6.3), ARENA + 10, 75); const h = R(4, 12); o.position.set(x, hF(x, z) - .3, z); o.scale.set(R(.8, 1.6), h, R(.8, 1.6)); o.rotation.y = R(0, 6); c.setHSL(R(.04, .07), R(.35, .5), R(.36, .48)); return 1; });
  const cm = new THREE.MeshStandardMaterial({ color: 0x6dff9a, emissive: 0x2dd870, emissiveIntensity: 1.3, roughness: .15, flatShading: true });
  scatter(g, new THREE.OctahedronGeometry(.6, 0), cm, 42, (o, i) => { const a = Math.floor(i / 7) * Math.PI / 3 + .3, cx = Math.cos(a) * (ARENA + 8), cz = Math.sin(a) * (ARENA + 8); o.position.set(cx + R(-2, 2), R(.4, 1.2), cz + R(-2, 2)); o.scale.set(R(.6, 1.2), R(1.5, 4), R(.6, 1.2)); o.rotation.set(R(-.4, .4), R(0, 3), R(-.4, .4)); }, false);
  // layered sandstone: cream, ochre, rust and deep red bands with dark ledge lines, on great stone arches and flat-topped mesas
  const sMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95 });
  for (const [a, d, sc, ry] of [[.55, 66, 1, .3], [3.6, 74, 1.25, -.5]]) {
    const ag = lumpy(new THREE.TorusGeometry(9, 2.3, 9, 30, Math.PI), .12, .35).scale(sc, sc * 1.15, sc * 1.35); paint(ag, strata);
    const x = Math.cos(a) * d, z = Math.sin(a) * d, arch = new THREE.Mesh(ag, sMat); arch.position.set(x, hF(x, z) - 1.2, z); arch.rotation.y = a + Math.PI / 2 + ry; arch.castShadow = true; g.add(arch);
    for (const sx of [-1, 1]) { const fg = lumpy(new THREE.CylinderGeometry(2.4, 3.4, 4, 9, 3).translate(0, 2, 0), .15, .5).scale(sc * 1.1, sc, sc * 1.4); paint(fg, strata); const ft = new THREE.Mesh(fg, sMat), ox = Math.cos(arch.rotation.y) * 9 * sc * sx, oz = -Math.sin(arch.rotation.y) * 9 * sc * sx; ft.position.set(x + ox, hF(x + ox, z + oz) - 1.5, z + oz); ft.rotation.y = arch.rotation.y; g.add(ft); }
  }
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * 6.283 + 1.7 + R(-.25, .25), d = R(63, 68), h = R(13, 22), r = R(4, 6), mg = lumpy(new THREE.CylinderGeometry(r, r * R(1.25, 1.5), h, 16, 10).translate(0, h / 2, 0), .09, .12);
    paint(mg, (c, x, y, z) => { strata(c, x, y, z); if (y > h - .6) c.setRGB(.7, .52, .34); }); const x = Math.cos(a) * d, z = Math.sin(a) * d, me = new THREE.Mesh(mg, sMat); me.position.set(x, hF(x, z) - 1, z); me.rotation.y = R(0, 6); me.castShadow = true; g.add(me);
  }
}

function lavaTex() {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
  x.fillStyle = '#ff5a10'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 160; i++) { const px = R(0, S), py = R(0, S), r = R(6, 28); const gr = x.createRadialGradient(px, py, 0, px, py, r); const hot = Math.random() < .4; gr.addColorStop(0, hot ? 'rgba(255,230,120,.9)' : 'rgba(60,12,4,.85)'); gr.addColorStop(1, hot ? 'rgba(255,140,30,0)' : 'rgba(120,20,0,0)'); x.fillStyle = gr; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { x.beginPath(); x.arc(px + ox, py + oy, r, 0, 7); x.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t;
}
function buildFireRealm(g) {
  const hF = (x, z) => { const d = Math.hypot(x, z), n = noise(x, z); let h = -2.6 * ss(ARENA + 3, ARENA + 6, d) * (1 - ss(ARENA + 15, ARENA + 19, d)); h += Math.max(0, d - ARENA - 19) * .06 * (1 + n * .6); h += ss(110, 200, d) * (55 + n * 18 + noise(x * 2, z * 2) * 5); return h; };
  realmTerrain(g, hF, (c, x, y, z, sl) => { const n = noise(x * 2.3, z * 2.3) * .5 + .5; c.setRGB(.1 + n * .06, .08 + n * .04, .075 + n * .03); c.lerp(new THREE.Color(.32, .28, .26), ss(.6, 1, n) * (1 - ss(.2, .5, sl)) * .6); if (y < -1.5) c.setRGB(.35, .08, .02); });
  realmPlaza(g, 0xffffff, 0xff6a20, { curb: 0x2e2624, glow: 1.1, floor: 'fire' });
  const lt = lavaTex(); lt.repeat.set(10, 10);
  const lava = new THREE.Mesh(new THREE.RingGeometry(ARENA + 2.5, ARENA + 19, 128, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: lt, color: new THREE.Color(1.5, 1.2, 1.1), toneMapped: false }));
  lava.position.y = -1.7; g.add(lava); g.userData.lava = lt;
  // volcano
  const vg = lumpy(new THREE.CylinderGeometry(22, 130, 150, 48, 10, true), .08, .02).translate(0, 75, 0);
  paint(vg, (c, x, y) => c.setRGB(.09, .07, .07).lerp(new THREE.Color(.4, .1, .03), ss(120, 150, y)));
  const vol = new THREE.Mesh(vg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })); vol.position.set(-170, -5, 300); g.add(vol);
  const cr = new THREE.Mesh(new THREE.CircleGeometry(22, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .9, .3), toneMapped: false })); cr.position.set(-170, 138, 300); g.add(cr);
  g.userData.crater = new V3(-170, 140, 300);
  // lava rivers: glowing streams winding down the dark slopes into the moat, and lava runs pouring down the volcano
  const rivers = []; g.userData.rivers = rivers;
  const ribbon = (pts, w0, w1) => { const pos = [], uv = [], idx = []; let len = 0; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, w = (w0 + (w1 - w0) * i / (pts.length - 1)) * (.8 + .4 * Math.sin(i * 1.3)); if (i) len += pts[i].distanceTo(pts[i - 1]); pos.push(pts[i].x + nx * w, pts[i].y, pts[i].z + nz * w, pts[i].x - nx * w, pts[i].y, pts[i].z - nz * w); uv.push(0, len / 9, 1, len / 9); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals(); return gg; };
  const rmat = () => { const t = lavaTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); rivers.push(t); return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.6, 1.15, 1), toneMapped: false, side: THREE.DoubleSide }); };
  const rm = rmat();
  for (let i = 0; i < 11; i++) { const a0 = i / 11 * 6.283 + R(-.15, .15), pts = []; let a = a0; for (let d = 175; d >= ARENA + 17; d -= 4) { a += Math.sin(d * .05 + i) * .012; const x = Math.cos(a) * d, z = Math.sin(a) * d; pts.push(new V3(x, hF(x, z) + .25, z)); }
    const rv2 = new THREE.Mesh(ribbon(pts, .6, 2.4 + R(0, 1.4)), rm); g.add(rv2); }
  const rm2 = rmat();
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3, pts = []; for (let k = 0; k <= 20; k++) { const t = k / 20, r = 23 + t * 104, y = 145 - t * 148; pts.push(new V3(-170 + Math.cos(a + Math.sin(t * 6 + i) * .06) * r, y, 300 + Math.sin(a + Math.sin(t * 6 + i) * .06) * r)); } g.add(new THREE.Mesh(ribbon(pts, 1.4, 4.5), rm2)); }
  // obsidian spikes
  const obs = new THREE.MeshStandardMaterial({ color: 0x15101a, roughness: .15, metalness: .4, flatShading: true });
  scatter(g, new THREE.ConeGeometry(1, 1, 5).translate(0, .5, 0), obs, 60, (o) => { const [x, z] = ring(R(0, 6.3), ARENA + 20, 95); o.position.set(x, hF(x, z) - .4, z); o.scale.set(R(.8, 2.2), R(3, 11), R(.8, 2.2)); o.rotation.set(R(-.3, .3), R(0, 6), R(-.3, .3)); });
  // braziers
  const bm = new THREE.MeshStandardMaterial({ color: 0x2a2220, roughness: .6, metalness: .3 });
  g.userData.braz = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8, x = Math.cos(a) * (ARENA + 1.9), z = Math.sin(a) * (ARENA + 1.9); const b = new THREE.Mesh(new THREE.CylinderGeometry(.9, .5, 1.6, 8).translate(0, .8, 0), bm); b.position.set(x, .3, z); b.castShadow = true; g.add(b); g.userData.braz.push(new V3(x, 2.1, z)); }
  // vents
  g.userData.vents = VENTS.map(([x, z]) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(VENT_R * .8, .35, 8, 24).rotateX(Math.PI / 2), obs); rim.position.set(x, .1, z); rim.castShadow = true; g.add(rim);
    const core = glowDisk(g, x, z, VENT_R * .75, 0xff5010); core.material.emissiveIntensity = .3; return core;
  });
}

const ISL_TREE = new THREE.ConeGeometry(1, 1, 7), ISL_LEAF = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x3f7a34).convertSRGBToLinear(), roughness: .9, flatShading: true }), ISL_SHRINE = new THREE.MeshStandardMaterial({ color: 0xf0ebe0, roughness: .5 }), ISL_ROOF = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xb8402a).convertSRGBToLinear(), roughness: .6, flatShading: true });
function buildAirRealm(g) {
  realmPlaza(g, 0xc8c4bc, 0xd8b45a, { curb: 0xd8d0c0, glow: .4, floor: 'air' });
  plazaMosaic(g, 'air');
  const rim = new THREE.Mesh(new THREE.RingGeometry(ARENA + 1.2, ARENA + 5, 128, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5f8a38, roughness: .95 })); rim.position.y = .01; rim.receiveShadow = true; g.add(rim);
  const ug = lumpy(new THREE.ConeGeometry(ARENA + 5, 48, 48, 8, true).rotateX(Math.PI), .1, .08);
  paint(ug, (c, x, y) => c.setRGB(.42, .36, .3).lerp(new THREE.Color(.25, .22, .2), ss(10, -20, y)));
  const under = new THREE.Mesh(ug, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true })); under.position.y = -24; g.add(under);
  const fragS = `float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}`;
  [[-30, .012, .55], [-48, .008, 1]].forEach(([y, sc, op], li) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: li === 0, depthWrite: li !== 0, uniforms: { t: GT },
      vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float t;varying vec3 vW;${fragS}
        void main(){vec2 p=vW.xz*${sc}+vec2(t*.012,t*.005);float n=fbm(p),n2=fbm(p*2.7+5.);float a=smoothstep(.35,.7,n);
          vec3 c=mix(vec3(.66,.74,.86),vec3(1.,.99,.96),clamp(n2*1.1+a*.3,0.,1.));
          float fd=smoothstep(200.,1000.,length(vW.xz-cameraPosition.xz));c=mix(c,vec3(.84,.9,.97),fd);
          gl_FragColor=vec4(c,${li === 0 ? '(.2+a*.8)*(1.-fd*.6)' : '1.'});
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`
    })); m.position.y = y; g.add(m);
  });
  // floating islands
  const isl = new THREE.Group(); g.add(isl); g.userData.isl = isl;
  const topM = new THREE.MeshStandardMaterial({ color: 0x6a9a40, roughness: .95, flatShading: true }), botM = new THREE.MeshStandardMaterial({ color: 0x6e6258, roughness: .95, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const [x, z, d] = ring(i / 16 * Math.PI * 2 + R(-.15, .15), 85, 260), s = R(4, 12) * (1 + d / 260), ig = new THREE.Group();
    const top = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(s, s * .9, s * .25, 10), .12, .2), topM); ig.add(top);
    const bot = new THREE.Mesh(lumpy(new THREE.ConeGeometry(s * .9, s * 1.6, 10).rotateX(Math.PI).translate(0, -s * .9, 0), .14, .2), botM); ig.add(bot);
    for (let k = 0, nt = 2 + (i % 3); k < nt; k++) { const ta = R(0, 6.3), tr = R(0, s * .6), th = R(.8, 1.4) * s * .32; const tree = new THREE.Mesh(ISL_TREE, ISL_LEAF); tree.scale.set(th * .45, th, th * .45); tree.position.set(Math.cos(ta) * tr, s * .12 + th * .5, Math.sin(ta) * tr); ig.add(tree); }
    if (i % 4 === 0) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(s * .16, s * .2, s * .32, 8), ISL_SHRINE); sh.position.set(0, s * .28, 0); ig.add(sh); const rf = new THREE.Mesh(new THREE.ConeGeometry(s * .3, s * .22, 8), ISL_ROOF); rf.position.set(0, s * .55, 0); ig.add(rf); }
    ig.position.set(x, R(-12, 40), z); ig.userData.y0 = ig.position.y; ig.userData.ph = R(0, 6); isl.add(ig);
  }
  // marble columns with gold caps
  const mm = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: .4, envMapIntensity: .9 }), gm = new THREE.MeshStandardMaterial({ color: 0xd8b45a, roughness: .3, metalness: .9 });
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, x = Math.cos(a) * (ARENA + 3.5), z = Math.sin(a) * (ARENA + 3.5);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.7, .8, 8, 16), mm); c.position.set(x, 4, z); c.castShadow = true; g.add(c);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2, .5, 2), gm); cap.position.set(x, 8.25, z); cap.rotation.y = -a; g.add(cap); }
  // prayer flags strung between the columns, fluttering in the wind
  { const pos = [], col = [], fl = [], rn = [], idx = [], line = [], FC = [0x2f6fd8, 0xf4f4f0, 0xd8382a, 0x2fa85a, 0xf2c230].map(h => new THREE.Color(h).convertSRGBToLinear()), CR = ARENA + 3.5;
    for (let i = 0; i < 12; i++) { const a0 = (i + .5) / 12 * Math.PI * 2, a1 = (i + 1.5) / 12 * Math.PI * 2, p0 = new V3(Math.cos(a0) * CR, 8.3, Math.sin(a0) * CR), p1 = new V3(Math.cos(a1) * CR, 8.3, Math.sin(a1) * CR), N = 10;
      for (let k = 0; k <= 16; k++) { const t = k / 16, q = p0.clone().lerp(p1, t); q.y -= Math.sin(t * Math.PI) * 1.6; line.push(q); }
      for (let k = 1; k < N; k++) { const t = k / N, q = p0.clone().lerp(p1, t); q.y -= Math.sin(t * Math.PI) * 1.6; const dir = p1.clone().sub(p0).normalize(), rad = new V3(q.x, 0, q.z).normalize(), w = .38, h = .55, c = FC[(i * N + k) % 5], base = pos.length / 3;
        for (const [u, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { pos.push(q.x + dir.x * u * w / 2, q.y - v * h, q.z + dir.z * u * w / 2); col.push(c.r, c.g, c.b); fl.push(v); rn.push(rad.x, 0, rad.z); }
        idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); fg.setAttribute('fl', new THREE.Float32BufferAttribute(fl, 1)); fg.setAttribute('rn', new THREE.Float32BufferAttribute(rn, 3)); fg.setIndex(idx); fg.computeVertexNormals();
    const fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide });
    fm.onBeforeCompile = sh => { sh.uniforms.uT = GT; sh.vertexShader = 'uniform float uT;attribute float fl;attribute vec3 rn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += rn * fl * (sin(uT * 7. + position.x * .9 + position.z * .7) * .22 + .18);'); };
    fm.customProgramCacheKey = () => 'flags';
    const flags = new THREE.Mesh(fg, fm); flags.frustumCulled = false; g.add(flags);
    const lg = new THREE.BufferGeometry().setFromPoints(line.flatMap((q, k) => k % 17 === 16 ? [] : [q, line[k + 1]])); g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x6a5a48 }))); }
  g.userData.pads = UPDRAFTS.map(([x, z]) => { const r = new THREE.Mesh(new THREE.TorusGeometry(2, .18, 8, 32).rotateX(Math.PI / 2), gm); r.position.set(x, .12, z); g.add(r); return glowDisk(g, x, z, 1.9, 0x7ae8ff); });
}

function buildWaterRealm(g) {
  const om = new THREE.MeshStandardMaterial({ color: 0x0a2a44, roughness: .1, metalness: .2, envMapIntensity: 1.3 });
  om.onBeforeCompile = sh => {
    sh.uniforms.uT = GT;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `vec2 wp=position.xy;float a1=wp.x*.06+uT*1.1,a2=wp.y*.08+uT*.8,a3=(wp.x+wp.y)*.13+uT*1.7;
        vec3 objectNormal=normalize(vec3(-(cos(a1)*.036+cos(a3)*.026),-(cos(a2)*.04+cos(a3)*.026),1.));`)
      .replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.z+=sin(a1)*.6+sin(a2)*.5+sin(a3)*.2;');
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800, 160, 160), om); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.4; sea.receiveShadow = true; g.add(sea);
  const shelf = new THREE.RingGeometry(ARENA + 1, ARENA + 10, 128, 3); shelf.rotateX(-Math.PI / 2);
  { const q = shelf.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), d = Math.hypot(x, z); if (d > ARENA + 5) { const k = (ARENA + 6 + noise(x * .4, z * .4) * 3) / d; q.setX(i, x * k); q.setZ(i, z * k); } } shelf.computeVertexNormals(); }
  const sh = new THREE.Mesh(shelf, new THREE.MeshStandardMaterial({ color: 0xeaf4ff, roughness: .6 })); sh.position.y = .0; sh.receiveShadow = true; g.add(sh);
  const sk = new THREE.Mesh(new THREE.CylinderGeometry(ARENA + 7, ARENA + 4, 3, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x9cc8e8, roughness: .3, side: THREE.DoubleSide })); sk.position.y = -1.5; g.add(sk);
  realmPlaza(g, 0xffffff, 0x5cc8ff, { curb: 0xa8c8e0, glow: .6, floor: 'water' });
  const im = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35, flatShading: true, envMapIntensity: 1 });
  scatter(g, lumpy(new THREE.IcosahedronGeometry(1, 1), .22, 2), im, 70, (o, i, c) => { const far = i > 45; const [x, z] = ring(R(0, 6.3), far ? 260 : 75, far ? 420 : 240); const s = far ? R(25, 60) : R(3, 14); o.position.set(x, -1.5, z); o.scale.set(s, s * R(.5, 1.4), s * R(.7, 1.3)); o.rotation.set(0, R(0, 6), 0); c.setRGB(R(.8, .95), R(.9, 1), 1); return 1; });
  scatter(g, lumpy(new THREE.IcosahedronGeometry(1, 0), .1, 3), im, 30, (o, i, c) => { const [x, z] = ring(R(0, 6.3), ARENA + 4, ARENA + 9); const s = R(.6, 2); o.position.set(x, R(0, .3), z); o.scale.set(s, s * R(1.5, 3), s); o.rotation.set(R(-.3, .3), R(0, 6), R(-.3, .3)); c.setRGB(.75, .9, 1); return 1; });
  g.userData.ice = ICE.map(([x, z, r]) => { const m = glowDisk(g, x, z, r, 0xbfe6ff); m.material.emissiveIntensity = .15; m.material.roughness = .05; m.material.metalness = .3; m.material.opacity = .7; return m; });
}
function setMap(k) {
  if (!MAPS[k]) k = 'temple';
  const M = MAPS[k];
  if (!M.g) { M.g = new THREE.Group(); M.build(M.g); scene.add(M.g); }
  for (const key of MAP_KEYS) if (MAPS[key].g) MAPS[key].g.visible = MAPS[key] === M;
  if (CUR === M && M.envDone) return;
  CUR = M; MAPK = k;
  { const SC = { sand: 0xdcb77a, shadow: 0x5a5466, light: 0xeae4d2, sea: 0xa8bec4, thor: 0xe2e8ee, plant: 0x8a8450, zeus: 0xbcb2a6, water: 0xd6e6f0, fire: 0x5e4c44, earth: 0xb88658, air: 0xe2e6ec, metal: 0x8a5e44 }; if (!COL._d2) COL._d2 = COL.dirt2.clone(); COL.dirt2.copy(SC[k] != null ? C(SC[k]) : COL._d2); } // footstep and movement dust takes the colour of each arena's ground: pale sand, snow, dark grave soil, wet stone
  const U = skyMesh.material.uniforms, S = M.sky;
  U.zen.value.set(...S.zen); U.hor.value.set(...S.hor); U.gnd.value.set(...S.gnd); U.sunC.value.set(...S.sunC); U.cl.value = S.cl; U.cc0.value.set(...S.cc0); U.cc1.value.set(...S.cc1); U.night.value = S.night;
  sunDir.set(...M.sunDir).normalize();
  sun.color.set(M.sun[0]); sun.intensity = M.sun[1];
  hemi.color.set(M.hemi[0]); hemi.groundColor.set(M.hemi[1]); hemi.intensity = M.hemi[2];
  if (!fillL.parent) { scene.add(fillL); scene.add(fillL.target); } fillL.color.set(M.hemi[0]).lerp(new THREE.Color(M.hemi[1]), .35); fillL.intensity = Math.max(.38, .85 - M.hemi[2]) * (M.sun[1] > 1.9 ? 1 : .8); fillL.position.set(-sunDir.x * 50, 22, -sunDir.z * 50); fillL.target.position.set(0, 0, 0);
  scene.fog.color.set(M.fog[0]); scene.fog.near = M.fog[1]; scene.fog.far = M.fog[2];
  renderer.toneMappingExposure = M.exp;
  ruinMat.color.set(M.ruin); runeMat.color.set(M.runeC); runeMat.emissive.set(M.rune);
  { const t = ruinTexFor(k); if (t && ruinMat.map !== t) { ruinMat.map = t; } for (const w of walls) if (w.m && w.m.material && w.m.material.customProgramCacheKey && w.m.material.customProgramCacheKey() === 'triplanar' && t) w.m.material.map = t; }
  AMB.setRGB(...M.amb.col);
  regenEnv();
  for (const key of MAP_KEYS) MAPS[key].envDone = false; M.envDone = true;
}
const AMB = new THREE.Color(1, .9, .6);
function pickMap(v) { return v === 'random' ? MAP_KEYS[1 + Math.floor(Math.random() * (MAP_KEYS.length - 1))] : (MAPS[v] ? v : 'temple'); }
function onIce(f) { if (CUR !== MAPS.water || !f.grounded) return false; for (const [x, z, r] of ICE) if ((f.pos.x - x) ** 2 + (f.pos.z - z) ** 2 < r * r) return true; return false; }
function ambientFx(dt, c) {
  const A = CUR.amb;
  if (Math.random() < dt * A.rate) glow.emit(new V3(c.x + R(-28, 28), R(A.y[0], A.y[1]), c.z + R(-28, 28)), new V3(R(-.3, .3) + (A.wind || 0), R(A.vy[0], A.vy[1]), R(-.3, .3) + (A.wind || 0) * .4), AMB, R(A.size[0], A.size[1]), R(A.life[0], A.life[1]), A.grav, .7);
}
function mapTick(dt) {
  const g = CUR.g, u = g && g.userData;
  if (!u) return;
  const play = state === 'play', ct = play ? roundClock : 0;
  if (u.spray && Math.random() < dt * 9) { const a = R(0, 6.3), d = ARENA + R(7, 10); dust.emit(new V3(Math.cos(a) * d, -.6, Math.sin(a) * d), new V3(Math.cos(a) * R(-1, 1), R(3, 6), Math.sin(a) * R(-1, 1)), Math.random() < .7 ? COL.foam : COL.sea, R(.5, 1.1), R(.6, 1), 9); }
  if (CUR === MAPS.fire) {
    u.lava.offset.x += dt * .006; u.lava.offset.y += dt * .004; if (u.rivers) u.rivers.forEach((t, i) => t.offset.y += dt * (i ? .05 : .09));
    if (Math.random() < dt * 6) glow.emit(u.crater.clone().add(rv(10, 0)), new V3(R(-2, 2), R(8, 16), R(-2, 2)), COL.fire, R(2, 4), R(2, 4), 2, .8);
    if (Math.random() < dt * 3) dust.emit(u.crater.clone().add(rv(8, 4)), new V3(R(-1, 1) + 2, R(5, 9), R(-1, 1)), COL.smoke, R(14, 24), R(6, 9), -.2, .5, 6);
    for (const b of u.braz) if (Math.random() < dt * 14) glow.emit(b.clone().add(rv(.35, 0)), new V3(R(-.3, .3), R(1.5, 3), R(-.3, .3)), Math.random() < .5 ? COL.fire : COL.fire2, R(.3, .6), R(.4, .7), -1, .9);
    if (Math.random() < dt * 4) { const a = R(0, 6.3), d = R(ARENA + 4, ARENA + 17); glow.emit(new V3(Math.cos(a) * d, -1.5, Math.sin(a) * d), new V3(0, R(2, 5), 0), COL.fire2, R(.3, .7), R(.6, 1), 6, .9); }
    VENTS.forEach(([x, z, off], i) => {
      const core = u.vents[i], ph = play ? ((ct + off) % VENT_T + VENT_T) % VENT_T : 99;
      const warn = ph < 1.6, erupt = ph >= 1.6 && ph < 2.6;
      core.material.emissiveIntensity = erupt ? 3 : warn ? .6 + Math.sin(ph * 18) * .4 + ph : .3;
      if (warn && Math.random() < dt * 25) glow.emit(new V3(x + R(-1.5, 1.5), .2, z + R(-1.5, 1.5)), new V3(0, R(1, 3), 0), COL.fire, R(.2, .4), .4, 0, .8);
      if (erupt) {
        for (let k = 0; k < 5; k++) glow.emit(new V3(x + R(-1, 1), R(.2, 1), z + R(-1, 1)), new V3(R(-1.5, 1.5), R(10, 18), R(-1.5, 1.5)), Math.random() < .5 ? COL.fire : COL.fire2, R(.6, 1.2), R(.5, .8), 6, .9);
        const eid = Math.floor((ct + off) / VENT_T);
        if (core.userData.eid !== eid) { core.userData.eid = eid; flashAt(new V3(x, 1.5, z), 0xff7a30, 4, .8, 16); shakeAt(new V3(x, 0, z), .35, 14); sfxImpact(new V3(x, .5, z), 'fire'); }
        for (const f of fighters) if (f.auth && f.alive && f.burrow <= 0 && f.pos.y < 6 && (f.pos.x - x) ** 2 + (f.pos.z - z) ** 2 < VENT_R * VENT_R) {
          f.ventHit = f.ventHit || {}; if (f.ventHit[i] === eid) continue; f.ventHit[i] = eid;
          f.hurt(12, f.pos.clone().sub(new V3(x, 0, z)).setY(0).normalize(), 6, null, { fx: 'burn', vent: 1 }); if (f.alive) { f.vy = Math.max(f.vy, 11); f.burn = Math.max(f.burn, 2); }
        }
      }
    });
  } else if (CUR === MAPS.metal && u.stacks) { for (const st of u.stacks) if (Math.random() < dt * 2) dust.emit(st.clone().add(rv(1.5, 0)), new V3(R(-1, 1) + 2, R(3, 6), R(-1, 1)), COL.smoke, R(8, 14), R(4, 7), -.2, .5, 4); }
  else if ((CUR === MAPS.zeus || CUR === MAPS.thor) && Math.random() < dt * .25) { const a = R(0, 6.3), d = R(90, 200), top = new V3(Math.cos(a) * d, R(60, 90), Math.sin(a) * d); boltLine(top, top.clone().add(new V3(R(-8, 8), -R(40, 70), R(-8, 8))), .3, .6); flashAt(top.clone().setY(40), 0xdfe8ff, 3, .3, 200); if (Math.random() < .5) sfxThunder(top, .3); }
  else if (CUR === MAPS.air) {
    for (const ig of u.isl.children) ig.position.y = ig.userData.y0 + Math.sin(GT.value * .4 + ig.userData.ph) * 1.5;
    u.pads.forEach((p, i) => {
      const [x, z] = UPDRAFTS[i]; p.material.emissiveIntensity = .6 + Math.sin(GT.value * 4 + i) * .2;
      if (Math.random() < dt * 18) dust.emit(new V3(x + R(-1.6, 1.6), .2, z + R(-1.6, 1.6)), new V3(0, R(6, 10), 0), COL.air, R(.25, .5), .9, 0, .5, 1);
      if (play) for (const f of fighters) if (f.auth && f.alive && f.burrow <= 0 && f.root <= 0 && f.pos.y < 1 && (f.pos.x - x) ** 2 + (f.pos.z - z) ** 2 < 4.4 && GT.value > (f.upT || 0)) {
        f.upT = GT.value + 1; f.vy = 18; f.pos.y += .05; f.glide = true; f.jumpCut = false;
        for (let k = 0; k < 16; k++) dust.emit(f.pos.clone().add(rv(.6, .3)), new V3(R(-1, 1), R(6, 12), R(-1, 1)), COL.air, R(.4, .8), .6, 0, .6, 2);
        sfxDodge(f); const L = locals.find(l => l.f === f); if (L) callout(L, 'Updraft! Hold Jump to glide');
      }
    });
  } else if (CUR === MAPS.water) {
    for (const f of fighters) if (f.alive && onIce(f) && f.hv && f.hv.lengthSq() > 9 && Math.random() < dt * 20) dust.emit(f.pos.clone().setY((f.floor || 0) + .1), rv(.6, .4), COL.ice, R(.2, .4), .4, 3, .7);
  }
}
MAPS.temple.g = TG; MAPS.temple.envDone = true;
