import { test } from 'node:test'; import assert from 'node:assert/strict'
import { SEASONS, seasonOn, weather, patio, festive, plowed, roofOpen } from '../season.js'
import { fromKey, sunTimes } from '../clock.js'
import { walkers, diners, wants } from '../hours.js'
const JAN = Date.UTC(2026, 0, 1) / 36e5
const at = (key, h = 0) => fromKey(key) + h
test('a season begins at midnight, also in a leap year', () => {
  for (const y of [2026, 2027, 2028]) for (const [day, before, after] of [['12-01', 'autumn', 'winter'], ['03-16', 'winter', 'spring'], ['06-01', 'spring', 'summer'], ['09-22', 'summer', 'autumn']]) { assert.equal(seasonOn(at(`${y}-${day}`) - 1e-4), before, `${y} ${day}`); assert.equal(seasonOn(at(`${y}-${day}`)), after) }
  assert.equal(seasonOn(at('2028-02-29', 12)), 'winter'); assert.equal(seasonOn(at('2027-01-01')), 'winter'); assert.equal(seasonOn(13), 'summer', 'a bare hour is one in June')
  for (const [name, s] of Object.entries(SEASONS)) assert.equal(seasonOn(s.day + 12), name)
})
test('it snows on more than half of the winter days, never outside winter, and never from one moment to the next', () => {
  let days = 0, n = 0; for (let d = at('2026-12-01'); d < at('2027-03-16'); d += 24) { n++; let most = 0; for (let h = 0; h < 24; h += .25) most = Math.max(most, weather(d + h).snow); if (most > .2) days++ } assert.ok(days / n >= .5 && days / n <= .75, `${days} of ${n}`)
  let last = weather(at('2026-12-01')); for (let h = at('2026-12-01'); h < at('2027-01-10'); h += 1 / 60) { const w = weather(h); assert.ok(w.snow >= 0 && w.snow <= 1 && w.grey >= 0 && w.grey <= 1); assert.ok(Math.abs(w.snow - last.snow) < .03 && Math.abs(w.grey - last.grey) < .03, `${h}`); assert.ok(w.snow < .05 || w.grey > .5, 'snow falls out of a cloud'); last = w }
  for (const k of ['2027-03-16', '2027-05-05', '2027-07-04', '2027-10-18', '2027-11-30']) for (let h = 0; h < 24; h += .5) assert.equal(weather(at(k, h)).snow, 0)
  assert.equal(weather(at('2026-12-28', 17.33)).snow > .3, true, 'the evening that was painted first'); assert.deepEqual(weather(at('2026-12-28', 17.33), 'clear'), { grey: 0, snow: 0 }); for (let h = 0; h < 24; h++) assert.ok(weather(at('2027-01-20', h), 'snow').snow > .4); assert.equal(weather(at('2027-07-20', 5), 'snow').snow, 0)
})
test('garlands go up in the days after the fourth Thursday of November and come down in early January', () => {
  const up = (k, h = 12) => festive(at(k, h)).up
  assert.equal(up('2026-11-26'), 0); assert.equal(up('2026-12-01'), 1); assert.equal(up('2027-01-01'), 1); assert.equal(up('2027-01-12'), 0); assert.equal(up('2027-07-01'), 0); assert.equal(up('2027-11-25'), 0); assert.equal(up('2027-11-30'), 1)      // 2027: Thanksgiving on the 25th
  const mid = up('2026-11-28'); assert.ok(mid > .2 && mid < .8); assert.equal(up('2026-11-28', 20), up('2026-11-29', 6), 'nobody is on a ladder at night'); assert.ok(up('2027-01-06') < 1 && up('2027-01-06') > 0)
  let last = 0; for (let h = at('2026-11-26'); h < at('2026-12-02'); h += .1) { const u = festive(h).up; assert.ok(u >= last && u - last < .05); last = u }
})
test('garlands are switched on at dusk and off at eleven', () => {
  const { set } = sunTimes(at('2026-12-28')), lit = (h) => festive(at('2026-12-28') + h).lit, dusk = set - at('2026-12-28'); assert.equal(lit(12), false); assert.equal(lit(dusk - .6), false); assert.equal(lit(dusk + .3), true); assert.equal(lit(22.9), true); assert.equal(lit(23.4), false); assert.equal(lit(5), false); assert.equal(festive(at('2026-07-04', 22)).lit, false)
  const times = new Set(); for (let d = 0; d < 14; d++) { const day = at('2026-12-10') + d * 24; for (let h = 16; h < 18; h += 1 / 60) if (festive(day + h).lit) { times.add((sunTimes(day).set - day - h).toFixed(1)); break } } assert.ok(times.size > 2, 'somebody has to do it, so not to the minute')
})
test('people sit outside from April to the first cold nights', () => {
  assert.equal(patio(at('2027-01-15', 13)), 0); assert.equal(patio(at('2027-03-20', 13)), 0); assert.equal(patio(at('2027-07-15', 13)), 1); assert.equal(patio(at('2027-05-05', 13)), 1); const nov = patio(at('2026-11-10', 13)); assert.ok(nov > 0 && nov < .5, `${nov}`); assert.equal(patio(at('2026-12-01', 13)), 0); assert.equal(patio(13), 1)
  let seen = 0; for (let i = 0; i < 40; i++) for (let h = 0; h < 48; h += .5) if (wants('s' + i, at('2027-01-15') + h)) seen++; assert.equal(seen, 0); assert.equal(diners(at('2027-01-15', 19)), 0); assert.ok(diners(at('2027-07-15', 19)) > .9)
})
test('fewer people are out in winter', () => { for (const h of [8, 12.2, 17.3, 21]) { const k = walkers(at('2027-01-15', h)) / walkers(at('2027-06-20', h)); assert.ok(k > .55 && k < .7, `${k}`) } assert.equal(walkers(12), walkers(at('2027-06-20', 12))) })
test('the streets are plowed: wheel tracks while it snows, wet lanes a few hours later, and never from one moment to the next', () => {
  const winter = []; for (let h = at('2026-12-02'); h < at('2027-02-01'); h += .05) winter.push([weather(h).snow, plowed(h)])
  for (const [, k] of winter) assert.ok(k >= .1 && k <= .7, `${k}: some snow always stays, and the tracks are always there`)
  for (let i = 1; i < winter.length; i++) assert.ok(Math.abs(winter[i][1] - winter[i - 1][1]) < .05, 'three minutes change little')
  const hard = winter.filter(([s]) => s > .8), dry = winter.filter((_, i) => i > 140 && winter.slice(i - 140, i + 1).every(([s]) => s === 0)); assert.ok(hard.length && dry.length)
  assert.ok(Math.max(...hard.map((w) => w[1])) < .33, 'white again under hard snow'); assert.ok(Math.min(...dry.map((w) => w[1])) > .55, 'seven dry hours later the lanes are wet and dark')
})
test('to order: snow all day keeps the streets white but for the tracks, a clear winter day has them plowed, and there is nothing to plow outside winter', () => {
  const d = at('2026-12-28'); for (let h = 0; h < 24; h += .5) { assert.ok(plowed(d + h, 'snow') < .4 && plowed(d + h, 'snow') >= .1); assert.ok(plowed(d + h, 'clear') > .55) }
  for (const k of ['2027-05-05', '2027-07-04', '2027-10-18']) assert.equal(plowed(at(k, 12)), 0); assert.equal(plowed(13), 0)
})

