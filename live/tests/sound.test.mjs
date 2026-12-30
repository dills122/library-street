import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Train } from '../train.js'
import { terraceState } from '../terrace.js'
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
  assert(terraceState({ ...shot, walkers: [{ ...walker, v: 0 }] }, true, true).activity.walkers < 1)
})
