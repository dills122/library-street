import { test } from 'node:test'; import assert from 'node:assert/strict'
import { SEASONS, SKIES, seasonOn, weather, patio, festive, plowed, roofOpen, lying, left } from '../season.js'
import { fromKey, sunTimes } from '../clock.js'
import { walkers, diners, wants } from '../hours.js'
const JAN = Date.UTC(2026, 0, 1) / 36e5
const at = (key, h = 0) => fromKey(key) + h
test('a season begins at midnight, also in a leap year', () => {
  for (const y of [2026, 2027, 2028]) for (const [day, before, after] of [['12-01', 'autumn', 'winter'], ['03-16', 'winter', 'spring'], ['06-01', 'spring', 'summer'], ['09-22', 'summer', 'autumn']]) { assert.equal(seasonOn(at(`${y}-${day}`) - 1e-4), before, `${y} ${day}`); assert.equal(seasonOn(at(`${y}-${day}`)), after) }
  assert.equal(seasonOn(at('2028-02-29', 12)), 'winter'); assert.equal(seasonOn(at('2027-01-01')), 'winter'); assert.equal(seasonOn(13), 'summer', 'a bare hour is one in June')
  for (const [name, s] of Object.entries(SEASONS)) assert.equal(seasonOn(s.day + 12), name)
})
// Detroit's airport, 1 December to 15 March, the ten winters from 2016 to 2026 (NOAA, USW00094847): snow fell on 27 % of the days, on two thirds of those less than an inch; no snow lay on 52 %, a trace on 11 %, an inch or more on 38 %
test('it snows as often as it does in Detroit, and as much of it lies', () => {
  const by = {}; let n = 0, fell = 0, inch = 0, bare = 0, thin = 0, deep = 0, sum = 0
  for (let y = 2026; y < 2046; y++) for (let d = at(`${y}-12-01`); d < at(`${y + 1}-03-16`); d += 24) { let most = 0, up = 0; for (let h = .5; h <= 24; h += .5) { most = Math.max(most, weather(d + h).snow); up += Math.max(0, lying(d + h).fallen - lying(d + h - .5).fallen) } const lies = lying(d + 7).inches, m = new Date(d * 36e5).getUTCMonth(); n++; if (up >= .1) { fell++; assert.ok(most > .1) } if (up >= 1) inch++; sum += up; if (lies < .05) bare++; else if (lies < 1) thin++; else deep++; const b = by[m] ??= [0, 0]; b[0]++; if (up >= .1) b[1]++ }
  const pc = (k) => k / n * 100, near = (k, want, off, what) => assert.ok(Math.abs(k - want) <= off, `${what}: ${k.toFixed(1)}, in Detroit ${want}`)
  near(pc(fell), 27, 4, 'days it snows'); near(pc(inch), 9.5, 2.5, 'days with an inch'); near(pc(bare), 52, 6, 'days without snow on the ground'); near(pc(thin), 11, 5, 'days with a dusting'); near(pc(deep), 38, 6, 'days with an inch lying'); near(sum / 20, 33, 7, 'inches a winter')
  const m = (k) => by[k][1] / by[k][0]; assert.ok(m(0) > m(11) && m(1) > m(2), 'January and February have the most of it')
})
test('about half of the winter is gray, and the sun is out for days as well', () => { let grey = 0, clear = 0, n = 0; for (let y = 2026; y < 2036; y++) for (let d = at(`${y}-12-01`); d < at(`${y + 1}-03-16`); d += 24) for (const h of [9, 12, 15]) { const g = weather(d + h).grey; n++; if (g > .5) grey++; if (g < .1) clear++ } assert.ok(grey / n > .4 && grey / n < .6, `${grey / n}`); assert.ok(clear / n > .28, `${clear / n}`) })
test('the winter begins and ends bare, so autumn and spring find the street as they know it', () => { for (let y = 2026; y < 2066; y++) for (const h of [at(`${y}-12-01`, .01), at(`${y + 1}-03-16`) - .01]) { const l = lying(h); assert.ok(l.thick * (1 - Math.min(1, l.worn)) < .01 && l.inches < .02, `${y}: ${l.inches}`); assert.ok(l.wet < .05) } for (const k of ['2027-05-05', '2027-07-04', '2027-10-18']) assert.deepEqual(lying(at(k, 12)), { thick: 0, worn: 0, wet: 0, inches: 0, fallen: 0 }); assert.equal(lying(13).thick, 0) })
test('snow comes and goes slowly on every spot: streets and ledges go first, the banks along the curb last', () => {
  let some = 0; for (const [from, to] of [['2026-12-01', '2027-03-16'], ['2030-12-01', '2031-03-16']]) { let last = null; for (let h = at(from); h < at(to); h += .05) { const l = lying(h), v = [.05, .3, .5, .65, .8, .95].map((s) => left(s, l)); for (let i = 0; i < v.length; i++) { assert.ok(v[i] >= 0 && v[i] <= 1); if (last) assert.ok(Math.abs(v[i] - last[i]) < .2, `${h}: ${last[i]} ${v[i]}`); if (i && l.worn > .05) assert.ok(v[i] >= v[i - 1] - 1e-9) } if (v[5] > .5 && v[1] < .1) some++; last = v } } assert.ok(some > 200, 'melting takes its time')
  assert.deepEqual([.05, .5, .95].map((s) => left(s, { thick: 1, worn: 0 })), [1, 1, 1]); assert.deepEqual([.05, .5, .95].map((s) => left(s, { thick: 0, worn: .4 })), [0, 0, 0]); assert.deepEqual([.05, .5, .95].map((s) => left(s, { thick: 1, worn: 1.1 })), [0, 0, 0])
})
test('to order: every kind of winter day, whatever the date', () => {
  assert.deepEqual(Object.keys(SKIES), ['any', 'clear', 'gray', 'dusting', 'snow', 'after', 'thaw']); const d = at('2027-02-03')
  for (let h = 0; h < 24; h += 2) { const see = (sky) => { const l = lying(d + h, sky); return { ...weather(d + h, sky), road: left(.05, l), walk: left(.5, l), bank: left(.93, l), ...l } }, clear = see('clear'), gray = see('gray'), dusting = see('dusting'), snow = see('snow'), after = see('after'), thaw = see('thaw')
    assert.ok(clear.bank === 0 && clear.grey === 0 && !clear.wet); assert.ok(gray.bank === 0 && gray.grey > .6); assert.ok(dusting.road < .3 && dusting.bank > .4 && dusting.bank < .95); assert.ok(snow.road === 1 && snow.snow > .4); assert.ok(after.walk > .9 && after.grey === 0 && after.snow === 0); assert.ok(thaw.walk < .1 && thaw.bank > .9 && thaw.wet > .5) }
  for (const sky of Object.keys(SKIES)) { assert.equal(roofOpen(d + 12, sky) || sky === 'any', sky !== 'snow' ); assert.deepEqual(weather(at('2027-07-20', 5), sky), { grey: 0, snow: 0 }) }
})
test('never from one moment to the next', () => {
  let last = weather(at('2026-12-01')); for (let h = at('2026-12-01'); h < at('2027-01-10'); h += 1 / 60) { const w = weather(h); assert.ok(w.snow >= 0 && w.snow <= 1 && w.grey >= 0 && w.grey <= 1); assert.ok(Math.abs(w.snow - last.snow) < .03 && Math.abs(w.grey - last.grey) < .03, `${h}`); assert.ok(w.snow < .05 || w.grey > .5, 'snow falls out of a cloud'); last = w }
  for (const k of ['2027-03-16', '2027-05-05', '2027-07-04', '2027-10-18', '2027-11-30']) for (let h = 0; h < 24; h += .5) assert.equal(weather(at(k, h)).snow, 0)
  assert.deepEqual(weather(at('2026-12-28', 17.33), 'clear'), { grey: 0, snow: 0 }); for (let h = 0; h < 24; h++) assert.ok(weather(at('2027-01-20', h), 'snow').snow > .4); assert.equal(weather(at('2027-07-20', 5), 'snow').snow, 0)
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
