// Later realms (Metal, Plant, Shadow, Light, Sand, Olympus) and themed props
// ---------- More realms (Metal, Plant, Shadow, Light, Sand, Olympus) and themed props ----------
Object.assign(FLOORS, {
  // Metal: riveted steel deck plates with rust
  // Metal: steel tread plates with raised diamond grip, rivets, rust creeping in from the seams and a few oil stains
  metal() { const S = 256, G = 64;
    const tread = (gx, gy) => { const cx = Math.floor(gx / 8), cy = Math.floor(gy / 8), lx = gx % 8 - 3.5, ly = gy % 8 - 3.5, o = (cx + cy) % 2, d = o ? Math.abs(lx + ly) * .28 + Math.abs(lx - ly) : Math.abs(lx - ly) * .28 + Math.abs(lx + ly); return d < 2.4 ? 1 : 0; };
    const rivet = (gx, gy) => (gx - 6) ** 2 + (gy - 6) ** 2 < 6 || (gx - G + 6) ** 2 + (gy - 6) ** 2 < 6 || (gx - 6) ** 2 + (gy - G + 6) ** 2 < 6 || (gx - G + 6) ** 2 + (gy - G + 6) ** 2 < 6;
    const map = texFrom(S, (x, y) => { const gx = x % G, gy = y % G, pl = (Math.floor(x / G) * 3 + Math.floor(y / G) * 5) % 4, n = fbm2(x * .05, y * .05), edge = Math.min(gx, gy, G - gx, G - gy), rust = Math.max(0, fbm2(x * .03 + 7, y * .03) * .7 + (edge < 8 ? (8 - edge) / 8 * .45 : 0) - .15), oil = Math.max(0, fbm2(x * .02 + 31, y * .02 + 5) - .32) * 2.2;
      if (gx < 2 || gy < 2) return [22, 24, 28]; const b = 104 + pl * 9 + n * 16 + (rivet(gx, gy) ? 46 : 0) + (tread(gx, gy) ? 11 : 0); const k = 1 - Math.min(.6, oil); return [(b + rust * 80) * k, (b + 2 - rust * 8) * k, (b + 8 - rust * 45) * k]; }, true, 8);
    const bump = texFrom(S, (x, y) => { const gx = x % G, gy = y % G, h = gx < 2 || gy < 2 ? 0 : rivet(gx, gy) ? 255 : tread(gx, gy) ? 188 : 150; return [h, h, h]; }, false, 8);
    return { map, bump, bs: .2, rough: .62, metal: .55, env: .7 }; },
  // Plant: mossy old cobbles with grass between
  plant() { return floorVor(256, 40, 10, (x, y, n, t) => { const f = fbm2(x * .05 + 3, y * .05), m = Math.min(1, Math.max(0, (f - .25) / .35)) * .55, st = [(124 + n * 14) * t, (120 + n * 14) * t, (110 + n * 12) * t]; return [st[0] * (1 - m) + 74 * m, st[1] * (1 - m) + 96 * m, st[2] * (1 - m) + 50 * m]; }, (x, y, n) => [48 + n * 8, 58 + n * 12, 34]); },
  // Shadow: cracked black slate with faint violet glow in the cracks
  shadow() { const o = floorVor(256, 28, 7, (x, y, n, t) => [(38 + n * 10) * t, (34 + n * 8) * t, (46 + n * 10) * t], () => [120, 70, 220], 1.8, [140, 80, 255]); o.emiI = .9; o.rough = .55; return o; },
  // Light: white and gold crystal-marble tiles
  light() { const S = 256, G = 64; const map = texFrom(S, (x, y) => { const gx = x % G, gy = y % G; if (gx < 2 || gy < 2) return [214, 168, 84]; const cx = gx - G / 2, cy = gy - G / 2, r = Math.hypot(cx, cy); if (((x / G | 0) + (y / G | 0)) % 2 && Math.abs(r - 20) < .9) return [206, 160, 80]; const w = Math.abs(Math.sin((x - y * .5) * .03 + fbm2(x * .015, y * .015) * 5)), vein = Math.pow(1 - w, 10) * 70, cl = fbm2(x * .04, y * .04) * 10, tl = ((x / G | 0) + (y / G | 0)) % 2 ? 0 : 8; return [226 - vein + cl - tl, 218 - vein + cl - tl, 204 - vein * .7 + cl - tl * .5]; }, true, 8);
    const bump = texFrom(S, (x, y) => { const gx = x % G, gy = y % G, h = gx < 2 || gy < 2 ? 0 : 200; return [h, h, h]; }, false, 8);
    return { map, bump, bs: .1, rough: .62, metal: 0, env: .35 }; }, /* honed rather than polished marble, so the low sun no longer burns a blinding white patch across half the floor */
  // Sand: wind-worn sandstone tiles half covered in sand
  sand() { return floorVor(256, 34, 9, (x, y, n, t) => { const dr = Math.max(0, fbm2(x * .02, y * .02) - .1) * 1.6, rp = Math.sin(x * .35 + fbm2(x * .05, y * .05) * 6) * 6 * dr, k = Math.min(1, dr); const st = [(170 + n * 14) * t, (140 + n * 12) * t, (100 + n * 10) * t], sd = [226 + rp, 192 + rp, 136 + rp * .6]; return [st[0] + (sd[0] - st[0]) * k, st[1] + (sd[1] - st[1]) * k, st[2] + (sd[2] - st[2]) * k]; }, (x, y, n) => [208 + n * 10, 172 + n * 10, 112]); },
  // Olympus: white marble with gold seams (warmer than the Air realm)
  zeus() { const S = 256, G = 64; const map = texFrom(S, (x, y) => { const gx = x % G, gy = y % G; if (gx < 2 || gy < 2) return [190, 150, 70]; const w = Math.abs(Math.sin((x + y * .6) * .028 + fbm2(x * .014, y * .014) * 6)), vein = Math.pow(1 - w, 9) * 80, cl = fbm2(x * .05, y * .05) * 12, tl = ((x / G | 0) + (y / G | 0)) % 2 ? 0 : 10; return [170 - vein + cl - tl, 172 - vein + cl - tl, 184 - vein * .8 + cl - tl]; }, true, 8);
    const bump = texFrom(S, (x, y) => { const gx = x % G, gy = y % G, h = gx < 2 || gy < 2 ? 0 : 200; return [h, h, h]; }, false, 8);
    return { map, bump, bs: .1, rough: .3, metal: .05, env: .5 }; }
});
const PROP_SPOTS = [[-27, -27, .8], [27, 27, .8], [-42, 3, 1.57], [42, -3, 1.57]];
function propWall(x, z, yaw, w, h, d, vis, hp = 70) {
  return { m: vis, p: new V3(x, 0, z), yaw, w, h, H: h, d, team: -1, o: null, life: Infinity, t: 0, mat: 'stone', reflect: false, arena: true, hp, hp0: hp, prop: 1 };
}
const PM = {};
const pmat = (k, o) => PM[k] || (PM[k] = new THREE.MeshStandardMaterial(o));
function gearGeo(r) { const parts = [new THREE.TorusGeometry(r, r * .17, 8, 32)], n = Math.round(r * 2.4) * 2; for (let i = 0; i < n; i++) { const a = i / n * 6.283, t = new THREE.BoxGeometry(r * .2, r * .26, r * .3); t.rotateZ(a); t.translate(Math.cos(a) * r * 1.17, Math.sin(a) * r * 1.17, 0); parts.push(t); } for (let k = 0; k < 4; k++) { const sp = new THREE.BoxGeometry(r * 2, r * .1, r * .14); sp.rotateZ(k * Math.PI / 4); parts.push(sp); } parts.push(new THREE.CylinderGeometry(r * .22, r * .22, r * .32, 16).rotateX(Math.PI / 2)); return mergeGeos(parts); }
function box(g, w, h, d, mat, x, y, z, ry = 0, rx = 0, rz = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
function cyl(g, r0, r1, h, mat, x, y, z, seg = 10) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
// Each prop: a visual group plus a box you can hide behind. Props crack and break when hit enough.
const PROPS = {
  fire(g) { // burnt-out shrine: a sooty stone wall built block by block, charred timber posts and fallen beams, smouldering ember piles
    const soot = pmat('soot', { vertexColors: true, color: 0x6a5a50, roughness: .95, flatShading: true }), wood = pmat('char', { color: 0x1e1612, roughness: .9, emissive: 0x2a0800, emissiveIntensity: .3, flatShading: true }), ember = pmat('ember3', { color: 0x2a0a02, emissive: 0xff5a14, emissiveIntensity: 1.6, flatShading: true });
    const wl = new THREE.Mesh(masonryGeo(5, 2.4, .7), soot); wl.position.z = -.1; g.add(wl);
    const side = new THREE.Mesh(masonryGeo(2.2, 1.3, .55), soot); side.position.set(-2.3, 0, 1.2); side.rotation.y = Math.PI / 2; g.add(side);
    const post = (x, z, h, tz) => { const m = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.16, .2, h, 6, 3), .08, 2).translate(0, h / 2, 0), wood); m.position.set(x, 0, z); m.rotation.z = tz; g.add(m); const e = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, .1, 6), ember); e.position.set(x - Math.sin(tz) * h, Math.cos(tz) * h, z); g.add(e); };
    post(2.2, 1.1, 2.1, .08); post(-.6, 1.3, 1.4, -.12); post(.9, 1.4, 1.7, .2);
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(lumpy(new THREE.CylinderGeometry(.13, .15, R(2.6, 3.6), 6, 3), .08, 2), wood); b.position.set(R(-1.4, 1.6), R(.5, 1.6), R(.6, 1.4)); b.rotation.set(R(-.3, .3), R(0, 3), Math.PI / 2 + R(-.5, .5)); g.add(b); }
    for (let k = 0; k < 6; k++) { const e = new THREE.Mesh(lumpy(new THREE.DodecahedronGeometry(R(.18, .32), 0), .2, 3), k % 2 ? ember : wood); e.position.set(R(-2, 2), .1, R(.4, 2.2)); e.rotation.set(R(0, 3), R(0, 3), R(0, 3)); g.add(e); }
    return [5.4, 2.6, 1.2];
  },
  water(g) { // sunken ship frozen into the ice: tilted hull, mast, torn sail
    const hull = pmat('hull', { color: 0x3a2a1e, roughness: .85 }), ice = pmat('icep', { color: 0xd8f0ff, roughness: .15, transparent: true, opacity: .8, emissive: 0x1a4a66, emissiveIntensity: .3 });
    const hg = new THREE.CylinderGeometry(1.4, 1.4, 6.5, 14, 1, false, 0, Math.PI); const h = new THREE.Mesh(hg, hull); h.rotation.set(0, 0, Math.PI / 2); h.rotation.order = 'ZYX'; h.position.y = 1.3; h.castShadow = true; g.add(h);
    box(g, 6.4, .15, 2.7, hull, 0, 1.3, 0); const mast = cyl(g, .12, .15, 5, hull, .6, 3.6, 0); mast.rotation.z = .25;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.2, 3, 3), pmat('sail', { color: 0xd8ccb0, side: THREE.DoubleSide, roughness: 1 })); sail.position.set(1.1, 4, .1); sail.rotation.z = .25; sail.castShadow = true; g.add(sail);
    box(g, 7.4, .5, 3.6, ice, 0, .25, 0); g.rotation.z = .08;
    return [6.6, 2.7, 2.8];
  },
  earth(g) { const r = pmat('arch', { color: 0x8a5a3a, flatShading: true, roughness: .95 }); const a = new THREE.Mesh(lumpy(new THREE.TorusGeometry(2.4, .7, 6, 12, Math.PI), .12, 1.5), r); a.castShadow = true; g.add(a); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(lumpy(new THREE.DodecahedronGeometry(R(.5, .9), 0), .1, 3), r); b.position.set(R(-2, 2), .4, R(-1, 1)); b.castShadow = true; g.add(b); } return [5.6, 3, 1.4]; },
  air(g) { // crashed sky-ship: a curved plank gondola tipped on its side, brass rails and propeller, ropes running to a striped balloon slumped on the ground
    const wood = pmat('skyw2', { vertexColors: true, color: 0xb08a60, roughness: .8, side: THREE.DoubleSide }), brass = pmat('brass', { color: 0xd8a848, metalness: .9, roughness: .3 }), rope = pmat('rope', { color: 0x8a7a5a, roughness: 1 }), cloth = pmat('balloon2', { vertexColors: true, side: THREE.DoubleSide, roughness: .9 });
    const hg = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); hg.scale(2.25, 1.05, 1.1); hg.translate(0, 1.05, 0);
    paint(hg, (c, x, y, z) => { const pl = Math.floor(y * 5.5), sh = .74 + (pl % 2) * .14 + noise(x * 2, pl) * .06; c.setRGB(.62 * sh, .44 * sh, .28 * sh).convertSRGBToLinear(); });
    hg.computeVertexNormals(); const hull = new THREE.Mesh(hg, wood); hull.position.y = 0; const H = new THREE.Group(); H.add(hull); H.rotation.z = .35; H.position.y = .15; g.add(H);
    const rail = new THREE.CatmullRomCurve3([new V3(-2.1, 1.05, -.95), new V3(0, 1.1, -1.08), new V3(2.1, 1.05, -.95), new V3(2.2, 1.05, .95), new V3(0, 1.1, 1.08), new V3(-2.1, 1.05, .95)], true);
    H.add(new THREE.Mesh(new THREE.TubeGeometry(rail, 40, .06, 6, true), brass));
    for (const x of [-1.6, 1.6]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.6, 6), brass); post.position.set(x, 1.9, 0); H.add(post); }
    const prop = new THREE.Group(); prop.position.set(-2.4, 1, 0); for (let k = 0; k < 3; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.1, .22).translate(0, .55, 0), wood); bl.rotation.x = k * 2.094; bl.rotation.y = .25; prop.add(bl); } prop.add(new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), brass)); H.add(prop);
    const bg = new THREE.SphereGeometry(2.1, 24, 10, 0, Math.PI * 2, 0, Math.PI * .62); { const q = bg.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), z = q.getZ(k); { const a = Math.atan2(z, x), fold = Math.sin(a * 9) * .12 * (1 - y / 2.1); q.setXYZ(k, x * (1 + fold + noise(y * 2, z * 2) * .12), y * .3 + noise(x * 1.5, z * 1.5) * .35, z * (1 + fold)); } } }
    paint(bg, (c, x, y, z) => { const st = Math.floor((Math.atan2(z, x) + 3.2) / 6.283 * 12) % 2; (st ? c.setRGB(.62, .2, .16) : c.setRGB(.86, .8, .68)).multiplyScalar(.75 + y * .15).convertSRGBToLinear(); }); bg.computeVertexNormals();
    const bal = new THREE.Mesh(bg, cloth); bal.position.set(3.1, .25, 1.6); bal.rotation.set(.25, .6, .35); g.add(bal);
    for (const [a, b] of [[new V3(1.9, 1.9, -.9), new V3(2.6, .9, .4)], [new V3(1.9, 1.9, .9), new V3(3.4, 1.1, 2.4)], [new V3(-1.5, 2.6, 0), new V3(2.1, 1.3, 1.3)]]) { const m = a.clone().lerp(b, .5); m.y -= .35; g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 10, .025, 4), rope)); }
    return [4.6, 1.6, 2.2];
  },
  temple(g) { const st = pmat('statue', { color: 0xcdbb98, roughness: .8 }); cyl(g, 1, 1.2, .8, st, 0, .4, 0); const body = cyl(g, .5, .7, 2.4, st, 0, 2, 0, 8); const head = new THREE.Mesh(new THREE.SphereGeometry(.45, 10, 8), st); head.position.set(.4, .35, 1.3); head.castShadow = true; g.add(head); body.rotation.z = .12; return [2.4, 3.2, 2.4]; },
  metal(g) { // a giant toothed gear half sunk in the floor, a smaller one leaning on it, bent I-beams, flanged pipes and riveted plates
    const steel = pmat('rust', { color: 0x8a5a3a, metalness: .8, roughness: .55 }), dark = pmat('steel2', { color: 0x5a6470, metalness: 1, roughness: .35 }), rivet = pmat('rivet', { color: 0x3a3a40, metalness: 1, roughness: .4 });
    const gb = new THREE.Mesh(gearGeo(2), steel); gb.position.set(0, 1.9, 0); gb.rotation.z = .2; g.add(gb);
    const gs = new THREE.Mesh(gearGeo(1.05), dark); gs.position.set(2.1, 1.05, .55); gs.rotation.set(-.35, .4, .6); g.add(gs);
    const is = new THREE.Shape(); is.moveTo(-.3, -.32); is.lineTo(.3, -.32); is.lineTo(.3, -.24); is.lineTo(.06, -.24); is.lineTo(.06, .24); is.lineTo(.3, .24); is.lineTo(.3, .32); is.lineTo(-.3, .32); is.lineTo(-.3, .24); is.lineTo(-.06, .24); is.lineTo(-.06, -.24); is.lineTo(-.3, -.24); is.lineTo(-.3, -.32);
    for (const [x, z, ry, rz, L] of [[-2.2, .6, .3, .25, 3.4], [-1.2, -.7, -.5, -.1, 2.8]]) { const bm = new THREE.Mesh(new THREE.ExtrudeGeometry(is, { depth: L, bevelEnabled: false }).translate(0, 0, -L / 2), dark); bm.position.set(x, .45, z); bm.rotation.set(rz, ry, 0); g.add(bm); }
    for (const [x, z, ry] of [[1.2, -.8, 1.2], [-.4, 1, .2]]) { const pg = new THREE.Group(); pg.add(new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, 2.4, 14), steel)); for (const yy of [-1.15, 1.15]) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .12, 14), rivet); fl.position.y = yy; pg.add(fl); } pg.position.set(x, .3, z); pg.rotation.set(0, ry, Math.PI / 2); g.add(pg); }
    for (let k = 0; k < 3; k++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(1.1, .06, .8, 2, 1, 2), steel); pl.position.set(R(-2.4, 2.4), .08 + k * .04, R(-.2, 1.2)); pl.rotation.set(R(-.15, .15), R(0, 3), R(-.15, .15)); g.add(pl); for (let r2 = 0; r2 < 4; r2++) { const rv2 = new THREE.Mesh(new THREE.SphereGeometry(.04, 5, 4), rivet); rv2.position.set((r2 % 2 - .5) * .9, .04, (Math.floor(r2 / 2) - .5) * .6); pl.add(rv2); } }
    return [5, 4.2, 1.2];
  },
  plant(g) { // giant mushroom cluster and a root arch
    const stem = pmat('stem', { color: 0xe8e0d0, roughness: .8 }), cap = pmat('cap', { color: 0xc83a3a, roughness: .6, emissive: 0x2a0000 }), root = pmat('root', { color: 0x4a3020, roughness: .95, flatShading: true });
    for (const [x, s] of [[-1.2, 1.3], [1, .9], [2.1, .6]]) { cyl(g, .25 * s, .35 * s, 2.6 * s, stem, x, 1.3 * s, 0); const c = new THREE.Mesh(new THREE.SphereGeometry(1.1 * s, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), cap); c.position.set(x, 2.6 * s, 0); c.castShadow = true; g.add(c); }
    const r = new THREE.Mesh(lumpy(new THREE.TorusGeometry(1.8, .35, 6, 12, Math.PI), .15, 2), root); r.position.set(-.2, 0, -.6); r.castShadow = true; g.add(r);
    return [4.8, 3.2, 1.6];
  },
  shadow(g) { // gothic crypt built stone by stone, with a steep slate roof, a pointed dark doorway, a cross, rounded tombstones and a twisted dead tree
    const st = pmat('crypt2', { vertexColors: true, color: 0x6a6680, roughness: .92, flatShading: true }), slate = pmat('slate', { color: 0x16141f, roughness: .6, flatShading: true }), wood = pmat('dead', { color: 0x2a2228, roughness: 1 }), stn = pmat('tomb', { color: 0x5a5868, roughness: .9 }), dark = pmat('void', { color: 0x050308, emissive: 0x3a1a6a, emissiveIntensity: .6 });
    const front = new THREE.Mesh(masonryGeo(3.4, 2.6, .5), st); front.position.z = 1; g.add(front); const back = new THREE.Mesh(masonryGeo(3.4, 2.6, .5), st); back.position.z = -1; g.add(back);
    for (const sx of [-1, 1]) { const sd = new THREE.Mesh(masonryGeo(1.6, 2.6, .5), st); sd.position.x = sx * 1.45; sd.rotation.y = Math.PI / 2; g.add(sd); }
    const rs = new THREE.Shape(); rs.moveTo(-1.35, 0); rs.lineTo(0, 1.5); rs.lineTo(1.35, 0); rs.lineTo(-1.35, 0);
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(rs, { depth: 3.7, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 1 }).translate(0, 0, -1.85), slate); roof.position.y = 2.55; roof.rotation.y = Math.PI / 2; g.add(roof);
    const ds = new THREE.Shape(); ds.moveTo(-.5, 0); ds.lineTo(-.5, 1.1); ds.quadraticCurveTo(-.5, 1.6, 0, 1.95); ds.quadraticCurveTo(.5, 1.6, .5, 1.1); ds.lineTo(.5, 0); ds.lineTo(-.5, 0);
    const door = new THREE.Mesh(new THREE.ShapeGeometry(ds), dark); door.position.set(0, .26, 1.27); g.add(door);
    box(g, .14, .9, .14, slate, 0, 4.4, 0); box(g, .55, .14, .14, slate, 0, 4.55, 0);
    const ts = new THREE.Shape(); ts.moveTo(-.32, 0); ts.lineTo(-.32, .7); ts.absarc(0, .7, .32, Math.PI, 0, true); ts.lineTo(.32, 0); ts.lineTo(-.32, 0);
    const tg = new THREE.ExtrudeGeometry(ts, { depth: .16, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 });
    for (let k = 0; k < 3; k++) { const t = new THREE.Mesh(tg, stn); t.position.set(2.2 + k * .85, 0, 1.7 + R(-.2, .2)); t.rotation.set(R(-.12, .08), R(-.3, .3), R(-.12, .12)); g.add(t); }
    const tw = new THREE.CatmullRomCurve3([new V3(-2.4, 0, .4), new V3(-2.5, 1, .5), new V3(-2.2, 2, .3), new V3(-2.6, 3, .6), new V3(-2.9, 3.6, .5)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(tw, 12, .16, 6), wood));
    for (let k = 0; k < 4; k++) { const a = R(0, 6.28), y0 = R(1.8, 3.2), p0 = tw.getPoint(y0 / 3.8), br = new THREE.CatmullRomCurve3([p0, p0.clone().add(new V3(Math.cos(a) * .6, .4, Math.sin(a) * .6)), p0.clone().add(new V3(Math.cos(a) * 1.1, R(.2, .9), Math.sin(a) * 1.1))]); g.add(new THREE.Mesh(new THREE.TubeGeometry(br, 6, .05, 5), wood)); }
    return [3.6, 3.6, 2.4];
  },
  light(g) { // crystal pillar cluster on a golden base
    const cr = pmat('crys', { color: 0xfff8e0, emissive: 0xffe680, emissiveIntensity: .7, roughness: .05, flatShading: true, transparent: true, opacity: .88 }), gold = pmat('gold2', { color: 0xe8b84a, metalness: 1, roughness: .25 });
    cyl(g, 1.8, 2, .5, gold, 0, .25, 0, 8);
    for (let i = 0; i < 5; i++) { const h = R(2, 4.5), c = new THREE.Mesh(new THREE.OctahedronGeometry(.5, 0), cr); c.scale.set(1, h, 1); c.position.set(R(-1.1, 1.1), .5 + h * .45, R(-.6, .6)); c.rotation.set(R(-.2, .2), R(0, 3), R(-.2, .2)); c.castShadow = true; g.add(c); }
    return [3.6, 4, 2];
  },
  sand(g) { // the stepped tip of a buried pyramid built from weathered sandstone blocks, a gold capstone, sand drifting against it, a bleached rib cage and a saguaro cactus
    const ss2 = pmat('sstone2', { vertexColors: true, color: 0xe8c890, roughness: 1, flatShading: true }), bone = pmat('bone', { color: 0xf0e8d8, roughness: .7 }), cac = pmat('cactus', { color: 0x4a8a3a, roughness: .8 }), gold = pmat('gold3', { color: 0xe8b84a, metalness: 1, roughness: .3 }), drift = pmat('drift', { color: 0xd8b878, roughness: 1 });
    for (let k = 0; k < 5; k++) { const w = 4.6 - k * .95, c = new THREE.Mesh(masonryGeo(w, .62, w), ss2); c.position.y = k * .6 - .25; c.rotation.y = Math.PI / 4; g.add(c); }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(.42, .6, 4), gold); cap.position.y = 3.05; cap.rotation.y = Math.PI / 4; g.add(cap);
    const dg = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2); { const q = dg.attributes.position; for (let k = 0; k < q.count; k++) q.setY(k, q.getY(k) * (.35 + noise(q.getX(k) * 2, q.getZ(k) * 2) * .12)); } dg.computeVertexNormals();
    for (const [x, z, sc] of [[-1.6, 1.4, 1.6], [1.8, -1.2, 1.4]]) { const d = new THREE.Mesh(dg, drift); d.position.set(x, -.05, z); d.scale.set(sc * 1.4, 1, sc); d.rotation.y = R(0, 3); g.add(d); }
    for (let i = 0; i < 4; i++) { const rb = new THREE.Mesh(new THREE.TorusGeometry(.9 - i * .06, .07, 6, 14, Math.PI), bone); rb.position.set(2.7, 0, -1 + i * .5); rb.rotation.z = .1; g.add(rb); }
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 2.2, 6), bone); spine.rotation.x = Math.PI / 2; spine.position.set(2.7, .85, -.25); g.add(spine);
    const sg = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(0, 1.2, 0), new V3(0, 2.4, 0)]); const trunk = new THREE.Mesh(new THREE.TubeGeometry(sg, 6, .26, 10), cac); trunk.position.set(-2.7, 0, .6); g.add(trunk);
    for (const sx of [-1, 1]) { const ac = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(sx * .5, .05, 0), new V3(sx * .62, .55, 0), new V3(sx * .62, 1, 0)]); const arm = new THREE.Mesh(new THREE.TubeGeometry(ac, 10, .17, 8), cac); arm.position.set(-2.7, sx > 0 ? 1.1 : 1.5, .6); g.add(arm); }
    return [5, 2.8, 3];
  },
  zeus(g) { // fluted marble columns with carved capitals, one standing, one snapped, one fallen in drums, a gold-trimmed lintel resting across, and a lightning-split tree
    const mb = pmat('marble', { color: 0xf2eee6, roughness: .35 }), burnt = pmat('char', { color: 0x1e1612, roughness: .9, emissive: 0x2a0800, emissiveIntensity: .3 }), gold = pmat('gold4', { color: 0xe8c060, metalness: 1, roughness: .3 });
    const flute = (h, broken) => { const c = new THREE.CylinderGeometry(.5, .56, h, 32, Math.max(2, Math.round(h * 2))), q = c.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), z = q.getZ(k), y = q.getY(k), a = Math.atan2(z, x), f = 1 - .07 * Math.pow(Math.abs(Math.cos(a * 10)), 3); let yy = y; if (broken && y > h / 2 - .01) yy += noise(x * 4, z * 4) * .35 - .15; q.setXYZ(k, x * f, yy, z * f); } c.computeVertexNormals(); return c.translate(0, h / 2, 0); };
    const column = (x, z, h, broken) => { const G = new THREE.Group(); G.position.set(x, 0, z); g.add(G); const b = new THREE.Mesh(new THREE.CylinderGeometry(.72, .78, .22, 24), mb); b.position.y = .11; G.add(b); const b2 = new THREE.Mesh(new THREE.TorusGeometry(.6, .08, 8, 24), mb); b2.rotation.x = Math.PI / 2; b2.position.y = .28; G.add(b2); const sh = new THREE.Mesh(flute(h, broken), mb); sh.position.y = .22; G.add(sh); if (!broken) { const ec = new THREE.Mesh(new THREE.CylinderGeometry(.74, .5, .3, 24), mb); ec.position.y = h + .37; G.add(ec); const ab = new THREE.Mesh(new THREE.BoxGeometry(1.6, .22, 1.6), mb); ab.position.y = h + .63; G.add(ab); const gt = new THREE.Mesh(new THREE.TorusGeometry(.62, .03, 6, 24), gold); gt.rotation.x = Math.PI / 2; gt.position.y = h + .22; G.add(gt); } return G; };
    column(-1.2, 0, 3.4, false); column(1.2, 0, 1.6, true);
    for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(flute(.9, false), mb); d.rotation.set(0, .3, Math.PI / 2); d.position.set(1.6 + k * .95, .52, 1.3 + k * .1); d.rotation.x = R(-.1, .1); g.add(d); }
    const ls = new THREE.Shape(); ls.moveTo(-1.9, 0); ls.lineTo(1.9, 0); ls.lineTo(1.9, .5); ls.lineTo(-1.9, .5); ls.lineTo(-1.9, 0);
    const lin = new THREE.Mesh(new THREE.ExtrudeGeometry(ls, { depth: 1.2, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 2 }).translate(0, 0, -.6), mb); lin.position.set(-.3, 4.04, 0); lin.rotation.z = -.12; g.add(lin);
    const tr = new THREE.Mesh(new THREE.BoxGeometry(3.9, .08, 1.3), gold); tr.position.set(-.3, 4.12, 0); tr.rotation.z = -.12; g.add(tr);
    const tc = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(.15, 1, .1), new V3(-.1, 2, 0), new V3(.25, 2.9, -.1)]); const t = new THREE.Mesh(new THREE.TubeGeometry(tc, 10, .18, 6), burnt); t.position.set(-2.8, 0, 1); g.add(t);
    for (let k = 0; k < 3; k++) { const p0 = tc.getPoint(R(.5, .9)), a = R(0, 6.28), bc = new THREE.QuadraticBezierCurve3(p0, p0.clone().add(new V3(Math.cos(a) * .5, .3, Math.sin(a) * .5)), p0.clone().add(new V3(Math.cos(a) * .9, R(.1, .6), Math.sin(a) * .9))); const br = new THREE.Mesh(new THREE.TubeGeometry(bc, 5, .05, 5), burnt); br.position.copy(t.position); g.add(br); }
    return [4.2, 4.2, 1.4];
  }
};
PROPS.poseidon = PROPS.water;
function spawnProps() {
  const fn = PROPS[MAPK] || PROPS.temple;
  for (const [x, z, yaw] of PROP_SPOTS) {
    const g = new THREE.Group(); const [w, h, d] = fn(g); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    walls.push(propWall(x, z, yaw, w, h, d, g, 70));
  }
}
function crackWall(w, dmg) { if (REPLAY) return;
  if (!w.hp) return;
  w.hp -= dmg; w.hitT = .15;
  const q = w.p.clone().setY(R(.4, w.h)); for (let k = 0; k < 4; k++) dust.emit(q.clone().add(rv(w.w * .3, 0)), rv(3, 2), COL.dirt2, R(.2, .5), .5, 12);
  if (w.hp > 0) { if (w.m.isGroup) w.m.scale.setScalar(.9 + .1 * w.hp / w.hp0); return; }
  // break apart
  w.h = -10; w.life = 0; w.broken = 1; if (AOM && w._aoI != null) { AOM.setMatrixAt(w._aoI, new THREE.Matrix4().makeScale(0, 0, 0)); AOM.instanceMatrix.needsUpdate = true; }
  const c = w.p.clone().setY(1); debris(c, 'rock', 12, 7); burst(c, 'rock', 24); shock(w.p.clone().setY(.08), 0xc8a26a, 4, .5); shakeAt(w.p, .6, 14); sfxWall(w.p); sfxImpact(w.p, 'rock');
  feed('Cover destroyed');
}
// a big inlaid mosaic at the heart of the plaza: a gold sunburst for the Light realm, a carved sun disk with a ring of glyphs for Sand
function plazaMosaic(g, kind) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), C = S / 2;
  x.translate(C, C);
  if (kind === 'light') {
    for (let i = 0; i < 32; i++) { const a0 = i / 32 * Math.PI * 2, a1 = (i + 1) / 32 * Math.PI * 2; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, C * .97, a0, a1); x.closePath(); x.fillStyle = i % 2 ? 'rgba(255,214,120,.9)' : 'rgba(255,248,230,.85)'; x.fill(); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, -C * .2); x.lineTo(C * .05, -C * .62); x.lineTo(0, -C * .9); x.lineTo(-C * .05, -C * .62); x.closePath(); x.fillStyle = 'rgba(214,150,40,.95)'; x.fill(); x.restore(); }
    for (const [r, w, col] of [[.97, 12, '#c8902a'], [.9, 4, '#e8b850'], [.62, 6, '#c8902a'], [.3, 10, '#c8902a']]) { x.beginPath(); x.arc(0, 0, C * r, 0, Math.PI * 2); x.lineWidth = w; x.strokeStyle = col; x.stroke(); }
    const sg = x.createRadialGradient(0, 0, 0, 0, 0, C * .28); sg.addColorStop(0, '#fffaf0'); sg.addColorStop(1, '#f4d48a'); x.beginPath(); x.arc(0, 0, C * .28, 0, Math.PI * 2); x.fillStyle = sg; x.fill();
  } else if (kind === 'air') { // a wind compass: swirling arms, an eight-point star and a blue-and-white ring
    x.fillStyle = 'rgba(200,225,245,.55)'; x.beginPath(); x.arc(0, 0, C * .97, 0, Math.PI * 2); x.fill();
    for (let i = 0; i < 6; i++) { x.save(); x.rotate(i / 6 * Math.PI * 2); x.beginPath(); x.moveTo(0, 0); for (let k = 0; k <= 40; k++) { const t = k / 40, r = C * .9 * t, a = t * 2.2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } for (let k = 40; k >= 0; k--) { const t = k / 40, r = C * .9 * t, a = t * 2.2 + .28 * (1 - t * .6); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fillStyle = i % 2 ? 'rgba(120,170,220,.75)' : 'rgba(255,255,255,.8)'; x.fill(); x.restore(); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, L = i % 2 ? .45 : .7; x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, -C * L); x.lineTo(C * .06, 0); x.lineTo(0, C * .06); x.lineTo(-C * .06, 0); x.closePath(); x.fillStyle = i % 2 ? '#c8a050' : '#e8c060'; x.fill(); x.restore(); }
    for (const [r, w, col] of [[.97, 12, '#6a9ac8'], [.92, 4, '#e8c060'], [.2, 8, '#e8c060']]) { x.beginPath(); x.arc(0, 0, C * r, 0, Math.PI * 2); x.lineWidth = w; x.strokeStyle = col; x.stroke(); }
  } else if (kind === 'zeus') { // the king's seal: a gold thunderbolt on dark stone, ringed by a Greek key border
    x.fillStyle = 'rgba(40,44,62,.85)'; x.beginPath(); x.arc(0, 0, C * .97, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#e0b450'; x.lineWidth = 10; const KR = C * .84, N = 36;
    for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r], am = (a0 + a1) / 2, r0 = KR - 26, r1 = KR + 26;
      x.beginPath(); x.moveTo(...P(a0, r0)); x.lineTo(...P(a0, r1)); x.lineTo(...P(am, r1)); x.lineTo(...P(am, r0 + 18)); x.lineTo(...P(a0 + (a1 - a0) * .2, r0 + 18)); x.stroke(); }
    for (const r of [.97, .74, .7]) { x.beginPath(); x.arc(0, 0, C * r, 0, Math.PI * 2); x.lineWidth = 8; x.stroke(); }
    const bolt = [[.12, -.62], [-.2, .02], [.02, .02], [-.14, .62], [.24, -.1], [.04, -.1]]; x.beginPath(); bolt.forEach(([u, v], i) => i ? x.lineTo(u * C, v * C) : x.moveTo(u * C, v * C)); x.closePath();
    x.fillStyle = '#ffd860'; x.shadowColor = '#ffe890'; x.shadowBlur = 30; x.fill(); x.shadowBlur = 0; x.lineWidth = 6; x.strokeStyle = '#a07020'; x.stroke();
  } else {
    x.fillStyle = 'rgba(190,150,90,.75)'; x.beginPath(); x.arc(0, 0, C * .97, 0, Math.PI * 2); x.fill();
    for (const [r, w] of [[.97, 14], [.82, 6], [.62, 10], [.34, 8]]) { x.beginPath(); x.arc(0, 0, C * r, 0, Math.PI * 2); x.lineWidth = w; x.strokeStyle = '#6a4a22'; x.stroke(); }
    x.fillStyle = '#5a3e1c'; x.strokeStyle = '#5a3e1c'; x.lineWidth = 7;
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; x.save(); x.rotate(a); x.translate(0, -C * .72); const t = i % 6;
      if (t === 0) { x.beginPath(); x.ellipse(0, 0, 26, 16, 0, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(0, 0, 7, 0, Math.PI * 2); x.fill(); }
      else if (t === 1) { x.beginPath(); x.arc(0, -12, 12, 0, Math.PI * 2); x.stroke(); x.fillRect(-4, -2, 8, 34); x.fillRect(-16, 6, 32, 7); }
      else if (t === 2) { x.beginPath(); x.moveTo(-22, 22); x.lineTo(0, -24); x.lineTo(22, 22); x.closePath(); x.stroke(); }
      else if (t === 3) { for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(-24, -14 + k * 14); for (let j = 0; j < 6; j++) x.lineTo(-24 + (j + 1) * 8, -14 + k * 14 + (j % 2 ? -6 : 6)); x.stroke(); } }
      else if (t === 4) { x.beginPath(); x.arc(0, 0, 18, Math.PI, 0); x.stroke(); x.fillRect(-20, 0, 40, 7); }
      else { x.fillRect(-4, -26, 8, 52); x.beginPath(); x.arc(0, -26, 10, 0, Math.PI * 2); x.stroke(); }
      x.restore(); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.save(); x.rotate(a); x.beginPath(); x.moveTo(-14, -C * .36); x.lineTo(0, -C * .58); x.lineTo(14, -C * .36); x.closePath(); x.fill(); x.restore(); }
    const sg = x.createRadialGradient(0, 0, 0, 0, 0, C * .32); sg.addColorStop(0, '#e8b850'); sg.addColorStop(1, '#a8702a'); x.beginPath(); x.arc(0, 0, C * .32, 0, Math.PI * 2); x.fillStyle = sg; x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.CircleGeometry(ARENA * .42, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: kind === 'light' || kind === 'zeus' ? .5 : kind === 'air' ? .55 : .9, metalness: kind === 'light' || kind === 'zeus' ? .15 : 0, envMapIntensity: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }));
  m.position.y = .02; m.receiveShadow = true; m.renderOrder = 1; g.add(m);
}
function genericRealm(spec) {
  return g => {
    realmTerrain(g, spec.h, spec.c);
    realmPlaza(g, 0xffffff, spec.inlay, { curb: spec.curb, glow: .5, floor: spec.floor });
    if (spec.deco) spec.deco(g, spec.h);
    if (spec.mosaic) plazaMosaic(g, spec.mosaic);
  };
}
const hillsH = (amp, start = 70) => (x, z) => { const d = Math.hypot(x, z), n = noise(x, z); return ss(start, start + 40, d) * (amp + n * amp * .4) + ss(200, 360, d) * (amp * 2 + noise(x * .7, z * .7) * amp) + Math.max(0, d - ARENA - 4) * .02; };
const dunesH = (x, z) => { const d = Math.hypot(x, z); return ss(ARENA + 6, ARENA + 30, d) * (Math.sin(x * .05 + noise(x * .2, z * .2)) * 4 + Math.cos(z * .04) * 3 + 4) + ss(150, 320, d) * 20; };
Object.assign(MAPS, {
  metal: { name: 'Metal Realm: Rust Forge', sky: { zen: [.12, .12, .16], hor: [.75, .45, .25], gnd: [.2, .14, .1], sunC: [1, .6, .3], cl: .45, cc0: [.2, .16, .14], cc1: [.7, .45, .3], night: 0 },
    sunDir: [.5, .22, -.8], sun: [0xffb070, 2], hemi: [0xb0a090, 0x302820, .35], fog: [0x5a4a40, 70, 520], exp: .95, ruin: 0x6a6e76, runeC: 0x3a3e46, rune: 0xff8a30,
    amb: { col: [1, .6, .25], rate: 35, y: [.2, 5], vy: [.4, 1.2], size: [.04, .09], life: [1.5, 3], grav: -.2 }, feature: 'Scrap piles and giant gears to hide behind',
    build: genericRealm({ h: hillsH(18), c: (c, x, y, z, sl) => { const n = noise(x * 2, z * 2) * .5 + .5; c.setRGB(.22 + n * .08, .18 + n * .05, .15); c.lerp(new THREE.Color(.42, .24, .14), ss(.4, 1, n) * .5); }, inlay: 0xff8a30, curb: 0x4a4e56, floor: 'metal',
      deco: (g, hF) => { const st = pmat('stack', { color: 0x3a3634, roughness: .8 }); g.userData.stacks = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + R(-.2, .2), d = R(90, 160), x = Math.cos(a) * d, z = Math.sin(a) * d, h = R(25, 50); cyl(g, R(2, 3.5), R(3, 4.5), h, st, x, hF(x, z) + h / 2, z, 12); g.userData.stacks.push(new V3(x, hF(x, z) + h, z)); }
        const gm2 = pmat('rust', { color: 0x8a5a3a, metalness: .8, roughness: .55 }); for (let i = 0; i < 6; i++) { const [x, z] = ring(R(0, 6.3), 70, 110), gr = new THREE.Mesh(gearGeo(R(5, 10)), gm2); gr.position.set(x, hF(x, z) + R(2, 6), z); gr.rotation.set(R(-.6, .6), R(0, 3), R(-.6, .6)); g.add(gr); }
        // steel girder towers with furnace light in their windows, and a glowing slag channel at the foot of each
        const gir = pmat('girder', { color: 0x4a4440, metalness: .7, roughness: .6 }), fur = pmat('furnace', { color: 0x1a0800, emissive: 0xff6a18, emissiveIntensity: 2.2 });
        for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + .4 + R(-.2, .2), d = R(85, 135), x = Math.cos(a) * d, z = Math.sin(a) * d, y0 = hF(x, z), h = R(26, 44), w = R(6, 9);
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, .9, h, .9, gir, x + sx * w / 2, y0 + h / 2, z + sz * w / 2);
          for (let k = 1; k < 6; k++) { const yy = y0 + h * k / 6; for (const [dx, dz, ry] of [[0, -w / 2, 0], [0, w / 2, 0], [-w / 2, 0, Math.PI / 2], [w / 2, 0, Math.PI / 2]]) { box(g, w, .5, .5, gir, x + dx, yy, z + dz, ry); box(g, Math.hypot(w, h / 6), .35, .35, gir, x + dx, yy - h / 12, z + dz, ry, 0, Math.atan2(h / 6, w) * (k % 2 ? 1 : -1)); } }
          box(g, w * .8, h * .22, w * .8, gir, x, y0 + h * .62, z); for (let k = 0; k < 3; k++) box(g, w * .82, 1, w * .2, fur, x, y0 + h * .56 + k * 1.6, z, k * .9);
          box(g, w * 1.4, .3, 2.2, fur, x, y0 + .2, z + w); }
      } }) },
  plant: { name: 'Plant Realm: Overgrown Ruins', sky: { zen: [.14, .36, .62], hor: [.8, .88, .82], gnd: [.2, .26, .16], sunC: [1, .95, .8], cl: .55, cc0: [.6, .7, .6], cc1: [1, 1, .9], night: 0 },
    sunDir: [-.4, .5, .7], sun: [0xfff0c8, 2.3], hemi: [0xcfe0ec, 0x34301e, .32], fog: [0x8aa3a0, 70, 520], exp: .9, ruin: 0x8a9478, runeC: 0x4a5a3a, rune: 0x8aff6a,
    amb: { col: [.9, 1, .6], rate: 40, y: [.3, 6], vy: [-.1, .2], size: [.05, .1], life: [3, 5], grav: 0 }, feature: 'Giant mushrooms and roots to hide behind',
    build: genericRealm({ h: hillsH(14), c: (c, x, y, z, sl) => { const n = noise(x * 2.5, z * 2.5) * .5 + .5; c.setRGB(.06 + n * .04, .1 + n * .06, .04); c.lerp(new THREE.Color(.11, .085, .05), ss(.3, .6, sl)); c.lerp(new THREE.Color(.03, .06, .035), ss(30, 70, y) * .6); }, inlay: 0x8aff6a, curb: 0x5a6a4a, floor: 'plant',
      deco: (g, hF) => { const tr = pmat('trunk', { color: 0x4a3020, roughness: .95 }), lfs = [0x1f5a22, 0x2a6a26, 0x356f2a, 0x24502a].map((c, i) => pmat('canopy' + i, { color: new THREE.Color(c).convertSRGBToLinear().lerp(new THREE.Color(c), .3), roughness: .9, flatShading: true })); for (let i = 0; i < 30; i++) { const [x, z] = ring(R(0, 6.3), ARENA + 14, 140), h = R(12, 26), y0 = hF(x, z), lf = lfs[i % 4]; cyl(g, R(1, 1.8), R(1.6, 2.6), h, tr, x, y0 + h / 2, z, 8); const big = R(5, 8); for (let k = 0; k < 4; k++) { const rr = k ? big * R(.5, .7) : big, c = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(rr, 1), .22, .3), k % 2 ? lfs[(i + 1) % 4] : lf); const a = k * 2.1 + i; c.position.set(x + (k ? Math.cos(a) * big * .7 : 0), y0 + h + (k ? R(-1, 2.5) : 2), z + (k ? Math.sin(a) * big * .7 : 0)); c.scale.y = R(.7, .9); c.castShadow = true; g.add(c); } for (let k = 0; k < 3; k++) { const a = k * 2.1 + i * .7, rt = cyl(g, .35, .7, 4, tr, x + Math.cos(a) * 1.4, y0 + .6, z + Math.sin(a) * 1.4, 6); rt.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); } }
        const vm = pmat('vine2', { color: 0x3a8a2a, roughness: .9 }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, r = ARENA + 3, v = new THREE.Mesh(new THREE.TorusGeometry(R(1.5, 3), .2, 5, 10, Math.PI), vm); v.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); v.rotation.y = -a + Math.PI / 2; v.castShadow = true; g.add(v); }
        // the ruins themselves: mossy stone archways, some broken, with vines hanging from them, and crumbling wall stubs
        const rs = pmat('pruin', { color: new THREE.Color(0x6e725c).convertSRGBToLinear(), roughness: .95, flatShading: true }), moss = pmat('pmoss', { color: new THREE.Color(0x4a8a2a).convertSRGBToLinear(), roughness: 1, flatShading: true }), hv = pmat('phang', { color: new THREE.Color(0x3a7a24).convertSRGBToLinear(), roughness: .9 });
        for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + R(-.15, .15), d = R(ARENA + 12, ARENA + 46), x = Math.cos(a) * d, z = Math.sin(a) * d, y0 = hF(x, z), h = R(7, 11), sp = R(5, 7.5), ry = -a + Math.PI / 2 + R(-.4, .4), broken = i % 3 === 2;
          const ar = new THREE.Group(); ar.position.set(x, y0, z); ar.rotation.y = ry; g.add(ar);
          for (const sx of [-1, 1]) { const ph = broken && sx > 0 ? h * R(.35, .6) : h, pl = new THREE.Mesh(lumpy(new THREE.BoxGeometry(1.5, ph, 1.5, 2, 4, 2), .12, .1).translate(0, ph / 2, 0), rs); pl.position.x = sx * sp / 2; pl.castShadow = pl.receiveShadow = true; ar.add(pl); const mc = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), moss); mc.scale.set(1.1, .35, 1.1); mc.position.set(sx * sp / 2, ph, 0); ar.add(mc); }
          if (!broken) { const arc = new THREE.Mesh(lumpy(new THREE.TorusGeometry(sp / 2, .75, 6, 14, Math.PI), .1, .1), rs); arc.position.y = h; arc.castShadow = true; ar.add(arc); const mt = new THREE.Mesh(new THREE.TorusGeometry(sp / 2, .55, 5, 12, Math.PI * .7), moss); mt.position.y = h + .35; mt.rotation.z = .5; ar.add(mt);
            for (let k = 0; k < 6; k++) { const t = R(.15, .85) * Math.PI, vx = Math.cos(t) * sp / 2, vy = h + Math.sin(t) * sp / 2 - .6, len = R(2, Math.min(5, vy - .5)), vn = new THREE.Mesh(new THREE.CylinderGeometry(.06, .12, len, 4).translate(0, -len / 2, 0), hv); vn.position.set(vx, vy, R(-.4, .4)); vn.rotation.z = R(-.08, .08); ar.add(vn); } } }
        for (let i = 0; i < 12; i++) { const [x, z] = ring(R(0, 6.3), ARENA + 8, ARENA + 50), y0 = hF(x, z), w = R(3, 7), h = R(1.2, 3.5), wl = new THREE.Mesh(lumpy(new THREE.BoxGeometry(w, h, 1.1, 4, 2, 1), .15, .12).translate(0, h / 2, 0), rs); wl.position.set(x, y0 - .2, z); wl.rotation.y = R(0, 6.3); wl.castShadow = wl.receiveShadow = true; g.add(wl); const mc = new THREE.Mesh(new THREE.BoxGeometry(w * .9, .3, 1.2), moss); mc.position.set(x, y0 + h - .1, z); mc.rotation.y = wl.rotation.y; g.add(mc); }
      } }) },
  shadow: { name: 'Shadow Realm: Dark Graveyard', sky: { zen: [.02, .01, .05], hor: [.16, .08, .22], gnd: [.03, .02, .05], sunC: [.7, .6, 1], cl: .5, cc0: [.05, .03, .08], cc1: [.3, .2, .4], night: 1 },
    sunDir: [.3, .5, .8], sun: [0xb8a8ff, 1.2], hemi: [0x5a4a8a, 0x100818, .62], fog: [0x140c20, 40, 360], exp: 1.05, ruin: 0x4a4658, runeC: 0x2a2638, rune: 0x9a6aff,
    amb: { col: [.6, .4, 1], rate: 30, y: [.2, 3], vy: [-.05, .1], size: [.3, .6], life: [2, 4], grav: 0 }, feature: 'Crypts and tombstones in the dark',
    build: genericRealm({ h: hillsH(12), c: (c, x, y, z) => { const n = noise(x * 2, z * 2) * .5 + .5; c.setRGB(.08 + n * .04, .07 + n * .03, .1 + n * .05); }, inlay: 0x9a6aff, curb: 0x2a2638, floor: 'shadow',
      deco: (g, hF) => { const st = pmat('crypt', { color: 0x4a4658, roughness: .9 }), wd = pmat('dead', { color: 0x2a2228, roughness: 1 }); scatter(g, new THREE.BoxGeometry(.8, 1.3, .25).translate(0, .65, 0), st, 70, (o) => { const [x, z] = ring(R(0, 6.3), ARENA + 5, 85); o.position.set(x, hF(x, z) - .1, z); o.rotation.set(R(-.15, .15), R(0, 6), R(-.15, .15)); o.scale.setScalar(R(.8, 1.4)); });
        for (let i = 0; i < 20; i++) { const [x, z] = ring(R(0, 6.3), ARENA + 8, 120), h = R(5, 10), t = cyl(g, .25, .5, h, wd, x, hF(x, z) + h / 2, z, 6); t.rotation.z = R(-.15, .15); for (let k = 0; k < 4; k++) { const b = cyl(g, .06, .14, R(2, 3.5), wd, x, hF(x, z) + h * R(.5, .95), z, 5); b.rotation.set(R(-1, 1), R(0, 6), R(-1.2, 1.2)); } }
        // stone crosses among the graves
        const crossG = mergeGeos([new THREE.BoxGeometry(.22, 1.9, .22).translate(0, .95, 0), new THREE.BoxGeometry(1, .2, .2).translate(0, 1.35, 0)]);
        scatter(g, crossG, st, 26, (o) => { const [x, z] = ring(R(0, 6.3), ARENA + 6, 80); o.position.set(x, hF(x, z) - .1, z); o.rotation.set(R(-.2, .2), R(0, 6), R(-.2, .2)); o.scale.setScalar(R(.9, 1.5)); });
        // a huge pale moon low over the hills, with a soft violet halo
        const mp = new V3(-.45, .2, .87).normalize().multiplyScalar(520), moon = new THREE.Mesh(new THREE.CircleGeometry(38, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.22, 1.5), toneMapped: false, fog: false })); moon.position.copy(mp); moon.lookAt(0, 0, 0); g.add(moon);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(.55, .4, .9), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: .8 })); halo.position.copy(mp).multiplyScalar(.99); halo.scale.setScalar(260); g.add(halo);
        // ruined cathedral spires on the horizon, purple light in their windows
        const sp = pmat('spire', { color: 0x1a1622, roughness: .9 }), win = pmat('spwin', { color: 0x0a0414, emissive: 0x9a5aff, emissiveIntensity: 2.4 });
        for (const [a0, d0] of [[-2.2, 170], [-1.7, 190], [.6, 175], [2.4, 160]]) for (let k = 0; k < 3; k++) { const a = a0 + (k - 1) * .06, d = d0 + R(-8, 8), x = Math.cos(a) * d, z = Math.sin(a) * d, y0 = hF(x, z), h = R(26, 46) * (k === 1 ? 1.3 : 1), w = R(5, 7);
          box(g, w, h, w, sp, x, y0 + h / 2, z, a); cyl(g, 0, w * .75, h * .5, sp, x, y0 + h * 1.25, z, 4).rotation.y = Math.PI / 4 + a;
          for (let j = 0; j < 3; j++) box(g, w * .3, h * .14, w * 1.02, win, x, y0 + h * (.45 + j * .17), z, a); }
      } }) },
  light: { name: 'Light Realm: Crystal Temple', sky: { zen: [.16, .34, .74], hor: [1, .86, .66], gnd: [.8, .74, .66], sunC: [1, .92, .72], cl: .5, cc0: [.86, .76, .78], cc1: [1, .96, .88], night: 0 },
    sunDir: [-.35, .42, .7], sun: [0xffe2b0, 2.1], hemi: [0xdcd8ff, 0x7a6a50, .26], fog: [0xc8bcae, 120, 760], exp: .52, ruin: 0xf0e8d0, runeC: 0xd8c8a0, rune: 0xffe680,
    amb: { col: [1, .95, .7], rate: 40, y: [.5, 7], vy: [.05, .3], size: [.05, .1], life: [3, 5], grav: -.05 }, feature: 'Glowing crystal pillars as cover',
    build: genericRealm({ h: hillsH(22, 75), c: (c, x, y, z, sl) => { const n = noise(x * 2, z * 2) * .5 + .5; c.setRGB(.6 + n * .08, .56 + n * .06, .62 + n * .05); c.lerp(new THREE.Color(.44, .4, .48), ss(.3, .6, sl)); }, inlay: 0xffe680, curb: 0xd8c8a0, floor: 'light', mosaic: 'light',
      deco: (g, hF) => { const crs = [[0xfff0c8, 0xffc850], [0xffd8e8, 0xff8ab8], [0xd8ecff, 0x7ab8ff]].map(([c, e], i) => pmat('crys' + i, { color: c, emissive: e, emissiveIntensity: .8, roughness: .2, metalness: 0, flatShading: true, envMapIntensity: 1 })); const cr = crs[0];
        for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + R(-.2, .2), d = R(ARENA + 14, ARENA + 34), x = Math.cos(a) * d, z = Math.sin(a) * d, h = R(18, 34), sp = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), crs[i % 3]); sp.scale.set(R(2.2, 3.4), h, R(2.2, 3.4)); sp.position.set(x, hF(x, z) + h * .35, z); sp.rotation.set(R(-.12, .12), R(0, 3), R(-.12, .12)); sp.castShadow = true; g.add(sp); for (let k = 0; k < 3; k++) { const sm = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), crs[(i + k + 1) % 3]); const hh = R(4, 9); sm.scale.set(R(.8, 1.4), hh, R(.8, 1.4)); sm.position.set(x + R(-4, 4), hF(x, z) + hh * .3, z + R(-4, 4)); sm.rotation.set(R(-.5, .5), R(0, 3), R(-.5, .5)); g.add(sm); } }
        scatter(g, new THREE.OctahedronGeometry(1, 0), cr, 50, (o) => { const [x, z] = ring(R(0, 6.3), ARENA + 8, 160); const h = R(4, 22); o.position.set(x, hF(x, z) + h * .4, z); o.scale.set(R(1.2, 3), h, R(1.2, 3)); o.rotation.set(R(-.2, .2), R(0, 3), R(-.2, .2)); }); } }) },
  sand: { name: 'Sand Realm: Buried Pyramids', sky: { zen: [.2, .45, .8], hor: [1, .85, .6], gnd: [.8, .65, .45], sunC: [1, .9, .7], cl: .7, cc0: [.9, .8, .7], cc1: [1, .95, .85], night: 0 },
    sunDir: [.6, .36, .6], sun: [0xffd8a0, 2.6], hemi: [0xd8e4ff, 0x7a5430, .3], fog: [0xdcb486, 100, 700], exp: .68, ruin: 0xd8b070, runeC: 0xa88848, rune: 0xffc060,
    amb: { col: [.95, .8, .55], rate: 50, y: [.2, 3], vy: [-.05, .1], size: [.04, .08], life: [1.5, 3], grav: .2, wind: 4 }, feature: 'Pyramid tips, bones and cacti as cover',
    build: genericRealm({ h: dunesH, c: (c, x, y, z) => { const n = noise(x * 3, z * 3) * .5 + .5; const rp = Math.sin(x * .9 + z * .35 + noise(x * .5, z * .5) * 3) * .03; c.setRGB(.82 + n * .06 + rp, .64 + n * .05 + rp, .4 + rp * .6); }, inlay: 0xffc060, curb: 0xc8a060, floor: 'sand', mosaic: 'sand',
      deco: (g, hF) => { const ss2 = pmat('sstone', { color: 0xd8b070, roughness: 1, flatShading: true }); const stp = [pmat('sstep0', { color: new THREE.Color(0xd0a868).convertSRGBToLinear(), roughness: 1, flatShading: true }), pmat('sstep1', { color: new THREE.Color(0xc29a5c).convertSRGBToLinear(), roughness: 1, flatShading: true })], cap = pmat('pcap', { color: 0xe8c060, roughness: .3, metalness: .8, emissive: 0x5a3a08, emissiveIntensity: .3 });
        for (const [a, d, s] of [[.6, 160, 60], [2.2, 220, 90], [3.9, 180, 70], [5.2, 260, 110]]) { const pg = new THREE.Group(), N = 9, H = s * .8; { const py = new THREE.Mesh(PYR_G(), pmat('pyrStone', { vertexColors: true, roughness: 1 })); py.scale.set(s, H, s); py.position.y = -s * .5; pg.add(py); } /* a weathered sandstone pyramid with faint courses of stone and chipped, wind-worn edges, in place of a stack of square slabs */ const tip = new THREE.Mesh(new THREE.ConeGeometry(s * 1.42 / N * .75, H / N * 1.4, 4).rotateY(Math.PI / 4), cap); tip.position.y = H * (1 - .75 * 1.42 / N) - s * .5 + H / N * .7; tip.scale.set(1.18, 1, 1.18); tip.material = pmat('pcap2', { color: 0xf0c868, roughness: .45, metalness: .55, emissive: 0x6a4a10, emissiveIntensity: .45 }); pg.add(tip); /* the gold capstone sits down on the point instead of floating above it */ pg.position.set(Math.cos(a) * d, hF(Math.cos(a) * d, Math.sin(a) * d) + s * .3, Math.sin(a) * d); pg.rotation.y = a; g.add(pg); }
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .2, d = ARENA + R(12, 22), x = Math.cos(a) * d, z = Math.sin(a) * d, h = R(9, 15); const ob = new THREE.Mesh(new THREE.CylinderGeometry(.55, 1, h, 4, 1).rotateY(Math.PI / 4), stp[i % 2]); ob.position.set(x, hF(x, z) + h / 2 - .5, z); ob.rotation.z = R(-.06, .06); ob.castShadow = true; g.add(ob); const pt = new THREE.Mesh(new THREE.ConeGeometry(.6, 1.2, 4).rotateY(Math.PI / 4), cap); pt.position.set(x, hF(x, z) + h + .05, z); g.add(pt); }
        const cac = pmat('cactus', { color: 0x4a8a3a, roughness: .8 }); for (let i = 0; i < 24; i++) { const [x, z] = ring(R(0, 6.3), ARENA + 6, 90), h = R(2, 4.5); cyl(g, .3, .35, h, cac, x, hF(x, z) + h / 2, z, 8); } } }) },
  zeus: { name: 'Lightning Realm: Olympus Ruins', sky: { zen: [.05, .06, .12], hor: [.3, .32, .42], gnd: [.16, .17, .22], sunC: [.85, .88, 1], cl: .72, cc0: [.12, .13, .18], cc1: [.42, .44, .55], night: 0 },
    sunDir: [-.3, .5, .8], sun: [0xd8e0ff, 1.7], hemi: [0x8a94c0, 0x2a2c3a, .34], fog: [0x3a4054, 70, 520], exp: .66, ruin: 0xf2eee6, runeC: 0xc8c4bc, rune: 0xffe14a,
    amb: { col: [1, .95, .6], rate: 15, y: [.5, 6], vy: [-.1, .1], size: [.04, .08], life: [.3, .6], grav: 0 }, feature: 'Broken columns and lightning in the clouds',
    build: genericRealm({ h: hillsH(30, 65), c: (c, x, y, z, sl) => { const n = noise(x * 2, z * 2) * .5 + .5; c.setRGB(.09 + n * .05, .095 + n * .05, .12 + n * .05); c.lerp(new THREE.Color(.42, .44, .5), ss(55, 80, y)); }, inlay: 0xffe14a, curb: 0xd8d4cc, floor: 'zeus', mosaic: 'zeus',
      deco: (g, hF) => { const mb = pmat('marble', { color: 0xf2eee6, roughness: .35 }); const gold = pmat('ogold', { color: 0xe0b450, roughness: .3, metalness: .85 }), CR = ARENA + 5;
        for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 6.28, x = Math.cos(a) * CR, z = Math.sin(a) * CR, broken = i % 3 === 1, h = broken ? R(2, 4) : 9; cyl(g, .85, .95, h, mb, x, h / 2, z, 16); cyl(g, 1.15, 1.15, .45, mb, x, .22, z, 16); if (!broken) { cyl(g, 1.2, .95, .5, mb, x, h + .25, z, 16);
            const j = i + 1, nb = j % 3 === 1; if (!nb) { const a2 = (j + .5) / 16 * 6.28, x2 = Math.cos(a2) * CR, z2 = Math.sin(a2) * CR, L = Math.hypot(x2 - x, z2 - z); const bm = new THREE.Mesh(new THREE.BoxGeometry(L + 1.6, .9, 1.4), mb); bm.position.set((x + x2) / 2, h + .95, (z + z2) / 2); bm.rotation.y = -Math.atan2(z2 - z, x2 - x); bm.castShadow = true; g.add(bm); const tr = new THREE.Mesh(new THREE.BoxGeometry(L + 1.6, .16, 1.46), gold); tr.position.copy(bm.position).setY(h + .55); tr.rotation.y = bm.rotation.y; g.add(tr); } }
          else for (let k = 0; k < 3; k++) { const d = cyl(g, .85, .85, 1.1, mb, x + R(-3, 3), .6, z + R(-3, 3), 16); d.rotation.set(Math.PI / 2, R(0, 3), 0); } }
        { const a = Math.PI * .5, d = ARENA + 40, x = Math.cos(a) * d, z = Math.sin(a) * d, y0 = hF(x, z); const fac = new THREE.Group(); for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 16, 16), mb); c.position.set((k - 3.5) * 4.2, 8, 0); c.castShadow = true; fac.add(c); }
          const ent = new THREE.Mesh(new THREE.BoxGeometry(35, 2.2, 4), mb); ent.position.y = 17; fac.add(ent); const sh = new THREE.Shape(); sh.moveTo(-18, 0); sh.lineTo(18, 0); sh.lineTo(0, 6); sh.lineTo(-18, 0); const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }), mb); ped.position.set(0, 18.1, -1.5); fac.add(ped);
          const bolt = new THREE.Mesh(new THREE.ExtrudeGeometry((() => { const b = new THREE.Shape(); [[.6, 3], [-1, .2], [0, .2], [-.8, -3], [1.2, .7], [.2, .7]].forEach(([u, v], i) => i ? b.lineTo(u, v) : b.moveTo(u, v)); return b; })(), { depth: .4, bevelEnabled: false }), gold); bolt.position.set(0, 20.4, 1.6); bolt.scale.setScalar(.8); fac.add(bolt);
          fac.position.set(x, y0 - .5, z); fac.lookAt(0, y0, 0); g.add(fac); }
        g.userData.zeusSky = 1; } }) }
});
