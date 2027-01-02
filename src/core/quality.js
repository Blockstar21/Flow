// Lowers or raises graphics while playing to keep the game smooth
const AQ = { t: 0, n: 0, good: 0, lvl: 0, pr0: 0 };
const AQ_STEPS = [1, .85, .72, .6];
function adaptQuality(dt) {
  if (document.hidden || XR.on) return;
  if (!AQ.pr0) AQ.pr0 = renderer.getPixelRatio();
  AQ.t += dt; AQ.n++;
  if (AQ.t < 2) return;
  const fps = AQ.n / AQ.t; AQ.t = 0; AQ.n = 0;
  let lvl = AQ.lvl;
  if (fps < 50 && lvl < AQ_STEPS.length) { lvl++; AQ.good = 0; }
  else if (fps > 58) { AQ.good++; if (AQ.good >= 5 && lvl > 0) { lvl--; AQ.good = 0; } } else AQ.good = 0;
  if (lvl === AQ.lvl) return;
  AQ.lvl = lvl;
  renderer.setPixelRatio(Math.max(MOBILE ? .75 : 1, AQ.pr0 * AQ_STEPS[Math.min(lvl, AQ_STEPS.length - 1)]));
  if (bloomPass) bloomPass.enabled = lvl < AQ_STEPS.length;
  FXK = (MOBILE ? .65 : 1) * [1, .85, .7, .55, .45][lvl];
  { const want = lvl >= 3 ? 1024 : (HI && !MOBILE ? 4096 : MOBILE ? 1536 : 2048); if (sun.shadow.mapSize.x !== want) { sun.shadow.mapSize.set(want, want); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } }
  resize();
}
