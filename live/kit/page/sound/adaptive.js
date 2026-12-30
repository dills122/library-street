// Two clocks. The painting decides what is present, Web Audio decides how
// quickly it can change. No playback rate is derived from simulation speed.
export async function decodeLayers(ctx, data, decode, windowTunes) {
  // Decode short layers first. One whole song at a time saves ~150 MB.
  const beds = Object.fromEntries(Object.entries(data).filter(([k]) => !(k in windowTunes)))
  const audio = await decode(ctx, beds)
  audio.load = async (key) => (await decode(ctx, { [key]: data[key] }))[key]
  return audio
}
// Count people separately from loudness. A close walker can sound nearer
// than a distant one, but can never stand in for an entire conversation.
// Opt in with activity:{walkers,diners}. Both counts can be fractional
// while someone enters the view or takes a seat.
export function activityMix({ activity, cars = [], moving = true }) {
  if (!activity) return null
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const rise = (x) => {
    const a = clamp(x)
    return a * a * (3 - 2 * a)
  }
  const walkers = Math.max(0, activity.walkers || 0)
  const diners = Math.max(0, activity.diners || 0)
  let movingCars = 0,
    load = 0
  if (moving)
    for (const car of cars) {
      if (car.stopped) continue
      const weight = clamp(car.presence ?? 1)
      if (weight > 0) movingCars++
      load += weight
    }
  return {
    walkers,
    diners,
    movingCars,
    // With three passersby the individual footsteps carry the scene.
    murmur: rise((walkers - 3) / 6),
    crowd: rise((walkers - 5) / 9),
    dining: rise((diners - 1) / 4),
    // The number of passes follows the trip schedule. A lone car should
    // still be distinct. Four or more keep the authored rush-hour level.
    traffic: load > 0 ? 0.66 + 0.34 * rise((load - 1) / 3) : 0,
  }
}

