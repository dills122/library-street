import { test } from 'node:test'; import assert from 'node:assert/strict'
import { Clock, wall, real, sunlit, sunTimes, fromKey, keyOf, dateLabel, dayOf, hourOf } from '../clock.js'
import { sun } from '../day.js'
const near = (a, b, m = 2) => assert.ok(Math.abs(a - b) * 60 <= m, `${a} is not ${b}`)
test('the sun rises and sets when it does over Detroit', () => {
  for (const [key, rise, set] of [['2026-12-28', 8 + 1 / 60, 17 + 6 / 60], ['2027-06-20', 5 + 56 / 60, 21 + 13 / 60], ['2027-03-20', 7 + 36 / 60, 19 + 45 / 60], ['2026-10-18', 7 + 47 / 60, 18 + 45 / 60]]) { const d = fromKey(key), s = sunTimes(d + 5); near(s.rise - d, rise); near(s.set - d, set) }
})
test('an hour on the wall is a real moment, and back', () => { for (const k of ['2026-12-30', '2027-07-01', '2027-03-14', '2027-11-07']) for (const h of [0, 1, 4, 12, 23.5]) assert.ok(Math.abs(wall(real(fromKey(k) + h)) - fromKey(k) - h) < 1e-6, `${k} ${h}`) })
test('on the days the clocks change the light goes on without a step back or a jump', () => {
  for (const k of ['2027-03-14', '2027-11-07', '2028-02-29']) { let last = null; for (let h = -1; h < 26; h += .05) { const ms = sunlit(fromKey(k) + h), s = sun(ms); if (last) { const gone = (ms - last.ms) / 36e5; assert.ok(gone > 0, `${k} ${h}`); assert.ok(Math.abs(s.el - last.el) < 13, `${k} ${h}`) } last = { ms, el: s.el } } }
})
test('a bare hour is one on 20 June, and the small hours belong to the night after', () => { assert.ok(Math.abs(sun(sunlit(13.6)).el - 71) < 1); assert.ok(sun(sunlit(2)).el < -15); const { rise, set } = sunTimes(12); near(rise, 5 + 56 / 60); near(set, 21 + 13 / 60) })
test('dates are read and written', () => { assert.equal(keyOf(fromKey('2026-12-30') + 23.9), '2026-12-30'); assert.equal(fromKey('2027-02-29'), null); assert.equal(fromKey('nonsense'), null); assert.equal(dateLabel(fromKey('2026-12-30') + 3), 'Wed, Dec 30') })
test('live follows Detroit, and a day to watch runs from before its sunrise', () => {
  let ms = Date.UTC(2026, 11, 30, 18, 0, 0); const c = new Clock(() => ms); assert.equal(hourOf(c.all), 13); assert.equal(keyOf(c.all), '2026-12-30'); c.watch(); assert.ok(Math.abs(c.all - (sunTimes(dayOf(c.all)).rise - 1)) < 1e-9); assert.equal(c.end, fromKey('2026-12-30') + 25)
})
