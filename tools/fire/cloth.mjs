// Fire's outfit: each garment is cut from the body's own skin and laid over it, so it moves exactly as the body does.
// Hood, tunic with a split skirt, belt and buckle, trousers, boots, bracers, and a bronze guard over the left shoulder.
import * as T from 'three'; import { B, P, SKIN } from './skel.mjs';
const V = (x, y, z) => new T.Vector3(x, y, z), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const BI = Object.fromEntries(SKIN.map((n, i) => [n, i]));
const at = (pt, i) => V(pt.pos[i * 3], pt.pos[i * 3 + 1], pt.pos[i * 3 + 2]), nat = (pt, i) => V(pt.nrm[i * 3], pt.nrm[i * 3 + 1], pt.nrm[i * 3 + 2]);
function normals(pos, idx) { const n = new Float32Array(pos.length); for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3; const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } } for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; }
const domB = w => w[0][0];
// a garment: the body's triangles whose corners all pass keep(), copied with their weights
function cut(body, keep, name, mat, col) { const ok = []; for (let i = 0; i < body.pos.length / 3; i++) ok.push(keep(at(body, i), body.w[i], i)); const map = new Map(), src = [], idx = [];
  for (let t = 0; t < body.idx.length; t += 3) { const a = body.idx[t], b = body.idx[t + 1], c = body.idx[t + 2]; if (!(ok[a] && ok[b] && ok[c])) continue; for (const v of [a, b, c]) { if (!map.has(v)) { map.set(v, src.length); src.push(v); } idx.push(map.get(v)); } }
  const pos = new Float32Array(src.length * 3), nrm = new Float32Array(src.length * 3); src.forEach((v, i) => { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = body.pos[v * 3 + k]; nrm[i * 3 + k] = body.nrm[v * 3 + k]; } });
  return { name, src, pos, nrm, idx, w: src.map(v => body.w[v].map(e => [...e])), col: src.map(() => col || [1, 1, 1]), mat: src.map(() => mat) }; }
function neighbours(pt) { const n = pt.pos.length / 3, nb = Array.from({ length: n }, () => new Set()); for (let t = 0; t < pt.idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = pt.idx[t + k], b = pt.idx[t + (k + 1) % 3]; nb[a].add(b); nb[b].add(a); } return nb; }
function rimSet(pt) { const E = new Map(); for (let t = 0; t < pt.idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = pt.idx[t + k], b = pt.idx[t + (k + 1) % 3], key = a < b ? a + ',' + b : b + ',' + a; E.set(key, (E.get(key) || 0) + 1); } const r = new Set(), edges = []; for (const [k, c] of E) if (c === 1) { const [a, b] = k.split(',').map(Number); r.add(a); r.add(b); edges.push([a, b]); } return { r, edges }; }
// the edge a cut leaves runs in steps along the triangles; straighten it along itself
function edgeSmooth(pt, it = 6) { const { edges } = rimSet(pt), nb = new Map(); for (const [a, b] of edges) { if (!nb.has(a)) nb.set(a, []); if (!nb.has(b)) nb.set(b, []); nb.get(a).push(b); nb.get(b).push(a); }
  for (let k = 0; k < it; k++) { const np = Float32Array.from(pt.pos); for (const [v, L] of nb) { if (L.length !== 2) continue; for (let a = 0; a < 3; a++) np[v * 3 + a] = pt.pos[v * 3 + a] * .4 + (pt.pos[L[0] * 3 + a] + pt.pos[L[1] * 3 + a]) * .3; } pt.pos = np; } return pt; }
