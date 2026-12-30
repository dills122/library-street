// The guests at the tables come out of their shop's door, walk to their chair and sit down, and go back in the same way.
// Like everybody here they follow from the clock alone: nothing is stored but what has been worked out already.
import { wants } from './hours.js'
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), ramp = (a, b, v) => ease(clamp((v - a) / (b - a)))
const turn = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k }
const LONG = 90, DOWN = 1.5 // no walk to a table takes longer than this many seconds; how long sitting down takes
/** who sits together */
export const party = (s) => s.at + (s.at === 'table' ? Math.round(s.table[0] * 3) * 1000 + Math.round(s.table[1] * 3) : s.i)
/** from A to B in a few steps, u seconds after setting off: turn, stroll over, turn */
export const time = (A, B) => { const l = Math.hypot(B.x - A.x, B.y - A.y); return (l > .2 ? .9 : .7) + l / .62 }
export function over(A, B, u) { const X = B.x - A.x, Y = B.y - A.y, l = Math.hypot(X, Y), T = time(A, B), k = ease(clamp(u / T)), go = l > .2 && u > 0 && u < T ? Math.sin(Math.PI * clamp(u / T)) * .75 : 0, way = l > .2 ? Math.atan2(Y, X) : null; return { x: A.x + X * k, y: A.y + Y * k, d: way == null ? turn(A.d, B.d, k) : turn(turn(A.d, way, ramp(0, .35 * T, u)), B.d, ramp(.65 * T, T, u)), walked: l * k, go } }

export class Diners {
  constructor(cast, ways) { this.cast = cast; this.ways = Object.fromEntries(Object.entries(ways).map(([k, r]) => [k, cast.measure(r)])); const tables = new Map(); this.guests = new Map(cast.seats.filter((s) => ways['in s' + s.i]).map((s) => { const id = party(s), n = tables.get(id) ?? 0; tables.set(id, n + 1); return [s, { s, id, name: 's' + s.i, wait: 1.5 * n, pace: .86 + .16 * cast.roll('guest', s.i), known: new Map() }] })) }
  /** the last time they changed their mind, to the second, and whether they would like to be out here */
  #mind(q, now) { const n = Math.floor(now), want = (k) => { let v = q.known.get(k); if (v === undefined) { if (q.known.size > 400) q.known.clear(); q.known.set(k, v = wants(q.id, k / 3600)) } return v }, out = want(n); for (let k = n; k > n - LONG; k--) if (want(k - 1) !== out) return { out, since: now - k - q.wait }; return { out, since: LONG } }
  #trip(q, way, t0, now) { const { s } = q; return this.cast.trip(q.name + way + Math.round(now), 2e6 + s.i, this.ways[way], t0, { pace: q.pace, folk: [{ id: 'seat' + s.i, w: s.look, off: 0, back: 0, stride: 1.26, ph: this.cast.roll('step', s.i) }] }) }
  /** walk goes in with the crowd; still is drawn at the tables: { s, x, y, d, down, go, walked, fed } */
  stage(all, t) { const walk = [], still = [], now = all * 3600
    for (const q of this.guests.values()) { const { s } = q, { out, since } = this.#mind(q, now), k = s.look.k, F = { x: s.x + .42 * k * Math.cos(s.d), y: s.y + .42 * k * Math.sin(s.d), d: s.d }, come = 'in ' + q.name, leave = q.name + ' out', go = (way, u) => { const g = this.#trip(q, way, t - u, now - u), w = this.cast.where(g, g.t0 + u); if (w) walk.push({ g, w, T: g.t0 + u, who: q.name, k: way === come ? ramp(0, 1.4, u) : ramp(0, 1.4, g.lasts - u) }); return w ? null : u - g.lasts }
      if (out) { if (since < 0) continue; const u = since >= LONG - q.wait ? LONG : go(come, since); if (u === null) continue; const R = this.ways[come], A = this.cast.stand(R, R.length), T = time(A, F); still.push({ s, ...over(A, F, u), down: ramp(T, T + DOWN, u), calm: ramp(T + .6, T + 3, u), fed: ramp(T + 12, T + 15, u) }) }
      else { if (since >= LONG) continue; const u = since - DOWN, Z = this.cast.stand(this.ways[leave], 0), T = time(F, Z); if (u < DOWN) still.push({ s, ...F, go: 0, walked: 0, down: 1 - ramp(0, DOWN, u), calm: 1 - ramp(-1.3, 0, u), fed: 1 - ramp(-1.3, DOWN, u) }); else if (u < DOWN + T) still.push({ s, ...over(F, Z, u - DOWN), down: 0, calm: 0, fed: 0 }); else go(leave, u - DOWN - T) } }
    return { walk, still } }
}
