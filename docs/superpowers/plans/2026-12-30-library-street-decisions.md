# Library Street, live: decisions made on the way

What the plans for the moving summer view and for the other seasons left open or got wrong, and what was decided. In the order it came up.

## The moving view in summer

| Decision | Why | If it was wrong |
|---|---|---|
| Start without a separate plan review | "Start the moving view" was the go-ahead | some rework of the plan's choices |
| No signal stops Farmer Street | the scene has none facing it and I found no photograph of one; its cars still wait their turn | one more mast to add |
| Far trees that seemed to stand in roadways are the ones in Broadway's middle strip; they stay, and nothing drives on Broadway | – | an empty far street |
| The mast under the train's beam moved 3 m to (-47, 74) | it stood right under the track | small |
| A shop's own bulbs (Mootz's marquee, Vicente's string) count as signs, so they go dark at closing | – | none seen |
| Level 1 and the lower half of level 2 are made by shrinking the sharper pieces, so only bounced sun is rendered whole | same picture, less work | none, one command renders them |
| Rendering here takes about 3 minutes a piece, so the sharp strip and the skyline (level 4, second row) are rendered here too; the top row of level 4 is sky and far skyline and stays at level 2 | – | four more pieces to render |
| Food, glasses and candles moved from the tables to the people | or they would stand on empty tables at night | none |
| Packing uses the program cwebp when it is installed and Pillow when not | cwebp keeps small colored things crisper | none, both are tested |
| The day color recipe uses the stronger film contrast our finished noon pictures use, not Capitol Park's | so the live noon matches the approved one | one word to change |
| Only squeezed .gz number files are kept and served, with no fallback for browsers that cannot unpack them | every current browser can | a page that stays dark in browsers from before 2023 |
| Rain and snow code is left out of stage.js until those seasons come | nothing here could test it | it is copied back later |
| The shops' light hours are made up | I found no hours I could trust for all of them | a few numbers in hours.js |
| The page says "A day in June" and not today's date, since the light is always that of 20 June for now | – | one line of text |
| Soft pieces that sharper ones cover completely are not drawn | saves work, same picture | none, tested |
| The light at street level was written in another order than the page reads it (copied from Capitol Park, which has the same mistake: its people are lit by the light of other spots); ours is fixed and tested, Capitol Park is left alone | – | none here; Capitol Park keeps its small mistake until somebody fixes it |
| The lights go round in 90 seconds, first Grand River and Gratiot, then Library Street, then nobody drives and people cross every way | the only way for turning cars never to meet a green crossing | longer waits than at the real corner |
| Farmer's northbound cars all take the slip road onto Library, and southbound ones come round the island from Library Street; nothing comes out of Farmer Street from the far side of Grand River | so nobody meets anybody without a light | a turn or two is missing |
| The inside of every building is closed off in the ground map | the scene has no back walls, so the shortest way ran through the shops and the garage | somebody could not be shown walking inside a lobby |
| Food and candles appear about twelve seconds after a guest sits, with nobody carrying them | waiters belong to the stories, a later plan | leaning in on a table at that moment shows a plate fade in |
| People reach the lawn only from the library's side | Farmer Street has no crossing there | the lawn is quieter than it could be |
| The whole-branch review runs while the last sharp pictures are still rendering, on 9e7e09e | the code is complete and only pictures, their tuning and the film are left | a late color change is not seen by the reviewer |
| The day check looks at the light with a smaller shadow map (1024) | four times quicker here, same light | none for visitors |
| The film is drawn 30 pictures a second and joined by ffmpeg, not in the browser | simpler, and ffmpeg is here | one more program to install for whoever films |
| The live picture was made about a third of a stop brighter and its distance hazier | measured against the approved noon and dusk stills it was 17 of 255 too dark | two rows of numbers in day.js |
| The street shows first and the people come after, driving and walking in if they are more than 2.5 seconds late | that keeps the first picture under 12 MB | on a slow line the street is empty for some seconds |
| A train that would start before seven or still be under way at midnight does not run, so in "Watch a day" only one or two pass | trains keep life's own pace there, like people and cars | fewer trains in that minute and a half |
| How light, colors and signs look, and data/first, film and preview (set aside by the reviewer) | I check them myself by eye once the sharp pieces are in | only my eye has seen them |
| Real speed on graphics chips and phones (set aside) | cannot be measured here; the page lowers its own quality when frames come late | a rougher picture than the device could show |
| Little groups that stand talking fade in and out over 3 seconds (set aside) | kept as in Capitol Park; they change a few times an hour | somebody leaning in sees two people fade |
| At 2 am when the clocks change a few cars or walkers may switch, leaves and brush start over every two hours, haze steps by up to 1.7 of 255 (set aside) | nobody will notice | one odd frame |
| With reduced motion the page opens on a still minute and moves if Live is pressed; turning the setting on while the page is open counts from the next visit (set aside) | the visitor asked for it | one reload |
| The picture files are committed now and once more when the sharp ones are done, not only once | so nothing sits unsaved for hours | about 10 MB of soft pictures stay in the history |
| The preview page went up once before the sharpest pieces were done, to be updated when they are | so it can be looked at hours earlier | the closest looks are a little soft until then |
| The sharp pieces were rendered with 16 samples instead of 32 | halves the time, the denoiser and brush hide the difference | re-render them one by one |
| Two signs changed after the look was approved: GUCCI from gold to dark bronze letters and the corner shop's OPEN to a deeper red panel | neither could be read after dark | two color values and a few minutes of patching (parts.py patch) |
| The film's second scene follows the People Mover before leaning in to 1274's crossing, and the scenes are 11, 9 and 9 s long | the plan's day scene is too fast for trains to run, and the train is asked for by name | a line in film.json |

