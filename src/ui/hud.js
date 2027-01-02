// In-match display: health, pop-up numbers, banners, split screen
// danger feedback: a red edge flash when you're hit, an arc pointing at whoever hit you, and a pulsing red edge and heartbeat when your health is low
// when your Aura fills, a prompt pops up with the button to press and your ultimate's name, with a chime and a purple pulse around you
function ultReadyTick(L) {
  const f = L.f, full = f.alive && f.aura >= 100 && state === 'play' && !REPLAY;
  if (full && !L.ultWas) {
    let m = L.ultr; if (!m) { m = L.ultr = document.createElement('div'); m.className = 'ultr'; L.el.append(m); }
    const kind = L.src && L.src.pad != null && !L.src.kbm ? 'pad' : inputKind();
    const key = kind === 'pad' ? 'LT' : kind === 'touch' ? 'Aura' : KEYS[4];
    m.innerHTML = `<span class="gl">${glyph(key, kind)}</span><span><b>Ultimate ready</b><small></small></span>`; m.querySelector('small').textContent = f.E.ab[4].n;
    m.classList.remove('on'); void m.offsetWidth; m.classList.add('on');
    shock(f.pos.clone().setY(.1), 0xd97bff, 2.2, .5); for (let k = 0; k < 20; k++) glow.emit(f.pos.clone().add(new V3(R(-.5, .5), R(.2, 1.8), R(-.5, .5))), new V3(R(-1, 1), R(1.5, 3.5), R(-1, 1)), new THREE.Color(1.3, .6, 1.6), R(.06, .12), R(.5, .9), -.5);
    if (AU && L === locals[0]) { const t = AU.c.currentTime + .005, o = bus(null, .3, .3); [1, 1.26, 1.5, 2].forEach((m2, i) => tone(o, t + i * .06, .5, { type: 'triangle', f0: 523 * m2, peak: .3 })); }
  }
  L.ultWas = full;
}
function dmgDir(L, p, dmg) {
  if (!L.el || !L.cam) return; const z = L.el.querySelectorAll('.dmgd'); if (z.length > 3) z[0].remove();
  const dx = p.x - L.f.pos.x, dz = p.z - L.f.pos.z; if (dx * dx + dz * dz < .5) return;
  const fw = L.cam.getWorldDirection(new V3()), fl = Math.hypot(fw.x, fw.z) || 1, fx = fw.x / fl, fz = fw.z / fl, a = Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz);
  const d = document.createElement('div'); d.className = 'dmgd'; d.style.setProperty('--a', (-a * 180 / Math.PI).toFixed(1) + 'deg'); d.style.setProperty('--k', Math.min(1, dmg / 20).toFixed(2)); L.el.append(d); setTimeout(() => d.remove(), 1150);
}
function dangerHud(L, dt) {
  if (!L.vig) return; const f = L.f, live = f.alive && state === 'play' && !REPLAY, low = live && f.hp < 30 ? 1 - f.hp / 30 : 0;
  L.hurtK = Math.max(0, (L.hurtK || 0) - dt * 2.2);
  const beat = low ? Math.pow(Math.max(0, Math.sin(GT.value * (5 + low * 3))), 6) : 0;
  L.vig.style.opacity = (low * (.55 + beat * .45)).toFixed(3); L.vig2.style.opacity = Math.min(1, L.hurtK * .9).toFixed(3);
  if (low > 0 && L === locals[0]) { L.beatT -= dt; if (L.beatT <= 0) { L.beatT = 1.15 - low * .4; sfxBeat(.25 + low * .35); } } else L.beatT = 0;
}
// hit markers: the crosshair flashes a quick X when your attack lands (gold for heavy hits, big red for a knockout) with a crisp confirm sound
// status chips under each fighter's name: burning, chill stacks building toward a freeze, frozen, snared, stuck in sand, slowed, soaked
function statusTag(t, o) {
  if (!t.st) return; const L = [];
  if (o.alive) {
    if (o.burn > 0) L.push(['burn', 'Burn']);
    if (o.root > (o.launched > 0 ? .06 : 0) && o.burrow <= 0) { const k = o.rootK || 'ice'; L.push(k === 'vine' ? ['snared', 'Snared'] : k === 'sandr' ? ['stuck', 'Stuck'] : k === 'stun' ? ['slow', 'Stunned'] : ['frozen', 'Frozen']); }
    else if (o.chill > 0 && o.chillT > 0) L.push(['chill', 'Chill', o.chill]);
    else if (o.slow > 0) L.push(['slow', 'Slow']);
    if (o.wetT > 0 && !o.burn) L.push(['wet', 'Wet']);
  }
  const key = L.map(x => x.join(':')).join('|'); if (key === t.stK) return; t.stK = key; t.st.textContent = '';
  for (const [c, n, pips] of L) { const e = document.createElement('s'); e.className = c; e.textContent = n; for (let i = 0; i < (pips || 0); i++) e.append(document.createElement('b')); t.st.append(e); }
}
// ---------- Per-player views and HUD ----------

