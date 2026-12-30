# Library Street, the other seasons: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The live painting follows Detroit's real date: winter with snow and garlands, spring with blossom, and autumn, each at any hour, beside the summer that is there.

**Architecture:** Each season is its own set of pictures of light, made by the same `parts.py` and `pack.py`. Winter is rendered whole. Autumn and spring start as copies of summer's raw pieces, and only the places where the scene differs are rendered again. The page works out season, sun, weather, crowd and garlands from the date (`live/season.js`); another season is another picture, so the page opens again in it. Falling snow, leaves, petals and garlands are drawn by the page, not baked.

**Tech Stack:** as in the summer plan: Python with `bpy` 5.2, numpy, Pillow; plain JavaScript modules, three.js, WebGL 2; `node --test`; Playwright's Chromium.

**Spec:** `docs/superpowers/specs/2026-12-29-library-street-wide-view-design.md` (step 4, without rain)

## Global Constraints

- Copy only from the public `capitol-park-detroit`, and do not change it. The live site does not change: only `blender/`, `live/` and `docs/` are touched.
- "Detroit's real clock, date and sun, moving shadows, windows on their own schedules, weather, people with days of their own."
- "Spring gets its own blossom."
- "Garlands are their own layer, not baked into winter. They keep today's dates and habits: up in stages after the fourth Thursday in November, switched on each evening, down in early January."
- "First picture within about 12 MB." Works on phones. Respects reduced motion.
- Everything follows from the clock: everybody sees the same snow.
- Not in this plan: rain (its own light sets and its own plan), the six visits, music and sound, styles, the swap.

**Dates (my call).** Winter 1 December to 15 March, spring 16 March to 31 May, summer 1 June to 21 September, autumn 22 September to 30 November. The tools' fixed days: 28 December, 5 May, 20 June, 18 October. Order of work: winter first, since that is what the page shows this week, then autumn, then spring.

## Review Focus

- The page is open over midnight on the last day of a season: it opens again in the next one by itself, once, and does not loop.
- `sessionStorage` is not allowed (private windows, embedded pages): a season button still gets you to that season.
- A season whose pictures are missing or fail to load: the page shows summer's picture and says nothing false about the date, never an empty frame.
- Days when the clocks change, and 29 February: sunrise and sunset stay right, no hour is skipped or shown twice.
- Snow at night under lamps, and at noon in full sun: neither turns into a flat white patch.

---

### Task 1: The block in spring, and where garlands hang

**Files:** Modify `blender/plants.py`, `blender/city.py`, `blender/scene.py`, `blender/street.py`, `blender/corner.py`, `blender/garage.py`; test `blender/tests/test_seasons.py`

**Interfaces:**
- Produces: season `'spring'` everywhere a season is taken; look `'spring'` (5 May 2026, 10:40). `build/<season>-place.json` gains `garlands: [{points: [[x,y,z]…], stage: 0..1, kind: 'swag'|'wrap'}]`, the same in every season.

- [ ] **Step 1: Failing tests**: `test_every_season_builds_its_plants` (locust, young tree, shrub and far trees for all four; spring's young trees have petals paler than `.6` in every channel and at least 60 % of their leaves are petals); `test_only_winter_shuts_the_umbrellas`; `test_garlands_hang_on_the_fronts_and_not_in_the_air` (each swag's ends within .35 m of a front from `place.front`, lowest point above 2.6 m; stages spread over 0..1); `test_the_street_is_the_same_in_every_season` (rooms, signs, lamps, signals, trees equal in all four `place` dictionaries).
- [ ] **Step 2: Run** `PY -m unittest blender/tests/test_seasons.py`. Expected: FAIL, `KeyError: 'spring'`.
- [ ] **Step 3: Implement.** Young street trees in white-pink blossom, honey locusts in small sparse yellow-green, bright lawn, tulips in the planters. Swags along 1274's band, 1250's canopy and the garage's shop fronts, wraps up the lamp posts of Library Street.
- [ ] **Step 4: Run** the test and `suite`. Expected: PASS.
- [ ] **Step 5:** Render `spring` at 1920 x 1080, paint it, look at it beside noon and autumn, and send it: it is the one still nobody has approved yet. Commit.

### Task 2: Light for three more seasons

**Files:** Modify `blender/parts.py`, `blender/pack.py`; test `blender/tests/test_patch.py`, `blender/tests/test_pack.py`

**Interfaces:**
- Produces: `parts.vary(view, season, base, samples)`: copies the raw pieces of `base`, finds where the scene differs, renders those boxes again. `parts.differs(a, b, tile) -> [(x0, y0, x1, y1)]` in shares of the picture. `plate.json` gains `same: {'8-5-5': 'summer-view'}` for pieces that did not change; `live/stage.js` reads such a piece from that folder.

