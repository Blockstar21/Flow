// Moving projectiles and deciding what they hit
const spikes = [], hazards = [];
function updateHazards(dt) {
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i]; h.life -= dt; h.tick -= dt;
    if (Math.random() < dt * 18) glow.emit(h.p.clone().add(new V3(R(-.5, .5), .1, R(-.5, .5))), new V3(0, R(1.5, 3), 0), Math.random() < .5 ? COL.fire : COL.fire2, R(.4, .7), R(.3, .5));
    if (h.tick <= 0) { h.tick = .3; for (const f of fighters) if (f.team !== h.team && f.alive && f.pos.y < 1 && Math.hypot(f.pos.x - h.p.x, f.pos.z - h.p.z) < 1.3) f.hurt(3, null, 0, h.o, { fx: 'burn' }); }
    if (h.life <= 0) hazards.splice(i, 1);
  }
}
function updateSpikes(dt) { for (let i = spikes.length - 1; i >= 0; i--) { const s = spikes[i]; s.t += dt; const k = Math.min(1, s.t / .15) * Math.min(1, Math.max(0, s.life - s.t) / .3); s.m.position.y = -1.2 + k * 1.2; if (s.t >= s.life) { scene.remove(s.m); spikes.splice(i, 1); } } }
function killProj(i) { const p = projs[i], sh = p.a.shape; burst(p.pos, sh, sh === 'rock' ? 18 : 12);
  if (sh === 'fire' || sh === 'ice' || sh === 'bolt') flashAt(p.pos, IMPACT[sh], sh === 'ice' ? 2.5 : 4, .3, 10);
  if (sh === 'dolphin') shakeAt(p.pos, .3, 9);
  if (p.pos.y < 2.5 && sh !== 'air') shock(p.pos.clone().setY(.08), IMPACT[sh], sh === 'rock' ? 3.2 : 2.2, .35);
  if (sh === 'rock') shakeAt(p.pos, .35, 10);
  impactFx(p.pos, sh, p.a.big || 1); envReact(p); surfaceImpact(p.pos, p.a.big || 1);
  sfxImpact(p.pos, sh); scene.remove(p.m); projs.splice(i, 1); }
