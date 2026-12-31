// Read only what the painter actually drew. The view and the projected
// points share one coordinate system, including on a cropped phone screen.
import { ASPECT, whereabouts } from './pieces.js'
import { dayOf, hourOf, sunTimes } from './clock.js'
import { weather } from './season.js'
import { clamp } from './kit.js'

export function terraceState({ t, view, all, run, sky, season, plate, list, walkers, tables, garage, road = 1, snowy = season === 'winter' }, moving, follow) {
  const { rise, set } = sunTimes(all),
    hour = hourOf(all),
    { snow } = weather(all, sky)
  const { x, y, w, h } = view,
    cx = x + w / 2,
    cy = y + h / 2
  const zoom = follow ? clamp(Math.log2(Math.min(1, (ASPECT * h) / w) / h) / 3.6) : 0
  const turn = follow ? clamp((cx - ASPECT / 2) * 1.64, -1, 1) : 0
  const projected = (p, z = 1) => whereabouts(plate, [p.x, p.y, z])
  const pan = (u) => clamp((u - ASPECT / 2) * 0.94, -0.86, 0.86)
  const attention = (u, v) => 1 + zoom * (0.44 - 1.13 * clamp(Math.hypot(u - cx, v - cy) * 1.9))
  // Individual glasses and plates fall away with the patio as the
  // listener looks across the tracks.
  const detail = (u, v) => {
    const edge = Math.max(Math.abs(u - cx) / w, Math.abs(v - cy) / h)
    return 1 - clamp(zoom * 2.4) * clamp((edge - 0.36) / 0.54)
  }
  const inView = (u, v) => {
    if (!follow) return 1
    return clamp(12 * Math.min((u - x) / w, (x + w - u) / w, (v - y) / h, (y + h - v) / h))
  }
  let people = 0,
    diners = 0
  const screen = ([u, v]) => u >= -0.05 && u <= ASPECT + 0.05 && v > -0.06 && v < 1.02
  const cars = [],
    events = []
  let feet = 0,
    bearing = 0,
    lunches = 0

  // The painter keeps the street partly white for hours after a snowfall.
  // Soften tires on that surface independently of today's falling snow.
  const tires = season === 'winter' ? 0.7 + 0.3 * clamp(road) : 1

  for (const c of list) {
    // Two cars, one train. The strongest part of the recording comes
    // seven seconds in, when it rounds the bend below the terrace.
    if (c.kind === 'train0') {
      const age = ((t % 180) + 180) % 180
      if (age < 14) {
        // The train begins beyond the lower edge. Aim for the bend at
        // the People Mover viewpoint, where the pass becomes loudest.
        const [u, v] = whereabouts(plate, [-29, 40, 9])
        events.push({
          key: 'rail',
          id: 'mover/' + Math.floor(t / 180),
          offset: age,
          x: -0.32,
          to: -0.68,
          volume: 0.88 * attention(u, v),
          rate: 1,
          gap: 75,
        })
      }
      continue
    }
    if (!moving || c.kind === 'train1' || c.v < 2.2 || c.brake > 0.62) continue
    const [u, v] = projected(c)
    if (!screen([u, v])) continue
    // Closest approach to the visible portion of each route. Cross streets
    // farther up the block stay behind the nearer lane on Farmer.
    const vx = Math.cos(c.d),
      vy = Math.sin(c.d)
    const target = c.way.startsWith('grand')
      ? [-42, 82]
      : c.way.startsWith('gratiot')
      ? [85, 35]
      : c.way === 'to grand' || c.way === 'to farmer'
      ? [38, 41]
      : [-8, 35]
    const eta = ((target[0] - c.x) * vx + (target[1] - c.y) * vy) / c.v
    const end = projected({ x: c.x + vx * c.v * 4.8, y: c.y + vy * c.v * 4.8 })[0]
    const range = Math.hypot(c.x - plate.eye[0], c.y - plate.eye[1], plate.eye[2])
    cars.push({
      id: c.id,
      eta,
      x: pan(u),
      to: pan(end),
      near: range < 92,
      heavy: ['suv', 'van', 'truck'].includes(c.kind),
      presence: inView(u, v) * clamp(c.v / 6) * clamp(95 / range),
      gain:
        tires * clamp(76 / range, 0.37, 0.97) *
        (0.89 - 0.23 * c.brake) *
        attention(u, v) *
        (0.65 + 0.35 * clamp(c.v / 6)),
    })
  }
  // The garage has its own clocked maneuvers. A car on the ramp never
  // competes with through traffic for a street pass. Project at deck height.
  if (garage) {
    const { deck, folk } = garage
    for (const p of folk) {
      const [u, v] = projected(p, deck + p.z + 1)
      const weight = p.fade * p.go * inView(u, v)
      if (weight <= 0) continue
      people += weight
      if (moving && zoom > 0.38 && weight > 0.5)
        events.push({
          id: 'feet/' + p.id + '/' + Math.floor(t / 23),
          key: snowy ? 'crunch' : 'heel',
          x: pan(u), volume: 0.19 * weight * zoom, group: 'steps', gap: 12,
        })
    }
    if (moving) for (const c of garage.cars) {
      const [u, v] = projected(c, deck + c.z + 1)
      const presence = inView(u, v) * attention(u, v) * (0.44 + 0.56 * zoom)
      if (presence <= 0 || c.z < -1) continue
      const arrive = c.parkAt != null
      const cue = (key, at, volume) => {
        const offset = t - at
        if (offset >= 0 && offset < 0.55)
          events.push({
            id: c.id + (arrive ? '/in/' : '/out/') + key,
            key, offset: key === 'door' ? 0 : offset, x: pan(u), volume: presence * volume, rate: 1,
          })
      }
      // The approach recording reaches a stop at 4.85 s. Let the driver
      // finish getting out or in before closing the door, once per visit.
      cue('door', c.doorAt, 0.26)
      if (arrive) cue('stop', c.parkAt - 4.85, 0.26)
      else cue('start', c.leaveAt - 1.8, 0.24)
    }
  }
  for (const p of walkers) {
    const [u, v] = projected(p)
    if (!screen([u, v])) continue
    // Groups talking at a corner stay audible. An individual waiting
    // to cross adds much less sound than a walker in motion.
    const weight = inView(u, v) * p.k * (p.fixed ? 1 : 0.25 + 0.75 * clamp((p.v ?? 1) / 1.1))
    if (weight <= 0) continue
    people += weight
    const value = weight * attention(u, v) * (p.fixed ? 1.15 : 1) * (0.53 + 0.47 * detail(u, v))
    feet += value
    bearing += value * pan(u)
    // Heel detail only becomes distinct when looking at a moving walker.
    if (zoom > 0.38 && p.v > 0.7 && Math.hypot(cx - u, cy - v) < 0.14 && p.f?.id != null)
      events.push({
        id: 'feet/' + p.f.id + '/' + Math.floor(t / 23),
        key: snowy ? 'crunch' : 'heel',
        x: pan(u),
        volume: 0.25 * zoom,
        group: 'steps',
        gap: 12,
      })
  }
  for (const [id, { s, fed, who }] of tables) {
    if (fed < 0.1) continue
    const [u, v] = projected(s)
    if (!screen([u, v])) continue
    let guests = 0
    for (const [seat, opacity] of who ?? [[s, fed]]) {
      const [a, b] = projected(seat)
      if (screen([a, b])) guests += clamp(opacity) * inView(a, b)
    }
    diners += guests
    const weight = fed * attention(u, v) * (0.18 + 0.82 * detail(u, v))
    lunches += weight
    const k = t + s.i * 29
    if (guests > 0.1 && k % 73 < 1.1 && detail(u, v) > 0.25)
      events.push({
        id: id + '/' + Math.floor(k / 73),
        key: 'glass' + (s.i % 2),
        x: pan(u),
        volume: 0.22 * weight,
        group: 'terrace',
        gap: 17,
      })
  }
  return {
    seconds: t,
    hour,
    dateKey: dayOf(all),
    tour: run > 1,
    day: clamp((all - rise + 0.44) * 1.4) * clamp((set + 0.38 - all) * 1.43),
    sunrise: hourOf(rise),
    night: hour < 5.8 || hour > 23,
    snow,
    rain: 0,
    storm: 0,
    winter: +(season === 'winter'),
    spring: +(season === 'spring'),
    autumn: +(season === 'autumn'),
    summer: season === 'summer',
    weekend: [0, 6].includes(new Date(all * 36e5).getUTCDay()),
    gust: 0.46 + 0.21 * Math.sin(t * 0.16) + 0.15 * Math.cos(t * 0.43),
    wind: Math.sin(t * 0.08),
    activity: { walkers: people, diners },
    feet: Math.min(21, feet * 0.39),
    crowdPan: feet > 0.05 ? bearing / feet : 0,
    tables: Math.min(3, lunches * 0.33),
    cars,
    events,
    moving,
    turn,
    zoom,
  }
}
