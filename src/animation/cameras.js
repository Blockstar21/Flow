// Intro, KO and replay cameras
// ---------- KO cam and round replays ----------
const REC = { fr: [], casts: [] }; let REPLAY = null, CINE = null, recT = 0;
function recReset() { REC.fr.length = 0; REC.casts.length = 0; recT = 0; REPLAY = null; CINE = null; const r = $('rpl'); if (r) r.classList.add('hide'); }
function snapFrame() { REC.fr.push({ t: roundClock, s: fighters.map(f => [f.pos.x, f.pos.y, f.pos.z, f.body.g.rotation.y, f.alive ? 1 : 0, f.hp, f.wv && f.hiddenNow && !f.alive ? 1 : 0]) }); }
function recordFrame() {
  if (state !== 'play' || tut) return;
  for (const f of fighters) { if (f._wasAlive && !f.alive) { f.deadAt = roundClock; f.deadPos = f.pos.clone(); } f._wasAlive = f.alive; }
  if (roundClock - recT < 1 / 30) return; recT = roundClock; snapFrame();
  while (REC.fr.length && REC.fr[0].t < roundClock - 7) REC.fr.shift();
  while (REC.casts.length && REC.casts[0].t < roundClock - 7) REC.casts.shift();
}
function recCast(f, i, o, aim, mods) { if (REPLAY || state !== 'play' || tut) return; REC.casts.push({ t: roundClock, fi: fighters.indexOf(f), i, o: o.clone(), aim: aim.clone(), mods }); }
// match winner showcase: once the knockout replay is done, the camera circles the winner up close while confetti in their element's colours rains down
let WINSHOW = null, OVERAT = null;
function winShowTick(dt) {
  if (state !== 'over' || tut || PRACTICE || STG || XR.on) { OVERAT = null; if (WINSHOW) { if (CINE && CINE.win) CINE = null; WINSHOW = null; } return; }
  if (OVERAT == null) OVERAT = performance.now();
  if (!WINSHOW) {
    if (performance.now() - OVERAT < 2400 || REPLAY || CINE) return;
    const al = fighters.filter(f => f.team === lastWin && f.alive), mine = al.find(f => f.kind === 'local'), w = mine || al.sort((a, b) => b.hp - a.hp)[0]; if (!w) return;
    WINSHOW = { f: w, t: 0, cols: [new THREE.Color(w.E.col).multiplyScalar(1.5), new THREE.Color(1.6, 1.3, .5), new THREE.Color(1.4, 1.4, 1.4), new THREE.Color(w.E.col).offsetHSL(.08, 0, .1).multiplyScalar(1.3)] };
    for (const L of locals) { L.cineA = w.body.g.rotation.y + Math.PI + .45; L.cineP = null; }
    CINE = { p: w.pos.clone(), start: performance.now(), dur: 1e7, follow: w, slow: 1, win: 1 };
    shock(w.pos.clone().setY(.08), w.E.col, 3, .6); shock(w.pos.clone().setY(.08), 0xffe08a, 2, .45);
    for (let k = 0; k < 40; k++) glow.emit(w.pos.clone().add(new V3(R(-.4, .4), R(0, .4), R(-.4, .4))), new V3(R(-3, 3), R(5, 10), R(-3, 3)), WINSHOW.cols[k % 4], R(.06, .12), R(1, 1.6), 6);
  }
  const W = WINSHOW; W.t += dt; if (!(CINE && CINE.win)) return; const p = W.f.pos;
  const n = FXK < .6 ? 2 : 5; for (let k = 0; k < n; k++) glow.emit(new V3(p.x + R(-2.6, 2.6), p.y + R(3.5, 5), p.z + R(-2.6, 2.6)), new V3(R(-.4, .4), R(-1.4, -.7), R(-.4, .4)), W.cols[Math.floor(Math.random() * 4)], R(.08, .14), R(2.4, 3.2), .5, .95);
  if (Math.random() < dt * 1.2) for (let k = 0; k < 14; k++) glow.emit(new V3(p.x + R(-2, 2), p.y + R(2.5, 4), p.z + R(-2, 2)), rv(3, 1), W.cols[k % 4], R(.05, .09), R(.5, .9), 3);
}
function onRoundEnd(w) {
  if (tut || CINE || REPLAY) return;
  for (const f of fighters) { if (f._wasAlive !== false && !f.alive && f.deadAt == null) { f.deadAt = roundClock; f.deadPos = f.pos.clone(); } f._wasAlive = f.alive; }
  snapFrame();
  let v = null; for (const f of fighters) if (f.team !== w && f.deadAt != null && (!v || f.deadAt > v.deadAt)) v = f;
  const p = v ? (v.deadPos || v.pos).clone() : (locals[0] ? locals[0].f.pos.clone() : new V3());
  CINE = { p, start: performance.now(), dur: 1900 };
  hitstop(1.3, .22);
  if (REC.fr.length > 8) setTimeout(() => startReplay(v), 2100);
}
function startReplay(v) {
  if (!(state === 'between' || state === 'over') || REC.fr.length < 8 || REPLAY) return;
  const tEnd = REC.fr[REC.fr.length - 1].t, ko = v && v.deadAt != null ? v.deadAt : tEnd;
  const t0 = Math.max(REC.fr[0].t, ko - 3.6);
  let ci = REC.casts.findIndex(c => c.t >= t0); if (ci < 0) ci = REC.casts.length;
  REPLAY = { t0, t1: Math.min(tEnd, ko + .8), t: t0, ci, focus: v, save: fighters.map(f => ({ p: f.pos.clone(), alive: f.alive, hp: f.hp, yaw: f.yaw, vis: !(f.wv && f.hiddenNow && !f.alive) })) };
  projs.splice(0).forEach(p => scene.remove(p.m)); REPLAY.ban = $('banner').innerHTML; banner('');
  const r = $('rpl'); if (r) r.classList.remove('hide');
}
function replayTick(dt) {
  const P = REPLAY; P.t += dt * .7;
  const fr = REC.fr; let j = 0; while (j < fr.length - 2 && fr[j + 1].t < P.t) j++;
  const A = fr[j], B = fr[j + 1] || A, k = B.t > A.t ? Math.min(1, Math.max(0, (P.t - A.t) / (B.t - A.t))) : 0;
  fighters.forEach((f, i) => {
    const a = A.s[i], b = B.s[i]; if (!a || !b) return;
    f.pos.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
    const was = f.alive; f.alive = !!a[4]; f.hp = a[5]; f.kb.set(0, 0, 0); f.vy = 0; f.yaw = a[3];
    if (f.wv) { f.body.g.visible = !a[6]; f.hiddenNow = !!a[6]; }
    f.body.g.rotation.y = a[3]; if (f.alive) { f.body.g.rotation.x = 0; f.body.g.position.copy(f.pos); } else if (was) f.body.g.position.copy(f.pos);
  });
  while (P.ci < REC.casts.length && REC.casts[P.ci].t <= P.t) { const c = REC.casts[P.ci++], f = fighters[c.fi]; if (f && f.alive) { try { f.cast(c.i, c.aim, c.o, c.mods); } catch (e) {} } }
  if (P.t >= P.t1) stopReplay();
}
function stopReplay() {
  const P = REPLAY; if (!P) return; REPLAY = null;
  fighters.forEach((f, i) => { const s = P.save[i]; if (!s) return; f.pos.copy(s.p); f.alive = s.alive; f.hp = s.hp; f.yaw = s.yaw; f.body.g.position.copy(f.pos); f.streamT = 0; f.castT = 0; if (f.wv) { f.body.g.visible = s.vis !== false; f.hiddenNow = s.vis === false; } });
  projs.splice(0).forEach(p => scene.remove(p.m));
  const r = $('rpl'); if (r) r.classList.add('hide');
  if (P.ban && (state === 'between' || state === 'over')) $('banner').innerHTML = P.ban;
}
// match intro camera: a wide sweep around the arena from high up, then a glide down to settle behind your fighter as the countdown runs
let INTRO = null;
const _ia = new V3(), _ib = new V3(), _ic = new V3(), _id = new V3();
function introCam(L, dt) {
  const I = INTRO; I.t += dt; const u = I.t / I.dur; if (u >= 1) { INTRO = null; return false; }
  const f = L.f; if (!I.e) { const foes = fighters.filter(o => o.alive && o.team !== f.team); I.e = new V3(); foes.forEach(o => I.e.add(o.pos)); I.e.multiplyScalar(1 / Math.max(1, foes.length)); I.e.y = foes.length ? foes[0].pos.y : 0; I.n = foes.length; }
  const back = f.team ? 8 : -8, endP = _ia.copy(f.pos).add(_ib.set(0, 4, back)), endT = _ic.copy(f.pos).add(_ib.set(0, 1.4, -back * .75));
  const toMe = Math.atan2(f.pos.x - I.e.x, f.pos.z - I.e.z), e = x => x * x * (3 - 2 * x), rr = 5.5 + I.n * 1.2;
  const orbit = (k, out) => { const a = toMe + 1.1 - k * 1.5; return out.set(I.e.x + Math.sin(a) * rr, I.e.y + 2.1 + k * .6, I.e.z + Math.cos(a) * rr); };
  const S = .45;
  if (u < S) { orbit(e(u / S) * .9 + u / S * .1, L.cam.position); L.cam.lookAt(I.e.x, I.e.y + 1.3, I.e.z); }
  else { const k = e((u - S) / (1 - S)), a = orbit(1, _id), mid = new V3().addVectors(a, endP).multiplyScalar(.5); mid.y += 3;
    const q = 1 - k; L.cam.position.set(q * q * a.x + 2 * q * k * mid.x + k * k * endP.x, q * q * a.y + 2 * q * k * mid.y + k * k * endP.y, q * q * a.z + 2 * q * k * mid.z + k * k * endP.z);
    _ib.set(I.e.x, I.e.y + 1.3, I.e.z).lerp(endT, k * k); L.cam.lookAt(_ib); }
  L.camPos.copy(L.cam.position); L.cineA = null; L.cineP = null;
  return true;
}
function cineCam(L, dt) {
  let p = null, r = 5.2, h = 2, spd = .7;
  if (INTRO && !REPLAY && L.f) { if (introCam(L, dt)) return true; }
  if (CINE) { if (performance.now() - CINE.start > CINE.dur) CINE = null; else { p = CINE.follow ? CINE.follow.pos.clone() : CINE.p; if (CINE.follow) { r = 4.6; h = 1.4; spd = .9; } } }
  if (!p && REPLAY) {
    const v = REPLAY.focus, alive = fighters.filter(f => f.alive);
    if (v && v.alive) { let near = null, nd = 1e9; for (const f of alive) if (f.team !== v.team) { const d = f.pos.distanceTo(v.pos); if (d < nd) { nd = d; near = f; } } p = near && nd < 25 ? v.pos.clone().lerp(near.pos, .5) : v.pos.clone(); r = Math.max(7, Math.min(16, nd * .8 + 4)); }
    else p = v ? (v.deadPos || v.pos).clone() : alive.length ? alive[0].pos.clone() : new V3();
    h = 4; spd = .22;
  }
  if (!p) { L.cineA = null; return false; }
  if (L.cineA == null) L.cineA = L.yaw + Math.PI;
  L.cineA += dt * spd * (CINE ? (CINE.slow ? .25 : 3) : 1);
  if (!L.cineP) L.cineP = p.clone(); L.cineP.lerp(p, 1 - Math.exp(-4 * dt));
  const c = L.cineP;
  L.cam.position.set(c.x + Math.sin(L.cineA) * r, Math.max(.8, c.y) + h, c.z + Math.cos(L.cineA) * r);
  L.cam.lookAt(c.x, Math.max(0, c.y) + 1.1, c.z);
  L.camPos.copy(L.cam.position);
  return true;
}
addEventListener('keydown', e => { if (REPLAY && (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter')) stopReplay(); });
addEventListener('pointerdown', () => { if (REPLAY) stopReplay(); });