// a band round the body between two heights, its shape taken from the body's own outline at each height
function band(body, y0, y1, rings, segs, margin, wOf, name, mat, skip = /Arm|Hand/) { const pos = [], w = [], idx = [];
  const R = (y, th) => { let r = 0; const dx = Math.sin(th), dz = -Math.cos(th); for (let i = 0; i < body.pos.length / 3; i++) { const p = at(body, i); if (Math.abs(p.y - y) > .022) continue; if (skip.test(SKIN[domB(body.w[i])])) continue; const pr = p.x * dx + p.z * dz, pp = Math.abs(-p.x * dz + p.z * dx); if (pp < .03 && pr > r) r = pr; } return r; };
  for (let j = 0; j <= rings; j++) { const y = y0 + (y1 - y0) * j / rings, row = []; for (let k = 0; k <= segs; k++) row.push(R(y, k / segs * Math.PI * 2)); for (let pass = 0; pass < 3; pass++) for (let k = 0; k <= segs; k++) row[k] = Math.max(row[k], (row[(k + segs - 1) % segs] + row[k] * 2 + row[(k + 1) % segs]) / 4);
    for (let k = 0; k <= segs; k++) { const th = k / segs * Math.PI * 2, r = row[k] + margin(y, th); const p = V(Math.sin(th) * r, y, -Math.cos(th) * r); pos.push(p.x, p.y, p.z); w.push(wOf(p)); } }
  for (let j = 0; j < rings; j++) for (let k = 0; k < segs; k++) { const a = j * (segs + 1) + k, b = a + 1, c = a + segs + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const pt = { name, pos: Float32Array.from(pos), idx, w, col: w.map(() => [1, 1, 1]), mat: w.map(() => mat) }; pt.nrm = normals(pt.pos, pt.idx); return pt; }
// a cuff round a limb between two points along a bone, its outline taken from the limb
function cuff(body, side, a, b, t0, t1, rings, segs, margin, name, mat, keepB) { const A = B[side + a], Bp = B[side + b], ax = Bp.clone().sub(A), L = ax.length(); ax.normalize(); const u = (Math.abs(ax.y) > .9 ? V(0, 0, 1) : V(0, 1, 0)).cross(ax).normalize(), v = ax.clone().cross(u);
  const pts = []; for (let i = 0; i < body.pos.length / 3; i++) { if (!keepB(SKIN[domB(body.w[i])], body.w[i]) || Math.sign(body.pos[i * 3]) !== Math.sign(A.x)) continue; const p = at(body, i).sub(A); pts.push([p.dot(ax) / L, p.dot(u), p.dot(v), i]); }
  const pos = [], w = [], idx = []; for (let j = 0; j <= rings; j++) { const t = t0 + (t1 - t0) * j / rings, row = [];
    for (let k = 0; k <= segs; k++) { const th = k / segs * Math.PI * 2, cu = Math.cos(th), cv = Math.sin(th); let r = 0, wi = -1; for (const q of pts) { if (Math.abs(q[0] - t) > .035) continue; const pr = q[1] * cu + q[2] * cv, pp = Math.abs(-q[1] * cv + q[2] * cu); if (pp < .02 && pr > r) { r = pr; wi = q[3]; } } row.push([r, wi]); }
    { const mx = Math.max(...row.map(e => e[0])) || .05; for (let k = 0; k <= segs; k++) if (row[k][0] < mx * .5) row[k][0] = mx * .85; }
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k <= segs; k++) row[k][0] = Math.max(row[k][0], (row[(k + segs - 1) % segs][0] + row[k][0] * 2 + row[(k + 1) % segs][0]) / 4);
    for (let k = 0; k <= segs; k++) { const th = k / segs * Math.PI * 2, r = row[k][0] + margin(t, th); const p = A.clone().addScaledVector(ax, t * L).addScaledVector(u, Math.cos(th) * r).addScaledVector(v, Math.sin(th) * r); pos.push(p.x, p.y, p.z); const wi = row[k][1] >= 0 ? row[k][1] : (row.find(e => e[1] >= 0) || [0, pts.reduce((b, q) => Math.abs(q[0] - t) < Math.abs(b[0] - t) ? q : b)[3]])[1]; w.push(body.w[wi].map(e => [...e])); } }
  for (let j = 0; j < rings; j++) for (let k = 0; k < segs; k++) { const a0 = j * (segs + 1) + k, b0 = a0 + 1, c0 = a0 + segs + 1, d0 = c0 + 1; idx.push(a0, b0, c0, b0, d0, c0); }
  // fill the dips between rings, so a long shaft has a smooth outline instead of steps
  if (rings > 3) { const S = segs + 1, rad = (j, k) => { const p = V(pos[(j * S + k) * 3], pos[(j * S + k) * 3 + 1], pos[(j * S + k) * 3 + 2]).sub(A); const t = p.dot(ax); return [p.addScaledVector(ax, -t), t]; };
    for (let pass = 0; pass < 3; pass++) for (let k = 0; k < S; k++) { const R = []; for (let j = 0; j <= rings; j++) R.push(rad(j, k)); for (let j = 1; j < rings; j++) { const r0 = R[j][0].length(), av = (R[j - 1][0].length() + r0 * 2 + R[j + 1][0].length()) / 4; if (av > r0) { const p = A.clone().addScaledVector(ax, R[j][1]).addScaledVector(R[j][0].clone().normalize(), av); pos[(j * S + k) * 3] = p.x; pos[(j * S + k) * 3 + 1] = p.y; pos[(j * S + k) * 3 + 2] = p.z; } } } }
  const pt = { name, pos: Float32Array.from(pos), idx, w, col: w.map(() => [1, 1, 1]), mat: w.map(() => mat) }; pt.nrm = normals(pt.pos, pt.idx); return pt; }
