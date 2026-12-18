# The Crown, unified

One branch that carries the best of both Crown passes. Each pair uses the same camera and Worn VHS processing. The left frame is the original world at `cf66fd6`. The right frame is this branch. Open a sheet for the full size.

[![Skymall, from the entrance to the awakened floor](01-mall.webp)](01-mall.webp)

## Before and after

| Sheet | Rooms |
| --- | --- |
| [01 · Arrival](01-mall.webp) | Skymall: entrance, a vitrine, the upper gallery, an awakened disc |
| [02 · After hours](02-arcade.webp) | Spectrum Arcade, Lunar Rotunda, Solarium, Vestments |
| [03 · The procession](03-procession.webp) | Processional Way, The Star Drapes, Prism Chapel, Red Basilica |
| [04 · Reflections](04-ritual.webp) | The Anointing, The Bathers, Silver Pools |
| [05 · The high water](05-valley.webp) | Valley of Spires, Cascade Gardens, Vesper Falls, Violet Rift |
| [06 · Strange weather](06-bubbles.webp) | Bubble Causeway, Spore Metropolis, Ochre Basin, Evapopark |
| [07 · Night music](07-pyramids.webp) | Sea of Pyramids, Luminous Grove, Chromatic Spires |
| [08 · Above the clouds](08-canal.webp) | Canal District, Moonrise Villa, City Above Clouds |

## What is new in the merge

| Sheet | Shows |
| --- | --- |
| [09 · Dream Resonance](09-resonance.webp) | Six rooms just after **E**: moonbow, mirage sun, auroral curtains, golden floor halo, iridescent wave, bioluminescent swell |
| [10 · The eight vitrines](10-vitrines.webp) | Every miniature, from mid-atrium and at the glass |
| [11 · What Skymall remembers](11-memory.webp) | Twin-Disc Harmonic Convergence, the gold-cored disc veil, the Constellation of Memory, the balcony witness, the Arrival Breath |
| [12 · Living moments](12-moments.webp) | Prismatic Choir Sweep, Starlight Filaments, converging apex beams, rose-gold cloud ribbons, a Magnetic Threshold |
| [13 · Four exteriors mended](13-exteriors.webp) | Canal windows, reservoir collars, citadel braziers, cloud banks |

The [visitor guide](../../../docs/guide.md#places-to-try) says how to find each of them. Nothing is announced on screen.

## The check

`node analysis/crown-check.mjs` starts its own Vite server on port 5678 and drives the real app in Chrome with a fresh profile. Run `npm run build` first so it can also load the production bundle. It takes about three minutes because every ride is ridden at its true length. The last run passed all 35 assertions:

- Worn VHS is the preset on a fresh load, and the page holds no counters, checklists, quest text, badges or popups.
- The Arrival Breath gives the lens back at once to WASD (6.3° to 0.15° in a quarter of a second) and to a look.
- Three pilgrims ride the escalators; a vitrine brightens at arm's length; a disc wakes under a lingering visitor.
- **E** between two discs starts the convergence: every oculus and all eight vitrines join, pilgrims on the level stop, and it releases.
- All 34 realms load with their previous and next portals. Each of the 114 portals has its threshold, and **E** swells every room.
- The organ raises its filaments, the Arcade sweeps, the Pyramid beams stand and the Cloud ribbons are present.
- The journey is remembered, Skymall gives no second breath on return, and a witness appears for a returning traveller.
- Drift (**C**) and Zoom (**Z**) respond; **L**, double **Space**, **T** and **P** leave the visitor in the world.
- 0 console errors, page errors, failed requests or HTTP responses of 400 and above, in the dev app and the built one.

Frame pacing, from a second and a half of real frames in each place:

| Where | Median | 95th percentile |
| --- | --- | --- |
| Slowest of all 34 realms | 16.7 ms | 16.8 ms |
| During the Twin-Disc Convergence | 16.7 ms | 16.7 ms |
| During every ride | 16.7 ms | 16.8 ms |

Sound, heard by an `AudioWorkletProcessor` on the master bus:

| Stretch | Length | Render quanta | Silent | Non-finite |
| --- | --- | --- | --- | --- |
| Water slides in The Bathers | 3.9 s | 1,908 | 0 | 0 |
| Water slides in Silver Pools | 9.8 s | 4,253 | 0 | 0 |
| Evapopark coaster | 31.1 s | 11,858 | 0 | 0 |
| Vertigo Sky-Chute | 18.0 s | 6,938 | 0 | 0 |
| The whole run, all realms and interactions | about 2.5 min | 50,961 | 0 | 0 |

The peak of the whole run was 0.606 of full scale. The meter listens to the mix inside the browser; it cannot hear a fault in the sound hardware. The numbers are from headless Chrome on the development machine.

The check also found a fault that both source branches carried: **E** in The Star Drapes or Violet Rift could throw while a movement with a short scale was playing. Scale degrees now carry on into the next octave.

## Weight

The six Crown model kits total 2.99 MB, down from 7.59 MB, with every casting kept. `npm run build` prints no chunk warning; the largest chunk is 324 kB.

## Reproduce the captures

Serve this worktree with `npm run dev -- --port 5191 --strictPort`, with Chrome installed. For the `before` set, serve a checkout of `cf66fd6` that also carries this branch's `analysis/check.html`, and pass its port as `PORT`.

```sh
PORT=<original> node analysis/crown.mjs before
node analysis/crown.mjs after
python analysis/crown-proof.py
```

The last step needs Pillow. It builds these sheets and refreshes the 26 Atlas thumbnails in `public/atlas/`. The balcony witness does not appear on every visit, so its still was taken by reloading Skymall until it did. Views are listed in `analysis/crown/views.mjs`.
