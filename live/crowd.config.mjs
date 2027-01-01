// For kit/page/crowd/watch.mjs: nobody may appear or vanish where they can be seen.   node kit/page/crowd/watch.mjs [season ...]
import { readFileSync } from 'node:fs'
import { DOORS } from './spots.js'
import { HOME } from './puss.js'
const { door: [u, w], o, t, n } = JSON.parse(readFileSync(new URL('data/roof.json', import.meta.url)))
export default {
  page: (season) => `?still=1&season=${season}&w=1280&h=720&fine=5`,
  days: { summer: '2027-07-10', autumn: '2026-10-17', winter: '2026-12-19', spring: '2027-04-14' },
  hours: [7.4, 8.6, 10.7, 12.3, 14.1, 16.2, 17.6, 18.4, 20.1, 21.6, 23.3, 1.2], seconds: 90,
  // a step inside each door, where people come out of the dark of it
  // and the stairs on the garage's roof. Whoever gets into a car up there is not counted (rides, in figures.js). And the cat's own way in, behind the stair house on the library
  doors: [...Object.values(DOORS).map(([, inside]) => inside), [o[0] + u * t[0] + w * n[0], o[1] + u * t[1] + w * n[1]], HOME], reach: 1.6,
  /** runs in the page: one moment, and whoever is out in it */
  draw: (all) => { api.bodies.met = []; api.draw(all * 3600, {}, false, true, all); return api.bodies.met },
  /** and the same moment painted, close to one place */
  look: async (all, at) => { const [cx, cy] = api.stage.whereabouts(at), go = () => api.draw(all * 3600, { cx, cy, h: .1 }, true, true, all); go(); for (let i = 0; i < 200 && api.stage.missing; i++) { await new Promise((r) => setTimeout(r, 30)); go() } return document.querySelector('canvas').toDataURL('image/jpeg', .9) } }
