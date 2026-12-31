import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'
import { Day, sun } from '../day.js'
import { OPEN } from '../hours.js'
import { sunlit, fromKey } from '../clock.js'
const D = new URL('../data/', import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f, D))), Z = (f) => { const b = gunzipSync(readFileSync(new URL(f + '.gz', D))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const place = J('place.json'), day = new Day(J('sky.json'), Z('sky.bin'), place.rooms), at = (h, sky) => day.at(sunlit(h), ((h % 24) + 24) % 24, sky), of = (where, more = {}) => place.rooms.map((r, i) => [r, i + 1]).filter(([r]) => r.where === where && Object.entries(more).every(([k, v]) => r[k] === v)).map(([, i]) => i)

test('under snow the light comes from everywhere, and clearing up is gradual', () => {
  const noon = fromKey('2026-12-28') + 12.5, clear = at(noon), snow = at(noon, { grey: 1, snow: 1 }), sum = (v) => v.reduce((a, b) => a + b); assert.ok(sum(clear.sunlight) > 1); assert.ok(sum(snow.sunlight) < .02); assert.ok(snow.fog[3] < clear.fog[3]); assert.equal(snow.snow, 1); assert.equal(clear.snow, 0)
  let last = clear; for (let k = 0; k <= 1; k += .02) { const d = at(noon, { grey: k, snow: 0 }); assert.ok(Math.abs(d.mood - last.mood) < .06 && Math.abs(sum(d.sunlight) - sum(last.sunlight)) < .05 * sum(clear.sunlight)); last = d }
  assert.deepEqual(at(13), at(13, { grey: 0, snow: 0 }))
})
test('at dusk snow and clouds hand the light back and forth: brighter and bluer than a clear dusk, with the far town gone', () => {
  const dusk = fromKey('2026-12-28') + 17.33, clear = at(dusk), snow = at(dusk, { grey: 1, snow: 1 }), sum = (v) => v.reduce((a, b) => a + b); assert.ok(sum(snow.sky[0]) > 2 * sum(clear.sky[0]), `${sum(snow.sky[0])} beside ${sum(clear.sky[0])}`); assert.ok(snow.fog[2] > 1.25 * snow.fog[0]); assert.ok(snow.fog[3] < 560 && at(dusk, { grey: 1, snow: 0 }).fog[3] > 800)
  for (const base of [dusk, dusk + 3, dusk - 9]) { let last = null; for (let k = 0; k <= 1; k += .02) { const d = at(base, { grey: k, snow: k }), v = [...d.sky[0], ...d.fog.slice(0, 3)]; if (last) v.forEach((x, i) => assert.ok(Math.abs(x / last[i] - 1) < .12, `${k} ${i}`)); last = v } }
  for (let h = 15; h < 20; h += .05) { const a = at(fromKey('2026-12-28') + h, { grey: 1, snow: 1 }), b = at(fromKey('2026-12-28') + h + .05, { grey: 1, snow: 1 }); assert.ok(sum(b.sky[0]) < sum(a.sky[0]) * 1.02 + .002, `${h}`) }          // and it only gets darker
})
test('in falling snow the distance melts into the sky at every hour: no line where the town ends', () => {
  const lum = (v) => .2126 * v[0] + .7152 * v[1] + .0722 * v[2]
  for (const h of [9, 12.5, 16, 17.33, 18, 20.5, 23, 3]) { const d = at(fromKey('2026-12-28') + h, { grey: 1, snow: 1 }), r = lum(d.fog) / (lum(d.cloudlight) * d.ref * d.skyDim); assert.ok(r > .68 && r < 1.1, `${h}: ${r.toFixed(2)}`) }
})
test('late morning in October is daylight, not golden hour', () => {
  const d = at(fromKey('2026-10-18') + 11), gold = at(fromKey('2026-10-18') + 17.7); assert.ok(d.el > 28 && d.el < 33, `${d.el}`); assert.ok(d.cloudlight[0] < 1.12 * d.cloudlight[2], `${d.cloudlight}`); assert.ok(d.fog[2] > d.fog[0]); assert.ok(gold.cloudlight[0] > 1.6 * gold.cloudlight[2]); assert.ok(gold.fog[0] > gold.fog[2])
})
test('no hour of the day is black, and midnight does not jump', () => {
  let last = null; for (let m = 0; m <= 1440; m += 4) { const d = at((m / 60) % 24), best = Math.max(...d.sky.flat(), d.lamps, ...d.sunlight); assert.ok(best > .3, `${m / 60}: ${best}`); for (const v of [d.lamps, d.shops, d.mood, d.dark, ...d.fog, ...d.inside]) assert.ok(Number.isFinite(v)); assert.ok(d.on.every((v) => v >= 0 && v <= 1)); if (last && m) assert.ok(Math.abs(d.mood - last) < .1, `${m / 60}`); last = d.mood } 
})
test('signs keep shop hours, windows keep their own', () => {
  const mean = (l) => (h) => { const { on } = at(h); return l.reduce((a, i) => a + on[i], 0) / l.length }
  const pizza = mean(of('mootz', { kind: 'sign' })), salad = mean(of('greens', { kind: 'sign' })), garage = mean(of('stair')), desks = mean(of('1274', { office: true })), homes = mean(of('1250', { shop: false }))
  assert.equal(pizza(22), 1); assert.equal(pizza(4), 0); assert.equal(salad(13), 1); assert.equal(salad(22), 0); assert.equal(garage(3), 1); assert.equal(garage(13), 0)
  assert.ok(desks(21.6) > .1 && desks(21.6) < .7, `${desks(21.6)}`); assert.ok(desks(3) < .15); assert.ok(homes(22) > .3 && homes(4) < .2)
  for (const r of place.rooms.filter((r) => r.shop)) assert.ok(OPEN[r.where], `no hours for ${r.where}`)
})
test('signs are not rooms: no daylight glows behind their letters', () => { place.rooms.forEach((r, i) => assert.equal(day.room[i + 1], r.kind === 'sign' ? 0 : 1)); assert.equal(day.room[0], 0) })
test('colored light on the walls goes with the lamps', () => { assert.ok(at(13).on[0] < .35); assert.ok(at(22).on[0] > .8); assert.ok(at(4).on[0] < at(22).on[0]) })
test('a gray day without snowfall has a heavy sky and a clear view', () => {
  for (const h of [9, 12.5, 16, 17.33, 21]) { const all = fromKey('2026-12-28') + h, dry = at(all, { grey: .82, snow: 0 }), snow = at(all, { grey: .82, snow: .6 }); assert.ok(dry.fog[3] > 1700 && snow.fog[3] < 1100, `${h}: ${dry.fog[3]} ${snow.fog[3]}`); assert.ok(dry.mood < snow.mood - .08, 'not a white-out'); assert.ok(dry.skyDim < snow.skyDim) }
  const noon = fromKey('2026-12-28') + 12.5; let last = at(noon, { grey: 1, snow: 0 }); for (let k = 0; k <= 1; k += .02) { const d = at(noon, { grey: 1, snow: k }); assert.ok(Math.abs(d.mood - last.mood) < .04 && Math.abs(d.fog[3] / last.fog[3] - 1) < .1 && Math.abs(d.skyDim / last.skyDim - 1) < .035 && Math.abs(d.heavy - last.heavy) < .07, `${k}`); last = d } assert.equal(at(noon, { grey: 1, snow: 0 }).heavy, 1); assert.equal(at(noon, { grey: 1, snow: 1 }).heavy, 0); assert.equal(at(noon).heavy, 0); assert.equal(at(noon, { grey: 1, snow: 0 }).cloudy, at(noon, { grey: 1, snow: 1 }).cloudy, 'no holes in it')
})