Known and left as it is:

- Once or twice a day a car stops on the same spot as another in lane c, for 11 to 38 s (traffic.js: cars only look out for cars of their own round)
- In "Watch a day" up to 13 cars appear or vanish together, 23 times in 90 s (traffic.js, as in Capitol Park)
- Two strangers still pass through each other for a few seconds now and then, mostly by the patios, when both stop at the same bend

## Winter, spring and autumn

| Decision | Why | If it was wrong |
|---|---|---|
| Went ahead without waiting for the plan to be read | "Keep going, then start on the other seasons" | redirect at any task |
| Rain gets its own plan | it needs a second set of light for summer and autumn, and the request names seasons | one more plan |
| Autumn and spring borrow summer pictures and render only what differs | about 1 h a season instead of 4.5 | render whole, one command |
| Garlands live in their own file blender/garlands.py, as points only; the page draws them | they have to go up, light up and come down, which a rendered garland cannot | a mesh would have to be built and rendered for December |
| Fallen leaves (autumn) and petals (spring) lie on the ground | bare paving under blossoming trees looked wrong; changes the approved autumn picture a little | drop one call in street.py and render again |
| The lawn is tinted per season (spring 1.35/1.3/1.1, autumn 1.25/1.02/.9) and flower boxes hold evergreens in winter | first spring try was neon green | two numbers in scene.py |
| The hour the clocks lose or gain is spread over the night (midnight to five), so light never steps back | nobody can see it | none |
| A season whose pictures cannot be had shows a day in June and says "A day in June", as the page did before | the date would be false over a summer street | people who expect winter see summer until the pictures are there |
| A wish for another season reloads the page (same address) and travels in sessionStorage, else in window.name; it also works from the address (?season=, ?date=, ?at=, ?sky=) | a reload frees all graphics memory, swapping in place would need twice as much on phones | a second or two of the blurred glimpse at each change |
| Autumn and spring differ from summer in 22 and 21 % of the picture (trees, what lies on the ground, far treetops); all four seasons get their soft pieces first, then the sharp ones, then the background | so every season can be shown early | the sharp winter street comes about two hours later than in the plan's order |
| Only winter gets its own street-level light and walls; autumn and spring borrow summer's and keep only their trees | a leafier or barer tree changes light on people very little | people under the lawn's trees are a touch too dark in spring |
| No garlands on 1274's Grand River side nor on the three lamps behind the library | nobody can see them from the terrace | they would be missing if the close view ever looks from there |
| Garlands along the garage hang on the ledge above the shops, not under it | under it they covered the shop names | none |
| Pressing the season it is now goes back to live; other seasons open on 28 Dec, 5 May, 20 Jun or 18 Oct of this year at the hour shown | one press, no date picker | someone wanting an exact date has to use the address |
| The film tool can change season between scenes | needed for the four-season film | none |
| Snow as a flat white patch, and whether seasons match the approved stills | judged in Task 7 with the real pictures | none |
| Snow lies on the ground all winter, also on days without snowfall | one picture per season | a bare January day cannot be shown |
| A leaned-in view and an open daybook are lost when the season changes at midnight | once a season | somebody looking at that very minute has to lean in again |
| "Try again" on an error forgets the season asked for and lands on live | live is the safe place | one more press |
| Offices are lit on weekends as on weekdays | older than this plan, nobody can tell the day from the picture | a Sunday evening looks a bit busy |
| Under snow the light of dusk is 2.4 times that of a clear one, and the far town disappears at half the distance | measured against the approved snow picture (was 17 of 255 away, now 8) | a few numbers in day.js |
| A sun 30 degrees high is plain daylight, no longer half golden | October at 11:00 was too warm and dark beside the approved picture (12.5, now 9.5 of 255); summer's mornings before 9 and evenings around 18:00 are a little clearer too | a few numbers in day.js |
| A piece of the picture is one file with its six pictures one after another, instead of six files | the preview page holds 512 files at most and four seasons at their sharpest need about 750; also a sixth of the requests on the web | pack.py, stage.js and the packed files all changed, older copies of the page cannot read the new pieces |
| Snow seen from afar | flakes up to twice their true size in the whole view, the smallest left out, and at night the haze in falling snow is as bright as the sky, so the town ends without a line; both to match the approved snow picture | two numbers in snow.js and day.js |
| The skyline pieces of the three seasons are rendered with 16 samples like the sharp ones, not 32 | hazy, painted over and lifted by the noise filter, and it saves most of an hour | render 'rest' again at 32 (about 1.5 hours) |

