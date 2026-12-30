import { createSound, decodeLayers } from './kit/page/sound/adaptive.js'
export const windowTunes = {
  jazz3: '3 (jazz)',
  jazz2: '2 (jazz)',
  moon: 'Moon Unit',
  waiting: 'Waiting Around',
  still: 'Still Life',
  wet: 'Wetlands',
  day: 'Copper Roof',
  evening: 'The Last Window',
  glass: 'Glass & Steel',
}

const programme = {
  morning: ['day', 'jazz3', 'still'],
  day: ['day', 'jazz2', 'moon'],
  terrace: ['jazz2', 'day', 'jazz3'],
  dusk: ['evening', 'moon', 'jazz2'],
  night: ['glass', 'waiting', 'still'],
  wet: ['wet', 'evening', 'waiting'],
  snow: ['still', 'glass', 'wet'],
}
// Two spaces share a clock. Only the exterior feeds the reflections. Let the
// music keep its recorded stereo image and leave headroom for passing cars.
const highWindow = false
export function openSoundBank(ctx, data, decode) {
  return decodeLayers(ctx, data, decode, windowTunes)
}
export function createAdaptive(ctx, bank, announce, phaseSeed = Date.now()) {
  function gain(to, amount = 1) {
    const node = ctx.createGain()
    node.gain.value = amount
    node.connect(to)
    return node
  }
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -10
  limit.ratio.value = 12
  limit.attack.value = 0.003
  limit.knee.value = 6
  limit.release.value = 0.24
  const ceiling = ctx.createWaveShaper()
  ceiling.curve = Float32Array.from({ length: 8193 }, (_, i) => {
    const x = i / 4096 - 1,
      a = Math.abs(x)
    return Math.sign(x) * (a < 0.54 ? a : 0.54 + 0.3 * Math.tanh((a - 0.54) / 0.3))
  })
  limit.connect(ceiling)
  ceiling.connect(ctx.destination)
  const master = gain(limit, 0),
    outside = gain(master),
    music = gain(master, 0.78)
  const street = gain(outside),
    town = gain(outside, 0)
  // Three quiet early returns. Low and high cuts keep the reflected copy
  // from smearing the low end or making the sibilants and tires splashy.
  const low = ctx.createBiquadFilter(),
    high = ctx.createBiquadFilter()
  street.connect(low)
  town.connect(low)
  low.type = 'highpass'
  low.frequency.value = 280
  high.type = 'lowpass'
  high.frequency.value = highWindow ? 2450 : 3450
  low.connect(high)
  const space = gain(master)
  const taps = highWindow
    ? [
        [0.041, -0.71, 0.094],
        [0.072, 0.56, 0.072],
        [0.107, -0.18, 0.039],
      ]
    : [
        [0.018, 0.68, 0.13],
        [0.031, -0.66, 0.098],
        [0.054, 0.24, 0.054],
      ]
  for (const [seconds, x, amount] of taps) {
    const delay = ctx.createDelay(0.15),
      pan = ctx.createStereoPanner()
    delay.delayTime.value = seconds
    pan.pan.value = x
    high.connect(delay)
    delay.connect(pan)
    pan.connect(gain(space, amount))
  }
  const audio = createSound(ctx, bank, announce, {
    distant: highWindow,
    outputs: { street, town, music },
    phaseSeed,
    titles: windowTunes,
    playlists: programme,
    passGain: highWindow ? 0.83 : 0.78,
    passRate: highWindow ? 0.95 : 0.99,
    passGap: highWindow ? 2.4 : 1.72,
  })
  // The optional SDK town output bypasses the street fader. Keep all three
  // trims fully independent, including steps, china, doors and the train.
  let people = 1,
    cars = 1,
    sky = 1,
    streetLevel = 0,
    prior,
    wet = 0,
    lastTime = 0,
    scene
  function balance(t) {
    town.gain.setTargetAtTime(1.95 * streetLevel, t, 0.09)
  }
  return {
    ...audio,
    reset(t = ctx.currentTime) {
      prior = null
      audio.reset(t)
    },
    levels(m, s, t = ctx.currentTime) {
      streetLevel = s
      audio.levels(m, s, t)
      balance(t)
    },
    trims(c, p, w, t = ctx.currentTime) {
      people = p
      cars = c
      sky = w
      audio.trims(c, p, w, t)
    },
    audible(on, t = ctx.currentTime) {
      audio.audible(on, t)
      master.gain.setTargetAtTime(on ? 1 : 0, t, on ? 0.34 : 0.034)
    },
    update(s, t = ctx.currentTime) {
      const dt = Math.max(0, t - lastTime),
        speed = s.speed || 1
      const jump =
        !prior ||
        s.seconds < prior.seconds - 0.03 ||
        Math.abs(s.seconds - prior.seconds - dt * speed) > Math.max(2.2, 0.5 * speed)
      // Spray outlasts the drops. Never carry September's rain into a
      // minute on another date when the viewer jumps on the timeline.
      if (prior && s.dateKey !== prior.dateKey && !s.tour) audio.reset(t)
      const rain = s.rain || 0
      wet = jump ? rain : Math.max(rain, wet * Math.exp(-dt / 27))
      const hush = 1 - 0.45 * (s.snow || 0) - 0.16 * (s.winter || 0)
      space.gain.setTargetAtTime(hush * (1 + 0.16 * wet - 0.22 * (s.zoom || 0)), t, 0.8)
      const events = (s.events || []).map((e) => {
        const amount =
          e.key === 'rail'
            ? cars
            : e.key === 'wing'
            ? sky
            : ['door', 'start', 'stop'].includes(e.key)
            ? 1
            : people
        return { ...e, volume: e.volume * amount }
      })
      // Leave space between phrases of birdsong, especially after dawn.
      // This breathes at real speed even on the accelerated calendar.
      const dawn = Math.max(0, 1 - Math.abs(s.hour - s.sunrise - 0.4) / 1.75)
      const song = 0.5 + 0.29 * Math.sin(t * 0.29 + 0.72) + 0.21 * Math.cos(t * 0.137)
      const emergence = 0.21 + 0.24 * dawn + 0.56 * song
      scene = {
        ...s,
        wet,
        events,
        day: s.day * emergence,
        feet: s.feet * (highWindow ? 0.79 : 0.74),
        // Keep the patio behind the music. Only occupied seats in earshot
        // can contribute, even when more tables are just outside the crop.
        tables: Math.min(s.tables, (s.activity?.diners ?? 2 * s.tables) / 2) * 0.64,
      }
      audio.update(scene, t)
      prior = s
      lastTime = t
    },
    status: () => ({ ...audio.status(), wet, rail: scene?.events.some((e) => e.key === 'rail') }),
  }
}
// Each view remembers its own mix. The old controls wrote both values
// on every edit, even when the listener only changed the music.
export function mixLevels($, getAudio, prefix) {
  const inputs = ['songLevel', 'streetLevel'].map($)
  function apply() {
    for (const el of inputs) {
      el.style.setProperty('--level', el.value + '%')
      el.setAttribute('aria-valuetext', el.value + '%')
      $(el.id + 'Value').textContent = el.value + '%'
    }
    getAudio()?.levels(...inputs.map((el) => el.valueAsNumber / 100))
  }
  for (const el of inputs) {
    const street = el.id === 'streetLevel'
    const key = prefix + el.id + (street ? '.v2' : '')
    el.defaultValue = el.value
    try {
      let saved = localStorage.getItem(key)
      if (street && saved === null) {
        const old = localStorage.getItem(prefix + el.id)
        if (old !== '33') saved = old
      }
      if (saved !== null && /^\d{1,3}$/.test(saved) && +saved <= 100) el.value = saved
    } catch {}
    el.oninput = () => {
      try { localStorage.setItem(key, el.value) } catch {}
      apply()
    }
  }
  apply()
  function restoreIfSilent() {
    if (inputs.some((el) => el.valueAsNumber > 0)) return
    for (const el of inputs) {
      el.value = el.defaultValue
      el.oninput()
    }
  }
  return { apply, restoreIfSilent }
}
export function listeningPanel($, getAudio, settings) {
  const focus = $('focusSound')
  let follow = true
  const sliders = ['trafficTrim', 'peopleTrim', 'weatherTrim']
  let initial = {}
  try {
    initial = JSON.parse(localStorage.getItem(settings) || '{}') || {}
  } catch {}
  follow = initial.follow !== false
  function show(save = false) {
    focus.textContent = follow ? 'Follow zoom' : 'Fixed window'
    focus.setAttribute('aria-pressed', String(follow))
    const values = { follow }
    const amounts = sliders.map((id) => {
      const el = $(id),
        n = el.valueAsNumber
      values[id] = n
      $(id + 'Pct').textContent = n + '%'
      el.style.setProperty('--level', n / 1.5 + '%')
      return n / 100
    })
    getAudio()?.trims(...amounts)
    if (save)
      try {
        localStorage.setItem(settings, JSON.stringify(values))
      } catch {}
  }
  for (const id of sliders) {
    if (Number.isFinite(initial[id])) $(id).value = initial[id]
    $(id).oninput = () => show(true)
  }
  focus.onclick = () => {
    follow = !follow
    show(true)
  }
  $('trimReset').onclick = () => {
    for (const id of sliders) $(id).value = 100
    show(true)
  }
  show()
  return {
    show,
    follow: () => follow,
    report(s) {
      const h = s.hour
      const time = s.night
        ? 'After hours'
        : !s.weekend && h >= 7 && h < 9
        ? 'Morning rush'
        : !s.weekend && h >= 16.5 && h < 19
        ? 'Evening rush'
        : h < 11
        ? 'Morning'
        : h < 14
        ? 'Lunch'
        : h < 17
        ? 'Afternoon'
        : 'Evening'
      const sky =
        s.storm > 0.45
          ? 'Snowstorm'
          : s.snow > 0.1
          ? 'Snow'
          : s.rain > 0.1
          ? 'Rain'
          : s.winter > 0.72
          ? 'Winter'
          : s.autumn > 0.39
          ? 'Autumn'
          : s.spring > 0.3
          ? 'Spring'
          : s.summer
          ? 'Summer'
          : 'Fair'
      const info = time + ' · ' + sky
      if ($('soundScene').textContent !== info) $('soundScene').textContent = info
    },
  }
}

