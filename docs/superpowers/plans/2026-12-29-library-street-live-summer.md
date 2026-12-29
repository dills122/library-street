# Library Street, the moving summer view: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A private preview of the block in motion: summer at any hour of the day, painted live in the browser, with leaning in, real sun shadows, the People Mover, traffic and people.

**Architecture:** Blender renders the empty block once as separate pictures of its light (`blender/parts.py`), packs them small (`pack.py`), and measures the light at street level, what stands in the way, and the moving shapes (`live.py`, `sky.py`). The page in `live/` starts as a copy of Capitol Park's and mixes those lights for the minute, adds sun and shadows, puts the living things in, and paints the frame. Everything that moves is worked out from the clock, so nothing is stored and everybody sees the same.

**Tech Stack:** Python with `bpy` 5.2 (Cycles on processors), numpy, Pillow; plain JavaScript modules, three.js (vendored), WebGL 2; `node --test`; Playwright's Chromium for pictures.

**Spec:** `docs/superpowers/specs/2026-12-29-library-street-wide-view-design.md` (step 2, and the people, cars and train of step 3)

## Global Constraints

- Copy only from the public `capitol-park-detroit`, and do not change it. The two projects share no code.
- The live site does not change: nothing outside `blender/`, `live/` and `docs/` is touched, except `.gitignore`.
- "First picture within about 12 MB, sharper pieces loaded as you lean in."
- "Steps its own quality down on slow computers. Works on phones. Respects reduced motion."
- "Train. Runs on a schedule derived from the clock, as everything else does, so everybody sees the same train."
- "Every person is invented. Real shops appear as places and nothing more." No logos.
- OpenStreetMap credit on the page. Licences of Open All Night, three.js and Cormorant travel with their files.
- Not in this plan: the six visits, patio guests with stories, music, sound, other seasons, rain, other styles, the swap.
- Commands run from the repository root. `PY` is a Python that has `bpy`; `blender -b --python-exit-code 1 -P x.py -- args` does the same as `PY x.py -- args`.

**Sizes (my call).** The whole picture is 2,560 wide at level 1, 5,120 at level 2, 10,240 at level 4 and 20,480 at level 8. A level may hold only some of its pieces. Rendered here first: level 1, all of level 2, and the lower half of level 4, which holds the street, the library and the lawn. The upper half of level 4 and the extra-sharp strip at level 8 (19 pieces) are one command each, for a Mac or for spare hours here.

## Review Focus

- Someone opens the page in the small hours or in December: it is summer light for the hour it is in Detroit, never an empty or black frame.
- A piece that was not rendered (level 4 at the top, level 8 anywhere): leaning in there shows the next softer one, with no hole, error or endless loading.
- A car that turns at the corner while people cross: they wait for each other; nobody is driven through.
- A phone, a window taller than wide, reduced motion, a slow computer: the picture still fills the window, and holds still when asked to.
- The train at the edge of its hours and exactly at the start of its run: no jump, no half train, nothing left standing on the track.

---

### Task 1: The scene, ready to come alive

**Files:**
- Modify: `blender/scene.py`, `blender/fronts.py`, `blender/street.py`, `blender/around.py`
- Test: `blender/tests/test_live.py`

**Interfaces:**
- Produces: collections `people`, `traffic`, `train`, all hidden in `empty-` looks along with the object `street/signals.glow`. `build/<season>-place.json` gains `signals: [{street, heads: [[x,y,z] red, amber, green, heading]}]`, `posts: [[x,y,r]]`, `trees: [[x,y]]`; `rooms` entries gain `kind` (`'sign'` for signs). `around.TRACK` stays the train's path; `around.carriage(M, 0, 0, 0, i)` builds car `i` around the origin. `street.SIGNALS` holds the heads.

- [ ] **Step 1: Write the failing tests** in `test_live.py`

```python
def test_every_lit_sign_has_a_number_of_its_own(self):       # so it can go dark when its shop closes
    garage.make(M, 'summer'); lit = [r for r in fronts.ROOMS if r.get('kind') == 'sign']
    self.assertTrue({'MOOTZ', '7 GREENS', 'OPEN'} <= {r['text'] for r in lit})
    self.assertEqual({a[0] for a in glow_of('MOOTZ')}, {number_of('MOOTZ')})
def test_an_empty_look_has_no_train_people_cars_or_lit_signals(self): ...   # scene.empties(True) hides exactly these
def test_signals_say_where_their_lamps_are_and_which_street_they_stop(self):
    self.assertEqual({s['street'] for s in street.SIGNALS}, {'grand', 'farmer', 'library', 'gratiot'})
def test_no_tree_or_signal_stands_in_a_roadway(self): ...     # road_sdf at every tree and post > 0
```

