// per-frame numbers for picking clip parts: hips height, how far each hand reaches forward of the chest, each foot's height
import { readBvh, retarget } from './bvh.mjs'; import { SKIN, PARENT, TP, QT } from './skel.mjs'; import * as T from 'three';
const file = process.argv[2], step = +(process.argv[3] || 4), b = readBvh(file), cache = {};
const off = {}; for (const n of SKIN) { const p = PARENT[n]; if (p && TP[p]) off[n] = TP[n].clone().sub(TP[p]).applyQuaternion(QT[p].clone().invert()); }
function pos(r) { const W = {}, Pw = {}; const chain = n => { if (W[n]) return; const p = PARENT[n]; if (!p || !SKIN.includes(p)) { W[n] = r.Wf[n] || QT[n]; Pw[n] = r.hip.clone(); return; } chain(p); W[n] = r.Wf[n] || W[p].clone().multiply(QT[p].clone().invert().multiply(QT[n])); Pw[n] = Pw[p].clone().add(off[n].clone().applyQuaternion(W[p])); }; for (const n of ['LeftHand', 'RightHand', 'LeftToeBase', 'RightToeBase', 'Spine2', 'Head']) chain(n); return Pw; }
const rows = []; for (let f = 1; f < b.frames; f += step) { const r = retarget(b, f, cache), P = pos(r); const fw = new T.Vector3(0, 0, -1); // facing from hips
  const sp = P.Spine2; rows.push([f, r.hip.y.toFixed(2), (P.LeftHand.clone().sub(sp).length()).toFixed(2), (P.RightHand.clone().sub(sp).length()).toFixed(2), P.LeftHand.y.toFixed(2), P.RightHand.y.toFixed(2), P.LeftToeBase.y.toFixed(2), P.RightToeBase.y.toFixed(2), r.hip.x.toFixed(2), r.hip.z.toFixed(2)].join(' ')); }
console.log('f hipY Lreach Rreach LhY RhY LtoeY RtoeY hipX hipZ'); console.log(rows.join('\n'));