// a boot's foot: measured round the foot's own axis and smoothed, so it is one rounded shape over the toes, on a flat sole
function last(pt) { for (const sd of ['Left', 'Right']) { const an = B[sd + 'Foot'], tip = V(an.x + (sd === 'Right' ? .012 : -.012), .03, an.z - B[sd + 'FootLen'] * 1.08), ax = tip.clone().sub(an), L = ax.length(); ax.normalize(); const up = V(0, 1, 0).addScaledVector(ax, -ax.y).normalize(), rt = ax.clone().cross(up);
    const NU = 18, NT = 24, grid = Array.from({ length: NU }, () => new Float32Array(NT)), mine = [];
    for (let i = 0; i < pt.pos.length / 3; i++) { const p = at(pt, i); if (Math.sign(p.x) !== (sd === 'Right' ? 1 : -1) || p.y > .14) continue; const q = p.clone().sub(an), u = q.dot(ax) / L; if (u < -.25) continue; const a = q.dot(up), b = q.dot(rt), r = Math.hypot(a, b), th = Math.atan2(b, a); const ui = Math.min(NU - 1, Math.max(0, Math.floor((u + .25) / 1.3 * NU))), ti = Math.floor((th + Math.PI) / (2 * Math.PI) * NT) % NT; grid[ui][ti] = Math.max(grid[ui][ti], r); mine.push([i, u, th, ui, ti]); }
    for (let pass = 0; pass < 4; pass++) for (let ui = 0; ui < NU; ui++) { const row = Float32Array.from(grid[ui]); for (let ti = 0; ti < NT; ti++) { const nb = [grid[ui][(ti + 1) % NT], grid[ui][(ti + NT - 1) % NT], grid[Math.max(0, ui - 1)][ti], grid[Math.min(NU - 1, ui + 1)][ti]]; row[ti] = Math.max(grid[ui][ti], (nb.reduce((s, v) => s + v, 0) + grid[ui][ti] * 2) / 6); } grid[ui] = row; }
    for (const [i, u, th, ui, ti] of mine) { const k = ss(.16, .1, pt.pos[i * 3 + 1]), r = grid[ui][ti] * 1.02; const p = at(pt, i), q = p.clone().sub(an), a = q.dot(up), b = q.dot(rt), r0 = Math.hypot(a, b) || 1; const np = p.clone().addScaledVector(up, a / r0 * (r - r0) * k).addScaledVector(rt, b / r0 * (r - r0) * k); if (np.y < .006) np.y = .006 - (.006 - np.y) * .15; for (let c = 0; c < 3; c++) pt.pos[i * 3 + c] = np.getComponent(c); } }
  pt.nrm = normals(pt.pos, pt.idx); }
// lay it over the skin: pushed out along the body's normals, then relaxed so it bridges the small dips the way cloth does
function lay(pt, thick, relax = 3, k = .5, free) { const n = pt.pos.length / 3; if (free) pt.p0 = []; for (let i = 0; i < n; i++) { const t = typeof thick === 'function' ? thick(at(pt, i), i) : thick; if (free) pt.p0.push([at(pt, i), nat(pt, i), t * .8]); for (let a = 0; a < 3; a++) pt.pos[i * 3 + a] += pt.nrm[i * 3 + a] * t; }
  if (relax) { const nb = neighbours(pt), { r } = rimSet(pt); for (let it = 0; it < relax; it++) { const np = Float32Array.from(pt.pos); for (let i = 0; i < n; i++) { if (r.has(i) || !nb[i].size) continue; const c = V(); for (const j of nb[i]) c.add(at(pt, j)); c.divideScalar(nb[i].size); const p = at(pt, i), d = c.sub(p), nn = nat(pt, i), out = d.dot(nn); if (out < 0 && !(free && free(p))) d.addScaledVector(nn, -out);
        if (free && pt.p0) { const q = p.clone().add(d.clone().multiplyScalar(k)), p0 = pt.p0[i], h = q.clone().sub(p0[0]).dot(p0[1]); if (h < p0[2]) d.addScaledVector(p0[1], (p0[2] - h) / k); } for (let a = 0; a < 3; a++) np[i * 3 + a] = pt.pos[i * 3 + a] + d.getComponent(a) * k; } pt.pos = np; } }
  pt.nrm = normals(pt.pos, pt.idx); return pt; }
// a hem: the open edge turned under, so the cloth shows its thickness
function hem(pt, depth, matIn) { const { edges } = rimSet(pt), n0 = pt.pos.length / 3, add = new Map(); const pos = Array.from(pt.pos), nrm = Array.from(pt.nrm);
  const vIn = v => { if (add.has(v)) return add.get(v); const k = pos.length / 3; add.set(v, k); for (let a = 0; a < 3; a++) { pos.push(pt.pos[v * 3 + a] - pt.nrm[v * 3 + a] * depth); nrm.push(pt.nrm[v * 3 + a]); } pt.w.push(pt.w[v].map(e => [...e])); pt.col.push(pt.col[v]); pt.mat.push(matIn ?? pt.mat[v]); if (pt.src) pt.src.push(pt.src[v]); return k; };
  // keep each edge's winding: the rim strip faces outward from the hole
  const dir = new Map(); for (let t = 0; t < pt.idx.length; t += 3) for (let k = 0; k < 3; k++) dir.set(pt.idx[t + k] + ',' + pt.idx[t + (k + 1) % 3], 1);
  for (const [a0, b0] of edges) { const [a, b] = dir.has(a0 + ',' + b0) ? [a0, b0] : [b0, a0]; const ai = vIn(a), bi = vIn(b); pt.idx.push(b, a, ai, b, ai, bi); }
  pt.pos = Float32Array.from(pos); pt.nrm = Float32Array.from(nrm); return pt; }
