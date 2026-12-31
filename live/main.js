import * as T from 'three'
import { Stage } from './stage.js'
import { Day, sun } from './day.js'
import { Shade } from './shade.js'
import { Clock, dayOf, hourOf, sunlit } from './clock.js'
import { SEASONS, seasonOn, weather, festive, plowed, roofOpen, lying, left } from './season.js'
import { wanted, take, saved } from './wish.js'
import { Garlands } from './garlands.js'
import { ASPECT } from './pieces.js'
import { framed } from './view.js'
import { listen } from './listen.js'
import { open } from './controls.js'
import { styleNamed } from './styles.js'
import { Bodies, Cars, signals } from './figures.js'
import { Traffic } from './traffic.js'
import { garageVisit, Roof } from './roof.js'
import { Inside } from './inside.js'
import { Train } from './train.js'
import { Cast, crowns } from './cast.js'
import { lamp } from './streets.js'
// the tools open the page with ?still, and ?season, and draw what they like; for everybody else it opens live, or where the last page or the address says
const q = new URLSearchParams(location.search), still = q.has('still'), clock = new Clock(), $ = (s) => document.querySelector(s), RAW = async (f) => { const r = await fetch('data/' + f); if (!r.ok) throw new Error(f + ' is missing'); return r }, J = (f) => RAW(f).then((r) => r.json())
// the big lists of numbers travel squeezed. Some servers open them on the way
const BIN = async (f) => { const b = await (await RAW(f + '.gz')).arrayBuffer(), [x, y] = new Uint8Array(b, 0, 2); return x === 0x1f && y === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b }
// Which season's picture it is follows from the date. If that one cannot be had it is a day in June, and says so: then `back` is how many hours the light and the people are behind the date
const wish = wanted((!still && (take() ?? saved(location.hash))) || q, clock.all), asked = still ? (SEASONS[q.get('season')] ? q.get('season') : 'summer') : seasonOn(wish.all ?? clock.all)
if (!still) addEventListener('hashchange', () => { if (saved(location.hash)) location.reload() })
let time = asked, sky = wish.sky; const own = (f) => SEASONS[time].own.includes(f) ? `${time}/${f}` : f
try {
  const canvas = $('canvas'), gl = new T.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: still, powerPreference: 'high-performance' }); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.toneMapping = T.NoToneMapping; gl.setPixelRatio(1); gl.sortObjects = false // everything is drawn one by one, in the order asked for
  // first the street itself, with its light and shadows. Whatever is missing of a season, down to the last picture of the whole view, it is June instead
  const phone = matchMedia('(pointer:coarse)').matches
  const first = async () => { const [plate, ...shade] = await Promise.all([J(`${time}-view/plate.json`), J(own('shade.json')), ...['shade-v.bin', 'shade-i.bin', 'shade-trees.bin'].map((f) => BIN(own(f)))]), stage = new Stage(gl, { ...plate, name: time + '-view' }, 'data/'); stage.instant = still; if (still) stage.style = styleNamed(q.get('style')); if (phone) stage.most = 2; await stage.ready(); return [stage, ...shade] }
  const [place, sh, sb, [stage, th, tv, ti, tt]] = await Promise.all([J('place.json'), J('sky.json'), BIN('sky.bin'), first().catch((e) => { if (time === 'summer' || still) throw e; console.warn(String(e)); time = 'summer'; sky = 'clear'; return first() })]); stage.shader = new Shade(gl, { v: new Float32Array(tv), i: new Uint32Array(ti), trees: new Uint16Array(tt), head: th }, still && +q.get('sun') || (phone ? 2048 : 4096))
  const day = new Day(sh, sb, place.rooms), BEAM = [1.15, .9, .5], api = window.api = { stage, day, gl }, green = new Garlands(place.garlands, new Bodies(stage.G, 2600, 0, 0)), season = SEASONS[time]
  const back = still || time === asked ? 0 : dayOf(wish.all ?? clock.all) - season.day, seen = (all) => all >= 1000 ? all - back : time === 'summer' ? all : season.day + all + (all < 4 ? 24 : 0)          // the tools give an hour alone
  // then everybody on it. since: the second they were here; whoever is under way by then drives and walks in, unless they were in time for the first picture
  const audio = still ? null : listen(clock)
  let since = -Infinity, page; const LIGHTS = ['a', 'b', 'w', 's0', 's1', 's2', 's3', 's4', 's5'], people = async () => {
    const [routes, ways, waits, track, deck, floors, ch, lh, cb, ...lb] = await Promise.all([J('routes.json'), J('ways.json'), J('waits.json'), J('track.json'), J('roof.json'), J('inside.json'), J('cars.json'), J('light.json'), ...['cars.bin', ...LIGHTS.map((k) => own(`light-${k}.bin`))].map(BIN)]), parts = lb.map((b) => new Uint16Array(b))
    stage.light(parts, lh); stage.walls([floors.front, floors.back]); Object.assign(api, { bodies: new Bodies(stage.G, 6000), cars: new Cars(stage.G, ch, cb), traffic: new Traffic(), roof: Object.assign(new Roof(deck), { winter: time === 'winter', open: (h, lag) => roofOpen(h, sky, lag) }), train: new Train(track), cast: new Cast({ routes, ways, waits, place, season: time, trees: crowns(th.put, season.falls), grid: { ...lh, parts } }) }); api.traffic.shut = (h) => api.roof.winter && !api.roof.open(h); api.inside = new Inside(floors, api.traffic, api.roof); if (window.ready && clock.running) since = clock.t; page?.wake() }
  const come = async (wait = 5000) => { try { await people() } catch (e) { if (still) throw e; console.warn(String(e)); await new Promise((r) => setTimeout(r, wait)); return come(Math.min(12e4, wait * 2)) } }
  // a step says how fine and how large to paint, and how sharp the shadows are (pace.js); the tools choose for themselves
  const resize = (w, h, step) => { const { fine, k, sun } = still ? { fine: +(q.get('fine') ?? 5), k: 1 } : step; gl.setSize(Math.round(w * k) & ~1, Math.round(h * k) & ~1, false); stage.size(canvas.width, canvas.height, { fine, sun: sun && Math.min(sun, phone ? 2048 : 4096) }) }
  // the light for one moment. The sun is moved in steps of a few seconds, far too small to see
  let shown = null, lies = { thick: 0, worn: 0, wet: 0 }; const moment = (all) => { if (shown != null && Math.abs(all - shown) < 1e-4) return; shown = all; const ms = sunlit(all), D = day.at(ms, hourOf(all), weather(all, sky)), s = sun(Math.floor(ms / 4000) * 4000), c = Math.cos(s.el * Math.PI / 180); stage.sunDir = [Math.sin(s.az * Math.PI / 180) * c, Math.cos(s.az * Math.PI / 180) * c, Math.sin(s.el * Math.PI / 180)]; stage.G.uPlow.value = plowed(all, sky); stage.snows(lies = lying(all, sky)); stage.moment(D, (all % 1536) * .5) }
  /** t: the clock feet and wheels go by, in seconds. all: hours. crowd: whether anybody is out. run: how fast the day goes */
  function draw(t, view, painted = true, crowd = true, all = 21.4667, run = 1) {
    all = seen(all); moment(all); stage.look(view); stage.marks.n = 0; let list = [], { cast, traffic, roof, inside, train, cars, bodies } = api; crowd &&= !!cast
    if (crowd) { traffic.hourAt = roof.hourAt = cast.hourAt = run > 60 ? () => all : (u) => all + (u - t) * run / 3600; cast.rate = run; bodies.here = stage.here = Math.max(0, Math.min(1, (t - since) / 2)); bodies.begin(); signals(bodies, place.signals, (street) => lamp(street, t)); list = traffic.at(t).filter((c) => c.from >= since)
      // what is dark under a car, and the light its lamps throw ahead
      for (const c of list) { const x = Math.cos(c.d), y = Math.sin(c.d), at = (a) => [c.x + x * a, c.y + y * a]; stage.shadow(...at(-1.6), ...at(1.6), 1.05, 1.05, [.8, .78, .72], 2); stage.beam(...at(1.6), ...at(17), .8, 2.7, BEAM.map((v) => v * stage.D.lamps)) }
      stage.people = cast.frame(t, bodies, stage); if (t % 180 < t - since) list = [...list, ...train.at(all, t, run)]
      // and up on the garage's roof
      const top = roof.at(t)
      audio?.frame({ t, view, all, run, sky, season: time, plate: stage.P, list, walkers: stage.people,
        tables: cast.laid, garage: top, road: stage.melts ? Math.max(stage.G.uPlow.value, 1 - left(.1, lies)) : stage.G.uPlow.value, snowy: stage.lies > .45 })
      stage.people = [...stage.people, ...cast.upstairs(top.folk, top.deck, bodies, stage)]; stage.floor = top.deck
      for (const c of top.cars) { const x = Math.cos(c.d), y = Math.sin(c.d), at = (a) => [c.x + x * a, c.y + y * a]; if (c.z > -.3) stage.shadow(...at(-1.6), ...at(1.6), 1.05, 1.05, [.8, .78, .72], 2); if (c.on && c.z > -1) stage.beam(...at(1.6), ...at(13), .8, 2.5, BEAM.map((v) => v * stage.D.lamps)) }
      // and on the floors below it, where headlights are on by day too
      const within = inside.at(t).map((c) => ({ ...c, here: stage.here })), glow = BEAM.map((v) => v * Math.max(.3, stage.D.lamps)); for (const c of within) { const x = Math.cos(c.d), y = Math.sin(c.d), at = (a) => [c.x + x * a, c.y + y * a]; stage.floor = c.z; stage.behind = c.wing === 'front' ? 1 : 2; stage.shadow(...at(-1.6), ...at(1.6), 1.05, 1.05, [.62, .6, .58], 2); if (c.on) stage.beam(...at(1.6), ...at(11), .8, 2.3, glow) }
      stage.floor = stage.behind = 0; list = [...list, ...top.cars.map((c) => ({ ...c, z: c.z + top.deck, here: stage.here })), ...within] }
    stage.draw(t % 7200, crowd ? [...cars.place(list), bodies.end(), ...hung(all)] : hung(all), painted); return list }
  const hung = (all) => { const m = green.at(festive(all)); if (m) m.hangs = true; return m ? [m] : [] }
  const middle = { cx: ASPECT / 2, cy: .5, h: 1 }; if (still) resize(+(q.get('w') ?? 2560), +(q.get('h') ?? 1440))
  api.draw = (t, v = {}, p, c, hour, run) => draw(t, framed({ ...middle, ...v }, canvas.width / canvas.height), p, c, hour, run)
  // people get a moment to be in time for the first picture
  // when somebody next comes for a car: on the roof, or inside while snow keeps the roof empty. Whoever is where depends on the hour, and that on when we ask
  const fetched = (all, now) => { const { traffic, roof, inside } = api, up = { t: garageVisit(now) }; if (!roof) return up; const at = (t) => { traffic.hourAt = roof.hourAt = (u) => seen(all) + (u - t) / 3600 }; at(up.t); if (roof.at(up.t + 5).cars.some((c) => !c.stands)) return up; let v = { t: now }; for (let i = 0; i < 4; i++) { at(v.t); const next = inside.leaving(v.t); if (!next) return up; const same = next.t === v.t; v = next; if (same) break } return v }
  const all = come(); if (still) { await all; window.ready = true } else { await Promise.race([all, new Promise((r) => setTimeout(r, 2500))]); page = open({ audio, clock, canvas, stage, resize, wish, asked, season: time, seen, setSky: (v) => { sky = v; shown = null }, fetched, draw: (t, view, all, run) => draw(t, view, true, true, all, run),
    // whatever may still come by: people, cars and trains, if they are here already
    others: () => { const { bodies, cars } = api; return bodies ? [bodies.mesh, cars.place([{ kind: 'suv', x: 0, y: 0, d: 0, color: '#000' }])[0], green.bodies.mesh].flatMap((m) => [m, m.twin]) : [] } }) }
} catch (e) { window.failed = e.stack ?? String(e); document.body.classList.add('failed'); throw e }
