// People who stop somewhere for a while: two friends talking on the corner, somebody on a bench.
// They walk up from a place nobody can see into, stay, and walk off again. Nobody fades in on the spot.
// Everything follows from the clock, so any moment can be drawn on its own and everybody sees the same one.
const TAU = Math.PI * 2
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const ease = k => k * k * (3 - 2 * k)
const ramp = (a, b, v) => ease(clamp((v - a) / (b - a)))
const turn = (a, b, k) => {
  let d = (b - a) % TAU
  if (d > Math.PI) d -= TAU
  if (d < -Math.PI) d += TAU
  return a + d * k
}

/** no walk here takes longer than this many seconds, waiting at the lights included */
export const LONGEST = 300
/** whoever could not stay this many seconds does not set off at all */
const LEAST = LONGEST + 120
/** how long sitting down and getting up take */
const DOWN = 1.5

/** the seconds it takes to go from A to B in a few steps: turn, stroll over, turn */
export const time = (A, B) => {
  const l = Math.hypot(B.x - A.x, B.y - A.y)
  return (l > .2 ? 1.8 : 1.2) + l / .62
}
/** where somebody is u seconds after they began those steps */
export function over(A, B, u) {
  const X = B.x - A.x, Y = B.y - A.y, l = Math.hypot(X, Y), T = time(A, B), k = ease(clamp(u / T))
  const go = l > .2 && u > 0 && u < T ? Math.sin(Math.PI * clamp(u / T)) * .75 : 0
  const way = l > .2 ? Math.atan2(Y, X) : null
  const d = way == null ? turn(A.d, B.d, k) : turn(turn(A.d, way, ramp(0, .35 * T, u)), B.d, ramp(.65 * T, T, u))
  return { x: A.x + X * k, y: A.y + Y * k, d, walked: l * k, go }
}

/** the same way, walked from its other end: points are x, y, room on the left, room on the right */
export function back(route) {
  const points = route.points.map(([x, y, left, right, ...more]) => [x, y, right, left, ...more]).reverse()
  let length = 0
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
  const cross = (route.cross ?? []).map(c => ({ ...c, from: length - c.to, to: length - c.from })).reverse()
  const swapped = route.door && { door: [...route.door].reverse() }
  return { ...route, name: `${route.name}, back`, points, cross, ...swapped }
}

/** how much of somebody shows d metres along a way that begins or ends at a door: they come out of the dark of it, and go back into it */
export const atDoor = (d, length, [first, last] = []) =>
  (first ? ramp(.3, 1.3, d) : 1) * (last ? ramp(.3, 1.3, length - d) : 1)

// how far a party has to fall into line along a way, 0 to 1 at every point of it: where there is no room for two
const squeeze = ({ points }) => {
  const over = (v, n, f) => v.map((_, i) => f(v.slice(Math.max(0, i - n), i + n + 1)))
  const narrow = points.map(([, , left, right]) => clamp((.75 - left - right) / .35))
  return over(over(narrow, 8, a => Math.max(...a)), 8, a => a.reduce((x, y) => x + y, 0) / a.length)
}
/**
 * Where one of a party is when the party is d metres along: { d, side }, side being how much of their place beside the others they take.
 * They come out of a door one after another, draw level in the first few metres, and stay side by side right up to the spot,
 * but for the places where only one can pass. Leaving, the other way round.
 */
export function abreast(g, f, d) {
  const { length, tight } = g.R, left = length - d, near = ramp(0, 2.5, d), last = ramp(0, 2.5, left)
  if (!g.stays) return { d: d + f.back, side: Math.min(near, last) }
  const u = clamp(d / length) * (tight.length - 1), i = Math.min(tight.length - 2, Math.floor(u)), narrow = tight[i] + (tight[i + 1] - tight[i]) * (u - i)
  const leaving = g.stays === 'out', line = f.line * Math.max(narrow, 1 - ramp(0, 14, leaving ? left : d))
  // close to the spot they are level again, whatever the lane is like
  const level = ramp(0, 5, leaving ? d : left)
  return { d: clamp(d + (leaving ? line : -line) * level, 0, length), side: leaving ? last : near }
}

/**
 * When somebody is at a spot. Time there is cut into turns of `long` hours.
 * wants(id, n): whether they would like to be there in turn n. phase(id): 0 to 1, so that not everybody changes at once.
 * bars(id, hour): the weather would drive them off. stays(id, n): whoever is there in turn n and would like turn n + 1 as well stays on for it;
 * otherwise every turn brings somebody new. roll(...): always the same number between 0 and 1 for the same words.
 */
