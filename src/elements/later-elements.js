// Everything Metal, Plant, Shadow, Light and Sand add to the shared lists
// ---------- Support for the new elements (shapes, colors, mechanics) ----------
Object.assign(COL, { metal: C(0xcfd8e2), metal2: C(0x7a8898), leaf: C(0x5ed16a), leaf2: C(0x2f8a3a), shade: C(0x6a4ad0), shade2: C(0x1a1030), light: C(0xfff6c8), light2: C(0xffe066), sand: C(0xe8c27a), sand2: C(0xb08850) });
const SHAPECOL = { blade: ['metal', 'metal2'], thorn: ['leaf', 'leaf2'], vine: ['leaf', 'leaf2'], shade: ['shade', 'shade2'], light: ['light', 'light2'], sand: ['sand', 'sand2'], metal: ['metal', 'metal2'], plant: ['leaf', 'leaf2'], shadow: ['shade', 'shade2'] };
Object.assign(pGeo, {
  blade: (() => { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i % 2 ? .18 : .5; s.lineTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.center(); return g; })(),
  thorn: (() => { const sh = new THREE.Shape(); sh.moveTo(0, -.42); sh.quadraticCurveTo(.2, -.12, .15, .08); sh.quadraticCurveTo(.08, .3, 0, .48); sh.quadraticCurveTo(-.08, .3, -.15, .08); sh.quadraticCurveTo(-.2, -.12, 0, -.42); const lf = new THREE.ShapeGeometry(sh, 6), rib = new THREE.BoxGeometry(.025, .86, .03).translate(0, .02, .01), tip = new THREE.ConeGeometry(.035, .22, 4).translate(0, .58, 0); paint(lf, (c, x, y) => c.setRGB(.06 + Math.abs(x) * .5, .32 - Math.abs(x) * .5, .05)); paint(rib, c => c.setRGB(.5, .75, .2)); paint(tip, c => c.setRGB(.5, .35, .2)); return mergeGeos([lf.toNonIndexed(), rib.toNonIndexed(), tip.toNonIndexed()]).rotateX(Math.PI / 2).scale(1.15, 1.15, 1.15); })(),
  vine: new THREE.BoxGeometry(.05, .05, .05),
  shade: new THREE.TorusGeometry(.45, .07, 6, 14, Math.PI * .9),
  light: new THREE.CylinderGeometry(.06, .06, 1.1, 6).rotateX(Math.PI / 2),
  sand: new THREE.IcosahedronGeometry(.32, 0)
});
Object.assign(pMat, {
  blade: new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 1, roughness: .15 }),
  thorn: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide, emissive: 0x0e4a0a, emissiveIntensity: .5 }),
  vine: new THREE.MeshBasicMaterial({ color: 0x3fbf55 }),
  shade: new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, .3, 1.4), transparent: true, opacity: .85, toneMapped: false, side: THREE.DoubleSide }),
  light: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.4, 1.6), toneMapped: false }),
  sand: new THREE.MeshStandardMaterial({ color: 0xd8b070, roughness: 1, flatShading: true, transparent: true, opacity: .85 })
});
Object.assign(TRAIL, { blade: C(0xdfe6ee), thorn: C(0x5ed16a), shade: C(0x7a5aff), light: C(0xfff2a0), sand: C(0xe8c27a) });
Object.assign(IMPACT, { blade: 0xcfd8e2, thorn: 0x5ed16a, vine: 0x3fbf55, shade: 0x7a5aff, light: 0xfff2a0, sand: 0xe8c27a });
Object.assign(shellMats, {
  metal: new THREE.MeshStandardMaterial({ color: 0xcfd8e2, metalness: 1, roughness: .2, transparent: true, opacity: .55, flatShading: true }),
  shadow: new THREE.MeshBasicMaterial({ color: 0x2a1650, transparent: true, opacity: .45, depthWrite: false }),
  light: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, .9), wireframe: true, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  vine: new THREE.MeshStandardMaterial({ color: 0x2f8a3a, roughness: .8, wireframe: true }),
  sandr: new THREE.MeshStandardMaterial({ color: 0xc89a5a, roughness: 1, transparent: true, opacity: .8, flatShading: true })
});
Object.assign(shellGeo, { metal: new THREE.IcosahedronGeometry(1.1, 1), shadow: new THREE.SphereGeometry(1.3, 24, 16), light: new THREE.IcosahedronGeometry(1.4, 4), vine: new THREE.CylinderGeometry(.7, .8, 1.6, 8, 4, true), sandr: new THREE.CylinderGeometry(.9, 1.1, 1.2, 9, 2) });

