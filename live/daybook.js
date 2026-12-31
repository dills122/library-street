// What to call the hour, what is worth seeing in a day, and where to lean in.
import { dayOf, hourOf, sunTimes } from './clock.js'
import { seasonOn, weather, festive, patio, lying, left } from './season.js'
// The sun reaches the shops after ten. How long it stays depends on how high it climbs: in the dark half of the year the towers across the street are in its way soon after noon, so then it is a thing of the morning. Measured with rays past the walls of the scene
const fronts = (d) => { const { rise, set } = sunTimes(d + 12), long = set - rise; return long > 13.4 ? { from: 13.7, to: Math.min(17, 14.6 + (long - 13.4) * 2), best: Math.min(16.2, 14.2 + (long - 13.4) * 1.2) } : { from: 10.7, to: 12, best: 11 } }
/** the name of an hour. sky: the weather asked for, if any */
export function phase(all, sky) {
  const d = dayOf(all), h = hourOf(all), rise = sunTimes(all).rise - d, set = sunTimes(all).set - d, out = patio(all) > .15, air = weather(all, sky), gray = air.grey > .6; if (air.snow > .2) return h < rise - .5 || h > set + .5 ? 'Snow under the lamps' : 'Snow on Library Street'; if (gray && [-2.4, -1.2, 1.2, 2.4].some((k) => weather(all + k, sky).snow > .2)) return 'Snow in the air'
  if (!gray && h > rise - .75 && h < rise + .8) return 'First light'; if (!gray && h > set - 1.1 && h < set) return 'Golden hour'; if (h >= set && h < set + .75) return 'Blue hour'
  const lies = lying(all, sky), walk = left(.5, lies); if (h > rise && h < 11.5 && walk > .6 && lies.worn < .5) return sky === 'after' || lies.fallen - lying(all - 30).fallen > .3 ? 'The morning after the snow' : 'A white morning'; if (h >= 11.5 && h < 16 && walk < .5 && left(.93, lies) > .5 && lies.wet > .4) return 'The snow is melting'
  const sunny = fronts(d); if (!gray && h >= sunny.from && h < sunny.to) return 'Sun on the storefronts'
  if (h < 1) return 'The last slices'; if (h < rise) return 'After hours'; if (h < 9.4) return 'The way to work'; if (h < 11.5) return 'Morning on Library Street'; if (h < 13.7) return out ? 'Lunch on the sidewalk' : 'Lunch hour'
  if (h < 17) return 'Afternoon on Library Street'; if (h < 19) return 'The way home'; if (h < 22.9) return 'Dinner under the lights'; return out ? 'The late tables' : 'The late kitchens'
}
/** good moments of the day of all, in hours, one after another */
export function moments(all, sky) {
  const d = dayOf(all), rise = sunTimes(all).rise - d, set = sunTimes(all).set - d, out = patio(d + 12.6) > .15, list = [[rise + .15, 'First light'], [Math.max(8.4, rise + .7), 'The way to work'], [12.6, out ? 'Lunch on the sidewalk' : 'Lunch hour'], [fronts(d).best, 'Sun on the storefronts'], [set - .6, 'Golden hour'], [set + .3, 'The signs come on'], [22.6, out ? 'The late tables' : 'The late kitchens'], [23.8, 'The last slices']]
  if (festive(d + 19).lit) list.push([set + .8, 'Garlands over the windows'])
  if (seasonOn(all) === 'winter') for (let h = 0, was = 1; h < 23; h += 1 / 6) { const { snow } = weather(d + h, sky); if (snow > .3 && was <= .3) { list.push([h + .25, 'Snow on Library Street']); break } was = snow }
  return list.filter(([h, title]) => !/Sun|Golden|First light/.test(title) || weather(d + h, sky).grey < .6).map(([h, title]) => ({ all: d + h, title })).sort((a, b) => a.all - b.all)
}
/** where to lean in. at: meters east, north and up; h: how much of the picture's height to see */
export const PLACES = [
  { name: '1274 Library', note: 'Terracotta on the corner', at: [-17, 85.5, 8], h: .36 },
  { name: 'Vicente’s', note: 'Cuban food, blue neon', at: [6, 70.5, 3.4], h: .15 },
  { name: 'Mootz', note: 'Pizza, whole or by the slice', at: [33.5, 53, 3.4], h: .12 },
  { name: 'The patios', note: 'Under the garage', at: [45.5, 46.5, 2], h: .13 },
  { name: 'The garage roof', note: 'Above the mural', at: [66, 46, 34], h: .13 },
  { name: '7 Greens', note: 'Salads, by the glass stair', at: [60.5, 39, 3], h: .13 },
  { name: 'The People Mover', note: 'Passes every three minutes', at: [-29, 40, 9], h: .34 },
  { name: 'Young Lincoln', note: 'On the library’s lawn', at: [-7, 47, 1.5], h: .2 },
  { name: 'The Y', note: 'Across Grand River', at: [-46, 114, 9], h: .24 }]