const pops = [];
function popNum(p, n, c, k) {
  for (const L of locals) { const d = document.createElement('div'); d.className = k ? 'pop num' + (k > 1.3 ? ' big' : '') : 'pop'; d.textContent = n; d.style.color = c; if (k) { d.style.setProperty('--k', k.toFixed(2)); d.style.setProperty('--r', R(-8, 8).toFixed(1) + 'deg'); } L.el.querySelector('.popz').append(d); pops.push({ d, p: p.clone(), t: k ? .9 : .8, L, v: k ? new V3(R(-.6, .6), 1.6, 0) : null }); }
}
function feed(t) { if (REPLAY) return; const d = document.createElement('div'); d.textContent = t; $('feed').prepend(d); setTimeout(() => d.remove(), 4000); }
function callout(L, t) { L.call.textContent = t; L.call.style.opacity = 1; L.callT = 1.1; }
// banners animate: countdown numbers slam in, "Fight!" bursts on a fiery strip, wins shine gold and losses go cool
const BANWIN = /^(Victory|Round won|Stage cleared|Chapter cleared|Player \d)/, BANLOSE = /^(Defeat|Defeated|Round lost)/;
function banner(t, s = '') {
  const b = $('banner'), key = (t || '') + '|' + s; if (b.dataset.k === key) return; b.dataset.k = key; b.textContent = '';
  if (!t) return;
  const kind = /^\d+$/.test(t) ? 'cd' : t === 'Fight!' ? 'fight' : BANWIN.test(t) ? 'win' : BANLOSE.test(t) ? 'lose' : t === 'CLASH!' ? 'fight' : 'msg';
  const band = document.createElement('i'); band.className = 'band k-' + kind; b.append(band);
  const sp = document.createElement('span'); sp.className = 'bt k-' + kind; sp.textContent = t; b.append(sp);
  if (s) { const sm = document.createElement('small'); sm.className = 'k-' + kind; sm.textContent = s; b.append(sm); }
}

const proj2 = new V3();
function toView(L, p) { proj2.copy(p).project(L.cam); return { x: (proj2.x * .5 + .5) * L.w, y: (-proj2.y * .5 + .5) * innerHeight, on: proj2.z < 1 && proj2.z > -1 }; }
const touchy = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (touchy) document.body.classList.add('touchy');

