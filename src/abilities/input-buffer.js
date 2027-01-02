// Turning button presses into abilities, with early-press buffering
const BUF_T = .22;
function bufTick(L, dt) {
  const b = L.buf; if (!b) return;
  b.t -= dt; if (b.t <= 0 || !L.f.alive || state !== 'play') { L.buf = null; return; }
  if (L.f.castT > 0) return;
  L.buf = null;
  if (b.heavy) pHeavy(L, true); else pCast(L, b.i, true);
}
function pCast(L, i, fromBuf) {
  if (L && clashMash(L)) return;
  if (L && i === 0 && L.f.blocking && L.f.alive && state === 'play') { const bl = L.f.blocking; L.f.blocking = false; const ok = L.f.cast(13, L.aimDir()); L.f.blocking = bl; if (ok) return; }
  if (!L || !L.f.alive || state !== 'play') return;
  if (i === 0 && L.auraHold && L.f.aura >= 25 && L.f.cd[6] <= 0) { L.comboUsed = true; if (L.f.cast(6, L.aimDir())) return; }
  const ok = L.f.cast(i, L.aimDir());
  if (ok && i === 0) { L.chain = L.chainT > 0 ? (L.chain || 0) + 1 : 1; L.chainT = .9; }
  if (!ok && !fromBuf && canBuffer(L.f, i)) L.buf = { i, t: BUF_T };
}
function canBuffer(f, i) { const a = f.E.ab[i]; if (!a || a.ult) return false; return f.castT > 0 || (f.cd[i] > 0 && f.cd[i] <= BUF_T + .05); }
function auraPress(L) { if (!L) return; L.auraHold = true; L.comboUsed = false; }
function auraRelease(L) { if (!L || !L.auraHold) return; L.auraHold = false; if (!L.comboUsed) pCast(L, 4); }
function pHeavy(L, fromBuf) {
  if (!L || !L.f.alive || state !== 'play') return;
  const fin = L.chainT > 0 && L.chain >= 2, ok = L.f.cast(fin ? 8 : 7, L.aimDir());
  if (ok) { L.chain = 0; L.chainT = 0; if (fin) callout(L, 'Combo finisher!'); }
  else if (!fromBuf && L.f.castT > 0) { L.buf = { heavy: 1, t: BUF_T }; if (L.chainT > 0) L.chainT = Math.max(L.chainT, BUF_T + .05); }
}
function tryDodge(L) { const f = L.f; const dir = f.mv.lengthSq() > .01 ? f.mv : new V3(-Math.sin(L.yaw), 0, -Math.cos(L.yaw)); return f.dodge(dir); }
// a dodge pressed a moment too early (still cooling down, air dash already used just before landing, still held in place) is remembered briefly and fires as soon as it can, in the direction held at that moment
function pDodge(L) { if (!L) return; const f = L.f; if (tryDodge(L)) { L.dodgeBuf = 0; return; } if (f.alive && state === 'play' && f.flow >= DODGE_COST) L.dodgeBuf = .16; }
const _jr = new V3();
function pJump(L) { if (!L || !L.f.alive || state !== 'play') return; if (L.auraHold && L.f.aura >= 35) { L.comboUsed = true; if (L.f.cast(5, L.aimDir())) return; } const f = L.f; if (f.launched > 0 && !f.grounded) { airTech(f); return; } if (f.hangT > 0) { f.hangT = 1e-4; return; } const nearGround = f.vy < 0 && f.pos.y - (f.floor || 0) < .7; if (f.grounded || (f.coyote > 0 && f.vy <= 0)) { { const hs = Math.hypot(f.hv.x, f.hv.z), ml = f.mv.length(); if (hs > 1 && ml > .3) { f.hv.lerp(_jr.set(f.mv.x / ml * hs, 0, f.mv.z / ml * hs), .65); } } hopChain(f, L); f.vy = 11.5; f._toT = f.startT > .02 ? .22 * .8 : .22; if (f.startT > .02) f.stepSide = -1; /* jumping straight out of the first stride picks the push-off up already under way on the back leg, so the lunge hands over to the jump instead of vanishing */ f.coyote = 0; f.jumpCut = true; L.jumpBuf = 0; if (f.slideT > 0) { f._slE = Math.max(0, Math.min(1, f.slideT / .15, (.6 - f.slideT) / .2)); f._slF = .14; f.slideT = 0; f.kb.addScaledVector(f.hv.clone().setY(0).normalize(), 8); callout(L, 'Slide jump'); } } else if (nearGround && f.wallT <= 0) { L.jumpBuf = .15; } else if (f.wallT > 0 && f.wallJ < 2 && f.root <= 0) { f.wallJ++; f.vy = 12.5; f.kb.copy(f.wallN).multiplyScalar(15); for (let k = 0; k < 10; k++) dust.emit(f.pos.clone().add(new V3(0, 1, 0)).addScaledVector(f.wallN, -.4), rv(2, 1), COL.dirt2, R(.3, .6), .4, 0, .6, 1); sfxLand(f); wallMark(f, f.wallN); f.flipT = .5; f.flipM = .5; f.wallRun = 0; f.stretchT = .2; ghostTrace(f); { const n = f.wallN, t1 = _jr.set(-n.z, 0, n.x), c = f.pos.clone().add(new V3(0, .55, 0)).addScaledVector(n, -.45), nr = FXK < .6 ? 9 : 18; for (let k = 0; k < nr; k++) { const a = k / nr * Math.PI * 2, vx = Math.cos(a) * R(3, 4.5), vy = Math.sin(a) * R(3, 4.5); dust.emit(c.clone(), new V3(t1.x * vx + n.x * .8, vy, t1.z * vx + n.z * .8), COL.dirt2, R(.5, .8), .6, 0, .6, 1); } } /* wall jump: the push-off foot blasts a ring of dust flat across the wall and the body stretches out of it */ callout(L, 'Wall jump'); } else if (f.cd[9] <= 0) { const dir = f.mv.lengthSq() > .01 ? f.mv.clone() : L.aimDir(); f.cast(9, dir); } }
