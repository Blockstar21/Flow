// Glowing trails behind projectiles
const RIBN = 14, RIBS = [], RIBPOOL = [];
const ribMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'attribute float a;attribute vec3 col;varying float vA;varying vec3 vC;varying float vE;void main(){vA=a;vC=col;vE=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying float vA;varying vec3 vC;varying float vE;void main(){float e=1.-abs(vE*2.-1.);float k=smoothstep(0.,.75,e);gl_FragColor=vec4(vC*(.7+k*.9),vA*k);\n#include <encodings_fragment>\n}'
});
function ribNew() {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(RIBN * 2 * 3), a = new Float32Array(RIBN * 2), col = new Float32Array(RIBN * 2 * 3), uv = new Float32Array(RIBN * 2 * 2), idx = [];
  for (let i = 0; i < RIBN; i++) { uv[i * 4 + 1] = 0; uv[i * 4 + 3] = 1; if (i < RIBN - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 1)); g.setAttribute('col', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, ribMat); m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
  return { m, pts: [], p: null, fade: 0, w: .3, c: new THREE.Color() };
}
const _rq = new V3(), _rd = new V3(), _rbs = new V3();
const RIBSKIP = { tornado: 1, tsunami: 1, gust: 1, air: 1, sand: 1 };
function ribbonsTick(dt, camPos) {
  if (!camPos) return;
  const live = new Set(projs);
  for (const p of projs) {
    if (p.rib || p.a.ground || RIBSKIP[p.a.shape] || RIBS.length > (MOBILE ? 18 : 40)) continue;
    // a thin colored streak, never wider than a hand, so wide attacks don't paint a white band across the screen
    const r = RIBPOOL.pop() || ribNew(); r.p = p; r.pts.length = 0; r.fade = 1; r.w = Math.min(.5, (p.a.r || .4) * .55 * Math.sqrt(p.a.big || 1)); r.c.copy(TRAIL[p.a.shape] || COL.air).multiplyScalar(1.1); r.m.visible = true; p.rib = r; RIBS.push(r);
  }
  for (let i = RIBS.length - 1; i >= 0; i--) {
    const r = RIBS[i], alive = r.p && live.has(r.p);
    if (alive && r.p.pos) { r.pts.unshift(r.p.pos.clone()); if (r.pts.length > RIBN) r.pts.length = RIBN; }
    else { r.fade -= dt * 5; if (r.pts.length > 1) r.pts.pop(); if (r.fade <= 0 || r.pts.length < 2) { r.m.visible = false; r.p = null; RIBS.splice(i, 1); RIBPOOL.push(r); continue; } }
    const g = r.m.geometry, P = g.attributes.position.array, A = g.attributes.a.array, CC = g.attributes.col.array, n = r.pts.length;
    if (!n || !r.pts[0]) { r.m.visible = false; continue; }
    for (let k = 0; k < RIBN; k++) {
      const q = r.pts[Math.min(k, n - 1)] || r.pts[0], nx = r.pts[Math.min(k + 1, n - 1)] || q, pv = r.pts[Math.max(0, Math.min(k, n) - 1)] || q;
      _rd.copy(pv).sub(nx); if (_rd.lengthSq() < 1e-6) _rd.set(0, 0, 1);
      _rq.copy(camPos).sub(q); _rbs.crossVectors(_rd, _rq).normalize();
      const t = k / (RIBN - 1), w = r.w * (1 - t * .85) * .5;
      P[k * 6] = q.x + _rbs.x * w; P[k * 6 + 1] = q.y + _rbs.y * w; P[k * 6 + 2] = q.z + _rbs.z * w;
      P[k * 6 + 3] = q.x - _rbs.x * w; P[k * 6 + 4] = q.y - _rbs.y * w; P[k * 6 + 5] = q.z - _rbs.z * w;
      const al = k < n ? Math.pow(1 - t, 1.6) * .6 * Math.max(0, r.fade) : 0; A[k * 2] = A[k * 2 + 1] = al;
      for (const o of [0, 3]) { CC[k * 6 + o] = r.c.r; CC[k * 6 + o + 1] = r.c.g; CC[k * 6 + o + 2] = r.c.b; }
    }
    g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = g.attributes.col.needsUpdate = true;
  }
}
function ribbonsClear() { for (const r of RIBS.splice(0)) { r.m.visible = false; r.p = null; RIBPOOL.push(r); } }