// Energy shields: soft fresnel glow with moving bands and crackle, instead of wireframe cages
function energyMat(col, o = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: o.dark ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { t: GT, op: { value: 1 }, c: { value: new THREE.Color(col) }, c2: { value: new THREE.Color(o.c2 || col) } },
    vertexShader: 'varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=position;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float t;uniform float op;uniform vec3 c;uniform vec3 c2;varying vec3 vN;varying vec3 vV;varying vec3 vP;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
      float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float rim=pow(f,${(o.pow || 2.2).toFixed(2)});
        float band=.5+.5*sin(vP.y*${(o.bands || 7).toFixed(1)}-t*${(o.speed || 3).toFixed(1)});
        float n=vn(vP*${(o.ns || 3).toFixed(1)}+vec3(0.,t*${(o.flow || .8).toFixed(2)},t*.3));
        float crk=${o.crackle ? 'smoothstep(.47,.5,n)*smoothstep(.53,.5,n)*2.5' : '0.'};
        vec3 col=mix(c2,c,rim)*(rim*1.4+band*.18+n*.15)+c*crk;
        float a=clamp(rim*${(o.a || .85).toFixed(2)}+band*.06+crk*.8+${(o.core || .04).toFixed(2)},0.,1.);
        gl_FragColor=vec4(col,a*op);
        #include <encodings_fragment>
      }`
  });
}
// Plant's root trap: thick vines spiralling up the body with leaves, in place of a wire cage
shellGeo.vine = (() => { const parts = []; for (let v = 0; v < 5; v++) { const ph = v / 5 * Math.PI * 2, pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24, a = ph + t * Math.PI * 2.6 * (v % 2 ? 1 : -1), r = .72 + Math.sin(t * 9 + v) * .06 - t * .12; pts.push(new V3(Math.cos(a) * r, -.85 + t * 1.75, Math.sin(a) * r)); }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .055 - v * .004, 6)); for (let k = 3; k < 24; k += 5) { const q = pts[k], lf = new THREE.CircleGeometry(.09, 6); lf.scale(.55, 1.3, 1); lf.lookAt(new V3(q.x, 0, q.z)); lf.translate(q.x * 1.06, q.y, q.z * 1.06); parts.push(lf); } }
  return mergeGeos(parts.map(g => g.index ? g.toNonIndexed() : g)); })();
shellMats.vine = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x4a6a24).convertSRGBToLinear(), roughness: .85, side: THREE.DoubleSide, emissive: 0x081a04, emissiveIntensity: .3, flatShading: true });
// Metal's iron skin: interlocking polished plates
shellGeo.metal = (() => { const g = new THREE.IcosahedronGeometry(1.1, 1).toNonIndexed(); const q = g.attributes.position; for (let i = 0; i < q.count; i += 3) { const c = new V3((q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3); for (let k = 0; k < 3; k++) { const v = new V3(q.getX(i + k), q.getY(i + k), q.getZ(i + k)).lerp(c, .12); q.setXYZ(i + k, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; })();
shellMats.metal = new THREE.MeshStandardMaterial({ color: 0xd8e0e8, metalness: .85, roughness: .22, transparent: true, opacity: .62, flatShading: true, envMapIntensity: 1.3, emissive: 0x1a2a3a, emissiveIntensity: .3 });
shellMats.storm = energyMat(new THREE.Color(1.1, .98, .4), { c2: 0x4a5aff, a: .6, crackle: 1, bands: 9, speed: 6, ns: 4, flow: 2 });
shellMats.fire = energyMat(new THREE.Color(1.8, .7, .15), { c2: 0xff2a00, bands: 6, speed: 4, ns: 2.5, flow: 1.6, pow: 1.8 });
shellMats.light = energyMat(new THREE.Color(1.6, 1.45, .9), { c2: 0xffd060, bands: 12, speed: 2, ns: 3, pow: 2.6, core: .08 });
shellMats.shadow = energyMat(new THREE.Color(.42, .22, .9), { dark: 1, c2: 0x0a0414, bands: 5, speed: 1.5, ns: 2.2, flow: .5, pow: 1.4, a: .9, core: .35 });
Object.assign(ICON, { metal: '⚙️', plant: '🌿', shadow: '🌑', light: '☀️', sand: '🏜️' });
Object.assign(HERO, { metal: 'Ferro', plant: 'Flora', shadow: 'Umbra', light: 'Lumen', sand: 'Dune' });
Object.assign(ENAMES, { metal: ['Steel', 'Rivet', 'Cobalt', 'Anvil', 'Chrome', 'Forge'], plant: ['Ivy', 'Fern', 'Thorn', 'Willow', 'Moss', 'Sage'], shadow: ['Shade', 'Raven', 'Dusk', 'Wraith', 'Nyx', 'Gloom'], light: ['Ray', 'Halo', 'Prism', 'Dawn', 'Gleam', 'Aura'], sand: ['Mirage', 'Dusty', 'Sirocco', 'Oasis', 'Grit', 'Sahara'] });
Object.assign(COMBO, {
  metal: [{ n: 'Iron tower', d: 'Raises a steel pillar under you', k: 'tower', ac: 35, cd: 4, h: 6, life: 9, vis: 'metal' }, { n: 'Buzzsaw', d: 'A giant spinning saw that cuts through enemies', k: 'proj', ac: 25, cd: 1, shape: 'blade', big: 3, dmg: 18, spd: 34, r: 1.6, kb: 14, pierce: 1, tick: 99, life: 1.6 }],
  plant: [{ n: 'Great tree', d: 'A tree shoots up under you', k: 'tower', ac: 35, cd: 4, h: 7, life: 9, vis: 'plant' }, { n: 'Seed bomb', d: 'A giant seed that bursts into trapping vines', k: 'proj', ac: 25, cd: 1, shape: 'sand', big: 2.4, dmg: 18, spd: 30, r: 1.3, kb: 8, splash: 4.5, fx: 'freeze', root: 1.2, grav: 7, life: 2.2 }],
  shadow: [{ n: 'Shadow spire', d: 'A spire of darkness lifts you up', k: 'tower', ac: 35, cd: 4, h: 6, life: 9, vis: 'shadow' }, { n: 'Void orb', d: 'An orb of darkness that explodes and blinds', k: 'proj', ac: 25, cd: 1, shape: 'shade', big: 2.8, dmg: 20, spd: 36, r: 1.4, kb: 10, splash: 4.5, fx: 'blind', life: 1.8 }],
  light: [{ n: 'Crystal tower', d: 'A shining crystal lifts you up', k: 'tower', ac: 35, cd: 4, h: 7, life: 9, vis: 'light' }, { n: 'Sunbeam', d: 'A huge beam of light that pierces everything', k: 'proj', ac: 25, cd: 1, shape: 'light', big: 3, dmg: 18, spd: 80, r: 1.4, kb: 10, pierce: 1, tick: 99, life: .9 }],
  sand: [{ n: 'Sand pillar', d: 'A pillar of packed sand rises under you', k: 'tower', ac: 35, cd: 4, h: 6, life: 9, vis: 'sand' }, { n: 'Boulder of sand', d: 'A huge ball of sand that bursts into a slowing cloud', k: 'proj', ac: 25, cd: 1, shape: 'sand', big: 2.8, dmg: 20, spd: 32, r: 1.4, kb: 14, splash: 5, grav: 6, life: 2.2 }]
});
Object.assign(ESC, {
  metal: { n: 'Iron pillar', d: 'A steel pillar shoots up under you, lifting you and blocking shots', k: 'escape', c: 10, cd: 6, mode: 'earth' },
  plant: { n: 'Seed glide', d: 'A vine flings you up. Hold Jump to float down on a leaf', k: 'escape', c: 10, cd: 6, mode: 'air' },
  shadow: { n: 'Shade flash', d: 'Flash through the air as a shadow, then glide down', k: 'escape', c: 10, cd: 6, mode: 'zeus' },
  light: { n: 'Light flash', d: 'Flash through the air as light, then glide down', k: 'escape', c: 10, cd: 6, mode: 'zeus' },
  sand: { n: 'Sand dive', d: 'Sink into the sand, race underground, then burst up and blast enemies', k: 'escape', c: 10, cd: 6, mode: 'water', dmg: 7, rad: 3.2, geyser: 1 }
});
Object.assign(TAUNT_LINES, { metal: ['Forged for this', 'Steel never bends'], plant: ['Watch me grow', 'Rooted and ready'], shadow: ['You never saw me', 'Fear the dark'], light: ['Too bright?', 'Shine on'], sand: ['Lost in the dunes', 'Time runs out'] });
Object.assign(OUTFIT, {
  metal: { build: [1.12, 1.03, 1.12], pads: null, chest: 'rock', head: 'crest', cape: null, aura: 'sparks' },
  plant: { build: [.98, 1.02, .98], pads: 'leafpad', head: 'laurel', cape: { col: 0x2f7a3a, w: .44, h: .75 }, aura: 'leaves' },
  shadow: { build: [.96, 1.03, .96], pads: null, head: null, hood: 0x1a1428, cape: { col: 0x14101e, em: 0x1a0a3a, w: .5, h: .9 }, aura: 'shade' },
  light: { build: [1, 1.02, 1], pads: 'gold', head: 'halo', cape: { col: 0xf8f2dc, em: 0x3a3010, w: .48, h: .85, robe: 1 }, aura: 'motes' },
  sand: { build: [1, 1, 1], pads: null, head: 'hood', hood: 0xc8a060, cape: { col: 0xc8a060, w: .44, h: .7 }, aura: 'sandgrains' }
});
