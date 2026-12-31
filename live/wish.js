// What somebody asks for: another season is another picture, so the page opens again, and takes the wish along. In the address the same words work: ?season=autumn&at=17.5, ?date=2027-05-05, ?sky=snow
import { dayOf, hourOf, fromKey, keyOf } from './clock.js'
import { SEASONS, SKIES, seasonOn } from './season.js'
const NOTE = 'library-street', at = (w, f) => { try { return f(w.sessionStorage) } catch { return undefined } }
/** leaves a wish for the next time this page opens in this tab. Where nothing may be stored the tab's own name carries it */
export const leave = (wish, w = window) => { const s = String(new URLSearchParams(wish)); if (at(w, (o) => { o.setItem(NOTE, s); return o.getItem(NOTE) }) !== s) w.name = `${NOTE}?${s}` }
/** takes it back, once; null if there is none */
export const take = (w = window) => { let s = at(w, (o) => { const v = o.getItem(NOTE); o.removeItem(NOTE); return v }) ?? null; if (w.name?.startsWith(NOTE + '?')) { s ??= w.name.slice(NOTE.length + 1); w.name = '' } return s === null ? null : new URLSearchParams(s) }
/** the moment that is wished for, in hours (null: live), and the weather */
export function wanted(q, now) {
  const date = q.get('date') && fromKey(q.get('date')), season = Object.hasOwn(SEASONS, q.get('season') ?? '') ? q.get('season') : null, h = q.has('at') && q.get('at') !== '' ? +q.get('at') : NaN, hour = h >= 0 && h < 24 ? h : null
  let d = dayOf(now); if (typeof date === 'number' && date > 0) d = date; else if (season && seasonOn(now) !== season) d = fromKey(keyOf(now).slice(0, 4) + keyOf(SEASONS[season].day).slice(4))
  return { all: hour !== null || d !== dayOf(now) ? d + (hour ?? hourOf(now)) : null, sky: Object.hasOwn(SKIES, q.get('sky') ?? '') ? q.get('sky') : 'any', ...(q.has('paused') && { paused: true }) }
}
/** A link saved in the first version of this painting (../first), #at=3432352&weather=snow&still=1, in the words used here; null if the address holds none. Its seconds count from 6 November 2026 */
export function saved(hash) {
  const o = new URLSearchParams(hash.slice(1)), at = parseFloat(o.get('at')); if (!(Math.abs(at) < 2e9)) return null
  const all = Date.UTC(2026, 10, 6) / 36e5 + at / 3600, q = new URLSearchParams({ date: keyOf(all), at: hourOf(all) }); if (o.has('weather')) q.set('sky', o.get('weather')); if (o.has('still')) q.set('paused', 1); return q
}
