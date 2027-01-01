import test from 'node:test'
import assert from 'node:assert/strict'
import { puss, find, HOME } from '../puss.js'
import { weather } from '../season.js'
const day = (s) => Date.parse(s + 'T00:00:00Z') / 864e5, DAYS = ['2026-10-17', '2026-12-19', '2027-02-09', '2027-04-14', '2027-07-10'].map(day)
test('the cat walks, hops and turns, and is never anywhere all at once', () => {
  const cat = puss(() => 'any'); for (const n of DAYS) for (const s of cat.day(n)) if (s.trip) { let was = null; for (let u = -2; u < s.trip.long + 40; u += .05) { const q = cat.at(s.a + u / 3600); if (was) { const v = Math.hypot(q.x - was.x, q.y - was.y, q.z - was.z) / .05, w = Math.abs(Math.atan2(Math.sin(q.d - was.d), Math.cos(q.d - was.d))) * 57.3; assert.ok(v < (q.air || was.air ? 6.5 : .75), `${v.toFixed(2)} m/s on the way to ${s.k}`); assert.ok(w < 20, `turned ${w.toFixed(0)} degrees at once`) } was = q } } })
test('she is out of sight only behind the stair house', () => {
  const cat = puss(() => 'any'); for (const n of DAYS) for (let h = 0; h < 24; h += .01) { const q = cat.at(n * 24 + h); if (q.out) assert.ok(Math.hypot(q.x - HOME[0], q.y - HOME[1]) < .01) } })
test('she does not sit in the wet, and is out most of a dry day', () => {
  const cat = puss(() => 'any'); let wet = 0, dry = 0, all = 0; for (let n = day('2026-11-01'); n < day('2026-11-01') + 365; n++) for (let h = 9; h < 23; h += .5) { const q = cat.at(n * 24 + h), w = weather(n * 24 + h, 'any').snow; if (w > .3 && !q.out && !q.go) wet++; if (w < .01) { all++; if (!q.out) dry++ } } assert.ok(wet < 12, `${wet} half hours in the wet`); assert.ok(dry / all > .8, `out ${Math.round(dry / all * 100)}% of the dry hours`) })
test('whoever asks, and in whatever order, she is in the same place', () => {
  const a = puss(() => 'any'), b = puss(() => 'any'), n = DAYS[4]; for (let q = 20; q > 0; q--) b.at((n + q) * 24 + 9); for (let h = 0; h < 48; h += .37) assert.deepEqual(a.at(n * 24 + h), b.at(n * 24 + h)) })
test('the daybook always knows what she is up to', () => { const cat = puss(() => 'any'); for (const n of DAYS) for (let h = 0; h < 24; h += .21) { const f = find(cat, n * 24 + h); assert.ok(f.note && f.at.every(Number.isFinite)) } })
