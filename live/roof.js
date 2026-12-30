// The garage's roof: people come to their cars and leave, others come up the ramp and park. One thing at a time, and all of it follows from the clock, so any moment can be drawn on its own.
// Everything here is in metres along the building (u) and out toward Library Street (w, so the roof is below 0); a heading of 0 looks along u, a quarter turn looks at the street.
import { dice } from './people.js'
import { cars as share } from './hours.js'
const Q = Math.PI / 2, WHEELS = 1.35, SLOW = 1.7, PACE = 3.9, PULL = .85, FOOT = 1.22, SIT = 1.7
/** how long one coming or going has, in seconds */
export const ROUND = 75
/** The next driver to collect a car from the last space, beside the mural. */
export function garageVisit(t) {
  const cycle = 2 * SPOTS.length * ROUND
  const at = ((SPOTS.length - 1) * 2 + SPOTS.length) * ROUND
  return at + Math.ceil((t - at) / cycle) * cycle
}
const UP = 55.1, CROSS = 54.8, BACK = -26.1, BOTTOM = 16          // the way past the mural, in and out, the way along the back, and where on the ramp a car is out of sight
/** the spaces that take turns, all of them empty in the picture. nose: which way a car stands there. bay: it is backed into */
export const SPOTS = [{ u: 46.72, w: -15.65, nose: Q, bay: true }, { u: 36.27, w: -21.2, nose: Q }, { u: 49.72, w: -3.8, nose: Q }, { u: 41.47, w: -21.2, nose: Q }, { u: UP, w: -3.8, nose: Q }]
const KINDS = ['suv', 'sedan', 'hatch', 'suv', 'hatch', 'sedan'], PAINTS = ['#15171b', '#c3c6c8', '#2b3442', '#7a1d1a', '#e8e6e1', '#4b5054', '#1f3450', '#8b8f92', '#33463f', '#b8b4a8']
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k

/** a way for the back wheels, laid step by step. The car's middle is a little ahead of them */
class Way {
  constructor(u, w, a) { this.p = [[u, w, a]]; this.legs = [[1, 0]]; this.gear = 1; this.top = [SLOW] }
  get end() { return this.p.at(-1) }
  #step(d, bend, top) { const [u, w, a] = this.end, b = a + bend / 2, s = this.gear * d; this.p.push([u + Math.cos(b) * s, w + Math.sin(b) * s, a + bend]); this.top.push(top) }
  ahead(l, top = PACE) { const n = Math.max(1, Math.round(l / .1)); if (l > 1e-6) for (let i = 0; i < n; i++) this.#step(l / n, 0, top); return this }
  /** turn by an angle at this radius */
  turn(angle, r, top = 2.3) { const n = Math.ceil(Math.abs(angle) * r / .1); for (let i = 0; i < n; i++) this.#step(Math.abs(angle) * r / n, angle / n, top); return this }
  /** stop, and go on in the other direction: 1 ahead, -1 back */
  shift(gear) { this.gear = gear; this.legs.push([gear, this.p.length - 1]); return this }
  /** when it is where: away from a stop and up to one gently, slower through a turn */
  timed() { const { p, legs, top } = this, n = p.length, at = [0]; this.leg = []; for (let k = 0; k < legs.length; k++) { const a = legs[k][1], b = legs[k + 1]?.[1] ?? n - 1, v = new Float64Array(b - a + 1), d = (i) => Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), most = legs[k][0] < 0 ? 1.3 : 9
      for (let i = 1; i < v.length; i++) v[i] = Math.min(top[a + i], most, Math.sqrt(v[i - 1] ** 2 + 2 * PULL * d(a + i))); v[v.length - 1] = 0; for (let i = v.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * PULL * d(a + i + 1)))
      if (k) at[a] += 1; const from = at[a]; for (let i = 1; i < v.length; i++) at[a + i] = at[a + i - 1] + 2 * d(a + i) / Math.max(v[i] + v[i - 1], .08); this.leg.push({ from, to: at[b], gear: legs[k][0], v, a }) }
    this.at = at; this.long = at.at(-1); return this }
  /** t seconds in: where the car's middle is, which way it looks, how fast it goes */
  on(t) { const { at, p } = this; t = clamp(t, 0, this.long); let a = 0, b = at.length - 1; while (b - a > 1) { const m = a + b >> 1; at[m] <= t ? a = m : b = m }
    const L = this.leg.findLast((l) => t >= l.from) ?? this.leg[0], idle = t > L.to || t < L.from, k = idle ? 0 : clamp((t - at[a]) / (at[b] - at[a] || 1)), [i, j] = [p[a], p[b]], c = mix(i[2], j[2], k), v = idle ? 0 : mix(L.v[a - L.a] ?? 0, L.v[b - L.a] ?? 0, k)
    return { u: mix(i[0], j[0], k) + Math.cos(c) * WHEELS, w: mix(i[1], j[1], k) + Math.sin(c) * WHEELS, a: c, v, gear: L.gear, slows: !idle && (L.v[b - L.a] ?? 0) < (L.v[a - L.a] ?? 0) - 1e-3 } }
}
const upto = (way, axis, goal, top) => way.ahead(Math.abs(goal - way.end[axis]), top)

