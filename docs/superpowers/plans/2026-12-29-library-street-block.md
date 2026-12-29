# Library Street, step 1: the block. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the real Library Street block in Blender, as code, and deliver four painted stills (noon, dusk, October, snow) and four lean-ins (1274, Vicente's, Mootz to 7 Greens, the lawn).

**Architecture:** A new `blender/` folder that starts from the public `capitol-park-detroit/blender` files. The generic parts (shapes, surfaces, windows with rooms behind them, plants, cars, people) are copied and split out of the place-specific code; the places are written new, one file per group. One script builds a season and renders any look from any viewpoint; one script checks the built scene; one page applies the oil brush.

**Tech Stack:** Python with Blender 5 (`blender -b -P`, or the `bpy` package on a machine without Blender), numpy, `unittest`; three.js and Playwright for the brush.

**Spec:** `docs/superpowers/specs/2026-12-29-library-street-wide-view-design.md`

## Global Constraints

- Meters, x east, y north, z up, from latitude 42.3338, longitude -83.0471.
- Camera (2, -28.5, 51.7), aimed at (18.5, 82, 17.5), 80 degrees wide, 16:9.
- Code is copied from the public `capitol-park-detroit` only. Neither Capitol Park repository is changed.
- No photograph, texture or ready-made model enters the repository. Photographs are only looked at.
- Map data comes from OpenStreetMap, credited "© OpenStreetMap contributors" (ODbL).
- Shop names are hand-lettered. No copied logos. Every person is invented.
- Existing files at the repository root do not change, and `npm run check` keeps passing.
- Everything renders on a machine with only processors as well as on an Apple graphics chip.
- Build output goes to `blender/build/`, which is ignored by git. Work stays on the branch.

## Review Focus

1. A place marked fully visible gets covered by a tree, a train or a lamp post added later: the check must fail and name what covers it. (Task 2)
2. The scene is built twice, or on another machine: it must come out the same, or the light sets of step 2 will not line up. (Task 2)
3. Lit signs burn out to white blobs at dusk: each must keep its color and its letters. (Task 8)
4. People, cars or trees stand inside a wall or on each other. (Task 7)
5. OpenStreetMap is fetched again and a building was renumbered or redrawn: the fetch must stop with its name, not build a street with a hole. (Task 1)

## Files

| File in `blender/` | What it holds |
|---|---|
| `kit.py` | Shapes, colors, fixed random numbers. Copied unchanged |
| `mats.py` | Surfaces. Copied, plus `mirror` and `copper` |
| `map.py`, `map/plan.json`, `map/far.json` | Fetches OpenStreetMap and keeps what we use |
| `place.py` | Where things are: outlines, fronts, viewpoints, sun, what must be visible |
| `ground.py` | Draws streets, curbs, paving and markings as a picture |
| `fronts.py` | Windows, rooms, arches, moldings, shopfronts, roofs, letters. From Capitol Park's `buildings.py` |
| `corner.py` | 1274, 1260 and 1250 Library |
| `garage.py` | The Z, its shops, roof deck and stair |
| `library.py` | Library, lawn, Lincoln |
| `around.py` | YMCA, Hudson's block, Queens corner, People Mover |
| `city.py` | Every other building out to the horizon |
| `plants.py`, `street.py` | Trees and hedges; lamps, cars, patios, people |
| `scene.py` | Builds a season, renders a look |
| `check.py` | Checks a built scene |
| `finish.py`, `paint.html`, `paint.mjs`, `sheet.py` | Haze and tone; the oil brush; side-by-side sheets |
| `tests/test_*.py` | Unit tests |

Commands below write `PY` for either `blender -b --factory-startup --python-exit-code 1 -P` or a Python that has `bpy`. Tests run with `PY -m unittest discover -s blender/tests`.

---

### Task 1: The map and the place

**Files:** Create `kit.py` (copy), `map.py`, `map/plan.json`, `map/far.json`, `place.py`, `tests/test_place.py`; modify `.gitignore`.

**Interfaces:**
- Produces: `map.convert(osm: list[dict]) -> tuple[dict, list]`; `plan` has `buildings`, `roads`, `greens`, `trees`, `rails`, `crossings`, every point as `[x, y]`.
- Produces in `place.py`: `PLAN`, `FAR`; `outline(name) -> list[(x, y)]` for `'1274' '1260' '1250' 'garage' 'library' 'ymca' 'hudsons' 'queens'`; `front(name, facing) -> (Frame, length)` with `LIBRARY_ST = (-.5, -.866)` and `GRAND = (-.866, .5)`; `CAMS: dict[str, (stand, look, degrees, shift)]` with keys `view king vicente shops lawn down`; `project(cam, point) -> (x, y)`, 0 to 1 from the top left; `sun(when) -> (bearing, height)`; `MUST_SEE: list[(name, object prefix, points)]`.

- [ ] **Step 1: Failing tests**

