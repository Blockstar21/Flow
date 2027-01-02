// Skins, titles, effects, mastery, saved stats and what is equipped
// ---------- Progression: levels unlock skins, titles and effects; playing an element earns its mastery ----------
const SKINS = [
  { id: 'team', n: 'Team colors', need: 0, lv: 1 },
  { id: 'shadow', n: 'Shadow', need: 1, lv: 3, col: 0x1c1c24, rough: .6 },
  { id: 'frost', n: 'Frost', need: 3, lv: 5, col: 0xeaf6ff, rough: .2, metal: .1 },
  { id: 'magma', n: 'Magma', need: 5, lv: 8, col: 0x3a1008, em: 0xff3a00, emI: .55 },
  { id: 'jade', n: 'Jade', need: 8, lv: 10, col: 0x2f9e6a, rough: .25, metal: .2 },
  { id: 'gold', n: 'Gold', need: 12, lv: 13, col: 0xe8b84a, rough: .22, metal: 1 },
  { id: 'galaxy', n: 'Galaxy', need: 16, lv: 16, col: 0x2a1450, em: 0x8a4aff, emI: .5 },
  { id: 'chrome', n: 'Chrome', need: 25, lv: 20, col: 0xdfe6ee, rough: .08, metal: 1 },
  { id: 'obsidian', n: 'Obsidian', lv: 24, col: 0x17141e, rough: .12, metal: .7, em: 0x8a3aff, emI: .35 },
  { id: 'aurora', n: 'Aura', lv: 30, col: 0x1fae94, rough: .2, metal: .45, em: 0x3affd0, emI: .5 }];
// one mastery skin per element: a full new colorway for that element's own armor kit (P main, S second, D dark, T trim, G glow)
const MSKIN = {
  earth: ['Amethyst Golem', { P: 0x5a4a6e, S: 0x3a3048, D: 0x1a1622, T: 0xc79aff, am: .5, G: 0xb070ff }],
  fire: ['Blue Inferno', { P: 0x1d3c9c, S: 0x111a2c, D: 0x0a0c14, T: 0x8ad8ff, am: .6, G: 0x3ab0ff }],
  air: ['Storm Monk', { P: 0x3c4c60, S: 0x9ad8ff, D: 0x1a222c, T: 0xe8f4ff, am: .25, G: 0xbfeaff }],
  water: ['Abyssal Tide', { P: 0x0c1c40, S: 0x6a2aa0, D: 0x05070e, T: 0x40ffd0, am: .55, G: 0x40ffd0 }],
  zeus: ['Storm King', { P: 0x1e2030, S: 0x5a4ac0, D: 0x0c0c14, T: 0xbfe2ff, am: .9, G: 0x9ad0ff }],
  poseidon: ['Golden Leviathan', { P: 0xd8a83a, S: 0x0f5a5c, D: 0x2a1a08, T: 0xfff0b0, am: .9, G: 0x5affd8 }],
  metal: ['Rose Gold', { P: 0xd89a86, S: 0x5a3a3a, D: 0x221616, T: 0xffe0c8, am: 1, G: 0xffb0a0 }],
  plant: ['Autumn Grove', { P: 0xb8541c, S: 0x6a3a1a, D: 0x2a1a0c, T: 0xffc040, am: .15, G: 0xffa030 }],
  shadow: ['Blood Moon', { P: 0x5a0c14, S: 0x1a0a0e, D: 0x080406, T: 0xff3a4a, am: .45, G: 0xff2a3a }],
  light: ['Dawnbreaker', { P: 0xffd2b8, S: 0xff8a5a, D: 0x6a3a40, T: 0xffffff, am: .7, G: 0xffb080 }],
  sand: ['Desert Night', { P: 0x2a2440, S: 0xd7ae74, D: 0x14101c, T: 0x6ad8ff, am: .4, G: 0x6ad8ff }],
  thor: ['Frost Giant', { P: 0xcfe6f2, S: 0x2a3c5a, D: 0x0c1420, T: 0x8ae0ff, am: .6, G: 0x8ae0ff }]
};
for (const el in MSKIN) SKINS.push({ id: 'm-' + el, n: MSKIN[el][0], el, r: 2, pal: MSKIN[el][1], col: MSKIN[el][1].P });
SKINS.forEach(k => k.ty = 'Skin');
const SKIN = id => SKINS.find(k => k.id === id) || SKINS[0];
const TITLES = [
  { id: 'newcomer', n: 'Newcomer', lv: 1 }, { id: 'brawler', n: 'Brawler', lv: 4 }, { id: 'elementalist', n: 'Elementalist', lv: 7 },
  { id: 'veteran', n: 'Veteran', lv: 10 }, { id: 'champion', n: 'Champion', lv: 14 }, { id: 'stormcaller', n: 'Storm Caller', lv: 18 },
  { id: 'avatar', n: 'Avatar', lv: 22 }, { id: 'legend', n: 'Legend', lv: 26 }, { id: 'auramaster', n: 'Aura Master', lv: 30 }];
