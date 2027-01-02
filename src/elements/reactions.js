// Ground zones, blinding, and elements changing the arena (ice, fire, water...)
// root shells and colors for the new looks
function rootKOf(a) { return a && (a.shape === 'vine' || a.vis === 'plant' || (a.shape === 'sand' && a.root)) ? (a.vis === 'sand' || (a.shape === 'sand' && !a.vis) ? 'sandr' : 'vine') : a && a.vis === 'sand' ? 'sandr' : 'ice'; }
// zones: healing flower beds, quicksand, moving sandstorms
const zones = [];
function addZone(z) { const m = new THREE.Mesh(decGeo, new THREE.MeshBasicMaterial({ color: z.col, transparent: true, opacity: .45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); m.scale.setScalar(z.rad); m.position.set(z.p.x, .06, z.p.z); scene.add(m); z.m = m; zones.push(z); }
function updateZones(dt) {
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i]; z.t -= dt;
    if (z.follow) { z.p.copy(z.follow.pos); z.m.position.set(z.p.x, .06, z.p.z); }
    z.m.material.opacity = .45 * Math.min(1, z.t / .5); z.m.rotation.y += dt * (z.kind === 'sand' ? 1.5 : .3);
    const n = z.kind === 'storm' ? 10 : 4;
    if (z.kind === 'combo') { for (let _pn = PN(dt * 30); _pn > 0; _pn--) { const a = R(0, 6.3), r = R(0, z.rad), q = new V3(z.p.x + Math.cos(a) * r, R(.1, z.swirl ? 3 : .6), z.p.z + Math.sin(a) * r); const cc = C(z.col); (z.burn ? glow : dust).emit(q, z.swirl ? new V3(-Math.sin(a) * 7, R(.5, 2), Math.cos(a) * 7) : new V3(0, R(.3, 1), 0), cc, R(.25, .55), R(.4, .8), z.burn ? -1 : 0, .75, 1); } }
    else
    if (Math.random() < dt * n * 3) { const a = R(0, 6.3), r = R(0, z.rad), q = new V3(z.p.x + Math.cos(a) * r, z.kind === 'storm' ? R(.2, 3) : .2, z.p.z + Math.sin(a) * r); z.kind === 'heal' ? glow.emit(q, new V3(0, R(.8, 1.6), 0), Math.random() < .5 ? COL.leaf : C(0xffb0d0), R(.12, .25), R(.5, .9), -.5, .9) : dust.emit(q, z.kind === 'storm' ? new V3(-Math.sin(a) * 6, R(-.5, .5), Math.cos(a) * 6) : rv(.6, .3), COL.sand, R(.3, .7), R(.4, .8), 0, .6, 1); }
    if (state === 'play') for (const f of fighters) {
      if (!f.auth || !f.alive || f.pos.distanceTo(z.p) > z.rad) continue;
      if (z.kind === 'heal' && f.team === z.team) f.hp = Math.min(100, f.hp + z.heal * dt);
      else if (z.kind === 'combo' && f.team !== z.team && f.pos.y < 1.5) { if (z.slow) f.slow = Math.max(f.slow, z.mud ? .5 : .3); if (z.mud) f.hv.multiplyScalar(Math.max(0, 1 - dt * 4)); if (z.burn) f.burn = Math.max(f.burn, .6); if (z.dps) { f.hp -= z.dps * dt * typeMult(z.o.el, f.el); if (f.hp <= 0) f.die(z.o); } }
      else if ((z.kind === 'sand' || z.kind === 'storm') && f.team !== z.team && f.pos.y < 1) { f.slow = Math.max(f.slow, .3); if (z.dps) { f.hp -= z.dps * dt * typeMult(z.o.el, f.el); if (f.hp <= 0) f.die(z.o); } }
    }
    if (z.t <= 0) { scene.remove(z.m); z.m.material.dispose(); zones.splice(i, 1); }
  }
}
function blindFx(f, t) { f.blind = Math.max(f.blind || 0, t); }
let blindEl = null;
function updateBlind(dt) {
  let mx = 0; for (const L of locals) mx = Math.max(mx, L.f.blind || 0);
  if (!blindEl) { blindEl = document.createElement('div'); blindEl.style.cssText = 'position:fixed;inset:0;background:#fffbe8;pointer-events:none;z-index:5;opacity:0;transition:none'; document.body.append(blindEl); }
  blindEl.style.opacity = Math.min(.92, mx * .9).toFixed(3);
  for (const f of fighters) if (f.blind > 0) f.blind -= dt;
}
// ---------- Attack modifiers: momentum, directional attacks, air strikes; environment reactions ----------
const PLANTY = () => CUR === MAPS.plant || CUR === MAPS.temple || CUR === MAPS.earth;
let envT = 0;
function envReact(p) {
  const sh = p.a.shape, pos = p.pos; if (pos.y > 2.2 || state !== 'play' || REPLAY) return;
  const now = GT.value; if (now - envT < .35) return;
  if (sh === 'fire' && PLANTY()) { envT = now; addZone({ kind: 'combo', p: pos.clone().setY(0), rad: 2.2, t: 2.5, team: p.o.team, o: p.o, col: 0xff7a2a, dps: 4, burn: 1 }); }
  else if ((sh === 'ice' || sh === 'water' || sh === 'sea' || sh === 'trident' || sh === 'tsunami') && CUR === MAPS.fire) {
    for (const [x, z] of VENTS) if ((pos.x - x) ** 2 + (pos.z - z) ** 2 < 25) { envT = now; for (let k = 0; k < 40; k++) dust.emit(pos.clone().add(rv(1.5, .5)), new V3(R(-2, 2), R(2, 6), R(-2, 2)), C(0xe8eef2), R(1, 2), R(1, 1.8), -1, .5, 2); for (const f of fighters) if (f.team !== p.o.team && f.alive && f.pos.distanceTo(pos) < 5) { if (f.auth) blindFx(f, .9); } popNum(pos.clone().setY(2.5), 'Steam!', '#e8eef2'); break; }
  }
  else if (sh === 'air' || sh === 'gust' || sh === 'tornado') { for (const z of zones) if (z.kind === 'combo' && z.burn && z.p.distanceTo(pos) < z.rad + 2 && !z.fanned) { z.fanned = 1; z.rad *= 1.4; z.t += 1.5; z.m.scale.setScalar(z.rad); popNum(z.p.clone().setY(2), 'Fanned the flames!', '#ffb070'); } }
}
// Extra effects applied where the hit lands (victim's device)
function envHit(v, src, a) {
  if (!a || !src) return;
  const t = tp(src.el), sh = a.shape || a.vis;
  if ((t === 'water') && CUR === MAPS.water && v.grounded && onIce(v)) { v.root = Math.max(v.root, .7); v.rootK = 'ice'; popNum(v.pos.clone().add(new V3(0, 2.4, 0)), 'Frozen solid!', '#bfeaff'); }
  if (t === 'lightning' && (CUR === MAPS.water || WX === 'storm' || v.wetT > 0)) { v.root = Math.max(v.root, .5); v.rootK = 'stun'; v.slow = Math.max(v.slow, 1.2); }
  if (t === 'water') v.wetT = 3;
  if (t === 'fire' && v.wetT > 0) v.burn = Math.min(v.burn, .6);
}
