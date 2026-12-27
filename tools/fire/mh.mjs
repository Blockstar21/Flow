import fs from 'fs';
const DIR = new URL('./human/', import.meta.url).pathname; export const M = JSON.parse(fs.readFileSync(DIR + 'body.json')); const buf = fs.readFileSync(DIR + 'body.bin'), ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength); const TY = { uint16: Uint16Array, float32: Float32Array, uint8: Uint8Array, int16: Int16Array };
export const A = Object.fromEntries(Object.entries(M.arrays).map(([k, [o, n, t]]) => [k, new TY[t](ab, o, n)])), G = M.groups;
export const group = g => A.index.subarray(G[g][0], G[g][0] + G[g][1]);
export function blend(d) { const P = Float64Array.from(A.pos), J = M.joints.neutral.map(p => [...p]); for (const k in d) { const w = d[k], q = A['d_' + k]; for (let i = 0; i < P.length; i++) P[i] += q[i] * M.deltaScale * w; if (M.joints[k]) M.joints[k].forEach((p, i) => { for (let a = 0; a < 3; a++) J[i][a] += p[a] * w }) } return { P, J } }
