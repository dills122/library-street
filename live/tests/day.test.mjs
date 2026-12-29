import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'
import { Day, sun, summer } from '../day.js'
import { OPEN } from '../hours.js'
import { wall } from '../clock.js'
const D = new URL('../data/', import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f, D))), Z = (f) => { const b = gunzipSync(readFileSync(new URL(f + '.gz', D))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const place = J('place.json'), day = new Day(J('sky.json'), Z('sky.bin'), place.rooms), at = (h) => day.at(summer(h), h), of = (where, more = {}) => place.rooms.map((r, i) => [r, i + 1]).filter(([r]) => r.where === where && Object.entries(more).every(([k, v]) => r[k] === v)).map(([, i]) => i)

test('it is always summer, at the hour it is in Detroit', () => {
  const now = wall(Date.UTC(2026, 11, 29, 22, 30)), s = sun(summer(now)); assert.equal(Math.round((now % 24) * 100) / 100, 17.5)            // half past five on a December evening
  assert.ok(s.el > 35 && s.el < 40, `${s.el}`); assert.ok(s.az > 262 && s.az < 275, `${s.az}`)                                             // the sun of 20 June, still high in the west
  assert.ok(sun(Date.UTC(2026, 11, 29, 22, 30)).el < 0); const noon = sun(summer(13.6)); assert.ok(Math.abs(noon.el - 71) < 1 && Math.abs(noon.az - 180) < 6)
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
