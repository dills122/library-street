// The evergreen garlands of December: over the shop windows and round the lamps. The scene says where (place.json); they go up one after another, and are switched on at dusk.
import { lin } from './figures.js'
const h1 = (n) => { const s = Math.sin(n * 91.3 + 4.7) * 43758.5453; return s - Math.floor(s) }, GREEN = ['#1f3a22', '#27452a', '#1a3020', '#304d2c'].map(lin), BULB = [1, .7, .32]
/** the pieces that hang now: { k: which garland, a, b: its ends, r, c } and for bulbs also { bulb, glow }. up: 0 none, 1 all; lit: whether somebody has switched them on */
export function garlands(list, { up, lit }) {
  const out = []; list.forEach(({ kind, points, stage }, k) => {
    const n = points.length - 1, share = up >= 1 ? 1 : (up * list.length - Math.round(stage * list.length)), m = Math.max(0, Math.min(n, Math.floor(share * n + 1e-9))), wound = kind === 'wrap'
    for (let i = 0; i < m; i++) { const q = k * 53 + i; out.push({ k, a: points[i], b: points[i + 1], r: (wound ? .055 : .085) + .03 * h1(q), c: GREEN[q % 4] })
      if (wound ? i % 3 === 1 : true) { const f = h1(q + .5), p = points[i].map((v, c) => v + (points[i + 1][c] - v) * f), z = wound ? 0 : -.05; out.push({ k, bulb: true, a: [p[0], p[1], p[2] + z - .02], b: [p[0], p[1], p[2] + z + .02], r: wound ? .075 : .1, c: BULB, glow: lit ? 5 + 3 * h1(q + .2) : 0 }) } } })
  return out
}
/** draws them, and works them out again only when something has changed */
export class Garlands {
  constructor(list, bodies) { this.list = list ?? []; this.bodies = bodies }
  /** the shape to draw at this moment, or null when nothing hangs */
  at({ up, lit }) { if (!this.list.length || up <= 0) return null; const key = `${Math.floor(up * 4000)} ${lit}`; if (key === this.key) return this.mesh; this.key = key; const B = this.bodies; B.begin(); for (const { a, b, r, c, bulb, glow } of garlands(this.list, { up, lit })) bulb ? B.cap(a, b, r * .36, r * .36, glow ? c : [.5, .42, .3], 1, null, glow) : B.cap(a, b, r, r, c, .85); return this.mesh = B.end() }
}
