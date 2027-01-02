// Animated element materials, rain, snow and storm flashes
// ---------- Element shaders, precipitation, lightning light, special-move camera ----------
const FX_U = { time: { value: 0 } };
pMat.fire = new THREE.ShaderMaterial({
  uniforms: { time: FX_U.time }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float time; varying vec3 vN; varying vec3 vV; varying float vNz;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
    float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    void main(){ float nz = n3(position*7. + vec3(0., -time*9., time*3.)); vNz = nz; vec3 p = position + normal * (nz - .35) * .22;
      vec4 mv = modelViewMatrix * vec4(p,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float time; varying vec3 vN; varying vec3 vV; varying float vNz;
    void main(){ float fr = pow(1. - abs(dot(vN, vV)), 1.6); float core = 1. - fr;
      vec3 c = mix(vec3(1.35,.2,.03), vec3(1.9,.88,.2), smoothstep(.15,.85,core)) + vec3(1.,.8,.45) * pow(core, 7.) * .9;
      float flick = .8 + .2 * sin(time * 31. + vNz * 9.);
      gl_FragColor = vec4(c * flick * (.38 + vNz * .5), clamp(core * 1.2 + .1, 0., 1.)); }`
});
if (HI) {
  // (tsunami keeps its own vertex-coloured breaking-wave material on every quality level)
  pMat.ice = new THREE.MeshPhysicalMaterial({ color: 0xd8f4ff, emissive: 0x3a98d0, emissiveIntensity: .9, roughness: .04, metalness: 0, transmission: .6, thickness: .6, ior: 1.31, envMapIntensity: 2 });
}
if (pMat.blade) { pMat.blade.roughness = .08; pMat.blade.envMapIntensity = 2.4; pMat.blade.color.set(0xf2f6fa); }
// Precipitation: rain streaks and snow that follow the camera (cheap, shader-animated)
const PRECIP = (() => {
  const N = HI ? 2200 : 900, R0 = 26, H0 = 18;
  const rp = new Float32Array(N * 6), rs = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const x = (Math.random() * 2 - 1) * R0, z = (Math.random() * 2 - 1) * R0, y = Math.random() * H0, s = Math.random(); rp.set([x, y, z, x - .12, y + .9, z - .06], i * 6); rs[i * 2] = rs[i * 2 + 1] = s; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('seed', new THREE.BufferAttribute(rs, 1));
  const U = { time: FX_U.time, cam: { value: new V3() }, fall: { value: 34 }, col: { value: new THREE.Color(.7, .78, .9) }, op: { value: .45 } };
  const vs = `uniform float time; uniform vec3 cam; uniform float fall; attribute float seed; varying float vA;
    void main(){ vec3 p = position; float H = ${H0.toFixed(1)}; p.y = mod(p.y - time * fall * (.8 + seed * .4), H);
      p.x += cam.x - mod(cam.x, 1.) ; p.z += cam.z - mod(cam.z, 1.); p.x += sin(time * .7 + seed * 6.) * (fall < 10. ? 1.2 : 0.); vA = smoothstep(0., 2., p.y) * smoothstep(H, H - 3., p.y);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_PointSize = fall < 10. ? (3. + seed * 3.) * 300. / max(1., -(modelViewMatrix * vec4(p,1.)).z) * .045 : 1.; }`;
  const fs = `uniform vec3 col; uniform float op; varying float vA; void main(){ gl_FragColor = vec4(col, op * vA); }`;
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false }));
  const sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) sp.set([rp[i * 6], rp[i * 6 + 1], rp[i * 6 + 2]], i * 3);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('seed', new THREE.BufferAttribute(rs.filter((_, i) => i % 2 === 0), 1));
  const SU = { time: FX_U.time, cam: U.cam, fall: { value: 2.2 }, col: { value: new THREE.Color(1, 1, 1) }, op: { value: .85 } };
  const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: SU, vertexShader: vs, fragmentShader: `uniform vec3 col; uniform float op; varying float vA; void main(){ vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, .2, length(d)); gl_FragColor = vec4(col, op * vA * a); }`, transparent: true, depthWrite: false }));
  rain.frustumCulled = snow.frustumCulled = false; rain.visible = snow.visible = false; scene.add(rain, snow);
  return { rain, snow, U };
})();
let LFLASH = 0;
function precipTick(dt, camPos) {
  FX_U.time.value = GT.value;
  if (camPos) PRECIP.U.cam.value.copy(camPos);
  const inPlay = state !== 'menu';
  PRECIP.rain.visible = WX === 'storm';
  PRECIP.snow.visible = CUR === MAPS.water && (inPlay || true);
  if (LFLASH > 0) { LFLASH -= dt; const k = Math.max(0, LFLASH) / .35; hemi.intensity = (CUR.hemi[2]) * (1 + k * 3); }
}
// Hook storm lightning to light the arena
function stormFlash() { LFLASH = .35; }
