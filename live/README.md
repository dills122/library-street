# Library Street, live

The painted view from the Hudson's terrace, moving, at any hour of any day of the year. Blender's empty block comes as pictures of its light in parts: sky from overhead and from three sides, street lamps, shops, every window. The browser mixes those for the minute on Detroit's clock, adds the sun of that date with real shadows, puts people, dogs, cars and the People Mover in, then paints the whole frame in oil.

    node serve.mjs 4330                                          # then open http://127.0.0.1:4330
    node --test tests/*.test.mjs                                 # the clockwork: lights, lanes, train, people, guests, pieces
    node kit/page/crowd/watch.mjs [summer|autumn|winter|spring]  # nobody may appear or vanish where they can be seen; before publishing anything that touches people
    node check.mjs [walk|day|detail|calm|halo|slide|speed|load|seasons|melt] # a day of people, a day of light, windows surviving the brush, paint flicker, paint disturbed by passing cars, paint that jumps or washes out when the view moves (hardest with SEASON=winter SKY=snow), time per frame, first load, going from season to season, snow that melts in the right order (SEASON=winter)
    node look.mjs outdir 1600x900 name:5000:.79,.315,.14::21.45  # one picture: moment, center x, center y, height seen, then the hour
    SEASON=winter SKY=clear node look.mjs …                      # the same in another season, on the day season.js has for the tools; SEASON works for check.mjs too
    STYLE=ink,print node look.mjs …                              # in another style than oil, or in several; one style works for check.mjs too
    JOBS=4 node film.mjs out.mp4 1280x720 [film-seasons.json]    # the scenes in film.json, or in another list, a quarter in each of four browsers; needs ffmpeg

The palette button or the S key changes how it is painted, and `?style=ink` (or `print`, `gouache`) opens it that way. The choice is kept in the browser.

The page opens on the minute it is in Detroit, in the season it is there: winter from 1 December, spring from 16 March, summer from 1 June, autumn from 22 September. Each season is a set of pictures of its own (`data/winter-view` and so on), so the page opens again to change it; pieces that look the same are borrowed from summer (`same` in `plate.json`). One file holds one piece: its colors, distances and four lights as six pictures one after another, because the preview page takes no more than 512 files. Sizes: summer 49 MB, winter 56 and another 9 for its colors without snow (`bare-view`), autumn 47, spring 43, everything the page is served from `data/` 206. The first picture needs 10 to 11 MB, and the sharp pieces come only where somebody leans in. If a season's pictures cannot be had, it shows a day in June and says so. The address can ask for a moment: `?season=autumn&at=17.5`, `?date=2027-05-05`, `?sky=` with `clear`, `gray`, `dusting`, `snow`, `after` or `thaw` in winter. Nothing that moves is stored. Every walk, car, train and dinner follows from the clock, so everybody sees the same street. The older painting in the folder above is a separate painting. They share the sound player and recordings.

Winter is as Detroit has it. `winter.js` makes up a whole winter, half hour by half hour: temperature, snowfalls in inches, how deep the snow lies and how it goes again. It was tuned until twenty of its winters matched the airport's records from 2016 to 2026: snow falls on 27 % of the days, no snow lies on half of them, an inch or more on 37 %. The same date always has the same weather, but it is not the real forecast.

There are two pictures of winter with the very same shapes: the white one, `data/winter-view`, and the one without snow, `data/bare-view`, which holds only its colors, a file for every piece, the sunlight it throws back, and `light.webp`, how much of the other light is left without snow. The browser mixes them pixel by pixel (`LIES` in `stage.js`, `left` in `season.js`): the green of `data/winter/clear.webp` says how long snow holds at each spot of the ground, so the lanes come out first, then the walks, then the lawn, and the bank along the curb last. If the pictures without snow cannot be had, it stays white.

Blender's snowy winter is white all over, streets too. The browser clears them (`uPlow` in `stage.js`): `data/winter/road.webp` is the ground without snow, the red of `clear.webp` says which spot clears how early, and `plowed` in `season.js` how far it has come at this hour. Two tracks stay open while it snows; six hours after the last flakes the lanes are wet and dark, with slush between them and a bank at the curb. Without the two files the streets stay white.

In oil, the street is painted from a picture without anybody on it, so its strokes hold still when a car goes by. Shadows and headlights are laid over the finished strokes as a glaze, and cars, trains and people close by get strokes of their own that travel with them (`over` in `paint.js`).

| File | What it does |
|---|---|
| `listen.js`, `terrace.js`, `detroit.js` | [Sound and music](../SOUND.md), from the actual walkers, occupied tables, traffic and train. Tap the speaker or press M. |
| `clock.js` | what time it is in the picture, including visits, pausing and a whole day in 90 seconds |
| `controls.js`, `view.js` | buttons, keys, the track, the daybook; leaning in, looking around, the whole painting |
| `winter.js` | the made-up winters: when it snows, how much, how deep it lies and how it melts |
| `season.js` | what the date changes: which picture, the weather and the kinds of day to order, how white a spot is, how far the streets are plowed, how many people and in what clothes, tables outside, garlands |
| `wish.js` | takes a wish for another season along when the page opens again |
| `garlands.js`, `snow.js` | December's garlands, going up, lit and coming down; falling snow |
| `cat.js`, `puss.js`, `fur.js` | the library's cat: how she moves, her places on the roof and her habits, and her fur: a few round bones under one soft skin, drawn by the graphics card, with her stripes and white paws worked out from where on her a point is |
| `daybook.js` | the name of an hour, and what is worth seeing on a day |
| `day.js` | where the sun stands, sky color, lamps, haze, and who has a light on, for any minute |
| `shade.js` | the sun's shadows: city and trees (redrawn as the sun moves), people and cars (every frame) |
| `stage.js`, `paint.js` | mix the light, put city, figures, glow and color together, and paint them |
| `styles.js` | three other ways of painting the same light: ink and watercolor, screenprint, gouache |
| `pieces.js`, `pace.js` | which pieces of the picture to load for a view, soft to sharp; how fine and how large to paint so that this computer keeps up: light to begin with, finer once it has shown that it can |
| `streets.js` | lanes, signals (once round in 90 s) and crossings |
| `traffic.js`, `train.js` | cars that keep behind each other and stop at red; the People Mover, every three minutes from seven to midnight |
| `roof.js` | the garage's roof: every 75 seconds somebody fetches a car and drives down the ramp, or comes up and parks; five spaces take turns. In winter everybody drives off before it snows, and comes back when the roof has been cleared |
| `inside.js` | the garage's floors: cars turn in from Gratiot, work their way up floor by floor and take a space on one of them; whoever parks on the roof has come the same way |
| `hours.js` | how full the street is at each hour, and when each shop has its lights on (made up) |
| `spots.js` | doors, corners, and the ways people take |
| `routes.mjs` | finds walkable ways round everything on the ground → `data/routes.json`; from each shop's door to its chairs → `data/ways.json`; from places nobody can see into to the corners and benches where people stop → `data/stops.json`; where to wait at each crossing → `data/waits.json` |
| `kit/page/crowd/`, `crowd.config.mjs` | friends who walk up to talk and people who sit down on a bench, from the SDK; and its check, with this street's doors and days |
| `cast.js`, `diners.js` | who is out: walks, pauses, talk, dogs, crossing lights; guests who come out, sit down, eat and go back in |
| `figures.js` | draws people, dogs, cars and the train, lit by light measured in Blender at the spot where they are |
| `films/`, `card.jpg` | two films made with `film.mjs`, made smaller with ffmpeg; the picture shown when somebody shares a link |
| `data/` | made by `../blender`. Do not edit by hand. `data/stills/` are the finished paintings that hang there until the living one is ready (`start.js`, `glimpse.js`) |

After changing the scene, from `../blender` (each line `blender -b … -P`, see the top of each file):

1. `scene.py -- build summer`
2. `parts.py -- view summer first,sharp,rest 32` (hours: about ten minutes a piece on four processor cores; pieces that are there already are skipped)
3. `pack.py -- parts summer-view 8`, then `4`, `2`, `1` and `looks`
4. `live.py` with `light a`, `light b`, `light w`, `light s0` to `light s5`, `ground`, `shadows`, `track`, `cars`, `deck` and `floors`, and after the light `decklight a` to `decklight s5` for the garage's roof, `node squeeze.mjs` here, and `floorlight a` to `floorlight s5` for the floors inside it; `sky.py` only if the sky model changes
5. copy `build/summer-place.json` to `../live/data/place.json`
6. the other seasons, each from its own `.blend`: `scene.py -- build winter`, `parts.py -- view winter first,sharp,rest`, `pack.py -- parts winter-view 8` and so on, `live.py -- light a winter` to `light s5 winter`, `decklight` and `floorlight` the same way, with `node squeeze.mjs` after each, `live.py -- shadows winter`, then `python plow.py`. Winter without snow is a scene of its own, `scene.py -- build bare`, but only its colors are rendered: `parts.py -- look view summer`, `look view bare` and, in the winter scene, `look view winter`; `parts.py -- vary view bare first,sharp,rest summer 32 k`, `parts.py -- view bare 1-0-0`, then `pack.py -- colors`. Spring and autumn differ only where something grows or falls: `parts.py -- look view summer`, `look view autumn`, then `parts.py -- vary view autumn first,sharp,rest summer`, `pack.py -- parts autumn-view 8 summer-view` and so on, `live.py -- shadows autumn`
7. here: `node routes.mjs`, `node squeeze.mjs`, `node stills.mjs` for the paintings shown first, then the tests and checks

The brush, three.js and the letters keep their own licences beside them: `LICENSE-open-all-night.txt`, `vendor/THREE-LICENSE.txt`, `fonts/`. Map data needs its OpenStreetMap credit on the page; it is at the end of the daybook.
