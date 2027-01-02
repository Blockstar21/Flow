// Painted suits and the glow around each fighter
// Body parts come from each vertex's main bone: suit, chest, shoulders, sleeves, bracers, gloves, hips, thighs, shins, boots, head
const HREG = (() => { const r = new Array(49).fill(0); r[0] = 6; r[1] = r[2] = r[4] = 0; r[3] = 1; r[5] = 10; r[6] = r[23] = 2; r[7] = r[24] = 3; r[8] = r[25] = 4; for (let j = 9; j <= 22; j++) r[j] = 5; for (let j = 26; j <= 40; j++) r[j] = 5; r[41] = r[45] = 7; r[42] = r[46] = 8; r[43] = r[44] = r[47] = r[48] = 9; return r; })();
// palette per element: P main, S second, D dark, T trim (metal accents), and how metallic the armor reads
const HPAL = {
  earth: { P: 0x7b5a3c, S: 0x55703c, D: 0x2f251d, T: 0xc9a25a, am: .35 },
  fire: { P: 0x9a2414, S: 0x2b1f1c, D: 0x171113, T: 0xe8a33a, am: .55 },
  air: { P: 0xece5d4, S: 0xe88a24, D: 0x5d4b38, T: 0x8fd3ff, am: .1 },
  water: { P: 0x1f5294, S: 0x2aa3b6, D: 0x131f2e, T: 0xd4ecf6, am: .5 },
  metal: { P: 0x8b96a3, S: 0x3a4250, D: 0x1b1f25, T: 0xe0e8ef, am: .95 },
  plant: { P: 0x3f8a3c, S: 0x8a6a3a, D: 0x223220, T: 0xbfdc6a, am: .15 },
  shadow: { P: 0x2c2340, S: 0x16131e, D: 0x0b0a0f, T: 0x9a6aff, am: .45 },
  light: { P: 0xf4ecd8, S: 0xd9b25a, D: 0x6a5a40, T: 0xfff1b8, am: .7 },
  sand: { P: 0xd7ae74, S: 0x9b5c32, D: 0x4b3321, T: 0x3aa8a0, am: .3 },
  zeus: { P: 0xf2ede2, S: 0x34478c, D: 0x262838, T: 0xe8c14a, am: .85 },
  poseidon: { P: 0x14807c, S: 0x0f3b5c, D: 0x0a1a22, T: 0xe8c66a, am: .8 }
};
function heroPalette(el, teamCol, SK) {
  const H = (SK && SK.pal && SK.el === el && SK.pal) || HPAL[el] || HPAL[ELS[el] && ELS[el].type] || HPAL.air, C3 = h => new THREE.Color(h).convertSRGBToLinear();
  let P = C3(H.P), S = C3(H.S), D = C3(H.D), T = C3(H.T), am = H.am;
  const team = C3(teamCol);
  if (SK && SK.col !== undefined && !SK.pal) { const k = C3(SK.col); P = k.clone(); S = k.clone().multiplyScalar(.72); if (SK.metal !== undefined && SK.metal > .5) { T = k.clone(); am = 1; } }
  // order: suit, chest, shoulders, sleeves, bracers, gloves, hips, thighs, shins, boots, head
  const col = [S, P, team.clone().lerp(T, .18), S, T, D, D.clone().lerp(T, .25), P.clone().multiplyScalar(.82), S.clone().multiplyScalar(.9), D, P];
  const rough = SK && SK.rough !== undefined ? SK.rough : null, metal = SK && SK.metal !== undefined ? SK.metal : null;
  const rm = [[.78, .05], [.42, am * .8], [.38, Math.max(.35, am)], [.8, .05], [.32, Math.max(.6, am)], [.6, .1], [.55, .3], [.82, .05], [.5, am * .6], [.55, .15], [.4, am * .7]]
    .map(([r, m]) => new THREE.Vector2(rough !== null ? rough * .6 + r * .4 : r, metal !== null ? Math.max(m, metal * .9) : m));
  return { col, rm };
}
function heroMat(mat, el, teamCol, SK, rimC, rimK, glow) {
  const pal = heroPalette(el, teamCol, SK);
  mat.color.setRGB(1, 1, 1); mat.roughness = 1; mat.metalness = 1; mat.envMapIntensity = .85;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { rimC: { value: rimC }, rimK, uPal: { value: pal.col }, uRM: { value: pal.rm }, uGlow: glow, uSunW: { value: sunDir }, uSunC: { value: sun.color }, uFillC: { value: hemi.color } });
    sh.vertexShader = 'attribute float aReg;uniform vec3 uPal[11];uniform vec2 uRM[11];varying vec3 vPal;varying vec2 vRM;varying float vTrim;varying float vSkin;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  { int ri = int(aReg + .5); vPal = uPal[ri]; vRM = uRM[ri]; vTrim = (ri == 4 || ri == 2) ? 1. : 0.; vSkin = ri == 10 ? 1. : 0.; }');
    sh.fragmentShader = 'uniform vec3 rimC,uSunW,uSunC,uFillC;uniform float rimK,uGlow;varying vec3 vPal;varying vec2 vRM;varying float vTrim;varying float vSkin;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        vec4 texelColor = texture2D( map, vUv ); float tl = dot( texelColor.rgb, vec3( .299, .587, .114 ) );
        diffuseColor.rgb *= vPal * mix( 1., clamp( .55 + tl * 1.25, .55, 1.35 ), .55 );
      #else
        diffuseColor.rgb *= vPal;
      #endif`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float rf = 1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += rimC * (pow(rf, 2.6) * rimK + vTrim * uGlow * (.35 + .65 * pow(rf, 1.5)));\n    vec3 Ls = normalize((viewMatrix * vec4(uSunW, 0.)).xyz), Vv = normalize(vViewPosition); float nl = dot(normal, Ls), wrap = clamp((nl + .55) / 1.55, 0., 1.) - clamp(nl, 0., 1.), back = pow(clamp(-dot(Vv, Ls), 0., 1.), 3.) * pow(rf, 1.4), soft = (1. - vRM.y) * (.35 + .65 * vSkin);\n    totalEmissiveRadiance += uSunC * diffuseColor.rgb * mix(vec3(.9, .85, .8), vec3(1., .42, .28), vSkin) * (wrap * .22 + back * .55) * soft;\n    float into = smoothstep(-.1, .75, -Ls.z), facing = clamp(normal.z * .7 + .3, 0., 1.), shade = 1. - clamp(nl, 0., 1.); totalEmissiveRadiance += diffuseColor.rgb * (uFillC * .5 + vec3(.22)) * into * facing * shade * (.55 + .45 * (1. - vRM.y)) + rimC * pow(rf, 2.2) * into * rimK * .9 + uSunC * pow(rf, 3.) * into * .25; }'); // with the sun ahead of the camera, the side of a fighter facing the player is lit by a soft sky fill and a stronger rim, so they never turn into a dark outline // subsurface scattering: light bleeds softly past the shadow line and the edges of a fighter glow warm when the sun is behind them, strongest on skin
  };
  mat.customProgramCacheKey = () => 'hero';
  return mat;
}
function heroRegions(model) {
  model.scene.traverse(o => {
    if (!o.isSkinnedMesh || /visor/i.test(o.material.name) || o.geometry.attributes.aReg) return;
    const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, n = si.count, reg = new Float32Array(n), G = ['getX', 'getY', 'getZ', 'getW'];
    for (let i = 0; i < n; i++) { let bj = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw[G[k]](i); if (w > bw) { bw = w; bj = si[G[k]](i); } } reg[i] = HREG[bj] || 0; }
    o.geometry.setAttribute('aReg', new THREE.BufferAttribute(reg, 1));
  });
}
// a realistic flame: a soft tapering column of noise that scrolls upward, white-gold at the root through orange to deep red at the licking tips, drawn additively with soft edges (the realistic Fire's burning fists and shoulders)
const _rfGeo = {}, _rfMat = {};
function rfGeo(h, r) { const k = h + '_' + r; if (_rfGeo[k]) return _rfGeo[k]; const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(r * Math.pow(Math.sin(Math.min(1, t * 1.25 + .05) * Math.PI * .5), .7) * Math.pow(1 - t, .85), t * h)); } return _rfGeo[k] = new THREE.LatheGeometry(pts, 14); }
function rfMat(col, lite) { const k = (col ? col.getHexString() : 'fire') + (lite ? 'L' : ''); if (_rfMat[k]) return _rfMat[k]; const c = col ? col.clone() : new THREE.Color(1, .42, .1);
  const m = new THREE.ShaderMaterial({ uniforms: { t: GT, cA: { value: new THREE.Color(1.25, .62, .16) }, cB: { value: c.clone().multiplyScalar(.95) }, cC: { value: c.clone().multiplyScalar(.3).add(new THREE.Color(.05, 0, 0)) }, aK: { value: lite ? 1.35 : 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'varying vec3 vP; varying float vF; varying vec3 vO; uniform float t; void main(){ vP = position; vO = modelMatrix[3].xyz * 9.; vec3 p = position; float y = clamp(p.y / .3, 0., 1.); p.x += sin(t * 9. + p.y * 30. + vO.x) * .012 * y + sin(t * 4.3 + vO.z) * .02 * y * y; p.z += cos(t * 7.7 + p.y * 24.) * .012 * y; vec4 mv = modelViewMatrix * vec4(p, 1.); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vP; varying float vF; varying vec3 vO; uniform float t; uniform vec3 cA, cB, cC; uniform float aK; float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }\n void main(){ float y = clamp(vP.y / .3, 0., 1.); vec3 q = vec3(vP.x * 26., vP.y * 11. - t * 6.5, vP.z * 26.); q += vO; float n = n3(q) * .55 + n3(q * 2.1 + 3.) * .3 + n3(q * 4.3 + 7.) * .15; float fv = (n + (n3(q * 6.5 + 11.) - .5) * .4) * 1.5 - y * 1.35 + .02 - (1. - vF) * .5; float a = smoothstep(-.08, .55, fv) * smoothstep(0., .14, y + .04) * .75 * aK; if (a < .01) discard; vec3 c = mix(cC, cB, smoothstep(-.05, .45, fv)); c = mix(c, cA, smoothstep(.45, .95, fv) * (1. - smoothstep(.15, .55, y))); gl_FragColor = vec4(c * a, a); }' });
  return _rfMat[k] = m; }
const _rfPp = new V3(), _rfQq = new THREE.Quaternion(), _rfSs = new V3(), _rfVv = new V3();
