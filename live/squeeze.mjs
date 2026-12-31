// Squeezes the number files the page downloads (.bin → .bin.gz, less than half the size) and checks that each comes back the same.   node squeeze.mjs   after anything in data/ was made again
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { gzipSync, gunzipSync } from 'node:zlib'; import { pack, unpack } from './shapes.js'
const D = new URL('data/', import.meta.url); let before = 0, after = 0
for (const at of ['', 'winter/', 'spring/', 'autumn/']) if (existsSync(new URL(at || '.', D))) for (const f of readdirSync(new URL(at || '.', D))) if (/^(light-|shade-trees|cars|sky).*\.bin$/.test(f)) { const from = new URL(at + f, D), a = readFileSync(from), b = gzipSync(a, { level: 9 }); if (!gunzipSync(b).equals(a)) throw new Error(at + f + ' does not come back the same'); writeFileSync(new URL(at + f + '.gz', D), b); before += a.length; after += b.length }
// points and triangles of what throws shadows, two lists from Blender, become one (shapes.js)
for (const at of ['', 'winter/', 'spring/', 'autumn/']) { const [v, i] = ['v', 'i'].map((k) => new URL(`${at}shade-${k}.bin`, D)); if (!existsSync(v) || !existsSync(i)) continue
  const V = new Float32Array(new Uint8Array(readFileSync(v)).buffer), I = new Uint32Array(new Uint8Array(readFileSync(i)).buffer), b = pack(V, I), back = unpack(b.buffer); if (back.i.length !== I.length || I.some((p, k) => [0, 1, 2].some((c) => !Object.is(V[p * 3 + c], back.v[back.i[k] * 3 + c])))) throw new Error(at + 'shapes.bin does not come back the same')
  const z = gzipSync(b, { level: 9 }); writeFileSync(new URL(at + 'shapes.bin.gz', D), z); before += V.byteLength + I.byteLength; after += z.length }
console.log((before / 1e6).toFixed(1) + ' MB →', (after / 1e6).toFixed(1) + ' MB')
