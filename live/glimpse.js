// The first thing to see: a finished painting of the street at about this hour, in about this weather, without anybody in it. It is there within a moment and stays until the living one takes over. stills.mjs makes them
import { sunTimes, dayOf } from './clock.js'
import { seasonOn, weather, lying } from './season.js'
/** the hours there is a painting of, on the day of that moment */
export const hours = (all) => { const d = dayOf(all), { rise, set } = sunTimes(all), noon = (rise + set) / 2; return { late: d + 3, dawn: rise + .1, morning: (rise + noon) / 2, noon, afternoon: (noon + set) / 2, golden: set - .7, dusk: set + .35, night: d + 22 } }
/** the kinds of day, each with the sky (season.js) it is painted under and how much of that is one gray cloud. Only Detroit's winter has more than one */
export const KINDS = { spring: ['clear', 0], summer: ['clear', 0], autumn: ['clear', 0], winter: ['clear', 0], 'winter-gray': ['gray', .9], 'winter-snow': ['after', 0], 'winter-snow-gray': ['after', .9] }
/** which one is closest: its name */
export function glimpse(all, sky) {
  const at = hours(all), far = (h) => Math.min(...[-24, 0, 24].map((o) => Math.abs(h + o - all))), [name] = Object.entries(at).sort((a, b) => far(a[1]) - far(b[1]))[0], season = seasonOn(all)
  return `${season}${season === 'winter' ? (lying(all, sky).thick > .3 ? '-snow' : '') + (weather(all, sky).grey > .5 ? '-gray' : '') : ''}-${name}`
}
