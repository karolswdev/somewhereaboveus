# Skymall

[Play at somewhereabove.us](https://somewhereabove.us/) · [Start at the Vertigo Sky-Chute](https://somewhereabove.us/?scene=spires) · [Deployment guide](deploy/README.md)

Explore 34 connected realms in a first-person Three.js world. Walk through the galleries, fly above the clouds or let Dream Drift take the full circuit. The browser synthesizes six movements of music as you travel.

![The Neon Waterfall Spires](public/atlas/spires.webp) ![The Fountain of Masks](public/atlas/masks.webp)

## Launch

Use Node 22.12 or later and a WebGL 2 browser. From the project root run

```sh
npm ci
npm run dev
```

Open the printed local URL. Click **Enter** to enable the sound and mouse. The Atlas also lets you choose where to begin. For the optimized site, run `npm run build` then `npm run preview`.

## Deploy

The live site runs on Kubernetes. With the [deployment prerequisites](deploy/README.md) in place, run

```sh
export KUBECONFIG="$HOME/Downloads/dev-kubeconfig.yaml"
npm run deploy
```

This builds and publishes the image, rolls out the immutable digest, and verifies the live site in Chrome. A Git push alone does not deploy. The [deployment guide](deploy/README.md) covers verification, rollback, and HTTPS setup.

## Spires

Start at `/?scene=spires`. Open **F** and choose **VI** to hear Spires immediately. Close the Deck and walk straight ahead. Stepping into the orange chute starts the 18-second descent. You can also press **E** when the crest cue appears. After landing, walk onto the glowing ring or press **E** near it to return to the terrace. For a view above the two falls, press **L** and hold **Space** to rise to 55 metres.

Take the right arch on the upper deck to `masks`. Follow the carpet under the orange skylights. At the fountain, press **E** to raise the five singing masks, then try it again beside the crescent crown. Continue to `apex` for the glass observatory. Visit the seated sage and press **E** to light the alcove with violet sparks.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrows | Walk, hold Shift for a faster pace |
| Mouse | Look around when captured. Esc releases the cursor. Drag the scene for free look or click to capture again. |
| M or Tab | Open Dimension Atlas. Select any location to travel there. M or Esc closes the panel. |
| C | Dream Drift. Ease onto the tour nearby. Press C, walk, tap the scene or open a panel to take over. |
| H | Hide or restore the entire interface |
| F | Analog Deck. Choose Worn VHS (default), 1970s Print or Clean. Adjust grain, bloom, halation, chroma and scanlines. Mix master, music and environment independently. |
| L or double-tap Space | Toggle levitation. Hold Space to rise. Hold Q or Ctrl to descend, or glide forward while looking down. Switch off to settle gently. |
| E | Sound a chord, start the chute, use the sky lift, board the coaster or leave the train. Esc also ends the ride or cancels an ascent. |
| T | Ease into Dream Time at 35% speed. Press again to resume. |
| Hold Z or right-click | Zoom to a 24° field of view. Release to return to the wide lens. |
| [ and ] | Cross directly to the previous or next realm |
| P or camera icon | Download the graded view as a PNG without the interface |
| 1–8 | Play the organ when facing its console in Prism Chapel |
| V | Mute or unmute |
| ? | Show the controls |
| Touch | Drag to look, use the left pad to move, tap the HUD for Atlas, Drift and Deck |

On a standard controller, use the left stick to walk and the right to look. Either trigger or the left stick button makes you sprint. A enters the world, plays the nearby console or pops a bubble in view. X sounds the chord or boards and leaves the train. Either bumper toggles levitation. Hold it to rise, then glide forward looking down to descend. Y toggles Drift, Start toggles the Atlas and B closes a dialog.

The Deck remembers the film preset, sliders and selected movement on this browser. Auto follows the whole score. I loops Mallets, II loops Fanfare, III loops Rhodes, IV loops Celesta, V loops Emerge and VI loops Spires. A switch keeps the current beat and the decay of previous notes. Reset restores the defaults and preserves the current mute state. The address follows each arrival, so reloading returns you to that location.

After three minutes without input, Dream Drift starts automatically once you have entered and closed any open panel. The interface fades away. Move the pointer or scroll to bring the controls back without interrupting the tour. H still toggles manual cinema mode.

Walk into a recessed arch. When close, its destination appears under the center dot. Each arrival is framed to match a source view. In Skymall, stand on the right escalator to reach the upper gallery and forest exit. The left one descends. At the Valley of Spires the monumental pink opening returns directly to Skymall.

## Ascendancy

Start at the Hall of Emergence (`/?scene=emerge`) or select it in the Atlas. Walk straight onto the split disc. Stop inside the circle and press **E** or **L**. The first light comes from above. After 9.6 seconds you are floating over the Celestial World Disc. Walk or press **Esc** at any point to take over.

At the A-frame (`/?scene=apex`), walk around the central plinth and follow the striped runway. Stop beneath the hanging orange sun. **E** or **L** begins Ascendancy. Walk through without pressing either key to arrive on the Disc bridge instead.

Two other places open into that view. In The Anointing, use **L** and hold **Space** to rise above the ring of robes. Fly over the centre and release the movement keys. Above the World Disc, levitate past 12 metres and press **E**.

For the longer pilgrimage, take the lower central threshold from Skymall to the Hall. Continue into the Forest Sanctum, through the procession and past the midnight circle toward The Anointing. The Disc is also accessible through an arch there. Stillness, travel, flight, resonance and Drift gradually change the music, the way nearby figures turn and bow, and the light at the edge of the frame. This lasts for the current visit. **H** hides both intertitles.

## Places to try

- In Ovoid Terrace, press **E** near the sage to see him bow. Follow the star mantle down the ramp and through ten pink arches. Walk in the blue canal to disturb the reflections.
- At the Celestial World Disc, walk down the bridge onto the grass or press **L** and steer sideways. Hold **Q** to sink beneath the island and **Space** to rise. Press **L** again to land. Over empty space the camera finds safe ground, using the lookout if the approach is obstructed.
- In the Coffered Cypress Maze, look up as the guide rises through the amber galleries. **C** takes you through the trees and tilts the camera toward the dome.
- In The Bathers, watch a robe sink below the foam. The rings continue after it disappears. In other rooms, look into a hood and wait for a blink.

- In Evapopark, walk along the central avenue to the stairs on the left beside the loop. Climb to the landing, then press E when the coaster hint appears. The front seat looks over the park and the track turns upside down.
- In The Anointing, rise before gliding over the ring of pilgrims. Look straight down. To see the hoods bow, return to the floor and press E near the circle.
- In Silver Pools, pass through the water curtain on the right. Listen to the score behind the cascade. In Skymall, linger on an orange disc.
- In Valley of Spires, pause a step short of the pink arch. The image of Skymall comes into focus as the room becomes audible.

- In The Bathers, find the lit stairs behind the orange slide near the far exit. Climb, turn toward the pool and step through the opening. In Silver Pools, approach the stairs behind the grotto or take either flight at the back corners.
- In Prism Chapel, turn left from the starting view to find the organ. Face it from within three metres, then play the keys or tap the console. Look up to see the light climb.
- In Bubble Causeway, walk gently into a low bubble. Sprint or tap it to break the film. On the way back, look down at your wake.
- In Vestments, walk close to the hanging sleeves. Stand beside a hooded figure and wait. Near a portal, listen for the next room.

## The circuit

The Atlas order is also the Dream Drift order. Each location has a threshold to the next and previous row. The last row connects to the first. Extra exits are listed in the direction you can use them. A URL such as `/?scene=valley` chooses the opening view.

| No. | Destination | ID | Extra exits |
| --- | --- | --- | --- |
| 01 | Skymall | `mall` | Silver Pools, The Bathers, Luminous Grove, City Above Clouds, Ovoid Terrace & Tiled Arch Garden, Spectrum Arcade, Neon Waterfall Spires & Vertigo Sky-Chute |
| 02 | Hall of Emergence | `emerge` | The Anointing, The Star Drapes, Fountain of Masks & Orange-Oculi Arcade |
| 03 | Forest Sanctum of Crimson Beams | `sanctum` | Sea of Pyramids, Luminous Grove, The Anointing |
| 04 | Spectrum Arcade | `arcade` | The Star Drapes, Skymall |
| 05 | Lunar Rotunda | `lobby` | Moonrise Villa |
| 06 | Solarium | `suite` | — |
| 07 | Vestments | `wardrobe` | — |
| 08 | Processional Way | `procession` | Silver Pools |
| 09 | The Star Drapes | `curtain` | Spectrum Arcade, Celestial World Disc, Hall of Emergence |
| 10 | Prism Chapel | `organ` | — |
| 11 | Red Basilica | `cathedral` | Chromatic Spires |
| 12 | The Anointing | `ritual` | Hall of Emergence, Forest Sanctum of Crimson Beams, Celestial World Disc |
| 13 | The Bathers | `pool` | Skymall |
| 14 | Silver Pools | `gallery` | Skymall, Processional Way, Ovoid Terrace & Tiled Arch Garden |
| 15 | Valley of Spires | `valley` | Skymall |
| 16 | Cascade Gardens | `reservoir` | — |
| 17 | Vesper Falls | `citadel` | — |
| 18 | Bubble Causeway | `bubbles` | — |
| 19 | Spore Metropolis | `spores` | — |
| 20 | Ochre Basin | `desert` | — |
| 21 | Evapopark | `park` | The Bathers |
| 22 | Violet Rift | `gorge` | — |
| 23 | Sea of Pyramids | `pyramids` | Forest Sanctum of Crimson Beams |
| 24 | Luminous Grove | `forest` | Skymall, Forest Sanctum of Crimson Beams |
| 25 | Chromatic Spires | `temple` | Red Basilica |
| 26 | Canal District | `canal` | — |
| 27 | Moonrise Villa | `villa` | Lunar Rotunda |
| 28 | City Above Clouds | `cloud` | Skymall, Ovoid Terrace & Tiled Arch Garden |
| 29 | Neon Waterfall Spires & Vertigo Sky-Chute | `spires` | Skymall |
| 30 | Fountain of Masks & Orange-Oculi Arcade | `masks` | Hall of Emergence |
| 31 | A-Frame Cloud Gate & Penthouse Observatory | `apex` | Celestial World Disc |
| 32 | Ovoid Terrace & Tiled Arch Garden | `terrace` | Skymall, Silver Pools, City Above Clouds |
| 33 | Celestial World Disc | `disc` | The Star Drapes, The Anointing, A-Frame Cloud Gate & Penthouse Observatory |
| 34 | Coffered Cypress Maze | `maze` | — |


## Project files

- [Scenes](src/scenes/) and [materials](src/materials/) build the architecture, characters, water and skies. The [world graph](specs/world_architecture.json) defines the circuit and extra exits.
- [Audio](src/audio/) contains the live score and environmental effects. [Postprocessing](src/postprocessing/) controls the film presets.
- [Blender scripts](scripts/blender/) generate the [models](public/models/). The models and [Atlas thumbnails](public/atlas/) are included, so a fresh clone can run without Blender.
- [Analysis scripts](analysis/) include Chrome tests and offline reference processing. Raw reference films, local briefs and generated reports stay outside Git. Only the offline processing needs the original films.

## Local checks

Run `npm run build` for TypeScript and the production bundle. To test the chute with Google Chrome installed, run `node analysis/spires/ride.mjs`. For the full world audit, start `npm run dev -- --port 5187 --strictPort` and run `npm run audit:world` in another terminal.
