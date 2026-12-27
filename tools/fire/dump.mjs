// every file in full at 30 fps, for picking the parts to keep (writes public/fire/dbg.json, not shipped)
import fs from 'fs'; import { readBvh, retarget, ORDER } from './bvh.mjs';
const dir = process.argv[2], out = {}; for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.bvh')).sort()) { const b = readBvh(dir + '/' + f), step = Math.round(1 / 30 / b.dt), cache = {}, fr = [];
  for (let i = 1; i < b.frames; i += step) { const r = retarget(b, i, cache); fr.push([...r.hip.toArray().map(v => +v.toFixed(3)), ...ORDER.flatMap(n => r.q[n].toArray().map(v => +v.toFixed(4)))]); }
  out[f.replace('.bvh', '')] = fr; console.log(f, b.frames, b.dt.toFixed(4), fr.length); }
fs.writeFileSync(new URL('../../public/fire/dbg.json', import.meta.url).pathname, JSON.stringify({ order: ORDER, clips: out }));
