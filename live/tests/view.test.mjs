import '../three.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict'
const { framed, CLOSE } = await import('../view.js'), { pieces, hidden } = await import('../pieces.js'), W = 16 / 9
test('leaning in never leaves the picture, wide window or tall', () => {
  for (const a of [21 / 9, 16 / 9, 4 / 3, 9 / 16, 9 / 21]) for (const h of [2, 1, .3, .05, .001]) for (const cx of [-1, 0, .9, W, 5]) for (const cy of [-2, .5, 3]) { const f = framed({ cx, cy, h }, a)
    assert.ok(f.x >= -1e-9 && f.y >= -1e-9 && f.x + f.w <= W + 1e-9 && f.y + f.h <= 1 + 1e-9, JSON.stringify([a, h, f])); assert.ok(f.h >= CLOSE - 1e-9); assert.ok(Math.abs(f.w / f.h - a) < 1e-9) }
  assert.equal(CLOSE, .04)
})
const all = new Set(['1-0-0', '2-0-0', '2-1-0', '2-0-1', '2-1-1', '4-0-3', '4-1-3', '4-0-2', '4-1-2', '8-2-5', '8-2-6'])
test('sharper pieces come as we lean in', () => {
  assert.deepEqual(pieces({ x: 0, y: 0, w: W, h: 1 }, 1, all), ['1-0-0']); assert.deepEqual(pieces({ x: 0, y: 0, w: W / 2, h: .5 }, 2, all), ['1-0-0', '2-0-1'])
  assert.deepEqual(pieces({ x: 0, y: 0, w: W / 4, h: .25 }, 4, all), ['1-0-0', '2-0-1', '4-0-3'])
})
test('a level with holes falls back to the softer piece', () => {
  const v = { x: W * .3, y: 1 - .8, w: W * .05, h: .05 }; assert.deepEqual(pieces(v, 8, all), ['1-0-0', '2-0-1', '4-1-3', '8-2-6']); assert.deepEqual(pieces({ ...v, x: W * .4 }, 8, all), ['1-0-0', '2-0-1', '4-1-3'])
  assert.deepEqual(pieces({ x: W * .55, y: .8, w: W * .05, h: .05 }, 8, all), ['1-0-0', '2-1-0'])
})
test('nothing past the edge is asked for', () => { for (const k of pieces({ x: W * .9, y: .9, w: W * .1, h: .1 }, 9, new Set([1, 2, 4, 8].flatMap((q) => Array.from({ length: q * q }, (_, n) => `${q}-${n % q}-${Math.floor(n / q)}`))))) { const [q, i, j] = k.split('-').map(Number); assert.ok(i < q && j < q && i >= 0 && j >= 0) } })
test('a soft piece is not drawn once sharper ones cover what it shows', () => {
  const v = { x: 0, y: 0, w: W, h: 1 }, four = ['2-0-0', '2-1-0', '2-0-1', '2-1-1']; assert.equal(hidden('1-0-0', v, new Set(four)), true); assert.equal(hidden('1-0-0', v, new Set(four.slice(1))), false)
  assert.equal(hidden('1-0-0', v, new Set([...four.slice(1), '4-0-0', '4-1-0', '4-0-1', '4-1-1'])), true); assert.equal(hidden('1-0-0', { x: W * .6, y: .1, w: W * .2, h: .2 }, new Set(['2-1-1'])), true)
})
