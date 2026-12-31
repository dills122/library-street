import { unpack } from '../shapes.js'
import '../three.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'
const { PLACES, moments, phase } = await import('../daybook.js'), { fromKey, hourOf, sunlit } = await import('../clock.js'), { sun } = await import('../day.js'), { weather } = await import('../season.js'), { whereabouts } = await import('../pieces.js'), { framed, closeUp } = await import('../view.js')
const plate = JSON.parse(readFileSync(new URL('../data/summer-view/plate.json', import.meta.url)))
test('every place to lean in is in the picture and fills it', () => {
  assert.ok(PLACES.length >= 6); for (const p of PLACES) { const [x, y] = whereabouts(plate, p.at); for (const a of [16 / 9, 9 / 16]) { const f = framed({ cx: x, cy: y, h: p.h }, a); assert.ok(x > f.x + f.w * .2 && x < f.x + f.w * .8 && y > f.y + f.h * .15 && y < f.y + f.h * .85, p.name) } assert.ok(p.h >= .04 && p.h < .4 && p.name && p.note) }
})
test('every hour has a name, and the day has its moments in order', () => {
  const names = new Set(); for (let h = 0; h < 24; h += .1) { const s = phase(h); assert.ok(typeof s === 'string' && s.length > 4 && s.length < 30, `${h}`); names.add(s) } assert.ok(names.size >= 9)
  for (const all of [12, ...['2026-12-28', '2027-05-05', '2027-06-20', '2026-10-18'].map((k) => fromKey(k) + 9)]) { const M = moments(all, 'any'); assert.ok(M.length >= 6); const d = Math.floor(all / 24) * 24; M.reduce((a, m) => { assert.ok(m.all > a && m.all < d + 24 && m.title, `${m.title} ${m.all - d}`); return m.all }, d) }
})
test('a gray day without snow keeps its hours but has no sun in them, and the morning after a snowfall is named', () => {
  const gray = fromKey('2026-12-04'); for (let h = 0; h < 24; h += .1) assert.doesNotMatch(phase(gray + h), /snow|sun|golden|first light/i, `${h}`); assert.equal(phase(gray + 12.5), 'Lunch hour'); for (const m of moments(gray + 9, 'any')) assert.doesNotMatch(m.title, /snow|sun|golden|first light/i)
  assert.equal(phase(fromKey('2026-12-10') + 9.5), 'The morning after the snow'); assert.equal(phase(fromKey('2027-02-03') + 9.5, 'after'), 'The morning after the snow'); assert.equal(phase(fromKey('2027-02-03') + 13, 'thaw'), 'The snow is melting'); assert.equal(phase(fromKey('2027-02-03') + 13, 'clear'), 'Lunch hour')
  const soon = fromKey('2026-12-09') + 24; let named = false; for (let h = soon - 24; h < soon; h += .1) if (phase(h) === 'Snow in the air') { named = true; assert.ok([0, 1, 2, 3].some((k) => weather(h + k).snow > .05 || weather(h - k).snow > .05)) } assert.ok(named)
})
test('in winter nobody lunches on the sidewalk, and the first snow of the day is a moment', () => {
  const d = fromKey('2026-12-09'), names = moments(d + 9, 'any'); for (let h = 0; h < 24; h += .1) assert.ok(!/sidewalk|tables/.test(phase(d + h)), `${h}`); assert.ok(!names.some((m) => /sidewalk|tables/.test(m.title)))
  const snow = names.find((m) => /snow/i.test(m.title)); assert.ok(snow && weather(snow.all).snow > .3); assert.ok(names.some((m) => /garland/i.test(m.title))); assert.ok(!moments(d + 9, 'clear').some((m) => /snow/i.test(m.title))); assert.ok(moments(fromKey('2027-02-10') + 9, 'clear').every((m) => !/garland/i.test(m.title)))
  assert.match(phase(d + 17.6, 'any'), /snow/i); assert.doesNotMatch(phase(d + 17.6, 'clear'), /snow/i); assert.equal(phase(fromKey('2026-12-20') + 7.9), 'First light')
  for (const m of moments(d + 9, 'snow')) assert.ok(!/sun|golden|first light/i.test(m.title), `${m.title} under a gray sky`); for (let h = 0; h < 24; h += .1) if (weather(d + h).snow > .25) assert.match(phase(d + h), /snow/i)
})
test('on an upright phone a place still shows its whole front', () => {
  for (const p of PLACES) { const [x, y] = whereabouts(plate, p.at), far = Math.hypot(...p.at.map((v, i) => v - plate.eye[i])), wide = (a) => { const f = framed({ cx: x, cy: y, h: closeUp(p.h, a) }, a); return f.w / (16 / 9) * 2 * plate.tan * far }; assert.ok(wide(9 / 19.5) > 8.4, `${p.name} shows ${wide(9 / 19.5).toFixed(1)} m`); assert.equal(closeUp(p.h, 16 / 9), p.h) }
})
test('when it says that the sun is on the storefronts, it is', () => {
  // follows rays from eight spots in front of the shops towards the sun, past every wall
  const raw = (f) => { const b = gunzipSync(readFileSync(new URL(`../data/${f}.bin.gz`, import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }, { v: V, i: I } = unpack(raw('shapes')), out = [-.541, -.841], spots = [[-17, 85.5], [6, 70.5], [33.5, 53], [60.5, 39]].flatMap(([x, y]) => [-3, 3].map((o) => [x + out[0] * 1.5 + .841 * o, y + out[1] * 1.5 - .541 * o, 3.2]))
  const T = new Float32Array(I.length * 3); for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const a = V[I[i] * 3 + k]; T[i * 3 + k] = a; T[i * 3 + 3 + k] = V[I[i + 1] * 3 + k] - a; T[i * 3 + 6 + k] = V[I[i + 2] * 3 + k] - a }
  const clear = ([px, py, pz], [x, y, z]) => { for (let i = 0; i < T.length; i += 9) { const ax = T[i + 3], ay = T[i + 4], az = T[i + 5], bx = T[i + 6], by = T[i + 7], bz = T[i + 8], hx = y * bz - z * by, hy = z * bx - x * bz, hz = x * by - y * bx, det = ax * hx + ay * hy + az * hz; if (Math.abs(det) < 1e-9) continue; const sx = px - T[i], sy = py - T[i + 1], sz = pz - T[i + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (x * qx + y * qy + z * qz) / det; if (v < 0 || u + v > 1) continue; if ((bx * qx + by * qy + bz * qz) / det > .4) return false } return true }
  const share = (all) => { const s = sun(sunlit(all)), r = Math.PI / 180, d = [Math.sin(s.az * r) * Math.cos(s.el * r), Math.cos(s.az * r) * Math.cos(s.el * r), Math.sin(s.el * r)]; return s.el < 0 || d[0] * out[0] + d[1] * out[1] < .03 ? 0 : spots.filter((p) => clear(p, d)).length / spots.length }
  for (const k of ['2026-12-28', '2027-02-10', '2027-03-25', '2027-05-05', '2027-06-20', '2026-09-15', '2026-10-18', '2026-11-10']) { const d = fromKey(k), says = []; for (let h = 9; h < 18; h += .5) if (phase(d + h, 'clear') === 'Sun on the storefronts') says.push(share(d + h)); const m = moments(d + 9, 'clear').find((m) => /Sun/.test(m.title)); assert.equal(phase(m.all, 'clear'), m.title, k); assert.ok(share(m.all) >= .45, `${k}: ${share(m.all)} at ${m.all - d}`); assert.ok(says.length && says.reduce((a, b) => a + b) / says.length > .45 && Math.min(...says) > .2, `${k}: ${says}`) }
})
