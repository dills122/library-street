// What the time of year changes: which picture, how many people come out and what they wear, the weather, the patios and the garlands. All of it follows from the hour,
// counted on from 1970 on Detroit's clock (see clock.js), so everybody sees the same snow. A bare hour, under 1000, is one on 20 June.
import { dice } from './people.js'
import { sunTimes } from './clock.js'
import { winterOf, snowAt, cloudAt } from './winter.js'
const roll = dice('weather at the corner'), clamp = (v) => Math.max(0, Math.min(1, v)), ramp = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }
const LIGHT = ['a', 'b', 'w', 's0', 's1', 's2', 's3', 's4', 's5'].map((k) => `light-${k}.bin`), TREES = ['shade.json', 'shade-trees.bin'], day = (m, d) => Date.UTC(2026, m - 1, d) / 36e5
/** day: the date the tools draw it on. crowd: how many are out, beside a day in June. falls: what comes off the trees. own: files that differ from summer's, in data/<season>/ */
export const SEASONS = {
  winter: { name: 'Winter', day: day(12, 28), crowd: .62, clothes: 'warm', falls: null, own: [...LIGHT, ...TREES, 'shade-v.bin', 'shade-i.bin'] },
  spring: { name: 'Spring', day: day(5, 5), crowd: .86, clothes: 'mild', falls: 'petals', own: TREES },
  summer: { name: 'Summer', day: day(6, 20), crowd: 1, clothes: 'light', falls: null, own: [] },
  autumn: { name: 'Autumn', day: day(10, 18), crowd: .9, clothes: 'mild', falls: 'leaves', own: TREES } }
export const bare = (all) => all < 1000
const dated = (all) => new Date(all * 36e5), md = (all) => { const d = dated(all); return (d.getUTCMonth() + 1) * 100 + d.getUTCDate() }
export const seasonOn = (all) => { if (bare(all)) return 'summer'; const k = md(all); return k >= 1201 || k < 316 ? 'winter' : k < 601 ? 'spring' : k < 922 ? 'summer' : 'autumn' }
export const crowd = (all) => SEASONS[seasonOn(all)].crowd
/** how many of the tables outside are wanted, 0 to 1 */
export const patio = (all) => { if (bare(all)) return 1; const y = dated(all).getUTCFullYear(), on = (m, d) => Date.UTC(y, m - 1, d) / 36e5; return seasonOn(all) === 'winter' ? 0 : ramp(on(3, 28), on(4, 24), all) * (1 - ramp(on(10, 12), on(11, 24), all)) }
/** The kinds of winter day that can be asked for, whatever the date; 'any' is as it comes, as often as in Detroit (winter.js). grey, snow: the sky; lies: the snow on the ground */
export const SKIES = {
  any: { name: 'As it comes' },
  clear: { name: 'Bare & sunny', grey: 0 },
  gray: { name: 'Bare & gray', grey: .82 },
  dusting: { name: 'A dusting', grey: .55, lies: { thick: .5, worn: 0, wet: .15, inches: .4 } },
  snow: { name: 'Snowing', grey: 1, lies: { thick: 1, worn: 0, wet: .2, inches: 4 } },
  after: { name: 'The day after', grey: 0, lies: { thick: 1, worn: .42, wet: .35, inches: 3 } },
  thaw: { name: 'Melting', grey: .35, lies: { thick: 1, worn: .72, wet: .8, inches: 1.2 } } }
