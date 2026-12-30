import '../three.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict'
const { STYLES, styleNamed, grainAt, chosen, after, withStyle } = await import('../styles.js')
test('it is oil unless another style is asked for by its name', () => { assert.equal(styleNamed('ink'), 'ink'); for (const s of [undefined, null, '', 'gouache ', 'afterglow', 'toString', '__proto__']) assert.equal(styleNamed(s), 'oil') })
test('the address wins over what was chosen last time, and nonsense in it does not', () => { assert.equal(chosen('?style=print', 'ink'), 'print'); assert.equal(chosen('?season=autumn', 'ink'), 'ink'); assert.equal(chosen('?style=neon', 'gouache'), 'gouache'); assert.equal(chosen('', null), 'oil'); assert.equal(chosen('?style=oil', 'ink'), 'oil') })
test('going from style to style passes every one and comes round', () => { let s = 'oil'; const seen = []; for (let i = 0; i < 4; i++) seen.push(s = after(s)); assert.deepEqual(new Set(seen), new Set(Object.keys(STYLES))); assert.equal(s, 'oil') })
test('the grain keeps its size on the screen while leaning in, and never jumps', () => {
  let last = null; for (let h = 1; h > .04; h *= .995) { const { scale, near } = grainAt(h), size = [1 / (scale * h), 1 / (2 * scale * h)]; assert.ok(size[0] <= 2 && size[0] >= .999 && near >= 0 && near <= 1); const now = { [scale]: 1 - near, [2 * scale]: near }
    if (last) for (const k of new Set([...Object.keys(now), ...Object.keys(last)])) assert.ok(Math.abs((now[k] ?? 0) - (last[k] ?? 0)) < .02, `a jump at ${h}`); last = now }
})
test('a style that was picked goes into the address, so that another season opens in it too', () => {
  assert.equal(withStyle('?style=ink&season=autumn', 'print'), '?style=print&season=autumn'); assert.equal(withStyle('', 'gouache'), '?style=gouache')
  assert.equal(withStyle('?style=ink', 'oil'), ''); assert.equal(withStyle('?at=9&style=ink', 'oil'), '?at=9')
  for (const name of Object.keys(STYLES)) assert.equal(chosen(withStyle('?style=ink', name), name), name)
})