test('nobody parks on the garage\'s roof once snow is on its way, or before it has been cleared', () => {
  let shut = 0, n = 0, snows = 0; for (let h = JAN; h < JAN + 45 * 24; h += 1 / 12) { const w = weather(h), open = roofOpen(h); n++; if (!open) shut++; if (w.snow > .02) { snows++; assert.ok(!open, `open in the snow at ${h - JAN}`); for (const lag of [.3, .6]) assert.ok(!roofOpen(h, null, lag), `somebody is still up there in the snow at ${h - JAN}`) } }
  assert.ok(snows > 200); assert.ok(shut / n > .15 && shut / n < .65, `${shut / n}`)
  for (let h = JAN; h < JAN + 45 * 24; h += 1 / 12) if (roofOpen(h) && !roofOpen(h - 1 / 12)) { assert.ok(h % 24 > 6.2 && h % 24 < 22.2, `cleared at ${h % 24}`); assert.ok(weather(h - 2).snow < .02) }
})
test('the roof follows the sky that was chosen, and in the warm months it is always open', () => { for (let h = JAN; h < JAN + 240; h += 1.7) { assert.equal(roofOpen(h, 'snow'), false); assert.equal(roofOpen(h, 'clear'), true) } for (const h of [12, Date.UTC(2026, 6, 4) / 36e5, Date.UTC(2026, 9, 20) / 36e5]) { assert.equal(roofOpen(h), true); assert.equal(roofOpen(h, 'snow'), true) } })