Known and left as it is:

- The blurred glimpse while loading can show day before a dusk painting for up to an hour or so on evenings in March, September and November
- In the fallback to June, "Watch a day" starts by December's sunrise
- The fallback to June loads about 4.6 MB of winter's shadows for nothing
- `dateLabel` builds its formatter on every frame (.05 ms)
- `parts.redo` uses one patch.exr for all seasons, so two varied renders must not run at the same time in one folder

## The swap (30 December 2026)

- The swap comes before the other painting styles and before music and sound, which the design had first. The owner asked for it.
- The first version is kept in `first/`, still built, tested and published at `/library-street/first/`. The design had a tag instead; tags could not be pushed from where this was built. The last commit it was published from is `0afbab4`.
- A link saved in the first version opens the new painting at its date and hour, with its snow or clear sky, and paused if it was saved paused. Seed, tour, rain and style are ignored.

## Three more styles, to try (30 December 2026)

- Ink and watercolor, screenprint and gouache, all made in the browser from the same light, so every hour, season and passer-by works in each. Oil stays the default and is unchanged. All of them are public; which ones stay is decided over time.
- They share four steps (`live/styles.js`): tone the scene, melt it into flat shapes (smaller ones near people and signs), draw lines from brightness and distance, then paper, ink or paint on top. Paper and dots are fixed to the canvas, so they keep still while people walk.
- The screenprint has eight inks by day and eight by night. Snow on the ground is bare paper.
- `check.mjs detail` uses a lower bar for these styles (.68, .60 and .70 against .80 for oil). They leave detail out on purpose; the bars were set after looking at the pictures. The gym's dark ribbed front loses the most.
- Time per frame measured here, in software: within a fifth of oil. Not measured on a real graphics card or phone.

## Winter streets and moving cars (30 December 2026)

