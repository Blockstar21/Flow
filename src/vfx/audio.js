// Sound engine and every sound effect
// ---------- Audio (procedural, spatial) ----------

let actx = null, AU = null;
function unlockAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const c = actx, sr = c.sampleRate;
  const master = c.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 4; master.attack.value = .003; master.release.value = .2;
  const mg = c.createGain(); mg.gain.value = .9; master.connect(mg).connect(c.destination);
  const noise = c.createBuffer(1, sr * 2, sr), nd = noise.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < nd.length; i++) { const w = Math.random() * 2 - 1; nd[i] = w; }
  const brown = c.createBuffer(1, sr * 2, sr), bd = brown.getChannelData(0); let lb = 0;
  for (let i = 0; i < bd.length; i++) { lb = (lb + .02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = lb * 3.5; }
  const ir = c.createBuffer(2, sr * 2.2, sr);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t / 2.2, 3) * (t < .01 ? t / .01 : 1); } }
  const verb = c.createConvolver(); verb.buffer = ir; const vg = c.createGain(); vg.gain.value = .32; verb.connect(vg).connect(master);
  AU = { c, master, verb, noise, brown, mg }; applySet(); musicStart();
  // ambient wind bed
  const wsrc = c.createBufferSource(); wsrc.buffer = brown; wsrc.loop = true;
  const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 380; wf.Q.value = .6;
  const wg = c.createGain(); wg.gain.value = .05;
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .09; lg.gain.value = .03; lfo.connect(lg).connect(wg.gain);
  const lfo2 = c.createOscillator(), lg2 = c.createGain(); lfo2.frequency.value = .13; lg2.gain.value = 180; lfo2.connect(lg2).connect(wf.frequency);
  wsrc.connect(wf).connect(wg).connect(master); wsrc.start(); lfo.start(); lfo2.start();
}
// listener = first local camera (or menu camera)
function earOf() { const L = locals[0]; return L ? L.cam : menuCam; }
function bus(pos, vol = 1, wet = .25) {
  const c = AU.c, g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null;
  let k = 1, pan = 0;
  if (pos) {
    const cam = earOf(), d = cam.position.distanceTo(pos);
    k = 1 / (1 + Math.max(0, d - 4) * .07);
    const right = new V3(1, 0, 0).applyQuaternion(cam.quaternion), to = pos.clone().sub(cam.position).normalize();
    pan = Math.max(-1, Math.min(1, to.dot(right) * .85));
  }
  g.gain.value = vol * k;
  if (p) { p.pan.value = pan; g.connect(p); p.connect(AU.master); } else g.connect(AU.master);
  const s = c.createGain(); s.gain.value = wet * (pos ? 1.4 - k * .6 : 1); g.connect(s).connect(AU.verb);
  return g;
}
function nz(out, t, dur, { type = 'bandpass', f0 = 1000, f1 = f0, q = 1, a = .005, peak = 1, brown = false, rate = 1 } = {}) {
  const c = AU.c, s = c.createBufferSource(); s.buffer = brown ? AU.brown : AU.noise; s.playbackRate.value = rate;
  const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + .05); return g;
}
function tone(out, t, dur, { type = 'sine', f0 = 100, f1 = f0, a = .003, peak = 1 } = {}) {
  const c = AU.c, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + .05);
}
function crackle(out, t, dur, n = 14, peak = .5) { for (let i = 0; i < n; i++) nz(out, t + Math.random() * dur, .015 + Math.random() * .03, { type: 'highpass', f0: R(1500, 4000), q: .7, a: .001, peak: peak * R(.3, 1) }); }
function chimes(out, t, n = 5, peak = .25, base = 2200) { for (let i = 0; i < n; i++) { const f = base * R(.8, 2.4); tone(out, t + i * R(.005, .03), R(.15, .5), { f0: f, f1: f * .98, peak: peak * R(.4, 1) }); } }
function thud(out, t, peak = 1, f = 70, dur = .35) { tone(out, t, dur, { f0: f * 1.8, f1: f * .5, peak }); nz(out, t, dur * .6, { type: 'lowpass', f0: 900, f1: 120, q: .5, peak: peak * .6, brown: true }); }
function gravel(out, t, dur, peak = .5) { nz(out, t, dur, { type: 'lowpass', f0: 1800, f1: 300, q: .7, peak, a: .01 }); for (let i = 0; i < 10; i++) nz(out, t + Math.random() * dur * .8, .04, { type: 'bandpass', f0: R(500, 1800), q: 2, a: .002, peak: peak * R(.3, .8) }); }
function whoosh(out, t, dur, f0, f1, peak = .5, q = 1.2) { nz(out, t, dur, { type: 'bandpass', f0, f1, q, a: dur * .35, peak }); }
// ---------- Realm music (generated live) and fighter voice lines ----------
function sfx(a, f) {
  if (!AU) return;
  let el = f && f.el; const t = AU.c.currentTime + .005, pos = f && f.pos ? f.pos.clone().setY(1.2) : null;
  const big = !!a.ult, o = bus(pos, big ? 1.1 : .75, big ? .45 : .22);
  if (el === 'thor') el = 'zeus';
  if (el === 'zeus') {
    if (a.k === 'armor') { crackle(o, t, .8, 30, .5); nz(o, t, .8, { type: 'bandpass', f0: 3000, f1: 2000, q: 3, a: .05, peak: .3 }); return; }
    if (a.k === 'storm') { nz(o, t, 3, { type: 'lowpass', f0: 300, f1: 120, a: .4, peak: .9, brown: true }); return; }
    if (a.k === 'chain') return;
    nz(o, t, .12, { type: 'highpass', f0: 2500, f1: 5000, a: .001, peak: .9 }); crackle(o, t, .2, 10, .5); if (a.k === 'blink' || a.big) sfxThunder(pos, .6); return;
  }
  if (el === 'poseidon') {
    if (a.k === 'dolphins') { for (let j = 0; j < 3; j++) { nz(o, t + j * .08, .5, { type: 'lowpass', f0: 3000, f1: 500, q: .4, peak: .8 }); } tone(o, t + .1, .25, { type: 'sine', f0: 2200, f1: 3200, peak: .1 }); tone(o, t + .25, .2, { type: 'sine', f0: 2600, f1: 3600, peak: .08 }); return; }
    if (a.shape === 'tsunami') { nz(o, t, 2.6, { type: 'lowpass', f0: 400, f1: 1200, a: .6, peak: 1.2, brown: true }); nz(o, t, 2.6, { type: 'bandpass', f0: 1500, f1: 3000, q: .5, a: .8, peak: .5 }); return; }
    if (a.shape === 'trident') { whoosh(o, t, .35, 400, 1800, .5, 1.4); chimes(o, t, 2, .1, 1200); return; }
    el = 'water';
  }
  switch (el) {
    case 'fire':
      if (a.k === 'stream') { nz(o, t, a.dur || 1.5, { type: 'bandpass', f0: 700, f1: 500, q: .5, a: .08, peak: .9 }); nz(o, t, a.dur || 1.5, { type: 'lowpass', f0: 300, f1: 200, a: .1, peak: .8, brown: true }); crackle(o, t, a.dur || 1.5, 40, .35); break; }
      if (a.k === 'armor') { whoosh(o, t, .7, 200, 1200, .7, .7); crackle(o, t + .1, .8, 18, .3); break; }
      whoosh(o, t, big ? 1.1 : .45, 300, 1600, big ? 1.2 : .7, .8); nz(o, t, big ? 1 : .4, { type: 'lowpass', f0: 500, f1: 150, a: .02, peak: big ? 1 : .5, brown: true }); crackle(o, t, big ? .9 : .35, big ? 30 : 8, .4);
      if (big) thud(o, t, 1, 50, .9);
      break;
    case 'earth':
      if (a.k === 'wall' || a.k === 'armor') { nz(o, t, .55, { type: 'lowpass', f0: 160, f1: 500, a: .05, peak: 1.1, brown: true }); gravel(o, t + .05, .5, .5); thud(o, t + .25, .6, 60, .3); break; }
      if (a.k === 'quake') { thud(o, t, 1.3, 40, 1.4); nz(o, t, 1.6, { type: 'lowpass', f0: 220, f1: 60, a: .03, peak: 1.4, brown: true }); gravel(o, t + .05, 1.2, .8); break; }
      if (a.k === 'burrow') { gravel(o, t, .6, .7); nz(o, t, .5, { type: 'lowpass', f0: 300, f1: 100, peak: .8, brown: true }); break; }
      thud(o, t, .9, 65, .3); gravel(o, t + .02, .3, .45); whoosh(o, t + .05, .35, 250, 600, .3);
      break;
    case 'air':
      if (a.shape === 'tornado' || big) { whoosh(o, t, big ? 2.2 : 1.6, 300, 900, big ? 1 : .7, 2); nz(o, t, big ? 2.2 : 1.6, { type: 'bandpass', f0: 1400, f1: 2200, q: 4, a: .3, peak: .25 }); break; }
      if (a.k === 'leap') { whoosh(o, t, .6, 300, 2400, .8, .9); break; }
      if (a.k === 'wall') { whoosh(o, t, .9, 500, 1500, .6, .6); break; }
      whoosh(o, t, .3, 1200, 5000, .6, 1.8); nz(o, t, .2, { type: 'highpass', f0: 3000, f1: 6000, peak: .25 });
      break;
    case 'water':
      if (a.k === 'whip') { nz(o, t, .35, { type: 'highpass', f0: 1200, f1: 600, q: .7, peak: .7 }); for (let i = 0; i < 6; i++) tone(o, t + R(0, .2), .06, { f0: R(400, 900), f1: R(1200, 2000), peak: .15 }); break; }
      if (a.k === 'dash') { nz(o, t, .8, { type: 'lowpass', f0: 2500, f1: 400, q: .4, a: .1, peak: .9 }); for (let i = 0; i < 10; i++) tone(o, t + R(0, .6), .05, { f0: R(300, 800), f1: R(900, 1600), peak: .12 }); break; }
      if (a.k === 'wall' || big) { nz(o, t, big ? 1.4 : .5, { type: 'bandpass', f0: 3000, f1: 800, q: .6, peak: .8 }); chimes(o, t + .05, big ? 14 : 6, .2, 1800); if (big) thud(o, t, 1, 45, 1.1); break; }
      chimes(o, t, 3, .18, 2600); nz(o, t, .18, { type: 'highpass', f0: 2500, f1: 5000, peak: .35 }); whoosh(o, t, .25, 1500, 3500, .3);
      break;
    default: whoosh(o, t, .3, 600, 2000, .4);
  }
}
function sfxThunder(p, big = 1) {
  if (!AU) return; const t = AU.c.currentTime + .005, o = bus(p, .9 * big, .5);
  nz(o, t, .09, { type: 'highpass', f0: 1800, f1: 4000, a: .001, peak: 1.2 }); crackle(o, t, .15, 12, .7);
  nz(o, t + .02, 1.6 * big, { type: 'lowpass', f0: 500, f1: 60, a: .03, peak: 1.2 * big, brown: true }); thud(o, t, .8 * big, 45, 1);
}
function sfxImpact(p, sh) {
  if (sh === 'hammer') { sfxThunder(p, .45); return; }
  if (!AU) return;
  const t = AU.c.currentTime + .005, o = bus(p, .8, .3);
  if (sh === 'bolt') { sfxThunder(p, .5); return; }
  if (sh === 'dolphin' || sh === 'trident' || sh === 'tsunami') { nz(o, t, .5, { type: 'lowpass', f0: 3500, f1: 400, q: .4, peak: .9 }); for (let i = 0; i < 8; i++) tone(o, t + R(0, .3), .05, { f0: R(300, 800), f1: R(900, 1600), peak: .12 }); if (sh === 'trident') chimes(o, t, 3, .15, 1500); return; }
  if (sh === 'fire') { thud(o, t, .7, 60, .4); nz(o, t, .5, { type: 'lowpass', f0: 2500, f1: 200, peak: .7 }); crackle(o, t, .4, 10, .35); }
  else if (sh === 'rock') { thud(o, t, 1, 55, .4); gravel(o, t, .45, .6); }
  else if (sh === 'ice') { chimes(o, t, 7, .2, 2400); nz(o, t, .25, { type: 'highpass', f0: 3000, f1: 1500, peak: .5 }); }
  else nz(o, t, .3, { type: 'bandpass', f0: 1500, f1: 500, q: .8, peak: .35 });
}
function sfxBeat(v) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(null, v, 0); tone(o, t, .14, { f0: 62, f1: 38, peak: 1 }); tone(o, t + .17, .12, { f0: 54, f1: 34, peak: .7 }); }
function sfxHit(p, dmg, tm) {
  if (!AU || dmg < 1) return;
  const t = AU.c.currentTime + .005, o = bus(p, Math.min(1.1, .35 + dmg / 25), .12);
  tone(o, t, .12 + Math.min(.25, dmg / 60), { type: 'sine', f0: 95, f1: 38, peak: Math.min(1, .4 + dmg / 25) });
  if (dmg >= 9) { nz(o, t, .09 + dmg / 300, { type: 'lowpass', f0: 1400, f1: 200, a: .001, peak: Math.min(.9, dmg / 30) }); tone(o, t + .01, .08, { type: 'square', f0: 220, f1: 80, peak: .08 }); }
  tone(o, t, .18, { f0: 160, f1: 55, peak: .9 }); nz(o, t, .06, { type: 'bandpass', f0: 2200, f1: 900, q: .8, a: .001, peak: .6 });
  if (tm > 1) { nz(o, t, .12, { type: 'highpass', f0: 2500, f1: 4000, a: .001, peak: .5 }); tone(o, t, .25, { type: 'triangle', f0: 880, f1: 700, peak: .12 }); }
}
function sfxBlock(p) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(p.clone().setY(1), .7, .2); thud(o, t, .7, 90, .2); nz(o, t, .1, { type: 'bandpass', f0: 1800, f1: 900, q: 2, a: .001, peak: .6 }); }
function sfxParry(p) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(p.clone().setY(1), .8, .5); [1, 2.76, 5.4].forEach((m, i) => tone(o, t, .7 / (i + 1), { f0: 880 * m, peak: .3 / (i + 1) })); nz(o, t, .08, { type: 'highpass', f0: 3000, f1: 6000, a: .001, peak: .6 }); }
function sfxClash(p) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(p, .7, .35); nz(o, t, .25, { type: 'bandpass', f0: 2500, f1: 800, q: 1.2, a: .001, peak: .8 }); thud(o, t, .6, 70, .3); crackle(o, t, .15, 8, .4); }
function sfxWall(p) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(p.clone().setY(1), .5, .25); nz(o, t, .9, { type: 'lowpass', f0: 140, f1: 380, a: .1, peak: 1, brown: true }); gravel(o, t + .05, .8, .35); }
function sfxDodge(f) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(f.pos.clone().setY(1), .55, .1); whoosh(o, t, .32, 500, 1800, .7, 1); nz(o, t + .25, .12, { type: 'lowpass', f0: 800, f1: 300, peak: .25 }); }
function sfxStep(f) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(f.pos.clone(), .18, .05); nz(o, t, .07, { type: 'bandpass', f0: R(700, 1100), f1: 300, q: 1.2, a: .002, peak: .6 }); tone(o, t, .06, { f0: 110, f1: 60, peak: .3 }); }
function sfxLand(f) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(f.pos.clone(), .4, .08); thud(o, t, .7, 70, .2); nz(o, t, .12, { type: 'lowpass', f0: 1200, f1: 300, peak: .4 }); }
function sfxRank(lv) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(null, .25, .3); const b = 440 + lv * 6; [1, 1.5, 2].forEach((m, i) => tone(o, t + i * .05, .25, { f0: b * m, peak: .18 })); }
function sfxGong(fight) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(null, fight ? .55 : .3, .6); [1, 2.76, 5.4, 8.93].forEach((m, i) => tone(o, t, fight ? 2.4 / (i + 1) : .5, { f0: (fight ? 110 : 330) * m, peak: .35 / (i + 1) })); if (fight) thud(o, t, .6, 50, .8); }
function sfxKO(p) { if (!AU) return; const t = AU.c.currentTime + .005, o = bus(p, .9, .5); thud(o, t, 1.1, 45, 1); nz(o, t, 1, { type: 'lowpass', f0: 600, f1: 80, peak: .6, brown: true }); }
