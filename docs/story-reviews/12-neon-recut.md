### Critique (Dec 20 Build)
- **Story:** [book.ts](../../src/story/book.ts) spreads 102 detached lines across 34 fetch loops (`take/hold/drop`), burying its premise (print-through, A. Vale, Ticket 115) in post-puzzle postcards. Six choices barely shift props (`pool` orbs, `disc` tint).
- **Presentation:** [story.ts](../../src/story.ts) barks bearings (`Left · 4 m`), hold timers, and `watching()` nags, breaking pointer lock for `<dialog>` choices and 2D puzzles.
- **Immersion:** [stage.ts](../../src/story/stage.ts) drops identical `makeLamp` filaments, `stand`/`tester()` pedestals, and lens-pinned props like HUD stickers; `onward` teleports past connected rooms.
- **Performance:** `stage.ts` spawns per-room `PointLight`s (`lift`, theatre `fill`, desk), ticks 30Hz `SkinnedMesh` mixers on static figures, and rebuilds theatre buffers/colors every frame (`curtain`, `villa`, `apex`).

### Dramatic Through-Line
- **First minute (pre-desk):** Cut the 5-step `prologue`. Open in dark `mall` mid-recording: bay lights click off while *print-through* plays your footsteps 1.5s early toward Lost & Found's ruby `RECORD` lamp and a child's breath. Stepping on the desk's brass strip halts the reels—you walked off the tape.
- **Lost & Found:** Eye-level with half of Ticket 115, the child ignores the clerk (*"How did you get out of the picture?"*), restarts the deck, and slips under the escalators. Across 34 rooms, you track them through doorways via spatial sound and reflections.
- **Agency-driven revelation:** Make six choices (`lobby`→`maze`) physical stances: **Clean Tone** (stay dry, drop moons, close lines) vs. **Keep Leaks** (step into water, hold cords, leave lines open). At `apex`, mist clears to your tally:
  - *Clean:* The child holds the stop key outside; *you* are the breath Vale cut from Take 115.
  - *Leaks:* Vale's hand meets yours from inside the tape—print-through was Vale on the wrong side of the mic while you and the child run the deck.
  - *Split:* Both tracks bleed; `maze` decides who wakes for morning shift.

### Staging, Motion & Cuts
- **Staging & motion:** Strip pedestals, floating lamps, lens-pinned props, and 4s stare locks. Stage beats in room geometry via ruby sightlines and spatial sound. The child ducks behind columns if rushed, pausing when you slow or use Dream Time to surface print-through. Resolve choices spatially—no dialogs.
- **Mechanics & perf:** Cut fetch loops, 6-window `load` tax, mandatory 2D puzzles, `onward` teleports, and HUD timers. Trigger `book.ts` cuts by doorway proximity. Replace `PointLight`s with emissives, freeze idle `AnimationMixer` poses, and gate theatre updates to active beats.

## Headphone discovery follow-up

**Risk:** Poorly discoverable, even with journal and film clues. Gating the ruby on stillness misses moving players, and a static glow hides progress, so paused players leave before 1.8 s.

**Correction:** Make the ruby progressive: flicker faintly when facing headphones while moving, then brighten steadily across the 1.8 s hold. That invites stillness diegetically while preserving mystery.
