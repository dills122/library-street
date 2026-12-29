import * as T from 'three'
import { Stage } from './stage.js'
import { Day, sun, summer } from './day.js'
import { Shade } from './shade.js'
import { Clock } from './clock.js'
import { ASPECT } from './pieces.js'
import { framed } from './view.js'
import { open } from './controls.js'
import { Bodies, Cars, signals } from './figures.js'
import { Traffic } from './traffic.js'
import { Train } from './train.js'
import { Cast } from './cast.js'
import { lamp } from './streets.js'
// the tools open the page with ?still and draw what they like; for everybody else it opens live
const q = new URLSearchParams(location.search), still = q.has('still'), clock = new Clock(), $ = (s) => document.querySelector(s), RAW = async (f) => { const r = await fetch('data/' + f); if (!r.ok) throw new Error(f + ' is missing'); return r }, J = (f) => RAW(f).then((r) => r.json())
// the big lists of numbers travel squeezed. Some servers open them on the way
const BIN = async (f) => { const b = await (await RAW(f + '.gz')).arrayBuffer(), [x, y] = new Uint8Array(b, 0, 2); return x === 0x1f && y === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b }
try {
  const canvas = $('canvas'), gl = new T.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: still, powerPreference: 'high-performance' }); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.toneMapping = T.NoToneMapping; gl.setPixelRatio(1)
  const LIGHTS = ['a', 'b', 'w', 's0', 's1', 's2', 's3', 's4', 's5'], [plate, place, routes, ways, track, ch, lh, sh, sb, cb, th, tv, ti, tt, ...lb] = await Promise.all([J('summer-view/plate.json'), J('place.json'), J('routes.json'), J('ways.json'), J('track.json'), J('cars.json'), J('light.json'), J('sky.json'), BIN('sky.bin'), BIN('cars.bin'), J('shade.json'), ...['shade-v.bin', 'shade-i.bin', 'shade-trees.bin', ...LIGHTS.map((k) => `light-${k}.bin`)].map(BIN)])
  const parts = lb.map((b) => new Uint16Array(b)), stage = new Stage(gl, { ...plate, name: 'summer-view' }, 'data/'); stage.instant = still; await stage.ready(); stage.light(parts, lh); stage.shader = new Shade(gl, { v: new Float32Array(tv), i: new Uint32Array(ti), trees: new Uint16Array(tt), head: th }, still && +q.get('sun') || (matchMedia('(pointer:coarse)').matches ? 2048 : 4096))
  const day = new Day(sh, sb, place.rooms), bodies = new Bodies(stage.G, 6000), cast = new Cast({ routes, ways, place, grid: { ...lh, parts } }), cars = new Cars(stage.G, ch, cb), traffic = new Traffic(), train = new Train(track), BEAM = [1.15, .9, .5]
  // finest brush and full size to begin with
  const STEPS = [[5, 1440], [4, 1440], [4, 1080], [3, 900]], resize = (w, h, step) => { const [fine, tall] = still ? [+(q.get('fine') ?? 5), 1440] : STEPS[step], k = still ? 1 : Math.min(devicePixelRatio, tall / h); gl.setSize(Math.round(w * k) & ~1, Math.round(h * k) & ~1, false); stage.size(canvas.width, canvas.height, { fine }) }
  // the light for one moment. The sun is moved in steps of a few seconds, far too small to see
  let shown = null; const moment = (all) => { if (shown != null && Math.abs(all - shown) < 1e-4) return; shown = all; const ms = summer(all), D = day.at(ms, ((all % 24) + 24) % 24), s = sun(Math.floor(ms / 4000) * 4000), c = Math.cos(s.el * Math.PI / 180); stage.sunDir = [Math.sin(s.az * Math.PI / 180) * c, Math.cos(s.az * Math.PI / 180) * c, Math.sin(s.el * Math.PI / 180)]; stage.moment(D, (all % 1536) * .5) }
  /** t: the clock feet and wheels go by, in seconds. all: hours. crowd: whether anybody is out. run: how fast the day goes */
  function draw(t, view, painted = true, crowd = true, all = 21.4667, run = 1) {
    moment(all); traffic.hourAt = cast.hourAt = run > 60 ? () => all : (u) => all + (u - t) * run / 3600; cast.rate = run; stage.look(view); stage.marks.n = 0; bodies.begin(); let list = []
    if (crowd) { signals(bodies, place.signals, (street) => lamp(street, t)); list = traffic.at(t)
      // what is dark under a car, and the light its lamps throw ahead
      for (const c of list) { const x = Math.cos(c.d), y = Math.sin(c.d), at = (a) => [c.x + x * a, c.y + y * a]; stage.shadow(...at(-1.6), ...at(1.6), 1.05, 1.05, [.8, .78, .72], 2); stage.beam(...at(1.6), ...at(17), .8, 2.7, BEAM.map((v) => v * stage.D.lamps)) }
      cast.frame(t, bodies, stage); list = [...list, ...train.at(all)] }
    stage.draw(t % 7200, crowd ? [...cars.place(list), bodies.end()] : [], painted); return list }
  const middle = { cx: ASPECT / 2, cy: .5, h: 1 }; if (still) resize(+(q.get('w') ?? 2560), +(q.get('h') ?? 1440))
  window.api = { draw: (t, v = {}, p, c, hour, run) => draw(t, framed({ ...middle, ...v }, canvas.width / canvas.height), p, c, hour, run), stage, day, traffic, train, cast, bodies, gl }
  if (still) window.ready = true; else open({ clock, canvas, stage, resize, STEPS, draw: (t, view, all, run) => draw(t, view, true, true, all, run) })
} catch (e) { window.failed = e.stack ?? String(e); document.body.classList.add('failed'); throw e }
