// Fire's own rest skeleton, built from the MakeHuman body: joints where the body's joints are, bone axes as in the game's (Mixamo) skeleton.
// W = the game's rest space under the Character node: Y up, metres, facing -Z, the fighter's left at -X.
import * as T from 'three'; import { readGlb, acc } from './glb.mjs'; import { M, A, group, blend } from './mh.mjs';
export const V = (x, y, z) => new T.Vector3(x, y, z);
const FSPEC = process.env.FIGHTER ? ((await import('./specs.mjs')).SPECS[process.env.FIGHTER] || {}) : {}; // each fighter can have their own build, face and height
export const SHAPE = FSPEC.shape || { male: 1, muscle: .7, thin: .12, raceA: .25, raceC: .3 }, HEIGHT = FSPEC.height || 1.8;
const g = readGlb(new URL('../../public/soldier.glb', import.meta.url).pathname), J = g.json;
export const SKIN = J.skins[0].joints.map(j => J.nodes[j].name.replace('mixamorig:', ''));
const par = {}; J.nodes.forEach((n, i) => (n.children || []).forEach(c => par[c] = i));
const local = i => { const n = J.nodes[i]; return new T.Matrix4().compose(V(...(n.translation || [0, 0, 0])), new T.Quaternion(...(n.rotation || [0, 0, 0, 1])), V(...(n.scale || [1, 1, 1]))); };
const world = i => par[i] !== undefined ? world(par[i]).multiply(local(i)) : local(i);
const idx = n => J.nodes.findIndex(o => o.name === 'mixamorig:' + n || o.name === n);
export const CHAR = world(idx('Character'));
export const QT = {}, PS = {}, PARENT = {};
for (const n of SKIN) { const i = idx(n), m = world(i), q = new T.Quaternion(), p = V(), s = V(); m.decompose(p, q, s); QT[n] = q; PS[n] = p; PARENT[n] = par[i] !== undefined ? J.nodes[par[i]].name.replace('mixamorig:', '') : null; }
// MakeHuman, stood in W
const { P: P0, J: J0 } = blend(SHAPE); let y0 = 9, yTop = -9; for (const v of [...group('body'), ...group('head')]) { y0 = Math.min(y0, P0[v * 3 + 1]); yTop = Math.max(yTop, P0[v * 3 + 1]); }
export const S = 1.8 / (yTop - y0), KH = HEIGHT / 1.8; // every body is built and dressed at 1.8 m, so the clothes' heights fit it, and the finished fighter is then scaled to its own height (KH)
export const toW = (x, y, z) => V(-x * S, (y - y0) * S, -z * S);
export const P = new Float64Array(P0.length); for (let i = 0; i < P0.length; i += 3) { const w = toW(P0[i], P0[i + 1], P0[i + 2]); P[i] = w.x; P[i + 1] = w.y; P[i + 2] = w.z; }
const MJ = {}; M.bones.forEach((b, i) => MJ[b.name] = toW(...J0[i]));
// MakeHuman's L side sits at +X in W, which is the fighter's right
const side = s => s === 'L' ? 'Right' : 'Left';
export const B = {}, ROT = {}, MHMAP = {};
B.Hips = MJ.hips.clone().add(V(0, .045, 0));
B.Neck = MJ.neck.clone(); B.Head = MJ.head.clone();
const sp = MJ.spine; [['Spine', .2], ['Spine1', .43], ['Spine2', .7]].forEach(([n, t]) => { B[n] = V(0, B.Hips.y + (B.Neck.y - B.Hips.y) * t, 0); const u = (B[n].y - sp.y) / (B.Neck.y - sp.y); B[n].z = u < 0 ? sp.z : sp.z + (B.Neck.z - sp.z) * u; });
const FN = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
for (const s of ['L', 'R']) { const F = side(s), sd = F === 'Right' ? 1 : -1;
  B[F + 'Arm'] = MJ[s + '.sh'].clone(); B[F + 'ForeArm'] = MJ[s + '.el'].clone(); B[F + 'Hand'] = MJ[s + '.wr'].clone();
  B[F + 'Shoulder'] = V(sd * .052, B.Neck.y - .032, B.Neck.z - .004);
  for (let f = 0; f < 5; f++) for (let k = 1; k <= 3; k++) B[F + 'Hand' + FN[f] + k] = MJ[`${s}.f${f}${k}`].clone();
  B[F + 'UpLeg'] = MJ[s + 'L.hp'].clone(); B[F + 'Leg'] = MJ[s + 'L.kn'].clone(); B[F + 'Foot'] = MJ[s + 'L.an'].clone(); }
