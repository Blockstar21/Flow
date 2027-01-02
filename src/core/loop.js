// The main loop: what runs every frame, in order
// ---------- Loop ----------
addEventListener('resize', resize);
let last = performance.now(), menuAng = 0, tickN = -1, MENUF = 0;
var FDT = 1 / 60; function PR(p) { return Math.random() < 1 - Math.pow(1 - Math.min(p, .999), FDT * 60); }
function frame(now) {
  if (!XR.on) requestAnimationFrame(frame);
  const realDt = Math.min(.05, (now - last) / 1000); last = now;
  netTick(realDt);
  adaptQuality(realDt);
  let dt = realDt; if (slowT > 0) { slowT -= realDt; dt *= slowK; }
  FDT = Math.max(1e-3, dt);
  if (state === 'menu') {
    menuAng += dt * .05;
    menuCam.position.set(Math.sin(menuAng) * 30, 3.6, Math.cos(menuAng) * 30); menuCam.lookAt(0, 2.4, 0);
    menuHeroTick(dt);
    if (MENUF === 1 || !MOBILE) portraitTick();
    sun.position.copy(sunDir).multiplyScalar(100); sun.target.position.set(0, 0, 0);
    menuPad(); settingsPadTick(); mapTick(dt);
    updateFx(dt, menuCam.position); precipTick(dt, menuCam.position);
    MENUF = (MENUF + 1) % 2; if (!MOBILE || MENUF === 0) { reflRender(menuCam); drawViews([{ cam: menuCam, x: 0, w: innerWidth }]); }
  } else {
    if (MHERO) { menuHeroDrop(); MHERO_K = ''; }
    if (BEAT) beatTick();
    if (state === 'ready') readyTick();
    if (state === 'count' && VSARM) { VSARM = false; vsSplash(); }
    if (state === 'count' && VST > 0 && !NET.on) { VST -= dt; banner(''); if (VST <= 0) vsHide(); }
    else if (state === 'count') { if (VST > 0) { VST -= dt; if (VST <= 0) vsHide(); } if (!(window.__realPend > 0 && mode !== 'online' && timer > 2.9 && (window.__realWait = (window.__realWait || 0) + dt) < 8)) timer -= dt; /* the countdown waits (at most 8 s) for a rebuilt fighter's body that is still on its way */ { const n = timer > .5 ? Math.ceil(timer - .5) : 0; if (n !== tickN) { tickN = n; sfxGong(n === 0); if (n === 0) for (const f of fighters) if (f.alive) { shock(f.pos.clone().setY(.08), f.E.col, 2.4, .4); for (let k = 0; k < 14; k++) glow.emit(f.pos.clone().add(new V3(R(-.5, .5), R(0, .3), R(-.5, .5))), new V3(R(-1, 1), R(2, 5), R(-1, 1)), new THREE.Color(f.E.col).multiplyScalar(1.4), R(.07, .14), R(.35, .6)); } } } banner(timer > .5 ? String(Math.ceil(timer - .5)) : 'Fight!', timer > .5 && !STG ? 'Round ' + (score[0] + score[1] + 1) : ''); if (timer <= 0) { state = 'play'; banner(''); if (NET.host && G) G.ph = 'play'; } }
    else if ((state === 'between' || state === 'over') && (!NET.on || NET.host)) { timer -= dt; if (timer <= 0) { if (NET.on) hostAdvance(); else if (state === 'over') { if (!storyAdvance()) toMenu(); } else startRound(); } }
    if (state !== 'menu') {
      helpPad(); tutTick(dt); practiceTick(dt); storyTick(dt);
      if (!REPLAY) for (const L of locals) controlLocal(L, dt);
      for (const L of locals) { const f = L.f, g = f.grounded && f.alive; if (g && !L.wasG && (L.airT || 0) > .35) sfxLand(f); L.airT = g ? 0 : (L.airT || 0) + dt; L.wasG = g; if (g && f.mv && f.mv.lengthSq() > .04 && f.burrow <= 0) { L.stepT = (L.stepT || 0) - dt; if (L.stepT <= 0) { L.stepT = f.sprint ? (f.trav ? .2 : .23) : .3; sfxStep(f); if (f.body && f.body.model && (f.sprint || f.mv.lengthSq() > .5)) footPuff(f, L.stepN = (L.stepN || 0) + 1, f.sprint ? 1 : .45); /* a lighter scuff of dust on each running step too, not just when sprinting */ } } }
      if (!REPLAY) for (const f of fighters) if (f.kind === 'bot') brain(f, dt);
      for (const f of fighters) f.step(dt);
      if (REPLAY) replayTick(dt); else recordFrame();
      winShowTick(dt);
      if (state === 'play') roundClock += dt;
      mapTick(dt);
      updateProjs(dt); ribbonsTick(dt, locals[0] && locals[0].cam.position); updateSpikes(dt); ultFxTick(dt); updateHazards(dt); updateTowers(dt); updateStrikes(dt); updateDebris(dt); updateZones(dt); updateBlind(dt); updateOrbs(dt); weatherTick(dt); clashCheck(dt); printsTick(dt); ghostTick(dt);
      for (const L of locals) { if (XR.on && L === locals[0]) xrTick(L, dt); else updateCam(L, dt); }
      const c = new V3(); locals.forEach(L => c.add(L.f.pos)); c.divideScalar(Math.max(1, locals.length));
      sun.position.copy(c).addScaledVector(sunDir, 100); sun.target.position.copy(c);
      locals.forEach((L, li) => {
        const f = L.f;
        cssPct(L.hpfill, f.hp); if (f.hp < L.chipV) { L.chipT += dt; if (L.chipT > .45) L.chipV = Math.max(f.hp, L.chipV - dt * 60); } else { L.chipV = f.hp; L.chipT = 0; } cssPct(L.hpchip, L.chipV); tog(L.hpbar, 'low', f.hp > 0 && f.hp < 30); { const hn = String(Math.ceil(f.hp)); if (L.hpnum.textContent !== hn) L.hpnum.textContent = hn; }
        f.E.ab.forEach((a, i) => { const ok = a.ult ? f.aura >= 100 : f.flow >= a.c; cssV(L.slots[i], '--p', a.ult ? (1 - f.aura / 100).toFixed(3) : (f.cd[i] / a.cd).toFixed(2)); tog(L.slots[i], 'ready', f.cd[i] <= 0 && ok); tog(L.slots[i], 'low', !ok); });
        if (li === 0 && touchy && locals.length === 1) [...$('tbtns').children].forEach(btn => { const i = btn.dataset.i; if (i === 'b') return; if (i === 'j') { cssV(btn, '--p', (f.cd[9] / 6).toFixed(2)); return; } if (i === 'h') { tog(btn, 'low', f.flow < heavyOf(f.el, false).c); return; } if (i === 'd') { tog(btn, 'low', f.flow < DODGE_COST); cssV(btn, '--p', Math.max(0, f.dodgeCd / .7).toFixed(2)); return; } const a = f.E.ab[+i], ok = a.ult ? f.aura >= 100 : f.flow >= a.c; cssV(btn, '--p', a.ult ? (1 - f.aura / 100).toFixed(3) : (f.cd[+i] / a.cd).toFixed(2)); tog(btn, 'ready', f.cd[+i] <= 0 && ok); tog(btn, 'low', !ok); });
        cssPct(L.flowfill, f.flow); cssPct(L.aurafill, f.aura); tog(L.aurabar, 'full', f.aura >= 100); dangerHud(L, dt); ultReadyTick(L);
        f.lowFlow = (f.lowFlow || 0) - dt; tog(L.flowbar, 'warn', f.lowFlow > 0);
        if (L.callT > 0) { L.callT -= dt; if (L.callT <= 0) L.call.style.opacity = 0; }
        const _tg = []; for (const o of fighters) { const t = o.tags[li]; if (!t) continue; const s = toView(L, o.pos.clone().add(new V3(0, 2.3, 0))); const vis = s.on && o.burrow <= 0 && !o.hiddenNow; if (vis) _tg.push({ o, x: s.x, y: s.y, d: o.pos.distanceToSquared(L.cam.position) }); }
        _tg.sort((a, b) => a.d - b.d); for (let i = 0; i < _tg.length; i++) for (let j = 0; j < i; j++) { const A = _tg[j], B = _tg[i]; if (Math.abs(A.x - B.x) < 70 && Math.abs(A.y - B.y) < 34) B.y = A.y - 34; } /* name tags of fighters standing close together stack instead of printing over each other, the nearer one keeping its place */
        const _ty = new Map(_tg.map(q => [q.o, q]));
        for (const o of fighters) {
          const t = o.tags[li]; if (!t) continue;
          const s = _ty.get(o);
          const vis = !!s; css(t, 'display', vis ? '' : 'none'); if (!vis) continue;
          css(t, 'left', Math.round(s.x) + 'px'); css(t, 'top', Math.round(s.y) + 'px');
          const cn = (o.alive ? '' : 'dead') + (L.lock === o ? ' lockon' : ''); if (t.className !== cn) t.className = cn;
          cssPct(t.lastChild.firstChild, o.hp);
          statusTag(t, o);
        }
      });
      for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t -= dt; if (p.v) { p.p.addScaledVector(p.v, dt); p.v.y -= dt * 2.4; } const s = toView(p.L, p.p); p.d.style.left = s.x + 'px'; p.d.style.top = s.y + 'px'; if (p.t <= 0) { p.d.remove(); pops.splice(i, 1); } }
      updateFx(dt, locals[0] && locals[0].cam.position); precipTick(dt, locals[0] && locals[0].cam.position);
      if (locals.length === 1) reflRender(locals[0].cam); else if (REFL) REFL.U.reflK.value = 0;
      drawViews(locals.map(L => ({ cam: L.cam, x: L.x, w: L.w })));
    }
  }
  glow.update(dt); dust.update(dt);
}