- [ ] **Step 2: Run** `PY -m unittest blender/tests/test_live.py` — Expected: FAIL, no `kind`, no `SIGNALS`.
- [ ] **Step 3: Implement.** `write()` numbers a sign when `glow >= .5` with seed `sign-<object>-<text>` and passes it as `aux[0]`; the `glow` material already reads that as "belongs to room n". `scene.empties(hide: bool)`. `street.signal(..., street=)` records heads. Far trees with `road_sdf < .6` are left out. The signal at (-49.6, 72.4) gets a shorter arm, clear of the beam.
- [ ] **Step 4: Run** the whole suite — Expected: OK.
- [ ] **Step 5:** Build summer, render `dusk view 960x540 16`, look at it next to the finished still: same picture. Commit.

### Task 2: The light in parts

**Files:**
- Create: `blender/parts.py`
- Test: `blender/tests/test_parts.py`

**Interfaces:**
- Consumes: Task 1's collections.
- Produces: `build/parts/<season>-view-<q>-<i>-<j><part>.exr`; `parts.SETS = {'first': [(q, i, j), ...], 'rest': [...], 'sharp': [...]}`; `parts.kind(light) -> 'street' | 'shop' | 'own'`; run as `PY parts.py -- view summer first 32`.

Four differences from Capitol Park: every light with a color of its own (wall lamps, neon spill, deck and stair light, colored shop doors) and every glowing thing goes into part `w` in its true color, so neon keeps its hue; `b` holds only street lamps (green) and plain shop light (blue); pieces come from named sets, not whole levels; bounced sun is rendered at 640 x 360, the size it is stored at.

- [ ] **Step 1: Write the failing tests**

```python
def test_neon_and_deck_lights_keep_their_own_color(self):
    self.assertEqual(kind('shop', (1, .75, .48)), 'shop'); self.assertEqual(kind('shop', (.7, .8, 1.)), 'own'); self.assertEqual(kind('small', (1., .82, .6)), 'own'); self.assertEqual(kind('lamp', (1, .78, .52)), 'street')
def test_first_set_covers_the_whole_picture_at_level_two(self): ...  # each level-2 piece is in the set, or all four of its level-4 pieces are
def test_sharp_set_covers_the_street_up_to_ten_metres_and_the_lawn(self): ...    # project() of fronts from 1274 to the stair, 0 to 10 m, and of the lawn round Lincoln
def test_each_part_switches_on_only_its_own_light(self): ...  # on a tiny scene: state('b') hides 'own' lights, state('w') hides the rest, state('a') all
```

- [ ] **Step 2: Run** — Expected: FAIL, no module `parts`.
- [ ] **Step 3: Implement** from Capitol Park's `parts.py`.
- [ ] **Step 4: Run** — Expected: OK. Render all parts of the whole picture at 640 wide and look at `a`, `b`, `w`, `t` side by side.
- [ ] **Step 5:** Commit. Start the `first` set in the background at low priority.

### Task 3: Packing

**Files:**
- Create: `blender/pack.py`
- Test: `blender/tests/test_pack.py`

**Interfaces:**
- Consumes: Task 2's pieces; `finish.palette`, `place.CAMS`.
- Produces: `live/data/summer-view/<q>-<i>-<j>{k,s,l,w,d,n}.webp`, `s0..s5.webp`, `plate.json {eye, turn, tan, shift, tiles}`, `live/data/color-{dark,day}.png`. Written with Pillow, so no `cwebp` is needed. `w` is full size, because signs live in it.

- [ ] **Step 1: Write the failing tests**