// ball of each foot from the sole: well forward of the ankle, just off the ground
for (const F of ['Left', 'Right']) { const an = B[F + 'Foot']; let zmin = 9; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i] - an.x) < .07 && P[i + 1] < .1) zmin = Math.min(zmin, P[i + 2]); B[F + 'ToeBase'] = V(an.x + (F === 'Right' ? .006 : -.006), .022, an.z + (zmin - an.z) * .68); B[F + 'FootLen'] = an.z - zmin; }
// rotations that turn each bone from its T-pose direction into this body's rest direction
const frame = (d, r) => { const x = d.clone().normalize(), y = r.clone().addScaledVector(x, -r.dot(x)).normalize(), z = x.clone().cross(y); return new T.Matrix4().makeBasis(x, y, z); };
const between = (dT, rT, dB, rB) => new T.Quaternion().setFromRotationMatrix(frame(dB, rB).multiply(frame(dT, rT).transpose()));
for (const n of SKIN) ROT[n] = new T.Quaternion();
for (const F of ['Left', 'Right']) { const sd = F === 'Right' ? 1 : -1, X = V(sd, 0, 0), fwd = V(0, 0, -1);
  const a = B[F + 'Arm'], e = B[F + 'ForeArm'], w = B[F + 'Hand'], ua = e.clone().sub(a), fa = w.clone().sub(e);
  ROT[F + 'Arm'] = between(X, fwd, ua, fa.clone().addScaledVector(ua.clone().normalize(), -fa.dot(ua.clone().normalize())));
  const thumb = B[F + 'HandIndex1'].clone().sub(B[F + 'HandPinky1']);
  ROT[F + 'ForeArm'] = between(X, fwd, fa, thumb);
  const mid = B[F + 'HandMiddle1'].clone().sub(w); const qh = between(X, fwd, mid, thumb);
  for (const n of SKIN) if (n.startsWith(F + 'Hand')) ROT[n] = qh;
  ROT[F + 'UpLeg'] = between(V(0, -1, 0), fwd, B[F + 'Leg'].clone().sub(B[F + 'UpLeg']), fwd);
  ROT[F + 'Leg'] = between(V(0, -1, 0), fwd, B[F + 'Foot'].clone().sub(B[F + 'Leg']), fwd);
  const dT = PS[F + 'ToeBase'].clone().sub(PS[F + 'Foot']).normalize(), dB = B[F + 'ToeBase'].clone().sub(B[F + 'Foot']).normalize();
  ROT[F + 'Foot'] = new T.Quaternion().setFromUnitVectors(dT, dB); ROT[F + 'ToeBase'] = ROT[F + 'Foot']; }
// any skin joint the body has no joint for (the game skeleton's extra finger ends) rides with its parent
for (const n of SKIN) if (!B[n]) { const p = PARENT[n]; B[n] = B[p].clone().add(PS[n].clone().sub(PS[p]).applyQuaternion(ROT[p])); ROT[n] = ROT[p].clone(); }
// T-pose joint positions follow from the rotations
export const TP = {}; for (const n of SKIN) { const p = PARENT[n]; TP[n] = p && TP[p] ? TP[p].clone().add(B[n].clone().sub(B[p]).applyQuaternion(ROT[p].clone().invert())) : B[n].clone(); }
export const QB = {}; for (const n of SKIN) QB[n] = ROT[n].clone().multiply(QT[n]);
const QC = new T.Quaternion(), PC = V(), SC = V(); CHAR.decompose(PC, QC, SC);
const pq = n => PARENT[n] && QT[PARENT[n]] ? [QT[PARENT[n]], QB[PARENT[n]], TP[PARENT[n]], SC.x] : [QC, QC, V(), SC.x];
// what the game needs for each bone: its T-pose offset from its parent (in the parent's frame, centimetres) and its turn in the body's rest pose
export const RIG = {}; for (const n of SKIN) { const [qt, qb, tp, sc] = pq(n); RIG[n] = { p: TP[n].clone().sub(tp).applyQuaternion(qt.clone().invert()).divideScalar(sc).toArray().map(v => +v.toFixed(3)), qb: qb.clone().invert().multiply(QB[n]).toArray().map(v => +v.toFixed(5)) }; }
export const MAPB = { hips: 'Hips', neck: 'Neck', head: 'Head' }; for (const s of ['L', 'R']) { const F = side(s); Object.assign(MAPB, { [s + '.sh']: F + 'Arm', [s + '.el']: F + 'ForeArm', [s + '.wr']: F + 'Hand', [s + 'L.hp']: F + 'UpLeg', [s + 'L.kn']: F + 'Leg', [s + 'L.an']: F + 'Foot' }); for (let f = 0; f < 5; f++) for (let k = 1; k <= 3; k++) { let n = F + 'Hand' + FN[f] + k; while (!SKIN.includes(n)) n = n.slice(0, -1) + (+n.slice(-1) - 1); MAPB[`${s}.f${f}${k}`] = n; } }
export const toBind = p => [p.x * 100, -p.z * 100, p.y * 100];
if ((process.argv[1] || '').endsWith('skel.mjs')) { console.log('scale', S.toFixed(3)); for (const n of ['Hips', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftHandIndex1', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightHand']) console.log(n.padEnd(16), 'B', B[n].toArray().map(v => v.toFixed(3)).join(','), ' T', TP[n].toArray().map(v => v.toFixed(3)).join(','), JSON.stringify(RIG[n]));
  // check: the Soldier's own nodes give back its own local offsets with the same formula
  const i = idx('Spine1'); console.log('soldier Spine1 local', J.nodes[i].translation, 'formula', PS.Spine1.clone().sub(PS.Spine).applyQuaternion(QT.Spine.clone().invert()).divideScalar(SC.x).toArray()); console.log(JSON.stringify(MAPB)); }
