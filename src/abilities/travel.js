// Each element's travel form
// ---------- Element traversal: keep sprinting to switch to your element's travel form ----------
const TRAV = {
  thor: { n: 'Thunder run', fx: 'bolt' },
  earth: { n: 'Rock surf', board: 'slab', col: 0x8a6a4a }, sand: { n: 'Dune surf', board: 'slab', col: 0xd8b070 }, metal: { n: 'Magnet skate', board: 'plate', col: 0xcfd8e2 },
  water: { n: 'Wave ride', board: 'wave', col: 0x3fb2ff }, poseidon: { n: 'Tide ride', board: 'wave', col: 0x15b89a },
  fire: { n: 'Flame dash', fx: 'fire' }, air: { n: 'Wind glide', fx: 'air', hover: .35 }, zeus: { n: 'Lightning streak', fx: 'bolt' },
  plant: { n: 'Vine skate', board: 'vine', col: 0x3f9f4a }, shadow: { n: 'Shade drift', fx: 'shade', hover: .2 }, light: { n: 'Light run', fx: 'light' }
};
// travel boards: Rock and Dune surf ride a chiselled, rounded slab of stone, and Magnet skate a sleek board with rounded ends and bevelled edges, instead of a twelve-sided lump and a flat box
function skateGeo() { const w = .45, l = .85, r = .42, sh = new THREE.Shape(); sh.moveTo(-w, -l + r); sh.lineTo(-w, l - r); sh.quadraticCurveTo(-w, l, 0, l); sh.quadraticCurveTo(w, l, w, l - r); sh.lineTo(w, -l + r); sh.quadraticCurveTo(w, -l, 0, -l); sh.quadraticCurveTo(-w, -l, -w, -l + r);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .045, bevelEnabled: true, bevelThickness: .02, bevelSize: .025, bevelSegments: 3, curveSegments: 14 }); g.rotateX(-Math.PI / 2); g.center(); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i); q.setY(i, q.getY(i) + Math.pow(Math.abs(z) / .85, 4) * .07); } g.computeVertexNormals(); return g; } /* the nose and tail kick up a little */
// Vine skate: a broad leaf curled up at the edges, with a raised midrib and veins, instead of a knotted tube
function leafBoardGeo() { const sh = new THREE.Shape(), L = .95, W = .42; sh.moveTo(0, -L); sh.bezierCurveTo(W * 1.2, -L * .55, W * 1.1, L * .45, 0, L); sh.bezierCurveTo(-W * 1.1, L * .45, -W * 1.2, -L * .55, 0, -L);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 24 }); g.rotateX(-Math.PI / 2); g.center(); const q = g.attributes.position, col = new Float32Array(q.count * 3);
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), ax = Math.abs(x); q.setY(i, q.getY(i) + ax * ax * .55 + Math.pow(Math.abs(z) / L, 3) * .08 + Math.max(0, .02 - ax) * 1.5); const vein = Math.max(1 - ax / .02, Math.pow(Math.max(0, Math.cos((z + ax * 1.4) * 14)), 18) * (1 - ax / .5)); const sh2 = .78 + .22 * (1 - ax / .5) + vein * .25; col[i * 3] = sh2 * .9; col[i * 3 + 1] = sh2; col[i * 3 + 2] = sh2 * .7; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }
const travGeo = { slab: rockGeo(.7, .25, 7.7, 3), plate: skateGeo(), wave: new THREE.TorusGeometry(.95, .32, 8, 18, Math.PI), vine: leafBoardGeo() };
const travMat = {};
function travMesh(f) {
  const T = TRAV[f.el]; if (!T || !T.board) return null;
  if (f.travM) return f.travM;
  const k = f.el, mat = travMat[k] || (travMat[k] = T.board === 'wave' ? new THREE.MeshStandardMaterial({ color: T.col, emissive: T.col, emissiveIntensity: .35, transparent: true, opacity: .8, roughness: .1, metalness: .1 }) : new THREE.MeshStandardMaterial({ color: new THREE.Color(T.col).convertSRGBToLinear(), roughness: T.board === 'plate' ? .2 : T.board === 'vine' ? .6 : .9, metalness: T.board === 'plate' ? .9 : 0, vertexColors: T.board === 'slab' || T.board === 'vine', side: T.board === 'vine' ? THREE.DoubleSide : THREE.FrontSide }));
  const m = new THREE.Mesh(travGeo[T.board], mat); m.castShadow = true;
  if (T.board === 'slab') m.scale.set(1.3, .28, 1.8);
  if (T.board === 'wave') { m.rotation.order = 'YXZ'; }

  scene.add(m); m.visible = false; f.travM = m; return m;
}
// stepping onto a travel board it bursts up out of the ground (stone with a spray of grit and dust, the magnet skate with a snap of sparks, the vine board with a scatter of leaves), and stepping off it breaks apart the same way
function boardPop(f, T, on) { const p = f.pos.clone().setY((f.floor || 0) + .12), n = FXK < .6 ? 8 : 16;
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = new V3(Math.cos(a) * R(1, 2.6), R(on ? 1.5 : .6, on ? 3.5 : 2), Math.sin(a) * R(1, 2.6)), q = p.clone().add(new V3(Math.cos(a) * R(.2, .7), 0, Math.sin(a) * R(.2, .7)));
    if (T.board === 'slab') { dust.emit(q, v, i % 3 ? COL.dirt2 : C(T.col), R(.08, .16), R(.4, .7), 10, .9); if (i % 2) dust.emit(q.clone(), v.clone().multiplyScalar(.3), COL.dirt2, R(.3, .5), R(.5, .8), 0, .5, 1.2); }
    else if (T.board === 'plate') glow.emit(q, v.multiplyScalar(1.3), i % 2 ? C(0xcfe4ff) : COL.bolt, R(.04, .08), R(.2, .35), 8);
    else if (T.board === 'vine') dust.emit(q, v.multiplyScalar(.7), C(i % 2 ? 0x3f9f4a : 0x6f8f3a), R(.08, .14), R(.8, 1.2), 3, .95);
    else dust.emit(q, v, C(i % 2 ? 0xeafffa : 0x9fe6ff), R(.06, .12), R(.4, .6), 10, .85); } }
