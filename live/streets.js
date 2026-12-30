// The streets as cars and feet know them: where each lane runs, where it stops, when it is green, and when people may cross.
// Every 90 seconds the lights go round once: first Grand River and Gratiot, then Library Street, then nobody drives and people cross every way.
export const CYCLE = 90
/** length and width of each kind of car, in metres; the same as street.py builds */
export const SIZE = { sedan: [4.8, 1.84], suv: [4.7, 1.9], van: [5.1, 1.98], hatch: [4.2, 1.78], truck: [5.6, 2.02] }
const wrap = (t) => ((t % CYCLE) + CYCLE) % CYCLE
const GREEN = { grand: [0, 28], gratiot: [0, 28], library: [34, 52] }, PACE = 1.05
/** may cars go? street: grand, gratiot or library */
export const go = (street, t) => { const c = wrap(t), [a, b] = GREEN[street]; return c >= a && c < b }
/** what a signal shows: 0 red, 1 amber, 2 green */
export const lamp = (street, t) => go(street, t) ? go(street, t + 3.4) ? 2 : 1 : 0
/** seconds until the light of a street next opens; 0 while it is green */
export const opens = (street, t) => go(street, t) ? 0 : wrap(GREEN[street][0] - t)

// from curb to curb. free: the seconds in which nothing drives over it, which may run on into the next round
export const CROSS = [
  { name: 'library', a: [-34.43, 86.11], b: [-50.5, 71.44], free: [59, 124] },          // 1274's corner to the Hudson's side, over the mouths of Library and Farmer
  { name: 'grand south', a: [-50.5, 71.44], b: [-60.34, 84.73], free: [35, 90] },
  { name: 'grand north', a: [-35.2, 90.36], b: [-43.09, 101.74], free: [59, 90] },
  { name: 'farmer', a: [-47.74, 101.37], b: [-57.89, 91.03], free: [59, 124] },
  { name: 'gratiot library', a: [71.79, 26.04], b: [60.69, 16.36], free: [59, 90] },    // the glass stair to the library's far end
  { name: 'gratiot', a: [74.63, 27.63], b: [86.63, 21.19], free: [35, 90] }]
for (const c of CROSS) { c.length = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]); c.last = c.free[1] - c.length / PACE }
const NAMED = Object.fromEntries(CROSS.map((c) => [c.name, c]))
/** may people start across, with time enough to reach the other side? */
export const walk = (name, t) => { const c = wrap(t), { free: [a], last } = NAMED[name]; return c >= a ? c < last : c + CYCLE < last }

/** a line through these points with its corners rounded: [x, y, radius] */
export function way(points) {
  const out = [], put = (x, y) => { const l = out.at(-1); if (!l || Math.hypot(x - l[0], y - l[1]) > .02) out.push([x, y]) }, n = points.length
  points.forEach(([x, y, r = 14], i) => { if (!i || i === n - 1) return put(x, y)
    const a = points[i - 1], b = points[i + 1], la = Math.hypot(x - a[0], y - a[1]), lb = Math.hypot(b[0] - x, b[1] - y), u = [(x - a[0]) / la, (y - a[1]) / la], v = [(b[0] - x) / lb, (b[1] - y) / lb], turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]), T = Math.min(Math.abs(r * Math.tan(turn / 2)), la * .49, lb * .49), R = T / Math.tan(Math.abs(turn) / 2 || 1e-9), s = Math.sign(turn), c = [x - u[0] * T - u[1] * R * s, y - u[1] * T + u[0] * R * s], from = Math.atan2(u[1], u[0]), m = Math.max(1, Math.ceil(Math.abs(turn) / .06))
    if (Math.abs(turn) < 1e-3) return put(x, y); for (let k = 0; k <= m; k++) { const h = from + turn * k / m; put(c[0] + Math.sin(h) * R * s, c[1] - Math.cos(h) * R * s) } })
  const S = [0]; for (let i = 1; i < out.length; i++) S.push(S[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]))
  const at = (d) => { d = Math.max(0, Math.min(S.at(-1), d)); let a = 0, b = S.length - 1; while (b - a > 1) { const m = a + b >> 1; S[m] <= d ? a = m : b = m } const k = (d - S[a]) / (S[b] - S[a]); return [out[a][0] + (out[b][0] - out[a][0]) * k, out[a][1] + (out[b][1] - out[a][1]) * k] }
  /** a car d metres along: its front and back wheels are on the line, and it stands between them */
  const on = (d) => { const a = at(d - 1.35), b = at(d + 1.35); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.atan2(b[1] - a[1], b[0] - a[0]) } }
  return { length: S.at(-1), at, on }
}
// a line moved w metres to the right of the way it goes
const right = (points, w) => points.map(([x, y], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], la = Math.hypot(x - a[0], y - a[1]) || 1, lb = Math.hypot(b[0] - x, b[1] - y) || 1, u = i ? [(x - a[0]) / la, (y - a[1]) / la] : [(b[0] - x) / lb, (b[1] - y) / lb], v = i < points.length - 1 ? [(b[0] - x) / lb, (b[1] - y) / lb] : u, m = [u[1] + v[1], -u[0] - v[0]], l = Math.hypot(...m), k = w / (l / 2) / l; return [x + m[0] * k, y + m[1] * k] })
/** Library Street: s metres along toward Gratiot, w metres across toward the shops */
export const lib = (s, w) => [-11.3 + .8625 * s + .506 * w, 67.2 - .506 * s + .8625 * w]
const WEST = 1.75, EAST = -2
const GRAND = [[-104, 49], [-80.1, 63.2], [-55.2, 77.8], [-44.4, 87.7], [-38.8, 95.6], [-20.5, 127.1], [2.9, 168.1], [11.4, 183.6], [30.2, 216.4], [48.2, 247.3]], UP = GRAND.slice(4), AWAY = [[-52.9, 96], [-62, 102.7], [-69.5, 108.9], [-99.9, 139.9], [-126.2, 165.2]]
const FARMER = [[18.8, -29.3], [-15, 28.3], [-27.8, 50.4], [-37.9, 68.5]], GRATIOT = [[131, 100.2], [117.9, 91.2], [108.1, 74], [97.7, 55.6], [91.5, 44.8], [82.4, 29.2]], DOWN = [[74.6, 18.1], [63.3, 7.7], [55.3, -2.5], [50, -9.2]]
const into = [...right(GRATIOT, 2), [73.2, 19.6, 5.5], lib(80, WEST)]                    // off Gratiot and up Library Street
// off Gratiot and in at the garage's side, behind the glass stair: metres along the garage's front and out from it, as in data/inside.json
const garage = (u, w) => [14.71 + .8706 * u - .492 * w, 65.86 - .492 * u - .8706 * w], IN = [...right(GRATIOT, 2).slice(0, 4), [...garage(75.25, -19.5), 6], garage(60, -19.5)]
const WAYS = {
  a: [['grand', right(GRAND, 1.6)]], b: [['grand left', right(GRAND, -1.65)]],
  c: [['gratiot', [...right(GRATIOT, 2), ...right(DOWN, 0)]], ['to farmer', [...into, lib(-28, WEST), ...right(AWAY, 1.9)]], ['to grand', [...into, [-41.85, 87.15, 7], ...right(UP, 1.6).slice(1)]], ['round the island', [...into, [-38.3, 85, 6.3], [-45.2, 78.3, 6.3], ...right([...FARMER].reverse(), 2).slice(1)]], ['gratiot garage', IN]],
  d: [['gratiot left', [...right(GRATIOT, -1.5), ...right(DOWN, -3.6)]]],
  e: [['farmer', [...right(FARMER, .6).slice(0, 3), [-27.2, 56, 9], [-26.4, 60.6, 7], [-22.2, 64.7, 9], [-17.2, 67, 8], lib(3, EAST), [72.2, 15.9, 7], ...DOWN.slice(1)]]] }