for (const el in MSKIN) TITLES.push({ id: 'a-' + el, n: ELS[el].name + ' Adept', el, r: 1 }, { id: 'x-' + el, n: ELS[el].name + ' Master', el, r: 3 });
TITLES.forEach(k => k.ty = 'Title');
const FLAIR = [
  { id: 'none', n: 'None', lv: 1 }, { id: 'sparks', n: 'Golden sparks', lv: 2 }, { id: 'embers', n: 'Rising embers', lv: 6 },
  { id: 'petals', n: 'Falling petals', lv: 9 }, { id: 'snow', n: 'Snowfall', lv: 12 }, { id: 'stardust', n: 'Stardust orbit', lv: 17 },
  { id: 'thunder', n: 'Static crackle', lv: 20 }, { id: 'void', n: 'Void smoke', lv: 25 }, { id: 'prism', n: 'Prism glow', lv: 28 }];
FLAIR.forEach(k => k.ty = 'Effect');
const MAST_XP = [0, 300, 900, 2000], MAST_N = ['Novice', 'Adept', 'Expert', 'Master'];
function loadStats() { try { return Object.assign({ wins: 0, matches: 0, kos: 0, online: 0 }, JSON.parse(localStorage.getItem('flow-stats') || '{}')); } catch (e) { return { wins: 0, matches: 0, kos: 0, online: 0 }; } }
let STATS = loadStats();
if (!STATS.mast || typeof STATS.mast !== 'object') STATS.mast = {};
function saveStats() { try { localStorage.setItem('flow-stats', JSON.stringify(STATS)); } catch (e) {} scheduleSync(); }
const mastXP = el => +(STATS.mast && STATS.mast[el]) || 0;
const mastRank = el => { const x = mastXP(el); return x >= MAST_XP[3] ? 3 : x >= MAST_XP[2] ? 2 : x >= MAST_XP[1] ? 1 : 0; };
function itemOK(it) { if (!it) return false; if (it.el) return mastRank(it.el) >= (it.r || 2); return lvlOf(STATS.xp || 0) >= (it.lv || 1) || (it.need !== undefined && STATS.wins >= it.need); }
const unlockedKeys = () => [...SKINS, ...TITLES, ...FLAIR].filter(itemOK).map(k => k.ty + ':' + k.id);
const ITEM = key => { const [ty, id] = key.split(':'); return (ty === 'Skin' ? SKINS : ty === 'Title' ? TITLES : FLAIR).find(k => k.id === id); };
function lockText(it) { return it.el ? `${MAST_N[it.r || 2]} ${ELS[it.el].name} mastery` : `Level ${it.lv}${it.need ? ` or ${it.need} win${it.need > 1 ? 's' : ''}` : ''}`; }
// what you have equipped: a default skin, a skin per element (mastery skins), a title and an effect
let EQ = (() => { try { return JSON.parse(localStorage.getItem('flow-eq') || '{}') || {}; } catch (e) { return {}; } })();
if (!EQ.sk || typeof EQ.sk !== 'object') EQ.sk = {};
if (!EQ.def) EQ.def = localStorage.getItem('flow-skin') || 'team';
function saveEQ() { EQ.t = Date.now(); try { localStorage.setItem('flow-eq', JSON.stringify(EQ)); localStorage.setItem('flow-skin', EQ.def); } catch (e) {} scheduleSync(); }
function mySkin(el = sel[0]) { const id = EQ.sk[el] || EQ.def || 'team', k = SKIN(id); return k.id === id && (!k.el || k.el === el) && itemOK(k) ? k.id : (EQ.def && SKIN(EQ.def).id === EQ.def && !SKIN(EQ.def).el && itemOK(SKIN(EQ.def)) ? EQ.def : 'team'); }
function myTitle() { const t = TITLES.find(k => k.id === EQ.ti); return t && itemOK(t) ? t.id : 'newcomer'; }
function myFx() { const t = FLAIR.find(k => k.id === EQ.fx); return t && itemOK(t) ? t.id : 'none'; }
const titleName = id => { const t = TITLES.find(k => k.id === id); return t ? t.n : ''; };
const fxId = v => FLAIR.some(k => k.id === v) ? v : 'none';
const tiId = v => TITLES.some(k => k.id === v) ? v : undefined;
const CLIENT_ID = (() => { let v = localStorage.getItem('flow-id'); if (!v || !/^[a-z0-9]{12,32}$/.test(v)) { v = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(''); try { localStorage.setItem('flow-id', v); } catch (e) {} } return v; })();
