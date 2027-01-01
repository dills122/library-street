// Nobody may appear or vanish where it can be seen. Runs the painting's own street for a while, at several hours of several days,
// keeps an eye on every single person, and says where somebody came from nowhere.
//
//   node kit/page/crowd/watch.mjs [season ...]
//
// It reads crowd.config.mjs beside the page (see README.md). SHOTS=folder keeps a picture of every kind of slip, before and after.
// SECONDS=120 watches longer at every hour, HOURS=8.5,12 only those.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { browser, serve } from './browser.mjs'

const main = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href

/** runs inside the page: one day, hour by hour, and everybody in it */
async function follow({ midnight, hours, seconds, step, doors, reach }, draw, sight) {
  const SHOWS = .25
  const see = await sight(midnight + 12)
  const slips = [], all = new Set()
  let moments = 0, people = 0
  for (const hour of hours) {
    let was = new Map()
    for (let i = 0; i < seconds / step; i++) {
      const at = hour + i * step / 3600, now = new Map()
      moments++
      for (const p of draw(midnight + at)) {
        // the same clothes are the same person
        now.set(p.who, { ...p, since: was.get(p.who)?.since ?? i })
        all.add(p.who)
        if (p.k > SHOWS) people++
      }
      const tell = (what, p, more) => {
        if (p.rides || see(p) < 2) return
        const near = Math.min(99, ...doors.map(([x, y, far = reach]) => Math.hypot(x - p.x, y - p.y) - far))
        slips.push({ what, door: near <= 0, hour: at, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +(p.z ?? 0).toFixed(2), walks: p.go > .2, ...more })
      }
      if (i) {
        for (const [who, p] of now) {
          const o = was.get(who), k = o?.k ?? 0
          if (k <= SHOWS && p.k > SHOWS) tell('came', p, { sudden: p.k - k > .6 })
          else if (k > SHOWS && p.k <= SHOWS) tell('went', p, { sudden: k - p.k > .6 })
          else if (o && p.k > SHOWS && Math.hypot(p.x - o.x, p.y - o.y) > 8 * step) tell('jumped', p, { by: +Math.hypot(p.x - o.x, p.y - o.y).toFixed(1) })
        }
        for (const [who, o] of was) if (!now.has(who) && o.k > SHOWS) tell('went', o, { sudden: o.k > .6 })
      }
      was = now
      if (i % 50 === 49) await new Promise(done => setTimeout(done))
    }
  }
  return { slips, moments, people: people / moments, met: all.size }
}

/** how much of somebody can be seen from the window: 0 nothing, 3 from knee to head. For a stage that keeps how far away everything in the plate is */
async function depth(noon) {
  const { stage, gl } = api
  for (let i = 0; i < 300; i++) {
    api.draw(noon * 3600, {}, false, false, noon)
    if (!stage.missing) break
    await new Promise(done => setTimeout(done, 40))
  }
  const { width, height } = stage.A, far = new Float32Array(2 * width * height), { eye, turn } = stage.P
  gl.readRenderTargetPixels(stage.A, 0, 0, width, height, far, undefined, 1)
  return p => {
    let n = 0
    for (const up of [.6, 1.1, 1.6]) {
      const q = [p.x, p.y, (p.z ?? 0) + up], [x, y] = stage.whereabouts(q), away = -q.reduce((sum, v, i) => sum + turn[i][2] * (v - eye[i]), 0)
      const i = Math.floor(x * 9 / 16 * width), j = Math.floor(y * height)
      if (i >= 0 && j >= 0 && i < width && j < height && far[2 * (j * width + i)] > away - .6) n++
    }
    return n
  }
}

const days = date => Date.parse(date + 'T00:00:00Z') / 36e5

/** watch one day of the painting in dir; gives what was wrong */
export async function watch(dir, config, season) {
  const { page: address, days: dates, doors = [], reach = 1.2, step = .2 } = config
  const hours = process.env.HOURS ? process.env.HOURS.split(',').map(Number) : config.hours, seconds = +(process.env.SECONDS || config.seconds || 60)
  const site = await serve(dir), page = await browser({ width: 800, height: 450, patience: 170000, flags: process.env.SOFTWARE ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [] })
  try {
    await page.go(site.url + address(season))
    if (!await page.until('window.ready || window.failed', 90000)) throw Error('The page never got ready')
    const failed = await page.run('window.failed')
    if (failed) throw Error(failed)
    const midnight = days(dates[season]), what = JSON.stringify({ midnight, hours, seconds, step, doors, reach })
    const seen = JSON.parse(await page.run(`(${follow})(${what}, ${config.draw}, ${config.sight ?? depth}).then(JSON.stringify)`))
    // at a door people may come and go, but softly. In the open they may not at all
    seen.wrong = seen.slips.filter(s => s.what === 'jumped' || !s.door || s.sudden)
    if (process.env.SHOTS && seen.wrong.length && config.look) await shoot(page, config, midnight, season, seen.wrong)
    return seen
  } finally {
    await page.close()
    site.close()
  }
}

const say = s => s.what === 'jumped' ? 'jumped' : s.door ? `${s.what} at a door in one blink` : `${s.what} ${s.sudden ? 'in one blink' : 'slowly'} in the open`

const grouped = wrong => {
  const spots = new Map()
  for (const s of wrong) {
    const key = `${say(s)}, near ${Math.round(s.x / 3) * 3}, ${Math.round(s.y / 3) * 3}`
    spots.set(key, [...spots.get(key) ?? [], s])
  }
  return [...spots].sort((a, b) => b[1].length - a[1].length)
}

async function shoot(page, config, midnight, season, wrong) {
  const dir = resolve(process.env.SHOTS)
  mkdirSync(dir, { recursive: true })
  for (const [i, [name, [s]]] of grouped(wrong).slice(0, 8).entries()) {
    const wide = s.sudden ? .2 : 2.5, pictures = []
    for (const after of [-wide, wide]) pictures.push(await page.run(`(${config.look})(${midnight + s.hour + after / 3600}, ${JSON.stringify([s.x, s.y, s.z + .9])})`))
    pictures.forEach((url, k) => writeFileSync(join(dir, `${season}-${i + 1}-${k ? 'after' : 'before'}.jpg`), Buffer.from(url.split(',')[1], 'base64')))
    console.log(`     ${season}-${i + 1}-before.jpg, -after.jpg: ${name}`)
  }
}

if (main) {
  const dir = process.cwd(), file = join(dir, 'crowd.config.mjs')
  if (!existsSync(file)) throw Error('There is no crowd.config.mjs here. Run this beside the page')
  const config = (await import(pathToFileURL(file).href)).default, seasons = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(config.days)
  let bad = 0
  // two at a time: each has a browser of its own
  const left = [...seasons]
  await Promise.all([0, 1].map(async () => {
    while (left.length) {
      const season = left.shift(), { wrong, slips, moments, people, met } = await watch(dir, config, season), step = config.step ?? .2
      const fine = slips.length - wrong.length
      console.log(`${wrong.length ? 'WRONG' : 'fine '}  ${season}: ${Math.round(moments * step / 60)} minutes, ${met} people, ${people.toFixed(0)} out at a time; ${fine} came or went softly at a door, ${wrong.length} wrongly`)
      for (const [name, list] of grouped(wrong).slice(0, 10)) console.log(`       ${list.length} x ${name}, first at ${list[0].hour.toFixed(5)}`)
      bad += wrong.length
    }
  }))
  if (bad) process.exitCode = 1
}