export function audition($, visit) {
  // date, local seconds, sky override. The event rows resolve against the
  // current seed, so even a reseeded painting visits the actual routine.
  const visits = [
    ['Live Detroit time', 0, 0, 'auto', 'live'],
    ['April · First light', 423, 6 * 3600 + 48 * 60, 'clear'],
    ['May · Morning rush', 518, 8 * 3600 + 64, 'clear'],
    ['May · Dog and pigeons', 519, 0, 'clear', 'birds'],
    ['August · Tables outside', 805, 12 * 3600 + 16 * 60 + 4, 'clear'],
    ['September · Evening rush', 909, 17 * 3600 + 47 * 60, 'clear'],
    ['September · Rush in rain', 909, 17 * 3600 + 47 * 60, 'rain'],
    ['October · Sunday afternoon', 1017, 15 * 3600 + 427, 'clear'],
    ['December · Snow at the curb', 1215, 17 * 3600 + 25 * 60, 'snow'],
    ['December · Pulling away', 1215, 0, 'snow', 'curb'],
    ['June · The courier', 616, 0, 'clear', 'pickup'],
    ['March · Night watch', 323, 0, 'clear', 'round'],
    ['July · After hours', 720, 2 * 3600 + 236, 'clear'],
  ]
  const select = $('hearAt')
  visits.forEach(([name], i) => select.add(new Option(name, i)))
  select.onchange = () => {
    const row = visits[Number(select.value)]
    if (!row || select.value === '') return
    select.value = ''
    visit(...row.slice(1))
  }
}
