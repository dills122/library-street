import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Inside, BAYS, MORE, SLOT } from '../inside.js'
import { Traffic } from '../traffic.js'
import { Roof } from '../roof.js'
import { CYCLE, SIZE } from '../streets.js'
const J = (f) => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), D = J('inside.json'), FROM = 3000 * SLOT, LONG = BAYS.length * SLOT
const made = (hour = 17.3, more = {}) => { const traffic = new Traffic(), roof = new Roof(J('roof.json')), I = new Inside(D, traffic, roof); traffic.hourAt = roof.hourAt = () => hour; Object.assign(traffic, more); return I }
const flat = (c) => { const { o, t, n } = D[c.wing], x = c.x - o[0], y = c.y - o[1]; return [x * t[0] + y * t[1], x * n[0] + y * n[1]] }
const corners = (c) => { const [l, w] = SIZE[c.kind], cs = Math.cos(c.d), sn = Math.sin(c.d); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([f, s]) => flat({ ...c, x: c.x + f * l / 2 * cs - s * w / 2 * sn, y: c.y + f * l / 2 * sn + s * w / 2 * cs })) }
const box = (u0, u1, w0, w1) => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]]
const apart = (A, B) => { let best = -1e9; for (const P of [A, B]) for (let i = 0; i < 4; i++) { const [a, b] = [P[i], P[(i + 1) % 4]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], on = (Q) => Q.map((q) => q[0] * n[0] + q[1] * n[1]), [x, y] = [on(A), on(B)]; best = Math.max(best, Math.min(...x) - Math.max(...y), Math.min(...y) - Math.max(...x)) } return best }
/** out of sight from the terrace: too far in, behind the wall of the back wing, or past its right end */
const unseen = (c) => corners(c).every(([u, w]) => c.wing === 'front' ? w < -12.3 : u > 55.5 || w < -12.1 && u > 7)
// an hour and more of the afternoon, five moments a second, seen once and used by every test below
const I = made(), film = Array.from({ length: LONG * 5 }, (_, i) => { const t = FROM + i / 5; return { t, cars: I.at(t) } })

// from the terrace, through both faces of the front wall: how much of a car standing there shows in the windows. The red wing behind has no such list; its spaces were looked at in pictures
const shows = ({ k, u }) => { const { o, t, n, windows } = D.front, e = J('summer-view/plate.json').eye, x = e[0] - o[0], y = e[1] - o[1], E = [x * t[0] + y * t[1], x * n[0] + y * n[1], e[2]]; let seen = 0, all = 0
  for (let a = -.8; a <= .81; a += .2) for (let b = -2.2; b <= 2.21; b += .4) { const p = [u + a, -3.9 + b, D.base + k * D.floor + (Math.abs(b) < 1.3 ? 1.4 : .8)]; all++; if ([0, -.95].every((w) => { const s = (E[1] - w) / (E[1] - p[1]), U = E[0] + (p[0] - E[0]) * s, Z = E[2] + (p[2] - E[2]) * s; return windows.some(([u0, u1, z0, z1]) => U > u0 && U < u1 && Z > z0 && Z < z1) })) seen++ }
  return seen / all }
