// The cosmetic effects players equip (sparks, petals, snow...)
// cosmetic effects drift around the fighter who wears them (everyone in the match sees them)
let FLC = null;
function flairFx(f, dt) { for (let n = dt * (MOBILE ? 14 : 28); n > 0; n--) if (Math.random() < n) flair1(f); }
function flair1(f) {
  if (!FLC) FLC = { gold: C(0xffd05a), ember: C(0xff7a20), ember2: C(0xffc060), petal: C(0xff8fb8), petal2: C(0xffd0e0), snow: C(0xeaf6ff), star: C(0xc0a0ff), star2: C(0xffffff), volt: C(0x9ad8ff), voidc: C(0x2a1048), tmp: C(0xffffff) };
  const p = f.pos, t = GT.value, k = f.fx, F = FLC;
  if (k === 'sparks') { const a = t * 3 + Math.random() * 6.28; glow.emit(new V3(p.x + Math.cos(a) * .55, p.y + R(.05, .3), p.z + Math.sin(a) * .55), new V3(0, R(.6, 1.4), 0), F.gold, R(0.075, 0.135), R(.4, .7), 1.5, 1); }
  else if (k === 'embers') glow.emit(p.clone().add(new V3(R(-.4, .4), R(0, .4), R(-.4, .4))), new V3(R(-.3, .3), R(1, 2), R(-.3, .3)), Math.random() < .5 ? F.ember : F.ember2, R(0.075, 0.15), R(.6, 1.1), -.6, 1);
  else if (k === 'petals') dust.emit(p.clone().add(new V3(R(-.6, .6), R(1.6, 2.2), R(-.6, .6))), new V3(R(-.5, .5), R(-.7, -.4), R(-.5, .5)), Math.random() < .5 ? F.petal : F.petal2, R(0.105, 0.18), R(1, 1.6), .2, .95);
  else if (k === 'snow') glow.emit(p.clone().add(new V3(R(-.7, .7), R(1.8, 2.4), R(-.7, .7))), new V3(R(-.2, .2), R(-.8, -.5), R(-.2, .2)), F.snow, R(0.06, 0.12), R(1.2, 1.8), .1, .9);
  else if (k === 'stardust') { const a = t * 2 + Math.random() * 6.28, h = R(.3, 1.8); glow.emit(new V3(p.x + Math.cos(a) * .75, p.y + h, p.z + Math.sin(a) * .75), new V3(-Math.sin(a) * 1.2, .2, Math.cos(a) * 1.2), Math.random() < .6 ? F.star : F.star2, R(.09, .16), R(.6, 1), 0, 1); }
  else if (k === 'thunder') { const q = p.clone().add(new V3(R(-.4, .4), R(.2, 1.8), R(-.4, .4))); for (let i = 0; i < 3; i++) glow.emit(q, rv(2.5), F.volt, R(0.045, 0.09), R(.08, .16), 0, 1); }
  else if (k === 'void') dust.emit(p.clone().add(new V3(R(-.35, .35), R(0, .3), R(-.35, .35))), new V3(R(-.15, .15), R(.4, .8), R(-.15, .15)), F.voidc, R(.3, .55), R(.7, 1.1), -.2, .55, .6);
  else if (k === 'prism') { F.tmp.setHSL((t * .25 + Math.random() * .2) % 1, .9, .6); glow.emit(p.clone().add(new V3(R(-.3, .3), R(.1, 1.6), R(-.3, .3))), new V3(R(-.5, .5), R(.4, .9), R(-.5, .5)), F.tmp, R(.1, .17), R(.6, 1), 0, 1); }
}
