// Starting the game
// ---------- Boot ----------

window.claude?.hot?.snapshot?.(() => ({ sel, diff: $('diff').value, mode: mode === 'online' ? 'solo' : mode }));
function boot(d) {
  if (d && Array.isArray(d.sel)) sel = sel.map((e, i) => ELS[d.sel[i]] ? d.sel[i] : e);
  if (d && d.diff) $('diff').value = d.diff;
  if (d && (d.mode === 'solo' || d.mode === 'local')) mode = d.mode;
  renderCards(); showPanels(); resize();
  requestAnimationFrame(frame);
  const ready = () => { window.__flowReady = true; $('play').disabled = false; $('play').textContent = mode === 'tutorial' ? 'Start tutorial' : 'Fight'; };
  try {
    new THREE.GLTFLoader().load('soldier.glb?v=c7e8bcc6', g => { MODEL = g; try { heroRegions(g); } catch (e) { console.warn('hero regions', e); } (REALFIRE ? loadFire() : Promise.resolve()).then(() => { $('load').textContent = ''; ready(); }); },
      x => { $('load').textContent = `Loading characters… ${(x.loaded / 1e6).toFixed(1)} MB`; },
      () => { $('load').textContent = 'Characters could not load, using simple ones.'; ready(); });
  } catch (e) { ready(); }
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
// keeps the big downloads (engine, characters) on the device between visits; pages themselves always load fresh
if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.FLOW_VR) addEventListener('load', () => { try { navigator.serviceWorker.register('/sw.js').catch(() => {}); } catch (e) {} });
if (/[?&]dev=1/.test(location.search)) window.__dev = src => eval(src); // test rig hook (only with ?dev=1)
window.__game = { get rdbg() { return JSON.stringify([locals.map(L => L.ready), readyHumans(), netPeers().map(p => [p.peer, p.isMe, p.presence.rd])]); }, XR, xrInit: () => xrInit(), xrLoop: on => renderer.setAnimationLoop(on ? frame : null), get rtt() { return NET.rtt; }, get prints() { return PRINTS.life.filter(x => x > 0).length; }, get mus() { return MUS.step + ' ctx ' + (AU ? AU.c.state : 'none'); }, unlockAudio: () => unlockAudio(), setMap: k => setMap(k), get WX() { return WX; }, get practice() { return PRACTICE; }, get story() { return STORYCH; }, setWX: k => { WX = k; applyAtmos(); }, setPhase: k => { PHASE = k; applyAtmos(); }, ORBS, get roundClock() { return roundClock; }, set roundClock(v) { roundClock = v; }, recordMatch: w => recordMatch(w), walls, zones, get state() { return state; }, get map() { return MAPK; }, fighters, projs, get locals() { return locals; }, startOffline, setMode: m => { mode = m; showPanels(); }, pCast: (i, k = 0) => pCast(locals[k], i), get model() { return !!MODEL; }, NET, joinRoom, hostStart: () => hostStart() };
