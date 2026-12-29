import test from 'node:test'
import assert from 'node:assert/strict'
import { Pace } from '../pace.js'
// how many steps the picture gets lighter in so many seconds, when every frame takes this long
const steps = (frame, seconds, p = new Pace(4)) => { for (let t = 0; t < seconds * 1000; t += frame) p.beat(frame, true); return p.step }
test('a quick computer keeps the finest picture', () => { assert.equal(steps(33, 60), 0); assert.equal(steps(40, 60), 0) })
test('a slow computer gets a lighter picture, and the slowest ones too', () => { for (const ms of [60, 100, 450, 900, 3000]) assert.equal(steps(ms, 25), 3, `${ms} ms a frame`) })
test('one hiccup, or a nap, changes nothing', () => { const p = new Pace(4); for (let i = 0; i < 600; i++) p.beat(i % 200 === 100 ? 4000 : 33, true); p.beat(8 * 36e5, true); for (let i = 0; i < 90; i++) p.beat(33, true); assert.equal(p.step, 0) })
test('a picture that stands still says nothing about the computer', () => { const p = new Pace(4); for (let i = 0; i < 100; i++) p.beat(700, false); assert.equal(p.step, 0) })
test('a phone starts one step lighter, and no step is past the last', () => { const p = new Pace(4, 1); assert.equal(p.step, 1); assert.equal(steps(500, 200, p), 3) })
