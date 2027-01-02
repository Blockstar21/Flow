// Match state: mode, score, who is playing and where they start
// ---------- Game state ----------

let state = 'menu', score = [0, 0], timer = 0, diff = 1, mode = 'solo';
let sel = ['earth', 'fire'];
function spawnFor(f) {
  const mates = fighters.filter(x => x.team === f.team), k = mates.indexOf(f), n = mates.length;
  return new V3((k - (n - 1) / 2) * 8, 0, f.team ? 22 : -22);
}
function buildFromRoster(ro) {
  matchRecorded = false;
  fighters.forEach(f => f.destroy()); fighters.length = 0;
  clearArena();
  for (const e of ro) {
    let kind;
    if (NET.on) kind = e.id === NET.me ? 'local' : (e.b && NET.host ? 'bot' : 'puppet');
    else kind = e.b ? 'bot' : 'local';
    { const nf = new F(e.id, e.t, ELS[e.el] ? e.el : 'earth', e.n, kind, e.sk); nf.fx = fxId(e.fx); nf.ti = e.ti === 'newcomer' ? '' : titleName(tiId(e.ti)); fighters.push(nf); }
  }
  const ls = fighters.filter(f => f.kind === 'local');
  const pads = getPads().length;
  const specs = ls.map((f, i) => ({ f, src: ls.length < 2 ? 'kbm' : i === 0 ? (pads >= 2 ? { pad: 0, kbm: true } : 'kbm') : { pad: pads >= 2 ? 1 : 0 } }));
  buildViews(specs);
  $('menu').classList.add('hide'); $('hud').classList.remove('hide');
  let seen = false; try { seen = localStorage.getItem('flow-help-seen') === '1'; localStorage.setItem('flow-help-seen', '1'); } catch (e) {}
  if (!seen && locals.length === 1) showHelp(true);
  realFetch();
}
function offlineRoster() {
  const nm = botNamer(), size = Math.max(1, Math.min(3, +$('size').value || 2)), sk = mySkin();
  const rnd = () => ELK[Math.floor(Math.random() * ELK.length)];
  const foe = i => { const v = $('foe' + i).value; return ELS[v] ? v : rnd(); };
  const bot = (id, t, el) => ({ id, n: nm(el), el, t, b: 1 });
  const P1 = t => ({ id: 'p1', n: mode === 'local' ? 'P1' : 'You', el: sel[0], t, sk, fx: myFx(), ti: myTitle() }), P2 = t => ({ id: 'p2', n: 'P2', el: sel[1], t, sk: 'team' });
  if (mode === 'local' && $('vs').value === 'versus') return size === 1 ? [P1(0), P2(1)] : size === 3 ? [P1(0), bot('b1', 0, rnd()), bot('b3', 0, rnd()), P2(1), bot('b2', 1, rnd()), bot('b4', 1, rnd())] : [P1(0), bot('b1', 0, rnd()), P2(1), bot('b2', 1, rnd())];
  if (mode === 'local') return [P1(0), P2(0), bot('b1', 1, foe(0)), bot('b2', 1, foe(1))];
  return size === 1 ? [P1(0), bot('b1', 1, foe(0))] : size === 3 ? [P1(0), bot('b0', 0, rnd()), bot('b3', 0, rnd()), bot('b1', 1, foe(0)), bot('b2', 1, foe(1)), bot('b4', 1, foe(2))] : [P1(0), bot('b0', 0, rnd()), bot('b1', 1, foe(0)), bot('b2', 1, foe(1))];
}
