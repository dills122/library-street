'use strict'
function originalMusic() {
  const { day, evening, glass, rail } = streetRecordings
  return { day, evening, glass, rail }
}

// On the near lane the drawing uses perspective and rising speed. Invert
// its distance model. On the far lane undo the two-second braking curve.
function arrival(e) {
  if (e.stopped) return null
  if (e.lane) {
    const left = libraryRoad.distance(797) - e.travel
    return left / Math.max(1, (e.speed + e.cruise) / 2)
  }
  const target = 834
  if (!e.stop) return (e.x - target) / 123
  const u = Math.abs(target - e.stop) / 123
  const dt = u < 1 ? 2 * Math.sqrt(u) : u + 1
  return e.stop < target ? e.halt - e.age - dt : e.move - e.age + dt
}

function streetSoundState(f, moving, view) {
  const cars = [],
    events = [],
    { hour, cal } = f
  let feet = 0,
    sides = 0,
    tables = 0
  const now = f.time,
    night = hour < 5.8 || hour > 22.9
  const place = (x) => clamp((x - 835) / 1010, -0.88, 0.88)
  const snow = f.snow > 0.24 || cal.snow > 0.62
  const steps = snow ? 'crunch' : 'heel'
  for (const e of f.active) {
    const { id, age } = e
    const cue = (key, at, x, volume, extra = {}) => {
      if (age >= Math.max(0, at) && age < Math.max(0, at) + 0.85)
        events.push({ id: id + '/' + key + '/' + at, key, x, volume, ...extra })
    }
    if (e.kind === 'car') {
      const eta = arrival(e)
      if (eta === null) continue
      const large = e.style === 'bus' || e.style === 'van'
      const slowing = e.stop && e.stop < 834 && e.stop > 600
      // A returning cue must never sail across the picture past a red light.
      cars.push({
        id,
        eta,
        near: !!e.lane,
        heavy: e.style !== 'sedan',
        x: e.lane ? -0.47 : 0.36,
        to: e.lane ? 0.42 : slowing ? place(e.stop) : -0.34,
        gain: large ? 1.08 : slowing ? 0.66 : 1,
      })
    } else if (e.kind === 'curb') {
      const x = place(e.slotX)
      cue('stop', e.halt - 4.85, 0.79, 0.65, { to: x, rate: 1, offset: Math.max(0, 4.85 - e.halt) })
      cue('door', e.halt + 1.3, x, 0.39)
      cue('door', e.move - 3.1, x, 0.51)
      cue('start', e.move - 1.8, x, 0.83, { to: -0.72, rate: 1 })
    } else if (e.kind === 'side' || e.kind === 'run') {
      const run = e.kind === 'run',
        x = run ? mix(-60, 1740, e.reverse ? 1 - e.u : e.u) : mix(e.a, e.b, e.u)
      const people = (e.pair ? 2 : 1) * clamp(Math.min(age, e.length - age) / 2.5)
      sides += place(x) * people
      feet += people
      if ((run || e.side) && x > 242 && x < 421)
        events.push({
          id,
          key: steps,
          x: place(x),
          to: place(x + (run ? 215 : 132) * (run ? (e.reverse ? -1 : 1) : Math.sign(e.b - e.a))),
          volume: run ? 0.44 : 0.33,
          rate: run ? 1.18 : 0.985,
          group: 'walk',
          gap: 9,
        })
      if (e.toDoor) cue('door', e.fromDoor ? 0.6 : e.length - 0.85, place(x), 0.16, { gap: 6, rate: 1.15 })
    } else if (e.kind === 'meal') {
      tables += e.outside * (e.pair ? 1 : 0.65)
      if (e.outside > 0.57) {
        const x = 0.19 + 0.066 * e.table
        const t = age - (e.table * 11 + 2),
          cycle = Math.floor(t / 53)
        if (t >= 0 && t % 53 < 1.5)
          events.push({
            id: id + 'c' + cycle,
            key: 'glass' + Math.abs(cycle % 2),
            x,
            volume: 0.255,
            group: 'cafe',
            gap: 19,
          })
        cue('glass1', e.course, x, 0.38, { group: 'cafe', gap: 12 })
      }
    } else if (e.kind === 'walk') {
      if (!e.evening) cue('wing', 9.16, -0.47, 0.49, { to: -0.14 })
      cue(steps, 6, e.evening ? 0.64 : -0.7, 0.37, { to: e.evening ? 0.4 : -0.52, group: 'walk', gap: 4 })
    } else if (e.kind === 'round') {
      cue(steps, 5, -0.72, 0.37, { to: -0.51 })
      cue(steps, 42, -0.35, 0.35, { to: -0.14 })
    } else if (e.kind === 'setup' && f.dry * cal.patio > 0.4) {
      cue('glass0', 7, 0.21, 0.32)
      cue('glass1', 21, 0.34, 0.29)
    } else if (e.kind === 'switch' && cal.festive > 0.4) {
      cue(steps, 2, 0.22, 0.24, { to: 0.16 })
    } else if (e.kind === 'pickup') {
      cue('door', 0.55, -0.51, 0.22)
      cue(steps, 35, -0.48, 0.32, { to: -0.63 })
    }
  }
  // The elevated line is outside this crop. Its clock is stable even
  // when revisiting a minute with a different frame rate.
  const train = Math.floor(now / 180),
    railAge = now - train * 180
  if (hour >= 7 && hour < 24 && railAge < 1.25)
    events.push({ id: 'rail' + train, key: 'rail', x: -0.54, to: 0.24, volume: 0.25, rate: 1, gap: 90 })
  // Looking above the storefronts puts the road farther away.
  const lift = (view.zoom || 0) * clamp(-(view.level || 0) * 3, -0.4, 1)
  for (const c of cars) c.gain *= 1 - 0.42 * lift
  tables *= 1 - 0.28 * lift
  return {
    seconds: now,
    hour,
    weekend: f.rec.weekend,
    day: clamp((hour - cal.sunrise + 0.47) * 1.4) * clamp((cal.sunset + 0.34 - hour) * 1.4),
    sunrise: cal.sunrise,
    night,
    summer: cal.warm > 0.5,
    winter: cal.snow,
    spring: Math.max(cal.spring, cal.petals),
    autumn: Math.max(cal.leaves, cal.autumn),
    rain: f.rain,
    snow: f.snow,
    storm: 0,
    wind: Math.sin(now * 0.12),
    gust: 0.5 + 0.24 * Math.sin(now * 0.114) + 0.165 * Math.sin(now * 0.38),
    feet,
    tables,
    crowdPan: feet > 0.1 ? (sides / feet) * 0.7 : 0,
    cars: moving ? cars : [],
    events: moving ? events : [],
    moving,
    ...view,
  }
}

async function decodeStreet(ctx, bank) {
  const pairs = await Promise.all(
    Object.entries(bank).map(async ([id, data]) => {
      const bytes = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))
      const b = await ctx.decodeAudioData(bytes.buffer)
      return [id, b]
    })
  )
  return Object.fromEntries(pairs)
}
