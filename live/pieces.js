// The picture comes in pieces: the whole of it soft, then halves, quarters and eighths, sharper each time. Not every sharp piece exists.
// Everything here is plain arithmetic, so that it can be tested without a browser.
export const ASPECT = 16 / 9
/** the pieces to show for a view, soft to sharp. need: how many times sharper than the whole picture the screen could show. has: names of the pieces there are, such as 4-1-2 */
export function pieces(v, need, has) {
  const out = ['1-0-0']; for (const q of [2, 4, 8]) { if (need < q * .625) break; const from = (a, n) => Math.max(0, Math.floor(a * n + 1e-6)), to = (a, n) => Math.min(n - 1, Math.floor(a * n - 1e-6))
    for (let j = from(1 - v.y - v.h, q); j <= to(1 - v.y, q); j++) for (let i = from(v.x / ASPECT, q); i <= to((v.x + v.w) / ASPECT, q); i++) if (has.has(`${q}-${i}-${j}`)) out.push(`${q}-${i}-${j}`) } return out }
/** whether everything a piece shows in this view is painted over by sharper pieces, which need not be drawn twice. done: names of the pieces that are fully there */
export function hidden(name, v, done) {
  const [q, i, j] = name.split('-').map(Number); if (q >= 8) return false
  for (const b of [0, 1]) for (const a of [0, 1]) { const x = (2 * i + a) / (2 * q) * ASPECT, y = 1 - (2 * j + b + 1) / (2 * q), w = ASPECT / (2 * q), h = 1 / (2 * q); if (x >= v.x + v.w || x + w <= v.x || y >= v.y + v.h || y + h <= v.y) continue; const k = `${2 * q}-${2 * i + a}-${2 * j + b}`; if (!done.has(k) && !hidden(k, v, done)) return false } return true }
/** where in the picture a place on the street is: x, y from the bottom left, in heights of the whole picture. P: plate.json */
export function whereabouts(P, p) { const d = p.map((v, i) => v - P.eye[i]), c = [0, 1, 2].map((k) => P.turn[0][k] * d[0] + P.turn[1][k] * d[1] + P.turn[2][k] * d[2]); return [(c[0] / -c[2] / P.tan * .5 + .5) * ASPECT, (c[1] / -c[2] / P.tan * ASPECT - 2 * P.shift * ASPECT + 1) * .5] }
