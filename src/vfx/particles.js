// The particle system and element colors
// ---------- Particles ----------

const STIR = []; // fast-moving fighters this frame: x, z, vx, vz, strength
class PS {
  constructor(n, additive) {
    this.n = n; this.i = 0; this.add = !!additive;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.size = new Float32Array(n);
    this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.grav = new Float32Array(n); this.a0 = new Float32Array(n); this.grow = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('col', new THREE.BufferAttribute(this.col, 4));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.lr = new Float32Array(n); g.setAttribute('lr', new THREE.BufferAttribute(this.lr, 1));
    this.g = g;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { sc: { value: 400 }, gn: { value: additive ? .5 : 1 } },
      defines: additive ? { ADD: 1 } : {},
      // colour over life: glow starts white-hot and cools to its colour, then deeper as it fades; smoke darkens as it spreads; ragged soft edges
      vertexShader: `attribute float size,lr;attribute vec4 col;varying vec4 vC;varying float vS;uniform float sc;
        void main(){vec3 c=pow(col.rgb,vec3(2.2));
          #ifdef ADD
            vec3 hot=mix(c,vec3(1.,.96,.88),.45)*1.25;c=mix(c*vec3(.75,.55,.5),hot,smoothstep(.45,1.,lr))+c*.35*smoothstep(.2,.7,lr);
          #else
            c*=mix(.62,1.08,lr);
          #endif
          vC=vec4(c,col.a);vS=fract(sin(dot(position.xz,vec2(12.9898,78.233)))*437.5);
          vec4 mv=modelViewMatrix*vec4(position,1.);vC.a*=smoothstep(.8,3.2,-mv.z);gl_PointSize=min(size*sc/-mv.z,360.);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float gn;varying vec4 vC;varying float vS;
        void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;float a=atan(q.y,q.x);
          #ifdef ADD
            float k=smoothstep(.5,.0,d);gl_FragColor=vec4(vC.rgb*(1.+k*k*.6)*gn,vC.a*min(1.,k*1.5));
          #else
            float e=.5-.07*(sin(a*3.+vS*20.)*.6+sin(a*5.-vS*11.)*.4);float k=smoothstep(e,e*.25,d);gl_FragColor=vec4(vC.rgb*(.88+.22*(1.-d*2.)),vC.a*min(1.,k*1.4));
          #endif
          #include <encodings_fragment>
        }`
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; scene.add(this.pts);
  }
  emit(p, v, c, size, life, grav = 0, a = 1, grow = 0) {
    if (FXK < 1 && Math.random() > FXK) return;
    const i = this.i++ % this.n;
    this.pos.set([p.x, p.y, p.z], i * 3); this.vel.set([v.x, v.y, v.z], i * 3);
    this.col.set([c.r, c.g, c.b, a], i * 4); this.size[i] = size; this.life[i] = this.max[i] = life; this.lr[i] = 1; this.grav[i] = grav; this.a0[i] = a; this.grow[i] = grow;
  }
  update(dt) {
    let alive = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt; alive++;
      const j = i * 3;
      this.vel[j + 1] -= this.grav[i] * dt;
      for (let q = 0; q < STIR.length; q += 5) { const dx = this.pos[j] - STIR[q], dz = this.pos[j + 2] - STIR[q + 1], d2 = dx * dx + dz * dz; if (d2 > 1.69 || this.pos[j + 1] > 2.6) continue; const d = Math.sqrt(d2) + .05, k = (1 - d / 1.35) * dt * 6; this.vel[j] += (STIR[q + 2] * .55 + dx / d * STIR[q + 4] * .5 - dz / d * STIR[q + 4] * .35) * k; this.vel[j + 2] += (STIR[q + 3] * .55 + dz / d * STIR[q + 4] * .5 + dx / d * STIR[q + 4] * .35) * k; this.vel[j + 1] += STIR[q + 4] * .12 * k; } // a fighter moving fast through hanging dust, mist or embers drags them along and curls them aside in a swirl
      this.vel[j] *= 1 - dt * 1.5; this.vel[j + 2] *= 1 - dt * 1.5;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      if (this.pos[j + 1] < 0) { this.pos[j + 1] = 0; this.vel[j + 1] *= -.3; }
      this.size[i] += this.grow[i] * dt;
      this.col[i * 4 + 3] = this.life[i] > 0 ? this.a0[i] * Math.min(1, this.life[i] / this.max[i] * 1.5) : 0;
      this.lr[i] = this.life[i] > 0 ? this.life[i] / this.max[i] : 0;
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.col.needsUpdate = this.g.attributes.size.needsUpdate = this.g.attributes.lr.needsUpdate = true;
    // when lots of glowing effects pile up, dim each spark a little so the screen keeps its colors instead of burning to white
    if (this.add) { const tg = .5 / (1 + Math.max(0, alive - 450) / 900); this.mat.uniforms.gn.value += (tg - this.mat.uniforms.gn.value) * Math.min(1, dt * 6); }
  }
}
let FXK = MOBILE ? .65 : 1;
const glow = new PS(2500, true), dust = new PS(2500, false);
const C = h => new THREE.Color(h);
const COL = { airT: C(0xc8dcf0), bolt: C(0xfff3a0), bolt2: C(0xffd21a), sea: C(0x6fe8d0), foam: C(0xeafffa), fire: C(0xff6a1a), fire2: C(0xffb347), ember: C(0xff8a30), smoke: C(0x4a3e38), dirt: C(0x9c7a52), dirt2: C(0xc8a26a), air: C(0xffffff), ice: C(0xbfeaff), ice2: C(0x5cc8ff), stone: C(0x7a6656) };
const rv = (s, up = 0) => new V3(R(-s, s), R(-s, s) + up, R(-s, s));
function burst(p, shape, n = 14) {
  for (let i = 0; i < n; i++) {
    if (shape === 'fire') { glow.emit(p, rv(6, 2), Math.random() < .5 ? COL.fire : COL.fire2, R(.4, .9), R(.3, .6), -2); if (i % 3 === 0) dust.emit(p, rv(2, 2), COL.smoke, R(.8, 1.4), R(.6, 1), -1, .5, 2); if (i % 4 === 1) glow.emit(p, rv(9, 5), COL.ember, R(.06, .12), R(.6, 1.1), 6); }
    else if (shape === 'rock' || shape === 'stone') { dust.emit(p, rv(7, 5), i % 2 ? COL.dirt : COL.stone, R(.25, .5), R(.5, 1), 22); dust.emit(p, rv(2, 1), COL.dirt2, R(1, 2), R(.6, 1.1), 0, .6, 2.5); }
    else if (shape === 'bolt') { glow.emit(p, rv(9, 2), i % 2 ? COL.bolt : COL.bolt2, R(.15, .35), R(.15, .35), 6); }
    else if (shape === 'sea' || shape === 'dolphin' || shape === 'trident' || shape === 'tsunami') { dust.emit(p, rv(5, 5), i % 2 ? COL.sea : COL.foam, R(.25, .5), R(.4, .8), 16); if (i % 2) dust.emit(p, rv(2, 1), COL.foam, R(.4, .7), R(.3, .5), 0, .4, 1); }
    else if (shape === 'ice') { glow.emit(p, rv(7, 2), COL.ice, R(.2, .4), R(.3, .6), 10); dust.emit(p, rv(4, 2), COL.ice2, R(.2, .35), R(.4, .8), 14); }
    else if (SHAPECOL[shape]) { const c = SHAPECOL[shape]; (shape === 'light' || shape === 'shade' || shape === 'shadow' ? glow : dust).emit(p, rv(6, 2), COL[c[i % 2]], R(.2, .45), R(.3, .6), shape === 'light' || shape === 'shade' || shape === 'shadow' ? 0 : 10); }
    else { dust.emit(p, rv(7, 1), i % 2 ? COL.air : COL.airT, R(.3, .7), R(.25, .5), 0, .28, 1.4); if (i % 3 === 0) glow.emit(p, rv(9, 1), COL.airT, R(.08, .16), R(.15, .3), 0, .7); }
  }
}
