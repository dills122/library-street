import { createAdaptive, listeningPanel, windowTunes } from './detroit.js'
import { terraceState } from './terrace.js'

const $ = (id) => document.getElementById(id)
const settings = 'libraryStreet.terrace.'
const files = new Map()
async function load(key) {
  if (!files.has(key))
    files.set(
      key,
      new Promise((resolve, reject) => {
        const el = document.createElement('script')
        el.src = new URL('./audio/' + key + '.js', import.meta.url)
        el.onload = () => {
          el.remove()
          resolve()
        }
        el.onerror = () => {
          el.remove()
          files.delete(key)
          reject(Error('Could not load ' + key))
        }
        document.head.append(el)
      })
    )
  return files.get(key)
}
// No audio downloads until the listener opts in. The page and the
// single-file edition use one set of masters. Decode one song at a time.
async function bank(ctx) {
  globalThis.libraryAudio ??= {}
  const originals = ['day', 'glass', 'evening', 'rail']
  const decode = async (key) => {
    const own = originals.includes(key)
    await load(own ? 'original' : key)
    const encoded = (own ? globalThis.streetRecordings : libraryAudio)[key]
    return ctx.decodeAudioData(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)).buffer)
  }
  const keys = [
    'wind',
    'leaves',
    'birds',
    'plaza',
    'tables',
    'hushed',
    'rail',
    'glass0',
    'glass1',
    'heel',
    'crunch',
    ...Array.from({ length: 9 }, (_, i) => 'car' + i),
  ]
  const sounds = {}
  await Promise.all(
    keys.map(async (k) => {
      try {
        sounds[k] = await decode(k)
      } catch (e) {
        console.warn(e)
      }
    })
  )
  if (!Object.keys(sounds).length) throw Error('No street audio available')
  sounds.load = (k) => {
    if (k in windowTunes) return decode(k)
  }
  return sounds
}

export function listen(clock) {
  const button = $('speaker'),
    menu = $('soundMenu'),
    panel = $('mixer'),
    track = $('trackName'),
    next = $('nextTrack')
  let ctx,
    audio,
    pending,
    wanted = false,
    last = -1e3,
    stamp = 0,
    title = '',
    stop,
    lastScene
  const details = listeningPanel($, () => audio, settings + 'balance')
  const levels = ['songLevel', 'streetLevel'].map($)
  function balance(save = false) {
    for (const el of levels) {
      el.style.setProperty('--level', el.value + '%')
      $(el.id + 'Value').textContent = el.value + '%'
      if (save)
        try {
          localStorage.setItem(settings + el.id, el.value)
        } catch {}
    }
    audio?.levels(...levels.map((e) => e.valueAsNumber / 100))
  }
  for (const el of levels) {
    try {
      const v = localStorage.getItem(settings + el.id)
      if (v !== null && /^\d{1,3}$/.test(v) && +v <= 100) el.value = v
    } catch {}
    el.oninput = () => balance(true)
  }
  function show(open) {
    panel.hidden = !open
    menu.setAttribute('aria-expanded', String(open))
  }
  function describe() {
    button.setAttribute('aria-pressed', String(wanted))
    button.setAttribute('aria-label', wanted ? 'Mute sound' : 'Enable sound')
    button.title = button.getAttribute('aria-label') + ' (M)'
    track.textContent = wanted ? title || 'Tuning in…' : 'Sound off'
    next.disabled = !wanted || !audio
  }
  function frame(data) {
    if (!wanted || !audio || document.hidden || ctx.currentTime - last < 0.095) return
    last = ctx.currentTime
    if (lastScene && Math.abs((data.all - lastScene.all) * 3600 - (data.t - lastScene.t) * data.run) > 5)
      audio.reset()
    lastScene = data
    const s = terraceState(data, clock.running && !$('daybook').open, details.follow())
    audio.update(s)
    details.report(s)
  }
  async function sync() {
    const version = ++stamp
    clearTimeout(stop)
    describe()
    if (!wanted || document.hidden) {
      audio?.audible(false)
      if (ctx) stop = setTimeout(() => ctx.suspend().catch(() => {}), 300)
      return
    }
    try {
      ctx ??= new AudioContext({ latencyHint: 'playback', sampleRate: 32000 })
      const wake = ctx.resume()
      pending ??= bank(ctx).then((b) =>
        createAdaptive(ctx, b, (name) => {
          title = name
          describe()
        })
      )
      const [ready] = await Promise.all([pending, wake])
      if (stamp !== version) return
      audio = ready
      last = -1e3
      details.show()
      balance()
      audio.audible(true)
      describe()
    } catch (err) {
      if (stamp !== version) return
      pending = null
      wanted = false
      ctx?.suspend().catch(() => {})
      describe()
      track.textContent = 'Tap the speaker to retry'
      show(true)
      console.warn(err)
    }
  }
  menu.onclick = () => show(panel.hidden)
  button.onclick = () => {
    wanted = !wanted
    sync()
  }
  next.onclick = () => audio?.next()
  for (const type of ['pointerdown', 'focusin'])
    addEventListener(type, (e) => {
      if (!e.target.closest('#listen')) show(false)
    })
  addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !panel.hidden) {
        e.stopImmediatePropagation()
        show(false)
        menu.focus()
      }
      if (
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        e.key.toLowerCase() === 'm' &&
        !$('daybook').open
      )
        button.click()
    },
    true
  )
  document.addEventListener('visibilitychange', sync)
  addEventListener('pagehide', () => {
    wanted = false
    sync()
  })
  balance()
  describe()
  if (new URLSearchParams(location.search).has('review'))
    window.soundStatus = () => ({ enabled: wanted, state: ctx?.state, sound: audio?.status() })
  return { frame, fade: () => audio?.audible(false) }
}