function clearArena() { clearOrbs(); ultFxClear(); ribbonsClear(); PRINTS.life.fill(0); SKIDS.life.fill(0); { const o = SKIDS.o; o.position.set(0, -50, 0); o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < SKIDS.N; i++) SKIDS.m.setMatrixAt(i, o.matrix); SKIDS.m.instanceMatrix.needsUpdate = true; } { const o = PRINTS.o; o.position.set(0, -50, 0); o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < PRINTS.N; i++) PRINTS.m.setMatrixAt(i, o.matrix); PRINTS.m.instanceMatrix.needsUpdate = true; } zones.splice(0).forEach(z => { scene.remove(z.m); z.m.material.dispose(); }); DECALS.splice(0).forEach(e => { scene.remove(e.m); e.m.material.dispose(); }); DEBRIS.forEach(d => { d.on = false; d.m.visible = false; }); strikes.length = 0; boltLines.splice(0).forEach(b => { scene.remove(b.ln); b.ln.children.forEach(m => m.geometry.dispose()); b.mats.forEach(m => m.dispose()); }); towers.splice(0).forEach(t => scene.remove(t.m)); hazards.length = 0; spikes.splice(0).forEach(s => scene.remove(s.m)); projs.splice(0).forEach(p => scene.remove(p.m)); walls.splice(0).forEach(w => { scene.remove(w.m); if (w.glowM) { scene.remove(w.glowM); w.glowM.geometry.dispose(); w.glowM.material.dispose(); } if (w.m.geometry) w.m.geometry.dispose(); }); }
const tmp = new V3(), tmpMv = new V3();
// ---------- Ribbon trails: a glowing streak follows every projectile and fades after it lands ----------
function popAt(p, t, c) { if (locals.some(L => L.f.pos.distanceTo(p) < 30)) popNum(p.clone().setY(p.y + .8), t, c); }
function updateProjs(dt) {
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i], a = p.a;
    if (p.rise > 0) { p.rise -= dt; p.pos.lerpVectors(p.riseTo, p.riseFrom, Math.max(0, p.rise) / .14); p.m.position.copy(p.pos); if (PR(.6)) dust.emit(p.pos.clone().add(rv(.4, 0)), rv(1.5, 2), COL.dirt, R(.3, .6), .5, 9); continue; }
    p.t += dt; p.life -= dt;
    if (a.ret) { // the hammer flies back to the thrower's hand, hitting again on the way
      if (!p.back && p.t > a.life * .45) { p.back = true; p.hit.clear(); }
      if (p.back) { tmp.copy(p.o.pos); tmp.y += 1.4; tmp.sub(p.pos); const dd = tmp.length(); if (dd < 1.3 || !p.o.alive || p.t > a.life * 2.2) { scene.remove(p.m); projs.splice(i, 1); continue; } p.vel.copy(tmp).multiplyScalar(a.spd * 1.15 / dd); p.life = Math.max(p.life, .2); }
    }
    if (a.grav) p.vel.y -= a.grav * dt;
    p.pos.addScaledVector(p.vel, dt);
    p.m.position.copy(p.pos);
    { const hh = p.m.children[0]; if (hh && hh.isSprite) hh.scale.setScalar(hh.userData.s * Math.min(1, p.t * 5)); }
    const sh = a.shape;
    if (sh === 'rock') { p.m.rotation.x += dt * 8; p.m.rotation.z += dt * 5; if (PR(.5)) dust.emit(p.pos, rv(.5), COL.dirt2, R(.3, .6), .4, 0, .6, 1); }
    else if (sh === 'fire') { const h = p.m.children[0]; if (h && h.isSprite) h.scale.setScalar(h.userData.s * Math.min(1, p.t * 5)); for (let k = 0; k < (a.k === 'spread' ? 1 : 3); k++) glow.emit(p.pos, rv(.8), k ? COL.fire : COL.fire2, R(.5, .9), R(.15, .3)); }
    else if (sh === 'spikeline') { p.pos.y = 0; p.m.position.y = 0; p.spT = (p.spT || 0) - dt; if (p.spT <= 0) { p.spT = .04; const side = new V3(p.vel.z, 0, -p.vel.x).normalize(); for (let k = 0; k < 2; k++) { const sp = new THREE.Mesh(pGeo.spike, pMat.rock); sp.position.copy(p.pos).addScaledVector(side, R(-.7, .7)).setY(-1.2); const sc = (a.big || 1) * R(.7, 1.2); sp.scale.set(sc, sc * R(.8, 1.4), sc); sp.rotation.set(R(-.3, .3), R(0, 6), R(-.3, .3)); sp.castShadow = true; scene.add(sp); spikes.push({ m: sp, t: 0, life: R(.5, .8) }); } burst(p.pos.clone().setY(.2), 'rock', 2); } }
    else if (sh === 'gust') { p.m.lookAt(tmp.copy(p.pos).add(p.vel)); p.m.rotateX(Math.PI / 2); for (let k = 0; k < 2; k++) dust.emit(p.pos.clone().add(new V3(p.vel.z, 0, -p.vel.x).normalize().multiplyScalar(R(-1.6, 1.6))), rv(.5), k ? COL.air : COL.airT, R(.3, .6), .25, 0, .22, 1.2); }
    else if (sh === 'air') { p.m.lookAt(tmp.copy(p.pos).add(p.vel)); p.m.rotateX(Math.PI / 2); dust.emit(p.pos, rv(.3), COL.air, .5, .25, 0, .35, 2); }
    else if (sh === 'thorn') { p.m.lookAt(tmp.copy(p.pos).add(p.vel)); p.m.rotateZ(p.t * 30); if (PR(.45)) dust.emit(p.pos.clone(), rv(.8), Math.random() < .5 ? COL.leaf : COL.leaf2, R(.12, .22), R(.25, .4), 3, .9); }
    else if (sh === 'ice') { p.m.lookAt(tmp.copy(p.pos).add(p.vel)); if (PR(.6)) glow.emit(p.pos, rv(.3), COL.ice, .25, .3, 3); }
    else if (sh === 'bolt') { p.m.lookAt(tmp.copy(p.pos).add(p.vel)); for (let k = 0; k < 2; k++) glow.emit(p.pos.clone().add(rv(.15)), rv(1.5), k ? COL.bolt : COL.bolt2, R(.2, .4) * (a.big || 1), R(.08, .18)); }
    else if (sh === 'hammer') { p.m.lookAt(tmp.copy(p.pos).add(p.vel)); p.m.rotateX(p.t * 22); if (PR(.8)) glow.emit(p.pos.clone().add(rv(.3)), rv(2), Math.random() < .5 ? COL.ice : COL.bolt, R(.15, .3) * (a.big || 1), R(.08, .16)); if (Math.random() < .08) boltLine(p.pos.clone(), p.pos.clone().add(rv(1.6)), .08, .3); }
    else if (sh === 'trident') { p.m.lookAt(tmp.copy(p.pos).add(p.vel)); if (PR(.5)) dust.emit(p.pos, rv(.3), COL.sea, .25, .3, 4); }
    else if (sh === 'dolphin') { p.m.lookAt(tmp.copy(p.pos).add(p.vel)); if (PR(.7)) dust.emit(p.pos, rv(.4), Math.random() < .5 ? COL.sea : COL.foam, R(.2, .4), .4, 10); }
    else if (sh === 'tsunami') { p.pos.y = 0; p.m.position.y = 0; const k = Math.min(1, p.t * 3) * Math.min(1, p.life * 2); p.m.scale.set(1, k, 1); for (let j = 0; j < 4; j++) { const side = new V3(p.vel.z, 0, -p.vel.x).normalize().multiplyScalar(R(-6, 6)); dust.emit(p.pos.clone().add(side).setY(R(3, 4.5) * k), rv(2, 2), Math.random() < .6 ? COL.foam : COL.sea, R(.4, .9), .6, 8, .8); } }
    else if (sh === 'tornado') {
      p.pos.y = 0; p.m.position.y = 0; p.m.rotation.y += dt * 12;
      p.m.scale.setScalar(Math.min(1, p.t * 3) * Math.min(1, p.life * 2 + .2));
      for (let k = 0; k < 3; k++) { const ang = R(0, 6.28), h = R(0, 4.5), rr = .4 + h * .35; dust.emit(new V3(p.pos.x + Math.cos(ang) * rr, h, p.pos.z + Math.sin(ang) * rr), new V3(-Math.sin(ang) * 6, 2, Math.cos(ang) * 6), k ? COL.dirt2 : COL.air, R(.3, .7), .5, 0, .7); }
    }
    if (!a.ground && sh !== 'tornado' && Math.random() < .85) glow.emit(p.pos, rv(.05), TRAIL[sh] || COL.air, R(.12, .26) * (a.big || 1), .2, 0, .55);
    let dead = p.life <= 0 || Math.hypot(p.pos.x, p.pos.z) > ARENA + 15;
    const gnd = sh === 'tornado' || a.ground;
    if (!dead && !gnd && p.pos.y < .1) dead = true;
    if (!dead && !gnd) for (const t of towers) if (p.pos.y < t.top && Math.hypot(p.pos.x - t.p.x, p.pos.z - t.p.z) < t.r) { dead = true; break; }
    if (!dead) for (const w of walls) if (w.team !== p.o.team && !w.low && inWall(w, p.pos, a.r * .5)) { if (w.reflect) { p.vel.negate(); if (gnd) p.vel.y = 0; if (sh === 'tsunami') p.m.rotation.y += Math.PI; p.o = w.o; p.hit.clear(); p.life = Math.max(p.life, 1); p.pos.addScaledVector(p.vel, dt * 3); burst(p.pos, 'air', 8); } else { if (w.hp) crackWall(w, a.dmg * (a.big ? 1.5 : 1) * (a.heavy ? 1.3 : 1)); dead = true; } break; }
    if (!dead) for (const f of fighters) {
      if (f.team === p.o.team || !f.alive || f.burrow > 0) continue;
      tmp.copy(f.pos); tmp.y += f.slideT > 0 ? .3 : 1;
      const dist = gnd ? Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z) : tmp.distanceTo(p.pos);
      if (dist > a.r + .6) continue;
      if (sh === 'spikeline' && f.pos.y > 2.5) continue;
      if (a.pierce) {
        const last = p.hit.has(f) ? p.hit.get(f) : -9;
        if (p.t - last >= a.tick) { p.hit.set(f, p.t); f.hurt(a.dmg, p.vel.clone().setY(0).normalize(), a.kb, p.o, a); if (f.auth && a.lift) f.vy = Math.max(f.vy, a.lift); if (a.shape === 'tornado') f._twT = .6; if (f.auth && a.pull) f.kb.addScaledVector(new V3(p.pos.x - f.pos.x, 0, p.pos.z - f.pos.z).normalize(), a.pull); }
      } else { f.hurt(a.dmg, p.vel.clone().setY(0).normalize(), a.kb, p.o, a); p.direct = f; dead = true; break; }
    }
    if (dead && a.splash) { for (const f of fighters) if (f !== p.direct && f.team !== p.o.team && f.alive && f.pos.distanceTo(p.pos) < a.splash) f.hurt(a.dmg * .5, f.pos.clone().sub(p.pos).setY(0).normalize(), a.kb * .6, p.o, a); burst(p.pos, 'rock', 20); }
    if (dead) killProj(i);
  }
  // clashing attacks: enemy projectiles that meet cancel out (the much stronger one survives)
  for (let i = 0; i < projs.length; i++) {
    const p = projs[i], a = p.a; if (p.clash || a.ground || a.shape === 'tornado') continue;
    for (let j = i + 1; j < projs.length; j++) {
      const q = projs[j]; if (q.clash || q.o.team === p.o.team || q.a.ground || q.a.shape === 'tornado') continue;
      const rr = (a.r * (a.big || 1) + q.a.r * (q.a.big || 1)) * .7;
      const Dx = p.pos.x - q.pos.x, Dy = p.pos.y - q.pos.y, Dz = p.pos.z - q.pos.z, Vx = p.vel.x - q.vel.x, Vy = p.vel.y - q.vel.y, Vz = p.vel.z - q.vel.z, VV = Vx * Vx + Vy * Vy + Vz * Vz;
      const sc = VV > 1e-6 ? Math.max(-dt, Math.min(0, -(Dx * Vx + Dy * Vy + Dz * Vz) / VV)) : 0;
      const cx = Dx + Vx * sc, cy = Dy + Vy * sc, cz = Dz + Vz * sc;
      if (cx * cx + cy * cy + cz * cz > rr * rr) continue;
      const pw = a.dmg * (a.big || 1) * typeMult(p.o.el, q.o.el), qw = q.a.dmg * (q.a.big || 1) * typeMult(q.o.el, p.o.el);
      const mid = p.pos.clone().lerp(q.pos, .5);
      clashFx(mid, p, q); sfxClash(mid);
      if (pw > qw * 1.6) q.clash = true; else if (qw > pw * 1.6) p.clash = true; else { p.clash = q.clash = true; }
      if (p.clash) break;
    }
  }
  for (let i = projs.length - 1; i >= 0; i--) if (projs[i].clash) { scene.remove(projs[i].m); projs.splice(i, 1); }
  for (let i = walls.length - 1; i >= 0; i--) {
    const w = walls[i]; if (w.arena) { arenaWallTick(w, dt); if (w.life <= 0) { scene.remove(w.m); if (w.m.geometry) w.m.geometry.dispose(); walls.splice(i, 1); } continue; }
    w.t += dt; w.life -= dt;
    const rise = Math.min(1, w.t / .25), sink = Math.min(1, Math.max(0, w.life) / .4);
    w.m.position.y = -w.h * (1 - Math.min(rise, sink));
    if (w.mat === 'sea' && Math.random() < .6) dust.emit(w.p.clone().add(new V3(Math.cos(w.yaw) * R(-w.w / 2, w.w / 2), w.h * Math.min(1, w.t / .25), -Math.sin(w.yaw) * R(-w.w / 2, w.w / 2))), rv(1, 2), COL.foam, R(.2, .4), .5, 8);
    if (w.mat === 'air') { if (PR(.5)) dust.emit(w.p.clone().add(new V3(Math.cos(w.yaw) * R(-w.w / 2, w.w / 2), R(0, w.h), -Math.sin(w.yaw) * R(-w.w / 2, w.w / 2))), new V3(0, 4, 0), COL.air, R(.3, .6), .5, 0, .5); }
    if (w.life <= 0) { scene.remove(w.m); if (w.m.geometry) w.m.geometry.dispose(); walls.splice(i, 1); }
  }
}
