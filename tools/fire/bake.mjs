// Bakes Fire's realistic body (MakeHuman CC0, see human/LICENSE.txt) and outfit into public/fire/fire.bin, skinned to Fire's own skeleton (skel.mjs).
import fs from 'fs'; import * as T from 'three'; import { A, M, group } from './mh.mjs';
import { P, B, SKIN, RIG, MAPB, toBind, V, S as SC, KH } from './skel.mjs'; import { cloth } from './cloth.mjs';
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const BI = Object.fromEntries(SKIN.map((n, i) => [n, i]));
// ---- one skin: MakeHuman's points welded where its picture layout had cut them, with this game's bone weights
export function weights(v, p) { const w = {}; const add = (n, x) => { if (x > 0) w[n] = (w[n] || 0) + x; };
  const hs = [B.Spine.y, B.Spine1.y, B.Spine2.y, B.Neck.y], c = [(hs[0] + hs[1]) / 2, (hs[1] + hs[2]) / 2, (hs[2] + hs[3]) / 2];
  for (let k = 0; k < 4; k++) { const x = A.skinWeight[v * 4 + k] / 255; if (!x) continue; const mb = M.bones[A.skinIndex[v * 4 + k]].name;
    if (mb === 'spine') { const y = p.y; if (y <= c[0]) add('Spine', x); else if (y <= c[1]) { const t = (y - c[0]) / (c[1] - c[0]); add('Spine', x * (1 - t)); add('Spine1', x * t); } else if (y <= c[2]) { const t = (y - c[1]) / (c[2] - c[1]); add('Spine1', x * (1 - t)); add('Spine2', x * t); } else add('Spine2', x); }
    else add(MAPB[mb], x); }
  const sd = p.x > 0 ? 'Right' : 'Left', ax = Math.abs(p.x), armX = Math.abs(B[sd + 'Arm'].x);
  if (w.Spine2 && p.y > B.Spine2.y) { const f = ss(.055, .15, ax) * ss(B.Spine2.y, B.Neck.y - .01, p.y) * .65, m = w.Spine2 * f; w.Spine2 -= m; add(sd + 'Shoulder', m); }
  if (w[sd + 'Arm'] && ax < armX + .05) { const f = .4 * (1 - ss(armX - .03, armX + .05, ax)) * ss(B[sd + 'Arm'].y - .1, B[sd + 'Arm'].y + .02, p.y), m = w[sd + 'Arm'] * f; w[sd + 'Arm'] -= m; add(sd + 'Shoulder', m); }
  if (w[sd + 'Foot']) { const tz = B[sd + 'ToeBase'].z, f = ss(tz + .03, tz - .015, p.z), m = w[sd + 'Foot'] * f; w[sd + 'Foot'] -= m; add(sd + 'ToeBase', m); }
  const L = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), t = L.reduce((s, e) => s + e[1], 0); return L.map(([n, x]) => [BI[n], x / t]); }
export function weld(tris) { const at = new Map(), src = [], idx = []; for (const v of tris) { const o = A.orig[v]; let k = at.get(o); if (k === undefined) { k = src.length; at.set(o, k); src.push(v); } idx.push(k); } return { src, idx }; }
export function normals(pos, idx) { const n = new Float32Array(pos.length); for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3; const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } } for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; }
// parts: { pos (W, metres), nrm, idx, w: [[bone, weight]...] per point, col [r,g,b] 0..1 per point, mat id per point }
export const MAT = { skin: 0, cloth: 1, lining: 2, leather: 3, trouser: 4, bronze: 5, eye: 6, boot: 7, sash: 8, hair: 9, plate: 10, accent: 11 };
const parts = [];
export function addPart(pt) { parts.push(pt); }
// the body
{ const { src, idx } = weld([...group('body'), ...group('head')]); const pos = new Float32Array(src.length * 3); src.forEach((v, i) => { pos[i * 3] = P[v * 3]; pos[i * 3 + 1] = P[v * 3 + 1]; pos[i * 3 + 2] = P[v * 3 + 2]; });
  const nrm = normals(pos, idx), w = src.map((v, i) => weights(v, V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])));
  const body = { name: 'body', src, pos, nrm, idx, w, col: src.map(() => [1, 1, 1]), mat: src.map(() => MAT.skin) };
  // the face moves: a blink and knitted brows, from MakeHuman's own targets, in the game's bind space (centimetres)
  const mk = names => { const o = new Float32Array(src.length * 3); src.forEach((v, i) => { let x = 0, y = 0, z = 0; for (const nm of names) { const d = A['m_' + nm]; x += d[v * 3] * M.deltaScale; y += d[v * 3 + 1] * M.deltaScale; z += d[v * 3 + 2] * M.deltaScale; } const b = toBind(V(-x * SC, y * SC, -z * SC)); o[i * 3] = b[0]; o[i * 3 + 1] = b[1]; o[i * 3 + 2] = b[2]; }); return o; };
  body.morph = [mk(['blinkL', 'blinkR']), mk(['browsIn'])];
  globalThis.BODY = body; }
