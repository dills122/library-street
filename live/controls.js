// Everything around the picture: live and visits, the track of the day, the daybook, and leaning in. It opens live and comes back to it.
import { Clock, dayOf, hourOf, keyOf, timeLabel, dateLabel, sunTimes } from './clock.js'
import { SEASONS, SKIES, seasonOn } from './season.js'
import { leave } from './wish.js'
import { STYLES, chosen, after, withStyle } from './styles.js'
import { View, closeUp } from './view.js'
import { ladder, Pace, SLIDES } from './pace.js'
import { phase, moments, PLACES } from './daybook.js'
import { find } from './puss.js'
const $ = (s) => document.querySelector(s), el = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text, ...more })
const PLAY = 'M5 2l13 8-13 8z', HOLD = 'M4 3h4v14H4zm8 0h4v14h-4z'
/** wish: what somebody asked for. asked: the season that belongs to it; season: the one that is shown, which is summer if the other cannot be had. seen: the hour that light and people go by. fetched: when and where the next car leaves the garage. others: what else will have to be drawn. cat: gives the cat on the library's roof, once she is there */
export function open({ audio, clock, canvas, stage, resize, draw, others, wish, asked, season, seen, setSky, fetched, cat }) {
  const view = new View(), book = $('#daybook'), slider = $('#time'), calm = matchMedia('(prefers-reduced-motion: reduce)'), whole = season === asked; let stale = 0, turning = 0, sky = whole ? wish.sky : 'clear', leaving = false
  if (wish.all !== null || wish.sky !== 'any') clock.visit(wish.all ?? clock.all, !wish.paused)
  if (calm.matches && clock.running) clock.pause()

  // --- going to another moment. A small step just happens; a jump fades out and in; another season is another picture, so the page opens again in it. Only once: if it stays, this picture comes back
  const fade = (go) => { document.body.classList.add('away'); clearTimeout(turning); turning = setTimeout(() => { go(); stale = 1e9; turning = setTimeout(() => document.body.classList.remove('away'), 260) }, 620) }
  const there = (all) => ({ date: keyOf(all), at: hourOf(all).toFixed(4), sky: whole ? sky : 'any' }), go = (all, play = clock.running || !calm.matches) => seasonOn(all) !== asked ? reopen(() => there(all)) : fade(() => { clock.visit(all, play); told() })
  const reopen = (ask) => { if (leaving) return; leaving = true; audio?.fade(); document.body.classList.add('away'); setTimeout(() => { leave(ask()); location.reload(); setTimeout(() => document.body.classList.remove('away'), 9000) }, 620) }
  const now = () => seasonOn(new Clock().all), live = () => { if (now() !== asked) return reopen(() => ({ live: 1 })); if (clock.mode !== 'live' || sky !== 'any' && whole) fade(() => { if (whole) setSky(sky = 'any'); clock.live(); told() }) }
  const turn = (name) => { book.close(); if (name === now()) return live(); if (name !== asked) reopen(() => ({ season: name, at: hourOf(clock.all).toFixed(4) })) }, air = (v) => { if (v === sky) return; fade(() => { setSky(sky = v); clock.visit(clock.all, clock.running); told() }) }
  const watch = () => { if (clock.mode === 'day') { clock.visit(clock.all, true); return told() } const was = { mode: clock.mode, all: clock.all, running: clock.running }; fade(() => { clock.watch(() => { told(); setTimeout(() => { if (clock.mode !== 'visit' || Math.abs(clock.all - clock.end) > .02) return; was.mode === 'live' ? live() : go(was.all, was.running) }, 2600) }); told() }) }
  const pause = () => { clock.pause(); told() }

  // Visit an actual pass on the wheels clock. The picture and the sound
  // both see this train, including when the previous visit was after hours.
  $('#hearAt').onchange = e => {
    const key = e.target.value
    e.target.value = ''
    if (!key) return
    if (key === 'live') return live()
    const hour = { first:7.25, rush:17.5, lunch:12.5, garage:17.5, rail:18.25, late:2 }[key]
    fade(() => {
      clock.visit(dayOf(clock.all) + hour, true)
      if (key === 'rail') clock.t = Math.floor(clock.t / 180) * 180 - 3
      // On the roof, or from a floor below while snow keeps the roof empty.
      const leaving = key === 'garage' && fetched(clock.all, clock.t)
      if (leaving) clock.t = leaving.t
      const place = { rail: 'The People Mover', lunch: 'The patios', garage: 'The garage roof' }[key]
      if (leaving?.at) lean({ name: 'Inside the garage', at: leaving.at, h: .13 })
      else if (place) lean(PLACES.find(p => p.name === place))
      else home()
      told()
    })
  }

  // --- the words and the track
  let minute = '', cue = '', date = '', place = null; const told = () => { stale = Math.max(stale, 40); const tour = clock.mode === 'day'; $('#pause').setAttribute('aria-label', clock.running ? 'Pause' : 'Play'); $('#toggle').setAttribute('d', clock.running ? HOLD : PLAY); $('#live').setAttribute('aria-pressed', clock.mode === 'live'); $('#tour').setAttribute('aria-pressed', tour); $('#tour span').textContent = tour ? 'Stay here' : 'Watch a day'; $('#tour').setAttribute('aria-label', tour ? 'Stay here' : 'Watch a day'); $('#tour').title = tour ? 'Stay at this hour' : 'Watch a day in 90 seconds' }
  const show = () => { const { all } = clock, s = timeLabel(all), day = whole ? dateLabel(all) : 'A day in June'; if (day !== date) { $('#date').textContent = date = day; const { rise, set } = sunTimes(seen(all)), d = dayOf(seen(all)), { style } = slider.parentElement; style.setProperty('--from', (rise - d) / 24 * 100 + '%'); style.setProperty('--to', (set - d) / 24 * 100 + '%') } if (s !== minute) { minute = s; $('#stamp').value = s; slider.value = Math.floor(hourOf(all) * 60); slider.setAttribute('aria-valuetext', s + ' in Detroit') } const p = place?.name ?? phase(seen(all), sky); if (p !== cue) $('#phase').textContent = cue = p }
  const lens = () => { $('#magnification').textContent = view.percent + '%'; $('#closer').disabled = view.close; $('#wider').disabled = view.out; $('#center').disabled = view.out; stale = Math.max(stale, 40) }
  slider.addEventListener('input', () => { clock.visit(dayOf(clock.all) + slider.valueAsNumber / 60); told() })

  // --- the daybook: hours to visit, places to lean in on
  const row = (title, right, small) => { const b = el('button', ''), l = el('span', title); if (small) l.append(el('small', small)); b.append(l); if (right) b.append(el('time', right)); return b }
  const lean = (p) => { place = p; const [x, y] = stage.whereabouts(p.at); view.goal = { cx: x, cy: y, h: closeUp(p.h, view.a) }; view.hold(); lens(); stale = 90 }
  $('#places').append(...PLACES.map((p) => { const b = row(p.name, '', p.note); b.addEventListener('click', () => { book.close(); lean(p) }); return b }))
  // the cat goes where she likes, so the picture goes along with her
  const puss = () => cat?.() && find(cat(), seen(clock.all)), cats = row('The library\u2019s cat', '', ' '); $('#places').append(cats); cats.addEventListener('click', () => { book.close(); const p = puss(); if (p) { lean(p); place.goes = true } })
  const along = () => { if (!place?.goes) return; const p = puss(), [x, y] = stage.whereabouts(p.at); view.goal.cx = x; view.goal.cy = y; view.hold() }
  $('#seasons').append(...['winter', 'spring', 'summer', 'autumn'].map((k) => { const b = el('button', SEASONS[k].name); b.dataset.season = k; b.setAttribute('aria-pressed', k === season); b.addEventListener('click', () => turn(k)); return b })); $('#air').hidden = season !== 'winter'
  $('#air').append(...Object.entries(SKIES).map(([k, { name }]) => { const b = el('button', name); b.dataset.sky = k; b.addEventListener('click', () => { book.close(); air(k) }); return b }))
  const list = () => { const c = puss(); cats.hidden = !c; if (c) cats.querySelector('small').textContent = c.note; for (const b of $('#air').children) b.setAttribute('aria-pressed', b.dataset.sky === sky); $('#moments').replaceChildren(...moments(seen(clock.all), sky).map((m) => { const b = row(m.title, timeLabel(m.all)); b.addEventListener('click', () => { book.close(); go(dayOf(clock.all) + hourOf(m.all)) }); return b })) }
  const read = () => { if (book.open) return; list(); book.showModal(); book.scrollTop = 0 }; for (const k of ['#book', '#cue']) $(k).addEventListener('click', read); $('#close').addEventListener('click', () => book.close()); book.addEventListener('click', (e) => { if (e.target === book) book.close() }); book.addEventListener('close', () => reveal())

  // --- buttons and keys
  const free = () => { place = null }, fit = () => { view.whole = !view.whole; $('#fit').setAttribute('aria-pressed', view.whole); $('#fit').title = view.whole ? 'Fill the window (F)' : 'Show whole painting (F)'; size() }, home = () => { free(); view.home(); lens() }, zoom = (k) => { if (k > 1) free(); view.zoom(k); lens() }, move = (x, y) => () => { free(); view.move(x, y); lens() }
  $('#live').addEventListener('click', live); $('#tour').addEventListener('click', watch); $('#pause').addEventListener('click', pause); $('#fit').addEventListener('click', fit); $('#closer').addEventListener('click', () => zoom(.72)); $('#wider').addEventListener('click', () => zoom(1 / .72)); $('#center').addEventListener('click', home)
  if (!document.fullscreenEnabled) $('#full').hidden = true; $('#full').addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}))
  // how it is painted. It is kept for the next visit, where a browser keeps things
  const pick = $('#style'), KEPT = 'library-street.style', paint = (name) => { stage.style = pick.value = name; stale = 90 }, choose = (name) => { paint(name); try { localStorage.setItem(KEPT, name) } catch {} try { history.replaceState(null, '', location.pathname + withStyle(location.search, name) + location.hash) } catch {} }
  pick.append(...Object.entries(STYLES).map(([k, name]) => { const o = el('option', name); o.value = k; return o })); { let last = null; try { last = localStorage.getItem(KEPT) } catch {} paint(chosen(location.search, last)) } pick.addEventListener('change', () => { choose(pick.value); pick.blur() })
  const KEYS = { s: () => choose(after(stage.style)), ' ': pause, l: live, d: () => go(dayOf(clock.all) + 12.6), n: () => go(dayOf(clock.all) + 22), f: fit, 0: home, '+': () => zoom(.75), '=': () => zoom(.75), '-': () => zoom(1.33), ArrowLeft: move(-.12, 0), ArrowRight: move(.12, 0), ArrowUp: move(0, .12), ArrowDown: move(0, -.12) }
  addEventListener('keydown', (e) => { reveal(); if (book.open || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'Escape') return home(); const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || e.target.closest?.('input,select') || e.key === ' ' && e.target.closest?.('button') || e.repeat && !/^Arrow|[-+=]/.test(e.key)) return; e.preventDefault(); k() })

  // --- fingers and the mouse on the picture
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (e.deltaY > 0) free(); view.at(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? .012 : .0028)), e.clientX, e.clientY); lens() }, { passive: false })
  const fingers = new Map(); let gap = 0; canvas.addEventListener('pointerdown', (e) => { if (e.button) return; canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, e); gap = 0 }); const up = (e) => { fingers.delete(e.pointerId); gap = 0 }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointermove', (e) => { const o = fingers.get(e.pointerId); if (!o) return; free(); const n = fingers.size; view.drag((e.clientX - o.clientX) / n, (e.clientY - o.clientY) / n); fingers.set(e.pointerId, e); if (n === 2) { const [a, b] = [...fingers.values()], g = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap) view.at(gap / g, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); gap = g } lens() })
  canvas.addEventListener('dblclick', (e) => { free(); view.at(view.goal.h > .2 ? .4 : 30, e.clientX, e.clientY); lens() })

  // --- the controls leave when nobody needs them, and come back with the first move
  let idle = 0; const reveal = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (book.open || !$('#mixer').hidden || document.querySelector('button:active,input:active') || document.activeElement?.matches('header :focus-visible,footer :focus-visible')) return reveal(); document.body.classList.add('idle') }, 3400) }
  for (const k of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'focusin']) addEventListener(k, reveal, { passive: true }); document.addEventListener('fullscreenchange', reveal)
  // a phone may take the graphics chip away from a page in the background: start afresh once somebody looks again. When it happens in plain sight the painting was too much for it, so the next try is a lighter one, and after a few there is no next
  const LOST = 'library-street.lost', losses = () => { try { return +(sessionStorage.getItem(LOST) ?? 0) } catch { return 0 } }, lost = (n) => { try { n ? sessionStorage.setItem(LOST, n) : sessionStorage.removeItem(LOST) } catch {} }
  const over = (why, text) => { if (window.failed) return; const say = $('#say'), again = el('button', 'Try again'); again.onclick = () => { lost(0); location.reload() }; say.firstChild.textContent = text; say.append($('#weak a').cloneNode(true), again); window.failed = why; document.body.classList.add('failed') }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.body.classList.add('away'); const again = () => { if (document.hidden) return document.addEventListener('visibilitychange', again, { once: true }); leave(clock.mode === 'live' && (sky === 'any' || !whole) ? { live: 1 } : there(clock.all)); location.reload() }; if (document.hidden) return again(); const n = losses() + 1; lost(n); if (n < 4) setTimeout(again, 1500 * n); else over('graphics lost', 'The graphics on this device keep giving up on the painting.') })

  // --- every picture. pace.js says how fine it may be
  const rungs = () => ladder(view.box.w, view.box.h, devicePixelRatio), pace = new Pace(rungs(), Math.max(matchMedia('(pointer:coarse)').matches ? 1 : 0, 2 * losses())); let last = 0, n = 0, spent = 0, busy = false, anew = false
  const size = () => { const b = view.place(), box = b.w + ' ' + b.h; Object.assign(canvas.style, { width: b.w + 'px', height: b.h + 'px', left: b.x + 'px', top: b.y + 'px' }); if (pace.rungs[0].box !== box) { pace.moved(rungs()); pace.rungs[0].box = box } resize(b.w, b.h, pace.rungs[pace.at]); lens() }
  addEventListener('resize', size); size(); view.jump(); told(); reveal()
  window.pace = () => ({ frames: n, ms: spent / n, step: pace.at, of: pace.rungs.length, took: [...pace.last], size: [canvas.width, canvas.height] }); window.tuned = { clock, view, stage, live, go, turn, air, lean, PLACES, asked, season }
  // how long the graphics card needed for the picture begun at that time; nothing if the page was out of sight meanwhile
  const gfx = canvas.getContext('webgl2'), done = (began) => new Promise((ok) => { const mark = gfx.fenceSync(gfx.SYNC_GPU_COMMANDS_COMPLETE, 0); let away = document.hidden; gfx.flush(); const look = () => { away ||= document.hidden; if (mark && !gfx.isContextLost() && gfx.getSyncParameter(mark, gfx.SYNC_STATUS) !== gfx.SIGNALED) return setTimeout(look, 3); gfx.deleteSync(mark); ok(away ? null : performance.now() - began) }; setTimeout(look) })
  const insight = () => new Promise((ok) => { if (!document.hidden) return ok(); document.addEventListener('visibilitychange', function look() { if (!document.hidden) { document.removeEventListener('visibilitychange', look); ok() } }) })
  // the next picture is never begun before the graphics card is done with the last one, so that everything else on the computer gets its turn
  const picture = (ms, gone) => { if (anew) { anew = false; n = spent = 0; size(); $('#weak').hidden = pace.rungs[pace.at].fps !== SLIDES } last = ms; n++; spent += Math.min(gone, 500)
    clock.step(); along(); if (clock.mode !== 'day' && seasonOn(clock.all) !== asked && !(Math.abs(clock.all - clock.end) < .02)) reopen(() => clock.mode === 'live' ? { live: 1 } : there(clock.all)); draw(clock.t, view.step(gone, place ? 520 : 160), clock.all, clock.rate); show(); if (!window.ready) { window.ready = true; document.body.classList.add('ready') } }
  const loop = (ms) => { requestAnimationFrame(loop); if (document.hidden || busy) return; const gone = ms - last; if (gone < 1000 / (view.settled ? pace.rungs[pace.at].fps : 30) - 3 || !anew && !clock.running && view.settled && --stale < 0 && gone < 240) return
    const began = performance.now(); busy = true; try { picture(ms, gone) } finally { done(began).then((took) => { busy = false; if (took !== null && !building && !(stage.line.length && took < 100) && pace.took(took)) anew = true }) } }
  // before the curtain opens: get everything ready, then try a few pictures, light ones first, to find out what this computer can do
  let building = false /* while the graphics card is still making ready what may come by later, a late picture says nothing about the computer */
  const test = () => { const began = performance.now(); draw(clock.t, view.seen, clock.all, clock.rate); return done(began) }, opening = async () => { const slow = setTimeout(() => { Object.assign($('#wait'), { className: 'slow', textContent: 'Still on its way. The first visit takes a few seconds more.' }) }, 9000); await stage.warm(stage.needs(() => draw(clock.t, view.seen, clock.all, clock.rate))); await insight(); resize(view.box.w, view.box.h, { ...pace.rungs.at(-1), k: 90 / view.box.h }); await stage.rehearse(test)
    for (let found = false; !found;) { await insight(); size(); const took = []; while (took.length < 3 && !(took.at(-1) > 400 && took.length > 1)) took.push(await test()); if (!took.includes(null)) found = pace.tried(Math.min(...took)) }
    clearTimeout(slow); anew = true; requestAnimationFrame(loop); setTimeout(() => { building = true; stage.warm([...stage.extras(), ...others()]).finally(() => { building = false }) }, 1500); setTimeout(() => lost(0), 180000) }
  opening().catch((e) => { if (!gfx.isContextLost()) over(String(e.stack ?? e), 'The painting could not be opened.'); throw e })
  return { wake: () => { stale = Math.max(stale, 90) } }
}
