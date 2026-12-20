**Critique**

- **The player is a courier, not a character.** All 34 rooms run the same loop in `stage.ts`: take the prop, hold still or stare at a lamp, carry it to an identical meter stand. Vale's lines are good, but they are a reward for chores.
- **The HUD narrates the mechanics.** "Hold your gaze · 2 s", "Keep watching · 4 s" and "Turn to face the little staircase" break the found-recording frame every time.
- **The first minute is five unrelated instructions** (disc, arch, split disc, return, look up). None of it means anything later.
- **The choices are cosmetic.** They change orb counts, a melody and lamp tint; `answers[5]` flips one head-turn.
- **The child is a prop.** They are mentioned in line one, then frozen at pose 28 in the maze.
- **Likely frame cost (not profiled):** two or three PointLights per stage, with completed stages left visible.

**Through-line: you are the breath on take 114**

1. **First minute (before the desk).** No hints. Dark mall, one VU needle, `leader[0]`. Moving swings the needle and standing still lets the lights come up bay by bay. Silently sample the player's position at 4 Hz for those 60 seconds and save it. This teaches the only verb: be quiet, or be on the tape.
2. **Lost & Found.** The child is already there, barely reaching the slot, and replays your recorded path in miniature along the counter. If you ran, they fidget; if you stood, they hold their breath until you arrive, then let it go (the breath from `book[0]`). They push across half a ticket, 115, without the clerk looking up.
3. **Six choices become one verb: keep or cut.** Vale already speaks this way ("I've put it back in", "I left it in the lock", "which line to keep open"). The player thumbs the stop key during a live sound. A cut removes that sound from every later room; a keep lets it print through 1.5 seconds early in the next room.
4. **Revelation (disc, then maze).** "Room tone, second take" plays the minute built from your six decisions. Each cut leaves silence, and in the silences you hear your own first-minute footsteps. In the maze the child walks your saved path 1.5 seconds ahead of you, toward the desk. With everything kept, Vale talks over it and never hears you. With everything cut, the tape is empty except you, and Vale answers.

**Cut or change**

- Cut all countdown and "keep watching" text; let the needle, light and the child's head carry it.
- Cut the meter stand from 33 rooms. Returns happen only at the desk.
- Keep the full three-phase scene for the six choice rooms only. The other 28 become walk-throughs where the line fires on proximity.
- Replace the lens-space floating prop with the ticket half alone.
- Replace the stage PointLights with emissive materials and hide completed stages.
- Animate Ada and the child in the maze; no frozen poses.

## Review of the new channel

**Risk: the hidden channel is spent before it is heard.**

`tune()` sets `s.data.reverse|=1<<channel` and saves the moment tuning completes, before the take plays. Any later `captions.say()` (a door message, the next page's line) or a reload then cuts Ada mid-sentence, and that monitor is dimmed for good.

The splice is worse. It is only queued in the frame the sixth bit lands, so a `clear()` or a quit during take six loses the mystery's payoff permanently. The simulated tickets still reach 100% because they count bits, not listening.

**Correction:** commit on completion.

- Keep `reverse` as "found", and add a `heard` mask set only when the take's hold expires uninterrupted.
- Let a found-but-unheard jewel re-tune.
- Trigger the splice from state (`heard===63 && !spliceHeard`) instead of from the event.