class Local {
  constructor(f, src, idx) {
    this.f = f; this.src = src; // src: 'kbm', or {pad: index, kbm?: true}
    this.yaw = f.team ? Math.PI : 0; this.pitch = .22; this.camPos = f.pos.clone().add(new V3(0, 4, f.team ? 8 : -8));
    this.cam = new THREE.PerspectiveCamera(62, 1, .1, 900); this.cam.rotation.order = 'YXZ';
    this.callT = 0; this.prevBtn = []; this.x = 0; this.w = innerWidth;
    const E = f.E, pad = src !== 'kbm' && !src.kbm;
    const el = document.createElement('div'); el.className = 'phud';
    el.innerHTML = `<div class="tagz"></div><div class="popz"></div><div class="cross"></div><div class="hpbox"><span class="hpico"></span><span class="hpname"></span> · <span class="hpnum">100</span><div class="bar hpbar"><div class="hpchip" style="width:100%"></div><div class="hpfill" style="width:100%"></div></div><div class="lbl">Aura</div><div class="bar sm aura"><div class="aurafill"></div></div><div class="lbl">Flow</div><div class="bar sm flow"><div class="flowfill" style="width:100%"></div></div></div><div class="abil">${E.ab.map((a, i) => `<div class="slot${a.ult ? ' ult' : ''}" style="${a.ult ? '' : '--el:' + E.css}"><kbd class="gk">${pad ? glyph(PADKEYS[i], 'pad') : touchy ? '' : glyph(KEYS[i], 'kb')}</kbd>${a.n}</div>`).join('')}</div><div class="call"></div><div class="cmb"><b class="cn"></b><span class="cl">hits</span><i class="cr"></i></div>`;
    el.querySelector('.hpname').textContent = (idx ? 'P2 · ' : '') + HERO[f.el];
    { const v = document.createElement('div'); v.className = 'vig'; const v2 = document.createElement('div'); v2.className = 'vig2'; el.prepend(v, v2); this.vig = v; this.vig2 = v2; this.hurtK = 0; this.beatT = 0; }
    $('views').append(el);
    this.el = el; this.call = el.querySelector('.call'); this.cmb = el.querySelector('.cmb'); this.combo = { n: 0, pts: 0, t: 0, used: new Set(), last: 0, best: 0, r: '' }; this.slots = [...el.querySelectorAll('.slot')]; this.hpfill = el.querySelector('.hpfill'); this.hpchip = el.querySelector('.hpchip'); this.hpbar = el.querySelector('.hpbar'); this.chipV = 100; this.chipT = 0; el.querySelector('.hpico').textContent = ICON[f.el] || ''; el.style.setProperty('--me', E.css); this.hpnum = el.querySelector('.hpnum'); this.aurafill = el.querySelector('.aurafill'); this.flowfill = el.querySelector('.flowfill'); this.flowbar = el.querySelector('.bar.flow'); this.aurabar = el.querySelector('.bar.aura');
  }
  layout(i, n) {
    this.w = innerWidth / n; this.x = this.w * i;
    this.el.style.left = this.x + 'px'; this.el.style.width = this.w + 'px';
    this.el.classList.toggle('split', n > 1);
    this.cam.aspect = this.w / innerHeight; this.cam.fov = n > 1 ? 70 : 62; this.cam.updateProjectionMatrix();
  }
  aimDir() {
    const dir = new V3(); let cp = this.cam.position;
    if (XR.on && this === locals[0]) { dir.copy(XR.aimDir); cp = XR.aimPos; } else this.cam.getWorldDirection(dir);
    let dist = 80;
    if (dir.y < -.01) dist = Math.min(dist, -cp.y / dir.y);
    const o = this.f.pos.clone().add(new V3(0, 1.4, 0));
    const raw = cp.clone().addScaledVector(dir, dist).sub(o).normalize();
    if (this.lock && this.lock.alive) { const t = this.lock, d0 = t.pos.distanceTo(o); return t.pos.clone().add(new V3(0, 1, 0)).addScaledVector(t.v, Math.min(.6, d0 / 45)).sub(o).normalize(); }
    const assist = touchy || (this.src !== 'kbm' && !this.src.kbm) || (this.src === 'kbm' && locals.length === 1 && getPads().length > 0);
    if (!assist) return raw;
    let best = null, ba = .26;
    for (const f of fighters) {
      if (f.team === this.f.team || !f.alive || f.burrow > 0) continue;
      const v = f.pos.clone().add(new V3(0, 1, 0)).addScaledVector(f.v, Math.min(.6, f.pos.distanceTo(o) / 45)).sub(o);
      if (v.length() > 45) continue;
      const ang = v.angleTo(raw); if (ang < ba) { ba = ang; best = v.normalize(); }
    }
    return best || raw;
  }
}
function buildViews(specs) {
  $('views').innerHTML = '';
  fighters.forEach(f => f.tags = []);
  locals = specs.map((s, i) => new Local(s.f, s.src, i));
  locals.forEach((L, i) => {
    L.layout(i, locals.length);
    for (const f of fighters) {
      if (f === L.f) continue;
      const t = document.createElement('div'); t.innerHTML = '<em class="eb"></em><span></span><i><b></b></i>'; t.style.setProperty('--c', TEAMCSS[f.team]); t.children[1].textContent = f.name; if (f.ti) { const s = document.createElement('small'); s.className = 'ti'; s.textContent = f.ti; t.children[1].append(s); }
      const eb = t.firstChild, foe = f.team !== L.f.team; eb.textContent = ICON[f.el]; eb.style.setProperty('--el', ELS[f.el].css);
      if (foe && typeMult(L.f.el, f.el) > 1) { eb.classList.add('strong'); eb.dataset.h = 'Strong'; } else if (foe && typeMult(L.f.el, f.el) < 1) { eb.classList.add('weak'); eb.dataset.h = 'Weak'; }
      eb.title = ELS[f.el].name;
      { const st = document.createElement('u'); st.className = 'st'; t.insertBefore(st, t.lastChild); t.st = st; t.stK = ''; }
      L.el.querySelector('.tagz').append(t); f.tags[i] = t;
    }
  });
  const solo = locals.length === 1;
  $('touch').classList.toggle('on', solo);
  if (solo) { const E = locals[0].f.E; $('tbtns').innerHTML = E.ab.map((a, i) => `<button class="b${i}" data-i="${i}" style="${a.ult ? '' : '--el:' + E.css}"><span>${a.n}<small>${a.ult ? 'Aura' : SLOTNAME[i]}</small></span></button>`).join('') + '<button class="bj" data-i="j" style="--el:#fff8">Jump</button><button class="bd" data-i="d" style="--el:#9ef0ff">Dodge</button><button class="bh" data-i="h" style="--el:${E.css}">Heavy</button><button class="bb" data-i="b" style="--el:#cfe8ff">Block</button>'; }
  $('helpbtn').classList.toggle('hide', false);
  document.body.classList.toggle('touchplay', !!(solo && touchy));
  $('pip0').innerHTML = $('pip1').innerHTML = '<span></span><span></span><span></span>';
}
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200); }