// where the middle of a car stops for a crossing: far enough back to leave the bars free
const before = (P, x) => { const u = [(x.b[0] - x.a[0]) / x.length, (x.b[1] - x.a[1]) / x.length], side = (d) => { const [X, Y] = P.at(d); return (X - x.a[0]) * u[1] - (Y - x.a[1]) * u[0] }, along = (d) => { const [X, Y] = P.at(d); return (X - x.a[0]) * u[0] + (Y - x.a[1]) * u[1] }
  for (let d = .5; d < P.length; d += .25) if (side(d) * side(d - .25) <= 0 && along(d) > -2 && along(d) < x.length + 2) { let s = d; while (Math.abs(side(s)) < 1.5 + 3.6) s -= .1; return s } }
/** cars of one lane keep behind each other, and part where their ways do. many: how many come each round at the busiest; share: how many take each way (into the garage goes whom traffic.js sends there); first: when the first of them reach their light, in seconds from its opening; over: how many seconds they are spread */
export const LANES = [['a', 2.4, -26, 44, [1], [['grand south', 'grand']]], ['b', 2, -26, 44, [1], [['grand south', 'grand']]], ['c', 4.6, -30, 42, [.3, .2, .27, .23, 0], [['gratiot', 'gratiot'], ['library', 'library']]], ['d', 2.4, -26, 48, [1], [['gratiot', 'gratiot']]], ['e', 2.8, -26, 38, [1], [['gratiot library', 'library']]]].map(([name, many, first, over, share, lights]) => {
  const ways = WAYS[name].map(([way_, points], i) => { const path = way(points), stops = lights.map(([x, street]) => ({ at: before(path, NAMED[x]), street })).filter((s) => s.at > 0), top = []
    // no faster round a bend than is comfortable, and slowing down in time for it
    for (let d = 0; d <= path.length + 1; d += .5) { const p = path.on(d - 1), q = path.on(d + 1), bend = Math.abs(Math.atan2(Math.sin(q.d - p.d), Math.cos(q.d - p.d))) / 2; top.push(Math.min(9, Math.sqrt(2 / Math.max(bend, 1e-3)))) } for (let k = top.length - 2; k >= 0; k--) top[k] = Math.min(top[k], Math.sqrt(top[k + 1] ** 2 + 1.3)); return { name: way_, share: share[i], path, stops, top } })
  // where two ways that start as one have come far enough apart for cars to pass
  for (const a of ways) a.parts = ways.map((b) => { if (a === b) return 1e9; let d = 0; while (d < a.path.length && Math.hypot(a.path.at(d)[0] - b.path.at(d)[0], a.path.at(d)[1] - b.path.at(d)[1]) < 2.6) d += .5; return d }); return { name, many, first, over, ways } })
