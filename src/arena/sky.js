// Sky, sun, lights and reflections from the sky
const sunDir = new V3(-.35, .24, .9).normalize();

const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(800, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sd: { value: sunDir }, t: GT, zen: { value: new V3(.07, .2, .55) }, hor: { value: new V3(.95, .72, .48) }, gnd: { value: new V3(.45, .38, .3) }, sunC: { value: new V3(1, 1, 1) }, cl: { value: .48 }, cc0: { value: new V3(.55, .5, .55) }, cc1: { value: new V3(1, .86, .7) }, night: { value: 0 } },
  vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 sd,zen,hor,gnd,sunC,cc0,cc1;uniform float t,cl,night;varying vec3 vP;
    float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
    void main(){vec3 d=normalize(vP);float h=d.y;
      vec3 c=h>0.?mix(hor,zen,pow(clamp(h,0.,1.),.42)):mix(hor,gnd,clamp(-h*5.,0.,1.));
      float s=max(dot(d,sd),0.);
      c+=(vec3(1.,.55,.22)*pow(s,6.)*.45+vec3(1.,.8,.5)*pow(s,80.)*.9+vec3(1.,.95,.85)*smoothstep(.9975,.999,s)*6.)*sunC;
      if(night>0.&&h>0.){vec3 q=floor(d*420.);float st=step(.9993,fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453));c+=vec3(st)*night*smoothstep(0.,.15,h)*1.6;
        float ang=atan(d.x,d.z);float au=fbm(vec2(ang*2.5+t*.02,h*3.+t*.01));float band=smoothstep(.12,.3,h)*smoothstep(.7,.35,h)*smoothstep(.35,.75,au);
        c+=mix(vec3(.1,1.,.55),vec3(.55,.25,1.),smoothstep(.2,.6,h))*band*night*.9;}
      if(h>0.){vec2 uv=d.xz/(h+.1)*1.3+vec2(t*.012,t*.004);float n=fbm(uv),n2=fbm(uv*2.3+3.);
        float cla=smoothstep(cl,cl+.3,n)*smoothstep(0.,.22,h);
        vec3 cc=mix(cc0,cc1,clamp(n2*.8+pow(s,4.)*.9,0.,1.));
        c=mix(c,cc,cla*.9);}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`
}));
{ // image-based lighting from the sky
  const es = new THREE.Scene(); es.add(skyMesh);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(es, 0.02, 1, 2000).texture;
  pm.dispose(); scene.add(skyMesh);
}
const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x6a5238, .2);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd0a0, 2.3);
const fillL = new THREE.DirectionalLight(0xbcd4ff, .35); fillL.castShadow = false; // a soft bounce light from the side away from the sun, so the shaded faces of walls and cover keep their detail instead of going black
sun.castShadow = true;
sun.shadow.mapSize.set(HI && !MOBILE ? 4096 : MOBILE ? 1536 : 2048, HI && !MOBILE ? 4096 : MOBILE ? 1536 : 2048);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 240 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
scene.add(sun, sun.target);

function regenEnv() {
  const es = new THREE.Scene(); es.add(skyMesh);
  const pm = new THREE.PMREMGenerator(renderer), old = scene.environment;
  scene.environment = pm.fromScene(es, 0.02, 1, 2000).texture;
  pm.dispose(); if (old) old.dispose(); scene.add(skyMesh);
}
