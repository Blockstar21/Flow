// Fire, rebuilt on a realistic body (trial). The body and outfit come from tools/fire/bake.mjs (MakeHuman CC0 base body);
// the moves are motion capture from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), retargeted by tools/fire/mocap.mjs.
(function () {
  const FIRE = window.FIRE = { ready: false, geo: null, lite: null, rig: null, bones: null, clips: {} };
  const TY = { f32: Float32Array, i8: Int8Array, i16: Int16Array, u8: Uint8Array, u16: Uint16Array, u32: Uint32Array };
  const str = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return s; };
  function parse(buf) { const dv = new DataView(buf), hl = dv.getUint32(0, true), head = JSON.parse(str(new Uint8Array(buf, 4, hl))), base = 4 + hl, g = new THREE.BufferGeometry(), a = {};
    for (const k in head.attrs) { const [off, len, t, s] = head.attrs[k]; a[k] = [new TY[t](buf, base + off, len), s]; }
    g.setAttribute('position', new THREE.BufferAttribute(a.position[0], 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.normal[0], 3, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(a.skinIndex[0], 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(a.skinWeight[0], 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(a.color[0], 4, true)); g.setIndex(new THREE.BufferAttribute(a.index[0], 1));
    if (a.mBlink) { const f = x => new THREE.BufferAttribute(Float32Array.from(x, v => v / 1000), 3); g.morphAttributes.position = [f(a.mBlink[0]), f(a.mBrows[0])]; g.morphTargetsRelative = true; }
    for (const [n, s, c] of head.groups) g.userData[n] = [s, c]; g.userData.rig = head.rig;
    g.computeBoundingSphere(); return { g, head }; }
  FIRE.load = function (base = '', lite = false) { if (FIRE._p) return FIRE._p; FIRE.lite = lite; return FIRE._p = Promise.all([fetch(base + (lite ? 'fire/fire-lite.bin?v=10' : 'fire/fire.bin?v=10')).then(r => r.arrayBuffer()), fetch(base + 'fire/moves.json?v=4').then(r => r.ok ? r.json() : null).catch(() => null)]).then(([b, mv]) => { const { g, head } = parse(b); FIRE.geo = g; FIRE.rig = head.rig; FIRE.bones = head.bones; if (mv) FIRE.moves = mv; FIRE.ready = true; return FIRE; }); };
  // the other fighters' bodies and outfits (tools/fire/specs.mjs), loaded in the background; a fighter whose body hasn't arrived yet plays as the classic one
  FIRE.bodies = {}; FIRE.loadBody = function (el, base = '', lite = FIRE.lite) { if (FIRE.bodies[el]) return Promise.resolve(FIRE.bodies[el]); FIRE._bp = FIRE._bp || {}; if (FIRE._bp[el]) return FIRE._bp[el];
    return FIRE._bp[el] = fetch(base + 'fire/body-' + el + (lite ? '-lite' : '') + '.bin?v=12').then(r => { if (!r.ok) throw new Error('no body ' + el); return r.arrayBuffer(); }).then(b => (FIRE.bodies[el] = parse(b).g)).catch(e => { console.warn('body', el, e); return null; }); };
  // each fighter's own colours and surfaces on the shared body (cloth tint, trim metal, cape or hood, glowing veins, armour plate, hair, leather, trousers, boots, skin)
  FIRE.LOOK = {
    fire: { plate: 0x8a6a60, plateK: 1.6, sash: 0xb01e10, accent: 0xff7a1e, hair: 0x2a1a14 },
    water: { plateK: 3.2, tint: 0x1c5a86, trim: 0xc9d7df, sash: 0x174f7a, vein: 0x6fe6ff, veinK: .5, plate: 0xd6e8f0, plateW: 0xffffff, plateR: .32, plateM: .6, hair: 0x141216, leather: 0x3c4856, trouser: 0x27313c, boot: 0x3a3632, skin: 0xd8ac94, accent: 0xdce8ee, eye: 0x2e2a2a, metal: .85, rough: .3, rim: 0x5cc8ff },
    earth: { plateK: 2.7, plateWear: .25, accent: 0x8a6a34, eye: 0x3a2414, tint: 0x33581f, trim: 0x8a6a3a, sash: 0x5a3e24, vein: 0xff9a3a, veinK: .3, plate: 0x8c7c68, plateW: 0xcdbda2, plateR: .96, plateM: 0, hair: 0x2a1a12, leather: 0x6a4a30, trouser: 0x4a3826, boot: 0x4a3020, skin: 0x5a382a, metal: .3, rough: .6, rim: 0xe0a050 },
    air: { plateK: 3.2, plateR: .5, plateM: .15, tint: 0xd8802a, trim: 0xc9a45a, sash: 0x5e6872, accent: 0x2f5aa0, eye: 0x2a3440, vein: 0xfff2d0, veinK: 0, plate: 0xf2ece0, hair: 0x2a2018, leather: 0x8a6a48, trouser: 0xcbc1ae, boot: 0x6a5038, skin: 0xb08664, metal: .7, rough: .35, rim: 0xdfe9ff },
    zeus: { tint: 0x1f3a8a, trim: 0xe2b84a, sash: 0x4e525a, accent: 0xd8b048, vein: 0xbfe8ff, veinK: .25, plate: 0xe8c060, plateK: 4, plateR: .3, plateM: .85, plateWear: .5, hair: 0xe6e2da, skin: 0xc89878, eye: 0x2e3e4c, leather: 0x6a4a2a, trouser: 0x1c2c6a, boot: 0x4a3420, metal: .9, rough: .25, rim: 0xffe680 },
    poseidon: { tint: 0x1f6f68, trim: 0xb8924a, sash: 0x125a58, accent: 0xc9a45a, vein: 0x5cffe0, veinK: .4, plate: 0x3aa89a, plateK: 2.6, plateR: .35, plateM: .7, plateWear: .6, hair: 0x1a1410, skin: 0x8a5a44, eye: 0x2a3a30, leather: 0x3a3026, trouser: 0x17403e, boot: 0x2e2620, metal: .85, rough: .3, rim: 0x2ad0c0 },
    metal: { tint: 0x2a2e34, trim: 0xc8ced6, sash: 0x3a3f48, accent: 0x9aa4ae, vein: 0xffffff, veinK: 0, plate: 0xe6ecf2, plateK: 4.5, plateR: .18, plateM: .95, plateWear: .4, hair: 0x2a2420, skin: 0xb08a70, eye: 0x3a3a3a, leather: 0x2a2622, trouser: 0x2a2c30, boot: 0x24262a, metal: .95, rough: .2, rim: 0xdfe5ec },
    plant: { tint: 0x3f6a2a, trim: 0x7a9a3a, sash: 0x2f4a1e, accent: 0xb07a2a, vein: 0x9aff5a, veinK: .3, plate: 0x6a4a2e, plateK: 2.2, plateR: .9, plateM: 0, plateWear: .8, hair: 0x5a2414, skin: 0x6a4230, eye: 0x2a3a1e, leather: 0x5a4028, trouser: 0x3a4a26, boot: 0x3a2a1a, metal: .6, rough: .45, rim: 0x7cff6a },
    shadow: { tint: 0x24183a, trim: 0x5a4a7a, sash: 0x3a1a6a, accent: 0x6a3ab0, vein: 0xa060ff, veinK: .7, plate: 0x2a2436, plateK: 1.6, plateR: .4, plateM: .6, plateWear: .5, hair: 0x0a0808, skin: 0x8a6a5a, eye: 0x5a3a8a, leather: 0x1e1a24, trouser: 0x1a1622, boot: 0x141218, metal: .7, rough: .35, rim: 0x9a60ff },
    light: { tint: 0xf2ecdc, trim: 0xf0c860, sash: 0xa88438, accent: 0xe0b040, vein: 0xfff0b0, veinK: .3, plate: 0xf0cc70, plateK: 4, plateR: .25, plateM: .9, plateWear: .5, hair: 0xd8b070, skin: 0xe2b69c, eye: 0x2e3e5a, leather: 0x8a6a3a, trouser: 0xe8dcc0, boot: 0x8a6a40, metal: .9, rough: .25, rim: 0xffe890 },
    sand: { tint: 0xc8883a, trim: 0xb8873e, sash: 0xd8c08a, accent: 0x8a3a1e, vein: 0xffb040, veinK: .2, plate: 0xb8873e, plateK: 2.8, plateR: .5, plateM: .6, plateWear: .6, hair: 0x1a1410, skin: 0x8a5c40, eye: 0x3a2a1a, leather: 0x7a5434, trouser: 0x8a6a44, boot: 0x5a3a22, metal: .8, rough: .35, rim: 0xffc060 },
    thor: { tint: 0x3a4658, trim: 0xb8924a, sash: 0x8a1a16, accent: 0xc9a45a, vein: 0x9ad8ff, veinK: .3, plate: 0xb4bcc6, plateK: 3.8, plateR: .3, plateM: .9, plateWear: .5, hair: 0xb87a3a, skin: 0xd0a080, eye: 0x3a5a7a, leather: 0x4a3426, trouser: 0x2a3240, boot: 0x3a2a1e, metal: .9, rough: .3, rim: 0x9ad8ff },
  };
  // surfaces: one material, the kind of surface read from the colour's fourth channel
  FIRE.material = function (o = {}) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: 0 });
    const L = (h) => new THREE.Color(h).convertSRGBToLinear(); const U = { tint: { value: L(o.tint || 0x5c1410) }, trim: { value: L(o.trim || 0x7a5428) }, sashC: { value: L(o.sash || 0x2a0c0a) }, veinC: { value: L(o.vein || 0xff6a12).multiplyScalar(1.6) }, glowC: { value: L(o.glow || 0x000000).multiplyScalar(o.glowI || 0) }, metalK: { value: o.metal ?? .85 }, roughK: { value: o.rough ?? .34 }, skinC: { value: L(o.skin || 0x8c6656) }, rimC: { value: new THREE.Color(o.rim || 0xff6a20) }, rimK: o.rimK || { value: .45 }, glowK: o.glowK || { value: 0 }, t: o.t || { value: 0 } };
    const C3 = (h, d) => L(h ?? d); Object.assign(U, { plateC: { value: C3(o.plate, 0x6a6460).multiplyScalar(o.plateK ?? 1) }, plateW: { value: C3(o.plateW, 0xe8ded2) }, plateR: { value: o.plateR ?? .86 }, plateM: { value: o.plateM ?? .1 }, veinK: { value: o.veinK ?? 1 }, plateWear: { value: o.plateWear ?? 1 }, accentC: { value: C3(o.accent, 0x2a3a6a) }, eyeC: { value: C3(o.eye, 0x5a3a22) }, hairC: { value: C3(o.hair, 0x3a2a24) }, leatherC: { value: C3(o.leather, 0x6b5240) }, trouserC: { value: C3(o.trouser, 0x4a4038) }, bootC: { value: C3(o.boot, 0x5a4634) } });
    U.capeOff = { value: new THREE.Vector3() }; U.capeW = { value: new THREE.Vector3() }; U.capeT = { value: 0 };
    U.uSunW = { value: o.sunW || new THREE.Vector3(0, 1, 0) }; U.uSunC = { value: o.sunC || new THREE.Color(1, 1, 1) }; U.uFillC = { value: o.fillC || new THREE.Color(.5, .5, .5) };
    m.userData.U = U;
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute vec4 color4;\nvarying vec3 vBP; varying float vMat; varying vec3 vVC; uniform vec3 capeOff, capeW; uniform float capeT;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vBP = position * .01; vMat = floor(color.a * 255. / 16. + .02); vVC = color.rgb;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\n { float hg = clamp((color.a * 255. - floor(color.a * 255. / 16. + .02) * 16.) / 15., 0., 1.); if (hg > 0.) transformed += capeOff * hg * hg + capeW * sin(capeT * 8.5 + hg * 5. + position.x * .06) * hg; }'); /* a cape's lower points swing with the body's motion and ripple as it moves (the hang is kept in the low bits of the surface id) */
      sh.fragmentShader = 'uniform vec3 uSunW, uSunC, uFillC, plateC, plateW, hairC, leatherC, trouserC, bootC; uniform float plateR, plateM, veinK, plateWear; uniform vec3 accentC, eyeC; uniform vec3 tint, trim, sashC, glowC, skinC, rimC, veinC; uniform float rimK, glowK, t, metalK, roughK; varying vec3 vBP; varying float vMat; varying vec3 vVC;\n' +
        'float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}\nvec3 h33(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}\nfloat crack(vec3 p){vec3 i=floor(p),f=fract(p);float d1=8.,d2=8.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z));vec3 o=h33(i+g);float d=length(g+o-f);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return d2-d1;}\n\nfloat n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' +
        sh.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
  float mid = vMat; vec3 base = vVC; float rough = .6, metal = 0., hh = 0., bk = 0., vein = 0.;
  vec3 q = vBP; float fn = n3(q * 60.) * .5 + n3(q * 160.) * .3 + n3(q * 9.) * .2;
  float fold = n3(q * vec3(26., 26., 5.)) * .6 + n3(q * vec3(55., 55., 14.)) * .4;
  if (mid < .5) { float bl = n3(q * 21.), pr = n3(q * 900.); base *= skinC * (.9 + .12 * fn) * mix(vec3(.96, 1., 1.03), vec3(1.06, .93, .9), smoothstep(.35, .75, bl)) * (.94 + .1 * pr); rough = .56 - .14 * n3(q * 40.) + .08 * pr; hh = pr * .55 + n3(q * 2400.) * .25 + n3(q * 160.) * .35; bk = .065; }
  else if (mid < 1.5) { base *= tint * (.62 + .5 * fold) * (.92 + .1 * n3(q * 300.)); rough = .9; hh = fold * 1.6 + (sin(q.x * 1100.) * sin(q.z * 1100.) + sin(q.y * 1100.)) * .025 + n3(q * 120.) * .25; bk = .8; }
  else if (mid < 2.5) { base *= tint * .32 * (.8 + .4 * fold); rough = .92; hh = fold; bk = .6; }
  else if (mid < 3.5) { { float cr = crack(q * vec3(22., 22., 9.)); float ln = (1. - smoothstep(.02, .07, cr)) * smoothstep(.4, .6, n3(q * 9.)); vein = ln * vVC.g * veinK; base = vec3(1. - .6 * vein); } base *= leatherC * vec3(0.4081, 0.4267, 0.4681) * (.75 + .45 * fn); rough = .5 - .16 * n3(q * 90.); hh = n3(q * 420.) * .5 + n3(q * vec3(70., 70., 24.)) * .8; bk = .8; }
  else if (mid < 4.5) { float kf = n3(q * vec3(22., 22., 75.)); base *= trouserC * vec3(0.4965, 0.5266, 0.5563) * (.7 + .5 * kf) * (.9 + .15 * n3(q * 400.)); rough = .94; hh = kf * 1.4 + n3(q * 500.) * .2; bk = .9; }
  else if (mid < 5.5) { float pat = n3(q * 34.); base *= trim * (.6 + .5 * fn) * mix(vec3(1.), vec3(.55, .7, .55), smoothstep(.62, .8, pat) * .6); rough = roughK + .2 * n3(q * 70.) + .25 * smoothstep(.62, .8, pat); metal = metalK; hh = n3(q * 130.) * .7 + n3(q * 30.) * .3; bk = .5; }
  else if (mid < 6.5) { float ir = step(dot(vVC, vec3(.33)), .3); base = mix(base, eyeC * 2.4 * (.55 + 2.2 * dot(vVC, vec3(.33))), ir * step(.03, dot(vVC, vec3(.33)))); rough = .04; hh = 0.; }
  else if (mid < 7.5) { base *= bootC * vec3(0.3912, 0.4245, 0.5242) * (.75 + .4 * fn); rough = .45 - .12 * n3(q * 80.); hh = n3(q * 380.) * .4 + n3(q * vec3(40., 40., 90.)) * .9; bk = .8; }
  else if (mid < 8.5) { base *= sashC * (.7 + .4 * fold); rough = .85; hh = fold * 1.2; bk = .9; }
  else if (mid < 9.5) { float st = n3(q * vec3(1400., 24., 1400.)) * .6 + n3(q * vec3(3200., 60., 3200.)) * .4, cl = n3(q * vec3(90., 14., 90.)); base = hairC * vec3(0.6618, 0.6910, 0.6802) * (.55 + .9 * st) * (.55 + .9 * cl) + vec3(.03, .006, 0.) * smoothstep(.6, .9, st); base = mix(skinC * vec3(.42, .36, .33), base, smoothstep(.05, .8, vVC.r + (st - .5) * .5)); rough = .42 + .3 * (1. - st); hh = st * 1.2 + cl * .5; bk = .5; }
  else if (mid < 10.5) { float sc = n3(q * vec3(240., 240., 26.)), wear = (n3(q * 16.) * .6 + n3(q * 47.) * .4 - .5) * plateWear + .5; float scr = smoothstep(.8, .95, n3(q * vec3(900., 900., 40.))) * smoothstep(.45, .7, wear); base = mix(plateC * vec3(0.1943, 0.2040, 0.2394), plateC * vec3(0.5898, 0.6121, 0.5984), smoothstep(.58, .78, wear)) * (.9 + .2 * fn) + plateW * vec3(0.1115, 0.1164, 0.1241) * scr;
    float cr = crack(q * 11.), ln = (1. - smoothstep(.015, .06, cr)) * smoothstep(.3, .55, n3(q * 7. + vec3(0., 0., 1.7))); vein = ln * vVC.r * veinK;
    base *= 1. - .75 * vein; rough = plateR + .1 * wear + .04 * sc; metal = plateM; base *= .7; hh = n3(q * 95.) * .35 + sc * .25 - vein * .8 + (1. - plateWear) * (n3(q * 60.) * .6 + n3(q * 180.) * .4); bk = .55; }
  else { base *= accentC * (.66 + .45 * fold) * (.92 + .1 * n3(q * 300.)); rough = .8; hh = fold * 1.3 + (sin(q.x * 1100.) * sin(q.z * 1100.) + sin(q.y * 1100.)) * .02; bk = .8; }
  diffuseColor.rgb = base;`)
          .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  if (bk > 0.) { vec2 dH = vec2(dFdx(hh), dFdy(hh)) * .004 * bk; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }`)
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float rf = 1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += rimC * pow(rf, 3.) * rimK * .5;
    vec3 Ls = normalize((viewMatrix * vec4(uSunW, 0.)).xyz), Vv = normalize(vViewPosition); float nl = dot(normal, Ls), wrap = clamp((nl + .55) / 1.55, 0., 1.) - clamp(nl, 0., 1.), back = pow(clamp(-dot(Vv, Ls), 0., 1.), 3.) * pow(rf, 1.4), sk = mid < .5 ? 1. : 0.;
    totalEmissiveRadiance += uSunC * diffuseColor.rgb * mix(vec3(.9, .85, .8), vec3(1., .42, .28), sk) * (wrap * .22 + back * .55) * (.4 + .6 * sk);
    float into = smoothstep(-.1, .75, -Ls.z), facing = clamp(normal.z * .7 + .3, 0., 1.), shade = 1. - clamp(nl, 0., 1.); float fK = mid > 9.5 && mid < 10.5 ? .3 : mid < .5 ? .8 : 1.; totalEmissiveRadiance += diffuseColor.rgb * (uFillC * .7 + vec3(.34)) * into * facing * shade * 1.7 * fK; totalEmissiveRadiance += diffuseColor.rgb * vec3(.55, .48, .42) * pow(facing, 1.5) * shade * (.35 + .65 * into) * fK;
    if (mid > 5.5 && mid < 6.5) totalEmissiveRadiance += vVC * vec3(.9, .5, .15) * step(.3, vVC.r) * step(vVC.r, .6) * .25;
    totalEmissiveRadiance += diffuseColor.rgb * (.05 + (uFillC * .3 + vec3(.1)) * (.4 + .6 * into)) * fK; if (mid > .5 && mid < 2.5) totalEmissiveRadiance += glowC * (.25 + .75 * smoothstep(.55, .9, n3(vBP * 22. + vec3(0., 0., t * .3))));
    totalEmissiveRadiance += veinC * vein * (.75 + .35 * sin(t * 2.3 + vBP.z * 18. + vBP.x * 9.)) ;
    if (mid > 1.5 && mid < 2.5) totalEmissiveRadiance += vec3(.5, .14, .03) * .05; }`);
    };
    m.customProgramCacheKey = () => 'firebody'; return m; };
  // Fire's clone of the game skeleton gets its own bone lengths and is bound to the new body
  FIRE.build = function (root, o = {}) { const mesh0 = []; root.traverse(o => { if (o.isSkinnedMesh) mesh0.push(o); }); const sk0 = mesh0[0].skeleton, byName = {}; sk0.bones.forEach(b => byName[b.name.replace('mixamorig', '').replace(':', '')] = b);
    root.traverse(o => { if (o.isBone) byName[o.name.replace('mixamorig', '').replace(':', '')] = o; });
    const bones = FIRE.bones.map(n => byName[n]), rest = bones.map(b => b.quaternion.clone());
    const RIG = (o.geo && o.geo.userData.rig) || FIRE.rig; FIRE.bones.forEach((n, i) => { const r = RIG[n]; bones[i].position.fromArray(r.p); bones[i].quaternion.fromArray(r.qb); });
    const geo = o.geo || FIRE.geo, mat = FIRE.material(o), m = new THREE.SkinnedMesh(geo, mat); m.name = 'fireBody'; if (geo.morphAttributes.position) m.morphTargetInfluences = [0, 0]; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    mesh0[0].parent.add(m); m.position.copy(mesh0[0].position); m.quaternion.copy(mesh0[0].quaternion); m.scale.copy(mesh0[0].scale);
    root.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones), m.matrixWorld);
    bones.forEach((b, i) => b.quaternion.copy(rest[i]));
    for (const o of mesh0) { o.visible = false; o.parent.remove(o); }
    return { mesh: m, mat }; };
  // the captured moves as clips the game's mixer can play: each bone's turn, and the hips (W metres to the Character node's centimetres, Z up)
  FIRE.clips = function (root) { const by = {}; root.traverse(o => { if (o.isBone) by[o.name.replace('mixamorig', '').replace(':', '')] = o; }); const M = FIRE.moves, out = {};
    for (const [k, c] of Object.entries(M.clips)) { const F = c.loop ? [...c.frames, c.frames[0]] : c.frames, n = F.length, times = new Float32Array(n).map((_, i) => i / M.fps), tracks = [];
      M.order.forEach((bn, j) => { if (c.upper && !/Spine|Neck|Head|Shoulder|Arm|Hand$/.test(bn)) return; const v = new Float32Array(n * 4); F.forEach((f, i) => { for (let a = 0; a < 4; a++) v[i * 4 + a] = f[3 + j * 4 + a]; }); tracks.push(new THREE.QuaternionKeyframeTrack(by[bn].name + '.quaternion', times, v)); });
      const LL = o => o ? Math.hypot(o.position.x, o.position.y, o.position.z) : 0, RF = FIRE.rig, LR = n => RF && RF[n] ? Math.hypot(...RF[n].p) : 0, kLeg = (LR('LeftLeg') + LR('LeftFoot')) > 0 && by.LeftLeg ? (LL(by.LeftLeg) + LL(by.LeftFoot)) / (LR('LeftLeg') + LR('LeftFoot')) : 1; /* the moves were captured on Fire's legs: a fighter with longer or shorter legs carries the hips higher or lower, and strides further or shorter, in the same proportion, so the feet stay on the ground */
      const hp = new Float32Array(n * 3); F.forEach((f, i) => { hp[i * 3] = f[0] * 100 * kLeg; hp[i * 3 + 1] = -f[2] * 100 * kLeg; hp[i * 3 + 2] = f[1] * 100 * kLeg; }); if (!c.upper) tracks.push(new THREE.VectorKeyframeTrack(by.Hips.name + '.position', times, hp));
      out[k] = new THREE.AnimationClip('fire_' + k, (n - 1) / M.fps, tracks); out[k].mark = c.mark; out[k].loop = c.loop; }
    return out; };
})();
