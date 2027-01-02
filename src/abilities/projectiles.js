// Shapes and looks of everything that gets thrown
// ---------- Projectiles and walls ----------

// tornado skin: spiralling streaks of wind and dust, see-through between them, fading out at the foot and the top
function tornMat(col, a0, dir) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: GT, c: { value: new THREE.Color(col) } },
    vertexShader: 'varying vec2 vU;varying float vF;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);vF=abs(dot(n,normalize(cameraPosition-w.xyz)));gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float t;uniform vec3 c;varying vec2 vU;varying float vF;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float u=vU.x*6.2832,v=vU.y;
        float sp=u*3.+v*${(9 * dir).toFixed(1)}-t*${(9 * Math.sign(dir)).toFixed(1)};
        float n=vn(vec2(vU.x*18.,v*6.-t*2.));
        float s1=smoothstep(.35,1.,.5+.5*sin(sp+n*2.5)),s2=smoothstep(.6,1.,.5+.5*sin(sp*2.3+1.7-n*3.));
        float fade=smoothstep(0.,.12,v)*smoothstep(1.,.72,v);
        float a=(s1*.75+s2*.5+n*.15)*fade*(.55+.45*(1.-vF))*${a0.toFixed(2)};
        gl_FragColor=vec4(c*(.75+s2*.45+(1.-v)*.1),a);
        #include <encodings_fragment>
      }`
  });
}
const projs = [], walls = [];
const pGeo = {
  rock: (() => { const g = new THREE.DodecahedronGeometry(.75, 1); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const v = new V3().fromBufferAttribute(q, i); v.multiplyScalar(1 + noise(v.x * 12, v.y * 12 + v.z * 7) * .12); q.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })(),
  fire: new THREE.SphereGeometry(.34, 12, 8),
  air: new THREE.TorusGeometry(.6, .07, 6, 18, Math.PI),
  ice: new THREE.ConeGeometry(.16, 1.1, 6).rotateX(Math.PI / 2),
  tornado: new THREE.LatheGeometry([...Array(14).keys()].map(i => { const y = i / 13 * 5; return new THREE.Vector2(.22 + Math.pow(y / 5, 1.7) * 1.85 + Math.sin(y * 2.3) * .08, y); }), 28),
  spikeline: new THREE.BoxGeometry(.05, .05, .05),
  spike: new THREE.ConeGeometry(.38, 1.7, 6).translate(0, .85, 0),
  gust: new THREE.TorusGeometry(1.6, .1, 6, 28, Math.PI * .8)
};
pGeo.bolt = new THREE.CylinderGeometry(.07, .07, 1.8, 6).rotateX(Math.PI / 2);
pGeo.trident = (() => { const sh = new THREE.CylinderGeometry(.04, .04, 1.8, 6).rotateX(Math.PI / 2); const ps = [-1, 0, 1].map(i => new THREE.ConeGeometry(.05, .45, 5).rotateX(Math.PI / 2).translate(i * .14, 0, 1.05 + (i ? 0 : .08))); const bar = new THREE.BoxGeometry(.34, .05, .05).translate(0, 0, .85); return mergeGeos([sh, ...ps, bar]); })();
pGeo.dolphin = (() => { const body = new THREE.SphereGeometry(.5, 14, 10).scale(.55, .5, 1.5); const snout = new THREE.ConeGeometry(.12, .45, 8).rotateX(Math.PI / 2).translate(0, -.05, .85); const dors = new THREE.ConeGeometry(.15, .45, 4).scale(.3, 1, 1).translate(0, .42, -.1).rotateX(-.4); const tail = new THREE.BoxGeometry(.75, .05, .25).translate(0, 0, -.82); const fl = new THREE.BoxGeometry(.9, .04, .2).translate(0, -.15, .2); return mergeGeos([body, snout, dors, tail, fl]); })();
// tsunami: a real breaking wave, a crescent that rises from the sea floor and curls its foaming lip forward
pGeo.tsunami = (() => {
  const prof = new THREE.CatmullRomCurve3([[-3.4, 0], [-2.4, 1.1], [-1.2, 2.7], [0, 4.3], [1.1, 5.25], [2, 5.15], [2.6, 4.5], [2.55, 3.6], [2.1, 3.05], [1.6, 2.95]].map(([z, y]) => new V3(0, y, z)));
  const NU = 40, NV = 30, pos = [], col = [], uv = [], idx = [], deep = new THREE.Color(0x07304a).convertSRGBToLinear(), mid = new THREE.Color(0x178fae).convertSRGBToLinear(), hi = new THREE.Color(0x6fe0ea).convertSRGBToLinear(), foam = new THREE.Color(0xf2fdff).convertSRGBToLinear(), c = new THREE.Color();
  for (let i = 0; i <= NU; i++) { const u = i / NU * 2 - 1, taper = 1 - Math.pow(Math.abs(u), 3.2) * .9, bend = u * u * 2.2;
    for (let j = 0; j <= NV; j++) { const v = j / NV, q = prof.getPoint(v); pos.push(u * 8, q.y * taper * 1.2, q.z * (.55 + .45 * taper) - bend);
      if (v < .45) c.copy(deep).lerp(mid, v / .45); else if (v < .7) c.copy(mid).lerp(hi, (v - .45) / .25); else c.copy(hi).lerp(foam, Math.min(1, (v - .7) / .12)); col.push(c.r, c.g, c.b); uv.push(i / NU, v); } }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
function tsunamiMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .05, transparent: true, opacity: .9, side: THREE.DoubleSide, envMapIntensity: 1.9, emissive: 0x062a36, emissiveIntensity: .45 });
  m.onBeforeCompile = sh => { // rolling foam streaks and a surging surface, brighter toward the crest
    sh.uniforms.uT = GT;
    sh.vertexShader = 'uniform float uT;varying vec2 vTu;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vTu = uv; transformed += normal * sin(uv.x * 40. + uv.y * 9. - uT * 7.) * .09 * uv.y;');
    sh.fragmentShader = 'uniform float uT;varying vec2 vTu;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float st = smoothstep(.55, 1., sin(vTu.x * 70. + sin(vTu.y * 14. - uT * 4.) * 2. - uT * 3.) * .5 + .5) * smoothstep(.5, .85, vTu.y); totalEmissiveRadiance += vec3(.55, .75, .8) * st * .6; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95), st * .5); }');
  };
  m.customProgramCacheKey = () => 'tsunami'; return m;
}
const pMat = {
  bolt: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.2, 1.1), toneMapped: false }),
  trident: new THREE.MeshStandardMaterial({ color: 0xe8c66a, metalness: .9, roughness: .25, emissive: 0x15b89a, emissiveIntensity: .3 }),
  dolphin: new THREE.MeshStandardMaterial({ color: 0x35546e, roughness: .3, metalness: .05, envMapIntensity: .7 }),
  tsunami: tsunamiMat(),
  rock: new THREE.MeshStandardMaterial({ color: 0x8b6a4a, flatShading: true, roughness: .95 }),
  fire: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.7, .8), toneMapped: false }),
  air: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.45, 1.5), transparent: true, opacity: .8, side: THREE.DoubleSide, toneMapped: false }),
  ice: new THREE.MeshStandardMaterial({ color: 0xcff0ff, emissive: 0x4aa8e0, emissiveIntensity: 1.3, roughness: .05, metalness: .2, envMapIntensity: 1.5 }),
  tornado: tornMat(0xf2ece2, .85, 1),
  gust: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.35, 1.4), transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
};
pMat.spikeline = pMat.rock;
const tmpH = new V3();
const SRCMAP = { zeus: 'bolt', poseidon: 'water', metal: 'earth', plant: 'earth', sand: 'earth', shadow: 'air', light: 'bolt' };
function srcEl(el) { return SRCMAP[el] || (ELS[el] ? el : 'air'); }
function spawnProj(o, a, pos, dir, rawVel) {
  const m = new THREE.Mesh(pGeo[a.shape], pMat[a.shape]);
  if (haloMat[a.shape] && a.k !== 'spread') { const h = new THREE.Sprite(haloMat[a.shape]); h.scale.setScalar(.01); h.userData.s = (a.shape === 'fire' ? 2.4 : 1.5) * (a.big ? 1.3 : 1) / (a.big || 1); m.add(h); }
  if (a.shape === 'tornado') { const t2 = new THREE.Mesh(pGeo.tornado, tornInner); t2.scale.set(.6, 1.05, .6); t2.rotation.y = 1.3; m.add(t2); }
  m.castShadow = a.shape === 'rock' || a.shape === 'ice' || a.shape === 'dolphin' || a.shape === 'trident';
  if (a.shape === 'spikeline') m.visible = false;
  if (a.big) { m.scale.setScalar(a.big); m.userData.big = a.big; }
  const p = { o, a, pos: pos.clone(), vel: rawVel ? dir.clone() : dir.clone().normalize().multiplyScalar(a.spd), life: a.life || 2.2, m, hit: new Map(), t: 0 };
  if (a.shape === 'tornado' || a.ground) { p.pos.y = 0; p.vel.y = 0; p.vel.setLength(a.spd); }
  if (a.shape === 'tsunami') m.rotation.y = Math.atan2(p.vel.x, p.vel.z);
  if (a.shape === 'rock') p.vel.y += 2;
  if (a.shape === 'rock' && srcEl(o.el) === 'earth') { p.rise = .14; p.riseTo = p.pos.clone(); p.riseFrom = p.pos.clone().setY(-.6); p.pos.copy(p.riseFrom); }
  m.position.copy(p.pos); scene.add(m); projs.push(p); if (o && o.body && !(o._rcT > .1)) { o._rcT = .28; o._rcK = Math.min(1, .35 + ((a.big || 1) - 1) * .4 + (a.ult ? .4 : 0) + (a.heavy || a.fin ? .3 : 0)); } if (o && o._rcK > .6 && o.grounded && !REPLAY && p.vel) { const vl = Math.hypot(p.vel.x, p.vel.z) || 1, ang = Math.atan2(-p.vel.x / vl, -p.vel.z / vl); skidPair(o, ang, .25 + (o._rcK - .6) * .6, -.05); for (let k = 0; k < (FXK < .6 ? 4 : 8); k++) dust.emit(o.pos.clone().setY((o.floor || 0) + .06).add(rv(.25, 0)), new V3(-p.vel.x / vl * R(1, 2.5), R(.3, .9), -p.vel.z / vl * R(1, 2.5)).add(rv(.4, 0)), COL.dirt2, R(.18, .32), R(.3, .5), 2, .5, 1.4); } /* a big heavy or Aura shot shoves the caster's heels back a little, scraping short drag marks and a puff of grit behind them */ /* the throw kicks back through the arm and shoulders */
}
function srcShape(f) { const t = tp(f.el); return t === 'lightning' ? 'bolt' : t === 'water' ? 'ice' : t === 'earth' ? 'rock' : t === 'plant' ? 'thorn' : t === 'shadow' ? 'shade' : t; }
