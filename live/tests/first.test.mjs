import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
const at = (f) => new URL('../' + f, import.meta.url), text = (f) => readFileSync(at(f), 'utf8')
test('the page asks for every script it needs at once, and for no other', () => {
  const all = new Set(), follow = (f) => { if (all.has(f)) return; all.add(f); for (const [, m] of text(f).matchAll(/^\s*(?:import|export)[^'"\n]*from\s*['"]([^'"]+)['"]/gm)) follow(m === 'three' ? 'vendor/three.module.js' : new URL(m, 'x://x/' + f).pathname.slice(1)) }
  follow('main.js'); follow('start.js'); const page = text('index.html'), asked = [...page.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]); assert.deepEqual(asked.toSorted(), [...all].sort()); assert.ok(page.indexOf('importmap') < page.indexOf('modulepreload'), 'some browsers ignore the import map otherwise')
})
test('what is asked for ahead is there', async () => {
  const { SEASONS } = await import('../season.js'), src = text('stage.js'), files = eval(/static files = (.*)/.exec(src)[1])
  for (const [k, { own }] of Object.entries(SEASONS)) for (const f of [...['place.json', 'sky.json', 'sky.bin.gz'], ...['shade.json', 'shapes.bin', 'shade-trees.bin'].map((f) => (own.includes(f) ? k + '/' : '') + f + (f.endsWith('.bin') ? '.gz' : '')), ...files(k + '-view')]) assert.ok(existsSync(at('data/' + f)), f)
})
test('there is a painting to look at for every hour of the year', async () => {
  const { glimpse } = await import('../glimpse.js'), { SKIES } = await import('../season.js'), seen = new Set(), from = Date.UTC(2027, 0, 1) / 36e5
  for (let h = 0; h < 365 * 24; h += 1.5) for (const sky of h % 5 ? ['any'] : Object.keys(SKIES)) seen.add(glimpse(from + h, sky)); for (const n of seen) for (const s of ['', '-s']) assert.ok(existsSync(at(`data/stills/${n}${s}.webp`)), n + s); assert.equal(seen.size, 56)
  assert.equal(glimpse(from + 171 * 24 + 23.9, 'any'), 'summer-night'); assert.equal(glimpse(from + 172 * 24 + .3, 'any'), 'summer-night'); assert.equal(glimpse(from + 172 * 24 + 2.2, 'any'), 'summer-late')
})