const wOf = (w, n) => { const e = w.find(e => e[0] === BI[n]); return e ? e[1] : 0; };
const along = (p, a, b) => { const ab = B[b].clone().sub(B[a]); return p.clone().sub(B[a]).dot(ab) / ab.lengthSq(); };
const sideOf = p => p.x > 0 ? 'Right' : 'Left';
export function cloth(body, addPart, MAT) {
  // skin under a garment is never seen: it is dropped (fewer triangles, and nothing pokes through when a joint bends)
  const covered = new Uint8Array(body.pos.length / 3), bnb = neighbours(body);
  const cover = (pt, rings = 2) => { if (!pt.src) return; const { r } = rimSet(pt); let edge = new Set([...r].map(i => pt.src[i])); for (let k = 0; k < rings; k++) { const nx = new Set(edge); for (const v of edge) for (const u of bnb[v]) nx.add(u); edge = nx; } for (const v of pt.src.slice(0, pt.src.length)) if (!edge.has(v)) covered[v] = 1; };
  // ---- the face: brows, lips, a shadow of stubble, deeper colour round the eyes and nostrils, painted into the skin colour
  const eyes = [V(-.0302, 1.6882, -.1307), V(.0302, 1.6882, -.1307)];
  const mouth = V(0, 1.615, -.161), noseB = V(0, 1.634, -.164), headC = B.Head.clone();
  const hairY = p => { const hc = headC, eY = eyes[0].y, f = ss(hc.z + .03, hc.z - .07, p.z), bkk = ss(hc.z - .01, hc.z + .09, p.z), ear = ss(.055, .075, Math.abs(p.x)) * (1 - f) * (1 - bkk); return eY + .058 * f - .062 * bkk + .03 * ear - .018 * (1 - f) * (1 - bkk) * (1 - ear); };
  const vn = (x, y, z) => { const h = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); }; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, f = t => t * t * (3 - 2 * t), U = f(u), Vv = f(v), W = f(w); let r = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += h(i + a, j + b, k + c) * (a ? U : 1 - U) * (b ? Vv : 1 - Vv) * (c ? W : 1 - W); return r; };
  for (let i = 0; i < body.pos.length / 3; i++) { const p = at(body, i); if (p.y < 1.5) continue; let c = [1, 1, 1]; const mul = (k, w) => { c = c.map((v, j) => v * (1 + (k[j] - 1) * w)); };
    const front = ss(headC.z + .01, headC.z - .05, p.z);
    for (const e of eyes) { const dx = p.x - e.x, dy = p.y - (e.y + .021 + .006 * Math.cos(Math.min(1, Math.abs(dx) / .03) * 1.6) - .003 * Math.sign(dx * e.x)); const br = Math.exp(-(dx * dx) / (.018 ** 2) - (dy * dy) / (.0042 ** 2)) * front * ss(.034, .022, Math.abs(dx)); mul([.58, .47, .4], Math.min(1, br) * .9);
      const er = Math.hypot(p.x - e.x, (p.y - e.y) * 1.3, (p.z - e.z) * .6); mul([.8, .72, .72], ss(.03, .014, er) * .6); }
    { const dx = p.x / .026, dy = (p.y - mouth.y) / (p.y > mouth.y ? .0075 : .0105), lr = dx * dx + dy * dy; mul([.82, .58, .55], ss(1.15, .6, lr) * front); }
    { const st = front * ss(noseB.y - .004, noseB.y - .016, p.y) * ss(1.5, 1.6, Math.hypot(p.x / .026, (p.y - mouth.y) / .011) + .5) * ss(.085, .055, Math.abs(p.x)) * ss(1.52, 1.56, p.y); mul([.72, .69, .68], st * .8);
      const ms = front * ss(.03, .01, Math.abs(p.x)) * ss(noseB.y + .002, noseB.y - .004, p.y) * ss(mouth.y + .002, mouth.y + .008, p.y); mul([.74, .7, .7], ms * .7); }
    { const nr = Math.hypot(Math.abs(p.x) - .009, (p.y - noseB.y - .004) * 1.5, p.z - noseB.z); mul([.55, .4, .38], ss(.008, .002, nr)); }
    // short dark hair at the hairline, where the hood lets it show
    { const hy = hairY(p), hb = ss(hy - .016, hy + .002, p.y) * (SKIN[domB(body.w[i])] === 'Head' ? 1 : 0); mul([.3, .24, .21], hb * .85); } /* the scalp darkens toward the hairline with short regrowth, so the hair edge fades into the skin instead of a hard line */
    body.col[i] = c; }
  // ---- tunic body: chest, back and short sleeves, down over the hips
  const sleeve = (p, w) => { const s = sideOf(p); return wOf(w, s + 'Arm') + wOf(w, s + 'Shoulder') > .3 ? along(p, s + 'Arm', s + 'ForeArm') < .62 : true; };
  const torsoKeep = (p, w) => { const d = SKIN[domB(w)]; if (/Hand|ForeArm|Leg|Foot|Toe|Head/.test(d) && !/UpLeg/.test(d)) return false; if (/UpLeg/.test(d) && p.y < .9) return false; if (p.y < .84) return false; if ((d === 'Neck' || d === 'Spine2') && p.y > 1.495 && Math.abs(p.x) < .14) return false; return sleeve(p, w); };
  const tunic = lay(edgeSmooth(cut(body, torsoKeep, 'tunic', MAT.cloth)), p => .0075 + .003 * ss(1.15, 1.32, p.y) * ss(.02, -.08, p.z) + .004 * ss(1.0, .9, p.y), 4, .45); cover(tunic); hem(tunic, .006, MAT.lining); addPart(tunic);
  // ---- trousers
  const legs = lay(edgeSmooth(cut(body, (p, w) => { const d = SKIN[domB(w)]; return (/UpLeg|Leg$/.test(d) || (d === 'Hips' && p.y < 1.0)) && p.y > .2 && p.y < 1.0; }, 'trousers', MAT.trouser)), p => .008 + .006 * ss(.85, .6, p.y) * ss(.3, .45, p.y), 6, .5); cover(legs); hem(legs, .004); addPart(legs);
  // ---- boots: over the feet and up the calf, the toes smoothed into a single rounded front, a thicker sole
  const boots = lay(edgeSmooth(cut(body, (p, w) => { const d = SKIN[domB(w)]; return (/Foot|ToeBase/.test(d) || (/Leg$/.test(d) && p.y < .34)); }, 'boots', MAT.boot)), p => .009 + .006 * ss(.045, .0, p.y) + .004 * ss(.28, .34, p.y), 10, .55);
  cover(boots, 0);
  // the boots themselves: a shaft round the shin, and a foot measured round the foot's own axis, closed at the toe, on a flat sole with a heel
  for (const sd of ['Left', 'Right']) { const sg = sd === 'Right' ? 1 : -1;
    const sh = cuff(body, sd, 'Leg', 'Foot', .4, .97, 10, 32, (t, th) => .011 + .004 * ss(.85, .97, t), 'bootshaft' + sd, MAT.boot, d => /Leg$/.test(d)); hem(sh, .008); addPart(sh);
    // the foot is shaped from a boot last's own proportions, set on this foot's ankle, length and heading
    const an = B[sd + 'Foot'], Lf = B[sd + 'FootLen'] * 1.0, toeP = B[sd + 'ToeBase'], fwd = V(toeP.x - an.x, 0, toeP.z - an.z).normalize(), side = V(-fwd.z, 0, fwd.x), NU = 24, NT = 32, u0 = -.3, u1 = 1;
    const prof = (u, T) => { for (let k = 1; k < T.length; k++) if (u <= T[k][0]) { const [a, x] = T[k - 1], [b, y] = T[k], t = (u - a) / (b - a), e = t * t * (3 - 2 * t); return x + (y - x) * e; } return T[T.length - 1][1]; };
    const WID = [[-.3, .026], [-.2, .038], [0, .043], [.45, .049], [.72, .048], [.9, .042], [.98, .032], [1, .018]], TOP = [[-.3, .05], [-.2, .082], [0, .112], [.3, .088], [.6, .064], [.85, .055], [.97, .045], [1, .032]];
    const pos = [], w = [], idx = [];
    for (let ui = 0; ui <= NU; ui++) { const u = u0 + (u1 - u0) * ui / NU, c = V(an.x, 0, an.z).addScaledVector(fwd, u * Lf), hw = prof(u, WID), top = prof(u, TOP), sole = .008 + .012 * ss(.15, -.25, u), cy = (sole + top) / 2, hh = (top - sole) / 2;
      for (let ti = 0; ti <= NT; ti++) { const a = ti / NT * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), sx = Math.sign(ca) * Math.pow(Math.abs(ca), .75), sy = Math.sign(sa) * Math.pow(Math.abs(sa), .75); let y = cy + sy * hh; if (y < sole) y = sole; const p = c.clone().addScaledVector(side, sx * hw); p.y = Math.max(.004, y - (sa < 0 ? .0 : 0)); if (sa < -.3) p.y = Math.min(p.y, sole); pos.push(p.x, p.y, p.z);
        const toe = ss(.5, .78, u), W = [[BI[sd + 'Foot'], 1 - toe], [BI[sd + 'ToeBase'], toe]].filter(e => e[1] > .01); w.push(W); } }
    for (let ui = 0; ui < NU; ui++) for (let ti = 0; ti < NT; ti++) { const a = ui * (NT + 1) + ti, b = a + 1, c = a + NT + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    { const capF = pos.length / 3, cT = V(an.x, 0, an.z).addScaledVector(fwd, u1 * Lf + .004); pos.push(cT.x, .022, cT.z); w.push([[BI[sd + 'ToeBase'], 1]]); const capB = pos.length / 3, cB = V(an.x, 0, an.z).addScaledVector(fwd, u0 * Lf * 1.02); pos.push(cB.x, .03, cB.z); w.push([[BI[sd + 'Foot'], 1]]);
      for (let ti = 0; ti < NT; ti++) { idx.push(NU * (NT + 1) + ti, NU * (NT + 1) + ti + 1, capF); idx.push(ti + 1, ti, capB); } }
    const ft = { name: 'bootfoot' + sd, pos: Float32Array.from(pos), idx, w, col: w.map((_, i) => pos[i * 3 + 1] < .018 ? [.55, .55, .55] : [1, 1, 1]), mat: w.map(() => MAT.boot) }; ft.nrm = normals(ft.pos, ft.idx); addPart(ft); }
  for (const sd of ['Left', 'Right']) { const cf = cuff(body, sd, 'Leg', 'Foot', .4, .47, 3, 28, (t, th) => .019, 'bootcuff' + sd, MAT.boot, d => /Leg$/.test(d)); cf.col = cf.col.map(() => [1.6, 1.6, 1.6]); hem(cf, .008); addPart(cf);
    const st = cuff(body, sd, 'Leg', 'Foot', .8, .84, 2, 28, (t, th) => .0175, 'bootstrap' + sd, MAT.leather, d => /Leg$/.test(d)); hem(st, .005); addPart(st); }
  for (let i = 0; i < boots.pos.length / 3; i++) if (boots.pos[i * 3 + 1] < .004) boots.pos[i * 3 + 1] = .004 - (.004 - boots.pos[i * 3 + 1]) * .2;
  // ---- leather bracers from wrist to below the elbow
  for (const sd of ['Left', 'Right']) { const br = cuff(body, sd, 'ForeArm', 'Hand', .2, .98, 10, 28, (t, th) => .006 + .004 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .2) / .78))) + .0015 * ss(.9, .98, t), 'bracer' + sd, MAT.leather, (d, w) => /ForeArm|Hand$/.test(d)); br.col = br.col.map(() => [0, 1, 0]); hem(br, .005); addPart(br); }
  // ---- belt and a sash knot hanging at the left hip
  const hipW = p => [[BI.Hips, 1]];
  const belt = band(body, 1.062, .99, 3, 72, (y, th) => .034 + .002 * Math.cos(th), hipW, 'belt', MAT.leather); hem(belt, .012); addPart(belt);
  const sash = band(body, 1.095, 1.058, 3, 72, (y, th) => .027, hipW, 'sash', MAT.sash); hem(sash, .01); addPart(sash);
  // ---- the hood pushed back: a thick roll of cloth round the neck, gathered at the nape and lying folded down over the upper back, so the head and hair show
  { const C = V(0, 0, B.Neck.z + .004), S = 72, R = 14, D2 = Math.PI / 180, bk = th => ss(70 * D2, 160 * D2, Math.abs(th)), sd = th => Math.abs(Math.sin(th));
    const top = th => 1.552 + .02 * sd(th) * (1 - bk(th)) + .05 * bk(th), bot = th => 1.492 + .012 * sd(th) - .09 * bk(th);
    const cand = []; for (let i = 0; i < body.pos.length / 3; i++) { const p = at(body, i), d = SKIN[domB(body.w[i])]; if (p.y < 1.28 || p.y > 1.7 || /Arm|Hand|Head/.test(d)) continue; cand.push([p.y, Math.atan2(p.x - C.x, -(p.z - C.z)), Math.hypot(p.x - C.x, p.z - C.z)]); }
    const grid = []; for (let r = 0; r <= R; r++) { const row = []; for (let k = 0; k < S; k++) { const th = -Math.PI + k / S * Math.PI * 2, h = bot(th) + (top(th) - bot(th)) * r / R; let rad = 0; for (const [y, a, l] of cand) { if (Math.abs(y - h) > .016) continue; let da = Math.abs(a - th); if (da > Math.PI) da = 2 * Math.PI - da; if (da < 7 * D2 && l > rad) rad = l; } row.push(Math.min(rad || .07, .13 + .03 * bk(th))); } grid.push(row); }
    for (let r = 0; r <= R; r++) { const row = grid[r]; grid[r] = row.map((v, k) => { const a = [-3, -2, -1, 0, 1, 2, 3].map(o => row[(k + o + S) % S]).sort((x, y) => x - y); return a[3]; }); } /* a median round each ring drops single spikes (a jaw or ear caught in one sample) */
    for (let pass = 0; pass < 4; pass++) for (let r = 0; r <= R; r++) { const row = grid[r], up = grid[Math.min(R, r + 1)], dn = grid[Math.max(0, r - 1)]; const nr = row.map((v, k) => Math.max(v, (row[(k + 1) % S] + row[(k + S - 1) % S] + up[k] + dn[k] + v * 2) / 6)); grid[r] = nr; }
    if (process.env.DBGC) { for (const r of [R - 1, R]) console.log('ring', r, grid[r].map(v => v.toFixed(3)).join(' ')); }
    const wOfP = p => { const sdn = p.x > 0 ? 'Right' : 'Left', hk = ss(1.56, 1.63, p.y) * .25, sh = ss(.05, .12, Math.abs(p.x)) * (1 - hk), nk = (1 - hk) * (1 - sh); const W = [[BI.Head, hk * .5], [BI.Neck, hk * .5 + nk * .5], [BI[sdn + 'Shoulder'], sh * .6], [BI.Spine2, sh * .4 + nk * .5]].filter(e => e[1] > .01), t = W.reduce((s, e) => s + e[1], 0); return W.map(e => [e[0], e[1] / t]); };
    const pos = [], w = [], idx = [], mt = []; for (const inn of [0, 1]) for (let r = 0; r <= R; r++) for (let k = 0; k < S; k++) { const th = -Math.PI + k / S * Math.PI * 2, u = r / R, b = bk(th), roll = Math.sin(u * Math.PI);
      const hh0 = bot(th) + (top(th) - bot(th)) * u, t = .036 * ss(1.478, 1.452, hh0) + .014 + .016 * sd(th) * (1 - b) + .03 * b * (.55 + .45 * roll) + .012 * roll * (1 - b) + (.006 * Math.sin(th * 6 + u * 2.5) + .004 * Math.sin(th * 13 - u * 4)) * (.4 + .6 * b);
      const rad = grid[r][k % S] + t - inn * .008, h = bot(th) + (top(th) - bot(th)) * u + .006 * roll * (1 - b); const p = V(C.x + Math.sin(th) * rad, h, C.z - Math.cos(th) * rad); pos.push(p.x, p.y, p.z); w.push(wOfP(p)); mt.push(inn ? MAT.lining : MAT.cloth); }
    const NL = (R + 1) * S; for (let r = 0; r < R; r++) for (let k = 0; k < S; k++) { const a = r * S + k, b = r * S + (k + 1) % S, c = a + S, d = b + S; idx.push(a, c, b, b, c, d); idx.push(a + NL, b + NL, c + NL, b + NL, d + NL, c + NL); }
    for (const r of [0, R]) for (let k = 0; k < S; k++) { const a = r * S + k, b = r * S + (k + 1) % S; if (r) idx.push(a, b, a + NL, b, b + NL, a + NL); else idx.push(a, a + NL, b, b, a + NL, b + NL); } /* the two layers joined along the top and bottom edges, so the cloth has thickness */
    const cowl = { name: 'cowl', pos: Float32Array.from(pos), idx, w, col: w.map(() => [1, 1, 1]), mat: mt }; cowl.nrm = normals(cowl.pos, cowl.idx); addPart(cowl);
    for (let i = 0; i < body.pos.length / 3; i++) { const p = at(body, i), d = SKIN[domB(body.w[i])]; if (/Arm|Hand|Head/.test(d) || p.y > 1.6) continue; const th = Math.atan2(p.x - C.x, -(p.z - C.z)); if (p.y > bot(th) + .01 && p.y < top(th) - .012 && Math.hypot(p.x - C.x, p.z - C.z) < .16) covered[i] = 1; } }
  // ---- hair: short and swept back, a shell over the scalp that thins to nothing at the hairline, with sideburns
  { const hc = headC;
    const hair = lay(edgeSmooth(cut(body, (p, w) => SKIN[domB(w)] === 'Head' && p.y > hairY(p) - .004, 'hair', MAT.hair), 4), p => { const k = ss(-.004, .035, p.y - hairY(p)), cl = vn(p.x * 70, p.y * 70, p.z * 45) - .5, rid = Math.sin(p.x * 560 + Math.sin(p.z * 38) * 3 + p.y * 90) * .5; return .0012 + k * (.006 + .013 * ss(hc.y + .03, hc.y + .11, p.y) * ss(hc.z + .06, hc.z - .03, p.z) + .0045 * cl + .0011 * rid); }, 2, .4);
    hair.col = hair.col.map((c, i) => { const p = at(hair, i); return [ss(-.004, .03, p.y - hairY(p)), 1, 1]; }); addPart(hair); } /* short hair grows in uneven clumps with fine ridges along the strands, and thins out at the hairline */
  // ---- skirt: a tube from the belt to above the knee, split at the sides, lined inside
  { const rings = 8, segs = 64, y0 = 1.02, y1 = .64, pos = [], w = [], col = [], mat = [], idx = [], gap = .07;
    const R = (y, th) => { let r = 0; const dx = Math.sin(th), dz = -Math.cos(th); for (let i = 0; i < body.pos.length / 3; i++) { const p = at(body, i); if (Math.abs(p.y - y) > .03) continue; const dn = SKIN[domB(body.w[i])]; if (/Hand|Arm/.test(dn)) continue; const pr = p.x * dx + (p.z - .0) * dz, pp = Math.abs(-p.x * dz + p.z * dx); if (pp < .05 && pr > r) r = pr; } return r; };
    const ring = []; for (let j = 0; j <= rings; j++) { const y = y0 + (y1 - y0) * j / rings, row = []; for (let k = 0; k <= segs; k++) row.push(R(y, k / segs * Math.PI * 2)); ring.push(row); }
    for (let j = 1; j <= rings; j++) for (let k = 0; k <= segs; k++) ring[j][k] = Math.max(ring[j][k], ring[j - 1][k] * .985); // it hangs, never pulls in round the thighs
    const fg = .035, panels = [[-Math.PI / 2 + gap, -fg], [fg, Math.PI / 2 - gap], [Math.PI / 2 + gap, Math.PI - fg * .5], [Math.PI + fg * .5, Math.PI * 1.5 - gap]];
    for (const [a0, a1] of panels) for (const inner of [0, 1]) { const base = pos.length / 3, cols = 12;
      for (let j = 0; j <= rings; j++) for (let k = 0; k <= cols; k++) { const th = a0 + (a1 - a0) * k / cols, u = ((th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), rr = ring[j][Math.round(u / (Math.PI * 2) * segs)], t = j / rings; const r = rr + .02 + .035 * t * t - (inner ? .004 : 0) + .004 * Math.sin(th * 9 + t * 2) * t; const y = y0 + (y1 - y0) * t;
        const p = V(Math.sin(th) * r, y, -Math.cos(th) * r); pos.push(p.x, p.y, p.z); const lg = ss(.98, .62, y) * .9, s = ss(-.07, .07, p.x); const W = [[BI.Hips, 1 - lg], [BI.RightUpLeg, lg * s], [BI.LeftUpLeg, lg * (1 - s)]].filter(e => e[1] > .001); w.push(W); col.push([1, 1, 1]); mat.push(inner ? MAT.lining : MAT.cloth); }
      for (let j = 0; j < rings; j++) for (let k = 0; k < cols; k++) { const a = base + j * (cols + 1) + k, b = a + 1, c = a + cols + 1, d = c + 1; if (inner) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } }
    const skirt = { name: 'skirt', pos: Float32Array.from(pos), idx, w, col, mat }; skirt.nrm = normals(skirt.pos, skirt.idx); addPart(skirt); }
  // ---- armour: a dark steel breastplate and backplate in two overlapping plates, shoulder guards built from a domed cap and lames
  // stepping down the arm (the left one longer), and short faulds over the skirt. The steel carries the glowing ember veins (col.r marks where).
  const plateCol = () => [1, 0, 0];
  const torsoOnly = (p, w) => { const d = SKIN[domB(w)]; if (/Arm|Hand|Head|Leg|Foot|Toe/.test(d) && !/UpLeg/.test(d)) return false; return Math.abs(p.x) < .165; };
  const ridge = p => .006 * Math.exp(-(p.x * p.x) / .0006) * ss(-.02, -.08, p.z);
  const brU = lay(edgeSmooth(cut(body, (p, w) => torsoOnly(p, w) && p.y > 1.235 && p.y < 1.465, 'breastplate', MAT.plate, [1, 0, 0])), p => .031 + ridge(p) + .004 * ss(1.3, 1.4, p.y) * ss(-.03, -.1, p.z), 10, .5); hem(brU, .012); addPart(brU);
  const brL = lay(edgeSmooth(cut(body, (p, w) => torsoOnly(p, w) && p.y > 1.09 && p.y < 1.275, 'plackart', MAT.plate, [.8, 0, 0])), p => .025 + ridge(p) * .8, 10, .5); hem(brL, .01); addPart(brL);
  for (const sd of ['Left', 'Right']) { const sg = sd === 'Right' ? 1 : -1, S0 = B[sd + 'Arm'].clone().add(V(sg * -.03, -.06, 0)), ax = V(sg * .55, 1, 0).normalize();
    const bands = sd === 'Left' ? [[0, .62, .041], [.56, .9, .036], [.84, 1.16, .031], [1.1, 1.4, .027]] : [[0, .62, .036], [.56, .9, .031], [.84, 1.12, .027]];
    bands.forEach(([a0, a1, off], k) => { const pl = lay(edgeSmooth(cut(body, (p, w) => { if (Math.abs(p.x) < .1 || Math.sign(p.x) !== sg || /Neck|Head/.test(SKIN[domB(w)])) return false; const d = p.clone().sub(S0); if (d.length() > .24) return false; const th = Math.acos(Math.max(-1, Math.min(1, d.normalize().dot(ax)))); return th >= a0 && th < a1; }, 'pauldron' + sd + k, MAT.plate, [k === 0 ? .9 : .5, 0, 0]), 14), p => off + .004 * Math.cos(Math.min(1.5, p.clone().sub(S0).length() * 9)), 8, .5); hem(pl, .009); addPart(pl); }); }
  { const arc = (y0, y1, m, name, a0, a1) => { const pt = band(body, y0, y1, 2, 72, (y, th) => m + .004 * Math.cos(th * 2), p => [[BI.Hips, 1]], name, MAT.plate); const keep = []; for (let t = 0; t < pt.idx.length; t += 3) { const c = [0, 1, 2].map(k => at(pt, pt.idx[t + k])); const th = Math.atan2(c[0].x, -c[0].z); const ok = a => th > a[0] && th < a[1]; if ([a0, a1].some(ok)) keep.push(pt.idx[t], pt.idx[t + 1], pt.idx[t + 2]); } pt.idx = keep; pt.col = pt.col.map(() => [.6, 0, 0]); pt.nrm = normals(pt.pos, pt.idx); hem(pt, .008); addPart(pt); };
    arc(.998, .935, .05, 'fauld0', [-1.15, 1.15], [2.05, 4.23]); arc(.948, .885, .058, 'fauld1', [-1.05, 1.05], [2.15, 4.13]); }
  // ---- buckle: a rounded bronze plate at the front of the belt
  { const g = new T.SphereGeometry(.026, 18, 12).scale(1.15, .8, .32); const q = g.attributes.position, pos = [], idx = Array.from(g.index.array); for (let i = 0; i < q.count; i++) pos.push(q.getX(i), q.getY(i) + 1.01, q.getZ(i) - .125 - .0); const n = q.count;
    let zf = 9; for (let i = 0; i < body.pos.length / 3; i++) { const p = at(body, i); if (Math.abs(p.x) < .02 && Math.abs(p.y - 1.01) < .01) zf = Math.min(zf, p.z); } for (let i = 0; i < n; i++) pos[i * 3 + 2] += zf - .02 + .125;
    const bk = { name: 'buckle', pos: Float32Array.from(pos), idx, w: Array.from({ length: n }, () => [[BI.Hips, 1]]), col: Array.from({ length: n }, () => [1, 1, 1]), mat: Array.from({ length: n }, () => MAT.bronze) }; bk.nrm = normals(bk.pos, bk.idx); addPart(bk); }
  { const keep = []; for (let t = 0; t < body.idx.length; t += 3) { const a = body.idx[t], b = body.idx[t + 1], c = body.idx[t + 2]; if (covered[a] && covered[b] && covered[c]) continue; keep.push(a, b, c); } console.log('skin triangles kept', keep.length / 3, 'of', body.idx.length / 3); body.idx = keep; }
}
