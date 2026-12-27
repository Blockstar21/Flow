// A BVH reader and a retarget onto Fire's skeleton (world turns measured from each file's frame-one T-pose)
import fs from 'fs'; import * as T from 'three'; import { QT, PARENT, SKIN, TP, CHAR } from './skel.mjs';
export function readBvh(file) { const s = fs.readFileSync(file, 'utf8'), tok = s.split(/\s+/).filter(Boolean); let i = 0; const joints = []; const stack = [];
  while (tok[i] !== 'MOTION') { const t = tok[i++]; if (t === 'ROOT' || t === 'JOINT') { const j = { name: tok[i++], parent: stack.length ? stack[stack.length - 1] : -1, off: null, ch: [] }; joints.push(j); stack.push(joints.length - 1); }
    else if (t === 'End') { i++; stack.push(-2); } else if (t === 'OFFSET') { const o = [+tok[i++], +tok[i++], +tok[i++]]; const top = stack[stack.length - 1]; if (top >= 0 && !joints[top].off) joints[top].off = o; }
    else if (t === 'CHANNELS') { const n = +tok[i++]; const top = stack[stack.length - 1]; for (let k = 0; k < n; k++) joints[top].ch.push(tok[i++]); } else if (t === '}') stack.pop(); }
  i++; i++; const frames = +tok[i++]; i += 2; const dt = +tok[i++]; const nch = joints.reduce((s, j) => s + j.ch.length, 0); const data = new Float32Array(frames * nch); for (let k = 0; k < frames * nch; k++) data[k] = +tok[i++];
  return { joints, frames, dt, nch, data }; }
const D2R = Math.PI / 180, AX = { X: new T.Vector3(1, 0, 0), Y: new T.Vector3(0, 1, 0), Z: new T.Vector3(0, 0, 1) };
export function fk(b, f) { const W = [], P = []; let c = f * b.nch; const q = new T.Quaternion(), r = new T.Quaternion();
  for (const j of b.joints) { let pos = new T.Vector3(...j.off); q.identity(); for (const ch of j.ch) { const v = b.data[c++]; if (ch.endsWith('position')) pos.setComponent('XYZ'.indexOf(ch[0]), v); else { r.setFromAxisAngle(AX[ch[0]], v * D2R); q.multiply(r); } }
    if (j.parent < 0) { W.push(q.clone()); P.push(pos); } else { W.push(W[j.parent].clone().multiply(q)); P.push(P[j.parent].clone().add(pos.applyQuaternion(W[j.parent]))); } }
  return { W, P }; }
export const MAP = { Hips: 'Hips', Spine: 'LowerBack', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Neck', Head: 'Head' };
for (const s of ['Left', 'Right']) for (const n of ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase']) MAP[s + n] = s + n;
const C = new T.Quaternion().setFromAxisAngle(AX.Y, Math.PI), Ci = C.clone().invert();
const QC = new T.Quaternion(), PC = new T.Vector3(), SC = new T.Vector3(); CHAR.decompose(PC, QC, SC);
export const ORDER = SKIN.filter(n => MAP[n]);
// frame f of a file as Fire's local turns (for the mapped bones) and the hips position (W, metres)
export function retarget(b, f, cache) { if (!cache.t0) { const z = fk(b, 0); cache.t0 = z; cache.idx = Object.fromEntries(b.joints.map((j, i) => [j.name, i])); cache.k = TP.Hips.y / z.P[cache.idx.Hips].y; cache.inv0 = z.W.map(q => q.clone().invert()); }
  const { W, P } = fk(b, f), out = {}, Wf = {};
  for (const n of ORDER) { const si = cache.idx[MAP[n]]; const d = C.clone().multiply(W[si]).multiply(cache.inv0[si]).multiply(Ci); Wf[n] = d.multiply(QT[n]); }
  for (const n of ORDER) { let p = PARENT[n]; while (p && !Wf[p]) p = PARENT[p]; const pw = p ? Wf[p] : QC; out[n] = pw.clone().invert().multiply(Wf[n]); }
  const hp = P[cache.idx.Hips].clone().applyQuaternion(C).multiplyScalar(cache.k);
  return { q: out, hip: hp, Wf }; }
