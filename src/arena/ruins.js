// Permanent ruins and walls that rise and sink
// ---------- Arena obstacles: permanent ruins + walls that rise and sink on a timer (same schedule on every device) ----------
const ARENA_PERM = [[-15, 0, 0, 6, 3.4], [15, 0, 0, 6, 3.4], [-31, 15, .6, 5, 3], [31, -15, .6, 5, 3]];
const ARENA_SHIFT = [[0, 9, 0, 0], [0, -9, 0, 7], [-24, 8, 1.2, 3.5], [24, -8, 1.2, 10.5], [-37, -12, .4, 7], [37, 12, .4, 0]];
const ruinMat = new THREE.MeshStandardMaterial({ color: 0xa8957a, roughness: .9, flatShading: true });
// ruins and walls: world-space masonry (no stretched texture on any side), darker at the foot, worn lighter edges on top
function triplanar(mat, tex, sc) {
  mat.map = tex; mat.bumpMap = tex; mat.bumpScale = .25;
  mat.onBeforeCompile = sh => {
    sh.uniforms.tpS = { value: sc };
    sh.vertexShader = 'varying vec3 vTW;varying vec3 vTN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vTW = (modelMatrix * vec4(transformed, 1.)).xyz; vTN = normalize(mat3(modelMatrix) * objectNormal);');
    const tp = 'vec3 tw = abs(normalize(vTN)); tw = pow(tw, vec3(4.)); tw /= (tw.x + tw.y + tw.z); vec2 uX = vTW.zy * tpS, uY = vTW.xz * tpS, uZ = vTW.xy * tpS;';
    sh.fragmentShader = 'uniform float tpS;varying vec3 vTW;varying vec3 vTN;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `${tp} vec4 tc = texture2D(map, uX) * tw.x + texture2D(map, uY) * tw.y + texture2D(map, uZ) * tw.z; diffuseColor *= tc; diffuseColor.rgb *= mix(.7, 1., smoothstep(0., 1.2, vTW.y));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= .25 + 1.6 * smoothstep(.42, .12, dot(tc.rgb, vec3(.333)));\n  totalEmissiveRadiance += diffuseColor.rgb * .085;')
      .replace('#include <bumpmap_pars_fragment>', '#include <bumpmap_pars_fragment>\nfloat tpH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat tpN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(tpH(i),tpH(i+vec3(1,0,0)),f.x),mix(tpH(i+vec3(0,1,0)),tpH(i+vec3(1,1,0)),f.x),f.y),mix(mix(tpH(i+vec3(0,0,1)),tpH(i+vec3(1,0,1)),f.x),mix(tpH(i+vec3(0,1,1)),tpH(i+vec3(1,1,1)),f.x),f.y),f.z);}')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor * (1.22 - .5 * dot(tc.rgb, vec3(.333))), .04, 1.);')
      .replace('diffuseColor.rgb *= mix(.7, 1., smoothstep(0., 1.2, vTW.y));', 'diffuseColor.rgb *= mix(.7, 1., smoothstep(0., 1.2, vTW.y)); { float pn = tpN(vTW * .45) * .65 + tpN(vTW * 1.7) * .35; diffuseColor.rgb *= .86 + .28 * pn; }');
    if (tpNrm && !GFX_LITE()) { sh.uniforms.tpNm = { value: tpNrm }; sh.fragmentShader = 'uniform sampler2D tpNm;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 Nw = normalize(vTN); vec3 nX = texture2D(tpNm, uX).xyz * 2. - 1., nY = texture2D(tpNm, uY).xyz * 2. - 1., nZ = texture2D(tpNm, uZ).xyz * 2. - 1.; nX.xy *= .9; nY.xy *= .9; nZ.xy *= .9;
    vec3 wX = vec3(nX.xy + Nw.zy, Nw.x).zyx, wY = vec3(nY.xy + Nw.xz, Nw.y).xzy, wZ = vec3(nZ.xy + Nw.xy, Nw.z); vec3 wN = normalize(wX * tw.x + wY * tw.y + wZ * tw.z);
    normal = normalize((viewMatrix * vec4(wN, 0.)).xyz); }`); }
  };
  const tpNrm = nrmFrom(tex, 3.2);
  mat.customProgramCacheKey = () => 'triplanar' + (tpNrm && !GFX_LITE() ? 'N' : '');
  mat.flatShading = false; mat.needsUpdate = true;
  return mat;
}
const STONE_T = (() => { try { const t = stoneTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; } catch (e) { return null; } })();
const RUINTEX = {};
function ruinTexFor(k) {
  const kind = k === 'metal' ? 'metal' : (k === 'air' || k === 'light' || k === 'zeus' || k === 'olympus' || k === 'sea') ? 'air' : 'stone';
  if (!RUINTEX[kind]) { try { RUINTEX[kind] = kind === 'stone' ? STONE_T : FLOORS[kind]().map; RUINTEX[kind].wrapS = RUINTEX[kind].wrapT = THREE.RepeatWrapping; } catch (e) { RUINTEX[kind] = STONE_T; } }
  return RUINTEX[kind];
}
const stoneUp = m => { if (STONE_T) { triplanar(m, STONE_T, .32); m.bumpMap = null; m.envMapIntensity = 1.4; } return m; };
stoneUp(ruinMat); stoneUp(wallMat.stone);
const runeMat = new THREE.MeshStandardMaterial({ color: 0x6a5a48, roughness: .7, emissive: 0xffb050, emissiveIntensity: .0, flatShading: true });
let roundClock = 0;
// cover walls are built stone by stone: courses of cut blocks with mortar gaps, chipped faces, a wider plinth and a ruined, uneven top course
const WALLMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true, envMapIntensity: .8 });
function masonryGeo(w, h, d) {
  const P = [], N = [], U = [], C = [], I = []; let base = 0; const col = new THREE.Color();
  const add = (bw, bh, bd, cx, cy, cz, ry, shade) => {
    const g = new THREE.BoxGeometry(bw, bh, bd, 2, 2, 2);
    { const q0 = g.attributes.position, hw = bw / 2, hh = bh / 2, hd = bd / 2, b = Math.min(.07, hh * .3); for (let i = 0; i < q0.count; i++) { let X = q0.getX(i), Y = q0.getY(i), Z = q0.getZ(i); const ex = Math.abs(X) > hw - 1e-3, ey = Math.abs(Y) > hh - 1e-3, ez = Math.abs(Z) > hd - 1e-3, n = ex + ey + ez; if (n >= 2) { const k = n === 3 ? 1 : .75; if (ex) X -= Math.sign(X) * b * k; if (ey) Y -= Math.sign(Y) * b * k; if (ez) Z -= Math.sign(Z) * b * k; q0.setXYZ(i, X, Y, Z); } } }
    if (ry) g.rotateY(ry); g.translate(cx, cy, cz);
    const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), k = .035; q.setXYZ(i, X + noise(Y * 9 + Z * 4, X * 9) * k, Y + noise(X * 7, Z * 7 + Y) * k * .8, Z + noise(X * 8 + Y * 3, Y * 8) * k * 1.4); }
    const pa = q.array, ua = g.attributes.uv.array, ia = g.index.array; for (let i = 0; i < pa.length; i++) P.push(pa[i]); for (let i = 0; i < ua.length; i++) U.push(ua[i]);
    for (let i = 0; i < q.count; i++) { const yy = q.getY(i); col.setRGB(shade, shade * .98, shade * .94).multiplyScalar(.78 + .22 * Math.min(1, yy / 1.2)); C.push(col.r, col.g, col.b); }
    for (let i = 0; i < ia.length; i++) I.push(ia[i] + base); base += q.count;
  };
  add(w + .34, .26, d + .34, 0, .13, 0, 0, .6);
  const rows = Math.max(2, Math.round((h - .26) / .62)), rh = (h - .26) / rows;
  for (let r = 0; r < rows; r++) {
    const top = r === rows - 1; let x = -w / 2 + (r % 2 ? R(.2, .5) : 0) - (r % 2 ? .5 : 0); if (x < -w / 2) x = -w / 2;
    let first = true; while (x < w / 2 - .05) {
      let len = Math.min(R(.75, 1.5), w / 2 - x); if (w / 2 - x - len < .4) len = w / 2 - x;
      const bh = top ? rh * R(.35, 1) : rh, edge = first || x + len >= w / 2 - .01;
      if (!(top && edge && Math.random() < .45)) add(len - .06, bh - .05, d - R(0, .14), x + len / 2, .26 + r * rh + bh / 2, R(-.05, .05), R(-.025, .025), R(.66, .92));
      x += len; first = false;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function arenaWall(x, z, yaw, w, h, d, mat) {
  const g = masonryGeo(w, h, d);
  if (mat === ruinMat) { mat = WALLMAT; WALLMAT.color.copy(ruinMat.color); }
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.position.set(x, 0, z); m.rotation.y = yaw; scene.add(m);
  return { m, p: new V3(x, 0, z), yaw, w, h, H: h, d, team: -1, o: null, life: Infinity, t: 0, mat: 'stone', reflect: false, arena: true };
}
