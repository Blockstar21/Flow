// Effects at the hands and feet while casting
// Where each element's power comes from: Earth rips rock out of the ground, Water pulls it up from a puddle, Fire ignites at the fists, Air gathers in a swirl, lightning crackles down from the sky.
function sourceFx(f, a, o, flat) {
  if (!f.body || f.burrow > 0) return;
  const s = srcEl(f.el), feet = f.pos.clone().setY(.05), front = feet.clone().addScaledVector(flat, 1.3);
  if (s === 'earth') {
    for (let k = 0; k < 10; k++) dust.emit(front.clone().add(rv(.7, 0)).setY(.1), new V3(R(-1, 1), R(3, 7), R(-1, 1)), Math.random() < .5 ? COL.dirt : COL.stone, R(.35, .8), .6, 14, .9, 1);
    for (let k = 0; k < 6; k++) { const q = front.clone().add(rv(.5, 0)).setY(.15), v = o.clone().sub(q).multiplyScalar(R(3, 5)); dust.emit(q, v, COL.stone, R(.2, .4), .28, 0, 1); }
    shock(front, 0x9c7a52, 1.8, .35);
  } else if (s === 'water') {
    shock(feet.clone().addScaledVector(flat, .6), 0x5cc8ff, 1.5, .5);
    for (let k = 0; k < 14; k++) { const q = feet.clone().add(new V3(R(-1, 1), .05, R(-1, 1))).addScaledVector(flat, .5), v = o.clone().sub(q).multiplyScalar(R(2.6, 4)); v.y += R(0, 2); glow.emit(q, v, k % 2 ? COL.ice : COL.ice2, R(.12, .26), .3, 4, .9); }
  } else if (s === 'fire') {
    for (let k = 0; k < 10; k++) glow.emit(o.clone().add(rv(.15)), rv(2.2, .6).addScaledVector(flat, 2), k % 3 ? COL.fire : COL.fire2, R(.2, .45), R(.15, .3), -1, 1);
    flashAt(o, 0xff8a3a, 1.8, .2, 8);
  } else if (s === 'air') {
    for (let k = 0; k < 14; k++) { const ang = k / 14 * Math.PI * 2, r = R(1.1, 1.8), q = o.clone().add(new V3(Math.cos(ang) * r, R(-.5, .5), Math.sin(ang) * r)), v = o.clone().sub(q).multiplyScalar(5).add(new V3(-Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(4)); dust.emit(q, v, COL.air, R(.2, .4), .22, 0, .55, 1); }
  } else if (s === 'bolt') {
    const top = o.clone().add(new V3(R(-1, 1), 7, R(-1, 1)));
    for (let k = 0; k < 12; k++) { const t = k / 11, q = top.clone().lerp(o, t).add(rv(.25 * (1 - t))); glow.emit(q, rv(.5), k % 2 ? COL.air : SPARK, R(.12, .22), .14, 0, 1); }
    flashAt(o, 0xbfd8ff, 2.2, .18, 10);
  }
}
function handFx(f, hp) {
  const s = srcEl(f.el);
  if (s === 'fire') glow.emit(hp.clone().add(rv(.06)), new V3(R(-.3, .3), R(1, 2), R(-.3, .3)), Math.random() < .6 ? COL.fire : COL.fire2, R(.12, .24), R(.15, .3), -1, .9);
  else if (s === 'water') glow.emit(hp.clone().add(rv(.08)), rv(.4, -.3), Math.random() < .5 ? COL.ice : COL.ice2, R(.08, .16), .3, 5, .8);
  else if (s === 'earth') dust.emit(hp.clone().add(rv(.08)), rv(.4, -.5), COL.dirt, R(.1, .2), .35, 8, .9);
  else if (s === 'bolt') glow.emit(hp.clone().add(rv(.12)), rv(1.5), SPARK, R(.06, .12), .1, 0, 1);
  else dust.emit(hp.clone().add(rv(.1)), rv(.8), COL.air, R(.1, .2), .25, 0, .5, 1);
}
