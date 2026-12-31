// The light at any moment: where the sun stands over Detroit, what color the sky is, which lamps, signs and windows are on.
import { open } from './hours.js'
const { sin, cos, tan, asin, atan2, PI, exp, sqrt, max, min, floor, abs } = Math, rad = PI / 180
export const LAT = 42.3338, LON = -83.0471
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (k) => k * k * (3 - 2 * k), ramp = (a, b, v) => ease(clamp((v - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k
const h1 = (n) => { const s = sin(n * 91.7 + 3.1) * 43758.5453; return s - floor(s) }
/** a smooth value read off a short list of [where, value] */
const read = (T, x) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const [a, u] = T[i], [b, v] = T[i + 1], k = clamp((x - a) / (b - a)); return Array.isArray(u) ? u.map((q, j) => mix(q, v[j], k)) : mix(u, v, k) }
/** bearing (clockwise from north) and height of the sun in degrees */
export function sun(ms) {
  const d = ms / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * rad, q = 280.459 + .98564736 * d, L = (q + 1.915 * sin(g) + .02 * sin(2 * g)) * rad, e = (23.439 - 4e-7 * d) * rad
  const ra = atan2(cos(e) * sin(L), cos(L)), dec = asin(sin(e) * sin(L)), h = ((18.697374558 + 24.06570982441908 * d) * 15 + LON) * rad - ra, la = LAT * rad
  return { az: ((atan2(-sin(h), tan(dec) * cos(la) - sin(la) * cos(h)) / rad) % 360 + 360) % 360, el: asin(sin(la) * sin(dec) + cos(la) * cos(dec) * cos(h)) / rad }
}
// everything that follows the height of the sun
const STRENGTH = [[-.9, 0], [0, 1.2], [2, 5], [5, 10], [10, 14], [23.4, 20], [40, 31], [58, 38], [72, 40]], TINT = [[-1, [1, .30, .10]], [1, [1, .40, .15]], [5, [1, .53, .24]], [12, [1, .66, .38]], [23.4, [1, .88, .74]], [30, [1, .95, .87]]]
const CLOUD = [[-12, [1, 1, 1.1]], [-3.2, [1.35, 1, 1.05]], [1, [1.9, 1.15, .95]], [6, [2.2, 1.4, .95]], [23.4, [2.1, 1.6, 1.15]], [30, [2.2, 2.15, 2.15]], [45, [2.3, 2.3, 2.4]]]
const HAZE = [[-14, [.36, .33, .42, 1500]], [-8, [.32, .35, .56, 1350]], [-3.2, [.42, .42, .62, 1250]], [1, [.86, .58, .54, 2300]], [6, [1, .68, .44, 3000]], [23.4, [1, .78, .56, 2600]], [30, [.74, .78, .86, 2600]], [45, [.62, .72, .86, 2600]]], COOL = [.66, .74, .86]
const MOOD = [[-13, -.85], [-3.2, -.2], [3, .08], [23, .14], [31, .28], [40, .16], [45, .06]], SKY = [[-3.4, [1, 1]], [-1.5, [.8, 1.2]], [1, [.5, 1.45]], [6, [.46, 1.45]], [23.4, [.62, 1.5]], [31, [.51, 1.5]], [58, [.5, 1.5]]]
const SIDES = [300, 60, 180], SUNS = [[75, 18], [112, 40], [178, 62], [178, 26], [245, 45], [285, 18]], dir = (az, el) => [sin(az * rad) * cos(el * rad), cos(az * rad) * cos(el * rad), sin(el * rad)]
// under low cloud the light of dusk goes back and forth between snow and cloud, and gains by it
const BACK = [[-12, 1.35], [-7, 1.9], [-2.6, 2.4], [0, 1.6], [4, 1]]
const FAR = [[0, .13], [1, .08], [3, .035], [5, .05], [6.5, .11], [8, .08], [15.5, .08], [17.5, .15], [19, .12], [21.4, .12], [22.5, .16], [24, .13]]
const VIEW = 8.5            // the bearing we look in
export const ROOMS = 1280
export class Day {
  constructor(head, bin, rooms) { this.h = head; const half = (h) => { const e = h >> 10 & 31, m = h & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * m / 1024 }; this.S = Float32Array.from(new Uint16Array(bin), half); this.rooms = rooms; this.row = new Float32Array(head.w * head.h * 3); this.on = new Float32Array(ROOMS); this.room = Float32Array.from({ length: ROOMS }, (_, i) => rooms[i - 1] && rooms[i - 1].kind !== 'sign' ? 1 : 0)
    // weights of the four sky lights for every patch of sky, measured from the direction of the sun. Down in the street the horizon is hidden; high walls see all of it
    const { w, h } = head; this.el = Array.from({ length: h }, (_, y) => 90 * ((y + .5) / h) ** 2); this.dw = this.el.map((e, y) => cos(e * rad) * 2 * (y + .5) / h); this.hid = this.el.map((e) => ramp(10, 60, e)) }
  /** ms: the moment. local: hours on Detroit's clock. grey: how much of the sky is one even cloud; snow: how hard it falls */
  at(ms, local, { grey = 0, snow = 0 } = {}) {
    const { az, el } = sun(ms), { h: H, S, row } = this, { w, h, heights: E } = H, D = {}; let i = 0; while (i < E.length - 2 && el > E[i + 1]) i++; const k = clamp((el - E[i]) / (E[i + 1] - E[i])), n = w * h * 3, night = ramp(-3, -12, el), dry = 1 - ramp(0, .5, snow)          // dry: a gray sky from which nothing falls is heavy, but one sees far below it
    // the clear sky, and the city's own glow on it once the sun is well down
    for (let y = 0; y < h; y++) { const low = exp(-this.el[y] / 11) * night, g = [.0075 * night + .026 * low, .0080 * night + .0175 * low, .0165 * night + .0135 * low]; for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { const q = (y * w + x) * 3 + c; row[q] = mix(S[i * n + q], S[(i + 1) * n + q], k) + g[c] } }
    const back = read(BACK, el), cl = read(CLOUD, el).map((v, c) => mix(v, mix(mix([1.42, 1.44, 1.53][c], [1.32, 1.42, 1.72][c], ramp(4, -1, el)), [1.75, 2.05, 3.1][c], night) * back, grey)), C = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], N = [0, 0, 0, 0], O = C.map((c) => [...c]), M = [...N], cover = mix(.2, .96, grey)
    for (let a = 0; a < 48; a++) { const rel = (a + .5) * 7.5, x = min(w - 1, floor((rel < 180 ? rel : 360 - rel) / 180 * w)), g = SIDES.map((s) => max(0, cos((az + rel - s) * rad) + .5) ** 2), all = g[0] + g[1] + g[2]
      for (let y = 0; y < h; y++) { const s = sin(this.el[y] * rad), q = (y * w + x) * 3, l = .2126 * row[q] + .7152 * row[q + 1] + .0722 * row[q + 2]; for (let j = 0; j < 4; j++) { const v = (j ? g[j - 1] / all * (1 - s) : s) * this.dw[y], u = v * this.hid[y]; N[j] += u; M[j] += v; for (let c = 0; c < 3; c++) { const x = row[q + c] * (1 - cover) + l * cl[c] * cover; C[j][c] += u * x; O[j][c] += v * x } } } }
    D.az = az; D.el = el; D.sky = C.map((c, j) => c.map((v) => v / N[j])); D.open = O.map((c, j) => c.map((v) => v / M[j])); D.sun = dir(az, el); const E0 = read(STRENGTH, el) / PI * ramp(-.9, .4, el) * (1 - grey) ** 1.6; D.sunlight = read(TINT, el).map((v) => v * E0)
    const near = SUNS.map((s) => { const v = dir(...s), a = Math.acos(clamp(v[0] * D.sun[0] + v[1] * D.sun[1] + v[2] * D.sun[2], -1, 1)) / rad; return exp(-((a / 24) ** 2)) + 1e-9 }), sum = near.reduce((a, b) => a + b); D.bounce = near.map((v) => v / sum)
    D.lamps = ramp(.3, -2.9, el); D.shops = max(.1, D.lamps) * (1 - .65 * ramp(1.4, 1.7, local) * (1 - ramp(5.8, 6.1, local))); D.dark = ramp(1.5, -2.8, el); D.mood = read(MOOD, el) + grey * mix(.42, .3, night) * (1 - .55 * dry); [D.skyDim, D.skyRich] = read(SKY, el).map((v, i) => mix(v, [mix(.9, .7, ramp(-1, 8, el)) * (1 - mix(.3, .12, night) * dry), 1][i], grey)); D.cloudlight = cl; D.cloudy = mix(.45, 1.35, grey); D.heavy = grey * dry * mix(1, .45, night); D.grey = grey; D.snow = snow
    // haze takes the brightness of the low sky; warm when we look toward a low sun, cooler with the sun behind us
    const low = []; for (let b = VIEW - 36; b < VIEW + 36; b += 6) for (const y of [4, 6, 8, 9]) { const r = abs(((b - az) % 360 + 540) % 360 - 180), q = (y * w + min(w - 1, floor(r / 180 * w))) * 3; low.push(.2126 * row[q] + .7152 * row[q + 1] + .0722 * row[q + 2]) } const ref = low.sort((a, b) => a - b)[Math.floor(low.length * .4)]
    const thin = read([[-3.2, 1], [0, .45], [7, .3], [23.4, .45], [31, .78], [45, .82]], el), z = read(HAZE, el), face = ramp(-.6, .6, cos((az - VIEW) * rad)), warm = el > -3.2 ? mix(.25, 1, face) : 1, hc = [0, 1, 2].map((c) => mix(mix(COOL[c], z[c], .15), z[c], warm)), l = .2126 * hc[0] + .7152 * hc[1] + .0722 * hc[2]; D.fog = [...hc.map((v, c) => mix(v / l * ref * thin, mix(mix([1.06, 1.12, 1.23][c], [.88, 1, 1.4][c], ramp(4, 0, el)), [.82, 1.06, 1.75][c], night) * ref * back * (1 - .3 * dry * (1 - night)) * mix(1, 1.65, snow * night), grey * .85)), mix(z[3], mix(980, 850, night) * (1 + 1.5 * dry), grey) * mix(1, .5, snow)]; D.ref = ref
    // daylight inside the rooms, whiter than their lamps, as strong as the sky outside (measured against true renders of 1:36 pm)
    const inside = ramp(-2, 6, el) * min(1, (.2126 * D.sky[3][0] + .7152 * D.sky[3][1] + .0722 * D.sky[3][2]) / 6.35); D.inside = [.38 * inside, .55 * inside, .7 * inside]
    this.#windows(el, local); D.on = this.on; D.room = this.room; D.row = row; return D
  }
  // who has a light on. Every room keeps its own hours, shops and their signs keep the shop's, and the signs of the town are lit at night
  #windows(el, t) { const { on, rooms } = this, T = t < 12 ? t + 24 : t; let shops = 0, many = 0
    on.fill(0); rooms.forEach((r, i) => { const a = h1(i + 1), b = h1(i * 3.3 + 7), c = h1(i * 5.1 + 2), day = 1 - .7 * ramp(-2, 8, el), up = open(r.where, t); let v = 0
      if (r.kind === 'sign') v = up ?? (el < .8 - 1.5 * a ? 1 : 0)
      else if (r.shop) v = up ? day : .12
      else if (r.office) { if (T > 31 + 1.8 * a || T < 17.4 + 2.4 * b) v = day; else if (r.on ? T < 20.4 + 3.6 * b : c < .12 && T < 22) v = 1; else if (c < .03) v = 1 }
      else { const dusk = el < 1.5 - 4.5 * a || t < 5, bed = 22.3 + 3.4 * b ** 1.4; if (r.on && dusk && T >= 12 && T < bed) v = 1; else if (!r.on && dusk && c < .3 && T > 21.7 + a * 1.6 && T < 22.6 + a * 1.6 + b * 1.4) v = 1; else if (t > 5.2 + 2 * a && t < 6.3 + 2.2 * a && c > .55 && el < 7) v = 1; else if (c < .016) v = el < 2 ? 1 : 0 }   // a few never sleep
      if (r.shop || r.kind === 'sign') { shops += up ?? 1; many++ } on[i + 1] = v })
    const share = read(FAR, t); for (let b = 1; b < 256; b++) on[1024 + b] = clamp((share - (b - 1) / 253) / .008 + 1)
    on[0] = mix(.3, 1, ramp(.3, -2.9, el)) * mix(.55, 1, shops / many) }                      // what all of these throw on the walls and the street around them
}
