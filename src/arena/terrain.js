// The home temple: hills, trees, shrines and grass
// ---------- Renderer, scene ----------
function windify(mat, amt) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uT = GT;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wpos = instanceMatrix * vec4(0.,0.,0.,1.);
      float sw = sin(uT*1.6 + wpos.x*.13 + wpos.z*.09)*.6 + sin(uT*3.1 + wpos.x*.37 - wpos.z*.21)*.25;
      float hh = max(position.y, 0.);
      transformed.x += sw * hh * hh * ${amt.toFixed(3)}; transformed.z += sw * hh * hh * ${(amt * .6).toFixed(3)};`);
  };
  return mat;
}
function terrainH(x, z) {
  const d = Math.hypot(x, z), n = noise(x, z);
  let h = Math.max(0, d - 62) * .055 * (1 + n * .8) + (d > 58 ? n * .5 * ss(58, 70, d) : 0);
  const r = 1 - Math.min(1, Math.abs(noise(x * .55 + 13, z * .55 - 7)) / 1.6);
  h += ss(160, 320, d) * (35 + 85 * r * r + noise(x * 2.1, z * 2.1) * 6);
  return h;
}
function stoneTex() {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
  x.fillStyle = '#3a322b'; x.fillRect(0, 0, S, S);
  const rows = [80, 96, 72, 88, 96, 80]; let y = 0;
  for (const rh of rows) {
    let px = R(0, 120), first = px;
    while (px < first + S) {
      const w = Math.min(R(70, 150), first + S - px);
      const l = R(50, 66), hue = R(24, 40), sat = R(10, 22);
      for (const ox of [0, -S]) {
        const X = px + ox + 3, Y = y + 3, W = w - 6, H = rh - 6;
        const gr = x.createLinearGradient(X, Y, X + W, Y + H);
        gr.addColorStop(0, `hsl(${hue},${sat}%,${l + 4}%)`); gr.addColorStop(1, `hsl(${hue},${sat}%,${l - 6}%)`);
        x.fillStyle = gr; x.beginPath(); x.roundRect ? x.roundRect(X, Y, W, H, 7) : x.rect(X, Y, W, H); x.fill();
      }
      px += w;
    }
    y += rh;
  }
  const id = x.getImageData(0, 0, S, S), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 12; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(id, 0, 0);
  for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(40,30,22,.35)'; x.lineWidth = R(.6, 1.4); x.beginPath(); let cx = R(0, S), cy = R(0, S); x.moveTo(cx, cy); for (let k = 0; k < 4; k++) { cx += R(-18, 18); cy += R(-18, 18); x.lineTo(cx, cy); } x.stroke(); }
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '70,90,40' : '30,26,20'},${R(.1, .3)})`; x.beginPath(); x.arc(R(0, S), R(0, S), R(1, 5), 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = ANISO; return t;
}
const shrines = [], TFIRE = [], TG = new THREE.Group(); scene.add(TG);
{
  // terrain
  const G = new THREE.PlaneGeometry(1000, 1000, 220, 220);
  G.rotateX(-Math.PI / 2);
  const p = G.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, terrainH(p.getX(i), p.getZ(i)));
  G.computeVertexNormals();
  const nrm = G.attributes.normal, cols = [], c = new THREE.Color();
  const grass = new THREE.Color(0x4f7a2a), dry = new THREE.Color(0x9a8a3e), rock = new THREE.Color(0x6a6668).convertSRGBToLinear(), snow = new THREE.Color(0xeef2f8), dirt = new THREE.Color(0x6b5236), forest = new THREE.Color(0x2f5527).convertSRGBToLinear(), crag = new THREE.Color(0x45403f).convertSRGBToLinear();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.hypot(x, z), slope = 1 - nrm.getY(i);
    const m = noise(x * 2.7 + 40, z * 2.7) * .5 + .5;
    c.copy(grass).lerp(dry, ss(.3, 1, m) * .7 + ss(40, 160, d) * .25);
    c.lerp(dirt, ss(ARENA + 4, ARENA, d) * .7);
    c.lerp(forest, ss(8, 22, y) * (1 - ss(45, 70, y)) * (1 - ss(.25, .5, slope)) * .85);
    c.lerp(rock, Math.min(1, ss(.12, .35, slope) * .9 + ss(38, 70, y) * .7));
    c.lerp(crag, ss(.45, .75, slope) * .55 * (.6 + .4 * m));
    c.lerp(snow, ss(78, 104, y + noise(x * 3, z * 3) * 10) * (1 - ss(.42, .66, slope) * .75));
    cols.push(c.r, c.g, c.b);
  }
  G.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const ground = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .97, envMapIntensity: .5 }));
  ground.receiveShadow = true; TG.add(ground);

  // stone plaza
  const tex = stoneTex(); tex.repeat.set(17, 17);
  const PG = new THREE.RingGeometry(0, ARENA + 1.2, 128, 24); PG.rotateX(-Math.PI / 2);
  paint(PG, (col, x, y, z) => { const d = Math.hypot(x, z), n = noise(x * 1.7 + 9, z * 1.7) * .5 + .5; col.setScalar(.82 + n * .22 - ss(ARENA - 10, ARENA + 1, d) * .12); col.g *= .99; col.b *= .96; });
  const plaza = new THREE.Mesh(PG, new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: .35, vertexColors: true, roughness: .85, envMapIntensity: .45 }));
  plaza.position.y = .02; plaza.receiveShadow = true; TG.add(plaza);
  const inlayMat = new THREE.MeshStandardMaterial({ color: 0xcdb894, roughness: .6, metalness: .05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  [[9, .45], [26, .6], [ARENA - 1.5, .7]].forEach(([r, w]) => { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 160).rotateX(-Math.PI / 2), inlayMat); m.position.y = .03; m.receiveShadow = true; TG.add(m); });
  ['water', 'fire', 'air', 'earth'].forEach((k, i) => {
    const col = new THREE.Color(ELS[k].col);
    const a0 = i * Math.PI / 2 + .09, al = Math.PI / 2 - .18;
    const m = new THREE.Mesh(new THREE.RingGeometry(5.02, 5.48, 48, 1, a0 + .03, al - .06).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .55, roughness: .3, metalness: .4, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.position.y = .036; TG.add(m);
    for (const r of [4.88, 5.62]) { const t = new THREE.Mesh(new THREE.RingGeometry(r - .05, r + .05, 48, 1, a0, al).rotateX(-Math.PI / 2), inlayMat); t.position.y = .037; TG.add(t); }
  });
  // curb blocks
  const curbN = 84, curb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xb8a284, roughness: .85, map: tex }), curbN);
  const o = new THREE.Object3D();
  for (let i = 0; i < curbN; i++) { const a = i / curbN * Math.PI * 2, r = ARENA + 1.9; o.position.set(Math.cos(a) * r, .22, Math.sin(a) * r); o.rotation.set(R(-.03, .03), -a, R(-.03, .03)); o.scale.set(1.3, .55 + R(-.06, .06), (2 * Math.PI * r / curbN) * .96); o.updateMatrix(); curb.setMatrixAt(i, o.matrix); }
  curb.castShadow = curb.receiveShadow = true; TG.add(curb);
  // columns
  const colMat = new THREE.MeshStandardMaterial({ color: 0xd9c8a8, roughness: .75, map: tex, envMapIntensity: .8 });
  const shaft = new THREE.CylinderGeometry(.85, .95, 1, 16, 1);
  { const q = shaft.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 - .06 * Math.max(0, Math.cos(a * 16)); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } shaft.computeVertexNormals(); }
  const base = new THREE.BoxGeometry(2.4, .6, 2.4), cap = new THREE.BoxGeometry(2.2, .5, 2.2);
  const nCol = 16, shafts = new THREE.InstancedMesh(shaft, colMat, nCol), bases = new THREE.InstancedMesh(base, colMat, nCol), caps = new THREE.InstancedMesh(cap, colMat, nCol);
  let nc = 0;
  for (let i = 0; i < nCol; i++) {
    const a = (i + .5) / nCol * Math.PI * 2, r = ARENA + 5.2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const broken = i % 5 === 2, h = broken ? R(2.5, 4.5) : 9;
    o.rotation.set(0, R(0, 3), 0); o.position.set(x, .3, z); o.scale.set(1, 1, 1); o.updateMatrix(); bases.setMatrixAt(i, o.matrix);
    o.position.set(x, .6 + h / 2, z); o.scale.set(1, h, 1); o.rotation.set(broken ? R(-.08, .08) : 0, R(0, 3), broken ? R(-.08, .08) : 0); o.updateMatrix(); shafts.setMatrixAt(i, o.matrix);
    if (!broken) { o.position.set(x, .6 + h + .25, z); o.scale.set(1, 1, 1); o.rotation.set(0, -a, 0); o.updateMatrix(); caps.setMatrixAt(nc++, o.matrix); }
  }
  caps.count = nc;
  [shafts, bases, caps].forEach(m => { m.castShadow = m.receiveShadow = true; TG.add(m); });
  // element shrines
  ['fire', 'water', 'earth', 'air'].forEach((k, i) => {
    const a = i * Math.PI / 2 + Math.PI / 4, r = ARENA + 7.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.9, 2.6, 8), colMat); ped.position.set(x, 1.3, z); ped.castShadow = ped.receiveShadow = true; TG.add(ped);
    const col = new THREE.Color(ELS[k].col);
    const cm = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.6, roughness: .15, metalness: .1, flatShading: true });
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(.9, 0), cm); cr.scale.y = 1.6; cr.position.set(x, 4.6, z); TG.add(cr);
    shrines.push({ m: cr, k, p: new V3(x, 4.6, z), col });
  });
  // boulders
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a7a6a, flatShading: true, roughness: .92 });
  const rg = new THREE.DodecahedronGeometry(1, 1);
  { const q = rg.attributes.position; for (let i = 0; i < q.count; i++) { const v = new V3().fromBufferAttribute(q, i); v.multiplyScalar(1 + noise(v.x * 9, v.z * 9 + v.y * 5) * .14); q.setXYZ(i, v.x, v.y, v.z); } rg.computeVertexNormals(); }
  const nR = 90, rocks = new THREE.InstancedMesh(rg, rockMat, nR), rc = new THREE.Color();
  for (let i = 0; i < nR; i++) {
    const a = R(0, Math.PI * 2), d = i < 50 ? R(ARENA + 9, ARENA + 22) : R(ARENA + 22, 150), s = i < 50 ? R(.8, 3.4) : R(2, 6);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    o.position.set(x, terrainH(x, z) + s * .2, z); o.scale.set(s, s * R(.55, 1), s * R(.8, 1.2)); o.rotation.set(R(0, 3), R(0, 3), R(0, 3)); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix);
    rocks.setColorAt(i, rc.setHSL(R(.06, .1), R(.08, .18), R(.38, .55)));
  }
  rocks.castShadow = rocks.receiveShadow = true; TG.add(rocks);
  // grass
  const blades = [];
  for (let k = 0; k < 6; k++) {
    const h = R(.45, .9), b = new THREE.PlaneGeometry(.07, h, 1, 4), q = b.attributes.position;
    for (let i = 0; i < q.count; i++) { const y = q.getY(i) + h / 2, t = y / h; q.setXYZ(i, q.getX(i) * (1 - t * .9), y, y * y * .35); }
    b.rotateY(k * 1.05 + R(-.3, .3)); b.translate(R(-.18, .18), 0, R(-.18, .18));
    paint(b, (col, x, y) => { const t = y / .9; col.setRGB(.12 + t * .45, .22 + t * .5, .06 + t * .14); });
    blades.push(b);
  }
  const nG = window.FLOW_VR ? 3600 : HI ? (MOBILE ? 6000 : 16000) : 3000; // the headset (the original Quest included) gets fewer, denser-looking grass tufts: 16000 of them were 770k triangles a frame
  const gm = windify(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .9, envMapIntensity: .4 }), .5);
  const tufts = new THREE.InstancedMesh(mergeGeos(blades), gm, nG), gc = new THREE.Color();
  for (let i = 0; i < nG; i++) {
    const a = R(0, Math.PI * 2), d = ARENA + 3.2 + Math.pow(Math.random(), 1.6) * 90, x = Math.cos(a) * d, z = Math.sin(a) * d;
    o.position.set(x, terrainH(x, z), z); o.rotation.set(0, R(0, 6.3), 0); o.scale.setScalar(R(.8, 1.7)); o.updateMatrix(); tufts.setMatrixAt(i, o.matrix);
    const m = noise(x * 2.7 + 40, z * 2.7) * .5 + .5; tufts.setColorAt(i, gc.setRGB(1, 1, 1).lerp(new THREE.Color(1.5, 1.25, .7), ss(.3, 1, m) * .8));
  }
  tufts.receiveShadow = true; TG.add(tufts);
  // flowers
  const nF = HI ? 900 : 250, flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.09, 0), new THREE.MeshStandardMaterial({ roughness: .6 }), nF);
  const FC = [0xffe066, 0xffffff, 0xff8fb1, 0xb59cff, 0xff9a3c];
  for (let i = 0; i < nF; i++) { const a = R(0, Math.PI * 2), d = ARENA + 4 + Math.random() * 70, x = Math.cos(a) * d, z = Math.sin(a) * d; o.position.set(x, terrainH(x, z) + R(.35, .6), z); o.scale.setScalar(R(.8, 1.4)); o.rotation.set(0, 0, 0); o.updateMatrix(); flowers.setMatrixAt(i, o.matrix); flowers.setColorAt(i, gc.set(FC[i % FC.length])); }
  TG.add(flowers);
  // pine trees
  // the temple itself: a great marble temple up on the rise beyond the trees, with gold trim, glowing doorway and fire braziers on its steps
  const TPX = 0, TPZ = 158;
  {
    const ty = terrainH(TPX, TPZ) + 2.5, TT = new THREE.Group(), P = [], W = 46, D = 30, CH = 15, mar = (c, x, y, z) => c.setRGB(.86, .82, .74).multiplyScalar(.9 + noise(x * .3, y * .3 + z * .2) * .08);
    const box = (w, h, d, x, y, z, f = mar) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z); paint(g, f); P.push(g); };
    box(W + 14, 12, D + 14, 0, -5, 0, (c) => c.setRGB(.6, .56, .5));
    for (let k = 0; k < 3; k++) box(W + 8 - k * 3, 1, D + 8 - k * 3, 0, 1.5 + k, 0);
    const colG = (x, z) => { const g = new THREE.CylinderGeometry(.95, 1.1, CH, 14, 1).translate(x, 4 + CH / 2, z); paint(g, mar); P.push(g); const b = new THREE.BoxGeometry(2.6, .6, 2.6).translate(x, 4.3, z); paint(b, mar); P.push(b); const cp = new THREE.BoxGeometry(2.7, .7, 2.7).translate(x, 4 + CH - .2, z); paint(cp, mar); P.push(cp); };
    for (let i = 0; i < 9; i++) { const x = -W / 2 + 3 + i * (W - 6) / 8; colG(x, -D / 2 + 3); colG(x, D / 2 - 3); }
    for (let i = 1; i < 5; i++) { const z = -D / 2 + 3 + i * (D - 6) / 5; colG(-W / 2 + 3, z); colG(W / 2 - 3, z); }
    box(W - 4, 7, D - 10, 0, 7.5, 2, (c) => c.setRGB(.74, .7, .62));
    box(W - 1, 2.2, D - 1, 0, 4 + CH + 1.1, 0);
    box(W - .6, .5, D - .6, 0, 4 + CH + 2.35, 0, (c) => c.setRGB(.95, .72, .3));
    const ped = new THREE.BufferGeometry(), yb = 4 + CH + 2.6, ht = 7, hw = W / 2, hd = D / 2;
    ped.setAttribute('position', new THREE.Float32BufferAttribute([-hw, yb, -hd, hw, yb, -hd, 0, yb + ht, -hd, -hw, yb, hd, hw, yb, hd, 0, yb + ht, hd], 3));
    ped.setIndex([0, 1, 2, 4, 3, 5, 0, 2, 5, 0, 5, 3, 1, 4, 5, 1, 5, 2, 0, 3, 4, 0, 4, 1]); paint(ped, (c, x, y) => y > yb + .1 ? c.setRGB(.62, .26, .2) : c.setRGB(.86, .82, .74)); P.push(ped.toNonIndexed());
    const tg = mergeGeos(P.map(g => g.index ? g.toNonIndexed() : g)), tm = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, envMapIntensity: .5, flatShading: true }));
    tm.castShadow = tm.receiveShadow = true; TT.add(tm); TT.position.set(TPX, ty, TPZ); TT.rotation.y = Math.PI; TT.scale.setScalar(1.7); TG.add(TT);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(7, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.2, .5), toneMapped: false })); door.position.set(0, 8.5, D / 2 - 4.95); TT.add(door);
    const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .8, .3), transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), glowM); halo.position.copy(door.position).add(new V3(0, 0, .2)); TT.add(halo);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, .5, 1, 10), new THREE.MeshStandardMaterial({ color: 0x3a3028, metalness: .6, roughness: .5 })), fireM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2, .9, .3), toneMapped: false });
    for (const sx of [-1, 1]) { const bx = sx * 12, bz = D / 2 + 5; const st = new THREE.Mesh(new THREE.CylinderGeometry(.4, .6, 3.4, 8), new THREE.MeshStandardMaterial({ color: 0x8a8070, roughness: .8 })); st.position.set(bx, 4.7, bz); TT.add(st); const b = bowl.clone(); b.position.set(bx, 6.8, bz); TT.add(b);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(.8, 2.4, 8), fireM); fl.position.set(bx, 8.3, bz); TT.add(fl); TFIRE.push(fl); }
    TT.updateMatrixWorld(true); TFIRE.forEach(fl => fl.userData.wp = fl.getWorldPosition(new V3()));
  }
  const parts = [];
  const trunk = new THREE.CylinderGeometry(.18, .3, 3, 7).translate(0, 1.5, 0); paint(trunk, col => col.setRGB(.28, .19, .12)); parts.push(trunk);
  for (let k = 0; k < 6; k++) {
    const r = 2.45 - k * .36, hh = 2.2 - k * .12, cg = new THREE.ConeGeometry(r, hh, 12, 2).translate(0, 2.2 + k * 1.02, 0), q = cg.attributes.position, by = 2.2 + k * 1.02 - hh / 2;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), y = q.getY(i), a = Math.atan2(z, x), rr = Math.hypot(x, z); if (rr > .01) { const jag = 1 + .16 * Math.sin(a * 6 + k * 1.7) + .06 * Math.sin(a * 13 + k); q.setX(i, x * jag); q.setZ(i, z * jag); if (Math.abs(y - by) < .01) q.setY(i, y - .28 * (.5 + .5 * Math.sin(a * 6 + k * 1.7))); } }
    cg.rotateY(k * .7); cg.computeVertexNormals();
    paint(cg, (col, x, y, z) => { const t = (y - 1) / 7, e = Math.min(1, Math.hypot(x, z) / Math.max(.2, r)); col.setRGB(.035 + t * .06 + e * .03, .11 + t * .11 + e * .06, .06 + t * .04); });
    parts.push(cg);
  }
  const pineGeo = mergeGeos(parts);
  const nT = window.FLOW_VR ? 220 : HI ? (MOBILE ? 300 : 420) : 160, pines = new THREE.InstancedMesh(pineGeo, windify(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMapIntensity: .4 }), .004), nT);
  for (let i = 0; i < nT; i++) {
    let x, z, d; do { const a = R(0, Math.PI * 2); d = R(78, 230); x = Math.cos(a) * d; z = Math.sin(a) * d; } while ((noise(x * .9, z * .9) < -.4 && Math.random() < .8) || Math.hypot(x - TPX, z - TPZ) < 52 || (Math.abs(x - TPX) < 16 + (z - 60) * .12 && z > 60 && z < TPZ));
    const s = R(1, 2.4) * (1 + ss(150, 230, d) * .6);
    o.position.set(x, terrainH(x, z) - .2, z); o.rotation.set(R(-.04, .04), R(0, 6.3), R(-.04, .04)); o.scale.set(s, s * R(.9, 1.3), s); o.updateMatrix(); pines.setMatrixAt(i, o.matrix);
    pines.setColorAt(i, gc.setRGB(R(.8, 1.15), R(.85, 1.15), R(.8, 1)));
  }
  pines.castShadow = HI && !MOBILE && !window.FLOW_VR; /* far-off pines (78 m and out) cast no shadow in the headset */ TG.add(pines);
}
// on the windy arenas (the sky sanctum, the storm fjord, any storm) capes and sash tails stream and snap in gusts even when the fighter stands still
function windNow() { const k = MAPK === 'air' || MAPK === 'thor' || WX === 'storm' ? 1 : 0; if (!k) return 0; const t = GT.value; return .45 + .55 * Math.max(0, Math.sin(t * .9) * Math.sin(t * .37 + 1) + .3 * Math.sin(t * 2.3)); }
