// The versus screen
// match intro: both teams slide in from the sides with their portraits, names and elements, and a big VS slams down between them
let VSARM = false, VST = 0;
function vsSplash() {
  const el = $('vs'); if (!el || XR.on) return;
  const me = myTeam(), card = f => { const E = ELS[f.el] || {}, pic = PORTRAIT[f.el]; const d = document.createElement('div'); d.className = 'fc' + (f.kind === 'local' ? ' me' : ''); d.style.setProperty('--el', E.css || '#fff');
    if (pic) { const im = document.createElement('img'); im.src = pic; im.alt = ''; d.append(im); } else { const ph = document.createElement('div'); ph.className = 'ph'; ph.textContent = (E.name || '?')[0]; d.append(ph); }
    const b = document.createElement('b'); b.textContent = f.name || E.name || ''; const i = document.createElement('i'); i.textContent = E.name || ''; d.append(b, i); return d; };
  const side = (t, c) => { const s = document.createElement('div'); s.className = 'side ' + c; fighters.filter(f => f.team === t).slice(0, 4).forEach(f => s.append(card(f))); return s; };
  const x = document.createElement('div'); x.className = 'vsx'; x.textContent = 'VS';
  el.textContent = ''; el.append(side(me, 'l'), x, side(1 - me, 'r')); el.className = ''; VST = 1.7; if (!tut && !PRACTICE) INTRO = { t: 0, dur: NET.on ? 2.3 : 2.8 };
}
function vsHide() { const el = $('vs'); if (!el || el.classList.contains('hide')) return; VST = 0; el.classList.add('out'); setTimeout(() => { if (VST <= 0) el.className = 'hide'; }, 360); }