/** up the ramp, along the back, past the mural, and into a space */
export function arrive(s) { const y = new Way(BOTTOM, BACK, 0), rear = s.w - Math.sin(s.nose) * WHEELS
  if (s.w < -18.5) { const r = 3.5; upto(y, 0, s.u - r); y.turn(Q, r); return upto(y, 1, rear, SLOW).timed() }
  upto(y, 0, UP - 4.2).turn(Q, 4.2)
  if (s.bay) { upto(y, 1, -13).turn(Q, 4); upto(y, 0, s.u - 4, 2.4).shift(-1); y.turn(-Q, 4); return upto(y, 1, rear, 1).timed() }
  const over = UP - s.u; if (over < .3) return upto(upto(y, 1, -12), 1, rear, SLOW).timed()
  const r = 4, q = Math.acos(clamp(1 - over / 2 / r, -1, 1)); upto(y, 1, -14.6).turn(q, r).turn(-q, r); return upto(y, 1, rear, SLOW).timed() }
/** out of a space and away down the ramp, the way the arrows point */
export function leave(s) { const y = new Way(s.u, s.w - Math.sin(s.nose) * WHEELS, s.nose)
  if (s.w < -18.5) { y.shift(-1); y.ahead(Math.abs(y.end[1] - 3.4 - BACK), 1).turn(Q, 3.4).shift(1); y.legs.shift(); return upto(y, 0, BOTTOM).timed() }
  if (s.bay) upto(y, 1, -12.7, 1.6).turn(-Q, 4); else { y.shift(-1); y.ahead(.1, 1).turn(-Q, 3.5).ahead(Math.max(0, y.end[0] - CROSS + 4), 1).shift(1); y.legs.shift() }
  upto(y, 0, CROSS - 3.8).turn(-Q, 3.8); upto(y, 1, BACK + 3.8).turn(-Q, 3.8); return upto(y, 0, BOTTOM).timed() }

/** a walk with its corners rounded off, a step every 20 cm */
function stroll(points) { const p = [points[0]]; for (let i = 1; i < points.length - 1; i++) { const [a, b, c] = [points[i - 1], points[i], points[i + 1]], l = Math.hypot(a[0] - b[0], a[1] - b[1]), m = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(.9, l / 2, m / 2), A = [b[0] + (a[0] - b[0]) / l * r, b[1] + (a[1] - b[1]) / l * r], C = [b[0] + (c[0] - b[0]) / m * r, b[1] + (c[1] - b[1]) / m * r]; for (let k = 0; k <= 6; k++) { const t = k / 6; p.push([0, 1].map((e) => (1 - t) ** 2 * A[e] + 2 * t * (1 - t) * b[e] + t * t * C[e])) } } p.push(points.at(-1))
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const spot = (d) => { d = clamp(d, 0, s.at(-1)); let i = 1; while (i < s.length - 1 && s[i] < d) i++; const k = (d - s[i - 1]) / (s[i] - s[i - 1] || 1); return [mix(p[i - 1][0], p[i][0], k), mix(p[i - 1][1], p[i][1], k)] }
  return { long: s.at(-1), on: (d) => { const [u, w] = spot(d), a = spot(d - .45), b = spot(d + .45); return { u, w, a: Math.atan2(b[1] - a[1], b[0] - a[0]) } } } }
/** from the door in the mural to a car's own door. side: 1 the driver's, -1 the other */
export function walk(s, door, side) { const gap = s.u + side * 1.3, [x, y] = door, out = [[x, y + .1], [x - .1, y + .75], [57, -7.1 + .3 * side]], sill = s.w + .25
  if (s.w < -18.5) return stroll([...out, [CROSS + .3 * side, -9], [CROSS + .3 * side, -24.3 - .3 * side], [gap, -24.6 - .3 * side], [gap, sill]])
  return s.bay ? stroll([...out, [gap + .2, -11.6 + .3 * side], [gap, -12.6], [gap, sill]]) : stroll([...out, [gap, -7 - .3 * side], [gap, sill]]) }

