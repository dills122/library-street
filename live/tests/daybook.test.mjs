import '../three.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'
const { PLACES, MOMENTS, phase } = await import('../daybook.js'), { whereabouts } = await import('../pieces.js'), { framed, closeUp } = await import('../view.js')
const plate = JSON.parse(readFileSync(new URL('../data/summer-view/plate.json', import.meta.url)))
test('every place to lean in is in the picture and fills it', () => {
  assert.ok(PLACES.length >= 6); for (const p of PLACES) { const [x, y] = whereabouts(plate, p.at); for (const a of [16 / 9, 9 / 16]) { const f = framed({ cx: x, cy: y, h: p.h }, a); assert.ok(x > f.x + f.w * .2 && x < f.x + f.w * .8 && y > f.y + f.h * .15 && y < f.y + f.h * .85, p.name) } assert.ok(p.h >= .04 && p.h < .4 && p.name && p.note) }
})
test('every hour has a name, and the day has its moments in order', () => {
  const names = new Set(); for (let h = 0; h < 24; h += .1) { const s = phase(h); assert.ok(typeof s === 'string' && s.length > 4 && s.length < 30, `${h}`); names.add(s) } assert.ok(names.size >= 9)
  assert.ok(MOMENTS.length >= 6); MOMENTS.reduce((a, m) => { assert.ok(m.at > a && m.at < 24 && m.title); return m.at }, 0)
})
test('on an upright phone a place still shows its whole front', () => {
  for (const p of PLACES) { const [x, y] = whereabouts(plate, p.at), far = Math.hypot(...p.at.map((v, i) => v - plate.eye[i])), wide = (a) => { const f = framed({ cx: x, cy: y, h: closeUp(p.h, a) }, a); return f.w / (16 / 9) * 2 * plate.tan * far }; assert.ok(wide(9 / 19.5) > 8.4, `${p.name} shows ${wide(9 / 19.5).toFixed(1)} m`); assert.equal(closeUp(p.h, 16 / 9), p.h) }
})
