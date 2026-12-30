'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const read = (p) => require('node:fs').readFileSync(p, 'utf8')
const digest = (data) => require('node:crypto').createHash('sha256').update(data).digest('hex')
const make = require('./world.js')
const engine = require('ordinary-hours')
const { state, arrival } = vm.runInNewContext(
  ['brush.js', 'road.js', 'sound.js'].map(read).join('\n') + '\n;({state:streetSoundState,arrival})'
)
const zero = { zoom: 0, turn: 0 }

test('packed, unpacked and rooftop masters agree with the ledger and SDK lock', () => {
  const html = read('index.html')
  const source = JSON.parse(read('../live/Sources.json'))
  const sandbox = { libraryAudio: {} }
  for (const [key, entry] of Object.entries(source.samples)) {
    assert(html.includes('src="../live/' + entry.path + '"'))
    vm.runInNewContext(read('../live/' + entry.path), sandbox)
    assert.equal(digest(Buffer.from(sandbox.libraryAudio[key], 'base64')), entry.sha256, key)
  }
  vm.runInNewContext(read('../live/audio/original.js'), sandbox)
  for (const id of ['day', 'evening', 'glass', 'rail']) {
    const data = Buffer.from(sandbox.streetRecordings[id], 'base64')
    assert(data.length > 10000 && data.toString('ascii', 0, 3) === 'ID3', id)
  }
  const lock = JSON.parse(read('../live/kit/sound.json'))
  for (const [file, sha] of Object.entries(lock.files)) assert.equal(digest(read('../live/kit/' + file)), sha)
})

test('green light, braking curve and projected near lane agree with the cars', () => {
  assert.equal(arrival({ stopped: true }), null)
  const own = { lane: 0, stop: 695, halt: 7, move: 19 }
  const at = 7 - (834 - 695) / 123 - 1
  assert(Math.abs(arrival({ ...own, age: at })) < 1e-6)
  const base = make(engine, '1274').at(260 * 86400 + 12 * 3600)
  const sample = (active, view = zero) => state({ ...base, active }, true, view)
  const near = {
    id: 1,
    kind: 'car',
    lane: 1,
    travel: require('./road.js').distance(797),
    speed: 146,
    cruise: 146,
  }
  const far = { id: 2, kind: 'car', lane: 0, x: 834 }
  const [one, two] = sample([near, far]).cars
  assert(one.near && one.x < one.to && two.x > two.to)
  assert(Math.abs(one.eta) < 0.015 && two.eta === 0)
  assert(sample([near], { zoom: 1, level: -0.35 }).cars[0].gain < one.gain)
  assert.equal(sample([{ ...far, stopped: true }]).cars.length, 0)
})

test('curb door, ignition and china are tied to visible actions', () => {
  const base = make(engine, '1274').at(26 * 86400 + 7232)
  const curb = { id: 'bay', kind: 'curb', slotX: 924, halt: 8, move: 60 }
  const sample = (e) => state({ ...base, active: [e] }, true, zero)
  const cues = (age) => sample({ ...curb, age }).events
  assert.equal(cues(59).find((e) => e.key === 'start').x, (924 - 835) / 1010)
  assert.equal(cues(57)[0].key, 'door')
  assert.equal(cues(23).length, 0)
  const dinner = { id: 'table', kind: 'meal', outside: 1, pair: true, age: 30, course: 30, table: 1 }
  const table = sample(dinner)
  assert(table.events.some((e) => e.key === 'glass1' && e.x > 0))
  assert.equal(table.tables, 1)
  assert.equal(sample({ ...dinner, outside: 0 }).tables, 0)
})

test('a year across four seeds, repeatable, silent on pause, no mutation or invalid coordinates', () => {
  let wheels = 0,
    steps = 0,
    doors = 0
  for (const seed of ['1274', 'Grand River', 'Campus Martius', 'Woodward']) {
    const world = make(engine, seed)
    for (let d = 0; d < 366; d++) {
      const t = d * 86400 + ((d * 13873) % 86400) + 0.67
      const f = world.at(t)
      const before = JSON.stringify(f.active)
      const s = state(f, true, zero)
      assert.deepEqual(state(f, true, zero), s)
      assert.equal(JSON.stringify(f.active), before)
      assert(Number.isFinite(s.feet + s.day + s.tables + s.spring + s.autumn + s.gust + s.rain + s.snow))
      assert(Math.abs(s.crowdPan) <= 1)
      for (const c of s.cars) {
        assert(Number.isFinite(c.eta + c.gain) && Math.max(Math.abs(c.x), Math.abs(c.to)) <= 1)
        assert(!f.active.find((e) => e.id === c.id).stopped)
        wheels++
      }
      for (const e of s.events) {
        assert(Math.abs(e.x) <= 1 && e.volume > 0)
        if (e.key === 'heel') steps++
        if (e.key === 'door') doors++
      }
      const paused = state(f, false, zero)
      assert.equal(paused.cars.length + paused.events.length, 0)
    }
  }
  assert(wheels && steps && doors)
})
