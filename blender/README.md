# Library Street in Blender

The 1200 block of Library Street in Detroit, written as code: buildings, shops, trees, cars, people and light. Nothing is downloaded: no photographs, textures or ready-made models. Outlines, streets and rails come from OpenStreetMap (© OpenStreetMap contributors, ODbL).

You stand on the roof terrace of the Hudson's tower's low step, about 52 m up, looking north.

Needs Blender 5.2. From this folder, the first time, go down the list from "Draw the ground"; the pictures land in `build/`, which git ignores.

| Step | Command | Time on four processor cores |
|---|---|---|
| Fetch the map again, only if it changed. Stops with a name if a building we model was redrawn | `python osm.py` | 1 min |
| Draw the ground: once on a new copy, then only if paving, roads or hedges change | `blender -b --factory-startup --python-exit-code 1 -P ground.py` | 2 to 3 min |
| Build a season | `blender -b --factory-startup --python-exit-code 1 -P scene.py -- build summer` (or `autumn`, `winter`, `spring`) | 35 s |
| Render | `blender -b build/summer.blend -P scene.py -- render dusk view 960x540 24 build/dusk-view` | 40 s |
| Finish: haze, glow, exposure | `blender -b --factory-startup -P finish.py -- build/dusk-view` | 3 s |
| Paint it in oil | `node paint.mjs dusk-view` | 3 s |
| Compare pictures side by side | `blender -b --factory-startup -P sheet.py -- build/sheet.jpg 2 build/dusk-view-painted.png build/noon-view-painted.png` | 1 s |
| Is everything still in sight? | `blender -b --python-exit-code 1 -P check.py -- build/summer.blend` | 15 s |
| Are the lit signs still legible? Needs a dusk or snow picture, 1920 wide or a lean-in | `blender -b --python-exit-code 1 -P check.py -- signs build/dusk-view` | 2 s |
| Does the live view still look like the stills that were approved? They are in [`stills/`](stills) | `blender -b --factory-startup --python-exit-code 1 -P against.py -- stills/snow-view.jpg winter.jpg`, with a picture from `../live/look.mjs` at the same moment | 1 s |
| Tests, from the folder above | `python -m unittest discover -s blender/tests` | 1 min |

## For the moving view

[`../live`](../live/README.md) shows this block moving, at any hour of any day, in four seasons. It is fed from here:

| Step | Command | Time on four processor cores |
|---|---|---|
| Render the empty street's light in parts, soft pieces first | `blender -b build/summer.blend --python-exit-code 1 -P parts.py -- view summer first,sharp,rest` | about 10 min a piece, 33 pieces; one that is there is skipped |
| Winter: snow changes all of it, so it is rendered whole | the same with `build/winter.blend` and `view winter` | as summer |
| What the plow clears from winter's streets, and what lies under the snow. After `ground.py`, and again when a lane in `../live/streets.js` moves | `python plow.py` (needs node) | 20 s |
| Autumn and spring: only what differs from summer, a fifth of the picture. First see where that is, from each `.blend` | `parts.py -- look view summer`, then `look view autumn` | 4 min |
| Then render those boxes again and set them into copies of summer's pieces | `parts.py -- vary view autumn first,sharp,rest summer`; pieces that do not differ are marked `.same`, and the page borrows them. One season at a time in one folder | depends on the leaves in a piece |
| After a small change to the scene: render one patch again and set it into every finished piece | `parts.py -- patch view summer .285,.604,.300,.621` (left, top, right, bottom, as shares of the picture; several boxes with `/` between them), then pack | 3 s a part and one more for every thousandth of the picture |
| Pack them small | `python pack.py parts summer-view 8`, then `4`, `2`, `1` and `looks`. For autumn and spring say what they borrow from: `parts autumn-view 8 summer-view` | 9 s a piece |
| Measure the light, the ground and the shadows at street level | `live.py`, see its first lines | 20 min |
| The sky's colors | `sky.py`, only if the sky model changes | 1 min |

The order to do it in is at the end of the live view's README.

## Good to know

