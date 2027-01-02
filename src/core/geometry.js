// Building and joining 3D shapes

const noise = (x, z) => Math.sin(x * .05) * Math.cos(z * .043) + Math.sin(x * .11 + z * .07) * .5 + Math.sin(z * .23 - x * .19) * .25;
function mergeGeos(list) {
  let n = 0; list.forEach(g => n += g.attributes.position.count);
  const pos = new Float32Array(n * 3), idx = []; let off = 0;
  const hasCol = list.every(g => g.attributes.color), col = hasCol ? new Float32Array(n * 3) : null;
  list.forEach(g => { const gi = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()]; pos.set(g.attributes.position.array, off * 3); if (hasCol) col.set(g.attributes.color.array, off * 3); gi.forEach(i => idx.push(i + off)); off += g.attributes.position.count; });
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); if (hasCol) m.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.setIndex(idx); m.computeVertexNormals(); return m;
}
const paint = (g, fn) => { const p = g.attributes.position, c = []; const col = new THREE.Color(); for (let i = 0; i < p.count; i++) { fn(col, p.getX(i), p.getY(i), p.getZ(i)); c.push(col.r, col.g, col.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
function lumpy(geo, k, f = 9) { const q = geo.attributes.position, v = new V3(); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); v.multiplyScalar(1 + noise(v.x * f, v.z * f + v.y * 5) * k); q.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; }
// rounded, craggy stone for fighters' rock armor: a finely divided ball pushed out by layered ridges, with smooth shading instead of big flat facets
function smoothNormals(g) {
  const P = g.attributes.position, n = P.count, acc = new Map(), N = new Float32Array(n * 3), a = new V3(), b = new V3(), c = new V3(), key = i => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); const fn = b.sub(a).cross(c.sub(a)); for (let k = 0; k < 3; k++) { const kk = key(i + k), v = acc.get(kk) || [0, 0, 0]; v[0] += fn.x; v[1] += fn.y; v[2] += fn.z; acc.set(kk, v); } }
  for (let i = 0; i < n; i++) { const v = acc.get(key(i)), l = Math.hypot(v[0], v[1], v[2]) || 1; N[i * 3] = v[0] / l; N[i * 3 + 1] = v[1] / l; N[i * 3 + 2] = v[2] / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
// Water's wall: a cluster of tall six-sided ice crystals with pointed tips, leaning a little, instead of a flat slab
function mergeUV(list) {
  let n = 0; list.forEach(g => n += g.attributes.position.count); const P = new Float32Array(n * 3), U = new Float32Array(n * 2), I = []; let off = 0;
  list.forEach(g => { P.set(g.attributes.position.array, off * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, off * 2); const gi = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()]; for (const i of gi) I.push(i + off); off += g.attributes.position.count; });
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('uv', new THREE.BufferAttribute(U, 2)); m.setIndex(I); m.computeVertexNormals(); return m;
}
function mergeGroup(g) { // fold all the little static pieces of a set dressing into one mesh per material, so a detailed room costs a handful of draw calls
  g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), rel = new THREE.Matrix4(), by = new Map();
  g.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); } });
  for (const [mat, ms] of by) { if (ms.length < 2) continue; const P = [], N = [], U = [], C = [], hc = ms.every(m => m.geometry.attributes.color); /* vertex colours survive the merge when every piece has them */
    for (const m of ms) { rel.multiplyMatrices(inv, m.matrixWorld); const ge = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); ge.applyMatrix4(rel); if (!ge.attributes.normal) ge.computeVertexNormals(); const pa = ge.attributes.position.array, na = ge.attributes.normal.array, ua = ge.attributes.uv ? ge.attributes.uv.array : null;
      for (let i = 0; i < pa.length; i++) { P.push(pa[i]); N.push(na[i]); } if (hc) { const ca = ge.attributes.color.array; for (let i = 0; i < pa.length; i++) C.push(ca[i]); } for (let i = 0; i < pa.length / 3; i++) { U.push(ua ? ua[i * 2] : 0, ua ? ua[i * 2 + 1] : 0); } m.parent.remove(m); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); mg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (hc) mg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.add(new THREE.Mesh(mg, mat)); }
  return g; }
// Thor's hammer: a forged head with rounded edges, flared end caps and a ring on each face, a collar, a leather-wrapped grip, a pommel and a wrist strap
function roundBox(w, h, d, r, sx = 6, sy = 4, sz = 4) {
  const g = new THREE.BoxGeometry(w, h, d, sx, sy, sz).toNonIndexed(), q = g.attributes.position, v = new V3(), c = new V3(), n = new V3(), hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z))); n.copy(v).sub(c); const l = n.length(); if (l > 1e-6) v.copy(c).addScaledVector(n, r / l); q.setXYZ(i, v.x, v.y, v.z); }
  return smoothNormals(g);
}
function mergeKeep(list) { // join pieces and keep each piece's own smooth shading
  const ps = [], ns = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); ps.push(g.attributes.position.array); ns.push(g.attributes.normal.array); }
  const n = ps.reduce((a, b) => a + b.length, 0), P = new Float32Array(n), N = new Float32Array(n); let o = 0; ps.forEach((a, k) => { P.set(a, o); N.set(ns[k], o); o += a.length; });
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return m;
}