export function createSound(
  ctx,
  bank,
  announce = () => {},
  {
    distant = false,
    titles: windowTunes = {},
    playlists: musicSets = {},
    outputs = null,
    phaseSeed,
    passRate = 1,
    passGain = 1,
    passGap,
    carKeys = Object.keys(bank)
      .filter((k) => /^car[0-9]+$/.test(k))
      .sort(),
  } = {}
) {
  // Either own the final output, or feed an existing painting's mixer.
  // In the latter case the parent controls mute, limiting and suspension.

  const unit = (n) => Math.min(1, Math.max(n, 0)),
    limit = (n) => Math.min(0.94, Math.max(n, -0.94))
  function hash(s) {
    let n = 5381
    for (const c of String(s)) n = (Math.imul(33, n) ^ c.charCodeAt(0)) >>> 0
    n = Math.imul(n ^ (n >>> 16), 2246822519) >>> 0
    return n / 4294967296
  }
  function level(to, v = 0) {
    const g = ctx.createGain()
    g.gain.value = v
    g.connect(to)
    return g
  }
  const glides = new WeakMap()
  function glide(p, value, t, tau = 0.6) {
    if (!Number.isFinite(value)) return
    if (Math.abs(glides.get(p) - value) < 0.0004) return
    p.setTargetAtTime(value, t, tau)
    glides.set(p, value)
  }
  function tone(to, type, hz, gain = 0) {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = hz
    f.Q.value = -3
    f.gain.value = gain
    f.connect(to)
    return f
  }
  function master() {
    const guard = ctx.createDynamicsCompressor()
    guard.threshold.value = -9
    guard.knee.value = 7
    guard.ratio.value = 14
    guard.attack.value = 0.002
    guard.release.value = 0.2
    // Compressor makeup varies by browser. Leave headroom even with all the
    // faders up, and catch transient overshoot before reaching the speakers.
    const ceiling = ctx.createWaveShaper()
    const curve = Float32Array.from({ length: 8193 }, (_, i) => {
      const v = i / 4096 - 1,
        a = Math.abs(v)
      return Math.sign(v) * (a <= 0.53 ? a : 0.53 + 0.3 * Math.tanh((a - 0.53) / 0.3))
    })
    ceiling.curve = curve
    guard.connect(ceiling)
    ceiling.connect(ctx.destination)
    return level(guard)
  }
  const main = outputs ? null : master(),
    city = level(outputs?.street ?? main),
    music = level(outputs?.music ?? main),
    score = level(music, 1)
  const town = outputs?.town ? level(outputs.town, 1) : null
  const wall = tone(city, 'lowpass', 5700),
    motors = level(wall, 1),
    road = tone(motors, 'highshelf', 2850)
  const weather = level(city, 1),
    voices = level(town ?? wall, 1),
    sky = tone(weather, 'lowpass', 5500),
    talk = tone(voices, 'lowpass', 2900)
  const actors = new Set(),
    fired = new Map(),
    cool = new Map(),
    beds = {}
  function pan(to, x = 0) {
    const p = ctx.createStereoPanner()
    p.pan.value = x
    p.connect(to)
    return p
  }
  function joined(source) {
    if (source.duration < 2) return source
    // Rejoin inside the decoded buffer as well. This removes any residual
    // MP3 padding on browsers that keep a partial first or final frame.
    const n = Math.round(0.83 * source.sampleRate),
      len = source.length - n
    const out = ctx.createBuffer(source.numberOfChannels, len, source.sampleRate)
    for (let i = 0; i < source.numberOfChannels; i++) {
      const a = source.getChannelData(i),
        b = out.getChannelData(i)
      b.set(a.subarray(0, len))
      for (let j = 0; j < n; j++) {
        const w = (j / n) * Math.PI * 0.5
        b[j] = a[len + j] * Math.cos(w) + a[j] * Math.sin(w)
      }
    }
    return out
  }
  for (const [i, k] of ['plaza', 'hushed', 'tables', 'birds', 'wind', 'leaves', 'rain', 'sill'].entries()) {
    if (!bank[k]) continue
    const p = pan(['plaza', 'hushed', 'tables'].includes(k) ? talk : sky),
      g = level(p)
    const src = ctx.createBufferSource()
    src.buffer = joined(bank[k])
    src.loop = true
    src.connect(g)
    // A different arrival need not open on the very same laugh or gust.
    const phase = phaseSeed == null ? (0.22 + i * 0.391) % 1 : hash(phaseSeed + '/' + k)
    src.start(ctx.currentTime, src.buffer.duration * phase)
    beds[k] = { p, g }
  }
  let previous,
    priorTime = 0,
    lastCar = -1,
    scene = {},
    song,
    request,
    started = -100,
    rest = -1,
    sequence = 0
  let climate = '',
    pending = '',
    since = 0,
    selection = [],
    preferred = '',
    count = 0,
    passes = 0,
    lastEvent = '',
    lastPassTime = -100
  function change(key, t, manual = false) {
    if (!key || key === request || (!manual && key === song?.key)) return
    const token = ++sequence
    request = key
    started = t
    rest = -1
    function install(buffer) {
      if (token !== sequence) return
      const now = Math.max(t, ctx.currentTime),
        fade = manual ? 1.1 : 3.1
      let at = now + 0.04
      if (song) {
        // A short breath between harmonies. Never pile up different songs.
        const begin = Math.max(now, song.at)
        song.g.gain.setTargetAtTime(0, begin, fade / 5)
        song.src.stop(begin + fade + 0.08)
        at = begin + fade + 0.28
      }
      const src = ctx.createBufferSource(),
        g = level(score)
      src.buffer = buffer
      src.connect(g)
      src.start(at)
      g.gain.setTargetAtTime(1, at, manual ? 0.65 : 1.18)
      song = { key, src, g, at, end: at + buffer.duration }
      request = null
      started = at
      announce(windowTunes[key])
    }
    if (bank[key]) install(bank[key])
    else
      Promise.resolve()
        .then(() => bank.load(key))
        .then(install)
        .catch((err) => {
          if (token === sequence) {
            request = null
            rest = ctx.currentTime + 20
            console.warn('Track unavailable', err)
          }
        })
  }
  function next(t = ctx.currentTime) {
    const queue = Array.from(new Set([...selection, ...Object.keys(windowTunes)]))
    if (request || song?.at > t + 0.5) return
    change(queue[(queue.indexOf(song?.key) + 1) % queue.length], t, true)
  }
  function directScore(s, t) {
    const { rain, snow, hour: h, night, winter, tables } = s
    const mood =
      s.mood ??
      (snow > 0.35
        ? 'snow'
        : rain > 0.32
        ? 'wet'
        : night
        ? 'night'
        : h >= 17
        ? 'dusk'
        : h < 10
        ? 'morning'
        : tables > 0.2
        ? 'terrace'
        : winter > 0.75
        ? 'snow'
        : 'day')
    if (pending !== mood) {
      pending = mood
      since = t
    }
    if (!climate || (t - since > 5.5 && t - started > 15)) {
      const changed = climate !== mood
      climate = mood
      selection = musicSets[mood] ?? musicSets.day ?? Object.keys(windowTunes)
      preferred = selection[0]
      if (changed && !request && t >= rest) change(preferred, t)
    }
    if (song && t > song.end) {
      rest = t + (night ? 31 : 12) + 9 * hash(song.key)
      lastSong = song.key
      song = null
      announce('Street interlude')
    }
    if (selection.length && !song && !request && t >= rest)
      change(selection[(selection.indexOf(lastSong) + 1) % selection.length], t)
    glide(score.gain, (night ? 0.86 : 1) * (1 - 0.12 * s.storm - 0.06 * rain), t, 2.5)
  }
  let lastSong = ''
  function position(a, t) {
    const { zoom: z, turn } = scene
    const u = unit((t - a.at) / a.duration)
    const x = a.x + (a.end - a.x) * u * u * (3 - 2 * u)
    const emphasis = Math.max(0.53, 1 + z * (0.42 - 1.02 * Math.abs(x - turn * 0.56)))
    glide(a.p.pan, limit(x * (1 + 0.1 * z) - turn * z * 0.32), t, 0.105)
    glide(a.g.gain, a.volume * emphasis, t, 0.22)
  }
  function sound(id, key, t, x, end, volume, rate = 1, offset = 0, delay = 0) {
    const buffer = bank[key]
    if (!buffer || offset >= buffer.duration - 0.25) return
    const src = ctx.createBufferSource(),
      p = pan(
        key.startsWith('car') ? road : ['start', 'stop', 'door'].includes(key) ? motors : town ?? wall,
        x
      ),
      g = level(p)
    const at = t + delay,
      env = level(g)
    src.buffer = buffer
    src.playbackRate.value = rate
    src.connect(env)
    env.gain.setTargetAtTime(1, at, offset > 0.28 ? 0.135 : 0.009)
    const a = { p, g, x, end, src, at: at - offset / rate, duration: buffer.duration / rate, volume, id, key }
    actors.add(a)
    position(a, t)
    src.onended = () => {
      actors.delete(a)
      p.disconnect()
    }
    src.start(at, offset)
    lastEvent = key
    count++
    if (key.startsWith('car')) {
      lastPassTime = t
      passes++
    }
  }
  function once(id, group, t, gap, play) {
    if (fired.has(id)) return
    fired.set(id, t)
    if (t - (cool.get(group) ?? -100) < gap) return
    cool.set(group, t)
    play()
  }
  function cancel(t) {
    for (const a of actors) {
      a.g.gain.setTargetAtTime(0, t, 0.095)
      a.src.stop(t + 0.6)
    }
    actors.clear()
    cool.clear()
  }
  function update(s, t = ctx.currentTime) {
    if (!s) return
    s = {
      day: 1,
      night: false,
      hour: 12,
      sunrise: 6,
      seconds: t,
      zoom: 0,
      turn: 0,
      wind: 0,
      gust: 0.5,
      rain: 0,
      snow: 0,
      storm: 0,
      autumn: 0,
      winter: 0,
      spring: 0,
      feet: 0,
      tables: 0,
      crowdPan: 0,
      moving: true,
      cars: [],
      events: [],
      ...s,
    }
    const dt = t - priorTime,
      speed = s.speed || 1
    const jump =
      previous &&
      (s.seconds < previous.seconds - 0.03 ||
        speed !== (previous.speed || 1) ||
        Math.abs(s.seconds - previous.seconds - dt * speed) > Math.max(2.2, 0.5 * speed))
    if (jump || (!s.moving && previous?.moving)) {
      cancel(t)
      if (jump) fired.clear()
    }
    const activity = activityMix(s)
    scene = { ...s, activity }
    previous = s
    priorTime = t
    for (const [k, at] of fired) if (t - at > 160) fired.delete(k)
    const { zoom: z, turn, rain: r, snow, storm, gust, day, autumn, winter, hour: h, night } = s
    const blanket = unit(0.24 * winter + 0.76 * snow),
      wet = unit(r + snow),
      pavement = unit(s.wet ?? r)
    const wind = 0.6 + 0.72 * gust,
      air = 1 - 0.18 * z
    const social = unit(s.feet / (distant ? 15 : 18)) * (night ? 0.31 : 1) * (0.98 - 0.59 * wet - 0.25 * storm)
    const focus = (x) => 1 + z * (0.37 - 0.82 * Math.abs(x - 0.54 * turn))
    function layer(k, v, x, tau) {
      const b = beds[k]
      if (!b) return
      glide(b.g.gain, v, t, tau)
      glide(b.p.pan, limit(x), t, 0.66)
    }
    const x = s.crowdPan
    const { murmur = 1, crowd = 1, dining = 1 } = activity || {}
    // A sparse new scene should not inherit the last scene's busy crowd.
    // Let the room tail decay naturally, including after a hard seek.
    const fade = (weight, normal) => (activity && (jump || weight < 0.2) ? 0.3 : normal)
    layer('plaza', social * crowd * (distant ? 0.76 : 0.34) * focus(x), x - 0.22 * turn * z, fade(crowd, 1.9))
    layer(
      'hushed',
      ((0.013 + 0.31 * social) * murmur + 0.085 * s.tables * dining) * air,
      x * 0.3 + 0.16,
      fade(Math.max(murmur, dining), 2.8)
    )
    layer(
      'tables',
      unit(s.tables / 2.45) * dining * 0.72 * focus(0.29),
      0.29 - 0.22 * turn * z,
      fade(dining, 1.6)
    )
    const dawn = unit(1 - Math.abs(h - s.sunrise - 0.43) / 2.3)
    layer(
      'birds',
      day *
        (1 - 0.9 * winter) *
        (1 - 0.92 * wet) *
        (0.044 + 0.088 * dawn + 0.024 * s.spring) *
        (distant ? 1 : 0.61),
      -0.31 + 0.09 * gust,
      2.2
    )
    layer('wind', (0.024 + 0.048 * blanket + 0.29 * storm + 0.05 * r) * wind * air, 0.12 * s.wind, 1.25)
    layer(
      'leaves',
      (0.052 + 0.092 * autumn + 0.031 * s.spring) * (1 - 0.86 * winter) * wind * (1 - 0.6 * wet) * air,
      -0.2 + 0.06 * s.wind,
      1.28
    )
    layer('rain', r * (0.242 + 0.066 * gust), distant ? 0.12 : 0.23, 1.15)
    layer('sill', r * (distant ? 0.34 : 0.27) * wind, -0.18, 1.8)
    glide(wall.frequency, (distant ? 5570 : 6970) * (1 - 0.55 * blanket + 0.28 * z), t, 0.65)
    glide(talk.frequency, 2650 + 680 * z - 640 * blanket, t, 0.58)
    glide(road.gain, 3.9 * pavement - 3.4 * blanket, t, 0.85)
    glide(sky.frequency, 5400 - 1750 * blanket, t, 1.35)
    if (Object.keys(windowTunes).length) directScore(s, t)
    const fast = speed > 1
    for (const a of actors) {
      if (t > a.at + a.duration) {
        actors.delete(a)
        continue
      }
      if (activity && !fast && a.key.startsWith('car')) {
        const car = s.cars.find((m) => m.id === a.id)
        if (!car || car.stopped || car.presence === 0) {
          // A red light can stop one driver while the adjacent lane moves.
          a.g.gain.setTargetAtTime(0, t, 0.11)
          a.src.stop(t + 0.65)
          actors.delete(a)
          continue
        }
      }
      position(a, t)
    }
    if (!s.moving) return
    // In a time-lapse, pick representative moving cars from the scene.
    // Keep their sound in real time and omit tiny, rapidly skipped gestures.
    if (carKeys.length)
      for (const m of s.cars) {
        if (
          (night && distant && hash(m.id + 'far') < 0.52) ||
          m.eta > (fast ? 4 : 2.35 / passRate) ||
          m.eta < (fast ? -1.8 : -0.22) ||
          m.stopped ||
          (activity && m.presence <= 0)
        )
          continue
        once(
          'car:' + m.id,
          'car',
          t,
          fast
            ? night
              ? 14
              : (activity?.movingCars ?? s.cars.length) >= 3
              ? 4.15
              : 7.6
            : passGap ?? (distant ? 1.95 : 1.41),
          () => {
            let index = Math.floor(hash(m.id) * carKeys.length)
            if (index === lastCar) index = (index + Math.ceil(carKeys.length * 0.42)) % carKeys.length
            lastCar = index
            const rate = passRate * ((m.heavy ? 0.922 : 0.981) + 0.064 * hash(m.id + 'r'))
            const level =
              (distant ? 0.81 : 0.96) *
              (night ? 0.66 : 1) *
              (m.near ? 1 : 0.79) *
              (m.heavy ? 1.09 : 0.98) *
              (1 - 0.34 * blanket + 0.09 * pavement) *
              (0.89 + 0.19 * hash(m.id + 'a'))
            sound(
              m.id,
              carKeys[index],
              t,
              m.x,
              m.to,
              passGain * level * (m.gain ?? 1) * (activity?.traffic ?? 1),
              rate,
              fast ? 0 : Math.max(0, 2.4 - m.eta * rate)
            )
          }
        )
      }
    if (fast) return
    for (const e of s.events) {
      once(e.id, e.group || e.key, t, e.gap ?? 2, () => {
        const rate = e.rate || 0.968 + 0.067 * hash(e.id)
        sound(e.id, e.key, t, e.x, e.to ?? e.x, e.volume, rate, e.offset || 0)
        if (e.key === 'wing')
          for (let i = 1; i < 3; i++)
            sound(
              e.id + i,
              e.key,
              t,
              e.x,
              e.to ?? e.x,
              e.volume * (1 - 0.19 * i),
              rate - 0.07 * i,
              0,
              0.125 * i * i
            )
      })
    }
  }
  return {
    update,
    next,
    reset(t = ctx.currentTime) {
      cancel(t)
      fired.clear()
      previous = null
    },
    trims: (cars, people, sky, t = ctx.currentTime) => {
      glide(motors.gain, cars, t, 0.14)
      glide(voices.gain, people, t, 0.14)
      glide(weather.gain, sky, t, 0.14)
    },
    levels: (m, s, t = ctx.currentTime) => {
      glide(music.gain, 1.84 * m, t, 0.11)
      glide(city.gain, 1.95 * s, t, 0.11)
    },
    audible: (on, t = ctx.currentTime) => {
      if (main) glide(main.gain, on ? 1 : 0, t, on ? 0.33 : 0.039)
      if (!on) cancel(t)
    },
    status: () => ({
      climate,
      pending,
      track: song?.key,
      weather: [scene.rain, scene.snow, scene.storm],
      zoom: scene.zoom,
      turn: scene.turn,
      feet: scene.feet,
      tables: scene.tables,
      cars: scene.cars?.length,
      activity: scene.activity,
      moving: scene.moving,
      active: actors.size,
      count,
      passes,
      lastEvent,
      lastPassTime,
      clock: ctx.currentTime,
    }),
  }
}