```python
def test_fronts_have_their_real_widths():
    assert abs(front('1274', LIBRARY_ST)[1] - 21.1) < 1 and abs(front('1260', LIBRARY_ST)[1] - 13.5) < 1
    assert abs(front('garage', LIBRARY_ST)[1] - 67.6) < 1.5
def test_everything_named_is_in_the_picture():
    for name, _, points in MUST_SEE:
        assert all(-.005 < v < 1.01 for p in points for v in project('view', p)), name
def test_sun_over_detroit():
    b, h = sun('2026-06-21T13:32:00-04:00'); assert abs(b - 180) < 2 and abs(h - 71.1) < .5
def test_fetch_stops_when_a_named_building_is_gone():
    with self.assertRaisesRegex(SystemExit, '1274'): map.convert([])
```

- [ ] **Step 2:** Run them. Expected: they fail, `No module named 'place'`.
- [ ] **Step 3:** Write `map.py`: fetches two boxes from `api.openstreetmap.org/api/0.6/map.json`, south (-83.0510,42.3310,-83.0430,42.3370) and north (-83.0580,42.3370,-83.0420,42.3460), converts to local meters, rounds to .01, and exits naming the building if any of 469336101 (1274), 469336098 (1260), 249261813 (garage), 69349712 (YMCA), 1105871813 (Hudson's block), 69349725 (Queens) is missing. Buildings within 260 m go to `plan`, the rest to `far`.
- [ ] **Step 4:** Write `place.py`. 1250 and the library are not drawn separately in OpenStreetMap; their outlines are 1250 `(16,102.7) (.7,75.6) (14.9,67.7) (30.2,94.5)` and the library's 17-point outline from the lawn around it.
- [ ] **Step 5:** Run the tests. Expected: OK. Commit.

### Task 2: A scene that builds, renders and checks itself

**Files:** Create `mats.py`, `fronts.py`, `city.py`, `ground.py`, `scene.py`, `check.py`, `finish.py`, `tests/test_scene.py`.

**Interfaces:**
- Consumes: Task 1.
- Produces: `fronts.window(M, F, u0, u1, z0, z1, ...)`, `room`, `arch`, `moulding`, `shopfront`, `awning`, `facade`, `blank`, `roof`, `edges`, with Capitol Park's signatures; `fronts.write(M, F, text, u, z, size, w, color, glow=0.)`, which draws letters from Blender's built-in font as mesh, centered on `u`; `fronts.ROOMS`, `fronts.SPILL`.
- Produces: `scene.build(season)`, which calls `make(M, season)` of every module in `scene.PLACES`, writes `build/<season>.blend`; `scene.setup(look, cam, res, samples, out)`; `scene.LOOKS` with `noon` (2026-06-20 14:30), `dusk` (2026-06-20 21:28), `autumn` (2026-10-18 11:00), `snow` (2026-12-28 17:20).
- Produces: `check.seen(name) -> (share, blocker)`; `check.py -- summer` prints one line per place and exits 1 on any failure.
- Object names are `group/thing.material`, so a check can say what it hit.

- [ ] **Step 1: Failing tests**

```python
def test_device_falls_back_to_processors():
    assert scene.device([]) == 'CPU' and scene.device(['METAL', 'CPU']) == 'METAL'
def test_same_scene_twice():
    assert fingerprint(city.make) == fingerprint(city.make)      # hash of every vertex and color
def test_check_names_what_is_in_the_way():
    # a 3 m box put between the camera and Lincoln
    share, blocker = check.seen('Lincoln'); assert share < .5 and blocker == 'test/box'
```

- [ ] **Step 2:** Run them, see them fail.
- [ ] **Step 3:** Copy and adapt. `ground.py`: `ROADS` holds Library Street, Grand River, Farmer, Gratiot, Broadway and the alley from `plan['roads']`; double yellow only where the map says two-way; crossings from `plan['crossings']`; hatching at Library and Grand River. `city.py`: Capitol Park's far boxes and towers for everything not named in `place.outline`.
- [ ] **Step 4:** Run the tests, build summer, render `noon view 960x540`, look at it: streets line up with buildings, nothing between us and the street. Run `check.py`; places not built yet are reported as such. Commit.

### Task 3: 1274, 1260 and 1250

**Files:** Create `corner.py`, `tests/test_places.py`.

**Interfaces:** Produces `corner.make(M, season)`; objects `corner/1274`, `corner/1260`, `corner/1250`, `corner/vicente`; `corner.UMBRELLAS: list[(x, y, colors)]`.

- [ ] **Step 1: Failing tests**, counting what makes each building recognizable: `corner.FACTS` equals `{'1274': dict(floors=6, bays=(4, 6), arches=10, attic=10), '1260': dict(floors=4, arches=2), '1250': dict(floors=6, groups=3, arches=3)}` and is filled in by the code as it builds, not typed in; the top of `corner/1274` is 27.0 to 28.0 m.
- [ ] **Step 2:** See them fail. **Step 3:** Build them from the spec's section "Nearest detail". 1274's raised green panels, colonnettes and dentil bands are modeled, not painted, because the lean-in is 8 m wide. Floors two and three are offices: desks, screens and ceiling lights instead of the homes' sofas.
- [ ] **Step 4:** Tests pass; render `king` and `vicente` at noon and dusk; put each beside its reference photograph and fix differences or list them. Commit.

### Task 4: The garage and its shops

**Files:** Create `garage.py`; extend `tests/test_places.py`.

**Interfaces:** Produces `garage.make(M, season)`; objects `garage/front`, `garage/stair`, `garage/deck`, `garage/sides`, `shops/<name>`; `garage.SHOPS: list[(name, u0, u1)]`; `garage.UMBRELLAS`.

- [ ] **Step 1: Failing tests:** shops in order and without overlap, `Le Labo 2–14, Mootz 14.6–29, patio 29.4–38, yoga 38–48, 7 Greens 48–56, corner shop 56–60`, stair 60–67.6; every shop has a sign or is the patio; the deck is 33.2 m up.
- [ ] **Step 2:** See them fail. **Step 3:** Folded frames: each two-deck cell is a rectangle whose window is offset and narrowed by a fixed random number, with four sloping faces and a light strip down one jamb. Behind the openings are real decks with parked cars, not flat color. **Step 4:** Tests pass; render `shops` at noon and dusk; compare; commit.

### Task 5: The library, the lawn and Lincoln

**Files:** Create `library.py`; extend `tests/test_places.py`.

**Interfaces:** Produces `library.make(M, season)`; objects `library/walls`, `library/roof`, `library/hut`, `lawn/grass`, `lawn/Lincoln`; `library.TREES: list[(x, y, height)]`, `library.HEDGES`.

- [ ] **Step 1: Failing tests:** roof seams no more than .8 m apart at the gutter; the roof is `copper`; Lincoln stands on a base at (-7, 47) and faces the street.
- [ ] **Step 2:** See them fail. **Step 3:** Build. **Step 4:** Tests pass; render `lawn` and `view`; compare; commit.

### Task 6: What stands around it

**Files:** Create `around.py`; extend `tests/test_places.py`.

**Interfaces:** Produces `around.make(M, season)`; objects `around/ymca`, `around/hudsons`, `around/queens`, `mover/beam`, `mover/train`; `around.TRACK: list[(x, y)]`.

- [ ] **Step 1: Failing tests:** two cars per train; beam underside at 6.6 m; columns no closer than 4 m to a building and none on a crossing; at least 20 gym machines behind the YMCA's glass.
- [ ] **Step 2:** See them fail. **Step 3:** Build. Mirror panels tilt by a fixed random degree or two, so the street breaks up in them. **Step 4:** Tests pass; render `view`; commit.

### Task 7: The street's own things

**Files:** Create `plants.py`, `street.py`; extend `scene.py`, `tests/test_places.py`.

**Interfaces:** Produces `street.make(M, season) -> Mesh` of people; `street.cars(season) -> list[(x, y, heading, kind, color, on)]`; `street.PEOPLE`, `street.LAMPS`, `street.SMALL`, `street.SEATS`; `plants.locust(seed, height, radius, season, name)`.

- [ ] **Step 1: Failing tests:** no person, car or trunk inside any building outline; cars on roads, people off them unless on a crossing; no two people closer than .45 m, no two cars overlapping; umbrellas shut and patios empty in winter.
- [ ] **Step 2:** See them fail. **Step 3:** Build: twin black globe lamps, honey locusts with airy crowns, hedges, evergreens in pots at 1274, patio sets, cars, walkers, street-name signs, signals. **Step 4:** Tests pass; `check.py` still sees every place through the trees; commit.

### Task 8: Four stills and four lean-ins

**Files:** Create `paint.html`, `paint.mjs`, `sheet.py`, `README.md`; extend `check.py`.

**Interfaces:** `paint.mjs <name>...` turns `build/<name>-art.png` into `build/<name>-painted.png` with the oil brush of `capitol-park-detroit/live/paint.js`.

- [ ] **Step 1: Failing check:** `check.py -- signs build/<dusk render>` projects each sign's box into the picture and fails if more than a tenth of its lit pixels are pure white or its letters differ from their ground by less than .2 in brightness.
- [ ] **Step 2:** Render the four looks at 1920x1080 and the four lean-ins, paint them, run both checks.
- [ ] **Step 3:** Look at every picture beside its photographs. Fix what a person who knows the street would notice first; list the rest in the README under Real, Estimated and Invented, with the photograph that settles each place.
- [ ] **Step 4:** `npm run check` passes at the root. Commit, push, and show the eight pictures to the producer. Step 1 is done when they approve them.
