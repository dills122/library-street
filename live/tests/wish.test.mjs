import { test } from 'node:test'; import assert from 'node:assert/strict'
import { wanted, leave, take, saved } from '../wish.js'
import { fromKey } from '../clock.js'
const now = fromKey('2026-12-30') + 13.5, ask = (s) => wanted(new URLSearchParams(s), now)
test('nothing asked for is live', () => { assert.deepEqual(ask(''), { all: null, sky: 'any' }); assert.deepEqual(ask('live=1'), { all: null, sky: 'any' }) })
test('a season is a day in it at this hour, and the season it is now is now', () => { assert.equal(ask('season=autumn').all, fromKey('2026-10-18') + 13.5); assert.equal(ask('season=spring&at=9').all, fromKey('2026-05-05') + 9); assert.equal(ask('season=winter').all, null); assert.equal(ask('season=winter&at=17.33').all, fromKey('2026-12-30') + 17.33) })
test('a date is that date, whatever season is asked for', () => { assert.equal(ask('date=2027-05-05&at=9.5').all, fromKey('2027-05-05') + 9.5); assert.equal(ask('date=2026-07-04&season=winter').all, fromKey('2026-07-04') + 13.5) })
test('nonsense is not listened to', () => { for (const s of ['date=soon', 'season=monsoon', 'at=noon', 'at=31', 'at=-2', 'date=2027-02-30', 'date=9999999-01-01', 'sky=frogs']) assert.deepEqual(ask(s), { all: null, sky: 'any' }, s) })
test('weather to order', () => { assert.equal(ask('sky=snow').sky, 'snow'); assert.equal(ask('sky=clear').sky, 'clear'); for (const k of ['gray', 'dusting', 'after', 'thaw']) assert.equal(ask('sky=' + k).sky, k); for (const k of ['rain', 'any', 'toString', '']) assert.equal(ask('sky=' + k).sky, 'any') })
test('a wish survives the page opening again, once, also where nothing may be stored', () => {
  const kept = new Map(), shelf = { setItem: (k, v) => kept.set(k, String(v)), getItem: (k) => kept.get(k) ?? null, removeItem: (k) => kept.delete(k) }, shut = {}
  for (const w of [{ sessionStorage: shelf, name: '' }, { get sessionStorage() { throw new Error('SecurityError') }, name: '' }, { sessionStorage: shut, name: 'someone else’s' }]) { leave({ season: 'autumn', at: 9 }, w); assert.equal(take(w)?.toString(), 'season=autumn&at=9'); assert.equal(take(w), null) }
  assert.equal(take({ sessionStorage: shelf, name: 'the frame' }), null)
})
const link = (s) => { const q = saved(s); return q && wanted(q, now) }
test('a link saved in the first version of this painting opens at its date and hour', () => {
  const { all, ...rest } = link('#at=3432352&seed=1274'); assert.ok(Math.abs(all - fromKey('2026-12-15') - 17 - 25 / 60 - 52 / 3600) < 1e-6); assert.deepEqual(rest, { sky: 'any' })
})
test('the weather and the pause come along, the seed and the tour do not', () => {
  assert.deepEqual(link('#at=0.0000&seed=abc&weather=snow&style=gouache&still=1'), { all: fromKey('2026-11-06'), sky: 'snow', paused: true })
  assert.equal(link('#at=60&weather=clear').sky, 'clear'); assert.equal(link('#at=60&weather=rain').sky, 'any'); assert.equal(link('#at=-86400&year=2&elapsed=30').all, fromKey('2026-11-05'))
})
test('an address with no such moment in it is nobody’s old link', () => { for (const s of ['', '#', '#top', '#at=', '#at=soon', '#at=9e99', '#seed=1274', '#at=Infinity']) assert.equal(saved(s), null, s) })