- [ ] **Step 1: Failing tests**: `test_boxes_cover_every_changed_spot_and_little_else` (random blobs: all covered, area under twice the blobs' tiles); `test_an_unchanged_piece_is_borrowed_and_not_written_twice`; in `live/tests/stage.test.mjs`: `a borrowed piece is fetched from the season it belongs to`.
- [ ] **Step 2: Run them.** Expected: FAIL, no `differs`.
- [ ] **Step 3: Implement.** Find differences on surface color, distance and direction at 2560 wide, one sample each with fixed seed, tiles of 32 pixels, grown by one tile, joined into boxes.
- [ ] **Step 4: Run them.** Expected: PASS. Commit.
- [ ] **Step 5:** Render, in the background: winter `first`, then autumn and spring by `vary`, then winter `sharp` (16 samples) and `rest`. Pack each as it is done.

### Task 3: Light and shadows at street level

**Files:** Modify `blender/live.py`, `live/squeeze.mjs`; test `blender/tests/test_live.py`

**Interfaces:**
- Produces: `live.py -- light a winter` and `shadows winter` write to `live/data/winter/`. Winter has its own light, walls and trees; autumn and spring only their own trees (`shade-trees.bin`, `shade.json`) and borrow the rest from summer.

- [ ] **Step 1: Failing test** `test_a_season_keeps_its_files_in_its_own_folder`. **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5:** Run for all three seasons, squeeze, commit.

### Task 4: The page knows the date

**Files:** Create `live/season.js`; modify `live/day.js`, `live/clock.js`, `live/daybook.js`; test `live/tests/season.test.mjs`, `live/tests/clock.test.mjs`

**Interfaces:**
- Produces: `SEASONS[name] = {name, day, crowd, clothes, falls, own: [files]}`; `seasonOn(all)`; `weather(season, all, sky) -> {grey, snow}`; `patio(all) 0..1`; `festive(all) -> {up: 0..1, lit: boolean}`; `clock.sunlit(all) -> ms`; `clock.sunTimes(all) -> {rise, set}`; `day.at(ms, local, weather)`; `daybook.phase(all, D)`, `daybook.moments(all)`.

- [ ] **Step 1: Failing tests**, with these values: `seasonOn` changes exactly at midnight of 1 December, 16 March, 1 June, 22 September, also in 2028; sunrise and sunset on 28 December 2026 are 8:01 and 17:06 within 2 minutes, on 20 June 5:56 and 21:13; on 14 March and 7 November 2027 (clocks change) `sunlit` never goes back; snow falls on 50 to 75 % of winter days and never outside winter; `festive` is 0 at noon on 26 November 2026, 1 on 1 December, 1 on 1 January, 0 on 12 January, lit only between dusk and 23:00; `patio` is 0 in winter, 1 in July, between 0 and .5 on 10 November.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement**, from Capitol Park's `season.js`, `clock.js`, `day.js`. **Step 4: Run.** PASS. Commit.

### Task 5: Snow, leaves, petals, garlands, coats

**Files:** Create `live/garlands.js`; modify `live/stage.js`, `live/cast.js`, `live/diners.js`, `live/hours.js`, `live/main.js`; test `live/tests/garlands.test.mjs`, `live/tests/people.test.mjs`

**Interfaces:**
- Consumes: Task 1's `garlands`, Task 4's functions.
- Produces: `garlands(list, {up, lit}) -> [{a, b, r, color, glow}]`, given to a `Bodies` of its own that is rebuilt only when `up` or `lit` changes.

- [ ] **Step 1: Failing tests**: a garland list at `up` .5 shows the stages below .5 whole and one partly; nothing at 0; bulbs glow only when lit; in winter everybody has a coat and nobody sits outside; in October some have coats; the crowd in winter is 55 to 70 % of June's at the same hour.
- [ ] **Step 2: Run.** FAIL. **Step 3: Implement**: `#snowfall` from Capitol Park's `stage.js`, `#leaves` and `#wrap` from its `cast.js`; petals are leaves in blossom colors. **Step 4: Run.** PASS. Commit.

### Task 6: Going from season to season

**Files:** Modify `live/main.js`, `live/controls.js`, `live/index.html`; test `live/check.mjs` (`seasons`)

- [ ] **Step 1:** `check.mjs seasons`: opens the page on 30 December (winter), presses each season's button and Live, and expects picture, date and phase to follow; again with `sessionStorage` blocked; again with autumn's `plate.json` missing (summer's picture instead). Expected: FAIL, no buttons.
- [ ] **Step 2: Implement.** Four season buttons and a weather choice (as it comes, clear, snow) in the daybook, the real date under the clock. The wish travels in `sessionStorage`, or in `window.name` where that is not allowed. The blurred glimpse (`data/first/`) is the season's own.
- [ ] **Step 3: Run.** PASS. Commit.

### Task 7: Looking, checking, and the preview

- [ ] **Step 1:** Live beside the approved stills: autumn at 11:00 on 18 October, snow at 17:20 on 28 December. Within 12 of 255 on average, and by eye.
- [ ] **Step 2:** `check.mjs` for each season, side by side: `walk`, `day` (no minute above 4 of 255), `detail` (.8 by day), `calm`, `load` (12 MB).
- [ ] **Step 3:** Notes in both READMEs. Update the private page, open it in a sandboxed frame. A short film of the four seasons. Commit and push.