test('every space at the front can be seen from the terrace', () => { for (const b of [...BAYS, ...MORE]) if (b.wing === 'front') assert.ok(shows(b) > .35, `floor ${b.k}, ${b.u}: ${(100 * shows(b)).toFixed(0)}% of a car there shows`) })
test('everybody parks where the picture shows an empty space', () => { const all = [...BAYS, ...MORE]; assert.equal(new Set(all.map((b) => `${b.wing} ${b.k} ${b.u}`)).size, all.length); for (const b of all) { assert.ok((b.u - 3.4) / 2.75 % 1 < .02 || (b.u - 3.4) / 2.75 % 1 > .98, `${b.u} is on a line`); for (const [k, u] of D[b.wing].parked) assert.ok(k !== b.k || Math.abs(u - b.u) > 1.4, `${b.wing} ${b.k} ${b.u} is taken`) } })
const touch = (moments) => { let least = 9, where; for (const { t, cars } of moments) cars.forEach((c, i) => { if (unseen(c)) return; const me = corners(c), W = D[c.wing]
    for (const [o, what] of [...W.parked.filter(([k]) => k === c.k).map(([, u, w, kind]) => { const [l, b] = SIZE[kind]; return [box(u - b / 2, u + b / 2, w - l / 2, w + l / 2), 'parked'] }), ...W.walls.map((w) => [box(...w), 'wall']), ...cars.filter((o, j) => j > i && o.k === c.k && o.wing === c.wing).map((o) => [corners(o), o.id])]) { const g = apart(me, o); if (g < least) { least = g; where = `${(t - FROM).toFixed(1)} s, ${c.id}, ${c.wing} floor ${c.k}, at ${flat(c).map((v) => v.toFixed(1))}, near ${what} ${o[0].map((v) => v.toFixed(1))}` } } })
  assert.ok(least > .1, `${least.toFixed(2)} m: ${where}`) }