// eyes
for (const g of ['helper-l-eye', 'helper-r-eye']) { const { src, idx } = weld([...group(g)]); const pos = new Float32Array(src.length * 3); src.forEach((v, i) => { for (let a = 0; a < 3; a++) pos[i * 3 + a] = P[v * 3 + a]; });
  let c = V(); for (let i = 0; i < src.length; i++) c.add(V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])); c.divideScalar(src.length); (globalThis.EYES = globalThis.EYES || []).push(c.clone());
  const col = []; for (let i = 0; i < src.length; i++) { const d = V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).sub(c).normalize(), a = Math.acos(Math.max(-1, Math.min(1, -d.z))); // the eyes look down -Z
    col.push(a < .19 ? [.015, .012, .01] : a < .55 ? (t => [.26 - .12 * t, .15 - .07 * t, .07 - .03 * t])((a - .19) / .36) : a < .61 ? [.07, .045, .03] : [.72, .66, .61]); }
  parts.push({ name: g, pos, nrm: normals(pos, idx), idx, w: src.map(() => [[BI.Head, 1]]), col, mat: src.map(() => MAT.eye) }); }
const FIGHTER = process.env.FIGHTER || 'fire'; const { SPECS } = await import('./specs.mjs'); cloth(globalThis.BODY, addPart, MAT, weights, SPECS[FIGHTER]);
parts.unshift(globalThis.BODY);
// ---- pack
import { MeshoptSimplifier as MS } from 'meshoptimizer'; await MS.ready;
function slim(pt, ratio) { if (ratio >= 1 || pt.idx.length < 600) return pt; const ix = MS.simplify(new Uint32Array(pt.idx), new Float32Array(pt.pos), 3, Math.floor(pt.idx.length * ratio / 3) * 3, .004, ['LockBorder'])[0];
  const map = new Map(), keep = []; const idx = []; for (const v of ix) { if (!map.has(v)) { map.set(v, keep.length); keep.push(v); } idx.push(map.get(v)); }
  const pos = new Float32Array(keep.length * 3), nrm = new Float32Array(keep.length * 3); keep.forEach((v, i) => { for (let a = 0; a < 3; a++) { pos[i * 3 + a] = pt.pos[v * 3 + a]; nrm[i * 3 + a] = pt.nrm[v * 3 + a]; } });
  return { name: pt.name, pos, nrm, idx, w: keep.map(v => pt.w[v]), col: keep.map(v => pt.col[v]), mat: keep.map(v => pt.mat[v]), hang: pt.hang && keep.map(v => pt.hang[v]), morph: pt.morph && pt.morph.map(m => { const o = new Float32Array(keep.length * 3); keep.forEach((v, i) => { for (let a = 0; a < 3; a++) o[i * 3 + a] = m[v * 3 + a]; }); return o; }) }; }
