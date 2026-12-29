// Everything around the picture: live and visits, the track of the day, the daybook, and leaning in. It opens live and comes back to it.
import { dayOf, hourOf, timeLabel, SUN_TIMES } from './clock.js'
import { View, closeUp } from './view.js'
import { Pace } from './pace.js'
import { phase, MOMENTS, PLACES } from './daybook.js'
const $ = (s) => document.querySelector(s), el = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text, ...more })
const PLAY = 'M5 2l13 8-13 8z', HOLD = 'M4 3h4v14H4zm8 0h4v14h-4z'
export function open({ clock, canvas, stage, resize, draw, STEPS }) {
  const view = new View(), book = $('#daybook'), slider = $('#time'), calm = matchMedia('(prefers-reduced-motion: reduce)'); let stale = 0, turning = 0
  if (calm.matches) clock.pause()

  // --- going to another moment. A small step just happens; a jump fades out and in
  const fade = (go) => { document.body.classList.add('away'); clearTimeout(turning); turning = setTimeout(() => { go(); stale = 1e9; turning = setTimeout(() => document.body.classList.remove('away'), 260) }, 620) }
  const go = (all, play = clock.running || !calm.matches) => fade(() => { clock.visit(all, play); told() })
  const live = () => { if (clock.mode !== 'live') fade(() => { clock.live(); told() }) }
  const watch = () => { if (clock.mode === 'day') { clock.visit(clock.all, true); return told() } const was = { mode: clock.mode, all: clock.all, running: clock.running }; fade(() => { clock.watch(() => { told(); setTimeout(() => { if (clock.mode !== 'visit' || Math.abs(clock.all - clock.end) > .02) return; was.mode === 'live' ? live() : go(was.all, was.running) }, 2600) }); told() }) }
  const pause = () => { clock.pause(); told() }

  // --- the words and the track
  let minute = '', cue = '', place = null; const told = () => { stale = Math.max(stale, 40); const tour = clock.mode === 'day'; $('#pause').setAttribute('aria-label', clock.running ? 'Pause' : 'Play'); $('#toggle').setAttribute('d', clock.running ? HOLD : PLAY); $('#live').setAttribute('aria-pressed', clock.mode === 'live'); $('#tour').setAttribute('aria-pressed', tour); $('#tour span').textContent = tour ? 'Stay here' : 'Watch a day'; $('#tour').setAttribute('aria-label', tour ? 'Stay here' : 'Watch a day'); $('#tour').title = tour ? 'Stay at this hour' : 'Watch a day in 90 seconds' }
  slider.parentElement.style.setProperty('--from', SUN_TIMES.rise / 24 * 100 + '%'); slider.parentElement.style.setProperty('--to', SUN_TIMES.set / 24 * 100 + '%')
  const show = () => { const { all } = clock, s = timeLabel(all); if (s !== minute) { minute = s; $('#stamp').value = s; slider.value = Math.floor(hourOf(all) * 60); slider.setAttribute('aria-valuetext', s + ' in Detroit') } const p = place?.name ?? phase(hourOf(all)); if (p !== cue) $('#phase').textContent = cue = p }
  const lens = () => { $('#magnification').textContent = view.percent + '%'; $('#closer').disabled = view.close; $('#wider').disabled = view.out; $('#center').disabled = view.out; stale = Math.max(stale, 40) }
  slider.addEventListener('input', () => { clock.visit(dayOf(clock.all) + slider.valueAsNumber / 60); told() })

  // --- the daybook: hours to visit, places to lean in on
  const row = (title, right, small) => { const b = el('button', ''), l = el('span', title); if (small) l.append(el('small', small)); b.append(l); if (right) b.append(el('time', right)); return b }
  const lean = (p) => { place = p; const [x, y] = stage.whereabouts(p.at); view.goal = { cx: x, cy: y, h: closeUp(p.h, view.a) }; view.hold(); lens(); stale = 90 }
  $('#places').append(...PLACES.map((p) => { const b = row(p.name, '', p.note); b.addEventListener('click', () => { book.close(); lean(p) }); return b }))
  $('#moments').append(...MOMENTS.map((m) => { const b = row(m.title, timeLabel(m.at)); b.addEventListener('click', () => { book.close(); go(dayOf(clock.all) + m.at) }); return b }))
  const read = () => { if (book.open) return; book.showModal(); book.scrollTop = 0 }; for (const k of ['#book', '#cue']) $(k).addEventListener('click', read); $('#close').addEventListener('click', () => book.close()); book.addEventListener('click', (e) => { if (e.target === book) book.close() }); book.addEventListener('close', () => reveal())

  // --- buttons and keys
  const free = () => { place = null }, fit = () => { view.whole = !view.whole; $('#fit').setAttribute('aria-pressed', view.whole); $('#fit').title = view.whole ? 'Fill the window (F)' : 'Show whole painting (F)'; size() }, home = () => { free(); view.home(); lens() }, zoom = (k) => { if (k > 1) free(); view.zoom(k); lens() }, move = (x, y) => () => { free(); view.move(x, y); lens() }
  $('#live').addEventListener('click', live); $('#tour').addEventListener('click', watch); $('#pause').addEventListener('click', pause); $('#fit').addEventListener('click', fit); $('#closer').addEventListener('click', () => zoom(.72)); $('#wider').addEventListener('click', () => zoom(1 / .72)); $('#center').addEventListener('click', home)
  if (!document.fullscreenEnabled) $('#full').hidden = true; $('#full').addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}))
  const KEYS = { ' ': pause, l: live, d: () => go(dayOf(clock.all) + 12.6), n: () => go(dayOf(clock.all) + 22), f: fit, 0: home, '+': () => zoom(.75), '=': () => zoom(.75), '-': () => zoom(1.33), ArrowLeft: move(-.12, 0), ArrowRight: move(.12, 0), ArrowUp: move(0, .12), ArrowDown: move(0, -.12) }
  addEventListener('keydown', (e) => { reveal(); if (book.open || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'Escape') return home(); const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || e.target.closest?.('input,select') || e.key === ' ' && e.target.closest?.('button') || e.repeat && !/^Arrow|[-+=]/.test(e.key)) return; e.preventDefault(); k() })

  // --- fingers and the mouse on the picture
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (e.deltaY > 0) free(); view.at(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? .012 : .0028)), e.clientX, e.clientY); lens() }, { passive: false })
  const fingers = new Map(); let gap = 0; canvas.addEventListener('pointerdown', (e) => { if (e.button) return; canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, e); gap = 0 }); const up = (e) => { fingers.delete(e.pointerId); gap = 0 }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointermove', (e) => { const o = fingers.get(e.pointerId); if (!o) return; free(); const n = fingers.size; view.drag((e.clientX - o.clientX) / n, (e.clientY - o.clientY) / n); fingers.set(e.pointerId, e); if (n === 2) { const [a, b] = [...fingers.values()], g = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap) view.at(gap / g, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); gap = g } lens() })
  canvas.addEventListener('dblclick', (e) => { free(); view.at(view.goal.h > .2 ? .4 : 30, e.clientX, e.clientY); lens() })

  // --- the controls leave when nobody needs them, and come back with the first move
  let idle = 0; const reveal = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (book.open || document.querySelector('button:active,input:active') || document.activeElement?.matches('header :focus-visible,footer :focus-visible')) return reveal(); document.body.classList.add('idle') }, 3400) }
  for (const k of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'focusin']) addEventListener(k, reveal, { passive: true }); document.addEventListener('fullscreenchange', reveal)
  // a phone may take the graphics chip away from a page in the background: start afresh once somebody looks again
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.body.classList.add('away'); const again = () => { if (!document.hidden) location.reload() }; if (document.hidden) document.addEventListener('visibilitychange', again); else setTimeout(again, 1500) })

  // --- every picture. Quality eases off, one step at a time, if this computer cannot keep up
  const pace = new Pace(STEPS.length, matchMedia('(pointer:coarse)').matches ? 1 : 0); let last = 0, n = 0, spent = 0; const size = () => { const b = view.place(); Object.assign(canvas.style, { width: b.w + 'px', height: b.h + 'px', left: b.x + 'px', top: b.y + 'px' }); resize(b.w, b.h, pace.step); lens() }
  addEventListener('resize', size); size(); view.jump(); told(); reveal()
  window.pace = () => ({ frames: n, ms: spent / n, step: pace.step, size: [canvas.width, canvas.height] }); window.tuned = { clock, view, live, go, lean, PLACES }
  const loop = (ms) => { requestAnimationFrame(loop); if (document.hidden) return; const gone = ms - last; if (gone < 1000 / 30 - 3 || !clock.running && view.settled && --stale < 0 && gone < 240) return; last = ms; n++; spent += Math.min(gone, 500); if (pace.beat(gone, clock.running)) { n = 1; spent = gone; size() }
    clock.step(); draw(clock.t, view.step(gone, place ? 520 : 160), clock.all, clock.rate); show(); if (!window.ready) { window.ready = true; document.body.classList.add('ready') } }
  requestAnimationFrame(loop); return { wake: () => { stale = Math.max(stale, 90) } }
}
