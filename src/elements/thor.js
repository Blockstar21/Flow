// Everything Thor adds to the shared lists
// ---------- Thor, god of thunder from the north: hammer, winged helm, storm cape ----------
// mastery skins keep the element's own silhouette and recolor its cape
Object.assign(ICON, { thor: '🔨' }); Object.assign(HERO, { thor: 'Thor' });
Object.assign(ENAMES, { thor: ['Thor', 'Magni', 'Modi', 'Ullr', 'Brokk', 'Sif'] });
Object.assign(TAUNT_LINES, { thor: ['For Asgard!', 'Bring the thunder'] });
Object.assign(COMBO, { thor: [{ n: 'Storm tower', d: 'Raises a thundercloud pillar under you', k: 'tower', ac: 35, cd: 4, h: 7, life: 9, vis: 'zeus' },
  { n: 'Hammer of the gods', d: 'A giant spinning hammer that explodes with lightning and stuns everyone near it', k: 'proj', ac: 25, cd: 1, shape: 'hammer', big: 2.4, dmg: 22, spd: 40, r: 1.4, kb: 16, splash: 4.5, fx: 'shock', life: 1.6 }] });
ESC.thor = { n: 'Storm ride', d: 'Ride a bolt of lightning through the air, then glide down', k: 'escape', c: 10, cd: 6, mode: 'zeus' };
Object.assign(OUTFIT, { thor: { build: [1.12, 1.04, 1.1], pads: null, head: null, cape: { col: 0x4a0a08, em: 0x120202, w: .54, h: .92 }, aura: 'sparks' } });
Object.assign(HPAL, { thor: { P: 0x5a6878, S: 0x6a4428, D: 0x1c2026, T: 0xd8a838, am: .65 } });
Object.assign(STYLE, { thor: { sp: [1.16, 1.04, 1.1], arm: 1.16, leg: 1.08, hd: .95, lean: .04, spread: .16, knee: .12, bob: [.01, 1.4], sway: .03, guard: 'stiff', rs: .96 } });
Object.assign(QHEX, { thor: 0x9fd8ff }); SHAPECOL.thor = ['ice', 'bolt']; SHAPECOL.hammer = ['bolt', 'ice'];
Object.assign(TRAIL, { hammer: C(0x9fd8ff) }); Object.assign(IMPACT, { hammer: 0x9fd8ff });
SRCMAP.thor = 'bolt';
pGeo.hammer = (() => {
  // the head is forged, not boxy: a barrel that swells in the middle, with deep bevelled edges, knotwork bands near each end and domed end faces
  const head = (() => { const g = roundBox(.56, .32, .32, .085, 16, 8, 8), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), t = x / .28, sw = 1 + .07 * (1 - t * t); q.setY(i, q.getY(i) * sw); q.setZ(i, q.getZ(i) * sw); if (Math.abs(x) > .25) { const k = (Math.abs(x) - .25) / .03; q.setX(i, x + Math.sign(x) * .018 * (1 - Math.min(1, (q.getY(i) ** 2 + q.getZ(i) ** 2) / .022)) * Math.min(1, k)); } } return smoothNormals(g); })();
  const capL = roundBox(.05, .37, .37, .03, 2, 6, 6).translate(-.255, 0, 0), capR = roundBox(.05, .37, .37, .03, 2, 6, 6).translate(.255, 0, 0);
  const bands = [-1, 1].map(sd => roundBox(.03, .355, .355, .03, 2, 6, 6).translate(sd * .19, 0, 0));
  const rings = [1, -1].map(sd => new THREE.TorusGeometry(.085, .013, 8, 28).translate(0, 0, sd * .182)), bosses = [1, -1].map(sd => new THREE.SphereGeometry(.035, 12, 8).scale(1, 1, .45).translate(0, 0, sd * .182));
  const collar = new THREE.CylinderGeometry(.075, .065, .09, 20).translate(0, -.21, 0), grip = new THREE.CylinderGeometry(.044, .05, .6, 16).translate(0, -.55, 0);
  const pts = []; for (let k = 0; k <= 120; k++) { const t = k / 120, a = t * Math.PI * 2 * 7; pts.push(new V3(Math.cos(a) * .049, -.27 - t * .56, Math.sin(a) * .049)); }
  const wrap = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .011, 6), pom = new THREE.SphereGeometry(.068, 16, 12).scale(1, .8, 1).translate(0, -.88, 0), pomRing = new THREE.TorusGeometry(.06, .012, 8, 24).rotateX(Math.PI / 2).translate(0, -.85, 0);
  const strap = new THREE.TorusGeometry(.07, .011, 6, 20).scale(1, 1.6, 1).translate(0, -1.0, 0);
  return mergeKeep([head, capL, capR, ...bands, ...rings, ...bosses, collar, grip, wrap, pom, pomRing, strap]).rotateX(Math.PI / 2).rotateY(Math.PI / 2); })();
pMat.hammer = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x9aa2ac).convertSRGBToLinear(), metalness: .85, roughness: .32, emissive: 0x1a5aa8, emissiveIntensity: .07 });
for (const el in MSKIN) if (OUTFIT[el] && OUTFIT[el].cape) SKIN_GEAR['m-' + el] = { cape: MSKIN[el][1].P, capeEm: new THREE.Color(MSKIN[el][1].G).multiplyScalar(.25).getHex() };
SKIN_GEAR['m-earth'] = { rock: [0x8a5ac8, 0x6a2ad0] };
if (SKIN_GEAR['m-plant']) SKIN_GEAR['m-plant'].pads = 'gold';
if (SKIN_GEAR['m-fire']) Object.assign(SKIN_GEAR['m-fire'], { flame: [.35, 1.2, 2.8] });
