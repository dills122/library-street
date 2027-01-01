// The library's cat: her places on its roof, and her habits. cat.js says how she moves. She sleeps where the machines keep it warm, and sits on the copper ridge when there is something to see down on the street.
import { Cat, Ways } from './cat.js'
import { sunTimes } from './clock.js'
import { weather, lying } from './season.js'
// the flat part of the roof and the ridge around it, as blender/library.py builds them: u along Farmer Street, w toward the library's round end
const FLAT = 12.75, MID = [20.75, 17.694], T = [.505, -.863], N = [-.863, -.505], on = (u, w, z = 0) => [MID[0] + T[0] * u + N[0] * w, MID[1] + T[1] * u + N[1] * w, FLAT + z]
const EDGE = [49.74, 18.97], ALONG = [-.868, .496], IN = [-.496, -.868], crest = (s, deep, z) => [EDGE[0] + ALONG[0] * s + IN[0] * deep, EDGE[1] + ALONG[1] * s + IN[1] * deep, z] // the side above the patios: s meters along the gutter, deep in from it
const WAYS = new Ways({
  home: on(7.2, -11.2), corner: on(5.6, -11), side: on(5.5, -8.1), gate: on(3, -5), lane: on(1.6, -2.3), east: on(2.6, -.6), south: on(1.2, 1.25), west: on(-2.9, -.8),
  glass: on(.1, 1.15), toVent: on(-1.25, 1.25), vent: on(-1.3, 2.2, .745), toFar: on(-3.95, 1.25), far: on(-4, 2.2, .745), toFan: on(-2.45, -2.2), fan: on(-2.45, -3.5, 1.55),
  foot: crest(20, 9.15, FLAT), ledge: crest(20, 8.3, 13.98), ridge: crest(20, 7.4, 14.73), ridge2: crest(25.5, 7.4, 14.73) },
[['home', 'corner'], ['corner', 'side'], ['side', 'gate'], ['gate', 'lane'], ['gate', 'east'], ['east', 'south'], ['south', 'glass'], ['glass', 'toVent'], ['toVent', 'toFar'], ['toFar', 'west'], ['west', 'toFan'], ['lane', 'toFan'], ['toVent', 'vent'], ['toFar', 'far'], ['toFan', 'fan'], ['gate', 'foot'], ['side', 'foot'], ['foot', 'ledge'], ['ledge', 'ridge'], ['ridge', 'ridge2']])
const A = Math.atan2(T[1], T[0]), STREET = Math.atan2(-IN[1], -IN[0]), CREST = Math.atan2(ALONG[1], ALONG[0])
const SPOTS = {
  home: { f: 0, nap: 1, out: true }, // behind the stone stair house, where nobody can see her
  vent: { f: A + .12, sit: A - .5, nap: .85 }, far: { f: A + Math.PI - .1, sit: A - .9, nap: .85 }, fan: { f: A - 1.35, sit: A - 1.1, nap: .7 }, glass: { f: A + Math.PI / 2, nap: 0 },
  ridge: { f: CREST, sit: STREET - .15, nap: .25 }, ridge2: { f: CREST + .1, sit: STREET + .2, nap: .25 } }
/** her way in, where nobody can see it */
export const HOME = WAYS.nodes.home
/** where the light is known up there: the next roof over that lies as open to the sky (the light map has nothing under the library's own) */
export const OPEN = [55, 20]
/** The cat herself. sky: says which weather was asked for */
export const puss = (sky) => new Cat({ ways: WAYS, spots: SPOTS, looks: { k: 1.3 }, plan: (n, go, roll) => { const d = n * 24, wet = (h) => weather(d + h, sky()).snow > .03, white = (h) => lying(d + h, sky()).thick > .25, { rise, set } = sunTimes(d + 12), up = rise - d, down = set - d
  // who has been out all night sleeps until the sun is over the roofs
  let h = Math.max(6.6, up + .2) + 1.1 * roll('up'); const bed = 24.4 + 1.3 * roll('bed'), lunch = 13.4 + 1.6 * roll('lunch'); let fed = false
  for (let i = 0; h < bed; i++) { if (wet(h) || wet(h + .2)) { go('home', h); h += .4; continue }
    let stay = .35 + .95 * roll('stay', i); const r = roll('where', i), warm = r < .4 ? 'vent' : r < .7 ? 'far' : 'fan', look = r < .55 ? 'ridge' : 'ridge2', busy = h > 11.7 && h < 13.4 || h > 16.8 && h < 21.6
    if (!fed && h > lunch) { fed = true; go('home', h); h += .5 + .4 * roll('ate'); continue }
    const k = white(h) ? warm : roll('do', i) < (busy ? .62 : .3) ? look : h > down - .3 && roll('glass', i) < .45 ? 'glass' : warm
    for (let q = 0; q < stay; q += .1) if (wet(h + q)) { stay = Math.max(.1, q - .15); break }
    h = Math.max(h + stay, go(k, h) + .15) }
  go('home', h) } })
const SAYS = { vent: 'Asleep on the warm vent', far: 'Asleep on the warm vent', fan: 'Up where the fans blow warm', glass: 'At the skylight, over the readers', ridge: 'On the ridge, watching the street', ridge2: 'On the ridge, watching the street', home: 'In behind the stair house' }
/** for the daybook: what she is up to, and where to lean in on her */
export const find = (cat, all) => { const q = cat.at(all); return { name: 'The library\u2019s cat', note: (q.go ?? 0) > 0 || q.air ? 'Off for a stroll on the roof' : SAYS[q.k].replace('Asleep', q.L > .5 ? 'Asleep' : 'Sitting'), at: q.out ? WAYS.nodes.corner : [q.x, q.y, q.z + .15], h: .1 } }