- The owner saw the paint flicker around cars, worst on snow. Cause: a broad stroke takes its color from an area larger than itself, so it turned dark when a car came near; on plain snow nothing finer covered it. Now the street is painted without anybody on it, and what moves is laid over it. `check.mjs halo` measures it: in winter 9.8 % as much paint disturbed as cars and people cover before, 0.0 to 0.1 % after.
- It holds in all seasons, not only in winter. The three flat styles have no broad strokes and are unchanged.
- The streets are plowed in the browser instead of rendering winter again, which would take hours and give only one state. The light on the ground was measured on a white street, so it is a little too bright on dark asphalt; what shop windows throw on the ground is scaled down by hand.
- How fast the streets clear is made up: two tracks under falling snow, everything but the banks after six hours. Cars do not slow down in snow.
- One frame costs less than before (2.4 against 2.9 s here, in software), because the glow round the lamps is now worked out once at half the size. Not measured on a real graphics card or phone.
- `check.mjs detail` in winter at 13:36 falls below its bar at the gym in ink, print and gouache (print also at 1274's brick side). It did before this change as well; the bars were set on summer. Left as it is.

## The garage's roof (30 December 2026)

- The owner asked for people coming to their cars on the roof and leaving, and to keep it simple. Every 75 seconds one thing happens: a car leaves, or one arrives. Five spaces near the mural that are empty in the picture take turns, so the parked cars that are part of the picture stay as they are.
- Everything follows from the clock, so any moment can be drawn on its own. Fewer cars come at night, by the same made-up hours as the street.
- People use the door in the mural. Cars follow the painted arrows and go down the ramp at the back, where the picture hides them. Whether the real ramp is there is not known; it is where the scene has it.
- The light on the roof is measured in Blender like the street's, and kept in the cells of the light map that lie inside the building, which nobody on the street uses. So there is no extra file to load but `roof.json` (2 KB).
- Cars that come and go carry no snow in winter, as they come from the covered floors. The cars that always stand there do.

## A calmer sky when the view moves (30 December 2026)

- The owner saw the sky's paint flicker in falling snow when moving a lot, and asked to tone it down a little. Two causes, both measured with the new `check.mjs slide`:
  - Broad strokes read which way to lie at a single dot. Those directions go round in a circle, so where the sky drifts from just above level to just below it, blending gave "upright", and strokes along the pale skyline swung round with every small shift. They now average the direction over the ground they cover. Jumps while dragging: 6.5% to 2.6%.
  - Zooming in, the whole sky was repainted with the next smaller strokes within three or four pictures, once per doubling. In the sky the smaller strokes now come in over the whole way. Jumps while zooming: 15.5% to 4.1%.
- It holds in every season. The averaged direction also applies to broad strokes on walls and roofs, where it is hardly visible; the slower hand-over is for the sky alone. The other three styles are untouched.

### The strokes came back (30 December 2026)

- The owner found that first version bland, and was right: while the smaller strokes faded in slowly, only half see-through paint was left. The check had looked at two thirds of a doubling and only at flicker, so it saw neither that nor all of the jumping.
- Measured over one whole doubling of zoom, in falling snow. "Strength" is how much light and dark there is within small patches of sky:

| | sky that jumps per step | worst step | strength, mean | strength, weakest |
|---|---|---|---|---|
| before (`f103d43`) | 10.3% | 43% | 7.9 | 3.7 |
| first calmer sky (`8ccfdeb`) | 5.6% | 26% | 7.2 | 4.2 |
| now | 6.5% | 14% | 8.7 | 8.0 |

- What changed: broad strokes stay solid under the sky until well after the next ones have covered them; the smaller strokes come one after another instead of all together; and a stroke that is still thin has a stronger color.
- Calmer still was possible (2.0% per step), with softer strokes. The owner asked for a little less flicker, not less paint, so the bolder one was kept.
- At some zooms the edges of the strokes are up to a quarter softer than before, at others up to 70% crisper; on average slightly crisper.
- Measured in turns with the version before, a frame of the shops takes about 7% longer in software (2.13 s against 1.98 s at 960 by 540). Not measured on a real graphics card or phone.
- `check.mjs slide` now follows a whole doubling and fails for washed-out strokes too. Both older versions fail it.

## The garage, inside and in the snow (30 December 2026)

- The owner asked for nobody to park on the roof when it snows, and for cars that are seen driving in and working their way up to one of the floors.
- The roof in winter: the picture was rendered again without the cars up there, but for four that nobody has dug out (two on the front roof, two on the back one). Fourteen others are live while it is dry. When the sky turns grey, a good hour before the first flakes, they are fetched one after another, one every two and a half minutes; nobody is up there while it snows. Two and a half hours after the last flakes the roof has been cleared, and they come back in the same order; if that would be at night, at half past six. All of these times are made up. The back roof has no live cars, so in winter it stays closed but for its two.
- With the sky set to "Snow" the roof is always empty, with "Clear" always full. When the day runs fast, cars whose turn is skipped are simply gone or there.
- Inside: about every three minutes one of the cars on Gratiot turns in at the garage's side, where the glass stair hides the door, and the same car then passes along each floor behind the windows, out of sight on the ramps in between, up to the floor where it parks. Ten spaces that can be seen from the terrace take turns, six in the front wing and four in the red one, on floors 1 to 8. A car stays about eighteen minutes and leaves the way it came. While the roof is shut by snow its visitors look for a space inside too, and somebody turns in every minute and a half; five more spaces are kept for them, and those cars stay about nine minutes. Whoever arrives on the roof has been seen on all eight floors first, a good 25 seconds a floor.
- For that the scene got a way to drive: the right half of every floor behind the front windows has no parking any more, but arrows on the floor; the red wing's inside wall ends a little earlier, so that cars can turn round its end. Whether the real ramps run like this is not known.
- Not shown: people inside, and cars leaving the garage for the street.
- Headlights are on inside by day too, as the floors are dark then. The light on them was measured in Blender, a spot every 1.25 m, and lies in the light map under the Hudson's block, where nobody walks. The one new file is `inside.json` (5 KB).
- Two things came to light when sixty moments with cars inside were compared with the same moments without them. The cars' shadows and headlight beams also fell on the outside of the wall, at the height of their floor; they now end at the front edge of the floors. And a car on the top floor could be seen as a row of dark dots through the finger-wide gap below the roof's wall, which the picture has painted over; cars inside are now left out wherever there is wall both just above and just below. After that, nothing changed outside the openings.
- The film showed a car climb six floors and then park behind brick. Of the spaces kept for snowy days five were out of sight, or all but: they had been picked because the picture shows nobody there, not because one can look in. All spaces at the front were then measured against the windows, the red wing's in pictures, and the hidden ones replaced; a test now asks that more than a third of a car shows. Three of the new ones have a column at their right shoulder, so a car keeps left of that and then moves over. Cars at the front also turn deeper inside than before, where nobody can see it, so that no nose swings into a column.
- "Leaving the garage" in the sound menu goes to the roof as before. While snow keeps the roof empty it goes to the next car that backs out of a space behind the front windows instead. There is no sound for that yet; the door and engine sounds belong to the roof.

## A winter like Detroit's (31 December 2026)

- The owner asked how often it snows, because it should not snow, or lie white, every day of the winter: that is not how it is any more. Until then the painting had snowfall on 68 % of its winter days and white ground on all of them.
- The yardstick is NOAA's daily record of the city's airport (USW00094847), 1 December to 15 March, the ten winters from 2016 to 2026. The made-up weather was tuned until twenty of its winters came out the same; `tests/season.test.mjs` holds it there:

| | airport | painting |
|---|---|---|
| days on which snow falls | 27 % | 27 % |
| days with an inch or more of new snow | 9.5 % | 9.3 % |
| no snow on the ground | 52 % | 49 % |
| less than an inch | 11 % | 14 % |
| an inch or more | 38 % | 37 % |
| new snow in a winter | 33 in | 33 in |
| longest usual stretch of cover (median) | 4 days | 6 days |

- It is not the real weather: the same date always looks the same, but what falls on it is made up. A real forecast would need a service to ask on every visit.
- Winter got a second picture, without snow: tan grass, brown shrubs, bare trees, the same shapes to the pixel. Only its colors were rendered and packed (about ten megabytes), because its light can be had from the snowy picture: a small map says how much of it is left when no snow throws it back.
- The page mixes the two for every pixel, by how deep the snow was, how much has gone, and how long snow holds at that spot. So there are as many states as one likes: a dusting that catches on grass and roofs only, the morning after, streets opening up, a bank along the curb that is the last to go.
- The daybook has a button for each kind of day, whatever the date: as it comes, bare and sunny, bare and gray, a dusting, snowing, the day after, melting. "Clear" in old links still works and is now bare; before, it was a sunny day with white ground, which is "the day after" now.
- The garage's roof follows: full on bare days, empty from a good hour before the first flakes until it has been cleared.
- Steps in the sound crunch only while snow lies on the walks.
- Not done: rain in winter (one day in eight in Detroit), ice, dirty old snow.
