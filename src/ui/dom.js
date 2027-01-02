// Cheap updates of on-screen text and styles (only touches the page when a value changed)
// HUD writes only touch the page when a value actually changes (saves style work every frame on phones)
const _dc = new WeakMap();
const _dcOf = el => { let c = _dc.get(el); if (!c) _dc.set(el, c = {}); return c; };
function css(el, k, v) { const c = _dcOf(el); if (c[k] !== v) { c[k] = v; el.style[k] = v; } }
function cssV(el, k, v) { const c = _dcOf(el); if (c[k] !== v) { c[k] = v; el.style.setProperty(k, v); } }
function cssPct(el, v) { css(el, 'width', Math.round(Math.max(0, v) * 2) / 2 + '%'); }
function tog(el, k, on) { const c = _dcOf(el), key = 'c:' + k; on = !!on; if (c[key] !== on) { c[key] = on; el.classList.toggle(k, on); } }
/* per-frame sparkle and dust chances scaled to the frame time, so wall slides, slides and flying rocks shed the same amount of dust at 30, 60 or 120 frames a second */
/* PN: how many of a steady-rate effect to spawn this frame, so fast sparkles keep their rate on slow frames instead of capping at one per frame */
function PN(x) { const k = Math.floor(x); return k + (Math.random() < x - k ? 1 : 0); }