const asked = (sky) => sky !== 'any' && Object.hasOwn(SKIES, sky ?? 'any') ? SKIES[sky] : null
/** What the sky is doing. grey: how much of it is one even cloud; snow: how hard it falls. sky: one of SKIES */
export function weather(all, sky) {
  if (seasonOn(all) !== 'winter') return { grey: 0, snow: 0 }; const to = asked(sky); if (to) return { grey: to.grey, snow: sky === 'snow' ? .78 + .2 * Math.sin(all * 1.9) * Math.sin(all * .7) : 0 }
  const o = { grey: cloudAt(all) * edge(all), snow: 0 }
  for (const { from, to, hard } of winterOf(all)?.falls ?? []) if (all > from - 2.4 && all < to + 2.6) { o.grey = Math.max(o.grey, ramp(from - 2.2, from - .1, all) * (1 - ramp(to + .2, to + 2.4, all))); o.snow = Math.max(o.snow, hard * ramp(from - .2, from + .7, all) * (1 - ramp(to - .7, to + .3, all))) }
  return o
}
/** The snow on the ground: thick, worn, wet, inches, fallen (see snowAt in winter.js) */
export const lying = (all, sky) => { const to = asked(sky); return seasonOn(all) !== 'winter' || to && !to.lies ? { thick: 0, worn: 0, wet: 0, inches: 0, fallen: 0 } : to ? { fallen: 0, ...to.lies } : snowAt(all) }
/** How white a spot is, 0 to 1. spot: how long snow holds there, from 0, a driven lane, to 1, the bank along the curb. Thin snow lies on the good spots only, and old snow goes from the poor ones first. The page does the same for every pixel (LIES in stage.js) */
export function left(spot, { thick, worn }) { const c = .4 - .9 * thick * thick; return (1 - (1 - thick) ** 2) * ramp(c, c + .5, spot) * ramp(-.05, .09, spot - 1.15 * worn + .1) }
/** How far the streets have been cleared, 0 (white) to 1. Cars keep two dark tracks open while it snows; within six hours of the last flakes the plow and the salt have done the rest */
export function plowed(all, sky) {
  if (seasonOn(all) !== 'winter') return 0; if (asked(sky) && sky !== 'snow') return CLEAR; let white = 0
  for (let h = 0; h <= 6; h += .5) white = Math.max(white, weather(all - h, sky).snow * (1 - ramp(.5, 6, h)))
  return CLEAR - (CLEAR - .22) * Math.min(1, white / .8)
}
const CLEAR = .61
/** Would anybody park on the garage's roof? Not once the sky has turned grey before a snowfall, not in it, and not until the roof has been cleared, which takes two and a half hours and is not done at night. lag: for those who go, and come back, so many hours after the first */
export function roofOpen(all, sky, lag = 0) {
  if (seasonOn(all) !== 'winter' || asked(sky)) return sky !== 'snow' || seasonOn(all) !== 'winter'
  return !(winterOf(all)?.falls ?? []).some(({ from, to }) => { let o = to + 2.5; const h = o % 24; if (h > 22) o += 30.5 - h; else if (h < 6.5) o += 6.5 - h; return all >= from - 1.3 + lag && all < o + lag })
}
const edge = (all) => { const w = winterOf(all); return w ? ramp(.2, 2.4, Math.min(all - w.first, w.last - all)) : 0 }          // the first and the last cloud of the winter keep clear of its midnights
/** The garlands. up: how many hang, 0 to 1. They go up on the four days after the fourth Thursday in November and come down on the four after 4 January, from nine to five. lit: from dusk, give or take a few minutes, to eleven */
export function festive(all) {
  if (bare(all)) return { up: 0, lit: false }; const y = dated(all).getUTCFullYear(), m = dated(all).getUTCMonth(), first = Date.UTC(y, 10, 1), start = first / 36e5 + (21 + (11 - dated(first / 36e5).getUTCDay()) % 7 + 1) * 24, stop = Date.UTC(y, 0, 5) / 36e5
  const work = (from) => { let k = 0; for (let d = 0; d < 4; d++) k += clamp((all - from - d * 24 - 9) / 8) / 4; return k }, up = m === 0 ? 1 - work(stop) : m >= 10 ? work(start) : 0, h = all - Math.floor(all / 24) * 24, set = sunTimes(all).set - all + h
  return { up, lit: up > 0 && h > set - .1 + .35 * roll(Math.floor(all / 24), 'switch') && h < 23 }
}
