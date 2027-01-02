// Walls fighters raise
const wallMat = {
  sea: new THREE.MeshStandardMaterial({ color: 0x1a8fa0, transparent: true, opacity: .7, roughness: .05, metalness: .1, emissive: 0x0a4a50, emissiveIntensity: .6, envMapIntensity: 1.8 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: .95 }),
  ice: (() => { // frosted glacier ice: cracked, cloudy toward the middle, bright rims
    let map = null; try { const v = vorCells(128, 9); map = texFrom(128, (x, y) => { const e = v.edge[y * 128 + x], n = fbm2(x * .05, y * .05), k = e < 1.3 ? 70 : 0; return [Math.min(255, 150 + n * 40 + k), Math.min(255, 205 + n * 30 + k), 255]; }, true, 1); map.repeat.set(1, 1); } catch (e) {}
    const m = new THREE.MeshStandardMaterial({ color: 0xbfeaff, map, transparent: true, opacity: .78, roughness: .12, metalness: .05, emissive: 0x1a5a80, emissiveIntensity: .7, envMapIntensity: 1.6 });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float rf = 1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += vec3(.45, .8, 1.) * pow(rf, 3.) * 1.2; diffuseColor.a = mix(diffuseColor.a, 1., pow(rf, 2.) * .5); }'); };
    return m; })(),
  // wind barrier: streaks of air spiralling upward, soft at the ends and top instead of a flat white slab
  air: new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: GT },
    vertexShader: 'varying vec2 vU;varying vec3 vN;varying vec3 vV;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float t;varying vec2 vU;varying vec3 vN;varying vec3 vV;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 u=vU;float n=vn(vec2(u.x*6.,u.y*3.-t*1.5))*.8+vn(vec2(u.x*14.,u.y*7.-t*3.))*.4;
        float s1=pow(.5+.5*sin(u.x*26.+u.y*9.-t*7.+n*4.),6.);float s2=pow(.5+.5*sin(u.x*15.-u.y*13.-t*5.+n*3.),8.);
        float edge=smoothstep(0.,.16,u.x)*smoothstep(1.,.84,u.x)*smoothstep(1.,.72,u.y)*smoothstep(0.,.06,u.y);
        float rim=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);
        float a=(s1*.6+s2*.45+n*.16+rim*.3+.05)*edge*(.8+.2*sin(t*9.));
        gl_FragColor=vec4(vec3(.62,.82,.92)*a,min(a,1.));
        #include <encodings_fragment>
      }`
  }),
  // bramble hedge: dense leafy hedge with thorny stems and a few flowers
  plant: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: true, side: THREE.DoubleSide, emissive: 0x061404, emissiveIntensity: .35, envMapIntensity: .6 })
};
const HEDGE_C = { leaf: [0x2f5a1c, 0x3f7424, 0x4f8a2c, 0x5f9a34].map(c => new THREE.Color(c).convertSRGBToLinear()), stem: new THREE.Color(0x4a3420).convertSRGBToLinear(), thorn: new THREE.Color(0x8a6a44).convertSRGBToLinear(), fl: [0xff6aa8, 0xffffff, 0xffd84a].map(c => new THREE.Color(c).convertSRGBToLinear()), core: new THREE.Color(0x1e3a12).convertSRGBToLinear() };
function hedgeGeo(w, h, d) {
  const parts = [], cl = new THREE.Color();
  const tint = (g, c) => paint(g, col => col.copy(c));
  // bumpy core so the outline reads as a hedge, not a box
  const core = new THREE.BoxGeometry(w * .94, h * .9, d * .8, 12, 6, 2); const q = core.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), b = .12 + Math.abs(Math.sin(x * 2.3 + y * 1.7)) * .18; q.setXYZ(i, x + R(-.08, .08), y + (y > h * .4 ? Math.abs(Math.sin(x * 1.9)) * .35 : 0) + R(-.06, .06), z * (1 + b)); }
  tint(core, HEDGE_C.core); parts.push(core);
  // leaves all over the faces and top
  for (let i = 0; i < 260; i++) {
    const side = Math.random(), top = side < .22, lf = new THREE.CircleGeometry(R(.16, .26), 5); lf.scale(.6, 1, 1);
    const x = R(-w / 2, w / 2), y = top ? h * .45 + Math.abs(Math.sin(x * 1.9)) * .35 : R(-h / 2 + .1, h * .48), z = top ? R(-d / 2, d / 2) : (side < .61 ? 1 : -1) * (d * .5 + R(.02, .18));
    lf.rotateZ(R(0, 6.28)); lf.rotateX(top ? -1.57 + R(-.6, .6) : R(-.7, .7)); if (!top && z < 0) lf.rotateY(Math.PI); lf.rotateY(R(-.5, .5));
    lf.translate(x, y, z); tint(lf, HEDGE_C.leaf[i % 4].clone().multiplyScalar(R(.8, 1.15))); parts.push(lf);
  }
  // thorny stems poking out
  for (let i = 0; i < 26; i++) {
    const sgn = i % 2 ? 1 : -1, x = R(-w / 2 + .3, w / 2 - .3), y = R(-h / 2 + .3, h * .4), len = R(.4, .8);
    const st = new THREE.CylinderGeometry(.025, .05, len, 4); st.rotateX(sgn * Math.PI / 2 + R(-.5, .5)); st.rotateZ(R(-.5, .5)); st.translate(x, y, sgn * (d * .5 + len * .3)); tint(st, HEDGE_C.stem); parts.push(st);
    for (let k = 0; k < 3; k++) { const th = new THREE.ConeGeometry(.035, .18, 4); th.rotateZ(R(0, 6.28)); th.rotateX(sgn * 1.2); th.translate(x + R(-.12, .12), y + R(-.12, .12), sgn * (d * .5 + R(.05, len * .6))); tint(th, HEDGE_C.thorn); parts.push(th); }
  }
  // a few blooms
  for (let i = 0; i < 14; i++) {
    const sgn = i % 2 ? 1 : -1, fl = new THREE.CircleGeometry(.13, 6); if (sgn < 0) fl.rotateY(Math.PI); fl.translate(R(-w / 2 + .2, w / 2 - .2), R(-h / 4, h * .45), sgn * (d * .5 + .22)); tint(fl, HEDGE_C.fl[i % 3]); parts.push(fl);
  }
  return mergeGeos(parts);
}
// Earth's wall: a packed row of six-sided basalt columns of different heights with slanted, broken tops, layered in earth tones
const BASALT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, flatShading: true });
BASALT.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include emissivemap_fragment', '#include emissivemap_fragment\n totalEmissiveRadiance += diffuseColor.rgb * .2;'); }; /* a soft bounce-light lift so the shaded side of the stone wall shows rock colour instead of going black */
function basaltGeo(w, h, d) {
  const parts = [], n = Math.max(4, Math.round(w / .72)), cw = w / n;
  for (let row = 0; row < 2; row++) for (let i = 0; i < n + row; i++) {
    const x = -w / 2 + (i + (row ? 0 : .5)) * cw + R(-.06, .06), z = (row ? .22 : -.22) * d, ch = h * (row ? R(.55, .9) : R(.8, 1.15)) * (1 - Math.abs(x) / w * .35), r = cw * R(.58, .7);
    if (Math.abs(x) > w / 2 + .1) continue;
    const g = new THREE.CylinderGeometry(r * .92, r, ch, 7, 12).translate(0, ch / 2, 0), jn = [R(.25, .4), R(.55, .7)].map(t => t * ch); /* two cross-joints per column, where real basalt cracks across */
    { const q = g.attributes.position, tilt = R(-.35, .35); for (let k = 0; k < q.count; k++) { const X = q.getX(k), Y = q.getY(k), Z = q.getZ(k); if (Y > ch - .01) q.setY(k, Y + X * tilt + Z * R(-.2, .2)); else { const jd = Math.min(Math.abs(Y - jn[0]), Math.abs(Y - jn[1])), pinch = 1 - .13 * Math.exp(-jd * jd / .006) - (Y < .05 ? 0 : .04 * Math.max(0, Y - ch + .5)); q.setXYZ(k, X * (1 + noise(Y * 3 + i, X * 5) * .15) * pinch, Y, Z * (1 + noise(Z * 5, Y * 3 + i) * .15) * pinch); } } }
    g.rotateY(R(0, 1)); g.rotateZ(R(-.05, .05)); g.rotateX(R(-.04, .04)); g.translate(x, 0, z);
    const base = R(.85, 1.1);
    paint(g, (c, X, Y, Z) => { const band = Math.floor(Y * 2.2 + noise(X * .5, Z * .5) * 1.2), t = ((band % 3) + 3) % 3; c.setRGB([.56, .47, .62][t] * base, [.46, .38, .51][t] * base, [.36, .3, .4][t] * base); if (Y > ch - .3) c.setRGB(.7 * base, .6 * base, .47 * base); if (Y < .35) c.multiplyScalar(.72); { const jd = Math.min(Math.abs(Y - jn[0]), Math.abs(Y - jn[1])); if (jd < .09) c.multiplyScalar(.55 + jd * 4); } /* the joints show as dark cracks */ /* warm weathered rock tones instead of near-black, so the columns read as stone in any light */ c.convertSRGBToLinear(); });
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  return mergeGeos(parts);
}
function crystalGeo(w, h, d) {
  const parts = [], n = Math.max(5, Math.round(w / .6));
  for (let i = 0; i < n; i++) for (let row = 0; row < 2; row++) {
    if (row && Math.random() < .35) continue;
    const x = -w / 2 + (i + .5) * w / n + R(-.15, .15), z = (row ? R(.05, .3) : R(-.3, -.05)) * d, ch = h * (row ? R(.45, .8) : R(.75, 1.25)) * (1 - Math.abs(x) / w * .4), r = w / n * R(.45, .62);
    const tip = r * R(1.3, 2), g = new THREE.CylinderGeometry(r, r * 1.1, ch, 6, 1, true).translate(0, ch / 2, 0), t = new THREE.ConeGeometry(r, tip, 6, 1, true).translate(0, ch + tip / 2, 0);
    const rz = R(-.2, .2) + x / w * -.3, rx = R(-.12, .12), ry = R(0, 1); for (const gg of [g, t]) { gg.rotateY(ry); gg.rotateZ(rz); gg.rotateX(rx); gg.translate(x, 0, z); }
    parts.push(g, t);
  }
  return mergeUV(parts);
}
// Sea's wall: a standing wave that curls over at the top with a foaming crest, using the same water surface as the tsunami
let SEAWALLMAT = null;
function waveWallGeo(w, h, d) {
  const prof = new THREE.CatmullRomCurve3([[-1.2, 0], [-.9, .35], [-.45, .7], [0, .92], [.45, 1.02], [.8, .97], [.95, .85], [.85, .74], [.6, .72]].map(([z, y]) => new V3(0, y, z)));
  const NU = 30, NV = 22, pos = [], col = [], uv = [], idx = [], deep = new THREE.Color(0x07304a).convertSRGBToLinear(), mid = new THREE.Color(0x178fae).convertSRGBToLinear(), hi = new THREE.Color(0x6fe0ea).convertSRGBToLinear(), foam = new THREE.Color(0xf2fdff).convertSRGBToLinear(), c = new THREE.Color();
  for (let i = 0; i <= NU; i++) { const u = i / NU * 2 - 1, taper = 1 - Math.pow(Math.abs(u), 4) * .55, wob = Math.sin(u * 5.3) * .08;
    for (let j = 0; j <= NV; j++) { const v = j / NV, q = prof.getPoint(v); pos.push(u * w / 2, q.y * h * taper * (1 + wob), q.z * d * 1.1 * taper);
      if (v < .4) c.copy(deep).lerp(mid, v / .4); else if (v < .66) c.copy(mid).lerp(hi, (v - .4) / .26); else c.copy(hi).lerp(foam, Math.min(1, (v - .66) / .14)); col.push(c.r, c.g, c.b); uv.push(i / NU, v); } }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function spawnWall(o, a, flat, origin) {
  const g = a.mat === 'plant' ? hedgeGeo(a.w, a.h, a.d2) : a.mat === 'stone' ? basaltGeo(a.w, a.h, a.d2) : a.mat === 'ice' ? crystalGeo(a.w, a.h, a.d2) : a.mat === 'sea' ? waveWallGeo(a.w, a.h, a.d2) : new THREE.BoxGeometry(a.w, a.h, a.d2, a.mat === 'stone' || a.mat === 'ice' ? 8 : 1, a.mat === 'stone' || a.mat === 'ice' ? 4 : 1, 1);
  if (a.mat === 'ice' && false) { // (old crystal slab, replaced by crystalGeo)
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) * (1 + R(-.25, .35))); if (y > a.h / 2 - .01) p.setY(i, y + Math.abs(Math.sin(x * 2.7 + 1.3)) * .9 + R(0, .35)); else if (y > -a.h / 2 + .01) p.setX(i, x + R(-.1, .1)); }
    g.computeVertexNormals(); }
  if (a.mat !== 'stone' && a.mat !== 'ice' && a.mat !== 'sea') g.translate(0, a.h / 2, 0);
  const m = new THREE.Mesh(g, a.mat === 'stone' ? BASALT : a.mat === 'sea' ? (SEAWALLMAT || (SEAWALLMAT = tsunamiMat())) : wallMat[a.mat]);
  m.castShadow = a.mat !== 'air'; m.receiveShadow = true;
  const p = origin.clone().addScaledVector(flat, 2.3).setY(0);
  const yaw = Math.atan2(flat.x, flat.z);
  m.position.copy(p).setY(-a.h); m.rotation.y = yaw; scene.add(m);
  walls.push({ m, p, yaw, w: a.w, h: a.h, d: a.d2, team: o.team, o, life: a.life, t: 0, mat: a.mat, reflect: !!a.reflect });
  for (let i = 0; i < 16; i++) burst(p.clone().add(new V3(Math.cos(yaw) * R(-a.w / 2, a.w / 2), .3, -Math.sin(yaw) * R(-a.w / 2, a.w / 2))), a.mat === 'stone' ? 'rock' : a.mat, 2);

}
