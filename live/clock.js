// What time it is in the picture. It opens live: Detroit's own clock, to the second, the same for everybody who looks. Any other moment is a visit, and live() comes back from it.
// Hours here ("all") are Detroit's wall clock, counted on from 1970 as if there were no time zones, so a day always starts at a multiple of 24.
import { sun, summer } from './day.js'
const HOUR = 36e5, EPOCH = Date.UTC(2026, 0, 1), fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Detroit', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
/** Detroit's wall clock at a real moment (ms) */
export const wall = (ms) => { const p = {}; for (const { type, value } of fmt.formatToParts(ms)) p[type] = +value; return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) + ((ms % 1000) + 1000) % 1000) / HOUR }
export const dayOf = (all) => Math.floor(all / 24) * 24, hourOf = (all) => all - dayOf(all)
export const timeLabel = (all) => { const m = Math.floor(hourOf(all) * 60 + 1e-6) % 1440; return `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'AM' : 'PM'}` }
/** when the sun comes up and goes down over the painting, in hours of the day. It is always 20 June */
export const SUN_TIMES = (() => { const up = (h) => sun(summer(h)).el > -.833, cross = (a, b) => { const day = up(b); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; up(m) === day ? b = m : a = m } return b }; return { rise: cross(4, 13), set: cross(13, 23) } })()
const LONG = 90 // seconds that a whole day takes when you watch one go by
export class Clock {
  constructor(now = () => Date.now()) { this.now = now; this.lag = 0; this.live() }
  /** back to this very moment */
  live() { this.mode = 'live'; this.running = true; this.rate = 1; this.lag = 0; this.last = this.now(); this.all = wall(this.last) }
  visit(all, running = this.running) { this.step(); this.mode = 'visit'; this.rate = 1; this.all = all; this.running = running }
  pause() { this.step(); if (this.mode === 'live') this.mode = 'visit'; this.running = !this.running }
  /** the whole day in a minute and a half, from before sunrise until one at night; people keep their own pace. done: what to do after it */
  watch(done) { this.step(); const d = dayOf(this.all), from = d + SUN_TIMES.rise - 1; this.done = done; this.mode = 'day'; this.running = true; this.all = from; this.end = d + 25; this.rate = (this.end - from) * 3600 / LONG }
  /** moves on to now. A visit waits while nobody looks; live never does */
  step() { const n = this.now(), gone = n - this.last; this.last = n; if (!this.running) this.lag += gone; else if (this.mode === 'live') this.all = wall(n); else { this.all += Math.min(gone, 500) * this.rate / HOUR; if (this.mode === 'day' && this.all >= this.end) { this.all = this.end; this.mode = 'visit'; this.rate = 1; this.done?.() } } return this.all }
  /** the clock that feet and wheels go by, in seconds. It keeps its pace whatever hour is shown, and stands still when paused */
  get t() { return (this.last - EPOCH - this.lag) / 1000 }
  set t(s) { this.lag = this.last - EPOCH - s * 1000 }
}