test('no car inside touches a parked one, a wall, a column or another', () => touch(film))
test('nor on a long day, dry or with the roof shut by snow', () => { const moments = function* (I) { for (let t = FROM; t < FROM + 6 * 3600; t += 1) { const cars = I.at(t).filter((c, _, all) => c.v > 0 || all.some((o) => o.v > 0 && o.k === c.k && o.wing === c.wing)); if (cars.length > 1) yield { t, cars } } }; touch(moments(made())); const I = made(17.3, { shut: () => true }); I.roof.winter = true; I.roof.open = () => false; touch(moments(I)) })
test('while the roof is shut twice as many park inside', () => { const count = (I) => { let n = 0; for (let k = 6000; k < 6060; k++) n += !!I.traffic.turns(k); return n }, [dry, snow] = [count(made()), count(made(17.3, { shut: () => true }))]; assert.ok(dry > 20 && dry <= 30, `${dry}`); assert.ok(snow > 45, `${snow}`) })
test('cars come and go out of sight, and never jump in between', () => {
  let was = new Map(), came = 0; for (const { t, cars } of film) { const now = new Map(cars.map((c) => [c.id, c])); for (const [id, c] of now) { const p = was.get(id); if (!p || p.k !== c.k) { if (t > FROM) { came++; assert.ok(unseen(c), `${id} is suddenly on floor ${c.k} at ${(t - FROM).toFixed(1)}, ${flat(c)}`); if (p) assert.ok(unseen(p), `${id} is suddenly gone from floor ${p.k}`) } continue }
    assert.ok(Math.hypot(c.x - p.x, c.y - p.y) < 1.1, `${id} jumps at ${(t - FROM).toFixed(1)}`); assert.ok(Math.abs(Math.atan2(Math.sin(c.d - p.d), Math.cos(c.d - p.d))) < .3, `${id} spins at ${(t - FROM).toFixed(1)}`) }
    for (const [id, p] of was) if (!now.has(id)) assert.ok(unseen(p), `${id} is suddenly gone at ${(t - FROM).toFixed(1)}, ${p.wing} ${p.k} ${flat(p)}`); was = now }
  assert.ok(came > 60, `${came}`)
})
test('a car that turns in from Gratiot works its way up floor by floor and parks on one of them', () => {
  let seen = 0; for (let m = 3000; m < 3000 + BAYS.length; m++) { const e = I.traffic.turns(2 * m); if (!e) continue; const bay = BAYS[m % BAYS.length], ks = [], last = I.traffic.at(e.at - 3).find((c) => c.id === e.id); assert.equal(last?.way, 'gratiot garage'); assert.equal(I.traffic.at(e.at + 1).find((c) => c.id === e.id), undefined)
    let c, first; for (let t = e.at; t < e.at + 330; t += .5) { c = I.at(t).find((q) => q.id === 'in-' + e.id); if (c) { first ??= t; assert.equal(c.kind, last.kind); assert.equal(c.color, last.color); if (ks.at(-1) !== c.k) ks.push(c.k) } }
    assert.deepEqual(ks, Array.from({ length: bay.k + 1 }, (_, k) => k).filter((k) => bay.wing === 'front' || k >= 5)); assert.ok(first - e.at > 6 && first - e.at < (bay.wing === 'front' ? 45 : 150), `${first - e.at} s until it shows`); const [u, w] = flat(c); assert.ok(Math.abs(u - bay.u) < .1 && Math.abs(w + 3.9) < .3, `${u} ${w}`); assert.equal(c.v, 0); assert.equal(c.on, 0); seen++ }
  assert.ok(seen >= 6, `${seen} of ${BAYS.length}`)
})
test('whoever parks on the roof has come up through every floor', () => {
  const by = new Map(); for (const { t, cars } of film) for (const c of cars) if (c.id.startsWith('roof')) { const q = by.get(c.id) ?? by.set(c.id, []).get(c.id); if (q.at(-1)?.k !== c.k) q.push({ k: c.k, t, c }) }
  let whole = 0; for (const [id, q] of by) if (q[0].k === 0 && q.at(-1).k === 7) { whole++; assert.deepEqual(q.map((v) => v.k), [0, 1, 2, 3, 4, 5, 6, 7]); let up; for (let t = q[7].t; !up && t < q[7].t + 60; t += .5) up = I.roof.at(t).cars.find((c) => c.id === id); assert.ok(up, `${id} never reaches the roof`); assert.equal(up.kind, q[0].c.kind); assert.equal(up.color, q[0].c.color) }
  assert.ok(whole > 4, `${whole}`)
})
test('somebody drives in there every so often, but not all the time', () => { let on = 0; for (const { cars } of film) on += cars.some((c) => c.v > .1 && !unseen(c)); const k = on / film.length; assert.ok(k > .25 && k < .85, `${k}`) })
test('any moment can be asked for on its own', () => { const other = made(); for (const i of [8900, 20, 6543, 4321, film.length - 5]) assert.deepEqual(other.at(film[i].t), film[i].cars) })
test('it is quieter before dawn', () => { const many = (h) => { const q = made(h); let n = 0; for (let t = FROM; t < FROM + 3 * LONG; t += 20) n += q.at(t).filter((c) => c.v > .1).length; return n }; const [night, day] = [many(4), many(17)]; assert.ok(night < day * .5, `${night} ${day}`) })
test('its light lies in the light map where nobody walks', () => { const { light: L, base, floor } = D, H = J('light.json'); for (const { cars } of film.slice(0, 4000)) for (const c of cars) { const [x, y] = c.light; assert.ok(x >= L.x - 1e-6 && x <= L.x + L.n - 1 && y >= L.y && y <= L.y + L.rows.length - 1, `${x} ${y}`); assert.ok(Math.abs(c.z - base - c.k * floor) < 1e-6); const [wing, k] = L.rows[Math.round(y - L.y)]; assert.equal(wing, c.wing); assert.equal(k, c.k) } assert.ok(L.x >= H.x0 && L.y >= H.y0) })
test('somebody can be watched backing out of a space, dry or with the roof shut', () => { for (const more of [{}, { shut: () => true }]) { const I = made(17.5, more); for (let t = FROM; t < FROM + 3 * 3600; t += 617) { const v = I.leaving(t), near = (c) => Math.hypot(c.x - v.at[0], c.y - v.at[1]) < 4 && Math.abs(c.z - v.at[2]) < 2
  assert.ok(v.t >= t - 2 && v.t < t + 15 * 60, `${v.t - t}`); assert.equal(I.leaving(v.t).t, v.t, 'asked again, the same car'); const [stood, went] = [I.at(v.t).find(near), I.at(v.t + 8).find(near)]; assert.ok(stood && !stood.v && stood.wing === 'front', 'it stands there first'); assert.ok(![...BAYS, ...MORE].some((b) => b.slim && b.wing === 'front' && b.k === stood.k && Math.abs(b.u - flat(stood)[0]) < 1), 'in a window one can look into'); assert.ok(went && went.id === stood.id && went.v > 0, 'and moves off') } } })
