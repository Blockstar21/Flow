// Cuts Fire's moves out of the CMU motion capture files (mocap.cs.cmu.edu; free for research and commercial use, see NOTES.md)
// and writes public/fire/moves.json: 30 frames a second, the hips position (W, metres) and each mapped bone's local turn.
import fs from 'fs'; import * as T from 'three'; import { readBvh, retarget, ORDER } from './bvh.mjs'; import { CHAR } from './skel.mjs';
const DIR = process.argv[2] || '/root/fire/bvh';
const QC = new T.Quaternion(); CHAR.decompose(new T.Vector3(), QC, new T.Vector3()); const QCi = QC.clone().invert();
// what each part is: file, first and last frame (120 a second), loop or not, which way to face it, whether it stays on the spot
const CUT = {
  idle: { f: '139_02', a: 10, b: 700, loop: 1, face: 'hips', place: 1 },
  walk: { f: '16_15', a: 150, b: 330, loop: 1, face: 'travel', place: 1, cycle: [120, 160] },
  run: { f: '143_01', a: 4, b: 100, loop: 1, face: 'travel', place: 1, cycle: [60, 96] },
    jump: { f: '16_01', a: 115, b: 240, face: 'hips', place: 1, mark: { up: 6, top: 9, land: 16, end: 30 }, armsDown: .6 },
  // a boxer's guard, a right cross and a left jab (subject 143, boxing): the upper body only, laid over whatever the legs are doing
  guard: { f: '143_23', a: 252, b: 292, loop: 1, face: 'hips', place: 1, upper: 1 },
  castR: { f: '143_23', a: 118, b: 172, face: 'hips', place: 'all', upper: 1 },
  castL: { f: '143_23', a: 42, b: 96, face: 'hips', place: 'all', upper: 1 },
};
const sl = (q, r, t) => q.clone().slerp(r, t);
function frames(b, a, z) { const cache = {}, out = []; for (let i = a; i <= z; i++) { const r = retarget(b, i, cache); out.push({ hip: r.hip, q: ORDER.map(n => r.q[n]) }); } return out; }
const dist = (A, B) => A.q.reduce((s, q, i) => s + (1 - Math.abs(q.dot(B.q[i]))), 0);
import { QT } from './skel.mjs';
const QTHi = QT.Hips.clone().invert();
function fwdOf(F) { const D = QC.clone().multiply(F.q[0]).multiply(QTHi); return new T.Vector3(0, 0, -1).applyQuaternion(D).setY(0).normalize(); } // the body faces -Z in its T-pose
function turn(F, th) { const R = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), th); for (const fr of F) { fr.q[0] = QCi.clone().multiply(R).multiply(QC).multiply(fr.q[0]); fr.hip.applyQuaternion(R); } }
const out = { fps: 30, order: ORDER, clips: {}, note: 'Motion capture from the CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu (created with funding from NSF EIA-0196217), via the cgspeed BVH conversion.' };
let IDLE0 = null;
for (const [name, c] of Object.entries(CUT)) { const b = readBvh(DIR + '/' + c.f + '.bvh'); let a = c.a, z = c.b; let F = frames(b, Math.max(1, a - 24), z); const pre = a - Math.max(1, a - 24); 
  if (c.cycle) { let best = 1e9, bi = 0, bj = 0; for (let i = pre; i < F.length; i += 2) for (let L = c.cycle[0]; L <= c.cycle[1] && i + L + 1 < F.length; L++) { const d = dist(F[i], F[i + L]) + dist(F[i + 1], F[i + L + 1]); if (d < best) { best = d; bi = i; bj = i + L; } } console.log(name, 'cycle', bi, bj, 'err', best.toFixed(3)); F = F.slice(bi - pre >= 0 ? bi - Math.min(pre, bi) : 0); const p2 = Math.min(pre, bi); z = bj - bi + p2; F = F.slice(0, z + 1); a = p2; }
  else { a = pre; }
  // face forward
  if (c.face === 'travel') { const d = F[F.length - 1].hip.clone().sub(F[a].hip); turn(F, Math.PI - Math.atan2(d.x, d.z)); }
  else { const m = new T.Vector3(); for (let i = a; i < F.length; i++) m.add(fwdOf(F[i])); turn(F, Math.PI - Math.atan2(m.x, m.z)); }
  // on the spot: the hips keep their sway but not the distance travelled
  if (c.place) { const h0 = F[a].hip.clone(), h1 = F[F.length - 1].hip.clone(); const n = F.length - 1 - a; F.forEach((fr, i) => { const t = c.loop || c.place === 'all' ? (i - a) / n : 0; fr.hip.x -= h0.x + (h1.x - h0.x) * t; fr.hip.z -= h0.z + (h1.z - h0.z) * t; }); }
  // a loop's last frames run into its first ones
  let body = F.slice(a); if (c.loop) { body = body.slice(0, -1); const n = body.length, X = Math.min(10, Math.floor(n / 4)); for (let k = 0; k < X; k++) { const w = (k + 1) / (X + 1), src = F[a - X + k] || F[a], dst = body[n - X + k]; dst.q = dst.q.map((q, i) => sl(q, src.q[i], w)); dst.hip.lerp(src.hip, w); } }
  // arms held lower than the capture's (the big jump threw them over the head)
  if (c.armsDown && IDLE0) { const iA = ORDER.map((n, i) => /Shoulder|Arm/.test(n) ? i : -1).filter(i => i >= 0); for (const f of body) for (const i of iA) f.q[i] = sl(f.q[i], IDLE0.q[i], c.armsDown); }
  if (name === 'idle') IDLE0 = body[0];
  // the toes: the capture's toe joints are noisy, so they keep a third of their turn
  const iT = ['LeftToeBase', 'RightToeBase'].map(n => ORDER.indexOf(n)).filter(i => i >= 0), I = new T.Quaternion(); for (const f of body) for (const i of iT) f.q[i] = sl(I, f.q[i], .3);
  const step = 4, fr = []; for (let i = 0; i < body.length; i += step) fr.push([...body[i].hip.toArray().map(v => +v.toFixed(3)), ...body[i].q.flatMap(q => q.toArray().map(v => +v.toFixed(4)))]);
  out.clips[name] = { loop: !!c.loop, src: c.f, frames: fr, mark: c.mark, upper: c.upper }; console.log(name, c.f, 'frames', fr.length, (fr.length / 30).toFixed(2) + 's'); }
fs.writeFileSync(new URL('../../public/fire/moves.json', import.meta.url).pathname, JSON.stringify(out)); console.log('bytes', fs.statSync(new URL('../../public/fire/moves.json', import.meta.url).pathname).size);
