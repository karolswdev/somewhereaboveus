# Overnight refinement journal — *Somewhere Above Us*

Branch `overnight/lucid-refinement`, cut from `main` at `b26809d` (the merged
Crown). One entry per commit. Every entry was verified with
`analysis/overnight/verify.sh` (`tsc --noEmit`, `npm run build` with no
chunk over 500 kB, `node analysis/crown-check.mjs`: 35 assertions, the
AudioWorklet meter, frame times in all 34 realms). Before/after sheets are in
`analysis/qa/overnight/shots/` (top row before, bottom row after).

Tools added for the shift, in `analysis/overnight/`:
`sweep.mjs` (six off-angle stills per realm: look back, look up, two
sideways from the path, levitated, look down — or any custom camera),
`sheet.py` / `grid.py` / `pair.py` (contact sheets), `verify.sh` (the gate).

Baseline before any change: build clean, largest chunk 324 kB, Crown check
35/35, 0 silent and 0 non-finite quanta, worst median frame 16.7 ms.

---

## 01 · Barrows behind the lone arches

- **Seen:** looking back from the landing spot in Reservoir, Lantern Forest,
  Temple, Bubbles and Spores, the arch you came through stood alone on open
  grass like a prop — a door with sky all round it. (Valley, Citadel, Desert
  and Gorge already set theirs into rock.)
- **Changed:** `barrow()` in `src/scenes/fallsCrown.ts` raises a turfed
  tumulus behind the rear arch — steep where the door is cut, long and low
  where it runs back — with two splintered crag jambs and scree at its feet
  (existing `CragTall`/`CragBroad` castings, two instanced draws). Bubbles
  gets the bare mound to keep its smooth hills. A collision strip keeps the
  visitor out of the turf; the gate itself is untouched.
- **Why it is better:** the way back now reads as a door cut into the land,
  the oldest image of a threshold there is, instead of scenery.
- **Verified:** tsc 0 errors; build clean, `realms-outdoor` 201.1 kB (+1.2);
  Crown check 35/35; 0 silent / 0 non-finite quanta; worst median 16.7 ms,
  worst 95th 16.8 ms.
- **Shots:** `shots/01-barrows.jpg`
