# Listening on Library Street

Start with the speaker. The adjacent arrow opens the mix. Both views start at **30% Music** and **20% Street**. Pull Music down to hear the block alone. **Balance the street** trims cars, voices and weather. The initial 100% on those three controls means their original balance. Every visit starts silent. Muting or hiding the page fades and suspends the audio context.

Each view remembers the sliders you change. Earlier copies saved the 33% Street default even if you only changed Music. That old value now starts at 20%. Other saved levels are kept, and you can still choose 33% explicitly.

## Shared controls

The header, clock, sound panel and zoom controls come from the Living Painting Kit. `live/kit/overlay.json` pins the shared script and stylesheet. The terrace loads the controls directly. The original view inlines them from the same directory during its build. Its calendar, playback speed and scene notes are local extensions.

Both views inherit the starting volumes from the SDK overlay. From an up-to-date kit checkout, check the controls and sound together with `node tool/check-paintings.mjs /path/to/library-street/live/kit`. To update the controls, run `node tool/copy-overlay.mjs copy /path/to/library-street/live/kit`. After a sound update, regenerate the tower player with `node tools/sound.mjs --sync` from `first/`. Run `npm run check` at the painting root before publishing.

## From the tower

Open first/Library-Street.html, or first/index.html with its scripts and assets. Try **Listen at…** in the mixer.

| Moment | Listen for |
| --- | --- |
| August, tables outside | Zoom toward the red umbrellas. The conversation and cutlery follow occupied tables. Switch from **Follow zoom** to **Fixed window** to hear the difference. |
| September, evening rush and rush in rain | The same clock and seed. The rain clears the tables, the sill gets louder and wet tires cut through. |
| December, pulling away | A real departure from the chosen seed. A door closes, the engine turns over and the car leaves its bay. |
| March, night watch | A short walk past the storefronts and long gaps between cars. |

The near lane uses the painting's road projection. The far lane uses the braking and acceleration curve at the light. A stopped car starts no pass. A quiet train beyond the crop is placed on a repeating three-minute schedule. The time-lapse modes sample traffic at normal audio speed and leave out short gestures. **Live Detroit time** restores the local clock and simulated weather.

## From the roof terrace

Run `node live/serve.mjs 4330` and open [the local preview](http://127.0.0.1:4330/?season=summer&at=12.5). Press M or use the speaker, then open its arrow. **The People Mover** brings the view to the track three seconds before the next crossing. Both cars make one sound. End service comes from the train simulation. **Lunch on the patios** uses the actual occupied seats. The daybook can also move the view to a specific shop.

**Leaving the garage** takes you to the mural at 5:30 pm. Turn Music down for a moment. Watch the driver walk to the car, then listen for the door and ignition just before it backs out. **Follow zoom** brings those quiet details forward. **Fixed window** restores the rest of the block. Arrivals use the stopping time of the car in the picture. Parked cars add no traffic, and people on the roof can make footsteps without creating a street crowd.

The rooftop view has seasonal daylight and winter snow. Tire sound stays softer while the road is covered and recovers as the lanes clear, even after the snow stops. There is no rain cycle yet. Changing seasons reloads the scene and the speaker needs a fresh tap. The clock that moves the people and wheels keeps its natural pace during Watch a day.

## Listening design

With three passersby or fewer, the sidewalk crowd fades away. Listen for a single set of steps. A murmur builds before the fuller crowd comes in. The patio has its own count of seated guests, so an occupied café can still sound lively beside a quiet street. Moving vehicles set the level of each new pass. If a car stops, its sound falls away while the next lane carries on. **Follow zoom** counts activity inside the frame, easing people in at the edges. **Fixed window** listens to the whole painting.

Short stereo reflections from the shopfronts return only the exterior sound. A gentle focus change favors what the viewer leans toward. Music keeps its original stereo image and tempo. A sustained change of mood can fade to a different instrumental. Short showers can pass without interrupting a piece. Between tracks the street plays alone. The mix uses recordings made elsewhere to interpret Detroit.

## Sources and maintenance

* The three original pieces *Copper Roof*, *The Last Window* and *Glass & Steel* and the rail effect came from this painting's existing OpenAI Sound bank, now in `live/audio/original.js`.
* Joseph Sardin of BigSoundBank supplied the 25 additional effects and HoliznaCC0 the six additional instrumentals. The [CC0 recording ledger](live/Sources.json) includes source links, edits and hashes. Hashes are over the MP3 bytes decoded from the named JavaScript file. The recording licenses apply to those recordings only.
* Both views use `live/detroit.js` and the unedited Living Painting Kit player pinned by [sound.json](live/kit/sound.json). From a kit checkout run `node tool/copy-sound.mjs check /path/to/library-street/live/kit`. Use `copy` to update. Run `node tools/sound.mjs --sync` from first/ after edits. That makes the classic version for double-clicking the original painting offline. The roof loads its audio only after the speaker is enabled.
* Use `npm run check` for both editions. `first/sound.test.cjs` covers the bank, doors, tables, queue and a year of playback across four seeds. `live/tests/sound.test.mjs` covers the train, stopped cars and framing.