```python
def test_a_window_number_comes_back_whole(self): ...          # pack.codes(1023), codes(1024+253) through d and n and back
def test_distance_comes_back_within_half_a_percent(self): ...  # 16 m to 4 km
def test_lossless_pictures_are_lossless(self): ...            # d and n read back equal
def test_brush_follows_the_street_on_the_ground(self): ...    # up-facing ground gets the direction of Library Street in the picture
def test_eye_is_the_terrace(self): self.assertEqual(plate['eye'], list(TERRACE))
def test_a_level_two_piece_is_made_from_its_four_sharper_ones(self): ...  # and rendered ones are used where those are missing
```

- [ ] **Step 2: Run** — Expected: FAIL, no module `pack`.
- [ ] **Step 3: Implement** from Capitol Park's `pack.py`, without its older `plate()` path.
- [ ] **Step 4: Run** — Expected: OK. Commit.

### Task 4: Street level: light, ground, shadows, sky, moving shapes

**Files:**
- Create: `blender/live.py`, `blender/sky.py`
- Test: `blender/tests/test_live.py`

**Interfaces:**
- Consumes: `place.json`, `street.car(kind, color, on)`, `around.carriage`, `ground.road_sdf`.
- Produces in `live/data/`: `light.json {x0,y0,nx,ny}` with `light-{a,b,w,s0..s5}.bin` (half floats, 5 sides); `ground.json`, `ground.bin` (0 open, 1 blocked, 2 road); `cars.json`, `cars.bin` (kinds `sedan suv van hatch truck train0 train1`, 20 bytes a corner, last byte: 0 plain, 1 paint, 2 glass, 3 chrome, 4 tail lamp, 5 head lamp, 6 lit inside); `shade.json`, `shade-{v,i,trees}.bin`; `sky.json`, `sky.bin`; `track.json {points: [[x,y]...], from, to}`. Grid `X0, Y0, NX, NY = -80, -48, 172, 190`.

`light-w` is new: colored light falls on people too.

- [ ] **Step 1: Write the failing tests**

```python
def test_grid_covers_every_street_we_can_see(self): ...       # every point of a road that projects into the picture within 170 m, inside the grid
def test_columns_doors_and_lamps_are_in_the_way_and_the_sidewalk_is_not(self): ...   # blocked() at a post, a mover column, inside 1274; open at lib(3.6, 8.7)
def test_the_train_is_two_cars_with_light_inside(self): ...   # codes 2 and 6 present; length 24 to 28 m over both; floor at rail height
```

- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** from Capitol Park's `live.py` and `sky.py`.
- [ ] **Step 4: Run** — Expected: OK. Bake at low priority after Task 2's set. Commit.

### Task 5: The empty street at any hour

**Files:**
- Create: `live/` from Capitol Park: `index.html main.js stage.js shade.js day.js season.js hours.js view.js clock.js controls.js paint.js figures.js people.js`, tools `serve.mjs chrome.mjs three.mjs look.mjs squeeze.mjs`, `vendor/`, `fonts/`, licences
- Create: `live/daybook.js` (names of the hours, moments, places to lean in on)
- Test: `live/tests/day.test.mjs`, `live/tests/view.test.mjs`, `live/tests/daybook.test.mjs`

