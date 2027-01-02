// Realm music and fighter voices
const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygd: [0, 1, 4, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], major: [0, 2, 4, 5, 7, 9, 11], harm: [0, 2, 3, 5, 7, 8, 11], penta: [0, 2, 4, 7, 9, 12, 14], mpenta: [0, 3, 5, 7, 10, 12, 15] };
const MUSIC = {
  temple: { bpm: 92, root: 50, sc: 'dorian', prog: [0, 5, 3, 4], pad: 'triangle', lead: 'sine', bass: [0, 3, 4, 6], drums: 'soft', arp: 2 },
  earth: { bpm: 84, root: 40, sc: 'mpenta', prog: [0, 3, 2, 0], pad: 'sawtooth', lead: 'triangle', bass: [0, 2, 4, 5], drums: 'heavy', arp: 2 },
  fire: { bpm: 128, root: 45, sc: 'phrygd', prog: [0, 1, 0, 6], pad: 'sawtooth', lead: 'square', bass: [0, 1, 2, 3, 4, 5, 6, 7], drums: 'drive', arp: 1 },
  air: { bpm: 100, root: 53, sc: 'lydian', prog: [0, 1, 4, 3], pad: 'sine', lead: 'sine', bass: [0, 4], drums: 'soft', arp: 1 },
  water: { bpm: 76, root: 49, sc: 'minor', prog: [0, 5, 2, 6], pad: 'sine', lead: 'triangle', bass: [0, 5], drums: 'soft', arp: 2 },
  metal: { bpm: 120, root: 40, sc: 'minor', prog: [0, 0, 5, 6], pad: 'square', lead: 'square', bass: [0, 1, 3, 4, 6], drums: 'industrial', arp: 1 },
  plant: { bpm: 96, root: 55, sc: 'penta', prog: [0, 3, 4, 2], pad: 'triangle', lead: 'sine', bass: [0, 3, 5], drums: 'wood', arp: 1 },
  shadow: { bpm: 70, root: 47, sc: 'harm', prog: [0, 5, 4, 0], pad: 'sawtooth', lead: 'sine', bass: [0], drums: 'heavy', arp: 4 },
  light: { bpm: 108, root: 50, sc: 'major', prog: [0, 4, 5, 3], pad: 'triangle', lead: 'sine', bass: [0, 4], drums: 'soft', arp: 1 },
  sand: { bpm: 104, root: 50, sc: 'phrygd', prog: [0, 1, 0, 1], pad: 'triangle', lead: 'triangle', bass: [0, 3, 4, 7], drums: 'hand', arp: 2 },
  zeus: { bpm: 116, root: 48, sc: 'minor', prog: [0, 5, 6, 4], pad: 'sawtooth', lead: 'sawtooth', bass: [0, 2, 4, 6], drums: 'drive', arp: 2 }
};
MUSIC.poseidon = MUSIC.water;
MUSIC.thor = { bpm: 96, root: 45, sc: 'minor', prog: [0, 6, 5, 6], pad: 'sawtooth', lead: 'triangle', bass: [0, 3, 5], drums: 'heavy', arp: 2 };
MUSIC.sea = { bpm: 88, root: 52, sc: 'dorian', prog: [0, 4, 5, 3], pad: 'sine', lead: 'triangle', bass: [0, 4, 5], drums: 'soft', arp: 2 };
const MUS = { timer: 0, next: 0, step: 0 };
const mfreq = m => 440 * Math.pow(2, (m - 69) / 12);
function musicStart() {
  if (!AU || MUS.timer) return;
  AU.music = AU.c.createGain(); AU.music.gain.value = SET.music / 100 * .35;
  const lp = AU.c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; AU.music.connect(lp).connect(AU.mg); AU.musLP = lp;
  MUS.timer = setInterval(musicTick, 60);
}
function mNote(t, f, dur, type, vol, atk = .01, cut = 3000, dest = AU.music) {
  const c = AU.c, o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter();
  o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(fl).connect(g).connect(dest); o.start(t); o.stop(t + dur + .05);
}
function mNoise(t, dur, vol, type, f, q = 1) {
  const c = AU.c, s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter();
  s.buffer = AU.noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(fl).connect(g).connect(AU.music); s.start(t, Math.random()); s.stop(t + dur + .02);
}
function mKick(t, v, low = 50) { const c = AU.c, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(low, t + .14); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(AU.music); o.start(t); o.stop(t + .32); }
function musicTick() {
  if (!AU || !AU.music) return;
  const c = AU.c;
  if (c.state !== 'running' || SET.music <= 0) { MUS.next = 0; return; }
  const key = Object.keys(MAPS).find(k => MAPS[k] === CUR) || 'temple', M = MUSIC[key] || MUSIC.temple;
  const spb = 60 / M.bpm / 2, play = state === 'play' || state === 'count', calm = state === 'menu';
  if (MUS.next < c.currentTime) MUS.next = c.currentTime + .06;
  while (MUS.next < c.currentTime + .25) {
    const t = MUS.next, st = MUS.step, s = st % 8, bar = Math.floor(st / 8) % M.prog.length, sc = SCALES[M.sc];
    const deg = d => { const n = sc.length, o = Math.floor(d / n); return M.root + sc[((d % n) + n) % n] + 12 * o; };
    const r = M.prog[bar], chord = [deg(r), deg(r + 2), deg(r + 4)];
    if (s === 0) chord.forEach((m, i) => mNote(t, mfreq(m + 12), spb * 8.2, M.pad, .045 - i * .006, .35, M.pad === 'sine' ? 4000 : 1400));
    if (!calm && M.bass.includes(s)) mNote(t, mfreq(chord[0] - 12), spb * 1.6, M.bass.length > 4 ? 'sawtooth' : 'triangle', .09, .01, 600);
    if (st % M.arp === 0 && (play || s % 4 === 0)) { const k = Math.floor(st / M.arp), m = chord[k % 3] + 24 + (k % 6 >= 3 ? 12 : 0); mNote(t, mfreq(m), spb * 1.4, M.lead, calm ? .02 : .028, .005, 3500); }
    if (play) {
      const d = M.drums;
      if (d === 'heavy') { if (s === 0 || s === 5) mKick(t, .5, 38); if (s === 4) mNoise(t, .25, .14, 'bandpass', 900, .8); }
      else if (d === 'drive') { if (s % 2 === 0) mKick(t, .42); if (s === 2 || s === 6) mNoise(t, .14, .16, 'bandpass', 1800, .7); mNoise(t, .04, .05, 'highpass', 8000); }
      else if (d === 'industrial') { if (s === 0 || s === 3 || s === 4) mKick(t, .45, 42); if (s === 2 || s === 6) { mNoise(t, .12, .18, 'bandpass', 2500, 2); mNote(t, 1200, .08, 'square', .02, .001, 5000); } mNoise(t, .03, .04, 'highpass', 9000); }
      else if (d === 'wood') { if (s === 0 || s === 4) mKick(t, .3); if (s % 2 === 1) mNote(t, mfreq(chord[1] + 24), .09, 'sine', .05, .001, 6000); }
      else if (d === 'hand') { if (s === 0 || s === 3 || s === 6) mNote(t, s === 0 ? 110 : 190, .18, 'sine', .25, .002, 800); if (s === 2 || s === 5 || s === 7) mNoise(t, .07, .1, 'bandpass', 2600, 3); }
      else { if (s === 0) mKick(t, .3); if (s === 4) mNoise(t, .12, .07, 'bandpass', 1500, .8); if (s % 2 === 1) mNoise(t, .03, .025, 'highpass', 9000); }
    }
    MUS.next += spb; MUS.step++;
  }
}
// Voice lines use the browser's built-in speech voices.
const VOICE = {
  thor: { p: .45, r: .82, ult: 'Feel the thunder!', ko: 'Hammered.' },
  earth: { p: .6, r: .9, ult: 'The ground obeys me!', ko: 'Crushed.' }, fire: { p: 1.1, r: 1.15, ult: 'Burn it all!', ko: 'Burned out.' },
  air: { p: 1.3, r: 1.2, ult: 'Feel the storm!', ko: 'Blown away.' }, water: { p: 1, r: .95, ult: 'Freeze!', ko: 'Washed out.' },
  zeus: { p: .5, r: .85, ult: 'Kneel before Olympus!', ko: 'Struck down.' }, poseidon: { p: .55, r: .85, ult: 'The sea rises!', ko: 'Swept away.' },
  metal: { p: .45, r: .9, ult: 'Steel storm!', ko: 'Scrap.' }, plant: { p: 1.2, r: 1, ult: 'Grow!', ko: 'Pruned.' },
  shadow: { p: .7, r: .85, ult: 'Into the dark.', ko: 'Gone.' }, light: { p: 1.35, r: 1.1, ult: 'Shine!', ko: 'Lights out.' }, sand: { p: .8, r: .95, ult: 'Be buried!', ko: 'Dust.' }
};
let voiceT = 0;
function say(f, text, force) {
  if (!SET.voice || !text || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
  const now = performance.now(); if (!force && now - voiceT < 1800) return; voiceT = now;
  try { const v = VOICE[f && f.el] || { p: 1, r: 1 }, u = new SpeechSynthesisUtterance(text); u.pitch = v.p; u.rate = v.r; if (REALFIRE && f && REAL_WOMEN.includes(f.el)) { const vs = speechSynthesis.getVoices(), fv = vs.find(x => /female|woman|samantha|zira|victoria|karen|moira|tessa|fiona|susan|hazel|serena|allison|ava/i.test(x.name) && /^en/i.test(x.lang)); if (fv) u.voice = fv; u.pitch = Math.max(v.p, 1.15); } /* on the trial page the fighters rebuilt as women speak with a woman's voice where the device has one */ u.volume = Math.min(1, SET.vol / 100); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
}
