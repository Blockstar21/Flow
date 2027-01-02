// If the game can't start (no 3D graphics, a script error), say so instead of sitting on "Loading..." forever
(function () {
  var shown = false;
  function bootFail(msg) {
    if (shown || window.__flowReady) return; shown = true;
    var gl = null; try { var c = document.createElement('canvas'); gl = c.getContext('webgl2') || c.getContext('webgl'); } catch (e) {}
    var el = document.getElementById('load'), btn = document.getElementById('play');
    var txt = !gl ? 'Your browser has 3D graphics (WebGL) turned off, so Aura Flow can\'t start. Turn on hardware acceleration or try Chrome or Safari.' : 'Aura Flow hit a problem while starting. Reload the page to try again.';
    if (el) { el.textContent = txt; el.style.cssText = 'background:#1d140ce6;padding:12px 16px;border-radius:12px;color:#ffd6a0'; el.setAttribute('data-err', String(msg || '').slice(0, 300)); }
    if (btn) btn.textContent = 'Can\'t start';
  }
  window.__bootFail = bootFail;
  window.addEventListener('error', function (e) { bootFail(e && (e.message + ' @' + e.lineno)); });
  window.addEventListener('unhandledrejection', function (e) { if (!window.__flowReady) bootFail(e && e.reason && e.reason.message); });
})();
