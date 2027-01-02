// The fighter itself: body, movement, health, hits and ability use
// ---------- Hero suits: every fighter wears a clean, element-themed outfit painted per body part (no camo texture) ----------
function makeBody(teamCol, elCol, skinId, el) {
  const SK = SKIN(skinId);
  const g = new THREE.Group(); g.rotation.order = 'YXZ';
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: teamCol, transparent: true, opacity: .55, depthWrite: false }));
  ring.position.y = .03;
  const hand = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: elCol, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  hand.scale.setScalar(.7); hand.visible = false;
  scene.add(hand);
  if (MODEL) {
    const root = THREE.SkeletonUtils.clone(MODEL.scene);
    const real = REALFIRE && window.FIRE && FIRE.ready && (el === 'fire' || !!FIRE.bodies[el]), rFire = real && el === 'fire';
    const rimK = { value: .55 }, glowK = { value: 0 };
    if (real && !rFire) { const pal = SK.pal && SK.el === el ? SK.pal : null, LK = Object.assign({}, FIRE.LOOK[el] || {}, realSkinLook(SK, pal)); FIRE.build(root, Object.assign({}, LK, { geo: FIRE.bodies[el], tint: LK.tint, trim: LK.trim, sash: LK.sash, vein: LK.vein, glow: pal ? pal.G : SK.em, glowI: pal ? .35 : SK.emI ? SK.emI * .6 : 0, metal: SK.metal ?? LK.metal, rough: SK.rough ?? LK.rough, rim: LK.rim, rimK, glowK, t: GT, sunW: sunDir, sunC: sun.color, fillC: hemi.color })); }
    else if (real) { const pal = SK.pal && SK.el === el ? SK.pal : null; FIRE.build(root, { ...FIRE.LOOK.fire, ...realSkinLook(SK, pal), tint: pal ? pal.S : SK.col !== undefined ? realSkinLook(SK).tint : undefined, trim: pal ? pal.T : undefined, sash: pal ? pal.D : SK.col !== undefined ? SK.col : FIRE.LOOK.fire.sash, vein: pal ? pal.G : SK.em, glow: pal ? pal.G : SK.em, glowI: pal ? .35 : SK.emI ? SK.emI * .6 : 0, metal: SK.metal, rough: SK.rough, rimK, glowK, t: GT, sunW: sunDir, sunC: sun.color, fillC: hemi.color }); }
    root.rotation.y = Math.PI;
    g.add(root, ring);
    const mats = [];
    const tint = new THREE.Color(teamCol);
    root.traverse(o => {
      if (o.isMesh && o.name === 'fireBody') { mats.push(o.material); return; }
      if (o.isMesh) {
        o.castShadow = true; o.frustumCulled = false;
        o.material = o.material.clone();
        if (!/visor/i.test(o.material.name) && o.geometry.attributes.aReg) { heroMat(o.material, el, teamCol, SK, new THREE.Color(elCol), rimK, glowK); if (SK.em) { o.material.userData.skinEm = SK.em; o.material.userData.skinEmI = SK.emI; } mats.push(o.material); return; }
        if (!/visor/i.test(o.material.name)) { const rc = new THREE.Color(elCol); o.material.onBeforeCompile = sh => { sh.uniforms.rimC = { value: rc }; sh.uniforms.rimK = rimK; sh.fragmentShader = 'uniform vec3 rimC;uniform float rimK;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float rf = 1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += rimC * pow(rf, 2.6) * rimK; }'); }; }
        if (!/visor/i.test(o.material.name)) { if (SK.col !== undefined) { o.material.color.setHex(SK.col); if (SK.rough !== undefined) o.material.roughness = SK.rough; if (SK.metal !== undefined) o.material.metalness = SK.metal; if (SK.em) { o.material.userData.skinEm = SK.em; o.material.userData.skinEmI = SK.emI; } } else o.material.color.copy(tint).lerp(new THREE.Color(0xffffff), .35); o.material.userData.base = tint.getHex(); mats.push(o.material); }
        else { // the face visor: dark tinted glass that catches reflections, with the fighter's colour glowing around its curved edge
          const ec = new THREE.Color(elCol); o.material.color = ec.clone().multiplyScalar(.05); o.material.emissive = ec.clone(); o.material.emissiveIntensity = .1; o.material.roughness = .08; o.material.metalness = .75; o.material.envMapIntensity = 2;
          o.material.onBeforeCompile = sh => { sh.uniforms.vC = { value: ec }; sh.fragmentShader = 'uniform vec3 vC;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float rf = 1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += vC * (pow(rf, 2.4) * 1.3 + .04); }'); };
          o.material.customProgramCacheKey = () => 'visor'; }
      }
    });
    const mixer = new THREE.AnimationMixer(root);
    const act = {};
    const RC = real ? FIRE.clips(root) : null;
    for (const n of ['Idle', 'Walk', 'Run']) { const clip = real ? RC[n.toLowerCase()] : MODEL.animations.find(a => a.name === n); act[n] = mixer.clipAction(clip); act[n].play(); act[n].setEffectiveWeight(n === 'Idle' ? 1 : 0); }
    if (real) { act.Jump = mixer.clipAction(RC.jump); act.Jump.play(); act.Jump.timeScale = 0; act.Jump.setEffectiveWeight(0); act.Idle.time = Math.random() * RC.idle.duration; }
    let over = null, face = null; if (real) { over = {}; for (const [n, k] of [['Guard', 'guard'], ['CastR', 'castR'], ['CastL', 'castL']]) if (RC[k]) { const a = mixer.clipAction(RC[k]); a.play(); a.setEffectiveWeight(0); if (k !== 'guard') { a.timeScale = 0; a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } else a.timeScale = .55; over[n] = a; } face = root.getObjectByName('fireBody'); if (face && !face.morphTargetInfluences) face = null; }
    let flames = null; if (rFire) { const fc = (SK.pal && SK.el === el ? SK.pal.G : SK.em) != null ? new THREE.Color(SK.pal && SK.el === el ? SK.pal.G : SK.em) : null, mat = rfMat(fc, MOBILE || !!window.FLOW_VR); flames = [];
      const add = (bn, tipN, h, r, ox, oy, oz, rx, rz, kind) => { const bone = findBone(root, bn); if (!bone) return; const m = new THREE.Mesh(rfGeo(h, r), mat); m.frustumCulled = false; m.renderOrder = 3; m.rotation.set(rx, 0, rz); g.add(m); flames.push({ m, bone, tip: tipN ? findBone(root, tipN) : null, o: new V3(ox, oy, oz), kind }); };
      const LITE = MOBILE || !!window.FLOW_VR; add('Spine2', 'Neck', LITE ? 1.0 : .9, LITE ? .22 : .2, 0, .06, -.14, -.38, 0, 'crest'); for (const sd of ['Left', 'Right']) { add(sd + 'Hand', sd + 'HandMiddle1', LITE ? .46 : .27, LITE ? .11 : .065, 0, -.02, 0, 0, 0, 'hand'); if (!LITE) add(sd + 'Hand', sd + 'HandMiddle1', .18, .05, .025, -.02, -.02, -.1, .15, 'hand'); } /* phones and headsets (Quest 1 included) get one flame per fist and none on the shoulders */
      if (!MOBILE && !window.FLOW_VR) for (const sd of ['Left', 'Right']) { const sg = sd === 'Left' ? 1 : -1; add(sd + 'Arm', null, .16, .05, -.045 * sg, .045, -.03, -.45, .1 * sg, 'sh'); add(sd + 'Arm', null, .22, .06, 0, .055, -.04, -.5, -.05 * sg, 'sh'); add(sd + 'Arm', null, .14, .045, .045 * sg, .03, -.02, -.4, -.3 * sg, 'sh'); } } /* flames grow in clusters of uneven tongues leaning back off the shoulder plates and wrapping the fists, each flickering on its own, not single candle shapes */
    const bones = { rArm: findBone(root, 'RightArm'), rFore: findBone(root, 'RightForeArm'), rHand: findBone(root, 'RightHand'), lArm: findBone(root, 'LeftArm'), lFore: findBone(root, 'LeftForeArm'), lHand: findBone(root, 'LeftHand') };
    return { g, root, model: true, mixer, act, bones, mats, hand, ring, rimK, glowK, w: real ? { Idle: 1, Walk: 0, Run: 0, Jump: 0 } : { Idle: 1, Walk: 0, Run: 0 }, real, over, face, flames, emC: rFire && (SK.pal && SK.el === el ? SK.pal.G : SK.em) != null ? new THREE.Color(SK.pal && SK.el === el ? SK.pal.G : SK.em) : null, runV: real ? 7 : 8.5, walkV: real ? 1.05 : 3, jumpMark: real ? RC.jump.mark : null };
  }
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .7 });
  const robe = mat(teamCol), skin = mat(0xd9a67e), dark = mat(0x2b2420);
  const add = (geo, m, y, par = g) => { const x = new THREE.Mesh(geo, m); x.position.y = y; x.castShadow = true; par.add(x); return x; };
  add(new THREE.CapsuleGeometry(.3, .5, 6, 12), robe, 1.2);
  add(new THREE.SphereGeometry(.22, 16, 12), skin, 1.8);
  const limb = (x, y, len, w, m) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); add(new THREE.CapsuleGeometry(w, len - 2 * w, 4, 8), m, -len / 2, p); return p; };
  const lL = limb(-.15, .8, .8, .1, dark), lR = limb(.15, .8, .8, .1, dark), aL = limb(-.4, 1.52, .66, .08, robe), aR = limb(.4, 1.52, .66, .08, robe);
  g.add(ring);
  return { g, model: false, lL, lR, aL, aR, mats: [robe], hand, ring };
}
const fighters = [];
let locals = [];
class F {
  // kind: 'local' (controlled on this device), 'bot' (AI run here), 'puppet' (mirrored from the network)
  constructor(id, team, el, name, kind, sk) {
    Object.assign(this, { id, team, el, name, kind, sk, E: ELS[el] });
    this.auth = kind !== 'puppet';
    this.wallN = new V3(); this.hv = new V3(); this.coyote = 0; this.jumpCut = false; this.pos = new V3(); this.prev = new V3(); this.v = new V3(); this.kb = new V3(); this.mv = new V3(); this.net = null; this.aim = new V3(0, 0, 1);
    this.body = makeBody(TEAMCOL[team], this.E.col, sk, el); scene.add(this.body.g);
    if (this.E.god) {
      this.body.g.scale.setScalar(1.14);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(.32, .035, 8, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(this.E.col).multiplyScalar(2.2), toneMapped: false }));
      halo.rotation.x = Math.PI / 2; halo.position.y = 2.15; this.body.g.add(halo); this.halo = halo;
    } gearUp(this);
    this.shells = {};
    for (const k in shellGeo) { const s = new THREE.Mesh(shellGeo[k], shellMats[k]); s.visible = false; scene.add(s); this.shells[k] = s; }
    this.shield = new THREE.Mesh(shieldGeo, shieldMat(new THREE.Color(this.E.col).multiplyScalar(1.3)));
    this.shield.position.set(0, 1.1, .75); this.shield.visible = false; this.body.g.add(this.shield);
    this.tags = []; this.aura = 0;
    this.reset(new V3(), 0);
  }
  reset(p, yaw) {
    this.pos.copy(p); this.prev.copy(p); this.kb.set(0, 0, 0); this.mv.set(0, 0, 0); this.hv.set(0, 0, 0); this.coyote = 0; this.jumpCut = false; this.vy = 0; this.yaw = yaw;
    this.hp = 100; this.lastStand = false; this.knockT = 0; this.flinch = 0; this.flow = 100; this.flowT = 0; this.dodgeT = 0; this.dodgeCd = 0; this.root = 0; this.chill = 0; this.chillT = 0; this.streamT = 0; this.slam = false; this.airT = 0; this.rammed = new Set(); this.trailT = 0; this.cd = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; this.tauntT = 0; this.flinch = 0; this.slideT = 0; this.airDash = false; this.sprint = false; this.runT = 0; this.pound = false; this.climbT = 0; this.glide = false; this.diving = false; this.blocking = false; this.wallT = 0; this.wallJ = 0; this.botBlock = 0; this.armor = 0; this.burrow = 0; this.slow = 0; this.burn = 0; this.alive = true;
    this.hangT = 0; this.mantleT = 0; this.pivotT = 0; this.wallSlide = false; this.haste = 0; this.lastHit = null; this.comboCd = 0; this.launched = 0; this.jug = 0; this.wetT = 0; this.trav = false; this.travNet = false;
    this.castT = 0; this.flash = 0; this.walk = 0; this.think = 0; this.botCd = R(.5, 1.2); this.target = null; this.strafe = 1; this.want = 14; this.dashT = 0;
    if (this.net) this.net.p.copy(p);
    this.body.g.rotation.set(0, yaw, 0); this.body.g.position.copy(p); this.koT = null;
  }
  destroy() { if (this._trs) for (const T of this._trs) { scene.remove(T.m); T.m.geometry.dispose(); T.m.material.dispose(); } if (this._brM) scene.remove(this._brM); if (this.travM) scene.remove(this.travM); scene.remove(this.body.g, this.body.hand); for (const k in this.shells) scene.remove(this.shells[k]); if (this.body.blob) scene.remove(this.body.blob); if (this.body.ghosts) for (const g of this.body.ghosts) { scene.remove(g.h); g.m.dispose(); const i = ghostLive.indexOf(g); if (i >= 0) ghostLive.splice(i, 1); } this.tags.forEach(t => t.remove()); }
  get grounded() { return this.pos.y <= (this.floor || 0) + .001; }
  dodge(dir) {
    if (!this.alive || state !== 'play' || this.dodgeCd > 0 || this.root > 0 || this.burrow > 0 || this.flow < DODGE_COST) { if (this.kind === 'local' && this.flow < DODGE_COST) this.lowFlow = .4; return false; }
    const d = new V3(dir.x, 0, dir.z); if (d.lengthSq() < 1e-4) d.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); d.normalize();
    if (!this.grounded) {
      if (this.airDash) return false;
      this._adA = true; this.airDash = true; this.flow -= DODGE_COST; this.flowT = .5; this.dodgeCd = .5; this.dodgeT = .18; this.dodgeMax = .18; this.dodgeDir = d; this.dodgeAt = GT.value; this.pdUsed = false;
      this.kb.addScaledVector(d, 20); this.vy = Math.max(this.vy, 3); this.streamT = 0; this.hv.copy(d).multiplyScalar(8.5);
      for (let k = 0; k < 12; k++) dust.emit(this.pos.clone().add(new V3(0, 1, 0)).addScaledVector(d, -k * .16), rv(.4).addScaledVector(d, -1.5), COL.air, R(.22, .4) * (1 - k / 16), .32, 0, .3, 1.6); /* a thin tapering wake of air behind the dash instead of a bright cloud */
      if (!REPLAY) { const t1 = _jr.set(-d.z, 0, d.x), c = this.pos.clone().add(new V3(0, 1, 0)), nr = FXK < .6 ? 10 : 20; for (let k = 0; k < nr; k++) { const a = k / nr * Math.PI * 2, ca = Math.cos(a) * 3.2, sa = Math.sin(a) * 3.2; dust.emit(c.clone().addScaledVector(d, -.3), new V3(t1.x * ca - d.x * 2.5, sa, t1.z * ca - d.z * 2.5), COL.air, R(.14, .24), .3, 0, .3, 1.6); } } /* an air dash bursts out of a ring of wind behind the body */
      ghostTrace(this);
      if (this.kind === 'local') { const L = locals.find(l => l.f === this); if (L) callout(L, 'Air dash'); }
      sfxDodge(this); return true;
    }
    if (this.sprint) {
      this.flow -= DODGE_COST; this.flowT = .5; this.dodgeCd = .7; this.slideT = .6; this.dodgeDir = d; this.streamT = 0;
      this.kb.addScaledVector(d, 12); this.hv.copy(d).multiplyScalar(8.5 * 1.35);
      for (let k = 0; k < 14; k++) dust.emit(this.pos.clone().add(rv(.4, .1)).setY(.15), rv(2, .6), COL.dirt2, R(.4, .9), .5, 0, .6, 2);
      if (tut) tutEvent('dodge');
      sfxDodge(this); return true;
    }
    this._adA = false; this.flow -= DODGE_COST; this.flowT = .5; this.dodgeCd = .7; this.dodgeT = .35; this.dodgeMax = .35; this.dodgeDir = d; this.dodgeAt = GT.value; this.pdUsed = false; this.chainSprint = .65;
    this.kb.addScaledVector(d, 24); this.streamT = 0; this.hv.copy(d).multiplyScalar(8.5);
    for (let k = 0; k < 14; k++) dust.emit(this.pos.clone().add(rv(.4, .3)).setY(.2), rv(2, 1), COL.dirt2, R(.5, 1), .5, 0, .6, 2);
    ghostTrace(this);
    if (tut) tutEvent('dodge');
    sfxDodge(this);
    return true;
  }
  hurt(dmg, dir, kb, src, a) {
    if (a && (a.pull || a.k === 'lash' || a.k === 'whip') && dmg > 0) this._pullT = .45;
    if (!this.alive || this.burrow > 0 || state !== 'play') return;
    if (this.dodgeT > 0) { if (this.auth && dmg >= 1) { if (GT.value - (this.dodgeAt || -9) < .17 && !this.pdUsed && src && src.team !== this.team) perfectDodge(this); else popNum(this.pos.clone().add(new V3(0, 2.2, 0)), 'Dodged', '#9ef0ff'); } return; }
    if (dmg >= 1) hitSparks(this, src, a, dmg);
    if (dmg >= 1 && src && src.team !== this.team && !REPLAY) { const lc = locals.find(l => l.f === src); if (lc) comboHit(lc, this, a, dmg); }
    if (dmg >= 1 && !REPLAY && ((src && src.kind === 'local') || this.kind === 'local')) {
      if (dmg >= 10 && motionPass && SET.mblur !== false) CAF = Math.max(CAF, Math.min(.22, .08 + dmg * .006));
      if (a && (a.ult || a.fin) && dmg >= 8 && motionPass && SET.mblur !== false && performance.now() - IMPL > 900) { IMPF = .09; IMPL = performance.now(); }
      const big = a && (a.fin || a.ult || a.heavy), hs = dmg < 6 && !big ? .018 : Math.min(.16, .04 + dmg * .0045) * (big ? 1.5 : 1);
      hitstop(hs, dmg < 6 && !big ? .3 : .05);
      const ls = locals.find(l => l.f === src); if (ls) { ls.shake = Math.min(1, (ls.shake || 0) + Math.min(.45, dmg / 60) * (big ? 1.6 : 1)); rumble(ls, big ? .6 : .2, Math.min(1, .3 + dmg / 30), big ? 160 : 70); }
      const lv = locals.find(l => l.f === this); if (lv) rumble(lv, Math.min(1, .35 + dmg / 25), .4, big ? 260 : 120);
    }
    if (dmg >= 1 && this.kind === 'local' && !REPLAY) { const L = locals.find(l => l.f === this); if (L) { L.hurtK = Math.min(1, (L.hurtK || 0) + .3 + dmg / 35); if (src && src !== this && src.pos) dmgDir(L, src.pos, dmg); } }
    this.flash = .12; if (dmg >= 1) { const bigH = a && (a.fin || a.ult || a.heavy) || dmg >= 14; this.flinchMax = this.flinch = bigH ? .42 : .25; this.flinchK = bigH ? .5 : Math.min(.38, .2 + dmg * .012); if (bigH && dmg >= 16 && this.alive && !this.blocking) { this.knockT = this.knockMax = .85; this.knockHit = false; } if (dir && dir.lengthSq && dir.lengthSq() > .01) { this.hitDir = this.hitDir || new V3(); this.hitDir.set(dir.x, 0, dir.z).normalize(); } else this.hitDir = null; }
    if (src && src.auth && src.team !== this.team && dmg > 0) src.aura = Math.min(100, src.aura + dmg * (a && a.ult ? .2 : 1.4) * (tut && tut.step >= 7 ? 3 : 1) * (src.lastStand ? 1.5 : 1));
    if (tut && src && src.kind === 'local' && this.dummy) tutEvent('hit', a);
    const tc = src && src.team !== this.team && dmg >= 1 && !this.blocking && !(a && a.tcombo) ? teamComboCheck(this, src) : null;
    if (!this.auth) return; // the owning device decides damage for puppets
    if (this.blocking && dmg > 0 && !(a && a.grab)) {
      const hp = this.pos.clone().add(new V3(0, 1.3, 0));
      if (GT.value - this.blockStart < .22) {
        popNum(hp, 'Parry!', '#ffe66b'); this._pyT = .35; /* the parry has its own timer: it used to share one with the footprint code, so every footstep set the parry pose running backwards and twisted the chest and arms wildly at a run */ if (this.kind === 'local') dailyEvent('parry'); this.flow = Math.min(100, this.flow + 20); this.aura = Math.min(100, this.aura + 10);
        burst(hp, 'bolt', 18); shock(this.pos.clone().setY(.08), 0xffe66b, 3, .35); sfxParry(this.pos); if (this.kind === 'local') hitstop(.16);
        if (src && src.alive && src.team !== this.team && !(a && a.counter)) { const to = src.pos.clone().sub(this.pos).setY(0); if (to.lengthSq() > .01) { to.normalize(); this.cd[12] = 0; const bl = this.blocking; this.blocking = false; if (this.cast(12, to)) popNum(hp.clone().setY(hp.y + .8), 'Counter!', '#ffb347'); this.blocking = bl; } }
        return;
      }
      { const fromS = src && src.pos ? this.pos.clone().sub(src.pos).setY(0) : new V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); if (fromS.lengthSq() > .001) { this._bskD = fromS.normalize(); this._bskT = .24; this._bskK = Math.min(1, .45 + dmg / 20); } } /* a blocked hit shoves the guard back: the feet skid and the body rocks back behind the shield */
      dmg *= .25; kb *= .2; this.flow = Math.max(0, this.flow - 6 - dmg); this.flowT = .7; sfxBlock(this.pos); if (this.shield && this.shield.material.uniforms) this.shield.material.uniforms.hit.value = 1; this._bkJ = Math.min(1.3, .55 + dmg * .08); if (!REPLAY && this.grounded && dir && (dir.x || dir.z)) { const da = Math.atan2(dir.x, dir.z), hd = new V3(dir.x, 0, dir.z).normalize(), fp = this.pos.clone().setY((this.floor || 0) + .06); skidPair(this, da, .3 + Math.min(.5, dmg * .04), -.15); for (let k = 0; k < (FXK < .6 ? 5 : 10); k++) dust.emit(fp.clone().add(rv(.25, 0)), new V3(hd.x * R(1, 2.5), R(.3, 1), hd.z * R(1, 2.5)).add(rv(.4, 0)), COL.dirt2, R(.18, .32), R(.3, .5), 2, .55, 1.4); } /* the heels dig in and plough two short drag lines with a spray of grit as the block takes the blow */ this._bkD = dir && (dir.x || dir.z) ? new V3(dir.x, 0, dir.z).normalize() : null;
      if (this.flow <= 0) { this.blocking = false; this.guardBreak = 1; this.root = Math.max(this.root, .7); this.rootK = 'stun'; popNum(hp, 'Guard break', '#ff8a80'); this._gbT = .7; if (!REPLAY) guardShatter(this); }
      else popNum(hp, 'Blocked', '#cfe8ff');
    }
    if (dmg > 0) this.aura = Math.min(100, this.aura + dmg * .35 * (this.lastStand ? 1.5 : 1));
    const tm = src && src.el ? typeMult(src.el, this.el) : 1;
    dmg *= tm * wxMult(src);
    if (src && src.backstab > 0 && dmg > 0 && src.team !== this.team) { dmg *= 1.5; src.backstab = 0; popNum(this.pos.clone().add(new V3(0, 2.8, 0)), 'Backstab!', '#b89aff'); }
    if (a && a.fx === 'blind') { blindFx(this, 1.1); this.slow = Math.max(this.slow, 1); }
    if (src && src.kind === 'bot' && this.kind === 'local') dmg *= [.5, .75, 1][diff];
    if (this.armor > 0) dmg *= 1 - this.armorA.red;
    if (this.boss) dmg /= this.boss.hp;
    if (this.sm) dmg /= this.sm.hp;
    if (src && src.boss && src.team !== this.team) dmg *= src.boss.dmg;
    if (src && src.sm && src.team !== this.team) dmg *= src.sm.dmg;
    if (PRACTICE && this === PRACTICE.d) PRACTICE.log.push([GT.value, dmg]);
    this.hp -= dmg;
    if (this.hp < 25 && this.hp > 0 && !this.lastStand && !tut) { this.lastStand = true; popNum(this.pos.clone().add(new V3(0, 2.8, 0)), 'Last stand!', '#ff7a4a', 1.2); shock(this.pos.clone().setY(.1), 0xff5a2a, 2.2, .45); if (this.kind === 'local') { const L = locals.find(l => l.f === this); if (L) callout(L, 'Last stand: Aura fills faster'); } }
    if (this.kind === 'local') { const L = locals.find(l => l.f === this); if (L) L.shake = Math.min(1.2, (L.shake || 0) + .25 + dmg / 30); }
    sfxHit(this.pos, dmg, tm);
    if (dir && kb) { this.kb.addScaledVector(dir, kb * (this.armor > 0 && this.armorA.vis === 'stone' ? .3 : 1)); this.vy = Math.max(this.vy, kb * .35); }
    if (a && a.fx === 'burn') this.burn = 2.5;
    envHit(this, src, a);
    if (dmg > 0 && src && src.team !== this.team) {
      if (a && a.launch && this.burrow <= 0) { this.vy = Math.max(this.vy, 10.5); this.launched = 1.4; this.jug = 0; popNum(this.pos.clone().add(new V3(0, 2.6, 0)), 'Launched!', '#ffd27a'); }
      else if (this.launched > 0 && !this.grounded) { this.jug = (this.jug || 0) + 1; this.vy = Math.max(this.vy, this.jug < 5 ? 5.5 : 0); this.launched = this.jug < 5 ? 1 : 0; this.kb.multiplyScalar(.35); if (this.jug >= 2) popNum(this.pos.clone().add(new V3(0, 3, 0)), (this.jug + 1) + ' hit air combo', '#ffb347'); }
    }
    if (a && a.fx === 'shock') { this.root = Math.max(this.root, .3); this.rootK = 'stun'; this.slow = Math.max(this.slow, .8); this._shT = .55; }
    if (a && a.fx === 'freeze') this.rootK = rootKOf(a);
    if (a && a.fx === 'freeze') { this.slow = 1.8; this.chill = (this.chillT > 0 ? this.chill : 0) + 1; this.chillT = 3; if (this.chill >= 3 || a.root) { this.root = a.root || 1.2; this.chill = 0; } }
    if (dmg >= 1) popNum(this.pos.clone().add(new V3(R(-.4, .4), 2.2, 0)), Math.round(dmg) + (tm > 1 ? '!' : ''), tm > 1 ? '#ffb347' : tm < 1 ? '#bbb' : src && src.kind === 'local' ? '#ffd27a' : this.kind === 'local' ? '#ff8a80' : '#fff', Math.min(2.1, .8 + dmg / 22 + (tm > 1 ? .35 : 0) + (a && (a.ult || a.fin) ? .3 : 0)));
    if (this.hp <= 0) this.die(src);
    if (dmg >= 1 && src && src.kind === 'local' && src.team !== this.team && !REPLAY) hitMark(src, this.hp <= 0 ? 'ko' : (dmg >= 14 || (a && (a.fin || a.ult || a.heavy))) ? 'big' : 'hit');
    if (tc && this.alive) this.hurt(tc.dmg, null, 0, src, tc.a);
  }
  die(src) {
    if (this._brM) this._brM.visible = false;
    if (src && src !== this && src.alive && src.team !== this.team) { src._kpT = .7; src._kpS = Math.random() < .5 ? 1 : -1; }
    for (const t of fighters) if (t !== this && t.alive && t.team === this.team && t.pos.distanceTo(this.pos) < 16) { t._tmT = 1.1; t._tmP = (t._tmP || new V3()).copy(this.pos); }
    if ((src && src.kind === 'local') || this.kind === 'local') hitstop(.35, .3);
    if (src && src.kind === 'local' && src !== this && !tut && !PRACTICE) { STATS.kos++; saveStats(); addXP(15); dailyEvent('ko'); say(src, (VOICE[src.el] || {}).ko); }
    sfxKO(this.pos.clone().setY(1));
    { const c = new THREE.Color(this.E.col).multiplyScalar(1.3), p0 = this.pos.clone(); shock(p0.clone().setY(.1), this.E.col, 4.5, .6); flashAt(p0.clone().setY(1.4), this.E.col, 4, .4, 10);
      for (let k = 0; k < 36; k++) { const a = R(0, 6.283), r = R(0, .6); glow.emit(p0.clone().add(new V3(Math.cos(a) * r, R(.4, 1.8), Math.sin(a) * r)), new V3(Math.cos(a) * R(.2, .8), R(2.5, 6), Math.sin(a) * R(.2, .8)), c, R(.18, .38), R(.8, 1.4), -1.5, .9); } }
    this.hp = 0; this.alive = false; this.armor = 0; this.burrow = 0;
    feed(src ? `${src.name} took down ${this.name}` : `${this.name} is down`);
    checkRound();
  }
  cast(i, aim, origin, mods) {
    let a = abil(this.el, i); const replay = !!origin;
    if (!a) return false;
    if (!replay) mods = attackMods(this, i, aim); mods = mods | 0;
    if (!replay && this.blocking) return false;
    if (!replay && a.ac && this.aura < a.ac) return false;
    if (!replay && (this.cd[i] > 0 || !this.alive || state !== 'play' || (this.burrow > 0 && a.k !== 'burrow'))) return false;
    if (!replay && a.ult && this.aura < 100) return false;
    if (!replay && !a.ult && !a.ac && this.flow < a.c) { if (this.kind === 'local') this.lowFlow = .4; return false; }
    if (!replay && this.trav) { this.trav = false; this.runT = .8; }
    if (!replay && a.ult && this.kind === 'local') { dailyEvent('ult'); say(this, (VOICE[this.el] || {}).ult); }
    if (!replay && a.ult && this.boss) say(this, (VOICE[this.el] || {}).ult);
    if (!replay) specialCam(this, a);
    if (a.ult && i === 4) ultCutin(this, a);
    if (!replay) { if (a.ult) this.aura = 0; else if (a.ac) this.aura -= a.ac; else { this.flow -= a.c; this.flowT = .7; } }
    if (mods) { a = modAb(a, mods); if (this.kind === 'local' && !REPLAY) popNum(this.pos.clone().add(new V3(0, 2.9, 0)), MODNAME(mods), '#ffd27a'); }
    if ((this.castBlend || 0) > .2) this.armEase = .14; // a new move straight out of another: ease the arms across instead of snapping to the new pose
    this.cd[i] = a.cd; this.castT = a.k === 'escape' || a.k === 'pound' || a.k === 'taunt' ? 0 : a.anim === 'stomp' ? .42 : a.anim === 'spin' ? .36 : a.ult ? .6 : .3; this.castMax = this.castT; this.castA = a; if (a.anim === 'jab') this.jabSide = !this.jabSide;
    if (a.k === 'escape' && a.mode !== 'water' && a.mode !== 'earth') this.flipT = .55; this.flipM = .55; /* flips remember their own length so the spin and the tuck start from zero instead of popping in partway (wall-jump and recovery flips are shorter) */
    this.castAnim = castAnimOf(this.el, a); if (!a.anim && this.castAnim && a.k !== 'escape') { this.castT = this.castMax = this.castAnim === 'grab' ? .42 : .34; }
    const flat = new V3(aim.x, 0, aim.z); if (flat.lengthSq() < 1e-6) flat.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); flat.normalize();
    this.yaw = Math.atan2(flat.x, flat.z); this.aim.copy(aim).normalize();
    const o = origin || this.pos.clone().add(new V3(0, 1.4, 0)).addScaledVector(flat, .9);
    if (a.k !== 'escape' && a.k !== 'pound' && a.k !== 'taunt') sourceFx(this, a, o, flat);
    if (this.vanish > 0 && a.k !== 'vanish' && a.k !== 'sandstorm' && a.k !== 'escape' && a.k !== 'taunt') { this.vanish = 0; this.backstab = .8; }
    switch (a.k) {
      case 'proj': spawnProj(this, a, o, aim); break;
      case 'spread': { if (a.ult && a.shape === 'fire' && !replay) ultFx(this, { vis: 'inferno', rad: 13 }); const ad = a.flat ? flat.clone() : aim; for (let j = 0; j < a.count; j++) spawnProj(this, a, o, ad.clone().applyAxisAngle(UP, (j / (a.count - 1) - .5) * a.arc * 2)); break; }
      case 'quake': quake(this, a); break;
      case 'tower': spawnTower(this, a); break;
      case 'chain': chainZap(this, a, o, aim); break;
      case 'blink': blink(this, a, flat, replay); break;
      case 'storm': for (let j = 0; j < a.strikes; j++) strikes.push({ t: .15 + j * a.dur / a.strikes, o: this, a }); if (a.ult) ultFx(this, { vis: 'storm', dur: a.dur, thor: this.el === 'thor' }); break;
      case 'dolphins': { const side = new V3(flat.z, 0, -flat.x); for (let j = 0; j < a.count; j++) { const off = (j - (a.count - 1) / 2) * 2.2; const st = this.pos.clone().addScaledVector(flat, 2.5).addScaledVector(side, off).setY(.4); burst(st, 'sea', 10); spawnProj(this, { ...a, shape: 'dolphin', spd: 1, r: .9, grav: 22, life: 2 }, st, flat.clone().multiplyScalar(17).add(new V3(0, 11, 0)).addScaledVector(side, -off * .4), true); } break; }
      case 'lash': lash(this, a, flat); break;
      case 'escape': escape(this, a, flat, replay); break;
      case 'wall': spawnWall(this, a, flat, o); break;
      case 'armor': this.armor = a.dur; this.armorA = a; break;
      case 'dash': if (!replay) { this.kb.addScaledVector(flat, a.pow); this.vy = Math.max(this.vy, a.up); } this.dashT = .35; this.dashA = a; this.rammed = new Set(); if (this.grounded && !REPLAY) { const bx = -flat.x, bz = -flat.z, n = FXK < .6 ? 6 : 12; for (let i = 0; i < n; i++) dust.emit(this.pos.clone().setY((this.floor || 0) + .1).add(rv(.25, 0)), new V3(bx * R(2, 5), R(.3, 1.4), bz * R(2, 5)).add(rv(1, 0)), COL.dirt2, R(.25, .45), R(.35, .55), 0, .6, 1); } /* dashing off the ground blasts a fan of dust back from the feet */ break;
      case 'grab': doGrab(this, a, flat); break;
      case 'stream': this.streamT = a.dur; this.streamA = a; this.streamAcc = 0; break;
      case 'whip': whip(this, a, o, aim); break;
      case 'vanish': case 'aegis': case 'quicksand': case 'sandstorm': newKinds(this, a, flat, o, aim, replay); break;
      case 'taunt': { this.tauntT = 1.2; const ls = TAUNT_LINES[this.el] || ['Come on!'], line = ls[Math.floor(Math.random() * ls.length)]; if (this.kind === 'local' && !REPLAY) say(this, line, true); popNum(this.pos.clone().add(new V3(0, 2.6, 0)), line, '#' + new THREE.Color(this.E.col).getHexString()); burst(this.pos.clone().add(new V3(0, 1, 0)), srcEl(this.el) === 'fire' ? 'fire' : srcEl(this.el) === 'earth' ? 'rock' : srcEl(this.el) === 'water' ? 'ice' : 'air', 14); break; }
      case 'pound': if (!replay) { this.vy = -34; this.kb.set(0, 0, 0); this.hv.multiplyScalar(.2); } this.pound = a; this.castT = 0; break;
      case 'leap': if (a.bloom) addZone({ kind: 'heal', p: this.pos.clone(), rad: a.bloom.rad, t: a.bloom.dur, team: this.team, o: this, heal: a.bloom.heal, col: 0x6ad06a }); if (!replay) { this.vy = a.up; this.kb.addScaledVector(flat, a.fwd); this.hover = 1.1; } this.slam = a.slam; this.airT = 0; burst(this.pos.clone(), 'air', 18); break;
      case 'burrow': this.burrow = a.dur; this.burrowA = a; burst(this.pos.clone().setY(.3), 'rock', 20); break;
    }
    if (this.kind === 'local' && !REPLAY) { const L = locals.find(l => l.f === this); if (L) callout(L, a.n); if (tut) tutEvent('cast', i); }
    if (a.ult || a.ac) feed(`${this.name} used ${a.n}`);
    if (a.fin) burst(this.pos.clone().setY(1.2), 'air', 10);
    if (!replay) netCast(this, i, o, aim, mods);
    recCast(this, i, o, aim, mods);
    sfx(a, this);
    return true;
  }
  emerge() {
    const a = this.burrowA || this.E.ab[3];
    if (a.water) { for (let k = 0; k < 40; k++) dust.emit(this.pos.clone().setY(.3), rv(4, 7), k % 2 ? COL.ice : COL.ice2, R(.3, .6), R(.5, .9), 14); shock(this.pos.clone().setY(.08), 0x7ad0ff, a.rad, .4); sfxImpact(this.pos, 'ice'); } else burst(this.pos.clone().setY(.5), 'rock', 30);
    if (this.auth) this.vy = a.geyser ? 15 : 9;
    this._emT = .6;
    this.burrowA = null;
    for (const f of fighters) if (f.team !== this.team && f.alive && f.pos.distanceTo(this.pos) < a.rad) { const d = f.pos.clone().sub(this.pos).setY(0).normalize(); f.hurt(a.dmg, d, 9, this, a); if (f.auth) f.vy = 10; }
  }
  step(dt) {
    const b = this.body;
    if (!(Number.isFinite(this.pos.x) && Number.isFinite(this.pos.y) && Number.isFinite(this.pos.z))) { if (Number.isFinite(this.prev.x) && Number.isFinite(this.prev.y) && Number.isFinite(this.prev.z)) this.pos.copy(this.prev); else this.pos.set(0, 0, 0); this.hv.set(0, 0, 0); this.kb.set(0, 0, 0); this.vy = 0; } // safety net: a bad number from any input or effect never makes a fighter vanish for the rest of the match
    this.v.subVectors(this.pos, this.prev).divideScalar(Math.max(dt, 1e-4)); this.prev.copy(this.pos);
    for (let i = 0; i < this.cd.length; i++) this.cd[i] = Math.max(0, this.cd[i] - dt);
    this.flowT -= dt; if (this.flowT <= 0) this.flow = Math.min(100, this.flow + 24 * dt);
    b.hand.visible = false;
    if (!this.alive) {
      // knocked out: topple the way the final blow pushed, land with a thud and a little bounce
      if (this.koT == null) { this.koT = 0; const d = this.hitDir; let lz = -1, lx = 0; if (d) { const ry = b.g.rotation.y; lz = d.x * Math.sin(ry) + d.z * Math.cos(ry); lx = d.x * Math.cos(ry) - d.z * Math.sin(ry); const n = Math.hypot(lx, lz) || 1; lx /= n; lz /= n; } this.koDir = [lx, lz]; this.koR = [b.g.rotation.x, b.g.rotation.z]; }
      const kt = this.koT += dt, kp = Math.min(1, kt / .5), ang = Math.PI / 2 * kp * kp - (kt > .5 && kt < .8 ? Math.sin((kt - .5) / .3 * Math.PI) * .14 : 0);
      if (kt >= .5 && !this.koLand) { this.koLand = true; if (!REPLAY) { dustRing(this.pos, 16, 3.5); decal(this.pos, 0x1a140e, 1.3, 5, .4, false, 'crack'); } }
      if (kt < .5) this.koLand = false;
      b.g.rotation.x = this.koR[0] + ang * this.koDir[1]; b.g.rotation.z = this.koR[1] - ang * this.koDir[0]; b.g.position.y = Math.max(.15, b.g.position.y - dt);
      if (b.model) b.mixer.timeScale = 0;
      if (b.model && b.bones.rArm && kt < 1.4) koLimbs(this, b, kt, dt);
      for (const k in this.shells) this.shells[k].visible = false;
      b.ring.visible = false; if (b.blob) b.blob.visible = false;
      return;
    }
    b.ring.visible = true; if (b.model) b.mixer.timeScale = 1;
    this.wallT -= dt;
    this.castT -= dt; this.flash -= dt; this.slow -= dt; this.armor -= dt; this.dashT -= dt;
    this.root -= dt; if (this.splatT > 0) this.splatT -= dt; this.chillT -= dt; if (this.dodgeT > 0 && this.dodgeT - dt <= 0 && (this.dodgeMax || 0) > .3 && this.grounded && this.alive) this._drT = .34; this.dodgeT -= dt; this.dodgeCd -= dt;
    if (this.dodgeT > 0 && PR(.6)) { if (this._dgE !== this.el) { this._dgE = this.el; this._dgC = new THREE.Color(ELS[this.el] ? ELS[this.el].col : 0xffffff).lerp(new THREE.Color(1, 1, 1), .6); } dust.emit(this.pos.clone().add(rv(.3, .6)), rv(.5).addScaledVector(this.dodgeDir || _cp5.set(0, 0, 0), -1.2), this._dgC, R(.3, .55), .3, 0, .4, 1.3); } /* the dodge's wake is a pale wash of the fighter's own colour streaming back off the body, not a flat white puff */
    if (this.streamT > 0) {
      this.streamT -= dt; const a = this.streamA;
      if (this.kind !== 'local') this.aim.set(Math.sin(this.yaw), this.aim.y, Math.cos(this.yaw)).normalize();
      this.castT = .1; this.streamAcc += dt * a.rate;
      const flat = new V3(this.aim.x, 0, this.aim.z).normalize();
      while (this.streamAcc >= 1) { this.streamAcc--; const d = this.aim.clone().add(rv(a.jitter)).normalize(); spawnProj(this, a, this.pos.clone().add(new V3(0, 1.35, 0)).addScaledVector(flat, .8), d); }
    }
    if (this.burn > 0) { this.burn -= dt; if (this.auth && state === 'play') { this.hp -= 5 * dt; if (this.hp <= 0) this.die(null); } if (Math.random() < dt * 20) glow.emit(this.pos.clone().add(rv(.4, 1.2)), new V3(0, 2, 0), COL.fire, .4, .4); }
    if (this.diving && this.grounded && this.alive) { const da = this.diving; this.diving = false; this.burrow = .9; this.burrowA = { dur: .9, dmg: da.dmg || 6, rad: da.rad || 3, water: 1, geyser: da.geyser }; for (let k = 0; k < 24; k++) dust.emit(this.pos.clone().setY(.2), rv(5, 4), COL.ice, R(.3, .6), .6, 14); }
    if (this.grounded) this.glide = false;
    if (this.E.god && this.alive && Math.random() < dt * 8) { const hp = this.pos.clone().add(new V3(R(-.5, .5), R(.8, 1.8), R(-.5, .5))); this.el === 'zeus' ? glow.emit(hp, rv(1.5), COL.bolt, R(.12, .25), .2) : this.el === 'thor' ? glow.emit(hp, rv(1.5), COL.ice, R(.12, .25), .2) : dust.emit(hp, new V3(0, -1, 0), COL.sea, R(.1, .2), .5, 6, .8); }
    if (this.halo) { this.halo.rotation.z += dt * 2; this.halo.position.y = 2.15 + Math.sin(GT.value * 2) * .04; }
    if (!this.alive) return;
    if (this.burrow > 0) {
      this.burrow -= dt;
      for (let _pn = PN(dt * 30); _pn > 0; _pn--) dust.emit(this.pos.clone().add(rv(.6, .3)).setY(.2), rv(2, 3), this.burrowA && this.burrowA.water ? COL.ice2 : COL.dirt, R(.3, .6), .6, 12);
      if (this.burrow <= 0) this.emerge();
    }
    burrowTick(this, dt);
    let speedNow;
    if (this.auth) {
      if (this.vy <= 0) this.jumpCut = false;
      const frozen = state !== 'play';
      const spd = frozen || this.root > 0 ? 0 : 8.5 * (this.E.spd || 1) * (this.sprint ? (this.trav ? 1.55 : 1.35) : 1) * (this.slideT > 0 ? .5 : 1) * (this.slow > 0 ? .5 : 1) * (this.burrow > 0 ? 1.6 : 1) * (this.streamT > 0 ? .45 : 1) * (this.blocking ? .35 : 1) * (this.haste > 0 ? 1.3 : 1) * (this.charging > 0 ? .55 : 1);
      // Movement feel: quick but smooth acceleration on the ground, momentum in the air
      // pivot: reverse hard while sprinting and you plant a foot and spin around, keeping most of your speed instead of slowing to a stop first
      { this.pivotCd = (this.pivotCd || 0) - dt; if (this.pivotT > 0) this.pivotT -= dt;
        const hs = Math.hypot(this.hv.x, this.hv.z), ml = this.mv.length();
        if (this.grounded && spd > 0 && this.sprint && hs > 8 && ml > .7 && this.pivotCd <= 0 && this.slideT <= 0 && this.dodgeT <= 0 && (this.hv.x * this.mv.x + this.hv.z * this.mv.z) / (hs * ml) < -.55) {
          const ox = this.hv.x / hs, oz = this.hv.z / hs; this.hv.set(this.mv.x / ml, 0, this.mv.z / ml).multiplyScalar(hs * .72); this.pivotT = .24; this.pivotCd = .45; this.pivotS = Math.sign(ox * this.mv.z - oz * this.mv.x) || 1; { const a0 = Math.atan2(ox, oz), a1 = Math.atan2(this.mv.x, this.mv.z), da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), st = a0 - this.pivotS * Math.PI / 2, rr = .34, sl = Math.abs(da) * rr / 4 * 1.35 + .06; for (let q = 0; q < 4; q++) { const ph = st + da * (q + .5) / 4; addSkid(this, this.pos.x + Math.sin(ph) * rr, this.pos.z + Math.cos(ph) * rr, ph + Math.PI / 2, sl, .22); } } // a sprint pivot grinds a short crescent into the ground where the braced foot swings the body round
          for (let k = 0; k < 12; k++) dust.emit(this.pos.clone().setY((this.floor || 0) + .12).add(rv(.3, 0)), new V3(ox, 0, oz).multiplyScalar(R(2, 4)).add(new V3(0, R(.5, 1.4), 0)), COL.dirt2, R(.3, .55), R(.35, .55), 0, .6, 1);
          if (typeof sfxLand === 'function') sfxLand(this); } }
      // moved by the exact distance covered over the frame (not the end-of-frame speed), so a slow phone and a fast screen run, stop and get knocked back the same distance
      let dxh, dzh;
      if (spd === 0 || this.burrow > 0) { this.hv.set(this.mv.x * spd, 0, this.mv.z * spd); dxh = this.hv.x * dt; dzh = this.hv.z * dt; }
      else { const g = this.grounded, acc = g ? (this.slideT > 0 ? 1.2 : (this.mv.lengthSq() > .01 ? 16 : 22)) * (onIce(this) ? .16 : 1) : 6, E = Math.exp(-acc * dt), tx = this.mv.x * spd, tz = this.mv.z * spd, hx0 = this.hv.x, hz0 = this.hv.z, q = (1 - E) / acc;
        this.hv.lerp(tmpMv.set(tx, 0, tz), 1 - E); dxh = tx * dt + (hx0 - tx) * q; dzh = tz * dt + (hz0 - tz) * q; }
      if (this.hangT > 0) { this.hv.set(0, 0, 0); this.kb.set(0, 0, 0); dxh = dzh = 0; } else if (this.mantleT > .05) { this.hv.set(0, 0, 0); dxh = dzh = 0; }
      { const kd = this.grounded ? 5 : 1.6, Ek = Math.exp(-kd * dt), qk = (1 - Ek) / kd;
        this._fx = this.pos.x; this._fz = this.pos.z; this.pos.x += dxh + this.kb.x * qk; this.pos.z += dzh + this.kb.z * qk; this.kb.multiplyScalar(Ek); }
      if (this.grounded && !REPLAY && this.alive) { const ks = this.kb.x * this.kb.x + this.kb.z * this.kb.z; if (ks > 20) { const kl = Math.sqrt(ks); if (Math.random() < Math.min(.9, kl / 12)) dust.emit(this.pos.clone().setY((this.floor || 0) + .08).add(rv(.18, 0)), new V3(this.kb.x * .12, R(.4, 1), this.kb.z * .12).add(rv(.4, 0)), COL.dirt2, R(.2, .36), R(.3, .45), 0, .6, 1); this._skidD = (this._skidD || 0) + kl * dt; if (ks > 30 && this._skidD > .7) { this._skidD = 0; if (!(this.dodgeT > 0) && !(this.dashT > 0) && !(this.slideT > 0) && !(this.rollT > 0)) skidPair(this, Math.atan2(this.kb.x, this.kb.z), .78, -.78); } } } // the feet plough two unbroken drag lines along the whole length of the push, instead of a scatter of round smudges // knocked back along the ground: the feet scrape a trail of dust and leave scuff marks, so the push reads as a slide instead of gliding
      this.coyote = this.grounded ? .12 : this.coyote - dt;
      { const vy0 = this.vy; this.vy -= (this.vy < 0 && !this.glide ? 40 : 32) * dt; if (this.vy < -32) this.vy = -32; this.pos.y += (vy0 + this.vy) * .5 * dt; }
      if (this.hangT > 0) { this.pos.y = this.hangY; this.vy = 0; this.hangT -= dt; if (this.hangT <= 0 || !this.alive || this.root > 0 || this.launched > 0) ledgeMantle(this); }
      const g0 = this.pos.y >= (this.floor || 0) - .08 && this.pos.y <= (this.floor || 0) + .05 && this.vy <= .5;
      this.floor = Math.max(towerFloor(this), wallFloor(this));
      if (g0 && this.pos.y - this.floor > .06 && this.pos.y - this.floor < 1.4 && this.vy <= .5 && this.alive && !(this.launched > 0)) { this._sdT = .4; this._sdH = this.pos.y - this.floor; }
      this.slideT -= dt; this.climbT -= dt;
      if (this.grounded) { this.airDash = false; if (!this.wasGr) this.landedAt = GT.value; else if ((this.gT || 0) > .3) this.hopN = 0; } this.wasGr = this.grounded;
      if (this.pound && this.pos.y <= this.floor + .001) { const pa = this.pound; this.pound = false; this.heroT = .5; gust(this, pa); shock(this.pos.clone().setY((this.floor || 0) + .08), ELS[this.el] ? ELS[this.el].col : 0xffffff, pa.rad, .4); burst(this.pos.clone().setY(.2), 'rock', 16); shakeAt(this.pos, .6, 12); sfxImpact(this.pos, 'rock'); }
      if (g0 && this.floor - this.pos.y > .06 && this.floor - this.pos.y < .75 && this.alive) { const su = this.floor - this.pos.y; this._suY = Math.min(.6, (this._suY || 0) + su); if (su > .15 && !REPLAY) { const fw = _jr.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); for (let k = 0; k < (FXK < .6 ? 3 : 6); k++) dust.emit(new V3(this.pos.x + fw.x * .25 + R(-.25, .25), this.floor + .04, this.pos.z + fw.z * .25 + R(-.25, .25)), new V3(R(-.8, .8), R(.3, .9), R(-.8, .8)), COL.dirt2, R(.15, .28), R(.3, .5), 2, .5, 1.4); } }
      if (this.pos.y < this.floor) { if (this.vy < -14) burst(this.pos.clone(), 'rock', 6); this.pos.y = this.floor; this.vy = Math.max(0, this.vy); }
      const preX = this.pos.x, preZ = this.pos.z;
      const d = Math.hypot(this.pos.x, this.pos.z);
      if (d > ARENA) { this.pos.x *= ARENA / d; this.pos.z *= ARENA / d; }
      towerPush(this);
      if (this.kind !== 'puppet' && !this.grounded && this.climbT <= 0 && !(this.hangT > 0) && this.vy < 3 && !(this.launched > 0) && !this.pound && this.mv.lengthSq() > .1) for (const t of towers) { const dx = t.p.x - this.pos.x, dz = t.p.z - this.pos.z, dd = Math.hypot(dx, dz), dh = t.top - this.pos.y; if (dd < t.r + .7 && dh > 1.2 && dh < 3.4 && (this.mv.x * dx + this.mv.z * dz) > 0) { ledgeGrab(this, t.top, dx / dd, dz / dd); break; } }
      for (const w of walls) {
        if (this.pos.y >= w.h - .05) continue;
        if (this.grounded && w.mat !== 'air' && w.h - this.pos.y <= .5) continue; // a knee-high ledge (a step, a slab of broken paving, a heap of rubble) is walked straight up onto
        const c = Math.cos(w.yaw), s = Math.sin(w.yaw), dx = this.pos.x - w.p.x, dz = this.pos.z - w.p.z;
        let lx = dx * c - dz * s, lz = dx * s + dz * c;
        const hw = w.w / 2 + .5, hd = w.d / 2 + .5;
        if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
          // push out through the face we came in by (where we were at the start of the frame), not just the nearest one, so running along a wall or round its corner slides smoothly instead of snapping, the same at any frame rate
          const ox = this._fx ?? this.pos.x, oz = this._fz ?? this.pos.z, odx = ox - w.p.x, odz = oz - w.p.z, olx = odx * c - odz * s, olz = odx * s + odz * c, outX = Math.abs(olx) >= hw - 1e-3, outZ = Math.abs(olz) >= hd - 1e-3;
          const pushX = outX && !outZ ? true : outZ && !outX ? false : hw - Math.abs(lx) < hd - Math.abs(lz);
          if (pushX) lx = Math.sign((outX ? olx : lx) || 1) * hw; else lz = Math.sign((outZ ? olz : lz) || 1) * hd;
          this.pos.x = w.p.x + lx * c + lz * s; this.pos.z = w.p.z - lx * s + lz * c;
          { const sg = pushX ? Math.sign(lx) : Math.sign(lz), nx = pushX ? c * sg : s * sg, nz = pushX ? -s * sg : c * sg, vn = this.hv.x * nx + this.hv.z * nz; if ((this.grounded ? vn < -4.5 && !(this.dodgeT > 0) : vn < -6.5 && this.pos.y < w.h - 1 && (this.dashT > 0 || (this.dodgeT > 0 && this.dodgeMax === .18))) && this.alive && w.h > 1.4 && !w.low && w.mat !== 'air' && !(this._brT > 0) && !(this.slideT > 0)) { this._brT = .42; this._brF = 0; this._brN = (this._brN || new V3()).set(nx, 0, nz); } if (vn < 0) { this.hv.x -= nx * vn; this.hv.z -= nz * vn; } } // stop pressing into the wall: only the speed along it is kept
          if (this.auth && this.alive && w.mat !== 'air' && state === 'play' && !REPLAY && (this.splatT || 0) <= 0 && this.lastHit && this.lastHit.o && this.lastHit.o.team !== this.team && GT.value - this.lastHit.t < .8 && this.kb.x * this.kb.x + this.kb.z * this.kb.z > 100) wallSplat(this, w);
          const dh = w.h - this.pos.y;
          if (!this.grounded && this.kind !== 'puppet' && w.mat !== 'air' && dh > 0 && dh < 2.4 && this.climbT <= 0 && w.h < 7 && this.mv.lengthSq() > .1) {
            this.climbT = .6; this.vy = Math.sqrt(2 * 32 * (dh + .4)); this.kb.set(w.p.x - this.pos.x, 0, w.p.z - this.pos.z).setLength(5);
            for (let k = 0; k < 8; k++) dust.emit(this.pos.clone().setY(w.h).add(rv(.4, 0)), rv(1, 1), COL.dirt2, R(.3, .5), .4, 0, .6, 1);
            if (this.kind === 'local') { const L = locals.find(l => l.f === this); if (L) callout(L, 'Ledge climb'); }
          }
          else if (!this.grounded && this.kind !== 'puppet' && w.mat !== 'air' && dh >= 2.4 && dh < 3.4 && w.h < 7 && this.climbT <= 0 && !(this.hangT > 0) && this.vy < 3 && !(this.launched > 0) && !this.pound && this.mv.lengthSq() > .1) { const vx = w.p.x - this.pos.x, vz = w.p.z - this.pos.z, vl = Math.hypot(vx, vz) || 1; ledgeGrab(this, w.h, vx / vl, vz / vl); }
        }
      }
      { const px = this.pos.x - preX, pz = this.pos.z - preZ, pl = Math.hypot(px, pz); if (pl > 1e-4 || d > ARENA - .05) { this.wallN.set(pl > 1e-4 ? px / pl : -this.pos.x / d, 0, pl > 1e-4 ? pz / pl : -this.pos.z / d); this.wallT = .3; } }
      if (this.grounded) this.wallJ = 0;
      // wall run: sprint into a wall (or the arena edge) in the air and you run along it for up to a second
      if (this.grounded || this.root > 0) { this.wallRun = 0; this.wrBudget = 1; }
      else if (this.kind !== 'puppet') {
        const hs = Math.hypot(this.hv.x, this.hv.z);
        if (!(this.wallRun > 0) && this.wallT > .25 && this.sprint && hs > 7 && this.vy < 8 && (this.wrBudget ?? 1) > .25 && !this.pound && this.burrow <= 0) {
          this.wallRun = 1; if (this.kind === 'local') { const L = locals.find(l => l.f === this); if (L) callout(L, 'Wall run'); }
        }
        if (this.wallRun > 0) {
          this.wallRun -= dt; this.wrBudget = (this.wrBudget ?? 1) - dt;
          const n = this.wallN, dn = this.hv.x * n.x + this.hv.z * n.z;
          this.hv.x -= n.x * (dn + 2); this.hv.z -= n.z * (dn + 2);
          this.vy = Math.max(this.vy, this.wallRun > .45 ? 1.2 : -2.5); this.wallT = .3;
          if (this.wrBudget <= 0 || this.mv.lengthSq() < .05) this.wallRun = 0;
          if (PR(.6)) dust.emit(this.pos.clone().addScaledVector(n, -.45).add(rv(.15, .2)), n.clone().multiplyScalar(1.2).add(new V3(0, .4, 0)), COL.dirt2, R(.2, .4), .35, 0, .6, 1);
        }
      }
      // wall slide: hold toward a wall in the air and you grip it, sliding down slowly with sparks and dust, ready to wall jump off
      { const n = this.wallN, into = this.mv.x * n.x + this.mv.z * n.z, was = this.wallSlide;
        this.wallSlide = !this.grounded && this.kind !== 'puppet' && this.wallT > .2 && !(this.wallRun > 0) && into < -.45 && this.vy < 0 && !(this.launched > 0) && !this.pound && this.burrow <= 0 && this.root <= 0 && !this.glide && this.pos.y - (this.floor || 0) > .5;
        if (this.wallSlide) {
          this.vy = Math.max(this.vy, was ? -3.4 : this.vy * .35); this.hv.multiplyScalar(Math.exp(-6 * dt)); this.kb.multiplyScalar(Math.exp(-6 * dt));
          if (!was) { for (let k = 0; k < 8; k++) dust.emit(this.pos.clone().setY(this.pos.y + 1.2).addScaledVector(n, -.45).add(rv(.2, .3)), n.clone().multiplyScalar(1.5).add(new V3(0, .6, 0)), COL.dirt2, R(.25, .45), .4, 0, .6, 1); if (this.kind === 'local') { const L = locals.find(l => l.f === this); if (L) callout(L, 'Wall slide'); } }
          this._wsD = (this._wsD || 0) + Math.max(0, -this.vy) * dt; if (!was) this._wsD = .3; if (this._wsD > .42 && !REPLAY) { this._wsD = 0; wallScrape(this, n); }
          if (PR(.55)) dust.emit(this.pos.clone().setY(this.pos.y + R(.2, 1.4)).addScaledVector(n, -.42).add(rv(.12, 0)), n.clone().multiplyScalar(.8).add(new V3(0, 1.1, 0)), COL.dirt2, R(.18, .32), .35, 0, .6, 1);
          { const wk = WALL_FX[MAPK] || 'spark', q = this.pos.clone().setY(this.pos.y + R(.15, .5)).addScaledVector(n, -.4); // what scrapes off under the hands and feet depends on what the wall is made of
            if (wk === 'spark') { if (PR(.3)) glow.emit(q, n.clone().multiplyScalar(2).add(rv(1, 1.5)), COL.fire2, R(.04, .08), R(.15, .3), 9); }
            else if (wk === 'metal') { if (PR(.6)) glow.emit(q, n.clone().multiplyScalar(2.4).add(rv(1.4, 2)), Math.random() < .5 ? COL.fire2 : COL.bolt, R(.03, .07), R(.18, .34), 14); }
            else if (wk === 'frost') { if (PR(.5)) glow.emit(q, n.clone().multiplyScalar(1.2).add(rv(.6, .8)), COL.ice, R(.05, .1), R(.3, .5), 2); if (PR(.3)) dust.emit(q.clone(), n.clone().add(new V3(0, .8, 0)), COL.ice2, R(.15, .28), .5, 0, .5, 1); }
            else if (wk === 'wood') { if (PR(.45)) dust.emit(q, n.clone().multiplyScalar(1.4).add(rv(.6, 1.2)), COL.splinter || (COL.splinter = C(0x8a6440)), R(.05, .09), R(.35, .5), 14, 1, 0); }
            else if (wk === 'leaf') { if (PR(.35)) dust.emit(q.clone().setY(this.pos.y + R(.6, 1.6)), n.clone().add(rv(.6, .3)), COL.leafy || (COL.leafy = C(0x4f8a2e)), R(.08, .14), R(.6, .9), 2.5, 1, 0); }
            else if (wk === 'sand') { if (PR(.5)) dust.emit(q, n.clone().multiplyScalar(.6).add(new V3(0, -.4, 0)), COL.dirt2, R(.12, .24), R(.4, .6), 8, .7, .6); } }
        } }
      if (this.blocking) { this.flow = Math.max(0, this.flow - 4 * dt); this.flowT = Math.max(this.flowT, .3); if (this.flow <= 0 || this.burrow > 0 || !this.alive) this.blocking = false; }
      if (this.kind === 'bot') { this.botBlock -= dt; this.blocking = this.botBlock > 0 && this.flow > 5; }
      speedNow = Math.hypot(this.hv.x, this.hv.z);
    } else {
      if (this.net) {
        // prediction: extrapolate from the last update along the fighter's estimated velocity, then ease toward it
        const n = this.net, ahead = n.t ? Math.min(.25, (performance.now() - n.t) / 1000 + netLead()) : 0;
        const tg = _np.copy(n.p).addScaledVector(n.v, this.alive ? ahead : 0);
        if (n.v.y < 0) tg.y = Math.max(0, n.p.y - .6, tg.y);
        if (this.pos.distanceTo(tg) > 8) this.pos.copy(tg); else this.pos.lerp(tg, 1 - Math.exp(-16 * dt));
        let dy = n.yaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * (1 - Math.exp(-20 * dt));
        speedNow = Math.hypot(n.v.x, n.v.z);
      } else speedNow = Math.hypot(this.v.x, this.v.z);
    }
    if (this.dashT > 0) {
      { const el = this.el, DT = COL._dt || (COL._dt = { earth: [0, C(0xa08060)], sand: [0, C(0xd8b878)], metal: [1, C(0xd8dee8)], plant: [0, C(0x6aa648)], shadow: [0, C(0x3a2c50)], light: [1, C(0xfff0c0)], zeus: [1, COL.bolt], thor: [1, C(0xa8d8ff)], air: [0, COL.airT], water: [0, COL.ice], poseidon: [0, COL.sea], fire: [1, COL.fire] }), t = DT[el] || [0, COL.ice];
        for (let i = 0; i < 3; i++) (t[0] ? glow : dust).emit(this.pos.clone().add(rv(.3, .8)), rv(1), i === 2 && el === 'fire' ? COL.fire2 : t[1], t[0] ? R(.25, .5) : R(.4, .8), .4, el === 'shadow' ? -.5 : 0, t[0] ? .7 : .8, el === 'shadow' ? 1.6 : 0); } /* a dash leaves a trail of the fighter's own element: grit for Earth, sand, sparks of steel, leaves, dark mist, light, crackling blue, wisps of air, spray, flame */
      const da = this.dashA || {};
      if (da.trail === 'fire') { this.trailT -= dt; if (this.trailT <= 0) { this.trailT = .05; hazards.push({ p: this.pos.clone().setY(0), team: this.team, o: this, life: 3, tick: 0 }); } }
      if (da.ram) { for (let i = 0; i < 6; i++) dust.emit(this.pos.clone().add(rv(1, .4)).setY(R(.2, 1.4)), rv(3, 3), i % 2 ? COL.ice : COL.ice2, R(.4, .8), .5, 6); for (const f of fighters) if (f.team !== this.team && f.alive && !this.rammed.has(f) && f.pos.distanceTo(this.pos) < 2) { this.rammed.add(f); const side = f.pos.clone().sub(this.pos).setY(0).normalize(); f.hurt(da.ram.dmg, side, da.ram.kb, this, da); } }
    }
    if (this.slam) { if (this.pos.y > .4) this.airT += dt; else if (this.airT > .3) { gust(this, this.slam); shock(this.pos.clone().setY(.08), 0xffffff, this.slam.rad, .4); shakeAt(this.pos, .5, 10); sfxImpact(this.pos, 'air'); this.slam = false; } }
    let dy = this.yaw - b.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    { let st = dy * Math.min(1, dt * 22); if (this.grounded && this.alive && !(this.castT > 0) && !(this.dodgeT > 0) && !this.blocking && this.knockT <= 0) { const cap = dt * 15; if (Math.abs(st) > cap) st = Math.sign(st) * cap; } b.g.rotation.y += st; { const rem = this.grounded && this.alive ? Math.max(-1.3, Math.min(1.3, dy - st)) : 0; this._tnR = (this._tnR || 0) + ((Math.abs(rem) > .35 ? rem : 0) - (this._tnR || 0)) * Math.min(1, dt * 16);  if (Math.abs(rem) > .8 && !this._tnD && !REPLAY && this.body && this.hv && Math.hypot(this.hv.x, this.hv.z) > 3) { this._tnD = 1; footPuff(this, rem > 0 ? 0 : 1, 1.1); if (typeof skidPair === 'function') skidPair(this, this.yaw + Math.PI, .4, -.2); } else if (Math.abs(rem) < .2) this._tnD = 0; /* the planted foot scuffs a puff of grit and a short scrape as the body swings round */ } } /* a sharp about-turn on the ground swings the body round over a short beat (about a fifth of a second for a full reversal) instead of spinning it most of the way in two frames; casting, dodging and blocking still face round at once so aim always matches the body */
    if (this.shield) { const bon = this.blocking && this.alive; this._shO = bon ? 1 : Math.max(0, (this._shO || 0) - dt / .12); this.shield.visible = this._shO > 0; if (this.shield.visible) { const t = Math.min(1, (GT.value - this.blockStart) / .2), c1 = 2.2, y = t - 1, k = bon ? .35 + .65 * (1 + (c1 + 1) * y * y * y + c1 * y * y) : this._shO * (1 + (1 - this._shO) * .25); this.shield.scale.set(k, k, k); /* the shield springs open with a little overshoot when the block goes up and folds away quickly when it drops, instead of popping in and out */ const u = this.shield.material.uniforms; if (u) { u.op.value = (.9 + Math.sin(GT.value * 10) * .1) * (bon ? 1 : this._shO); u.hit.value = Math.max(0, u.hit.value - 1 / 60 * 2.5); } } }
    b.g.position.set(this.pos.x, this.burrow > 0 ? -2.2 : this.pos.y - (this.dodgeT > 0 ? Math.sin(Math.max(0, this.dodgeT) / (this.dodgeMax || .35) * Math.PI) * .45 : 0), this.pos.z);
    if (this.dodgeT > 0 && this.dodgeDir) { const ry = b.g.rotation.y; this._dlz = this.dodgeDir.x * Math.sin(ry) + this.dodgeDir.z * Math.cos(ry); this._dlx = this.dodgeDir.x * Math.cos(ry) - this.dodgeDir.z * Math.sin(ry); } // which way the dodge goes, seen from the body
    b.g.rotation.x = this.dodgeT > 0 ? Math.sin(Math.max(0, this.dodgeT) / (this.dodgeMax || .35) * Math.PI) * .7 * (this._dlz ?? 1) : this.slideT > 0 ? -.5 * (u => u * u * (3 - 2 * u))(Math.max(0, Math.min(1, this.slideT / .15, (.6 - this.slideT) / .2))) : this._slF > 0 ? -.5 * (this._slE || 0) * (u => u * u * (3 - 2 * u))(this._slF / .14) : 0; /* the slide's backward tilt and pose ease in from nothing instead of jumping a fifth of the way in on the first frame */
    { this._hgW = (this._hgW || 0) + ((this.hangT > 0 ? 1 : 0) - (this._hgW || 0)) * (1 - Math.exp(-dt * (this.hangT > 0 ? 16 : 10))); if (this._hgW > .01) { b.g.rotation.x += .18 * this._hgW; if (this.hangT > 0) b.g.position.y += Math.sin(GT.value * 18) * .015; } } /* the forward tip of a ledge hang blends in on the catch and back out on the pull-up */
    if (this.mantleT > 0) { this.mantleT -= dt; const k = Math.sin(Math.max(0, this.mantleT) / .35 * Math.PI); b.g.rotation.x += k * .5; }
    if (this.climbT > .25 && this.hangN && !REPLAY && b.bones.rArm && PR(FXK < .6 ? .35 : .75)) { const sb = styleBones(b), ft = Math.random() < .5 ? sb.lFoot : sb.rFoot; if (ft) { const fp = ft.getWorldPosition(_cp3), n = this.hangN; dust.emit(fp.clone().addScaledVector(n, .1), new V3(-n.x * R(.6, 1.4) + R(-.4, .4), -R(.8, 2), -n.z * R(.6, 1.4) + R(-.4, .4)), COL.dirt2, R(.16, .28), R(.35, .5), 0, .55, 1); } } // pulling up, the feet scrabble against the wall and kick grit down off it
    if (this._bskT > 0) { this._bskT -= dt; const u = 1 - Math.max(0, this._bskT) / .24, k = Math.sin(u * Math.PI) * (this._bskK || .6), d = this._bskD, ry = b.g.rotation.y, lz = d.x * Math.sin(ry) + d.z * Math.cos(ry), lx = d.x * Math.cos(ry) - d.z * Math.sin(ry); b.g.rotation.x += lz * .22 * k; b.g.rotation.z -= lx * .18 * k; b.g.position.y -= .07 * k; if (this.grounded && !REPLAY && u < .75 && Math.random() < (FXK < .6 ? .5 : 1)) { const sbk = styleBones(b), ft = Math.random() < .5 ? sbk.lFoot : sbk.rFoot; if (ft) dust.emit(ft.getWorldPosition(_cp3).setY((this.floor || 0) + .06), new V3(d.x * R(1, 2.2), R(.3, .8), d.z * R(1, 2.2)), COL.dirt2, R(.24, .4), R(.35, .5), 0, .55, 1); } }
    if (this.pivotT > 0) { const u = 1 - this.pivotT / .24, k = Math.sin(u * Math.PI); b.g.position.y -= k * .3; b.g.rotation.z += k * .32 * (this.pivotS || 1); b.g.rotation.x -= k * .12; }
    { /* the wall-slide lean keeps its own weight: it used to share one with the idle weight shift, so the two pulled against each other and a fighter who had once slid down a wall could lean toward that old wall while standing idle */ const on = this.wallSlide && !this.grounded; if (on) this._wsN = (this._wsN || new V3()).copy(this.wallN); this._wslW = (this._wslW || 0) + ((on ? 1 : 0) - (this._wslW || 0)) * (1 - Math.exp(-dt * (on ? 14 : 9))); if (this._wslW > .01 && this._wsN) { const w = this._wslW, n = this._wsN, ry = b.g.rotation.y, lz = n.x * Math.sin(ry) + n.z * Math.cos(ry), lx = n.x * Math.cos(ry) - n.z * Math.sin(ry); b.g.rotation.x -= lz * .22 * w; b.g.rotation.z += lx * .22 * w; b.g.position.y += .05 * w; } } /* the lean into a wall slide eases in and out instead of snapping */
    moveFx(this, dt, speedNow);
    // knockdown: a heavy hit throws the fighter flat, a thud of dust when they land, then they spring back up
    if (this.knockT > 0) { this.knockT -= dt; const p = 1 - Math.max(0, this.knockT) / this.knockMax, sm = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u)), e = p < .3 ? 1 - Math.pow(1 - p / .3, 3) : b.real ? (p < .5 ? 1 : p < .725 ? 1 - .58 * sm((p - .5) / .225) : p < .81 ? .42 - .06 * sm((p - .725) / .085) : .36 * (1 - sm((p - .81) / .19))) : p < .62 ? 1 : (u => 1 - u * u * (3 - 2 * u))((p - .62) / .38), ang = e * 1.35; /* the realistic body gets up in stages, same total time down: it rolls up onto its knees earlier, stops there a beat with its weight over its knees, then pushes up */
      if (p >= .3 && !this.knockHit) { this.knockHit = true; dustRing(this.pos, 14, 3); if (this.grounded) { const hd = this.hitDir, ang = hd && (hd.x || hd.z) ? Math.atan2(hd.x, hd.z) : this.yaw + Math.PI; addSkid(this, this.pos.x + Math.sin(ang) * .75, this.pos.z + Math.cos(ang) * .75, ang, 1.55, .55); addSkid(this, this.pos.x + Math.sin(ang) * 1.35, this.pos.z + Math.cos(ang) * 1.35, ang + R(-.2, .2), .45, .42); } } // slammed flat on the ground: the body leaves a long imprint where the back hit, with a rounder mark at the shoulders
      const d = this.hitDir; let lz = -1, lx = 0; if (d) { const ry = b.g.rotation.y; lz = d.x * Math.sin(ry) + d.z * Math.cos(ry); lx = d.x * Math.cos(ry) - d.z * Math.sin(ry); const n = Math.hypot(lx, lz) || 1; lx /= n; lz /= n; }
      b.g.rotation.x += ang * lz; b.g.rotation.z -= ang * lx; b.g.position.y += Math.sin(ang) * .12; this.flinch = 0; if (p > .3 && p < .5 && (this.knockMax || 0) > .5) { const v = (p - .3) / .2; b.g.position.y += Math.sin(v * Math.PI) * .13 * (1 - v); b.g.rotation.x -= Math.sin(v * Math.PI) * .12 * lz * (1 - v); } /* a hard knockdown bounces once off the floor before settling */
      this._kdE = e; this._kdP = p; this._kdLz = lz; }
    else { if (this._kdP > .9 && this.alive) { this.brushT = .7; this._brS = -1; if (b.real) this._gurT = .45; } this._guD = 0; this._kdE = 0; this._kdP = 0; }
    // hit reaction: the body snaps away from the blow (side hits tip sideways), bigger hits stagger longer
    if (this.flinch > 0) { this.flinch -= dt; const fm = this.flinchMax || .25, pr = 1 - Math.max(0, this.flinch) / fm, sm = x => x * x * (3 - 2 * x), t = (pr < .2 ? 1 - Math.pow(1 - pr / .2, 3) : 1 - sm((pr - .2) / .8)) * (this.flinchK || .32); // snap into the hit, ease back out with no jolt at the end
      if (this.hitDir) { const ry = b.g.rotation.y, d = this.hitDir, lz = d.x * Math.sin(ry) + d.z * Math.cos(ry), lx = d.x * Math.cos(ry) - d.z * Math.sin(ry); b.g.rotation.x += t * lz; b.g.rotation.z -= t * lx * .8; }
      else b.g.rotation.x -= t; } blobTick(this);
    travTick(this, dt); surfaceTick(this, dt);
    if (this.slideT > 0) { { const u = Math.max(0, Math.min(1, (.6 - this.slideT) / .2, this.slideT / .14)); b.g.position.y -= .45 * u * u * (3 - 2 * u); } /* the body drops into the slide and rises out of it instead of snapping down and popping back up */ if (PR(.7)) dust.emit(this.pos.clone().setY((this.floor || 0) + .1).add(rv(.3, 0)), rv(1.2, .8), COL.dirt2, R(.3, .6), .4, 0, .6, 1); if (!REPLAY && this.alive && b.bones.rArm) { const sp = Math.hypot(this.hv.x, this.hv.z); if (sp > 2.5 && Math.random() < (FXK < .6 ? .5 : 1)) { const fx = this.hv.x / sp, fz = this.hv.z / sp, fp = this.pos.clone().setY((this.floor || 0) + .08).add(_cp5.set(fx * .55, 0, fz * .55)), kd = Math.min(1, sp / 9);
        if (MAPK === 'metal') { for (let k = 0; k < 2; k++) glow.emit(fp.clone().add(rv(.1, 0)), new V3(fx * R(2, 4.5) + fz * R(-2, 2), R(.6, 2.2), fz * R(2, 4.5) - fx * R(-2, 2)).multiplyScalar(kd), k ? COL.fire2 : COL.bolt, R(.03, .06), R(.2, .35), 14); }
        else if (MAPK === 'fire') { if (PR(.5)) glow.emit(fp.clone(), new V3(fx * R(1, 2.5), R(1, 2.5), fz * R(1, 2.5)), COL.ember, R(.04, .08), R(.3, .5), -1); }
        else if (MAPK === 'water' || MAPK === 'thor') { for (let k = 0; k < 2; k++) glow.emit(fp.clone().add(rv(.12, 0)), new V3(fx * R(1.5, 3) + fz * R(-1.5, 1.5), R(.4, 1.4), fz * R(1.5, 3) - fx * R(-1.5, 1.5)).multiplyScalar(kd), COL.ice, R(.04, .08), R(.3, .5), 6); }
        else if (MAPK === 'sea' || WX === 'storm') { for (let k = 0; k < 2; k++) glow.emit(fp.clone().add(rv(.12, 0)), new V3(fx * R(1, 2) + fz * R(-2.5, 2.5), R(1.5, 3), fz * R(1, 2) - fx * R(-2.5, 2.5)).multiplyScalar(kd), COL.foam, R(.04, .08), R(.3, .45), 14); }
        for (const sd of [-1, 1]) if (PR(.6)) dust.emit(fp.clone().add(_cp6.set(fz * sd * .2, 0, -fx * sd * .2)), new V3(fz * sd * R(1.5, 3) + fx * R(.6, 1.6), R(.5, 1.3), -fx * sd * R(1.5, 3) + fz * R(.6, 1.6)).multiplyScalar(kd), COL.dirt2, R(.2, .38), R(.35, .5), 2, .6, 1.2); } } } // the leading heels push a bow wave of the ground out to both sides as the slide carves along, with sparks off the forge plates, ice off the frozen lagoon and fjord, spray off flooded stone and embers off the caldera
    if (this.sprint && this.grounded && PR(.35)) dust.emit(this.pos.clone().setY((this.floor || 0) + .1).add(rv(.25, 0)), rv(.6, .6), COL.dirt2, R(.25, .45), .35, 0, .5, 1);
    this.animate(dt, speedNow); armSmooth(this, dt);
    gearTick(this, dt, speedNow);
    if (this.launched > 0) { this.launchT = (this.launchT || 0) + dt; this.launched -= dt; if (this.grounded && this.vy <= 0) { this.launched = 0; this.jug = 0; if (this.launchT > .3 && !REPLAY) { dustRing(this.pos, FXK < .6 ? 8 : 14, 2.6); this.squashT = Math.max(this.squashT || 0, .2); } /* thrown fighters hit the floor in a burst of dust and squash on impact */ } else { if (!(this.root > 0)) this.rootK = 'stun'; this.root = Math.max(this.root, .05); { const sp2 = this.hv.x * this.hv.x + this.kb.x * this.kb.x + this.hv.z * this.hv.z + this.kb.z * this.kb.z + this.vy * this.vy; if (sp2 > 64 && !REPLAY && Math.random() < (FXK < .6 ? .5 : 1)) glow.emit(this.pos.clone().add(new V3(0, 1, 0)).add(rv(.35, .45)), rv(.3, .3), new THREE.Color(.9, .92, 1), R(.1, .18), R(.22, .32), 0); } /* flying through the air, a pale wake of wind streams off the tumbling body */ if (this.kind === 'bot' && this.auth && !this.techUsed && this.launchT > .45 && Math.random() < dt * 1.4) airTech(this); } } else this.launchT = 0;
    if (this.grounded) this.techUsed = false;
    if (this.wetT > 0) { this.wetT -= dt; if (!REPLAY && this.alive && this.body && Math.random() < dt * (FXK < .6 ? 6 : 12) * Math.min(1, this.wetT)) wetDrip(this); }
    if (!REPLAY && this.alive && this.body && (this.wetT > 0 || WX === 'storm' || MAPK === 'sea') && srcEl(this.el) === 'fire' && Math.random() < dt * (this.wetT > 0 ? 14 : 5) * (1 + Math.min(1, Math.hypot(this.hv.x, this.hv.z) / 6)) * (FXK < .6 ? .5 : 1)) fireSteam(this);
    if (!REPLAY && this.alive && this.body && (WX === 'storm' || MAPK === 'zeus') && (this.el === 'bolt' || this.el === 'zeus' || this.el === 'thor') && Math.random() < dt * (2 + Math.min(1, Math.hypot(this.hv.x, this.hv.z) / 6) * 14) * (FXK < .6 ? .5 : 1)) stormStatic(this);
    if (this.haste > 0) { this.haste -= dt; if (Math.random() < dt * 20) glow.emit(this.pos.clone().add(rv(.4, .2)).setY(.3), new V3(0, .6, 0), C(0x9dff7a), R(.1, .18), .4, 0, .7); }
    if (this.vanish > 0) this.vanish -= dt; if (this.backstab > 0) this.backstab -= dt;
    { const hid = this.vanish > 0 && this.alive && this.team !== myTeam() && !(mode === 'local' && $('vs').value === 'versus'); b.g.visible = !hid || Math.random() < .03; this.hiddenNow = hid; }
    { const e = 1 - Math.exp(-dt * 10), fw = this.flash > 0 ? Math.min(1, this.flash / .12) : 0; this._slW = (this._slW || 0) + ((this.slow > 0 ? .8 + Math.sin(GT.value * 4) * .2 : 0) - (this._slW || 0)) * e; this._bnW = (this._bnW || 0) + ((this.burn > 0 ? .75 + Math.sin(GT.value * 9) * .25 : 0) - (this._bnW || 0)) * e; const T = _stTint || (_stTint = { f: new THREE.Color(0x5c3434), s: new THREE.Color(0x224466), b: new THREE.Color(0x442200) });
      for (const m of b.mats) { if (m.userData.skinEm) m.emissive.setHex(m.userData.skinEm).multiplyScalar(m.userData.skinEmI * (.8 + Math.sin(GT.value * 3) * .2)); else if (m.userData.base) m.emissive.setHex(m.userData.base).multiplyScalar(.22); else m.emissive.setHex(0);
        if (this._bnW > .01) m.emissive.lerp(T.b, Math.min(1, this._bnW)); if (this._slW > .01) m.emissive.lerp(T.s, Math.min(1, this._slW)); if (fw > 0) m.emissive.lerp(T.f, fw); } } /* hit flashes, chill and burning glow fade in and out (the burn flickers, the chill pulses) instead of switching the whole body's colour on and off */
    for (const k in this.shells) {
      const s = this.shells[k], on = (k === 'ice' || k === 'vine' || k === 'sandr') ? this.root > (this.launched > 0 ? .06 : 0) && this.burrow <= 0 && (this.rootK || 'ice') === k : this.armor > 0 && this.armorA && this.armorA.vis === k && this.burrow <= 0;
      const was = s.visible; s.visible = on; if (was && !on && (k === 'ice' || k === 'vine' || k === 'sandr') && this.alive && !(this.burrow > 0) && !REPLAY) shellBurst(this, k);
      if (on) { s.position.set(this.pos.x, this.pos.y + 1.05, this.pos.z); s.rotation.y += dt * (k === 'fire' ? 2 : k === 'storm' ? 1.2 : .3); s.scale.setScalar(k === 'fire' ? 1 + Math.sin(performance.now() / 90) * .05 : 1); }
    }
    if (this.armor > 0 && this.armorA && this.armorA.aura) {
      const stm = this.armorA.vis === 'storm';
      for (let _pn = PN(dt * 40); _pn > 0; _pn--) glow.emit(this.pos.clone().add(rv(1.4, 1)), stm ? rv(3) : new V3(0, 2.5, 0), stm ? COL.bolt : Math.random() < .5 ? COL.fire : COL.fire2, R(.3, .6), stm ? .2 : .5);
      if (stm && Math.random() < dt * 6) boltLine(this.pos.clone().add(new V3(0, 1, 0)), this.pos.clone().add(rv(2, 1)), .12);
      for (const f of fighters) if (f.team !== this.team && f.alive && f.auth && state === 'play' && f.pos.distanceTo(this.pos) < this.armorA.rad) { f.hp -= this.armorA.aura * dt * typeMult(this.el, f.el); if (this.armorA.vis === 'storm') f.slow = Math.max(f.slow, .3); else f.burn = Math.max(f.burn, .5); if (f.hp <= 0) f.die(this); }
    }
  }
  animate(dt, speed) {
    const b = this.body;
    const casting = this.castT > 0, guarding = this.armor > 0;
    this.castBlend = casting ? Math.min(1, (this.castBlend || 0) + dt / .07) : Math.max(0, (this.castBlend || 0) - dt / .16); const posing = this.castBlend > 0 && this.castA;
    if (b.rimK) b.rimK.value = this.aura >= 100 ? 1.3 + Math.sin(GT.value * 6) * .45 : .45 + this.aura / 100 * .35;
    if (b.model) {
      const air = !this.grounded;
      const t = { Idle: 0, Walk: 0, Run: 0 };
      const T0 = TRAV[this.el], ride = T0 && (T0.board || T0.hover) && (this.travK || 0) > .35 && this.grounded && this.alive;
      const iceG = this.grounded && this.alive && onIce(this) && !(this.slideT > 0) && !(this.dodgeT > 0); this._iceS = iceG && this.auth && speed > 2.2 && !(this.mv && this.mv.lengthSq() > .05);
      if (b.act.Jump) t.Jump = 0;
      if (ride || this._iceS) t.Idle = 1; else if (air && b.act.Jump) t.Jump = 1; else if (air || speed > 5) t.Run = 1; else if (speed > .5) t.Walk = 1; else t.Idle = 1;
      if (b.act.Jump) { const M = b.jumpMark, f = 1 / 30; let tt; if (!air && this.landT > 0) { const u = 1 - this.landT / (this.landMax || .2); tt = (M.land + (M.end - M.land) * .55 * u) * f; t.Jump = Math.max(t.Jump, .75 * (1 - u)); } else { const vy = this.vy || 0; tt = (vy > 0 ? M.up + (M.top - M.up) * (1 - Math.min(1, vy / 9)) : M.top + (M.land - 1 - M.top) * Math.min(1, -vy / 12)) * f; } b.act.Jump.time = tt; }
      for (const n in t) { b.w[n] += (t[n] - b.w[n]) * Math.min(1, dt * 10); b.act[n].setEffectiveWeight(b.w[n]); }
      if (b.real && b.act.Walk && b.act.Run && b.w.Walk > .02 && b.w.Run > .02) { const dW = b.act.Walk.getClip().duration, dR = b.act.Run.getClip().duration; /* while walk and run cross-fade, the fading clip follows the stronger one step for step (measured on the shared clips: the run holds two strides and leads the walk by about a tenth of a cycle), so the legs never scissor between two strides */
        if (b.w.Run < b.w.Walk) { const w = ((b.act.Walk.time / dW) % 1 + 1) % 1, cur = ((b.act.Run.time / dR) % 1 + 1) % 1; let tr = ((w + .094) / 2) % .5; if (Math.abs(cur - tr - .5) < Math.abs(cur - tr)) tr += .5; b.act.Run.time = tr * dR; }
        else { const r = ((b.act.Run.time / dR) % 1 + 1) % 1; b.act.Walk.time = (((r * 2) % 1 - .094 + 1) % 1) * dW; } }
      // the realistic body lays captured boxing moves over its legs: the guard while blocking, a cross or a jab with each cast (the arm is still aimed by the cast pose)
      if (b.over) { const O = b.over, sm = x => x * x * (3 - 2 * x), ult = this.castA && this.castA.ult && !this.castA.anim; let sc = posing && !ult ? sm(this.castBlend) * .95 : 0, cov = this.flinch > 0 && this.alive ? Math.sin(Math.min(1, 1 - this.flinch / (this.flinchMax || .25)) * Math.PI) * .85 : 0, strf = this.alive && !air && Math.abs(this._stTw || 0) > .45 && speed > 1.2 && speed < 6.5 && !(this.knockT > 0) ? Math.min(1, (Math.abs(this._stTw) - .45) / .35) * .75 : 0; this._strf = (this._strf || 0) + (strf - (this._strf || 0)) * Math.min(1, dt * 6); const rdy = this.alive && !air && (state === 'play' || state === 'count') && !(this.knockT > 0) && this.koT == null ? (READY_W[this.el] ?? .55) * (1 - Math.min(1, speed / 5.5) * .55) : 0; this._rdy = (this._rdy || 0) + (rdy - (this._rdy || 0)) * Math.min(1, dt * 4); let sg = Math.min(.96, Math.max(this._bkW || 0, cov, this._strf, this._rdy)) * (1 - sc); /* in a fight each realistic fighter stands ready, hands up in a guard that suits the element: heavy fighters high and tight, light ones looser and lower, easing down while running */ /* after a hit he covers up behind his fists, and circling an opponent sideways or backing off he keeps his guard up */ const L = this.castAnim === 'jab' && this.jabSide;
        const ck = Math.min(1, Math.max(0, 1 - Math.max(0, this.castT) / (this.castMax || .34)));
        for (const [n, sh] of [['CastR', L ? 0 : sc], ['CastL', L ? sc : 0], ['Guard', sg]]) { const a = O[n]; if (!a) continue; a.setEffectiveWeight(sh > .005 ? sh / (1 - sh) : 0); if (n !== 'Guard') a.time = ck * a.getClip().duration * .98; }  if (this._rdy > .15 && speed < .8 && !posing && !air) { const sb2 = styleBones(b), k = (this._rdy - .15) * (1 - speed / .8), ph = GT.value * (.9 + (this.id.length % 3) * .08) + this.team * 1.7, fw2 = _cp3.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), sd2 = _cp4.set(fw2.z, 0, -fw2.x); b.g.updateMatrixWorld(true); if (sb2.sp1) { rotW(sb2.sp1, fw2, Math.sin(ph) * .035 * k); rotW(sb2.sp1, sd2, (.5 + .5 * Math.sin(ph * 2.2)) * .02 * k); } if (sb2.neck) rotW(sb2.neck, fw2, -Math.sin(ph) * .03 * k); } } /* standing ready, the weight rolls slowly from foot to foot and the chest rises with each breath, the head staying level, so a fighter is never frozen stiff */
      if (b.face) { const I = b.face.morphTargetInfluences; this._blT = (this._blT ?? 1 + Math.random() * 3) - dt; if (this._blT < -.15) this._blT = 2.2 + Math.random() * 3.6 * (Math.random() < .2 ? .15 : 1); const bu = this._blT < 0 ? -this._blT / .15 : -1; I[0] = bu >= 0 ? Math.sin(bu * Math.PI) : (this.alive ? 0 : .85); const fr = (posing || this.blocking || this.flinch > 0 || this.charging > .05) ? .85 : ((state === "between" || state === "over") && this.alive && this.team === lastWin) ? 0 : .04; I[1] += (fr - I[1]) * Math.min(1, dt * 8); } /* he blinks every few seconds (now and then twice) and his brows draw down while he attacks, blocks or takes a hit */
      if (b.real && b.flames && this.alive && !REPLAY && b.bones.lArm && b.g.visible) { this._emb = (this._emb || 0) + dt * (window.FLOW_VR ? 3 : MOBILE ? 5 : 11) * (posing || this.blocking ? 2.2 : 1); while (this._emb > 1) { this._emb--; const bn = [b.bones.lArm, b.bones.rArm, b.bones.lHand, b.bones.rHand, b.bones.lFore, b.bones.rFore][(Math.random() * 6) | 0]; const p = bn.getWorldPosition(new V3()).add(rv(.07, .07)); glow.emit(p, new V3(R(-.25, .25), R(.6, 1.5), R(-.25, .25)), b.emC || (Math.random() < .6 ? COL.ember : COL.fire2), R(.022, .045), R(.5, 1), -.4); } } /* embers drift up off his shoulders, forearms and hands all the time, more while he fights, so he still reads as Fire at a distance */
      if (b.real && b.flames && this.alive && !REPLAY && b.bones.lHand && b.g.visible) { this._fl = (this._fl || 0) + dt * (window.FLOW_VR ? 8 : MOBILE ? 16 : 40) * (posing || this.charging > .05 ? 1.6 : 1); while (this._fl > 1) { this._fl--; const L = Math.random() < .5, h = (L ? b.bones.lHand : b.bones.rHand).getWorldPosition(new V3()), sh = Math.random() < .22; const p = sh ? (L ? b.bones.lArm : b.bones.rArm).getWorldPosition(new V3()).add(new V3(0, .07, 0)).add(rv(.06, .03)) : h.add(rv(.035, .035)); glow.emit(p, new V3(R(-.18, .18), R(1.1, 2.1), R(-.18, .18)), b.emC || (Math.random() < .55 ? COL.fire2 : COL.ember), sh ? R(.08, .14) : R(.11, .2), sh ? R(.25, .4) : R(.28, .46), -1.6); } } /* his fists burn with low licking flames, and small tongues of fire rise off his shoulder plates */
      if (b.real && b.mats[0] && b.mats[0].userData.U && b.mats[0].userData.U.capeOff) { const U = b.mats[0].userData.U, C = b._cape || (b._cape = { o: new V3(), v: new V3(), m: new THREE.Matrix4(), fm: b.root.getObjectByName('fireBody') }); /* the cape trails the body's motion on a spring: blown back when running, lifting on a jump, snapping on a hit, and never swinging forward into the legs */
        const ry = b.g.rotation.y, fw = _cp1.set(Math.sin(ry), 0, Math.cos(ry)), vel = this.v || _cp2.set(0, 0, 0), sp = Math.hypot(vel.x, vel.z), tgt = _cp3.set(-vel.x * .024, -(vel.y || 0) * .012 + Math.min(.16, sp * .012), -vel.z * .024);
        if (this.flinch > .3 || this.knockT > 0) tgt.addScaledVector(fw, -.12).y += .06; if (!(this.grounded === false)) tgt.addScaledVector(fw, -Math.min(.09, sp * .016)); C.turn = (C.turn ?? ry); const dy = Math.atan2(Math.sin(ry - C.turn), Math.cos(ry - C.turn)); C.turn = ry; tgt.addScaledVector(fw, -Math.min(.1, Math.abs(dy) * 1.5)); if (tgt.length() > .3) tgt.setLength(.3); /* moving on the ground the hem stays back past the heels, whichever way the legs go (backing off too), and a sharp turn throws it further out so the legs never cut through it */
        C.v.addScaledVector(_cp4.copy(tgt).sub(C.o), Math.min(1, dt * 70)).multiplyScalar(Math.max(0, 1 - dt * 9)); C.o.addScaledVector(C.v, Math.min(.05, dt)); const fwd = C.o.dot(fw); if (fwd > .02) C.o.addScaledVector(fw, .02 - fwd);
        if (C.fm) { C.m.copy(C.fm.matrixWorld).invert(); const o0 = _cp5.set(0, 0, 0).applyMatrix4(C.m); U.capeOff.value.copy(C.o).applyMatrix4(C.m).sub(o0); const sd = _cp6.set(Math.cos(ry), 0, -Math.sin(ry)).multiplyScalar(.012 + Math.min(.03, sp * .004)); U.capeW.value.copy(sd).applyMatrix4(C.m).sub(o0); U.capeT.value += dt * (1 + sp * .25); } }
      if (b.flames) { const on = this.alive && b.g.visible, cam = locals[0] && locals[0].cam, dc = cam ? cam.position.distanceTo(this.pos) : 4, ds = 1 + Math.min(1, Math.max(0, (dc - 3) / 7)) * 1.2, ch = this.cheerK > 0 ? 1 - .55 * this.cheerK : 1, k = (posing || this.charging > .05 ? 1.25 : 1) * (this.blocking ? .8 : 1) * ds; b.g.updateMatrixWorld(true);
        for (const F of b.flames) { F.m.visible = on; if (!on) continue; const p = F.bone.getWorldPosition(_rfPp); if (F.tip) p.lerp(F.tip.getWorldPosition(_rfVv), .55); b.g.worldToLocal(p); const kk = F.kind === 'hand' ? (k / (posing ? 1.25 : 1)) * ch * (posing ? .7 : 1) : k; F.m.position.copy(p).addScaledVector(F.o, kk); const fl = 1 + Math.sin(GT.value * 13 + F.o.x * 90 + F.o.z * 50) * .09; F.m.scale.set(kk, kk * fl, kk); } } /* the flames follow the hands and shoulders but always burn upward; from the far fight camera they grow so he still reads as Fire, and in the win pose the fist flame drops back so the fist shows */
      const STY = b.real ? STYLE_REAL : STYLE[this.el], rs = STY ? STY.rs : 1;
      // strafing and backpedalling (bots circling a target, channelled moves): the legs turn toward where the fighter is going while the chest keeps facing the target, and moving backwards runs the stride in reverse instead of moonwalking
      { let rel = 0; const mvOK = !air && this.alive && speed > 1.5 && this.v && !(this.travK > .3) && !(this.slideT > 0) && !(this.dodgeT > 0) && !(this.dashT > 0); if (mvOK) { rel = Math.atan2(this.v.x, this.v.z) - b.g.rotation.y; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); }
        const back = mvOK && Math.abs(rel) > 1.95, tw = mvOK ? Math.max(-1.05, Math.min(1.05, back ? Math.atan2(Math.sin(rel - Math.PI), Math.cos(rel - Math.PI)) : rel)) : 0;
        this._stTw = (this._stTw || 0) + (tw - (this._stTw || 0)) * (1 - Math.exp(-dt * 10)); this._back = (this._back || 0) + ((back ? 1 : 0) - (this._back || 0)) * (1 - Math.exp(-dt * 10)); }
      const dirS = this._back > .5 ? -1 : 1;
      b.act.Run.timeScale = air ? .25 : Math.max(.6, speed / b.runV) * rs * dirS * (this._back > .5 ? .85 : 1);
      b.act.Walk.timeScale = Math.min(b.real ? 3.3 : 9, Math.max(.6, speed / b.walkV)) * rs * dirS;
      // the mixer only rewrites a bone when its animated value changes, so the game's own pose tweaks piled up frame after frame and then snapped back; restore the clean animated pose first so every tweak starts fresh
      if (!b.allBones) { b.allBones = []; b.root.traverse(o => { if (o.isBone) b.allBones.push(o); }); b.pose = b.allBones.map(o => [o.position.clone(), o.quaternion.clone(), o.scale.clone()]); }
      else for (let i = 0; i < b.allBones.length; i++) { const o = b.allBones[i], P = b.pose[i]; o.position.copy(P[0]); o.quaternion.copy(P[1]); o.scale.copy(P[2]); }
      b.mixer.update(dt);
      for (let i = 0; i < b.allBones.length; i++) { const o = b.allBones[i], P = b.pose[i]; P[0].copy(o.position); P[1].copy(o.quaternion); P[2].copy(o.scale); }
      const cheer0 = (state === 'between' || state === 'over') && this.alive && this.team === lastWin;
      if (state === 'count' && this.entT != null) { const was = this.entT; this.entT += dt; if (was < ENT_FALL && this.entT >= ENT_FALL) entranceFx(this); }
      const ent = state === 'count' && this.entT != null && this.entT < 1.4;
      styleTick(this, dt, speed, posing || guarding || cheer0 || this.tauntT > 0 || ent);
      if (b.root && !(casting && this.castA && this.castA.anim === 'spin')) b.root.rotation.y = Math.PI;
      if (b.real && this.alive && !(this.knockT > 0)) { const sbh = styleBones(b); if (sbh.neck) { b.g.updateMatrixWorld(true); const sdh = _cp2.set(1, 0, 0).applyQuaternion(b.g.getWorldQuaternion(_sq3)); rotW(sbh.neck, sdh, -.2 * (this.blocking ? .3 : 1)); } } /* the captured idle lets the head hang; the realistic Fire holds his chin up and looks ahead */
      const cheer = (state === 'between' || state === 'over') && this.alive && this.team === lastWin;
      this.cheerT = cheer ? (this.cheerT || 0) + dt : 0; this.cheerK = cheer ? Math.min(1, (this.cheerK || 0) + dt / .4) : 0;
      if ((cheer || this.tauntT > 0) && !posing && b.bones.rArm) {
        b.g.updateMatrixWorld(true); this.tauntT -= dt;
        const fwd = new V3(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), side = new V3(fwd.z, 0, -fwd.x), B = b.bones;
        const up1 = UP.clone().addScaledVector(side, .45).normalize(), up2 = UP.clone().addScaledVector(side, -.45).normalize();
        if (cheer) cheerPose(this, b, fwd, side);
        else { /* taunt: a calm 'come on': the lead hand reaches out at chest height, palm up, and curls back twice while the chin lifts, instead of bouncing on the spot */ const tt = 1.2 - this.tauntT, sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), k = sm(tt / .25) * (1 - sm((tt - .95) / .25)), bk = tt > .25 && tt < 1 ? .5 - .5 * Math.cos((tt - .25) / .75 * Math.PI * 4) : 0; BONE_W = k; pointBone(B.rArm, B.rFore, fwd.clone().multiplyScalar(.8).addScaledVector(side, -.28).add(_cp1.set(0, -.35, 0)).normalize()); pointBone(B.rFore, B.rHand, fwd.clone().lerp(UP, .25 + .55 * bk).addScaledVector(side, .1).normalize()); BONE_W = 1; const sbT = styleBones(b); if (sbT.neck) rotW(sbT.neck, side, -.08 * k); if (sbT.sp1) rotW(sbT.sp1, side, -.04 * k); }
      } else if (this.tauntT > 0) this.tauntT -= dt;
      if (b.bones.rArm && (Math.abs(this._stTw || 0) > .02 || (this._back || 0) > .02) && !posing) { const sb = styleBones(b), tw = this._stTw || 0; b.g.updateMatrixWorld(true); if (sb.hips) rotW(sb.hips, UP, tw); if (sb.spine) rotW(sb.spine, UP, -tw * .5); if (sb.sp1) rotW(sb.sp1, UP, -tw * .35); if (sb.neck) rotW(sb.neck, UP, -tw * .15); if (this._back > .02) { const side = _cp2.set(Math.cos(b.g.rotation.y), 0, -Math.sin(b.g.rotation.y)); if (sb.sp1) rotW(sb.sp1, side, -.12 * this._back); } }
      { // breathing: the chest rises and the shoulders lift on each breath; slow and calm at rest, quick and heavy after running, when hurt or after a knockdown
        const exert = Math.min(1, (speed > 7 ? 1 : 0) * .9 + (this.hp < 35 ? .6 : 0) + (this.flow < 20 ? .55 : 0)); this._brE = (this._brE || 0) + (exert - (this._brE || 0)) * (1 - Math.exp(-dt * (exert > (this._brE || 0) ? 1.5 : .25)));
        const bp0 = this._brP || 0; this._brP = (this._brP || Math.random() * 6) + dt * (1.6 + this._brE * 3.2); if ((MAPK === 'thor' || MAPK === 'water') && this.alive && !REPLAY && b.bones.rArm && Math.floor((bp0 + Math.PI / 2) / (Math.PI * 2)) !== Math.floor((this._brP + Math.PI / 2) / (Math.PI * 2))) { const sbb = styleBones(b); if (sbb.neck) { const hp = sbb.neck.getWorldPosition(_cp3), fw = _cp4.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)); hp.y += .16; hp.addScaledVector(fw, .16); for (let q = 0; q < (FXK < .6 ? 2 : 4); q++) dust.emit(hp.clone().add(rv(.03, .03)), fw.clone().multiplyScalar(R(.5, 1.1)).add(new V3(R(-.15, .15), R(.1, .35), R(-.15, .15))).add(_cp5.set(this.hv.x * .6, 0, this.hv.z * .6)), C(0xe8eef4), R(.07, .11), R(.6, .9), -.3, .3, 1.1); } } /* in the frozen fjord each breath out leaves a small cloud of mist, quicker and heavier after a sprint */ const br = (Math.sin(this._brP) * .5 + .5), k = (.022 + this._brE * .04) * (this.alive ? 1 : 0) * (posing ? .3 : 1);
        if (k > .001 && b.bones.rArm) { const sb = styleBones(b), side = _cp2.set(Math.cos(b.g.rotation.y), 0, -Math.sin(b.g.rotation.y)); if (sb.sp2) rotW(sb.sp2, side, -k * br); if (sb.neck) rotW(sb.neck, side, k * br * .6); const fw = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)); rotW(b.bones.lArm, fw, -k * br * .8); rotW(b.bones.rArm, fw, k * br * .8); } }
      { // standing still, the fighter slowly shifts weight from one leg to the other: the hips drop to one side and the other knee eases, instead of standing locked like a statue
        const idleW = this.alive && this.grounded && !air && b.w.Idle > .6 && speed < .6 && !posing && !guarding && !cheer && !ent && !(this.knockT > 0) && !(this.landT > 0) ? 1 : 0; this._wsW = (this._wsW || 0) + (idleW - (this._wsW || 0)) * (1 - Math.exp(-dt * 2.5));
        if (this._wsW > .01 && b.bones.rArm) { this._wsP = (this._wsP ?? Math.random() * 9) + dt * .55; const sh = Math.sin(this._wsP) * Math.min(1, Math.abs(Math.sin(this._wsP)) * 2.2) * this._wsW, sb = styleBones(b), fw = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), sd = _cp2.set(fw.z, 0, -fw.x); b.g.updateMatrixWorld(true);
          if (sb.hips) rotW(sb.hips, fw, .06 * sh); if (sb.spine) rotW(sb.spine, fw, -.05 * sh); if (sb.neck) rotW(sb.neck, fw, -.02 * sh); const kn = sh > 0 ? sb.rLeg : sb.lLeg, up = sh > 0 ? sb.rUp : sb.lUp; if (kn) rotW(kn, sd, .2 * Math.abs(sh)); if (up) rotW(up, sd, -.09 * Math.abs(sh)); b.g.position.x += sd.x * .025 * sh; b.g.position.z += sd.z * .025 * sh; } }
      { // turning on the spot: the feet shuffle round in quick little steps and the hips lag behind the shoulders, instead of the whole body swivelling on a pin
        let yr = b.g.rotation.y - (this._tsY ?? b.g.rotation.y); yr = Math.atan2(Math.sin(yr), Math.cos(yr)) / Math.max(dt, 1e-3); this._tsY = b.g.rotation.y;
        const on = this.alive && this.grounded && !air && speed < 1.2 && !posing && !cheer && !ent && !(this.knockT > 0) && !(this.landT > 0) && Math.abs(yr) > 2.2 ? 1 : 0; this._tsW = (this._tsW || 0) + (on - (this._tsW || 0)) * (1 - Math.exp(-dt * (on ? 14 : 6))); this._tsR = (this._tsR || 0) + (Math.max(-1, Math.min(1, yr / 8)) - (this._tsR || 0)) * (1 - Math.exp(-dt * 10));
        if (this._tsW > .02 && b.bones.rArm) { const pr = this._tsP || 0; this._tsP = pr + dt * 13; const sb = styleBones(b), fw = _cp1.set(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y)), sd = _cp2.set(fw.z, 0, -fw.x), w = this._tsW, ph = Math.sin(this._tsP), lL = Math.max(0, ph) * w, lR = Math.max(0, -ph) * w; b.g.updateMatrixWorld(true);
          if (sb.lUp) rotW(sb.lUp, sd, -.42 * lL); if (sb.lLeg) rotW(sb.lLeg, sd, .8 * lL); if (sb.rUp) rotW(sb.rUp, sd, -.42 * lR); if (sb.rLeg) rotW(sb.rLeg, sd, .8 * lR);
          if (sb.hips) rotW(sb.hips, UP, -this._tsR * .28 * w); if (sb.sp1) rotW(sb.sp1, UP, this._tsR * .14 * w); b.g.position.y += Math.abs(ph) * .03 * w;
          if (!REPLAY && Math.floor(pr / Math.PI) !== Math.floor(this._tsP / Math.PI) && w > .4) dust.emit(this.pos.clone().setY((this.floor || 0) + .08).addScaledVector(sd, Math.floor(this._tsP / Math.PI) % 2 ? .18 : -.18), rv(.5, .25), COL.dirt2, R(.22, .36), .4, 0, .45, 1); } }
      { // the head and upper chest turn to keep an eye on the nearest opponent, so fighters look aware of each other instead of staring straight ahead
        let tgt = null, bd = 196; if (this.alive && !posing && !ent && !cheer && !(this.knockT > 0)) for (const o of fighters) { if (o === this || o.team === this.team || !o.alive || o.burrow > 0) continue; const d = (o.pos.x - this.pos.x) ** 2 + (o.pos.z - this.pos.z) ** 2; if (d < bd) { bd = d; tgt = o; } }
        let want = 0; if (tgt) { let a = Math.atan2(tgt.pos.x - this.pos.x, tgt.pos.z - this.pos.z) - b.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); want = Math.abs(a) < 2.2 ? Math.max(-.75, Math.min(.75, a)) : 0; }
        this._look = (this._look || 0) + (want - (this._look || 0)) * (1 - Math.exp(-dt * 6));
        if (Math.abs(this._look) > .01 && b.bones.rArm) { const sb = styleBones(b); b.g.updateMatrixWorld(true); if (sb.sp2) rotW(sb.sp2, UP, this._look * .3); if (sb.neck) rotW(sb.neck, UP, this._look * .55); } }
      if (b.bones.rArm) turnStep(this, b, dt, this.alive && this.grounded && !air && b.w.Idle > .6 && speed < .6 && !posing && !guarding && !cheer && !ent && !(this.knockT > 0) && !(this.stopT > 0) && !(this.heroT > 0) && !(this.landT > 0) && !(this._tsW > .3)); /* a fast spin hands over to the quick shuffle steps, so the two turning styles never fight */
      if (ent && b.bones.rArm) entryPose(this, b);
      { const freeAir = !this.grounded && this.alive && !posing && !guarding && !(this.launched > 0) && !(this.hangT > 0) && !(this.mantleT > 0) && !this.wallSlide && !(this.wallRun > 0) && !(this.flipT > 0) && !(this.rollT > 0) && !(this.dodgeT > 0) && !(this.dashT > 0 && this.dashA) && !this.diving && !this.glide && !(this.climbT > 0) && !this.pound && !this.slam && this.burrow <= 0 && !ent && !(this._sdT > 0 && this.vy > -9);
        { const fh = this.pos.y - (this.floor || 0), reach = freeAir && (this.vy || 0) < -1 ? 1 - (1 - Math.max(0, Math.min(1, (fh - .15) / (.35 + Math.min(1.1, -(this.vy || 0) * .06))))) * Math.min(1, (-(this.vy || 0) - 1) / 5) : 1; this._airW = Math.max(0, Math.min(reach, 1, (this._airW || 0) + (freeAir ? dt / .12 : -dt / .07))); } /* coming down, the legs let go of the air tuck and reach for the floor over the last stretch of the fall, so the feet meet the ground instead of landing tucked and snapping down */ this._dtA = dt; if (this._airW > 0 && b.bones.rArm) airPose(this, b); fallFlail(this, b, dt, freeAir); }
      if (this.dodgeT > 0 && b.bones.rArm && !posing) { if (this._adA && !this.grounded) airDashPose(this, b); else dodgePose(this, b); }
      { const ok = this.alive && this.grounded && onIce(this) && !posing && !guarding && !(this.slideT > 0) && !(this.dodgeT > 0) && !(this.knockT > 0), hs = Math.hypot(this.hv.x, this.hv.z), mvl = this.mv ? Math.sqrt(this.mv.lengthSq()) : 0, want = mvl * 8.5 * (this.E.spd || 1), slip = ok ? Math.min(1, (this._iceS ? hs / 5 : Math.hypot(this.hv.x - (this.mv ? this.mv.x : 0) * want, this.hv.z - (this.mv ? this.mv.z : 0) * want) / 6)) : 0;
        this._iceW = (this._iceW || 0) + ((ok ? 1 : 0) - (this._iceW || 0)) * (1 - Math.exp(-dt * 6)); this._slip = (this._slip || 0) + (slip - (this._slip || 0)) * (1 - Math.exp(-dt * 8)); if (this._iceW > .01 && b.bones.rArm) icePose(this, b, this._iceW, this._slip); }
      if (b.bones.rArm && this.alive && !(this.knockT > 0) && !(this.launched > 0)) hitPose(this, b, speed); else this._flPrev = this.flinch;
      if (this.knockT > 0 && this._kdE > 0 && b.bones.rArm) knockLimbs(this, b);
      if (b.real && this._gurT > 0 && b.bones.rArm) { this._gurT -= dt; const u = Math.max(0, this._gurT) / .45, cr = u * u * (3 - 2 * u) * .55; if (this.knockT > 0 || !this.alive) this._gurT = 0; else { b.g.updateMatrixWorld(true); const sd = _cp2.set(1, 0, 0).applyQuaternion(b.g.getWorldQuaternion(_sq3)), sb = styleBones(b); rotW(sb.lUp, sd, -.9 * cr); rotW(sb.rUp, sd, -.7 * cr); rotW(sb.lLeg, sd, 1.4 * cr); rotW(sb.rLeg, sd, 1.15 * cr); rotW(sb.sp1, sd, .42 * cr); b.g.position.y -= .24 * cr; } } /* the realistic body finishes standing up over a moment after the knock-down ends, instead of popping straight upright */
      if (this.pivotT > 0 && this.grounded && b.bones.rArm && !posing) pivotPose(this, b);
      if (b.bones.rArm) wallBrush(this, b, dt, posing || guarding);
      if (b.bones.rArm) brushOff(this, b, dt, posing || guarding);
      if (b.bones.rArm && this._suY > .005) stepUpPose(this, b, dt);
      if (b.bones.rArm && (this._sdT > 0 || this._sdL > 0)) stepDownPose(this, b, dt, posing || guarding);
      if (b.bones.rArm) airSteer(this, b, dt, this._airW || 0);
      if (b.bones.rArm && Math.abs(this._tnR || 0) > .02 && !posing) { const sb = styleBones(b), r = this._tnR; if (sb.hips) rotW(sb.hips, UP, r * .3); if (sb.sp1) rotW(sb.sp1, UP, -r * .12); if (sb.sp2) rotW(sb.sp2, UP, -r * .1); if (sb.neck) rotW(sb.neck, UP, r * .25); } /* swinging round, the hips and the eyes lead into the new direction while the shoulders trail a beat behind */
      if (b.bones.rArm && (this.hopN > 0 || this._hbW > .01)) hopBound(this, b, dt, posing || casting || this.launched > 0 || this.dodgeT > 0 || this.dashT > 0 || this.knockT > 0 || this.glide);
      if (b.bones.rArm && (this._twT > 0 || this._twW > .01)) twisterSpin(this, b, dt);
      if (b.bones.rArm && this.splatT > 0 && this._spD && this.alive) splatPose(this, b);
      if (b.bones.rArm) chargePose(this, b, dt, casting || cheer0 || this.knockT > 0 || this.launched > 0 || this.dodgeT > 0 || this.blocking);
      if (b.bones.rArm) blockPose(this, b, dt, casting || cheer0 || this.knockT > 0 || this.launched > 0);
      if (b.bones.rArm && this._drT > 0) dodgeRecover(this, b, dt, posing || guarding || casting);
      if (b.bones.rArm && this._toT > 0) takeoffPose(this, b, dt, posing || guarding || this.flipT > 0 || this.dodgeT > 0);
      if (b.bones.rArm) pushSlide(this, b, dt, posing || casting || this.knockT > 0 || this.launched > 0 || this.dodgeT > 0 || this.dashT > 0 || this.slideT > 0 || this.rollT > 0);
      if (b.bones.rArm) bodyPress(this, b, dt, posing || guarding || casting || cheer0 || !this.grounded || this.knockT > 0 || this.dodgeT > 0);
      if (b.bones.rArm && this.flinch > 0 && (this.flinchK || 0) > .45 && this.alive && !(this.knockT > 0) && !(this.launched > 0) && this.grounded) windKnocked(this, b);
      if (b.bones.rArm && this._emT > 0) emergePose(this, b, dt);
      if (b.bones.rArm && this.travK > .05) travPose(this, b);
      if (b.bones.rArm && this._rcT > 0) castRecoil(this, b, dt);
      if (b.bones.rArm && this._tmT > 0) allyDown(this, b, dt, posing || cheer0);
      if (b.bones.rArm && this._kpT > 0) koPump(this, b, dt, posing || guarding || casting || this.knockT > 0 || this.dodgeT > 0 || this.flinch > .05 || !this.grounded);
      if (b.bones.rArm && this._orbT > 0) orbTake(this, b, dt, posing || guarding || casting || this.knockT > 0 || this.dodgeT > 0);
      if (b.bones.rArm && this._blkT > 0) blinkArrive(this, b, dt);
      if (b.bones.rArm && this._bfl > 0) blastFlinch(this, b, dt, posing || guarding || casting || cheer0 || this.knockT > 0 || this.flinch > .05 || this.launched > 0);
      if (b.bones.rArm && this._cwT > 0) clashWin(this, b, dt);
      if (b.bones.rArm && this._pyT > 0) parryPose(this, b, dt);
      if (b.bones.rArm && this._thT > 0) throwPose(this, b, dt);
      if (b.bones.rArm && CLASH && (CLASH.a === this || CLASH.b === this)) clashBrace(this, b, dt);
      if (b.bones.rArm) flowSag(this, b, dt, speed, posing || guarding || casting || cheer0 || !this.grounded || this.knockT > 0 || this.dodgeT > 0 || this.aura >= 100);
      if (b.bones.rArm) auraStance(this, b, dt, speed, posing || guarding || casting || cheer0 || !this.grounded || this.hp < 35 || this.knockT > 0 || this.flinch > 0 || this.slow > 0);
      if (b.bones.rArm) hasteLean(this, b, dt, speed, posing || guarding || casting || cheer0 || !this.grounded || this.slow > 0);
      if (b.bones.rArm) slowTrudge(this, b, dt, speed, posing || guarding || casting || cheer0 || !this.grounded || this.knockT > 0 || this.dodgeT > 0 || this.slideT > 0 || this.chillT > 0 || this.root > 0);
      if (b.bones.rArm && this._gbT > 0) guardReel(this, b, dt);
      if (b.bones.rArm && this._shT > 0) shockJolt(this, b, dt);
      if (b.bones.rArm) blindPose(this, b, dt, posing || guarding || casting || cheer0 || this.knockT > 0 || this.launched > 0 || this.dodgeT > 0 || this.hangT > 0);
      if (b.bones.rArm && this._bfT > 0) breakFree(this, b, dt, posing || cheer0);
      if (b.bones.rArm) rootStruggle(this, b, dt, posing || cheer0 || this.knockT > 0 || this.launched > 0);
      if (b.bones.rArm) chillShiver(this, b, dt, posing || cheer0 || this.knockT > 0 || this.launched > 0 || this.root > 0);
      if (b.bones.rArm) patFlames(this, b, dt, posing || guarding || casting || cheer0 || this.knockT > 0 || this.launched > 0 || this.dodgeT > 0 || this.slideT > 0 || this.hangT > 0 || this.wallSlide || speed > 7);
      if (b.bones.rArm) idleFidget(this, b, dt, speed, posing || guarding || casting || cheer0 || !this.grounded || this.hp < 35 || this.knockT > 0 || this.flinch > 0 || this.tauntT > 0);
      if (b.bones.rArm) hurtPose(this, b, dt, speed, posing || guarding || casting || cheer0 || this.burn > 0 || this.knockT > 0 || this.launched > 0 || this.dodgeT > 0 || this.slideT > 0 || this.hangT > 0 || this.wallSlide);
      if (b.bones.rArm && this._huW > .05 && this.grounded && speed > 1 && speed < 13) hurtLimp(this, b, speed);
      if (b.bones.rArm) windLean(this, b, dt, posing || cheer0 || this.knockT > 0 || this.launched > 0 || this.dodgeT > 0 || this.slideT > 0);
      if (b.bones.rArm) nearMiss(this, b, dt, posing || guarding || this.knockT > 0 || this.launched > 0 || this.dodgeT > 0);
      if (b.bones.rArm) headLead(this, b, dt, posing);
      if (b.bones.rArm) headWatch(this, b, dt, posing || cheer0);
      if (b.bones.rArm && this._mf) headAir(this, b, dt, posing || cheer0);
      if (b.bones.rArm) teeterPose(this, b, dt, posing || guarding);
      if (b.bones.rArm) windedPose(this, b, dt, posing || guarding || cheer0 || this.tauntT > 0);
      if (b.bones.rArm && this._mf && this._mf.suT > 0 && !posing) stepKnee(this, b);
      if (b.bones.rArm && this._mf) footPlant(this, b, dt, posing || cheer0);
      if (this._brT > 0) { this._brT -= dt; if (b.bones.rArm && !posing && this.alive) bracePose(this, b); }
      { const T1 = TRAV[this.el], k = (this.travK || 0); if (T1 && k > .01 && b.bones.rArm && !posing && !guarding && this.alive && !(this.dashT > 0)) { if (T1.board) surfPose(this, b, k); else if (T1.hover) hoverPose(this, b, k); } }
      { const pd = this.alive && !this.grounded && (this.pound || this.diving) && !(this.launched > 0) ? 1 : 0; this._pdW = (this._pdW || 0) + (pd - (this._pdW || 0)) * (1 - Math.exp(-dt * (pd ? 18 : 12))); if (this._pdW > .01 && b.bones.rArm && !posing) poundPose(this, b, this._pdW); if (this._pdW > .4 && (this.vy || 0) < -8 && !REPLAY) { const ec = ELS[this.el] ? (this._pdC && this._pdE === this.el ? this._pdC : (this._pdE = this.el, this._pdC = ghostCol(this.el))) : COL.air; for (let q = 0; q < (FXK < .6 ? 1 : 3); q++) { const a = Math.random() * Math.PI * 2, r = R(.35, .6); glow.emit(this.pos.clone().add(new V3(Math.cos(a) * r, R(.2, 1.8), Math.sin(a) * r)), new V3(0, R(6, 10), 0), ec, R(.09, .15), R(.2, .3), 0); } } } // diving down, streaks of air rush up past the body like speed lines
      if (this.heroT > 0) { this.heroT -= dt; if (this.mv && this.mv.lengthSq() > .3) this.heroT = Math.min(this.heroT, .2); if (this.alive && this.grounded && b.bones.rArm && !posing) heroLandPose(this, b); }
      { const ds = this.alive && this.dashT > 0 && this.dashA && !(this.launched > 0) ? 1 : 0; this._dsW = (this._dsW || 0) + (ds - (this._dsW || 0)) * (1 - Math.exp(-dt * (ds ? 16 : 9))); if (this._dsW > .01 && b.bones.rArm) dashPose(this, b, this._dsW); }
      if (b.bones.rArm && !posing && this.alive) { const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); if (this.flipT > 0) { const u = 1 - this.flipT / (this.flipM || .55); tuckPose(this, b, sm(Math.min(u / .14, (1 - u) / .22, 1))); } else if (this.rollT > 0) { const u = 1 - this.rollT / .42; tuckPose(this, b, sm(Math.min(u / .12, (1 - u) / .3, 1))); } }
      if (this._slF > 0) this._slF -= dt;
      if ((this.slideT > 0 || this._slF > 0) && b.bones.rArm && !posing && this.alive) slidePose(this, b); /* jumping out of a slide lets the slide pose and tilt unwind over a few frames instead of snapping upright */
      { const okS = this.alive && this.grounded && !air && !posing && !guarding && !(this.slideT > 0) && !(this.dodgeT > 0) && !(this.dashT > 0) && !(this.knockT > 0);
        if (speed < 1) this._still = .25; else this._still = (this._still || 0) - dt;
        if (okS && speed > 2.5 && (this._still > 0 || (this._stHand && GT.value - this._stHand < .25)) && !(this.startT > 0)) { this.startT = (this._stHand && GT.value - this._stHand < .25) || this.stopT > .04 ? .3 * (1 - .25 * .6) : .3; this._stHand = 0; /* setting off again mid-brake goes straight into the first stride already partway in, so the braced stance hands over to it */ this._still = 0; const ft = styleBones(b).rFoot; if (ft) { const pp = ft.getWorldPosition(_cp3).setY((this.floor || 0) + .06), bv = _cp4.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); for (let i = 0; i < (FXK < .6 ? 2 : 4); i++) dust.emit(pp.clone().add(rv(.1, 0)), bv.clone().multiplyScalar(R(1, 2)).add(new V3(R(-.4, .4), R(.3, .9), R(-.4, .4))), COL.dirt2, R(.18, .3), R(.3, .4), 0, .6, 1); } }
        if (this.startT > 0) { this.startT -= dt; if (okS && b.bones.rArm && speed > 1.5) startPose(this, b); else this.startT = 0; } }
      if (this.stopT > 0) { this.stopT -= dt; if (this.grounded && !posing && b.bones.rArm && this.mv.lengthSq() < .01) { stopPose(this, b); if (!REPLAY && this.stopT > .1 && Math.random() < (FXK < .6 ? .4 : .85)) { const sb = styleBones(b); if (sb.lFoot) { const fp = sb.lFoot.getWorldPosition(_cp3).setY((this.floor || 0) + .06), hs = Math.hypot(this.hv.x, this.hv.z) || 1; dust.emit(fp.clone().add(rv(.06, 0)), new V3(this.hv.x / hs * R(1.5, 3), R(.3, .8), this.hv.z / hs * R(1.5, 3)), COL.dirt2, R(.22, .36), R(.35, .5), 0, .55, 1); } } } else { if (this.stopT > .04 && this.grounded) this._stHand = GT.value; this.stopT = 0; } } // braking, the planted foot ploughs a little spray of dust forward as it skids
      { const gl = this.alive && !this.grounded && this.glide && !posing && !(this.launched > 0) && !(this.hangT > 0) ? 1 : 0; this._glW = (this._glW || 0) + (gl - (this._glW || 0)) * (1 - Math.exp(-dt * 8)); if (this._glW > .01 && b.bones.rArm) glidePose(this, b); }
      if (b.bones.rArm) wallRunPose(this, b, dt, this.wallRun > 0 && !this.grounded && this.alive && !posing);
      { const ln = this.alive && this.launched > 0 && !this.grounded && !(this.flipT > 0) ? 1 : 0; this._lnW = (this._lnW || 0) + (ln - (this._lnW || 0)) * (1 - Math.exp(-dt * (ln ? 12 : 9))); if (this._lnW > .01 && b.bones.rArm) launchPose(this, b); }
      if (this._mtD && !(this.climbT > 0) && !(this.mantleT > 0)) this._mtD = 0;
      if (b.bones.rArm && !posing && this.alive && (this.hangT > 0 || this.mantleT > 0 || this.climbT > 0 || (!this.grounded && (this.wallSlide || (this._wslW > .03 && this._wsN && !(this.flipT > 0) && !(this.dodgeT > 0)))))) climbPose(this, b);
      { const sw = this.alive && this.grounded && !posing && !guarding && this.sprint && !(this.slideT > 0) && !(this.dodgeT > 0) ? (this.trav ? 1 : .7) : 0; this._sprW = (this._sprW || 0) + (sw - (this._sprW || 0)) * (1 - Math.exp(-dt * 7)); if (this._sprW > .01) sprintPose(this, b); }
      if (this.landT > 0) { this.landT -= dt; if (!(this.rollT > 0) && !(this.flipT > 0) && !(this.heroT > 0) && b.bones.rArm) landPose(this, b); }
      if (b.real && b.bones.rArm) headSteady(this, b, dt, Math.hypot(this.v ? this.v.x : 0, this.v ? this.v.z : 0));
      if (posing || guarding) {
        b.g.updateMatrixWorld(true);
        const fwd = new V3(Math.sin(b.g.rotation.y), 0, Math.cos(b.g.rotation.y));
        if (posing) {
          BONE_W = this.castBlend * this.castBlend * (3 - 2 * this.castBlend);
          if (b.real && !this.castA.ult) { const k0 = 1 - Math.max(0, this.castT) / (this.castMax || .3), pk = k0 < .38 ? k0 / .38 : 1 - Math.min(1, (k0 - .38) / .62) * .55; BONE_W *= .25 + .75 * pk * pk * (3 - 2 * pk); } /* the realistic body throws the strike with the captured cross: the aim only takes over the arm as the blow lands, then lets it come back */
          const d = this.aim.clone(); d.y = Math.max(-.3, Math.min(.5, d.y)); d.normalize();
          const an = this.castAnim, k = 1 - Math.max(0, this.castT) / (this.castMax || .3);
          const arm = (side, dir) => { const B = b.bones; if (side) { pointBone(B.lArm, B.lFore, dir); pointBone(B.lFore, B.lHand, dir); } else { pointBone(B.rArm, B.rFore, dir); pointBone(B.rFore, B.rHand, dir); } };
          if (this.castA.ult && !this.castA.anim && an !== 'grab' && an !== 'draw') ultPose(this, b, fwd, d, k);
          else if (an === 'stomp') { const dn = fwd.clone().multiplyScalar(.6).add(new V3(0, -1, 0)).normalize(); arm(0, dn); arm(1, dn); b.g.position.y -= Math.sin(Math.min(1, k * 1.6) * Math.PI) * .35; }
          else if (an === 'jab') arm(this.jabSide ? 1 : 0, d);
          else if (an === 'spin') { const r = new V3(fwd.z, 0, -fwd.x); arm(0, r); arm(1, r.clone().negate()); if (b.root) b.root.rotation.y = Math.PI + (1 - k) * Math.PI * 2; }
          else if (an === 'lash') { const ar = this.castA.arc || .7, sw = (k * 2 - 1) * ar; const dl = fwd.clone().applyAxisAngle(UP, sw + .25), dr = fwd.clone().applyAxisAngle(UP, sw - .25); arm(1, dl); arm(0, dr); }
          else if (an === 'grab') { const dn = fwd.clone().multiplyScalar(.7).add(new V3(0, -1, 0)).normalize(); if (k < .45) { arm(0, dn); arm(1, dn); b.g.position.y -= Math.sin(k / .45 * Math.PI * .5) * .45; } else { const u = Math.min(1, (k - .45) / .35), up = dn.clone().lerp(d.clone().add(new V3(0, .35, 0)).normalize(), u).normalize(); arm(0, up); arm(1, up); b.g.position.y -= (1 - u) * .45; } }
          else if (an === 'draw') { const lo = fwd.clone().multiplyScalar(.5).add(new V3(0, -1, 0)).normalize(), u = Math.min(1, k * 1.7); arm(0, lo.clone().lerp(d, u).normalize()); arm(1, lo.clone().lerp(d, Math.max(0, u - .2)).normalize()); }
          else if (an === 'overhead') arm(0, UP.clone().lerp(d, Math.min(1, k * 1.5)).normalize());
          else if (an === 'throw') { const u = Math.min(1, k * 1.3); arm(0, slerpDir(fwd.clone().negate().add(UP).normalize(), d, u * u * (3 - 2 * u))); } // the swing turns at an even angle with an eased start and finish, instead of whipping through the middle
          else arm(0, d);
          BONE_W = 1;
        }
        if (guarding && !posing) { const d = fwd.clone().add(new V3(0, .9, 0)).normalize(); pointBone(b.bones.lArm, b.bones.lFore, d); pointBone(b.bones.lFore, b.bones.lHand, UP); }
        if (casting && b.bones.rHand) { b.bones.rHand.getWorldPosition(b.hand.position); b.hand.visible = true; for (let _pn = PN(dt * 45); _pn > 0; _pn--) handFx(this, b.hand.position); if (b.bones.lHand && Math.random() < dt * 25) handFx(this, b.bones.lHand.getWorldPosition(tmpH)); }
      }
      if (b.bones.rArm) handCurl(this, b, dt, posing, guarding, cheer); if (b.bones.rArm) skirtTick(this, b, dt);
    } else {
      const moving = speed > .5;
      this.walk += dt * (moving ? 11 : 0);
      const sw = moving ? Math.sin(this.walk) * .8 : 0;
      if (!this.grounded) { b.lL.rotation.x = -.8; b.lR.rotation.x = .3; } else { b.lL.rotation.x = sw; b.lR.rotation.x = -sw; }
      b.aL.rotation.x = guarding ? -1.6 : -sw * .7; b.aR.rotation.x = casting ? -1.6 : sw * .7;
      if (casting) { b.hand.position.copy(this.pos).add(new V3(0, 1.45, 0)).addScaledVector(new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), .8); b.hand.visible = true; }
    }
  }
}
function rebody(f) { if (!f.body || f.body.real || !fighters.includes(f)) return; const old = f.body, nb = makeBody(TEAMCOL[f.team], f.E.col, f.sk, f.el); if (!nb.real) return;
  nb.g.position.copy(old.g.position); nb.g.rotation.copy(old.g.rotation); nb.g.scale.copy(old.g.scale); scene.remove(old.g, old.hand); if (old.blob) scene.remove(old.blob); if (f.shield) { old.g.remove(f.shield); nb.g.add(f.shield); } if (f.halo) { old.g.remove(f.halo); nb.g.add(f.halo); } f.body = nb; scene.add(nb.g); gearUp(f); }
