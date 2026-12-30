# Library Street

[Watch Library Street](https://dills122.github.io/library-street/)

A living painting of Detroit, seen from an imagined perch on Hudson’s Tower. Across the copper roof is the white and green corner of 1274 Library. Watch for the lamp in the window just right of the door.

The page above shows the first version of this painting. The rebuilt one, below, is complete in this repository and not published yet.

## The rebuilt painting

[![Library Street after sunset, from the roof terrace](pictures/summer-dusk.jpg)](live/README.md)

The same street in the way of [Capitol Park, Detroit](https://github.com/dills122/capitol-park-detroit): a wide view north from the Hudson's roof terrace, modelled as code in Blender and painted live in the browser. It follows Detroit's clock and date through all four seasons. The sun crosses the storefronts, traffic stops at the signals, the People Mover comes by every three minutes, and people walk, cross and sit down to eat. Lean in on any shop. Everybody in it is made up, and so are the shops' hours.

| | |
|---|---|
| ![Snow at dusk](pictures/snow-at-dusk.jpg) | ![A spring morning](pictures/spring-morning.jpg) |
| ![A summer afternoon](pictures/summer-afternoon.jpg) | ![An autumn morning](pictures/autumn-morning.jpg) |

![Leaning in on the shops at dusk](pictures/shops-at-dusk.jpg)

Two films without sound: [a summer day](live/films/summer.mp4) (0:59) and [the four seasons](live/films/four-seasons.mp4) (0:42).

To see it, with Node 22.12 or newer and nothing to install:

```sh
node live/serve.mjs 4330
```

Then open <http://127.0.0.1:4330>.

| Folder | |
|---|---|
| [`live/`](live/README.md) | the page, its pictures of light, its checks and films |
| [`blender/`](blender/README.md) | the block as code, and what is real, estimated or invented |
| [`docs/superpowers/`](docs/superpowers) | the design, the plans, and [every decision made on the way](docs/superpowers/plans/2026-12-30-library-street-decisions.md) |

Still to come: rain, sound and music, small stories with people you can follow, and other painting styles. Outlines, streets and rails are from [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, ODbL.

Everything from here on is about the first version, the one that is published.

## Leave it running

Open the [live painting](https://dills122.github.io/library-street/) or open `index.html` locally beside the scripts and assets. The painting works offline. It uses the Detroit clock on your device. Weather and street activity are simulated.

With no saved moment in the address, the painting follows Detroit local time. The first seed is 1274. Choose the sliders to enter another seed or shuffle, then apply it. The browser remembers the seed when local storage is available. The date, seed and clock determine the scene, so you can return after closing the window without leaving a process running.

The painting fills the browser window and keeps its original proportions. Drag to see the edges on a narrow or panoramic screen. Press **F** or use the picture icon to switch between the entire composition and the window-filling view. The adjacent fullscreen button hides the browser controls on supported devices.

The controls fade after a few seconds. Move the pointer, tap the painting or press Tab to bring them back. Click the artwork while the controls are visible or press H to keep them hidden until you click or press H again. Space pauses playback. With reduced motion enabled, playback starts paused.

## Listen from the tower

Each visit starts muted. Select the speaker beside playback speed to listen. The small arrow opens the mixer, where you can skip a piece or adjust **Music** (30%) and **Street** (33%) separately. The browser remembers your levels when storage is available. Hide the controls to keep listening. Switching tabs fades the sound out until you return.

The starting piece follows the hour on the painting. **Copper Roof** opens the day with guitar and keys, **The Last Window** brings in brushes and horn at 4 pm, and **Glass & Steel** takes over at 10 pm with soft synth chords. The three rotate with stretches of street sound between them. Music keeps its pace through the tour, pauses in the action and changes in playback speed.

Cars move across the stereo field. Rain changes the sound of tires, snow softens the block and voices follow the patio tables and passersby. Listen for doors, footsteps and an occasional elevated train. The instrumentals and ambient recordings are original, generated with Sound for this imagined view of Detroit. Web Audio mixes them with synthesized effects offline.

## Choose a painting style

Use the round color swatch in the top bar to switch styles. Pause first to compare the same instant, or leave the street running. The choice stays in this browser when local storage is available, separately from the seed.

- **Afterglow** starts with 18% pastel in daylight and reaches 60% after dark. It follows the same seasonal sunrise and sunset as the street. This is the default.
- **Gouache** keeps the warm, broken brushstrokes all day.
- **Soft Pastel** keeps the chalk texture and violet shadows all day.

All three follow the same people, weather and calendar. WebGL 2 adds the full brushwork. A simpler canvas treatment with paper grain and color washes takes over if WebGL is unavailable.

## A few places to start

- **Daybook (D)** opens six visits for the date you are watching. Look for the night watch, a dog scattering pigeons by the park bench, the green-coated courier at 1274, the walk home, the final office window and a cat settling under a shop lamp. The list is drawn from the same schedule that runs the street. A visit can start a few seconds into an event to put the action in view. The cat is one continuous visitor through midnight.
- **Now (N)** returns to the current Detroit time and seeded weather. The screen says Live while it follows the clock. A sleeping or hidden tab rejoins the current moment. The clock uses Detroit civil dates, so during the autumn time change the repeated local hour has the same events. The spring clock change skips the missing hour.
- **Calendar (Y)** includes a date picker, four seasonal stops, opening the patio and switching on the garlands. The two detailed scenes use clear and snowy weather respectively. Use the date arrows to move one day and the keyboard arrows to move ten seconds.
- **Library Street Through the Seasons** shows four seasons in one continuous 72-second evening. Watch the trees bloom, the patio open and the holiday lights return. The calendar runs from December 15 to the following December 15 while people and traffic move at their usual pace. **Stay here** loads the seeded activity for the date shown. **Exit tour** returns to the previous view.
- **Save this moment** in the sliders menu pauses the painting and stores the date, seed, weather, style and playback position in the address. Bookmark it to revisit. Shared styles (`style=afterglow`, `style=gouache` or `style=soft-pastel` in the URL fragment) apply to that visit. Older bookmarks use your own preference. A bookmarked local file needs to stay in the same location.

## The curb outside the restaurant

Try [a winter evening at the curb](https://dills122.github.io/library-street/#at=3432352&seed=1274). A gold coupe pulls out after about four seconds and a small blue car takes the space near the 57-second mark. Five spaces run on different parking schedules. The middle one has a short stay of about four minutes. The others typically last 15 to 25 minutes. Fewer cars stay overnight.

Leftbound and parked vehicles use the painted collection. The near lane uses curved projected body panels with fixed brush texture, changing reflections, rolling wheels and gentle suspension movement. The angle changes as each car passes. All turns use the existing signal cycle. Cars in the garage remain part of the painting.

## The calendar

Six paintings cover snow, thaw, blossom, green leaves, peak color and bare autumn. Each seed chooses dates within bounded windows. Seven gradual transitions per year use the same calendar in real time, while seeking and during the seasonal tour. The image does not depend on how long the browser has been open. A spatial mask changes each patch of the painting at a different point, with different timing for the roof, park and sidewalks. The camera stays fixed. Away from snow the upper masonry comes from the original painting. There can be slight changes to brushwork as the backgrounds mix.

The restaurant has three independent tables. A lunch or dinner visit uses a stable arrival, order time and length. Open tables move indoors in wet weather. Individual patio umbrellas rise in sequence, with seeded opening time and direction. Holiday greenery appears in stages after the fourth Thursday in November and comes down over several days in early January. Switching the lights each evening is a separate event. Daylight uses monthly art direction and weather varies gradually across half-hour intervals. The piece uses illustrative seasonal snow cover, independent of measured snowfall.

## After dark

Five storefronts dim individually over six to ten seconds. Their hours vary with the seed and date. The restaurant waits until after service and the lamp above the cat at 1274 stays warm. Each closing carries through midnight to a two-minute fade up the next morning. The watchman carries a small pool of light across the pavement on three nightly rounds.

## A local night study

Run `node tools/night-study.mjs` from the repository root, then open `Night-Study.html` in a browser. This separate viewer runs offline with seed 1274. It uses the same renderer and schedule as the live painting. It leaves your saved seed alone.

Pick winter, summer or a date of your own. The slider covers 4 pm through 9 am the next morning in Detroit. Choose **Last light**, then **Play** to watch the final office close. **Entry** and **Exit** find a real six-second visit at the selected entrance and zoom in. Choose ¼× to slow down or use the tenths-of-a-second buttons. With reduced motion, press **Play** to start a visit. Use **Full view** to pull back, **Save PNG** to keep the current framing, or **Open moment online** to revisit the instant in the full painting.

Use **Shop lights** to replay a closing from two seconds before the lights start to fade. The menu follows the schedule for the selected evening.

## Development

Use Node.js 22.12 or newer. The Pages workflow tests both versions of the street and builds one self-contained file from the first, `Library-Street.html`. Only that file is published.

```sh
npm ci
npm run check
```

The tests import [Ordinary Hours](https://www.npmjs.com/package/ordinary-hours) from npm. To keep `index.html` usable offline without installing anything, the browser script and license are also checked into `assets/`. After updating the exact dependency, run `npm run sync:engine` and commit both files with the lockfile. The checks compare them byte for byte with the installed package.

- calendar.js holds annual windows and continuously varying amounts. world.js schedules traffic, passing figures, service and host appearances through the bundled Ordinary Hours 1.0.0-rc.1 browser runtime.
- architecture.js aligns rooflines and upper windows with the storefronts and maps the original walking schedules to six entrances. architecture.test.cjs checks the alignment, turns, pair spacing at the door and repeatability in both directions.
- finish.js applies the selected style after the street and weather are drawn. A brush map built once from the buildings keeps the marks steady during motion. finish.test.cjs checks style selection and the blend through sunrise and sunset.
- sound.js reads the current frame and mixes the sounds in assets/soundbank.js. listen.js handles the mixer and starts decoding only when the speaker is pressed. sound.test.cjs checks the mix against simulated traffic, weather and the calendar.
- scenery.js composites registered backgrounds. patio.js draws diners, canopies, garlands and reflections. detroit.js handles the offices, traffic and sidewalk. vehicles.js draws the painted leftbound and parked cars. road.js handles the near lane projection and travel. motor.js draws original three-dimensional vehicle bodies, wheels, lights and shadows with projected Canvas paths. routines.js draws the residents, animals, light and rooftop air. brush.js supplies drawing tools. app.js handles time, ambient light and interaction.
- ART.md contains the architectural references and art notes. The engine and Cormorant licenses are in assets and in the standalone HTML.
- test.cjs checks five years of daily boundaries across four seeds, daily restaurant activity for one year per seed, replay, traffic and the passage of street time through the accelerated calendar. parking.test.cjs checks spacing, signal timing, motion, the opening scene and replay across four seeds. road.test.cjs checks tire contact, perspective, acceleration, clearance, signal timing and repeatability in the near lane. daybook.test.cjs tests every featured visit over a year per seed and overnight continuity.

The green trim, white piers and four Library Street arches use the revised 1274 painting. The building layout is an artistic approximation.
