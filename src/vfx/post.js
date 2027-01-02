// Screen effects: bloom, motion blur, sun rays, and swish trails on limbs
// ---------- Post-processing ----------

let composer = null, viewsPass = null, bloomPass = null, motionPass = null, raysPass = null;
const MB = { yaw: null, lin: new THREE.Vector2(), rad: 0, dof: 0, spd: 0, spC: new THREE.Color(1, 1, 1), white: new THREE.Color(1, 1, 1), foc: new THREE.Vector2(.5, .5) };
if (HI && THREE.EffectComposer) {
  try {
    const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: MOBILE ? 0 : 4 });
    composer = new THREE.EffectComposer(renderer, rt);
    class ViewsPass extends THREE.Pass {
      constructor() { super(); this.needsSwap = false; this.views = []; }
      render(r, w, rb) {
        const pr = r.getPixelRatio(), H = rb.height, multi = this.views.length > 1;
        r.setRenderTarget(rb); r.clear();
        for (const v of this.views) { const x = Math.round(v.x * pr), vw = Math.round(v.w * pr); rb.viewport.set(x, 0, vw, H); rb.scissor.set(x, 0, vw, H); rb.scissorTest = multi; r.setRenderTarget(rb); r.render(scene, v.cam); }
        rb.viewport.set(0, 0, rb.width, H); rb.scissor.set(0, 0, rb.width, H); rb.scissorTest = false; r.setRenderTarget(rb);
      }
    }
    viewsPass = new ViewsPass(); composer.addPass(viewsPass);
    // motion blur (camera turns, dashes, traversal) and depth of field (special-move camera), one cheap 9-tap pass that switches off when idle
    motionPass = new THREE.ShaderPass({
      uniforms: { tDiffuse: { value: null }, uLin: { value: new THREE.Vector2() }, uRad: { value: 0 }, uDof: { value: 0 }, uFoc: { value: new THREE.Vector2(.5, .5) }, uAsp: { value: 1 }, uImp: { value: 0 }, uCA: { value: 0 }, uSpd: { value: 0 }, uTm: { value: 0 }, uSpdC: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 uLin,uFoc;uniform float uRad,uDof,uAsp,uImp,uCA,uSpd,uTm;uniform vec3 uSpdC;varying vec2 vUv;
        void main(){vec2 uv=vUv;vec2 fc=(uv-uFoc)*vec2(uAsp,1.);float df=uDof*smoothstep(.1,.55,length(fc));
          vec2 cc=uv-.5;vec2 dir=uLin+cc*uRad*smoothstep(.08,.5,length(cc*vec2(uAsp,1.)));
          vec3 acc=texture2D(tDiffuse,uv).rgb;float w=1.;
          for(int i=0;i<8;i++){float t=(float(i)+.5)/8.;float a=float(i)*2.39996;vec2 disk=vec2(cos(a),sin(a))*sqrt(t)*df*.012*vec2(1./uAsp,1.);
            vec2 o=dir*(t-.5)+disk;acc+=texture2D(tDiffuse,uv+o).rgb;w+=1.;}
          vec3 c=acc/w;
          if(uCA>0.){vec2 o=cc*uCA*.018;c.r=mix(c.r,texture2D(tDiffuse,uv+o).r,.85);c.b=mix(c.b,texture2D(tDiffuse,uv-o).b,.85);}
          if(uSpd>0.){vec2 q=cc*vec2(uAsp,1.);float r=length(q);float a=atan(q.y,q.x)*(64./6.2832);float id=floor(a),sd=floor(uTm*16.);float n=fract(sin(id*12.9898+sd*78.233)*43758.5453),n2=fract(sin(id*39.346+sd*11.135)*24634.6345);float w=1.-abs(fract(a)-.5)*2.;float ln=step(.66,n)*smoothstep(.5+n2*.3,1.,w)*smoothstep(.34+n2*.22,.7+n2*.22,r);c=mix(c,uSpdC*(1.2+n2),ln*uSpd*.6);c*=1.-uSpd*.18*smoothstep(.35,.9,r);}
          if(uImp>0.){float l=dot(c,vec3(.2126,.7152,.0722));vec3 ink=mix(vec3(.02,.01,.03),vec3(4.,3.6,3.2),smoothstep(.22,.3,l));c=mix(c,ink,uImp);}
          gl_FragColor=vec4(c,1.);}`
    });
    motionPass.enabled = false; composer.addPass(motionPass);
    // sun shafts: light from the sun streams past trees, ruins and fighters (desktop High graphics); the step along each ray is capped and jittered per pixel and the shafts fade as the sun leaves the screen, so bright flames no longer smear into a staircase of hard squares
    if (!MOBILE) {
      raysPass = new THREE.ShaderPass({
        uniforms: { tDiffuse: { value: null }, uSun: { value: new THREE.Vector2(.5, .8) }, uK: { value: 0 }, uTint: { value: new THREE.Color(1, .9, .7) } },
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 uSun;uniform float uK;uniform vec3 uTint;varying vec2 vUv;
          void main(){vec3 base=texture2D(tDiffuse,vUv).rgb;vec2 dv=vUv-uSun;float L=length(dv);vec2 d=dv*min(1.,.55/max(L,1e-4))*(.75/20.);float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec2 t=vUv-d*jit;float dec=1.;vec3 acc=vec3(0.);
            for(int i=0;i<20;i++){t-=d;vec3 s=texture2D(tDiffuse,clamp(t,0.,1.)).rgb;float l=dot(s,vec3(.2126,.7152,.0722));acc+=s*smoothstep(.75,1.5,l)*dec;dec*=.93;}
            float fade=1.-smoothstep(.75,1.6,length(uSun-.5));
            gl_FragColor=vec4(base+acc*uTint*uK*fade*.09,1.);}`
      });
      raysPass.enabled = false; composer.addPass(raysPass);
    }
    const bloom = bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .55, .45, .86);
    if (MOBILE) { const sz = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => sz(w * .5, h * .5); }
    composer.addPass(bloom);
    composer.addPass(new THREE.ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse;varying vec2 vUv;
        vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
        void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.22);
          c=srgb(clamp(c,0.,1.));c=clamp((c-.5)*1.12+.5,0.,1.);vec2 d=vUv-.5;c*=1.-dot(d,d)*.55;gl_FragColor=vec4(c,1.);}`
    }));
  } catch (e) { console.warn('post off', e); composer = null; }
}
function motionTick(views) {
  if (!motionPass) return;
  const L = locals.length === 1 && views.length === 1 && state !== 'menu' ? locals[0] : null, dt = Math.min(.05, MBDT);
  let lin = 0, rad = 0, dof = 0, spd = 0;
  if (L && SET.mblur !== false && AQ.lvl < 3 && !REPLAY && state === 'play') {
    const cam = L.cam; if (MB.yaw === null) MB.yaw = cam.rotation.y;
    let dy = cam.rotation.y - MB.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); MB.yaw = cam.rotation.y;
    const yr = dt > 0 ? dy / dt : 0; lin = Math.abs(yr) > 2.2 ? Math.sign(yr) * Math.min(.03, (Math.abs(yr) - 2.2) * .006) : 0;
    const f = L.f, sp = f.hv ? Math.hypot(f.hv.x, f.hv.z) : 0;
    rad = Math.min(.05, Math.max(0, sp - 10.5) * .006) + (f.dashT > 0 ? .03 : 0) + (f.dodgeT > 0 ? .02 : 0) + (f.trav ? .012 : 0);
    const kbs = f.kb ? Math.hypot(f.kb.x, f.kb.z) : 0;
    spd = Math.min(1, Math.max(0, sp - 12) * .09 + (f.dashT > 0 ? .75 : 0) + (f.dodgeT > 0 ? .55 : 0) + (kbs > 12 ? Math.min(.9, (kbs - 12) * .08) : 0) + ((f.vy || 0) < -22 && !f.grounded ? .45 : 0) + (f.splatT > .6 ? .6 : 0));
    if (f.E) MB.spC.set(f.E.col).lerp(MB.white, .72);
    if (CINE && CINE.follow) { dof = 1; const sv = CINE.follow.pos.clone().setY(CINE.follow.pos.y + 1.2).project(cam); MB.foc.set(sv.x * .5 + .5, sv.y * .5 + .5); }
  } else MB.yaw = null;
  const k = Math.min(1, dt * 12);
  MB.lin.x += (-lin - MB.lin.x) * k; MB.rad += (rad - MB.rad) * k; MB.dof += (dof - MB.dof) * Math.min(1, dt * (dof ? 8 : 4)); MB.spd += (spd - MB.spd) * Math.min(1, dt * (spd > MB.spd ? 14 : 5));
  const U = motionPass.uniforms; U.uLin.value.copy(MB.lin); U.uRad.value = MB.rad; U.uDof.value = MB.dof; U.uFoc.value.copy(MB.foc); U.uAsp.value = innerWidth / innerHeight; U.uSpd.value = MB.spd > .02 ? MB.spd : 0; U.uTm.value = performance.now() / 1000; U.uSpdC.value.copy(MB.spC);
  IMPF = Math.max(0, IMPF - MBDT); U.uImp.value = IMPF > 0 ? (IMPF > .05 ? 1 : .6) : 0;
  CAF = Math.max(0, CAF - MBDT); U.uCA.value = CAF > 0 ? CAF / .22 : 0;
  raysTick(views);
  motionPass.enabled = MB.spd > .02 || Math.abs(MB.lin.x) > .0015 || MB.rad > .002 || MB.dof > .02 || IMPF > 0 || CAF > 0;
}
let MBDT = .016, MBT = 0, IMPF = 0, IMPL = 0, CAF = 0;
const _rs = new V3(), _rf = new V3();
function raysTick(views) {
  if (!raysPass) return;
  const L = views.length === 1 && state !== 'menu' ? locals[0] : null, cam = L ? L.cam : menuCam;
  let k = 0;
  if (AQ.lvl < 2 && sunDir.y > .02 && !(typeof PHASE !== 'undefined' && PHASE === 2)) {
    cam.getWorldDirection(_rf); const fd = _rf.dot(sunDir);
    if (fd > .15) { _rs.copy(cam.position).addScaledVector(sunDir, 500).project(cam); raysPass.uniforms.uSun.value.set(_rs.x * .5 + .5, _rs.y * .5 + .5); k = Math.min(1, (fd - .15) / .45) * (WX === 'fog' ? .5 : WX === 'storm' ? .3 : 1); }
  }
  raysPass.uniforms.uK.value = k; raysPass.enabled = k > .02;
  if (k) raysPass.uniforms.uTint.value.copy(sun.color);
}
let SHF = 0;
const _rfQ = new THREE.Quaternion(), _rfV = new V3();
/* the team ring under each fighter stays flat on the floor beneath them, like a shadow, instead of tipping with the body through stumbles, flips and hit reactions, sinking into the floor in crouches or riding up into the air with every jump */
function ringsFlat() { for (const f of fighters) { const b = f.body; if (!b || !b.ring || !b.g || !b.ring.visible || b.ring.parent !== b.g) continue; b.g.updateMatrixWorld(true); let cx = f.pos.x, cz = f.pos.z; { const hp = styleBones(b).hips; if (hp) { hp.getWorldPosition(_rfV); let dx = _rfV.x - f.pos.x, dz = _rfV.z - f.pos.z; const dl = Math.hypot(dx, dz); if (dl > 1.6) { dx *= 1.6 / dl; dz *= 1.6 / dl; } cx += dx; cz += dz; if (b.blob && b.blob.visible && b._bx !== undefined) { b.blob.position.x = b._bx + dx; b.blob.position.z = b._bz + dz; } } } /* ring and contact shadow sit under the hips, so a fighter thrown flat or lying on the floor has them under the body, not off at the feet */ b.g.getWorldQuaternion(_rfQ).invert(); b.ring.quaternion.copy(_rfQ); b.ring.position.copy(b.g.worldToLocal(_rfV.set(cx, (f.floor || 0) + .03, cz))); const h = Math.max(0, f.pos.y - (f.floor || 0)); b.ring.material.opacity = .55 / (1 + h * .25); } }
const TRN = 16, TRL = .17, _trD = new V3(), _trA = new V3(), _trB = new V3(), _trC = new V3();
function trailMesh() { const g = new THREE.BufferGeometry(), pos = new Float32Array(TRN * 2 * 3), col = new Float32Array(TRN * 2 * 4), idx = []; for (let i = 0; i < TRN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m); return { m, pts: [] }; }
/* swish trails: in flips, air dashes, dashes, rolls and fast element travel, a short ribbon of the fighter's element light streams off both feet and the lead hand, so fast moves read as one sweeping arc */
function trailsTick(cam) { if (!cam || REPLAY) return; const cp = cam.getWorldPosition(_trD); for (const f of fighters) { const b = f.body; if (!b || !b.model || !b.g) continue; const sb = styleBones(b), dt = Math.min(.05, f._dtA || .016);
    const sp = f.hv ? Math.hypot(f.hv.x, f.hv.z) : 0, net = f._trNet && f.kind !== 'local' && f.alive && b.g.visible, fly = b.g.visible && f.launched > 0 && !f.grounded && Math.hypot((f.hv ? f.hv.x : 0) + (f.kb ? f.kb.x : 0), (f.hv ? f.hv.z : 0) + (f.kb ? f.kb.z : 0), f.vy || 0) > 9, on = net || fly || (f.alive && b.g.visible && (f.flipT > 0 || (f.dodgeT > 0 && f._adA) || f.dashT > 0 || f.rollT > 0 || f.wallRun > 0 || (f.glide && !f.grounded && sp > 6) || ((f.pound || f.diving) && !f.grounded) || /* a ground pound or a dive streams trails up behind the body as it plunges */ ((f.travK || 0) > .5 && sp > 12))); /* running along a wall and gliding stream the same trails */ if (on) f._trFly = fly; /* sent flying by a big hit, the streak turns a pale grey-white, the air the blow knocked them through */
    f._trS = (f._trS || 0) + ((on ? 1 : 0) - (f._trS || 0)) * (1 - Math.exp(-dt * (on ? 22 : 7)));
    if (!f._trs) { if (f._trS < .02) continue; f._trs = [trailMesh(), trailMesh(), trailMesh(), trailMesh()]; { const hc = new THREE.Color(ELS[f.el] ? ELS[f.el].col : 0xffffff), hs = {}; hc.getHSL(hs); hc.setHSL(hs.h, hs.s < .08 ? hs.s : Math.max(hs.s, .75), Math.min(.8, Math.max(hs.l, .66))); /* very pale elements like Air are pulled down to a clear tint, so their trails read as coloured streaks instead of glaring white smears over the body */ f._trC = hc.convertSRGBToLinear().multiplyScalar(1.5); } /* the trail takes a bright, rich version of the element colour, so dark or earthy elements still glow against light floors */ }
    const bones = [sb.rFoot, sb.lFoot, b.bones.rHand, f.glide && !f.grounded ? b.bones.lHand : null], c = f._trFly ? (COL._trW || (COL._trW = new THREE.Color(0xdde4ea).convertSRGBToLinear().multiplyScalar(1.15))) : f._trC;
    for (let t = 0; t < 4; t++) { const T = f._trs[t], bn = bones[t]; if (!bn) { T.m.visible = false; if (T.pts.length) { (T.pool || (T.pool = [])).push(...T.pts); T.pts.length = 0; } continue; } /* gliding, both hands draw a trail like wingtips */ if (f._trS < .02) { T.m.visible = false; if (T.pts.length) { (T.pool || (T.pool = [])).push(...T.pts); T.pts.length = 0; } continue; }
      const now = GT.value, pool = T.pool || (T.pool = []), p = bn.getWorldPosition(pool.pop() || new V3()); p.t = now; if (T.pts.length && now - T.pts[0].t < .006) { pool.push(T.pts[0]); T.pts[0] = p; } else T.pts.unshift(p); while (T.pts.length > TRN || (T.pts.length > 2 && now - T.pts[T.pts.length - 1].t > TRL)) pool.push(T.pts.pop()); /* trail points are reused instead of made fresh every frame, so phones don't hitch while trails are drawing */ const n = T.pts.length; /* the trail covers the last fraction of a second, so it has the same length on a 30 fps phone as on a 120 fps screen */ if (n < 3) { T.m.visible = false; continue; }
      const P = T.m.geometry.attributes.position, Cl = T.m.geometry.attributes.color, wd = (t >= 2 ? .09 : .12);
      for (let i = 0; i < TRN; i++) { const q = T.pts[Math.min(i, n - 1)], qa = T.pts[Math.max(0, Math.min(i, n - 1) - 1)], qb = T.pts[Math.min(n - 1, Math.min(i, n - 1) + 1)]; _trA.subVectors(qa, qb); _trB.subVectors(cp, q); _trC.crossVectors(_trA, _trB); const L = _trC.length(); if (L > 1e-5) _trC.multiplyScalar(1 / L); const k = Math.max(0, 1 - (now - T.pts[Math.min(i, n - 1)].t) / TRL), dtp = Math.max(.004, Math.abs(qa.t - qb.t)), vel = _trA.length() / dtp, w = wd * (.25 + .75 * k) * Math.min(1.35, .7 + vel * .035); /* the ribbon swells where the limb whips fastest and thins where it slows, like a real smear */
        P.setXYZ(i * 2, q.x + _trC.x * w, q.y + _trC.y * w, q.z + _trC.z * w); P.setXYZ(i * 2 + 1, q.x - _trC.x * w, q.y - _trC.y * w, q.z - _trC.z * w); const al = i < n ? f._trS * Math.pow(k, 1.2) * .72 : 0; Cl.setXYZW(i * 2, c.r, c.g, c.b, al); Cl.setXYZW(i * 2 + 1, c.r, c.g, c.b, al); }
      P.needsUpdate = true; Cl.needsUpdate = true; T.m.visible = true; } } }
function drawViews(views) {
  ringsFlat(); trailsTick(XR.on && XR.cam ? XR.cam : views && views[0] && views[0].cam); { const vc = XR.on ? null : views && views[0] && views[0].cam, L0 = locals && locals[0]; if (vc && L0 && L0.f && views.length === 1 && state !== 'menu') { vc.getWorldPosition(OCC.c.value); OCC.p.value.copy(L0.f.pos).y += 1.1; } else OCC.p.value.set(0, -99, 0); } /* shrubs thin out between the camera and your fighter */ /* in VR the trails turn to face the headset, not the flat-screen camera */
  if (XR.on) { renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.render(scene, XR.cam); return; }
  { const n = performance.now(); MBDT = MBT ? (n - MBT) / 1000 : .016; MBT = n; }
  // when the frame rate is struggling, refresh the sun's shadows every other frame instead of every frame
  SHF++; if (AQ.lvl >= 2) { renderer.shadowMap.autoUpdate = false; if (SHF % 2 === 0) renderer.shadowMap.needsUpdate = true; } else renderer.shadowMap.autoUpdate = true;
  if (!composer) { renderer.setRenderTarget(null); renderer.setScissorTest(views.length > 1); for (const v of views) { renderer.setViewport(v.x, 0, v.w, innerHeight); renderer.setScissor(v.x, 0, v.w, innerHeight); renderer.render(scene, v.cam); } return; }
  viewsPass.views = views; motionTick(views); composer.render();
}
