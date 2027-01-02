// Shells and shields around a fighter
// frozen solid: a rounded, lumpy mass of clear ice with frost-rimed crystals jutting out of it at the base and shoulders, instead of a twenty-sided block
// stone armor: a loose cage of chiselled rock plates hanging round the fighter, each turned to face outward with gaps between, instead of one see-through many-sided ball
function stoneShellGeo() { const parts = [], o = new THREE.Object3D(), n = 16;
  for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, rr = Math.sqrt(1 - y * y), a = i * 2.399, p = new V3(Math.cos(a) * rr * .92, y * 1.12, Math.sin(a) * rr * .92);
    const g = rockGeo(R(.2, .27), .3, 4.1 + i * 1.7, 2).scale(1.35, 1, .42); o.position.copy(p); o.lookAt(p.clone().multiplyScalar(2)); o.rotateZ(R(-.5, .5)); o.updateMatrix(); g.applyMatrix4(o.matrix); parts.push(g); }
  return smoothNormals(mergeGeos(parts).toNonIndexed()); }
function iceShellGeo() { const m = new THREE.IcosahedronGeometry(1, 3), q = m.attributes.position, v = new V3();
  for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).normalize(); const n = Math.sin(v.x * 3.1 + 1.7) * Math.sin(v.y * 4.2 + .3) * Math.sin(v.z * 3.6 + 2.1) * .09 + Math.sin(v.x * 8.3 + v.z * 6.1) * Math.sin(v.y * 7.7 + 1.1) * .035; const r = 1.02 + n; q.setXYZ(i, v.x * r * .86, v.y * r * 1.16 - Math.max(0, -v.y - .6) * .12, v.z * r * .86); }
  const parts = [m];
  for (let k = 0; k < 9; k++) { const a = k * 2.399 + .4, lo = k < 6, y = lo ? R(-1.05, -.6) : R(.2, .75), r = R(.08, .14) * (lo ? 1.2 : .9), hgt = R(.35, .7) * (lo ? 1.2 : .8), tip = r * R(1.6, 2.4);
    const g = new THREE.CylinderGeometry(r, r * 1.08, hgt, 6, 1, false).translate(0, hgt / 2, 0), t = new THREE.ConeGeometry(r, tip, 6, 1, false).translate(0, hgt + tip / 2, 0);
    for (const gg of [g, t]) { gg.rotateZ(-(lo ? R(.9, 1.3) : R(.5, .9))); gg.rotateY(-a); gg.translate(Math.cos(a) * .72, y, Math.sin(a) * .72); parts.push(gg.toNonIndexed()); } }
  return smoothNormals(mergeGeos(parts).toNonIndexed()); }
const shellMats = {
  storm: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { t: GT, c: { value: new THREE.Color(1.4, 1.25, .45) } }, // storm armor: forked veins of lightning crawling over a faint charged bubble, brightest at the rim, instead of a wire net
    vertexShader: 'varying vec3 vP;varying float vF;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);vF=1.-abs(dot(n,normalize(cameraPosition-w.xyz)));gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'uniform float t;uniform vec3 c;varying vec3 vP;varying float vF;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}void main(){float k=floor(t*12.);vec3 q=vP*2.2+vec3(0.,k*.37,k*.21);float a=n3(q)+.5*n3(q*2.1);float v=1.-smoothstep(0.,.05,abs(a-.75));float b=1.-smoothstep(0.,.035,abs(n3(q*1.7+3.1)-.5));float l=max(v,b*.7)*(.55+.45*step(.35,h(vec3(k))));gl_FragColor=vec4(c*(l*1.6+pow(vF,3.)*.35+.04),1.);}' }),
  stone: new THREE.MeshStandardMaterial({ color: new THREE.Color(0x9a7a58).convertSRGBToLinear(), vertexColors: true, roughness: .92 }),
  fire: new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false }),
  ice: new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: .52, roughness: .06, metalness: .1, emissive: 0x1a4a66, depthWrite: false })
};
const shellGeo = { storm: new THREE.SphereGeometry(1.35, 40, 28), stone: stoneShellGeo(), fire: new THREE.SphereGeometry(1.4, 28, 20), ice: iceShellGeo() };

const shieldGeo = new THREE.SphereGeometry(1.25, 40, 14, 0, Math.PI * 2, 0, .72).rotateX(Math.PI / 2).translate(0, 0, -1.25 * Math.cos(.72) - .05);
// block shield: a curved hex-cell energy barrier in the element's colour, bright rim, ripple when it takes a hit
function shieldMat(col) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { t: GT, c: { value: new THREE.Color(col) }, op: { value: 1 }, hit: { value: 0 } },
    vertexShader: 'varying vec3 vP;varying float vF;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);vF=abs(dot(n,normalize(cameraPosition-w.xyz)));gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float t,op,hit;uniform vec3 c;varying vec3 vP;varying float vF;
      float hexd(vec2 p){p=abs(p);return max(dot(p,vec2(.866,.5)),p.y);}
      void main(){vec2 uv=vP.xy*5.2;vec2 r=vec2(1.,1.732);vec2 h=r*.5;vec2 a=mod(uv,r)-h,b=mod(uv-h,r)-h;vec2 gv=dot(a,a)<dot(b,b)?a:b;
        float e=smoothstep(.4,.47,hexd(gv));float d=length(vP.xy)/1.25/sin(.72);float rim=smoothstep(.72,1.,d);
        float wave=.5+.5*sin(d*14.-t*6.);float rip=hit*smoothstep(.15,0.,abs(d-(1.-hit)*1.1));
        float al=(.08+e*.32*(.6+.4*wave)+rim*.7+(1.-vF)*.25+rip*1.2)*op*smoothstep(1.02,.95,d);
        gl_FragColor=vec4(c*(1.+rim*.6+rip*1.5),al);
        #include <encodings_fragment>
      }` });
}
