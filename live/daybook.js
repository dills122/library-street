// What to call the hour, what is worth seeing in a day, and where to lean in.
import { SUN_TIMES } from './clock.js'
const { rise, set } = SUN_TIMES
/** the name of an hour of the day */
export function phase(h) {
  if (h > rise - .75 && h < rise + .8) return 'First light'; if (h > set - 1.1 && h < set) return 'Golden hour'; if (h >= set && h < set + .75) return 'Blue hour'
  if (h < 1) return 'The last slices'; if (h < rise) return 'After hours'; if (h < 9.4) return 'The way to work'; if (h < 11.5) return 'Morning on Library Street'; if (h < 13.7) return 'Lunch on the sidewalk'
  if (h < 17) return 'Sun on the storefronts'; if (h < 19) return 'The way home'; if (h < 22.9) return 'Dinner under the lights'; return 'The late tables'
}
/** good moments of the day, in hours */
export const MOMENTS = [{ at: rise + .15, title: 'First light' }, { at: 8.4, title: 'The way to work' }, { at: 12.6, title: 'Lunch on the sidewalk' }, { at: 16.2, title: 'Sun on the storefronts' }, { at: set - .6, title: 'Golden hour' }, { at: set + .25, title: 'The signs come on' }, { at: 22.6, title: 'The late tables' }, { at: 23.8, title: 'The last slices' }]
/** where to lean in. at: meters east, north and up; h: how much of the picture's height to see */
export const PLACES = [
  { name: '1274 Library', note: 'Terracotta on the corner', at: [-17, 85.5, 8], h: .36 },
  { name: 'Vicente’s', note: 'Red umbrellas, Cuban food', at: [6, 70.5, 3.4], h: .15 },
  { name: 'Mootz', note: 'Pizza, whole or by the slice', at: [33.5, 53, 3.4], h: .12 },
  { name: 'The patios', note: 'Under the garage', at: [45.5, 46.5, 2], h: .13 },
  { name: '7 Greens', note: 'Salads, by the glass stair', at: [60.5, 39, 3], h: .13 },
  { name: 'The People Mover', note: 'Passes every three minutes', at: [-29, 40, 9], h: .34 },
  { name: 'Young Lincoln', note: 'On the library’s lawn', at: [-7, 47, 1.5], h: .2 },
  { name: 'The Y', note: 'Across Grand River', at: [-46, 114, 9], h: .24 }]