export class Visits {
  constructor({ wants, long, phase, roll, bars = () => false, stays = () => false }) {
    Object.assign(this, { wants, long, phase, roll, bars, stays })
    this.known = new Map()
  }
  /** after the weather was changed by hand */
  forget() { this.known.clear() }
  /** everybody who is there at this second, on the way, or not long gone: { n, from, to }. They set off at from and get up at to */
  at(id, now) {
    const n = Math.floor(now / 3600 / this.long + this.phase(id)), seen = new Set()
    return [n - 1, n].flatMap(n => this.#turn(id, n)).filter(v => {
      if (seen.has(v) || now < v.from || now >= v.to + LONGEST + 60) return false
      return seen.add(v)
    })
  }
  #turn(id, n) {
    const key = id + '/' + n
    let found = this.known.get(key)
    if (found) return found
    if (this.known.size > 2000) this.known.clear()
    found = []
    if (this.wants(id, n)) {
      let a = n, b = n
      while (n - a < 60 && this.stays(id, a - 1) && this.wants(id, a - 1)) a--
      while (b - n < 60 && this.stays(id, b) && this.wants(id, b + 1)) b++
      const first = this.known.get(id + '/' + a)
      const begins = k => (k - this.phase(id)) * this.long * 3600, turn = this.long * 3600
      if (first) found = first
      else {
        // not on the stroke: a new group never comes before the last one has got up
        const from = begins(a) + turn * (.02 + .18 * this.roll(id, a, 'late')), to = begins(b + 1) - turn * .18 * this.roll(id, b, 'early')
        found = this.#dry(id, from, to).map(([from, to], i) => ({ n: a + i / 100, from, to }))
      }
      this.known.set(id + '/' + a, found)
    }
    this.known.set(key, found)
    return found
  }
  /** the stretches between two moments in which the weather lets them stay, as far as it is worth setting off for */
  #dry(id, from, to) {
    const out = [], step = 30
    let since = null
    for (let s = from; s < to; s += step) {
      const bad = this.bars(id, s / 3600)
      if (!bad && since == null) since = s
      if (bad && since != null) {
        out.push([since, s])
        since = null
      }
    }
    if (since != null) out.push([since, to])
    let gone = -Infinity
    return out.map(([a, b]) => [Math.max(a, gone + 2 * LONGEST), b]).filter(([a, b]) => b - a >= LEAST && (gone = b))
  }
}

/**
 * Everybody who stops somewhere. cast is the painting's crowd: { roll, measure(route), trip(key, number, way, t0, party), where(trip, t), stand(way, d, aside) }.
 * A spot: { key, id, visits, ways: [names], and
 *   seat: { x, y, d }, wait         one chair or place on a bench, and how many seconds its guest comes after their friend, or
 *   group: [x, y, how many] }       where that many stand and talk
 * look(spot, i, n) gives the clothes of the i-th person there in turn n, and k, how tall they are.
 */
