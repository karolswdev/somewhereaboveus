[Review decisions](../story-feedback.md) · [Production book](../story-production.md)

### Ship-Blocking Bugs & Softlocks

1. **Puzzle freezes & save bloat (`lamps.ts`, `save.ts`, `journal.ts`):** `Night windows` (`kind===1`) scales to `n=9` using rejection sampling (`!deducible`) at 58% density—where line-solvable grids are vanishingly rare—risking multi-second stalls or hangs. Worse, `completePage()` never deletes solved `slot===2` entries from `s.data.moves`, so `parse()` re-runs `lamp()` for up to 34 solved boards on every page load.
2. **Brutal `Chimes` scaling (`lamps.ts`, `main.ts`):** Random full-board Lights Out at `n=6–9` requires ~20–40 toggles, and gamepad D-pad navigation in `padPress` only steps `±1` rather than by row. Players will drop 100% or mash `Hint`.
3. **100% door & relay softlocks (`save.ts`, `main.ts`):** `doors` and `route()` assume every `[next, prev, ...links]` is unique and a walkable threshold (`nearby(.59)`). Any duplicate exit (`doors` isn’t deduplicated; `crossed` is) or ascension-only link (`arc.update` skips `story.crossing`) permanently blocks 100% or that relay. Finishing leg 5 (`s.relay=-1`) also gives zero feedback or celebration.
4. **`spires` chute race (`main.ts`):** `chute.padDistance<1.17 -> travel(w.id)` runs *before* `story.field()`. Landing on or stepping onto the lift resets the room before `field()` can save `progress>=1`.
5. **Night-shift reward spoiler (`journal.ts`):** Clearing *one* room of shifts 2–6 displays `shifts[slot-3]`, spoiling the 34-room register reward on room 1 and repeating it 34 times.
6. **Organ auto-solve (`main.ts`):** `#playNotes` (and gamepad A near the organ) fires `[0,2,4,7]` synchronously, solving `1358` in one discordant click—and isn’t clickable under pointer lock anyway.

### Onboarding & Prompt Friction

- Clicking `Story Mode` locks the pointer immediately with no movement/look hint, and `#controls` omits `J` (Journal).
- `renderStory()` injects `'press '+action()` into `{act}`, producing `"use press E"` / `"with press E"` until `field()` overwrites it with raw `action()` (`"double-tap to read."`).
- Prologue `'home'` (`pitch>.85`) lacks the countdown feedback shown on `page===1` tasks, and finishing it cuts straight into Chapter 1 without introducing the Journal or Claim Ticket.

### Embodied Choices & World Variety

- **Only 2 of 6 choices truly land in-world:** `pool` (2 vs 3 orbs) and `masks` (2- vs 4-note melody) work well. `villa`, `cloud`, and the `mall` ending leave zero visual/audio trace, while `disc` scales the gold lamp to `1.7` when you pick *darkness/blue stars* (`answers[4]===1`), contradicting its own imagery.
- **Abrupt climax:** Answering Ada in `maze` dumps you onto the cluttered Journal home (`if(s.done){home();return}`) instead of a quiet closing screen.
- **Middle-beat repetition:** 19 of 34 `page===1` tasks are "stand still or look up/down 3–5s" at the same lamp, leaving Skymall’s best existing toys—**Levitate**, **Zoom**, **Dream Time (`T`)**, and **Save still (`P`)**—unused.

### Priority Surgical Fixes for Shipping

1. **Stabilize puzzles & saves:** Delete `moves[id]` in `completePage()`; cap `Night windows` at `n<=7` (pre-verified seeds); generate `Chimes` from 4–10 reverse clicks instead of random full vectors; add row stepping for gamepad grids.
2. **Harden progression:** Deduplicate `exits(i)` and restrict `doors`/`route()` to real walkable gates; run `story.field()` before `travel()`; add a relay-complete chime/card; withhold `shifts[slot-3]` until all 34 rooms clear that shift.
3. **Polish onboarding & organ:** Standardize `{act}` copy, add `J` to `#controls`, add a countdown to `'home'`, and turn `#playNotes` into a timed audio-only preview (no puzzle credit).
4. **Embody remaining choices & vary verbs:** Recolor `disc`’s lamp (amber vs cold blue), add a star in `cloud` and a cloth/grass cue in `villa`, give the `mall` ending a persistent lighting state plus a dedicated ending page, and convert ~8–10 gaze/wait beats to use Levitate, Zoom, Dream Time, and Photograph.
