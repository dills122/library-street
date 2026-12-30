// The People Mover. One train of two cars goes by every three minutes, from seven in the morning until midnight, as fast as its bends allow.
const EVERY = 180, FROM = 7 * 3600, UNTIL = 24 * 3600, STEP = .25, HALF = 6.65, day = (all) => ((all % 24) + 24) % 24 * 3600
export class Train {
  /** track: data/track.json, its points in the order the train passes them */
  constructor(track) { const P = this.P = track.points, S = this.S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
    // the fastest it may go at each metre, and from that how far it is each quarter of a second
    const n = Math.ceil(S.at(-1)), top = Array.from({ length: n + 1 }, (_, d) => { const a = this.on(d - 4), b = this.on(d + 4), bend = Math.abs(Math.atan2(Math.sin(b.d - a.d), Math.cos(b.d - a.d))) / 8; return Math.min(10.5, Math.sqrt(1.1 / Math.max(bend, 1e-4))) }); for (let d = 1; d <= n; d++) top[d] = Math.min(top[d], Math.sqrt(top[d - 1] ** 2 + 1.6)); for (let d = n - 1; d >= 0; d--) top[d] = Math.min(top[d], Math.sqrt(top[d + 1] ** 2 + 1.6))
    this.D = []; for (let d = track.from; d < track.to;) { this.D.push(d); const i = Math.floor(d), f = d - i; d += (top[i] * (1 - f) + top[Math.min(n, i + 1)] * f) * STEP } this.lasts = (this.D.length - 1) * STEP }
  /** a spot d metres along the track, and which way the track heads there */
  at_(d) { const { P, S } = this; d = Math.max(0, Math.min(S.at(-1), d)); let a = 0, b = S.length - 1; while (b - a > 1) { const m = a + b >> 1; S[m] <= d ? a = m : b = m } const k = (d - S[a]) / (S[b] - S[a]); return [P[a][0] + (P[b][0] - P[a][0]) * k, P[a][1] + (P[b][1] - P[a][1]) * k] }
  /** one of its cars, whose wheels stand four metres before and behind its middle */
  on(d) { const a = this.at_(d - 4), b = this.at_(d + 4); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.atan2(b[1] - a[1], b[0] - a[0]) } }
  /** all: hours, as the page counts them. t: the clock that feet and wheels go by, whose pace trains keep even while a day flies past, run times faster than life. One that would set off too early or arrive too late does not run. Its two cars, or nothing */
  at(all, t = all * 3600, run = 1) { const gone = ((t % EVERY) + EVERY) % EVERY, off = day(all - gone * run / 3600 + 1e-6); if (off < FROM || off + this.lasts * run > UNTIL) return []; const u = gone / STEP, i = Math.floor(u); if (i >= this.D.length - 1) return []; const d = this.D[i] + (this.D[i + 1] - this.D[i]) * (u - i); return [-1, 1].map((k, j) => ({ ...this.on(d + k * HALF), kind: 'train' + j })) }
  /** how many hours until the next one comes by */
  next(all) { const s = day(all); return (s < FROM ? FROM - s : s + EVERY > UNTIL ? UNTIL - s + FROM : EVERY - (s - FROM) % EVERY) / 3600 }
}