function travTick(f, dt) {
  if (f.grounded && (f._tvAir || 0) > .15 && f.travK > .5 && TRAV[f.el] && TRAV[f.el].board && !REPLAY) { f._tvL = .28; dustRing(f.pos.clone().setY((f.floor || 0) + .02), FXK < .6 ? 6 : 12, 2.2); } /* landing a board hop: the board slaps down in a ring of dust and the rider sinks into the knees to soak it up */
  if (f._tvL > 0) { f._tvL -= dt; f.body.g.position.y -= Math.sin((1 - Math.max(0, f._tvL) / .28) * Math.PI) * .16; }
  f._tvAir = f.grounded ? 0 : (f._tvAir || 0) + dt; const on = f.alive && (f.trav || f.travNet) && (f.grounded || (f.travK > .5 && f._tvAir < .9)), T = TRAV[f.el]; /* a hop on a board keeps the board stuck to the feet through the air instead of vanishing and bursting up again on landing */
  const m = T && T.board ? travMesh(f) : null;
  f.travK = Math.max(0, Math.min(1, (f.travK || 0) + (on ? dt * 5 : -dt * 6)));
  if (m) { const wasV = m.visible; m.visible = f.travK > .05; if (m.visible !== wasV && !REPLAY) boardPop(f, T, m.visible); if (m.visible && !wasV) f._tvH = .3; if (m.visible) { const s = .4 + .6 * f.travK; m.position.set(f.pos.x, f.grounded ? (f.floor || 0) + .14 : f.pos.y + .14, f.pos.z); m.rotation.y = f.yaw + (T.board === 'wave' ? Math.PI / 2 : 0); if (T.board === 'wave') { m.rotation.x = -Math.PI / 2 + .25; m.position.y += .05; m.scale.setScalar(s); } else if (T.board === 'slab') m.scale.set(1.3 * s, .28 * s, 1.8 * s); else m.scale.setScalar(s * (T.board === 'vine' ? .95 : 1)); if (T.board !== 'wave') { let yr = f.yaw - (f._tvY ?? f.yaw); yr = Math.atan2(Math.sin(yr), Math.cos(yr)) / Math.max(dt, 1e-3); f._tvY = f.yaw; f._tvB = (f._tvB || 0) + (Math.max(-.35, Math.min(.35, -yr * .09)) - (f._tvB || 0)) * (1 - Math.exp(-dt * 8)); m.rotation.order = 'YXZ'; m.rotation.z = f._tvB; m.rotation.x = Math.sin(GT.value * 5 + (f._bobS ??= Math.random() * 6)) * .03; m.position.y += Math.sin(GT.value * 3.3 + f._bobS) * .02; } } } /* the board banks into turns and rides with a gentle bob, and the rider leans with it */
  if (f.travK > .05) {
    if (f._tvH > 0) { f._tvH -= dt; f.body.g.position.y += Math.sin((1 - Math.max(0, f._tvH) / .3) * Math.PI) * .22; } /* a little hop up onto the board */
    f.body.g.position.y += (m ? .26 : (T && T.hover) || 0) * f.travK; f.body.g.rotation.x += .18 * f.travK; if (m && f._tvB) { f.body.g.rotation.z += f._tvB * .8 * f.travK; f.body.g.position.y -= Math.abs(f._tvB) * .15 * f.travK; }
    const back = new V3(-Math.sin(f.yaw), 0, -Math.cos(f.yaw)), feet = f.pos.clone().addScaledVector(back, .6).setY((f.floor || 0) + .15);
    if (m && (T.board === 'slab' || T.board === 'plate') && !REPLAY && (f.floor || 0) < .1 && (f._tvS = (f._tvS || 0) - dt) <= 0) { f._tvS = .09; addSkid(f, f.pos.x - Math.sin(f.yaw) * .3, f.pos.z - Math.cos(f.yaw) * .3, f.yaw + (f._tvB || 0) * .5, .55, T.board === 'slab' ? .5 : .32); } /* a stone slab grinds a broad groove into the ground behind it, a magnet skate a thin scuffed line */
    f._tvE = Math.min(3, (f._tvE || 0) + dt * 40); /* a steady 40 puffs a second off the board or feet at any frame rate, instead of one per frame */
    for (; f._tvE >= 1; f._tvE--) {
      const fx = T && (T.fx || (T.board === 'wave' ? 'wave' : T.board));
      if (fx === 'fire') glow.emit(feet.clone().add(rv(.3, .1)), back.clone().multiplyScalar(3).add(new V3(0, 2, 0)), Math.random() < .5 ? COL.fire : COL.fire2, R(.3, .6), .35, -2);
      else if (fx === 'air') dust.emit(feet.clone().add(rv(.5, .1)), back.clone().multiplyScalar(4).add(rv(1, .3)), COL.air, R(.3, .6), .4, 0, .4, 2);
      else if (fx === 'bolt') { glow.emit(feet.clone().add(rv(.3, .5)), rv(3, 2), COL.bolt, R(.1, .2), .15); if (Math.random() < .15) boltLine(feet, feet.clone().addScaledVector(back, 2).add(rv(.4, .3)), .1, .4); }
      else if (fx === 'shade') glow.emit(feet.clone().add(rv(.4, .5)), back.clone().multiplyScalar(1.5), COL.shade, R(.4, .8), .5, 0, .6);
      else if (fx === 'light') glow.emit(feet.clone().add(rv(.3, .4)), new V3(0, .5, 0), COL.light2, R(.1, .2), .6);
      else if (fx === 'wave') dust.emit(feet.clone().add(rv(.5, .1)), back.clone().multiplyScalar(3).add(new V3(R(-1.5, 1.5), R(1, 3), 0)), Math.random() < .5 ? COL.foam : COL.ice2, R(.15, .3), .5, 9);
      else if (fx === 'vine') dust.emit(feet.clone().add(rv(.4, .05)), rv(.5, .5), Math.random() < .5 ? COL.leaf : COL.leaf2, R(.1, .2), .7, 2);
      else if (fx === 'plate') glow.emit(feet.clone().add(rv(.3, 0)), back.clone().multiplyScalar(2).add(rv(1.5, 1)), COL.fire2, R(.05, .1), .25, 10);
      else dust.emit(feet.clone().add(rv(.5, .05)), back.clone().multiplyScalar(2.5).add(new V3(0, R(.5, 1.5), 0)), f.el === 'sand' ? COL.sand : COL.dirt2, R(.25, .5), .45, 4, .7, 2);
    }
  }
}