- **Python without Blender** works too: `pip install bpy==5.2.* numpy openexr openimageio opencolorio`, then `python scene.py -- build summer` and so on, with the same words after `--`.
- **Looks** (`LOOKS` in `scene.py`): noon, dusk, autumn, snow, spring. "noon" is the summer day look and stands at 16:20, when the sun reaches both fronts of 1274; at midday it only grazes them. Add a clock time to try another hour, such as `noon@13:30`. The sun stands where it really stands over Detroit at that minute.
- **Viewpoints** (`CAMS` in `place.py`): `view` is the picture. The others lean in from the same spot: `king` (1274), `vicente`, `stroll` (Mootz to 7 Greens), `lawn`, `ymca`, `train` and more. `lincoln` is the only one that stands somewhere else.
- **The oil brush** belongs to [capitol-park-detroit](https://github.com/dills122/capitol-park-detroit). Clone it beside this repository, or set `CAPITOL_PARK` to its folder. Painting also needs Playwright and its browser: `npm install --no-save playwright && npx playwright install chromium`. For a lean-in, add how much closer it is (`node paint.mjs dusk-vicente@8`), and the brush gets lighter. The shops (`stroll`) want `@8` too, or their small letters smear; the sign check looks at the picture before it is painted and cannot see that.
- Changes made by hand in a `.blend` are lost at the next build unless they also go into the code.

## Real, estimated, invented

Photographs were looked at and never copied. Where a page is named, its photographs settle how the place looks. Where none is, only the outline is certain and the look is estimated.

| Place | Real | Estimated |
|---|---|---|
| 1274 Library | Outline. White piers, green ironwork, arches, crest, glass base, lettering, evergreens. [Bedrock](https://www.bedrockdetroit.com/property/1274-library/), [Historic Detroit](https://historicdetroit.org/buildings/l-b-king-and-company-building), [The Spaces](https://thespaces.com/gucci-sets-up-shop-in-detroit/) | Height, to about a meter |
| 1260 Library | Outline, raised center, two arched windows, gooseneck lamps. Bedrock, beside 1274 | Height |
| 1250 Library, Vicente's | Outline, pale front edged in red brick, blue sign, steel canopy, red umbrellas. Bedrock, beside 1274 | The canopy sits about 1.5 m to the right so that the sign shows. Of the faded words on the side wall, only TELEVISION can be read in the photograph |
| The garage and its shops | Outline, folded frames, white and blue light, order of the shops, Mootz's marquee, patio umbrellas, pale tile, reclaimed wood. [Bedrock](https://www.bedrockdetroit.com/property/the-z-garage/), [Metro Times](https://metrotimes.com/food-drink/mootz-pizzeria-and-bar-opens-in-downtown-detroit-19718129) | Exact folds, table positions, the dark panel behind the MOOTZ letters, the window sign at the Gratiot corner |
| The library | Outline, round columned end, green copper, crest, flat middle, copper-capped hut. Aerials on Bedrock's pages | Rooftop machinery. The words over the door |
| Lincoln | Pose, base, inscription. [Historic Detroit](https://historicdetroit.org/buildings/abraham-lincoln-statue) | Size of the base |
| YMCA | Outline | Gray metal, tall glass corner, the machines behind it. Its upright sign stands about 4 m nearer the corner, or 1274 would hide it |
| Hudson's block | Outline, height, fins, tilted mirror panels. [Bedrock](https://www.bedrockdetroit.com/property/hudsons-detroit/) | Panel sizes and tilts |
| Queens corner | Outline, rounded 1930s corner, ribbon window. [DBusiness](https://www.dbusiness.com/daily-news/queens-bar-and-restaurant-to-open-this-month-in-downtown-detroit/) | Shopfront details. From the terrace the Hudson's block hides nearly all of it |
| People Mover | Line of the track | Two-car trains, beam height, columns. Real cars wear changing advertising |
| Streets | Curbs, crossings, one-way streets, trees along the shops | Lamps, signals, signs, mailbox, to a meter or two |
| The city beyond | Outlines, many heights | Other heights, windows, colors |

**Invented:** every person, moving and parked cars, the insides of shops and offices, scooters and bicycles, umbrellas' exact places, and which windows are lit. Shop names are lettered by hand. No logo is copied.
