// The 3D renderer, scene, fog and window size
const renderer = new THREE.WebGLRenderer({ antialias: !HI, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, HI ? (MOBILE ? 1.5 : 2) : (MOBILE ? 1.15 : 1.5)));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = MOBILE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .92;
document.body.prepend(renderer.domElement);
const canvas = renderer.domElement;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc9c2b6, 90, 700);
// volumetric ground mist: on top of the distance fog, a low layer of mist hangs near the floor, thickest close to the ground and far away, thinning
// with height, and patchy instead of an even wash (phones get the same layer without the patches)
THREE.ShaderChunk.fog_pars_vertex += '\n#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_vertex += '\n#ifdef USE_FOG\nvFogW = (modelMatrix * vec4(position, 1.)).xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment += '\n#ifdef USE_FOG\nvarying vec3 vFogW;\nfloat mistH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat mistN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mistH(i),mistH(i+vec2(1,0)),f.x),mix(mistH(i+vec2(0,1)),mistH(i+vec2(1,1)),f.x),f.y);}\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  float mist = exp( - max( vFogW.y, 0. ) * .42 ) * smoothstep( fogNear * .05, fogNear * .75 + 24., vFogDepth );
  ${MOBILE ? '' : 'mist *= .55 + .9 * mistN( vFogW.xz * .05 ) * mistN( vFogW.xz * .013 + 3.1 );'}
  fogFactor = max( fogFactor, mist * ${MOBILE ? '.26' : '.34'} );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
const menuCam = new THREE.PerspectiveCamera(60, 1, .1, 1200);
const GT = { value: 0 };
const ANISO = renderer.capabilities.getMaxAnisotropy();

function resize() {
  if (XR.on) return;
  renderer.setSize(innerWidth, innerHeight);
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); }
  menuCam.aspect = innerWidth / innerHeight; menuCam.updateProjectionMatrix();
  locals.forEach((L, i) => L.layout(i, locals.length));
  const sc = innerHeight * renderer.getPixelRatio() / (2 * Math.tan(62 * Math.PI / 360));
  glow.mat.uniforms.sc.value = dust.mat.uniforms.sc.value = sc;
}