**Interfaces:**
- Consumes: Tasks 3 and 4's files.
- Produces: `Stage`, `Day`, `Shade`, `Clock`, `View` as in Capitol Park; `Day.at(ms, local) -> D` with `D.own` (level of colored lights, also `on[0]`); `framed(view, ratio)`; `window.api.draw(t, view, painted, crowd, hour)`; `daybook.PLACES: [{name, note, at: [x,y,z], h}]`; `summerNight(all) -> ms` (today's hour on 20 June).

What changes: the sky is read around our bearing (8.5 degrees, 80 wide); shadow maps are centred on Library Street; `LAT, LON` are ours; pieces up to level 8, each level may have holes; closest view is .04 of the height; `on[0]` follows the lamps, .3 by day; summer only, dry only; no sound button, no regulars.

- [ ] **Step 1: Write the failing tests**

```js
test('it is always summer, at the hour it is in Detroit', ...)     // 29 Dec 17:30 → sun as on 20 June 17:30, up
test('no hour of the day is black', ...)                           // 1440 minutes: brightest of sky, lamps, sun above a floor
test('signs keep shop hours, windows keep their own', ...)         // MOOTZ on at 22:00, dark at 04:00
test('leaning in never leaves the picture, wide window or tall', ...)
test('a level with holes falls back to the softer piece', ...)     // stage.pieces(view, need, has) is a pure function
test('every place to lean in is in the picture and fills it', ...) // project PLACES
```

- [ ] **Step 2: Run** `node --test live/tests/` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: PASS. Then `look.mjs` at 13:00, 18:30, 21:28 and 23:30, whole view and leaned in on Vicente's; compare noon and dusk with the finished stills. Fix what differs. Commit.

### Task 6: Traffic and the train

**Files:**
- Create: `live/streets.js` (lanes, signals, crossings), `live/traffic.js`, `live/train.js`
- Modify: `live/figures.js` (train cars), `live/main.js`
- Test: `live/tests/traffic.test.mjs`, `live/tests/train.test.mjs`

**Interfaces:**
- Produces: `streets.CYCLE`, `go(street, t)`, `walk(crossing, t)`, `CROSS: [{a, b, name}]`, `LANES`; `Traffic.at(t) -> [{id, x, y, d, kind, color, brake, v}]`; `Train.at(all) -> [{x, y, d, kind}]` (two cars or none), `Train.next(all) -> hours`.

Streets as mapped: Grand River one way north-east, two lanes; Farmer both ways, with its slip road onto Library; Library both ways; Gratiot one way south-west. Three phases at Farmer, Library and Grand River, so a turning car never meets a green crossing. The train: every 3 minutes from 7 am to midnight, at the speed its bends allow.

- [ ] **Step 1: Write the failing tests**

```js
test('no two cars ever touch, whatever lanes they are in', ...)    // 40 min at 10 steps a second, real boxes, all lanes
test('nobody has green while a car may cross their path', ...)     // each crossing against each lane, whole cycle
test('cars stay on the road and off the parked ones', ...)         // ground.bin, corners of the box
test('nothing jumps', ...)                                         // cars under 14 m/s, turn under 1.2 rad/s
test('everybody sees the same train', ...)                         // two Trains, same hour, same place
test('the train is whole or gone, and moves smoothly', ...)        // 24 h at 0.2 s round its hours
```

- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement.** **Step 4: Run** — Expected: PASS. Pictures of a passing train at noon and dusk, and of a red light. Commit.

### Task 7: People

**Files:**
- Create: `live/spots.js`, `live/routes.mjs`, `live/cast.js`
- Modify: `live/hours.js`, `live/main.js`
- Test: `live/tests/people.test.mjs`

**Interfaces:**
- Consumes: `ground.bin`, `CROSS`, `walk`, `place.json seats`.
- Produces: `data/routes.json`; `Cast.frame(t, bodies, stage) -> [{id, x, y, d, walked, k}]`.

Ways: along the shops, in and out of every shop door, 1274's and the gym's, across every crossing, round the lawn, under the train. Seats at Vicente's, Mootz, the patio and the salad shop's bench fill and empty with the hour; people sit, talk and sip, without a story yet.

- [ ] **Step 1: Write the failing tests**

```js
test('every way gets where it is going without walking through anything', ...)
test('people cross only at crossings, on their light', ...)
test('nobody jumps, spins or meets a car', ...)                    // Capitol Park's walk check: eight stretches, 20 s, 15 steps a second
test('the street empties by four in the morning and fills by noon', ...)
```

- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement.** **Step 4: Run** — Expected: PASS. Pictures of Vicente's patio, the crossing at 1274 and the garage's shops. Commit.

### Task 8: Checks, notes, and the preview

**Files:**
- Create: `live/check.mjs`, `live/film.mjs`, `live/README.md`, `live/data/first/*.webp`
- Modify: `blender/README.md`, `README.md` (one line that says where the rebuild lives)

- [ ] **Step 1:** Run `node live/check.mjs` parts side by side: `walk`, `day` (no minute changes the picture by more than 4 of 255), `detail` (windows survive the brush: .8 by day), `calm` (same moment twice is the same picture), `speed` (reported; no graphics chip here). Fix what fails.
- [ ] **Step 2:** Every shop sign is read at a fifth of the frame, noon and dusk, by looking.
- [ ] **Step 3:** Sizes: first picture within 12 MB; total listed in the README.
- [ ] **Step 4:** Film: a day in 30 seconds, then the street in real time at three places.
- [ ] **Step 5:** Publish the page as a private artifact, open it, and check that it loads whole. Commit and push.
