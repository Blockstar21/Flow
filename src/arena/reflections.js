// Floor reflections (High graphics on desktop)
const REFL = (() => {
  if (!HI || MOBILE) return null;
  const rt = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType });
  const cam = new THREE.PerspectiveCamera();
  const U = { reflTex: { value: rt.texture }, reflMat: { value: new THREE.Matrix4() }, reflK: { value: 0 } };
  return { rt, cam, U, frame: 0 };
})();
const REFLK = { thor: .12, sea: .3, temple: 0, earth: .07, fire: .12, air: .16, water: .38, metal: .26, plant: .06, shadow: .16, light: .2, sand: .04, zeus: .22 };
function reflectify(mat) {
  if (!REFL) return;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, REFL.U);
    sh.vertexShader = 'uniform mat4 reflMat;\nvarying vec4 vRefl;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vRefl = reflMat * modelMatrix * vec4(transformed, 1.0);');
    sh.fragmentShader = 'uniform sampler2D reflTex;\nuniform float reflK;\nvarying vec4 vRefl;\n' + sh.fragmentShader.replace('#include <output_fragment>', `
      { vec3 vd = normalize(vViewPosition); float fr = .35 + .65 * pow(1. - abs(dot(normalize(normal), -vd)), 3.);
        vec2 ruv = vRefl.xy / vRefl.w; if (reflK > 0. && ruv.x > 0. && ruv.x < 1. && ruv.y > 0. && ruv.y < 1.) { vec3 rc = texture2D(reflTex, ruv + normal.xz * .012).rgb; rc = rc / (1. + max(0., dot(rc, vec3(.333)) - .7) * 1.6); outgoingLight = mix(outgoingLight, rc, reflK * fr); } }
      #include <output_fragment>`);
  };
  mat.needsUpdate = true;
}
const _rv = { rp: new V3(), cp: new V3(), n: new V3(0, 1, 0), view: new V3(), rot: new THREE.Matrix4(), look: new V3(), tgt: new V3(), plane: new THREE.Plane(), clip: new THREE.Vector4(), q: new THREE.Vector4() };
function reflRender(camera) {
  if (!REFL || !CUR || !CUR.g) return;
  const key = Object.keys(MAPS).find(k => MAPS[k] === CUR) || 'temple', k = (REFLK[key] ?? .1) * (AQ.lvl >= 2 ? 0 : 1);
  REFL.U.reflK.value = k; if (k <= 0) return;
  const W = Math.max(128, Math.round(innerWidth / 3)), H = Math.max(96, Math.round(innerHeight / 3));
  if (REFL.rt.width !== W || REFL.rt.height !== H) REFL.rt.setSize(W, H);
  const v = _rv, vc = REFL.cam;
  v.cp.setFromMatrixPosition(camera.matrixWorld); v.rp.set(0, .02, 0);
  v.view.subVectors(v.rp, v.cp); if (v.view.dot(v.n) > 0) return;
  v.view.reflect(v.n).negate(); v.view.add(v.rp);
  v.rot.extractRotation(camera.matrixWorld);
  v.look.set(0, 0, -1).applyMatrix4(v.rot).add(v.cp);
  v.tgt.subVectors(v.rp, v.look); v.tgt.reflect(v.n).negate(); v.tgt.add(v.rp);
  vc.position.copy(v.view); vc.up.set(0, 1, 0).applyMatrix4(v.rot).reflect(v.n); vc.lookAt(v.tgt);
  vc.far = camera.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(camera.projectionMatrix);
  REFL.U.reflMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  v.plane.setFromNormalAndCoplanarPoint(v.n, v.rp); v.plane.applyMatrix4(vc.matrixWorldInverse);
  v.clip.set(v.plane.normal.x, v.plane.normal.y, v.plane.normal.z, v.plane.constant);
  const pm = vc.projectionMatrix.elements;
  v.q.x = (Math.sign(v.clip.x) + pm[8]) / pm[0]; v.q.y = (Math.sign(v.clip.y) + pm[9]) / pm[5]; v.q.z = -1; v.q.w = (1 + pm[10]) / pm[14];
  v.clip.multiplyScalar(2 / v.clip.dot(v.q)); pm[2] = v.clip.x; pm[6] = v.clip.y; pm[10] = v.clip.z + 1 - .003; pm[14] = v.clip.w;
  const hide = CUR.g.userData.reflHide || [];
  hide.forEach(m => m.visible = false);
  const su = renderer.shadowMap.autoUpdate, prevRT = renderer.getRenderTarget(), vp = new THREE.Vector4(); renderer.getViewport(vp);
  const sc = renderer.getScissorTest();
  renderer.shadowMap.autoUpdate = false; renderer.setScissorTest(false);
  renderer.setRenderTarget(REFL.rt); renderer.clear(); renderer.render(scene, vc);
  renderer.setRenderTarget(prevRT); renderer.setViewport(vp); renderer.setScissorTest(sc); renderer.shadowMap.autoUpdate = su;
  hide.forEach(m => m.visible = true);
}