export class Visitors {
  constructor({ cast, spots, ways, look }) {
    Object.assign(this, { cast, spots, look })
    this.ways = new Map(Object.entries(ways).map(([name, way]) => [name, { in: this.#way(way), out: this.#way(back(way)) }]))
    this.looks = new Map()
  }
  #way(way) { return Object.assign(this.cast.measure(way), { tight: squeeze(way) }) }
  forget() { for (const s of this.spots) s.visits.forget() }
  #look(spot, i, n) {
    const key = `${spot.key}-${i}/${Math.floor(n)}`
    let w = this.looks.get(key)
    if (!w) {
      if (this.looks.size > 400) this.looks.clear()
      this.looks.set(key, w = this.look(spot, i, Math.floor(n)))
    }
    return w
  }
  // who walks together, from where, and how long after the first: friends often come from two sides and meet
  #parties(spot, v, leg) {
    const { roll } = this.cast, r = q => roll(spot.id, v.n, leg, q), count = spot.group?.[2] ?? 1, { ways } = spot
    const pick = q => ways[Math.floor(r(q) * ways.length)]
    if (count === 1) return [{ who: [0], way: pick('way'), late: spot.wait ?? 0 }]
    const all = Array.from({ length: count }, (_, i) => i), way = pick('way'), other = ways[(ways.indexOf(way) + 1) % ways.length]
    if (other === way || r('together') < .45) return [{ who: all, way, late: 0 }]
    return [{ who: all.slice(0, -1), way, late: 0 }, { who: all.slice(-1), way: other, late: 4 + 40 * r('late') }]
  }
  // where everybody stands: with a gap on the side the first of them come from, so that nobody has to push past
  #places(spot, v) {
    if (spot.seat) return [spot.seat]
    const [x, y, n] = spot.group, parties = this.#parties(spot, v, 'in'), side = p => {
      const R = this.ways.get(p.way).in, A = this.cast.stand(R, R.length)
      return Math.atan2(A.y - y, A.x - x)
    }
    const open = side(parties[0]), r = n > 2 ? .72 : .52
    const places = Array.from({ length: n }, (_, i) => open + (i + .5) / n * TAU)
    if (parties[1]) {
      // the last one takes the place nearest to where they come from
      const to = side(parties[1]), off = a => -Math.cos(a - to)
      places.sort((a, b) => off(b) - off(a))
      const last = places.pop()
      places.sort((a, b) => a - b).push(last)
    }
    return places.map(a => ({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, d: a + Math.PI }))
  }
  #trip(spot, v, leg, party, t0) {
    const R = this.ways.get(party.way)[leg], { roll } = this.cast, r = q => roll(spot.id, v.n, q)
    const folk = party.who.map((i, j) => ({
      id: `${spot.key}-${i}/${Math.floor(v.n)}`, w: this.#look(spot, i, v.n), back: 0, line: .62 * j,
      off: (j - (party.who.length - 1) / 2) * .62, stride: 1.2 + .14 * r('stride' + i), ph: r('step' + i),
    }))
    const number = 3e6 + this.spots.indexOf(spot) * 1000 + (Math.floor(v.n) % 100) * 10 + party.who[0] * 2 + (leg === 'in' ? 0 : 1)
    const g = this.cast.trip(`${spot.key}/${v.n}/${leg}/${party.who[0]}`, number, R, t0, { pace: .86 + .16 * r('pace'), stops: [], folk, pet: null })
    g.stays = leg // side by side as far as the spot, and not in one line as through a door
    return g
  }
  /**
   * One moment. all: hours, t: seconds on the clock that feet and lights go by.
   * walk goes in with the painting's crowd: { g, w, T, who }. still: { spot, i, n, look, x, y, d, go, walked, down, calm, company }:
   * down is how far somebody has sat, calm how far they have settled, company how much of a group has arrived to talk to.
   */
  stage(all, t) {
    const walk = [], still = [], now = all * 3600
    for (const spot of this.spots) for (const v of spot.visits.at(spot.id, now)) {
      const mine = [], places = this.#places(spot, v), sits = spot.seat ? DOWN : 0
      const front = i => {
        const { x, y, d } = places[i], k = .42 * (this.#look(spot, i, v.n).k ?? 1)
        return sits ? { x: x + k * Math.cos(d), y: y + k * Math.sin(d), d } : { x, y, d }
      }
      const aside = (party, i) => (party.who.indexOf(i) - (party.who.length - 1) / 2) * .62
      const on = (party, leg, u) => {
        const g = this.#trip(spot, v, leg, party, t - u), w = this.cast.where(g, g.t0 + u)
        if (w) walk.push({ g, w, T: g.t0 + u, who: spot.key })
        return w ? null : u - g.lasts
      }
      const add = (i, o) => mine.push({ spot, i, n: v.n, look: this.#look(spot, i, v.n), ...o })
      if (now < v.to) for (const party of this.#parties(spot, v, 'in')) {
        const since = now - v.from - party.late
        if (since < 0) continue
        const u = since >= LONGEST ? LONGEST : on(party, 'in', since)
        if (u === null) continue
        const R = this.ways.get(party.way).in
        for (const i of party.who) {
          const A = this.cast.stand(R, R.length, aside(party, i)), F = front(i), T = time(A, F)
          add(i, { ...over(A, F, u), down: sits ? ramp(T, T + sits, u) : 0, calm: ramp(T + (sits ? .6 : -.3), T + (sits ? 3 : 1.5), u) })
        }
      }
      else for (const party of this.#parties(spot, v, 'out')) {
        const u = now - v.to - party.late - sits, R = this.ways.get(party.way).out
        let T = 0
        for (const i of party.who) T = Math.max(T, time(front(i), this.cast.stand(R, 0, aside(party, i))))
        if (u >= T) {
          if (u < LONGEST) on(party, 'out', u - T)
          continue
        }
        for (const i of party.who) {
          const F = front(i), Z = this.cast.stand(R, 0, aside(party, i))
          if (u < 0) add(i, { ...F, go: 0, walked: 0, down: sits ? 1 - ramp(-sits, 0, u) : 0, calm: 1 - ramp(-sits - 1.3, -sits, u) })
          else add(i, { ...over(F, Z, u), down: 0, calm: 0 })
        }
      }
      for (const o of mine) o.company = Math.max(0, ...mine.filter(p => p !== o).map(p => p.calm))
      still.push(...mine)
    }
    return { walk, still }
  }
}