function pack(parts, file) {
const n = parts.reduce((s, p) => s + p.pos.length / 3, 0); const mB = new Int16Array(n * 3), mW = new Int16Array(n * 3); const pos = new Float32Array(n * 3), nrm = new Int8Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), col = new Uint8Array(n * 4), idxAll = []; let o = 0; const groups = [];
for (const p of parts) { const m = p.pos.length / 3, i0 = idxAll.length; for (let i = 0; i < m; i++) { const b = toBind(V(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]).multiplyScalar(KH)), nb = toBind(V(p.nrm[i * 3], p.nrm[i * 3 + 1], p.nrm[i * 3 + 2])), k = (o + i); for (let a = 0; a < 3; a++) { pos[k * 3 + a] = b[a]; nrm[k * 3 + a] = Math.round(Math.max(-1, Math.min(1, nb[a] / 100)) * 127); }
    const W0 = p.w[i].slice().sort((x, y) => y[1] - x[1]).slice(0, 4), WS = W0.reduce((t, e) => t + e[1], 0) || 1, W = W0.map(([bi, x]) => [bi, x / WS]); let left = 255; /* at most four bone weights a point, the strongest, summing to one */ W.forEach(([bi, x], j) => { si[k * 4 + j] = bi; const q = j === W.length - 1 ? Math.max(0, left) : Math.min(left, Math.round(x * 255)); sw[k * 4 + j] = q; left -= q; });
    const c = p.col[i]; col[k * 4] = Math.round(c[0] * 255); col[k * 4 + 1] = Math.round(c[1] * 255); col[k * 4 + 2] = Math.round(c[2] * 255); col[k * 4 + 3] = p.mat[i] * 16 + (p.hang ? Math.round(Math.min(1, Math.max(0, p.hang[i])) * 15) : 0); }
  if (p.morph) for (let i = 0; i < m * 3; i++) { mB[o * 3 + i] = Math.round(p.morph[0][i] * 1000); mW[o * 3 + i] = Math.round(p.morph[1][i] * 1000); }
  for (const v of p.idx) idxAll.push(v + o); groups.push([p.name, i0, idxAll.length - i0]); o += m; }
const idx = n > 65535 ? new Uint32Array(idxAll) : new Uint16Array(idxAll);
const blobs = { position: [pos, 'f32', 3], normal: [nrm, 'i8', 3], skinIndex: [si, 'u8', 4], skinWeight: [sw, 'u8', 4], color: [col, 'u8', 4], mBlink: [mB, 'i16', 3], mBrows: [mW, 'i16', 3], index: [idx, n > 65535 ? 'u32' : 'u16', 1] };
let off = 0; const RIGK = {}; for (const k in RIG) RIGK[k] = { p: RIG[k].p.map(v => +(v * KH).toFixed(3)), qb: RIG[k].qb }; const head = { count: n, bones: SKIN, rig: RIGK, kh: KH, groups, attrs: {} }; const chunks = [];
for (const k in blobs) { const [a, t, s] = blobs[k]; const pad = (4 - off % 4) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } head.attrs[k] = [off, a.length, t, s]; chunks.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); off += a.byteLength; }
let hj = Buffer.from(JSON.stringify(head)); const hp = (4 - (hj.length + 4) % 4) % 4; hj = Buffer.concat([hj, Buffer.alloc(hp, 32)]); const len = Buffer.alloc(4); len.writeUInt32LE(hj.length);
fs.mkdirSync(new URL('../../public/fire/', import.meta.url).pathname, { recursive: true }); const out = new URL('../../public/fire/' + file, import.meta.url).pathname; fs.writeFileSync(out, Buffer.concat([len, hj, ...chunks]));
console.log('points', n, 'triangles', idx.length / 3, 'bytes', fs.statSync(out).size, groups.map(g => g[0] + ':' + g[2] / 3).join(' '));
}
const OUT = FIGHTER === 'fire' ? 'fire' : 'body-' + FIGHTER; pack(parts, OUT + '.bin');
pack(parts.map(p => slim(p, p.name === 'body' ? .42 : /hood|tunic|boots|trousers|cape/.test(p.name) ? .4 : .6)), OUT + '-lite.bin');