export class Roof {
  /** plan: data/roof.json, measured from the scene */
  constructor(plan, seed = 7) { this.plan = plan; this.roll = dice(seed); this.ways = SPOTS.map((s) => ({ in: arrive(s), out: leave(s), feet: [1, -1].map((e) => walk(s, plan.door, e)) })) }
  /** the hour at any second of the clock; set by the page. share: how busy an hour is */
  hourAt = () => 21.4667
  share = share
  // onto the map everybody else uses
  #world({ u, w, a }) { const { o, t, n } = this.plan, c = Math.cos(a), s = Math.sin(a); return { x: o[0] + u * t[0] + w * n[0], y: o[1] + u * t[1] + w * n[1], d: Math.atan2(c * t[1] + s * n[1], c * t[0] + s * n[0]) } }
  // the ramp: how far below the roof, and how steeply the car stands
  #deep(u, a) { const { ramp } = this.plan, d = Math.max(0, ramp.u[1] - u), soft = 3, z = d < soft ? d * d / 2 / soft : d - soft / 2; return { z: -ramp.drop * z, tip: ramp.drop * Math.min(1, d / soft) * Math.cos(a) } }
  // who is in the n-th car of a space, and what it looks like
  #who(k, n) { const r = (q) => this.roll('roof', k, n, q), two = r('two') < .35; return { id: `roof${k}-${n}`, kind: KINDS[Math.floor(r('kind') * KINDS.length)], color: PAINTS[Math.floor(r('paint') * PAINTS.length)], folk: [0, ...(two ? [1] : [])].map((i) => ({ id: `roof${k}-${n}-${i}`, side: i, pace: FOOT * (.92 + .2 * r('pace' + i)), stride: 1.24 + .14 * r('stride' + i) })), late: r('late'), soon: r('soon') } }
  // somebody on foot. s: seconds since they set off. home: from the car to the door
  #foot(f, way, s, home) { const on = way.feet[f.side], d = clamp(s * f.pace, 0, on.long), p = on.on(home ? on.long - d : d); return { ...p, d, a: home ? p.a + Math.PI : p.a, side: f.side ? -1 : 1 } }
  /** what is up there at second t: cars, parked and moving, and people on foot. fade: how much of somebody is there. sit: getting in or out, 1 is in the seat */
  at(t) { const cars = [], folk = [], N = SPOTS.length, { z: deck, door } = this.plan
    SPOTS.forEach((s, k) => { const way = this.ways[k], first = 2 * k, n = Math.floor((t / ROUND - first) / (2 * N)), from = ((n * 2 * N) + first) * ROUND, back = from + N * ROUND; if (t >= back + ROUND) return
      const who = this.#who(k, n); if (this.roll('comes', k, n) >= .06 + .94 * this.share(this.hourAt(from))) return
      const walks = who.folk.map((f) => way.feet[f.side].long / f.pace + SIT), put = (p, more) => { const q = this.#deep(p.u, p.a), m = this.#world(p); cars.push({ id: who.id, ...m, z: q.z, tip: q.tip, kind: who.kind, color: who.color, v: p.v, brake: 0, on: 0, ...more }) }
      const feet = (f, u, home) => { /* u: seconds since the first step or, on the way home, since the door opened */ const len = way.feet[f.side].long / f.pace, w = home ? u - SIT : u, sit = home ? 1 - clamp(u / SIT) : clamp((u - len) / SIT); if (u < 0 || (home ? w > len : sit >= 1)) return
        const p = this.#foot(f, way, w, home), e = ease(sit), q = this.#world({ u: p.u - p.side * .75 * e, w: p.w, a: sit > 0 ? mix(p.a, p.a + Math.atan2(Math.sin(s.nose - p.a), Math.cos(s.nose - p.a)), ease(clamp(sit * 1.5))) : p.a }), gone = Math.hypot(p.u - door[0], p.w - door[1])
        folk.push({ id: f.id, ...q, z: 0, walked: p.d, go: sit > 0 ? 0 : clamp(Math.min(w, len - w) / .5, .0, 1), stride: f.stride, sit, at: sit > 0 ? 'car' : gone < .5 ? 'door' : 'way', fade: Math.min(clamp((1 - sit) * 2.2), clamp((gone - .1) / .75)) }) }
      if (t < back) { const start = from + 2 + 8 * who.late, u = t - start, long = way.in.long; if (u < 0) return
        const p = way.in.on(u), stop = u > long; put(p, { parkAt: start + long, doorAt: start + long + 2.2 + SIT + 1.1 * (who.folk.length - 1), brake: stop ? u < long + 1.5 ? 1 : 0 : p.slows ? 1 : 0, on: u < long + 2 ? 1 : 0 }); who.folk.forEach((f, i) => feet(f, u - long - 2.2 - 1.1 * i, true)) }
      else { const start = back + 1 + 6 * who.soon, late = Math.max(...walks), u = t - start, off = u - late - 1.1 - 2.6, p = way.out.on(Math.max(0, off)); if (off > way.out.long) return
        who.folk.forEach((f, i) => feet(f, u - 1.1 * i, false)); put(p, { leaveAt: t - off, doorAt: start + Math.max(...walks.map((v, i) => v + 1.1 * i)), brake: off > -1.6 && off < .2 || off > 0 && p.slows ? 1 : 0, on: off > -1.8 ? 1 : 0 }) } })
    return { cars, folk, deck } }
}
