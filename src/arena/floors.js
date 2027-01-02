// Arena floor textures
// ---------- Element realms: extra arenas, one per element (built on first use) ----------

let REALM_STONE = null;
const realmStone = () => REALM_STONE || (REALM_STONE = stoneTex());
function realmTerrain(g, hF, colF, seg = 170) {
  const G = new THREE.PlaneGeometry(1000, 1000, seg, seg); G.rotateX(-Math.PI / 2);
  const p = G.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hF(p.getX(i), p.getZ(i)));
  G.computeVertexNormals();
  const n = G.attributes.normal, cols = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { colF(c, p.getX(i), p.getY(i), p.getZ(i), 1 - n.getY(i)); cols.push(c.r, c.g, c.b); }
  G.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, envMapIntensity: .5 }));
  m.receiveShadow = true; g.add(m); return m;
}
// ---------- Realm floors: each realm fights on its own ground, not recolored bricks ----------
function vorCells(S, n, seed) {
  const pts = []; for (let i = 0; i < n; i++) pts.push([R(0, S), R(0, S)]);
  const all = []; for (const [x, y] of pts) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) all.push([x + ox, y + oy]);
  const id = new Int16Array(S * S), edge = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d1 = 1e9, d2 = 1e9, b = 0;
    for (let k = 0; k < all.length; k++) { const dx = all[k][0] - x, dy = all[k][1] - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; b = k; } else if (d < d2) d2 = d; }
    id[y * S + x] = b % n; edge[y * S + x] = Math.sqrt(d2) - Math.sqrt(d1);
  }
  return { id, edge };
}
// normal and roughness maps built from a height texture: the normal map gives every groove and chip real light and shade, and the roughness map keeps the
// grooves matte while worn tops catch a little shine
const NRMC = new Map();
function nrmFrom(tex, k = 2, rough = null) {
  const src = tex && tex.image; if (!src || !src.getContext) return null; const key = tex.uuid + k + (rough ? 'r' + rough.join(',') : ''); if (NRMC.has(key)) return NRMC.get(key);
  const S = src.width, H = src.height, sd = src.getContext('2d').getImageData(0, 0, S, H).data, cv = document.createElement('canvas'); cv.width = S; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(S, H), d = im.data;
  const h = (X, Y) => { X = (X + S) % S; Y = (Y + H) % H; const i = (Y * S + X) * 4; return (sd[i] * .3 + sd[i + 1] * .59 + sd[i + 2] * .11) / 255; };
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < S; X++) { const i = (Y * S + X) * 4; if (rough) { const v = h(X, Y), r = rough[0] + (rough[1] - rough[0]) * (1 - v); d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, r * 255)); d[i + 3] = 255; continue; }
    const dx = (h(X - 1, Y) - h(X + 1, Y)) * k, dy = (h(X, Y - 1) - h(X, Y + 1)) * k, l = Math.hypot(dx, dy, 1); d[i] = (dx / l * .5 + .5) * 255; d[i + 1] = (-dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(tex.repeat); t.anisotropy = ANISO; NRMC.set(key, t); return t;
}
function texFrom(S, fn, srgb = true, rep = 8) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), im = x.createImageData(S, S), d = im.data;
  for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) { const c = fn(X, y), i = (y * S + X) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = ANISO; t.repeat.set(rep, rep); return t;
}
const fbm2 = (x, y) => noise(x, y) * .6 + noise(x * 2.3 + 5, y * 2.3) * .3 + noise(x * 5.1, y * 5.1 + 9) * .15;
const FLOORS = {
  // Earth: natural flagstones of red rock with packed dirt and moss between them
  earth() { const S = 256, v = vorCells(S, 34), tone = []; for (let i = 0; i < 34; i++) tone.push([R(.85, 1.15), R(-6, 6)]);
    const map = texFrom(S, (x, y) => { const i = y * S + x, e = v.edge[i], t = tone[v.id[i]], n = fbm2(x * .08, y * .08) * 18; if (e < 2.2) { const m = noise(x * .3, y * .3) > .2; return m ? [70 + n, 92 + n, 40] : [92 + n, 62 + n, 40 + n]; } const sh = Math.min(1, e / 7), gr = (noise(x * 1.7, y * 1.7) * .5 + .5) * 14, st = Math.abs(Math.sin(y * .09 + fbm2(x * .02, y * .02) * 4)) * 10, k = t[0] * (.78 + sh * .22); return [(124 + n + t[1] + gr + st) * k, (88 + n * .8 + gr * .8 + st * .7) * k, (66 + n * .6 + gr * .7 + st * .5) * k]; }, true, 11);
    const bump = texFrom(S, (x, y) => { const e = v.edge[y * S + x], h = Math.min(255, e * 30 + fbm2(x * .15, y * .15) * 40 + 60); return [h, h, h]; }, false, 11);
    return { map, bump, bs: .6, rough: .95 }; },
  // Fire: cooled black basalt plates with glowing lava running through the cracks
  fire() { const S = 256, v = vorCells(S, 26), tone = []; for (let i = 0; i < 26; i++) tone.push(R(.8, 1.2));
    const map = texFrom(S, (x, y) => { const i = y * S + x, e = v.edge[i], n = fbm2(x * .1, y * .1) * 14; if (e < 2.5) return [255, 120 + (2.5 - e) * 40, 30]; const t = tone[v.id[i]]; return [(34 + n) * t, (28 + n * .8) * t, (27 + n * .7) * t]; }, true, 6);
    const emi = texFrom(S, (x, y) => { const e = v.edge[y * S + x]; const k = Math.max(0, 1 - e / 4.5); return [255 * k, 110 * k * k, 20 * k * k]; }, true, 6);
    const bump = texFrom(S, (x, y) => { const e = v.edge[y * S + x], h = Math.min(255, e * 28 + fbm2(x * .2, y * .2) * 50 + 40); return [h, h, h]; }, false, 6);
    return { map, emi, bump, bs: .7, rough: .75, emiI: 1.6 }; },
  // Air: polished white marble with soft grey veins and gold seams between big slabs
  air() { const S = 512, G = 128;
    const map = texFrom(S, (x, y) => { const gx = x % G, gy = y % G; if (gx < 3 || gy < 3) return [222, 178, 86]; const alt = ((Math.floor(x / G) + Math.floor(y / G)) % 2) ? 1 : 0; const w = Math.abs(Math.sin((x + y * .6) * .02 + fbm2(x * .012, y * .012) * 6)); const vein = Math.pow(1 - w, 10) * 95, n = fbm2(x * .03, y * .03) * 8, b = alt ? [188, 196, 206] : [226, 222, 214]; return [b[0] - vein + n, b[1] - vein + n, b[2] - vein * .85 + n]; }, true, 5);
    const bump = texFrom(S, (x, y) => { const gx = x % G, gy = y % G; const h = gx < 3 || gy < 3 ? 0 : 200; return [h, h, h]; }, false, 5);
    return { map, bump, bs: .12, rough: .26, env: .6, metal: .05 }; },
  // Water: thick lake ice, deep blue under a frosted surface with white cracks and trapped bubbles
  water() { const S = 256, v = vorCells(S, 18);
    const map = texFrom(S, (x, y) => { const i = y * S + x, e = v.edge[i], n = fbm2(x * .04, y * .04), fr = Math.max(0, fbm2(x * .09 + 3, y * .09)) * 70; let r = 52 + n * 20 + fr, g = 104 + n * 24 + fr, b = 150 + n * 20 + fr * .8; if (e < 1.2) { r += 120; g += 110; b += 90; } if (Math.random() < .004) { r += 80; g += 80; b += 70; } return [Math.min(255, r), Math.min(255, g), Math.min(255, b)]; }, true, 5);
    const bump = texFrom(S, (x, y) => { const e = v.edge[y * S + x], h = e < 1.2 ? 90 : 160 + fbm2(x * .1, y * .1) * 20; return [h, h, h]; }, false, 5);
    return { map, bump, bs: .08, rough: .5, env: .55, metal: .05 }; } /* wind-scoured lake ice: still glossy, but the low sun no longer burns a blinding white patch into it */
};
function floorVor(S, n, rep, plate, gap, gapW = 2.2, emi = null) {
  const v = vorCells(S, n), tone = []; for (let i = 0; i < n; i++) tone.push(R(.82, 1.15));
  const map = texFrom(S, (x, y) => { const i = y * S + x, e = v.edge[i], nn = fbm2(x * .08, y * .08); if (e < gapW) return gap(x, y, nn); const c = plate(x, y, nn, tone[v.id[i]], e); return c; }, true, rep);
  const bump = texFrom(S, (x, y) => { const e = v.edge[y * S + x], h = Math.min(255, e * 28 + fbm2(x * .15, y * .15) * 40 + 50); return [h, h, h]; }, false, rep);
  const out = { map, bump, bs: .55, rough: .85 };
  if (emi) { out.emi = texFrom(S, (x, y) => { const e = v.edge[y * S + x], k = Math.max(0, 1 - e / 4); return [emi[0] * k, emi[1] * k, emi[2] * k]; }, true, rep); out.emiI = 1.4; }
  return out;
}
