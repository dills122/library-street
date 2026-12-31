// A winter in Detroit, worked out half hour by half hour: how cold it is, when it snows and how many inches, how deep it lies and how it goes again. Made up, but as often and
// as much as at the city's airport from 2016 to 2026 (NOAA's daily records, station USW00094847). The same dice every time, so everybody sees the same snow.
import { dice } from './people.js'
const roll = dice('winter 0'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ramp = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }
/** a value between 0 and 1 that wanders: a new one every so many hours */
const wander = (name, hours) => (all) => { const x = all / hours, i = Math.floor(x), k = x - i; return mix(roll(i, name), roll(i + 1, name), k * k * (3 - 2 * k)) }
const week = wander('week', 130), day = wander('day', 52), hours = wander('cloud', 15), days = wander('gray', 74)
const STEP = .5
/** degrees Fahrenheit at an hour. first: when that winter began, long: how many hours it has */
const warmth = (all, first, long) => 37.1 - 10 * Math.sin(Math.PI * (all - first) / long) + 32 * (week(all) - .5) + 20 * (day(all) - .5) + 6 * Math.cos((all % 24 - 15) / 12 * Math.PI)
// inches of one snowfall: two thirds of them less than one, one in ten more than three
const inches = (u) => { const t = Math.sqrt(-2 * Math.log(u < .5 ? u : 1 - u)), z = t - (2.30753 + .27061 * t) / (1 + .99229 * t + .04481 * t * t); return clamp(.5 * Math.exp(1.35 * (u < .5 ? -z : z)), .1, 9) }
function work(first, long) {
  const falls = [], n = Math.round(long / STEP), out = { first, last: first + long, falls, thick: new Float32Array(n + 2), worn: new Float32Array(n + 2), wet: new Float32Array(n + 2), inches: new Float32Array(n + 2), fallen: new Float32Array(n + 2) }
  for (let d = 1; d < long / 24 - 5; d++) { const k = first / 24 + d, cold = warmth(k * 24 + 12, first, long), often = (.23 + .36 * Math.sin(Math.PI * d * 24 / long)) * ramp(41, 31, cold)
    if (roll(k, 'snows') < often) { const much = inches(clamp(roll(k, 'much'), 1e-4, 1 - 1e-4)), last = (2.4 + 3 * Math.sqrt(much)) * (.75 + .6 * roll(k, 'long')), from = k * 24 + 4 + 15 * roll(k, 'from'); falls.push({ from, to: from + last, much, hard: .36 + .64 * clamp(much / last / .45) }) } }
  let deep = 0, most = 0, thick = 0, worn = 0, wet = 0, fallen = 0
  for (let i = 0; i <= n + 1; i++) { const all = first + i * STEP; let falling = 0; for (const f of falls) falling += f.much * (ramp(f.from, f.to, all) - ramp(f.from, f.to, all - STEP))
    // what the sun, the salt and the thaw take; in its last days the winter gives in
    const gone = STEP * (.0035 + .0085 * Math.max(0, warmth(all, first, long) - 31) + deep * .0035 + .12 * ramp(long - 110, long - 40, i * STEP)); fallen += falling
    // an old, patchy cover has to be out of sight before a new one can begin thin
    if (deep <= 0 && worn >= 1.1 && thick > 0) thick = 0; else if (deep <= 0 && thick === 0 && worn > 0) worn = most = 0
    if (thick > 0 || worn === 0) { deep = Math.max(0, deep + falling - (deep > 0 ? gone : 0)); if (deep > most) most = deep; if (falling > 0) most = Math.min(most, Math.max(deep, .9)) }
    if (deep > 0 || thick > 0) { thick = Math.max(thick, Math.min(1, 1.02 * (1 - Math.exp(-2.1 * most)))); const w = 1.1 * (1 - clamp(deep / Math.min(most, 1.7))); worn += clamp(w - worn, -.12, .06) }
    const melts = deep > 0 && (falling > 0 || warmth(all, first, long) > 30); wet = clamp(wet + STEP * (melts ? .3 : -.09)) * (1 - ramp(long - 14, long - 2, i * STEP))
    out.thick[i] = thick; out.worn[i] = worn; out.wet[i] = wet; out.inches[i] = deep; out.fallen[i] = fallen }
  return out
}
const known = new Map()
/** the winter an hour belongs to, or null in the other seasons */
export function winterOf(all) {
  const d = new Date(all * 36e5), m = d.getUTCMonth(), y = d.getUTCFullYear() - (m < 6 ? 1 : 0); if (all < 1000 || m > 2 && m < 11 || m === 2 && d.getUTCDate() > 15) return null
  let w = known.get(y); if (!w) { const first = Date.UTC(y, 11, 1) / 36e5; known.set(y, w = work(first, Date.UTC(y + 1, 2, 16) / 36e5 - first)) } return w
}
const BARE = { thick: 0, worn: 0, wet: 0, inches: 0, fallen: 0 }
/** How the snow lies at an hour. thick: how well it hides what is under it, worn: how much of that has gone again, from the spots that clear first to those that hold on (1.1: all of it), wet: the streets; inches lying; fallen: inches since December began */
export function snowAt(all) {
  const w = winterOf(all); if (!w) return { ...BARE }; const x = (all - w.first) / STEP, i = Math.floor(x), k = x - i, o = {}
  for (const f of Object.keys(BARE)) o[f] = mix(w[f][i], w[f][i + 1], k); return o
}
/** how much of the sky is one gray cloud on a winter day when it does not snow */
export const cloudAt = (all) => .82 * ramp(.42, .6, .62 * days(all) + .38 * hours(all))
