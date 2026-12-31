// Cars inside the garage. Whoever turns in from Gratiot works their way up, floor by floor, and takes a space on one of them; whoever parks on the roof has come the same way.
// Only what the windows show is worked out: a car passes along each floor and is out of sight in between, on the ramps. All of it follows from the clock, so any moment can be drawn on its own.
// As on the roof, u is metres along a wing's long wall and w metres out through it, so inside is below 0; a heading of 0 looks along u, a quarter turn looks out.
import { CYCLE } from './streets.js'
import { Way, upto } from './roof.js'
const Q = Math.PI / 2, WHEELS = 1.35, SLOW = 1.7, PACE = 3.6, AFTER = 4.6, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
/** somebody comes in every other round of the lights */
export const SLOT = 2 * CYCLE
const HOLD = .62          // how much of its turn a car stands in its space
/** the spaces that take turns: empty in the picture, and to be seen from the terrace. wing: the front one, with the shops, or the red one behind it. k: the floor */
export const BAYS = [{ wing: 'front', k: 4, u: 22.65 }, { wing: 'back', k: 6, u: 14.4 }, { wing: 'front', k: 2, u: 25.4 }, { wing: 'front', k: 6, u: 25.4 }, { wing: 'back', k: 7, u: 14.4 }, { wing: 'front', k: 0, u: 14.4 }, { wing: 'front', k: 3, u: 22.65 }, { wing: 'back', k: 6, u: 28.15 }, { wing: 'back', k: 7, u: 39.15 }, { wing: 'front', k: 5, u: 3.4 }]
/** and those taken as well while the roof is shut. slim: no more than a glimpse, in a narrow window with a pillar in it */
export const MORE = [{ wing: 'back', k: 6, u: 19.9 }, { wing: 'front', k: 5, u: 19.9 }, { wing: 'front', k: 4, u: 3.4 }, { wing: 'front', k: 7, u: 11.65, slim: true }, { wing: 'front', k: 3, u: 11.65, slim: true }]
// The front wing's floors: along the windows toward the mural's far end, in behind the cars there and up the ramp. The back wing's: along its open side, round the end of the wall, and up behind it
const LANE = { front: { w: -3.5, back: -14.2, u0: 32.75, u1: 56.6, r: 4, from: 45 }, back: { w: -7.7, u0: 6.5, r: 3.35, from: 66, to: 20 } }

/** along one floor, from out of sight to out of sight */
export function pass(wing) { const L = LANE[wing]
  if (wing === 'front') { const y = new Way(L.from, L.back, 0); upto(y, 0, L.u1 - L.r).turn(Q, L.r, 2.9); upto(y, 1, L.w - L.r).turn(Q, L.r, 2.9); upto(y, 0, L.u0 + L.r).turn(Q, L.r, 2.9); upto(y, 1, L.back + L.r).turn(Q, L.r, 2.9); return upto(y, 0, L.u0 + L.r + 4).timed() }
  const y = new Way(L.from, L.w, 2 * Q); upto(y, 0, L.u0).turn(2 * Q, L.r, 2.7); return upto(y, 0, L.to).timed() }
const LEAN = .42, WIDE = 6, TIGHT = 3.5, EASY = 7.5
// a space at the front with a column at its right shoulder: past that a little to the left, then over. From where the back wheels are level with it, and how far
const beside = (u) => { const over = Math.max(0, u + 1.25 - (4.6 + 8 * Math.ceil((u - 4.6) / 8))), lean = Math.acos(1 - over / 2 / EASY), start = -9.6; return { over, lean, start, end: start + 2 * EASY * Math.sin(lean) } }
const DEEP = -15.8, CLEAR = -12.9          // at the front: turning in from as far back as the wall allows, and backing out to where the nose is past the columns, so that it never swings into one. Neither shows from the terrace
/** into a space, and out of it again the same way */
export function park({ wing, u }) { const L = LANE[wing], stop = -3.9 - WHEELS
  if (wing === 'front') { const r = 2.6, { over, lean, start } = beside(u), y = new Way(u - over - r - 8, DEEP, 0); upto(y, 0, u - over - r).turn(Q, r); upto(y, 1, start, SLOW).turn(-lean, EASY, SLOW).turn(lean, EASY, SLOW); return upto(y, 1, stop, SLOW).timed() }
  // wide to the left first, or the nose would not clear the car next door
  const y = new Way(L.from, L.w, 2 * Q); upto(y, 0, u + TIGHT + 2 * WIDE * Math.sin(LEAN)); return upto(y.turn(LEAN, WIDE).turn(-LEAN, WIDE).turn(-Q, TIGHT), 1, stop, 1.4).timed() }
export function unpark({ wing, u }) { const L = LANE[wing], stop = -3.9 - WHEELS, y = new Way(u, stop, Q); y.shift(-1)
  if (wing === 'front') { const { lean, end } = beside(u); upto(y, 1, end, 1.1).turn(-lean, EASY, 1.1).turn(lean, EASY, 1.1); upto(y, 1, CLEAR, 1.1).turn(-Q, 3, 1.1); y.shift(1); y.legs.shift(); return upto(y, 0, u + 6).timed() }
  y.ahead(.1, 1.1).turn(Q, TIGHT, 1.1).shift(1); y.legs.shift(); y.turn(-LEAN, WIDE).turn(LEAN, WIDE); upto(y, 0, L.u0).turn(2 * Q, L.r, 2.7); return upto(y, 0, L.to).timed() }

