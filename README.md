# Library Street

**[Watch Library Street](https://dills122.github.io/library-street/)**

[![Library Street after sunset, from the roof terrace](pictures/summer-dusk.jpg)](https://dills122.github.io/library-street/)

A living painting of Library Street in downtown Detroit, in the way of [Capitol Park, Detroit](https://github.com/dills122/capitol-park-detroit): a wide view north from the Hudson's roof terrace, modelled as code in Blender and painted live in the browser. It follows Detroit's clock and date through all four seasons. The sun crosses the storefronts, traffic stops at the signals, the People Mover comes by every three minutes, and people walk, cross and sit down to eat. Lean in on any shop. Everybody in it is made up, and so are the shops' hours.

| | |
|---|---|
| ![Snow at dusk](pictures/snow-at-dusk.jpg) | ![A spring morning](pictures/spring-morning.jpg) |
| ![A summer afternoon](pictures/summer-afternoon.jpg) | ![An autumn morning](pictures/autumn-morning.jpg) |

![Leaning in on the shops at dusk](pictures/shops-at-dusk.jpg)

Two films without sound: [a summer day](https://dills122.github.io/library-street/films/summer.mp4) (0:59) and [the four seasons](https://dills122.github.io/library-street/films/four-seasons.mp4) (0:42).

To run it here, with Node 22.12 or newer and nothing to install:

```sh
node live/serve.mjs 4330
```

Then open <http://127.0.0.1:4330>.

| Folder | |
|---|---|
| [`live/`](live/README.md) | the page, its pictures of light, its checks and films |
| [`blender/`](blender/README.md) | the block as code, and what is real, estimated or invented |
| [`first/`](first/README.md) | the first version, as it was public until 30 December 2026 |
| [`docs/superpowers/`](docs/superpowers) | the design, the plans, and [every decision made on the way](docs/superpowers/plans/2026-12-30-library-street-decisions.md) |

Tap the speaker and open its arrow for [**Listen at…**](SOUND.md). Follow the People Mover from the roof or hear a car pull away from the curb in the first edition. Both use the same sound player.

Rain and small stories with people you can follow are still to come. Use the palette button or press S to choose oil, ink and watercolor, screenprint or gouache. Outlines, streets and rails are from [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, ODbL.

## The first version

[The first Library Street](https://dills122.github.io/library-street/first/) looked across the copper roof at the white and green corner of 1274 Library, and has music, rain and three painting styles of its own. It is kept in [`first/`](first/README.md) and still runs. A link saved in it opens this painting at the same date and hour. To see that moment in the old picture, put `first/` before the `#`.

## Changing it

`npm run check` tests both versions. `npm run site` puts together what the Pages workflow publishes, in `dist/`. Nothing goes public until it is on `main`.
