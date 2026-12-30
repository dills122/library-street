import '../three.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'
const { PLACES, moments, phase } = await import('../daybook.js'), { fromKey, hourOf } = await import('../clock.js'), { weather } = await import('../season.js'), { whereabouts } = await import('../pieces.js'), { framed, closeUp } = await import('../view.js')
const plate = JSON.parse(readFileSync(new URL('../data/summer-view/plate.json', import.meta.url)))
test('every place to lean in is in the picture and fills it', () => {
  assert.ok(PLACES.length >= 6); for (const p of PLACES) { const [x, y] = whereabouts(plate, p.at); for (const a of [16 / 9, 9 / 16]) { const f = framed({ cx: x, cy: y, h: p.h }, a); assert.ok(x > f.x + f.w * .2 && x < f.x + f.w * .8 && y > f.y + f.h * .15 && y < f.y + f.h * .85, p.name) } assert.ok(p.h >= .04 && p.h < .4 && p.name && p.note) }
})
test('every hour has a name, and the day has its moments in order', () => {
  const names = new Set(); for (let h = 0; h < 24; h += .1) { const s = phase(h); assert.ok(typeof s === 'string' && s.length > 4 && s.length < 30, `${h}`); names.add(s) } assert.ok(names.size >= 9)
  for (const all of [12, ...['2026-12-28', '2027-05-05', '2027-06-20', '2026-10-18'].map((k) => fromKey(k) + 9)]) { const M = moments(all, 'any'); assert.ok(M.length >= 6); const d = Math.floor(all / 24) * 24; M.reduce((a, m) => { assert.ok(m.all > a && m.all < d + 24 && m.title, `${m.title} ${m.all - d}`); return m.all }, d) }
})
test('in winter nobody lunches on the sidewalk, and the first snow of the day is a moment', () => {
  const d = fromKey('2026-12-28'), names = moments(d + 9, 'any'); for (let h = 0; h < 24; h += .1) assert.ok(!/sidewalk|tables/.test(phase(d + h)), `${h}`); assert.ok(!names.some((m) => /sidewalk|tables/.test(m.title)))
  const snow = names.find((m) => /snow/i.test(m.title)); assert.ok(snow && weather(snow.all).snow > .3); assert.ok(names.some((m) => /garland/i.test(m.title))); assert.ok(!moments(d + 9, 'clear').some((m) => /snow/i.test(m.title))); assert.ok(moments(fromKey('2027-02-10') + 9, 'clear').every((m) => !/garland/i.test(m.title)))
  assert.match(phase(d + 17.6, 'any'), /snow/i); assert.doesNotMatch(phase(d + 17.6, 'clear'), /snow/i); assert.equal(phase(fromKey('2026-12-29') + 7.9), 'First light')
  for (const m of moments(d + 9, 'snow')) assert.ok(!/sun|golden|first light/i.test(m.title), `${m.title} under a gray sky`); for (let h = 0; h < 24; h += .1) if (weather(d + h).grey > .7) assert.match(phase(d + h), /snow/i)
})
test('on an upright phone a place still shows its whole front', () => {
  for (const p of PLACES) { const [x, y] = whereabouts(plate, p.at), far = Math.hypot(...p.at.map((v, i) => v - plate.eye[i])), wide = (a) => { const f = framed({ cx: x, cy: y, h: closeUp(p.h, a) }, a); return f.w / (16 / 9) * 2 * plate.tan * far }; assert.ok(wide(9 / 19.5) > 8.4, `${p.name} shows ${wide(9 / 19.5).toFixed(1)} m`); assert.equal(closeUp(p.h, 16 / 9), p.h) }
})
