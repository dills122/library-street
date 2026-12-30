import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Roof, ROUND, SPOTS } from '../roof.js'
import { SIZE } from '../streets.js'
const D = JSON.parse(readFileSync(new URL('../data/roof.json', import.meta.url))), CYCLE = 2 * SPOTS.length * ROUND
const full = () => { const r = new Roof(D); r.hourAt = () => 17; r.share = () => 9; return r }          // every car comes
const flat = (p) => { const x = p.x - D.o[0], y = p.y - D.o[1]; return [x * D.t[0] + y * D.t[1], x * D.n[0] + y * D.n[1]] }
/** the four corners of a car, a little wider than it is, in metres along the building and out from it */
const corners = (c, more = 0) => { const [l, w] = SIZE[c.kind], a = l / 2 + more, b = w / 2 + more, cs = Math.cos(c.d), sn = Math.sin(c.d); return [[a, b], [a, -b], [-a, -b], [-a, b]].map(([f, s]) => flat({ x: c.x + f * cs - s * sn, y: c.y + f * sn + s * cs })) }
const box = (u0, u1, w0, w1) => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]]
const apart = (A, B) => { let best = -1e9; for (const P of [A, B]) for (let i = 0; i < 4; i++) { const [a, b] = [P[i], P[(i + 1) % 4]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], on = (Q) => Q.map((q) => q[0] * n[0] + q[1] * n[1]), [x, y] = [on(A), on(B)]; best = Math.max(best, Math.min(...x) - Math.max(...y), Math.min(...y) - Math.max(...x)) } return best }
const parked = D.parked.map(([u, w, kind]) => { const [l, b] = SIZE[kind]; return box(u - b / 2, u + b / 2, w - l / 2, w + l / 2) }), walls = D.walls.map((w) => box(...w)), lamps = D.lamps.map(([u, w]) => box(u - .1, u + .1, w - .1, w + .1))

test('everybody parks where the picture shows an empty space', () => { for (const s of SPOTS) assert.ok(D.free.some(([u, w]) => Math.hypot(u - s.u, w - s.w) < .6), `${s.u} ${s.w}`) })
test('no car touches a parked one, a wall, a lamp or another', () => {
  const r = full(); let least = 9, where
  for (let t = 0; t < CYCLE; t += .2) { const cars = r.at(t).cars, at = cars.map((c) => corners(c)); at.forEach((q, i) => { if (cars[i].z < -1) return; for (const o of [...parked, ...walls, ...lamps, ...at.filter((_, j) => j > i)]) { const g = apart(q, o); if (g < least) { least = g; where = `${t.toFixed(1)} s, ${cars[i].id}, at ${flat(cars[i]).map((v) => v.toFixed(1))}, near ${o[0].map((v) => v.toFixed(1))}` } } }) }
  assert.ok(least > .1, `${least.toFixed(2)} m: ${where}`)
})
test('cars and people move without jumps, and come and go out of sight', () => {
  const r = full(), h = .1; let was = new Map(), seen = 0
  for (let t = 0; t < CYCLE; t += h) { const { cars, folk } = r.at(t), now = new Map([...cars, ...folk].map((c) => [c.id, c])); for (const [id, c] of now) { const p = was.get(id); if (!p) { if (t) { seen++; assert.ok(c.kind ? c.z < -1.8 : c.fade < .2, `${id} is suddenly there at ${t}`) } continue }
    const far = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z), turn = Math.abs(Math.atan2(Math.sin(c.d - p.d), Math.cos(c.d - p.d))); assert.ok(far < .5, `${id} jumps ${far.toFixed(2)} m at ${t.toFixed(1)}`); assert.ok(turn < (c.kind ? .12 : .5), `${id} spins ${turn.toFixed(2)} at ${t.toFixed(1)}`) }
    for (const [id, p] of was) if (!now.has(id)) assert.ok(p.kind ? p.z < -1.8 : p.fade < .2, `${id} is suddenly gone at ${t}`)
    was = now }
  assert.ok(seen > 2 * SPOTS.length)
})
test('nobody walks through a car, a wall or a lamp', () => {
  const r = full(); for (let t = 0; t < CYCLE; t += .2) { const { cars, folk } = r.at(t), all = [...cars.map((c) => corners(c)), ...parked, ...walls, ...lamps]; for (const p of folk) { if (p.at !== 'way') continue; const [u, w] = flat(p), me = box(u - .15, u + .15, w - .15, w + .15); for (const o of all) assert.ok(apart(me, o) > 0, `${p.id} at ${t.toFixed(1)}: ${u.toFixed(1)} ${w.toFixed(1)}`) } }
})
test('one car moves at a time, and only with its driver in it', () => {
  const r = full(), rolls = (t) => { const a = r.at(t).cars, b = new Map(r.at(t + .1).cars.map((c) => [c.id, c])); return a.filter((c) => { const q = b.get(c.id); return q && Math.hypot(q.x - c.x, q.y - c.y) > .01 }) }
  for (let t = 0; t < CYCLE; t += .5) { const on = rolls(t); assert.ok(on.length < 2, `${on.map((c) => c.id)} at ${t}`); if (on.length) assert.deepEqual(r.at(t).folk, [], `somebody is on foot at ${t} while a car moves`) }
})
test('whoever arrives gets out, and somebody gets in before a car leaves', () => { const r = full(); for (let k = 0; k < 2 * SPOTS.length; k++) { let feet = 0; for (let t = k * ROUND; t < (k + 1) * ROUND; t += .5) feet += r.at(t).folk.length > 0; assert.ok(feet > 5, `round ${k}`) } })
test('any moment can be asked for on its own', () => { const a = full(), b = full(); for (const t of [905.3, 12.1, -4000.7, 5057, 300]) { a.at(t + 3000); assert.deepEqual(a.at(t), b.at(t)) } })
test('it is quieter before dawn', () => { const r = new Roof(D), many = (h) => { r.hourAt = () => h; let n = 0; for (let t = 0; t < 40 * CYCLE; t += ROUND) n += r.at(t).cars.length; return n }; const [night, day] = [many(4), many(17)]; assert.ok(night < day * .35, `${night} ${day}`); assert.ok(night > 0) })