const PASS = { front: pass('front'), back: pass('back') }, RAMP = { front: 3.4, back: 9 }, UNDER = 19          // seconds up a ramp; and for a floor of the back wing nobody sees
const FLOOR = { front: PASS.front.long + RAMP.front, back: PASS.back.long + RAMP.back }
// out of sight from the terrace, the whole length of a car: too far in, behind the back wing's wall, or past its right end
const hidden = (wing, { u, w, a }) => { const s = Math.abs(Math.sin(a)), c = Math.abs(Math.cos(a)), near = w + 2.45 * s + c, left = u - 2.45 * c - s; return wing === 'front' ? near < -12.9 : left > 56.8 || near < -12.6 && left > 8 }

export class Inside {
  /** plan: data/inside.json, measured from the scene. traffic, roof: who turns in from Gratiot, and who is on their way to the roof */
  constructor(plan, traffic, roof) { this.plan = plan; this.traffic = traffic; this.roof = roof; this.bays = [BAYS, MORE].map((list) => list.map((b) => ({ ...b, in: park(b), out: unpark(b) }))) }
  // onto the map, with the place of its light in the light map
  #put(out, who, wing, k, p, more) { if (hidden(wing, p)) return; const { o, t, n } = this.plan[wing], L = this.plan.light, c = Math.cos(p.a), s = Math.sin(p.a), row = L.rows.findIndex(([q, f]) => q === wing && f === k), next = L.rows[row + 1], deep = next?.[0] === wing && next[1] === k ? clamp((p.w - L.rows[row][2]) / (next[2] - L.rows[row][2])) : 0
    out.push({ id: who.id, wing, k, x: o[0] + p.u * t[0] + p.w * n[0], y: o[1] + p.u * t[1] + p.w * n[1], d: Math.atan2(c * t[1] + s * n[1], c * t[0] + s * n[0]), z: this.plan.base + k * this.plan.floor, kind: who.kind, color: who.color, v: p.v, brake: p.slows ? 1 : 0, on: 1, light: [L.x + clamp((p.u - .6) / L.step, 0, L.n - 1), L.y + row + deep], ...more }) }
  // up through these floors. at: the second they reach the first one; the last is left the same way as the others
  #climb(out, t, who, wing, from, to, at) { const i = Math.floor((t - at) / FLOOR[wing]); if (i >= 0 && i <= to - from) { const u = t - at - i * FLOOR[wing]; if (u < PASS[wing].long) this.#put(out, who, wing, from + i, PASS[wing].on(u)) } }
  /** when those bound for the roof reach the lowest floor */
  #ups(t) { return this.roof.coming(t - 8 * FLOOR.front, t + 9 * FLOOR.front).map((c) => ({ ...c, at: c.start - 8 * FLOOR.front - 1 })) }
  // nobody drives close behind another: whoever comes in with somebody just ahead or just behind lets them go by first
  #calm(at) { for (let n = 0; n < 4; n++) { const c = this.#ups(at).find((c) => at > c.at - 7 && at < c.at + 7); if (!c) return at; at = c.at + 7 } return at }
  // who comes in with the n-th round of the lights, where to, and when: at the lowest floor anybody can see, and in front of their space
  #stay(n) { const e = this.traffic.turns(n); if (!e) return null; const list = this.bays[n & 1], m = n >> 1, bay = list[((m % list.length) + list.length) % list.length], front = bay.wing === 'front', floor = front ? 0 : 5, at = this.#calm(e.at + AFTER) + (front ? 0 : 5 * UNDER), top = at + (bay.k - floor) * FLOOR[bay.wing] + (front ? FLOOR.front : 0)
    return { bay, who: { id: 'in-' + e.id, kind: e.kind, color: e.color }, floor, at, top, leaves: top + HOLD * list.length * SLOT } }
  /** the next one to back out of a space behind the front windows: a moment before that, and where to look */
  leaving(t) { const now = Math.floor(t / CYCLE), next = Array.from({ length: 2 * BAYS.length + 1 }, (_, i) => this.#stay(now - i)).filter((s) => s?.bay.wing === 'front' && !s.bay.slim && s.leaves >= t + 4).sort((a, b) => a.leaves - b.leaves)[0]; if (!next) return null
    const { bay: { k, u }, leaves } = next, { o, t: a, n } = this.plan.front, w = -4.5; return { t: leaves - 5, at: [o[0] + u * a[0] + w * n[0], o[1] + u * a[1] + w * n[1], this.plan.base + k * this.plan.floor + .8] } }
  /** every car that is inside and could be seen at second t, moving or in one of the spaces above */
  at(t) { const out = [], now = Math.floor(t / CYCLE)
    for (const c of this.#ups(t)) this.#climb(out, t, c, 'front', 0, 7, c.at)
    for (let n = now - 2 * BAYS.length; n <= now + 1; n++) { const s = this.#stay(n); if (!s || t < s.at) continue; const { bay, who, floor, at, top, leaves } = s, last = bay.wing === 'front' ? bay.k : bay.k - 1
      if (t < top) { if (last >= floor) this.#climb(out, t, who, bay.wing, floor, last, at); continue }
      const u = t - top, off = t - leaves; if (off <= 0) { const p = bay.in.on(u), stop = u > bay.in.long; this.#put(out, who, bay.wing, bay.k, p, { brake: stop ? u < bay.in.long + 1.5 ? 1 : 0 : p.slows ? 1 : 0, on: u < bay.in.long + 2 || off > -3 ? 1 : 0 }) }
      else if (off < bay.out.long) { const p = bay.out.on(off); this.#put(out, who, bay.wing, bay.k, p) } }
    return out }
}
