import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Train } from '../train.js'
import { terraceState } from '../terrace.js'
import { mixLevels } from '../detroit.js'
import { Roof, ROUND, SPOTS, garageVisit } from '../roof.js'
import { activityMix, DEFAULT_STREET_VOLUME } from '../kit/page/sound/adaptive.js'
import { whereabouts, ASPECT } from '../pieces.js'
import { SEASONS, plowed } from '../season.js'
const data = (file) => JSON.parse(readFileSync(new URL('../data/' + file + '.json', import.meta.url)))
const train = new Train(data('track'))
const view = { x: 0, y: 0, w: 16 / 9, h: 1 }
const scene = {
  view,
  t: 6,
  all: 12,
  run: 1,
  sky: 'clear',
  season: 'summer',
  plate: data('summer-view/plate'),
  list: [],
  tables: new Map(),
  walkers: [],
}
test('the terrace and tower load the same SDK controls and inherit the Street default', () => {
  const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
  const overlay = JSON.parse(read('../kit/overlay.json'))
  for (const file of ['page/overlay/controls.js', 'page/overlay/controls.css']) {
    const digest = createHash('sha256').update(read('../kit/' + file)).digest('hex')
    assert.equal(digest, overlay.files[file])
  }
  for (const [file, prefix] of [['../index.html', ''], ['../../first/index.html', '../live/']]) {
    const page = read(file)
    assert.ok(page.includes('href="' + prefix + 'kit/page/overlay/controls.css"'))
    assert.ok(page.includes('src="' + prefix + 'kit/page/overlay/controls.js"'))
    assert.equal(page.match(/LivingControls\.mount\(/g)?.length, 1)
    assert.doesNotMatch(page, /streetLevel\s*:\s*\d+/)
  }
})

test('a music adjustment never pins an old Street default or overwrites an explicit level', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const saved = new Map([['roof.streetLevel', '33'], ['roof.songLevel', '24'], ['tower.streetLevel', '11']])
  const storage = { getItem: k => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  function load(prefix) {
    const slider = (id, value) => ({
      id, value, defaultValue: value, get valueAsNumber() { return +this.value },
      setAttribute() {}, style: { setProperty() {} },
    })
    const ui = { songLevel: slider('songLevel', '30'), streetLevel: slider('streetLevel', String(100 * DEFAULT_STREET_VOLUME)),
      songLevelValue: {}, streetLevelValue: {} }
    mixLevels(id => ui[id], () => ({ levels: (...pair) => { ui.levels = pair } }), prefix)
    return ui
  }
  const roof = load('roof.')
  assert.deepEqual(roof.levels, [0.24, 0.2])
  assert.deepEqual(load('tower.').levels, [0.3, 0.11])
  roof.songLevel.value = '0'
  roof.songLevel.oninput()
  assert.equal(saved.size, 3)
  roof.streetLevel.value = '33'
  roof.streetLevel.oninput()
  assert.deepEqual(load('roof.').levels, [0, 0.33])
  storage.getItem = () => { throw Error('Storage unavailable') }
  assert.deepEqual(load('roof.').levels, [0.3, 0.2])
})

test('one crossing for two carriages, no train at night', () => {
  const at = (hour) => terraceState({ ...scene, list: train.at(hour, scene.t), all: hour }, true, true)
  assert.equal(at(12).events.length, 1)
  assert.equal(at(12).events[0].key, 'rail')
  assert.equal(at(12).events[0].offset, 6)
  assert.equal(at(3).events.length, 0)
})
test('ignore stopped vehicles, follow framing, and permit fixed listening', () => {
  const car = { kind: 'van', way: 'farmer', id: '1', x: -16, y: 36, v: 6.5, d: 0, brake: 0 }
  const shot = { ...scene, list: [car, { ...car, id: '2', v: 0 }], view: { x: 1.3, y: 0.13, w: 0.28, h: 0.17 } }
  const focused = terraceState(shot, true, true),
    fixed = terraceState(shot, true, false)
  assert.equal(focused.cars.length, 1)
  assert.equal(fixed.zoom, 0)
  assert(focused.zoom > 0.5 && focused.turn > 0)
  assert(focused.cars[0].gain < fixed.cars[0].gain)
})

test('the track view favors the bend and leaves offscreen glasses on the patio', () => {
  const shot = {
    ...scene,
    t: 0,
    list: train.at(12, 0),
    tables: new Map([['table', { s: { i: 0, x: 45.5, y: 46.5 }, fed: 1 }]]),
    view: { x: 0, y: 0, w: 0.605, h: 0.34 },
  }
  const focus = terraceState(shot, true, true)
  const fixed = terraceState(shot, true, false)
  assert.equal(focus.events[0].key, 'rail')
  assert(focus.events[0].volume > fixed.events[0].volume)
  assert.equal(focus.events.length, 1)
  assert.equal(fixed.events[1].key, 'glass0')
  assert(focus.tables < fixed.tables / 2)
  assert(focus.tables > 0)
})

test('only people and moving traffic in the crop count, including seated guests', () => {
  const guest = { i: 2, x: 45.5, y: 46.5 }
  const walker = { x: 0, y: 60, k: 1, v: 1.4 }
  const other = { x: 50, y: 45, k: 1, v: 1.4 }
  const tables = new Map([
    [
      'meal',
      {
        s: guest,
        fed: 1,
        who: [
          [guest, 1],
          [guest, 1],
        ],
      },
    ],
  ])
  const near = { kind: 'van', way: 'farmer', id: 1, x: -16, y: 36, v: 6.5, d: 0, brake: 0 }
  const shot = { ...scene, walkers: [walker, other, other], tables, list: [near, { ...near, v: 0, id: 2 }] }
  const wide = terraceState(shot, true, true)
  assert.equal(wide.activity.walkers, 3)
  assert.equal(wide.activity.diners, 2)
  assert.equal(wide.cars.length, 1)
  assert.equal(terraceState(shot, false, true).cars.length, 0)
  const lean = terraceState({ ...shot, view: { x: 0.6, y: 0, w: 0.31, h: 0.55 } }, true, true)
  assert.equal(lean.activity.walkers, 1)
  assert.equal(lean.activity.diners, 0)
  assert.equal(lean.cars[0].presence, 0)
  const alone = terraceState({ ...shot, walkers: [walker], view: { x: 0.6, y: 0, w: 0.31, h: 0.55 } }, true, true)
  assert.equal(lean.feet, alone.feet)
  assert.equal(lean.crowdPan, alone.crowdPan)
  assert(terraceState({ ...shot, walkers: [{ ...walker, v: 0 }] }, true, true).activity.walkers < 1)
})

test('a whole garage cycle has one approach, departure and two doors per car, with no street passes', () => {
  const roof = new Roof(data('roof'))
  roof.hourAt = () => 17.5
  const cues = new Map()
  for (let t = 0; t < 2 * SPOTS.length * ROUND; t += 0.25) {
    const garage = roof.at(t)
    const s = terraceState({ ...scene, t, garage }, true, true)
    const mix = activityMix(s)
    assert.equal(mix.movingCars, 0)
    assert.equal(mix.murmur, 0)
    assert(mix.walkers <= garage.folk.length)
    for (const e of s.events) {
      assert(Number.isFinite(e.volume) && e.volume > 0)
      if (e.key === 'door') assert(garage.cars.every(c => !c.v))
      if (e.key === 'stop') assert(garage.cars.some(c => c.v > 0 && c.on))
      if (e.key === 'start') assert(garage.cars.some(c => !c.v && c.on))
      cues.set(e.id, e.key)
    }
  }
  for (const [key, n] of [['stop', 1], ['start', 1], ['door', 2]])
    assert.equal([...cues.values()].filter(k => k === key).length, SPOTS.length * n, key)
})

test('garage sound follows the roof at its actual height, respects pause and fixed listening', () => {
  const roof = new Roof(data('roof'))
  roof.hourAt = () => 17.5
  const t = garageVisit(0) + 5
  const { deck, folk, cars } = roof.at(t)
  const car = cars.find(c => c.leaveAt != null)
  const [x, y] = whereabouts(scene.plate, [car.x, car.y, deck + 1])
  const focus = { x: x - .12, y: y - .07, w: .24, h: .14 }
  const away = { ...focus, x: 0 }
  const at = (t, view, moving = true, follow = true) =>
    terraceState({ ...scene, t, view, garage: roof.at(t) }, moving, follow)
  assert(folk.length > 0)
  assert(at(t, focus).activity.walkers > 0)
  assert(at(t, focus).events.some(e => e.key === 'heel'))
  assert.equal(at(t, away).activity.walkers, 0)
  const start = car.leaveAt - 1.7
  const engine = s => s.events.find(e => e.key === 'start')
  assert(engine(at(start, focus)).volume > engine(at(start, away, true, false)).volume)
  assert(!engine(at(start, away)))
  assert.equal(at(start, focus, false).events.length, 0)
  assert.equal(at(start + 3, view).events.length, 0)
})

test('steps crunch where snow lies, and click on a bare winter sidewalk', () => {
  const all = SEASONS.winter.day + 17, p = { x: 20, y: 60, z: 0, k: 1, v: 1.2, f: { id: 4 } }, [u, v] = whereabouts(scene.plate, [p.x, p.y, 1]), h = .1, view = { x: u - ASPECT * h / 2, y: v - h / 2, w: ASPECT * h, h }, steps = (snowy) => terraceState({ ...scene, all, season: 'winter', walkers: [p], view, snowy }, true, true).events.filter((e) => e.group === 'steps').map((e) => e.key)
  assert.deepEqual(steps(true), ['crunch']); assert.deepEqual(steps(false), ['heel']); assert.deepEqual(steps(undefined), ['crunch'])
})

test('a freshly covered lane softens the same pass after the flakes stop', () => {
  const car = { kind: 'van', way: 'farmer', id: 1, x: -16, y: 36, v: 6.5, d: 0, brake: 0 }
  const all = SEASONS.winter.day + 17
  const pass = road => terraceState({ ...scene, all, season: 'winter', road, list: [car] }, true, true)
  const covered = pass(plowed(all, 'snow')), clear = pass(plowed(all, 'clear'))
  assert.equal(covered.snow, 0)
  assert(covered.cars[0].gain < clear.cars[0].gain)
  assert.deepEqual(covered.activity, clear.activity)
})
