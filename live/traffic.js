// Slow cars. Everything follows from the clock: the cars that come with each round of the lights are worked out from scratch and remembered.
import { dice } from './people.js'
import { cars as share } from './hours.js'
import { CYCLE, LANES, SIZE, go, opens } from './streets.js'
const STEP = .2, COLORS = ['#15171b', '#c3c6c8', '#2b3442', '#7a1d1a', '#d8d5cd', '#4b5054', '#1f3450', '#8b8f92', '#9a2a20', '#33463f'], KINDS = ['suv', 'sedan', 'hatch', 'suv', 'van', 'sedan', 'suv', 'truck']
const INTO = LANES.find((L) => L.ways.some((w) => w.name === 'gratiot garage'))
export class Traffic {
  constructor(seed = 5) { this.roll = dice(seed); this.known = new Map() }
  /** the hour at any second of the clock that wheels go by; set by the page */
  hourAt = () => 21.4667
  /** is the garage's roof shut at this hour? Then its visitors look for a space inside too, and somebody turns in every round, not every other */
  shut = () => false
  #group(L, k) { const hour = this.hourAt(k * CYCLE), full = share(hour), more = L === INTO && k % 2 !== 0 && this.shut(hour), key = L.name + k + (full < .98 ? ':' + Math.round(full * 20) : '') + (more ? '+' : ''); let g = this.known.get(key); if (g) return g
    const roll = (...q) => this.roll(...q), light = L.ways[0].stops[0], open = k * CYCLE + opens(light.street, 0), many = Math.floor(Math.min(1.1, full) * L.many * (.6 + .8 * roll(key, 'many')) + roll(key, 'odd')), cars = []
    for (let i = 0; i < many; i++) { let q = roll(key, i, 'way'), w = 0; while (w < L.ways.length - 1 && (q -= L.ways[w].share) > 0) w++; cars.push({ id: key + '-' + i, w, way: L.ways[w], enter: open - light.at / 7.4 + L.first + L.over * (i + .15 + .7 * roll(key, i, 'gap')) / many, v0: 6.7 + 1.3 * roll(key, i, 'pace'), kind: KINDS[Math.floor(roll(key, i, 'kind') * KINDS.length)], color: COLORS[Math.floor(roll(key, i, 'paint') * COLORS.length)], d: 0, v: 0, D: [], A: [], next: 0 }) }
    // every other round one of them turns in at the garage, if it fits a space there
    const in_ = L.ways.findIndex((w) => w.name === 'gratiot garage'), one = (k % 2 === 0 || more) && in_ > 0 && roll(key, 'parks') < .9 && cars.find((c) => c.kind === 'suv' || c.kind === 'sedan' || c.kind === 'hatch'); if (one) { one.w = in_; one.way = L.ways[in_] }
    let left = cars.length, t = left ? cars[0].enter : 0
    for (let i = 0; left && i < 2400; i++, t += STEP) for (let j = 0; j < cars.length; j++) { const c = cars[j], { stops, path, top } = c.way; if (t < c.enter || c.done) continue; if (!c.D.length) { c.from = t; c.v = Math.min(c.v0, top[0]) }
      // whoever is next ahead on the same way
      let gap = 1e3, dv = 0; for (let q = j - 1; q >= 0; q--) { const f = cars[q]; if (f.done || f.d <= c.d || f.d - 2.6 > c.way.parts[f.w]) continue; gap = f.d - c.d - (SIZE[f.kind][0] + SIZE[c.kind][0]) / 2 - .3; dv = c.v - f.v; break }
      while (c.next < stops.length && c.d > stops[c.next].at + .6) c.next++; const s = stops[c.next]; if (s && !go(s.street, t)) { const l = s.at - c.d; if (l < gap && l > c.v * c.v / 7 - .4) { gap = Math.max(.1, l + 1.6); dv = c.v } }
      const v0 = Math.min(c.v0, top[Math.min(top.length - 1, Math.round(c.d * 2))]), want = 2 + Math.max(0, c.v * 1.3 + c.v * dv / 3.1); let a = 1.35 * (1 - (c.v / v0) ** 4 - (want / Math.max(gap, .3)) ** 2); a = Math.max(-4.5, a); c.D.push(c.d); c.A.push(a); const v = Math.max(0, c.v + a * STEP); c.d += (c.v + v) / 2 * STEP; c.v = v; if (c.d > path.length) { c.done = 1; left-- } }
    g = cars.filter((c) => c.D.length > 1); this.known.set(key, g); if (this.known.size > 90) this.known.delete(this.known.keys().next().value); return g }
  /** who turns in at the garage in the k-th round of the lights, and at which second they are inside; nobody: null */
  turns(k) { const c = this.#group(INTO, k).find((c) => c.way.name === 'gratiot garage'); return c ? { id: c.id, kind: c.kind, color: c.color, at: c.from + (c.D.length - 3) * STEP } : null }
  /** every car on the street at one moment */
  at(t) { const out = [], k = Math.floor(t / CYCLE); for (const L of LANES) for (let q = k - 3; q <= k + 1; q++) for (const c of this.#group(L, q)) { const u = (t - c.from) / STEP, i = Math.floor(u); if (i < 1 || i >= c.D.length - 2) continue
    const f = u - i, [a, b, e, g] = [c.D[i - 1], c.D[i], c.D[i + 1], c.D[i + 2]], d = b + .5 * f * (e - a + f * (2 * a - 5 * b + 4 * e - g + f * (3 * (b - e) + g - a))), brake = Math.min(1, Math.max(0, -(c.A[i] * (1 - f) + c.A[i + 1] * f) * .9)), v = (e - b) / STEP; out.push({ id: c.id, from: c.from, way: c.way.name, ...c.way.path.on(d), kind: c.kind, color: c.color, brake: v < .3 ? 1 : brake, v }) } return out }
}
