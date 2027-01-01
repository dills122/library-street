// How the street fills and empties over a day, and when each shop has its lights on. Shares run from 0 (nobody) to 1 (an evening in June); hours are Detroit's, counted on from 1970 so that the season is known; a bare hour, up to 24, is one in June.
import { dice } from './people.js'
import { crowd, patio } from './season.js'
const roll = dice('hours'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k)
const read = (T, h) => { h = ((h % 24) + 24) % 24; let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; const [a, u] = T[i], [b, v] = T[i + 1]; return u + (v - u) * ease(clamp((h - a) / (b - a))) }
const WALK = [[0, .4], [1.5, .25], [2.6, .1], [4, .04], [5.5, .08], [7, .4], [8.3, .8], [10, .5], [12.2, 1.02], [13.5, .8], [15.5, .65], [17.3, 1.02], [21.7, 1.02], [23, .65], [24, .4]]
const TABLE = [[0, .2], [1, 0], [11, 0], [12.2, .95], [13.6, .7], [15.5, .3], [18.4, 1.02], [21.8, 1.02], [23, .55], [24, .2]]
const CARS = [[0, .35], [2, .2], [4, .1], [6, .4], [8, 1], [10, .75], [12, .9], [15, .8], [17, 1.1], [19.5, .95], [21.8, 1], [23, .55], [24, .35]]
export const walkers = (h) => read(WALK, h) * crowd(h), diners = (h) => read(TABLE, h) * patio(h), cars = (h) => read(CARS, h)
/** when the lights of each shop are on, from and to. Made up, but about right for each kind of place */
export const OPEN = { 1274: [9, 23.5], 1260: [8, 19.5], vicente: [11, 25], lelabo: [9.5, 21.9], mootz: [10.5, 26], patio: [11, 24.6], yoga: [6, 21.6], greens: [10, 21.8], corner: [7, 23], ymca: [5, 22.5], queens: [11, 26], train: [6.8, 24.3] }
/** 1 while a place is open, 0 while it is shut */
export const open = (where, h) => { const o = OPEN[where]; h = ((h % 24) + 24) % 24; return !o ? null : h >= o[0] && h < o[1] || h + 24 < o[1] ? 1 : 0 }
const LONG = { table: 1.1 }, on = (T, id, n, long) => roll(id, n, 'in') < T((n + .5 - roll(id, 'phase')) * long)
/** would the guests of a table like to be out there? */
export const wants = (id, h) => on(diners, id, Math.floor(h / LONG.table + roll(id, 'phase')), LONG.table)
/** the same for anybody: would they like to be there in their n-th turn, how long one is in hours, and when those turns begin for them */
export const wish = (kind, id, n) => on(kind === 'table' ? diners : walkers, id, n, turnOf(kind)), turnOf = (kind) => LONG[kind] ?? .3, phase = (id) => roll(id, 'phase')
/** somebody who comes and goes, when the day runs too fast to watch anybody walk up: 0 away, 1 here, fading for a few seconds in between. kind: table or knot. rate: how fast the day runs */
export function here(kind, id, h, rate = 1) {
  const T = kind === 'table' ? diners : walkers, long = LONG[kind] ?? .3, u = h / long + roll(id, 'phase'), b = Math.floor(u), soft = Math.min(.25, 3 * Math.max(1, rate) / 3600 / long), at = (n) => on(T, id, n, long) ? 1 : 0
  const k = u - b; return k < soft ? at(b - 1) + (at(b) - at(b - 1)) * ease(k / soft) : at(b)
}
