# Silver Cord · final play-through checklist

Round 5 was built and integrated without a browser. This is everything that one play-through has to look at and listen for, in play order. Play from an empty ticket in a private window, with headphones and the devtools console and network panel open. Mark each line ok or wrong, and note the room and the input for anything wrong.

Tuning knobs, if something is off: voice `LEVEL` 1.7 and `UNDER` .72 (`src/cord/speech.ts`); ghost hold-back 60 to 86 % (`taken` in `ghost.ts`); room-below lights screen 2.4, window 9 × hour, street lamp 285, door 1.3 (`disc.ts`); spores bloom `boost` 1 (`wonder.attach` in `director.ts`).

## 0. Before Story Mode (Free Explore)

- [ ] Free Explore looks and plays exactly as the release: same rooms, robes, light and VHS look.
- [ ] Network: nothing is fetched from `/models/cord/` or `/voice/` at startup or in Free Explore, through a few rooms.
- [ ] Console: no errors.

## 1. Opening and the Skymall

- [ ] Black, room tone, the deck's clunk, then the bloom. The interface stays off the bloom.
- [ ] The `E pulse` letter: it fades in at the foot of the frame after the bloom, the first time you are within about 5.5 m of a hood or 12 s after the bloom. It does not pop in or sit on anything, and it goes for good on the first E. On a phone it reads `double-tap  pulse` and stays clear of the line and the stick. On a pad it shows an `X` cap.
- [ ] Rooms 2 to 7: no pulse letter.

## 2. Processional Way (the small one arrives)

- [ ] The small one is the new being: it floats a hand above the floor, has a hood with a dark almond opening and two faint points, plumes, and moth-wing cloth. It reads as a creature, not a ghost costume. Its frayed stub of cord looks attached under the floating hem.
- [ ] No shader errors and no stutter when it first appears (it compiles while the room fades in). Its see-through edges do not sparkle badly under the VHS grain.
- [ ] Movement: unhurried, eased, never jumping up or down a step or snapping round. It is not spider-like. Its hood turns before its body. It never pops into view and never jumps; it catches up by walking. The only jump left is a last resort (lost 4 s or more): set down 6 to 9 m back on your path, out of view and behind you.
- [ ] Its cloth (`src/cord/cloth.ts`; numbers and stage films, raw and through the VHS deck, are in `analysis/qa/cord/cloth/`). Following it, the lace shawl trails and lifts a little, the velvet hem trails, and the hood's lace (its fall over the shoulders and its point behind) lags like a veil. When it stops, the velvet swings only a little past and is still in about a second; the shawl and hood drift back over 2 to 4 s. On a turn the shawl swings out and then follows, and the hood's point and fall lag behind the head. When the hood nods or turns, its fall gathers over the chest and swings back, while the crown and the face opening keep their shape. Standing, the lace breathes in a slow wind and never goes still. When the robes stir (Spore Metropolis), the lace flutters as one piece, not as noise. The light follows the folds: a blown shawl catches the light and its backlit edges glow where it turns edge-on. Look for: lace sinking into the robe; a seam or gap opening at the throat or brooch, or between the shawl's lace and its border; the hood's lining showing through the face opening or parting from the lace; a shiver or flicker anywhere at rest; faceted or blotchy shading on a blown shawl (normals); a pop when it is re-placed or after a tab switch. Note the frame time with it on screen: the cloth's own budget is 0.3 ms of CPU, and it measured 0.21–0.30 ms in node. Tuning knobs are `specs` at the top of `cloth.ts`: `w` is how quickly it returns, `damp`/`drag` is the air, `inertia` is how much it lags, `give` is how far it may gather, `reach` is the most it can move, and `wind`. The wind strength (`.22`) and the stir (`.3`) are in `step()`. The hood's free area is `flow` in `small.ts` `prepare()`.
- [ ] Its lace is fine, not pixel-y (`analysis/qa/cord/cloth/fine/sheet.png` shows before and after). Close up, the shawl and hood read as soft net with open holes and a faint gauze between. At walking distance the pattern is clean. Far off it is a soft sheer of the same tint, never speckle or grain. Watch it while it turns and while you walk past it: there should be no crawl or shimmer on the threads. Look for any place where one lace layer draws over another wrongly (the shawl against the hood's fall, the scalloped border against the shawl), and for the far-off lace looking too dim or grey under the room lights. If so, the fade is `smoothstep(2.,3.5,lcLod)` in `weave` (`small.ts`).
- [ ] With no pulse yet, the letter returns about 8 s in, under `you still have yours.`, and goes on the first pulse.
- [ ] The voice (first heard here): about 0.2 s after the words come up. It moves with the small one as you turn, is never lost at a distance, and is set right against the room and its drop. Listen for a click at its start or its end.
- [ ] First pulse turns a hood; `again.`; the second pulse brings the real kitchen table and chair through: real textures and colour, smeared along the line, red/cyan trailing, the tear and the dropout, all still in the VHS look. Note how long that first pulse takes to show (it may compile here).
- [ ] Network: only `leak-procession.glb` and this room's voice takes load.
- [ ] Teach: `can you see the gold.` is voiced; with two pulses it is asked again and voiced again. Gestures: a full nod for yes; for no, a head-and-shoulders turn away. Both read clearly.
- [ ] Teach-no: after the yes, `is it raining here.` is voiced. Two pulses: the normal no. One pulse, or nothing for 6 s: two muted taps and its face turns away twice. It is never said back. On a reload neither lesson is taught again.
- [ ] `you still have yours.` comes only with the small one within 3.5 m, after it has looked down at your cord for a second.

## 3. Rooms 9 to 15 (ghosts, questions, the voice)

- [ ] At each pulse the real object shows, not the old primitives (the primitives remain only if a file failed to load: check the network for a 404).
- [ ] Every question and reply is voiced, and the clip does not run long past its text. Replies are on screen for 1.9 s.
- [ ] Mirror floors (Skymall on a return, others): the object's reflection in the floor during a pulse.
- [ ] Pulse from the air: the object is scaled to the room, and the real model scales with it.
- [ ] Silver Pools (the car): frame rate during the pulse (93 draws). The car is blue, not magenta. Behind the water the ghost holds.
- [ ] Valley of Spires overlook: dark-to-window round, the window shows, the room stays inside the round. The small one rises to your level beside you (in the air if needed) for `it looks smaller from here.`, then sinks back gently.

## 4. Rooms 16 to 20

- [ ] Cascade Gardens: on arrival the water hangs for a breath and the sound dips. The gold is straight where it can be, and never crosses water or a ledge.
- [ ] Vesper Falls: the hoods turn to you and back; the falls keep running through every pulse (spray, mist and sound as in Free Explore); the first pulse brings the real bicycle and railing and the bell; then `someone used to ring back.` is voiced, with the small one in frame. The gold is straight and on walkable floor.
- [ ] Bubble Causeway: the small one looks up at the bubbles (small; easy to miss). The pulse bloom is as before.
- [ ] Spore Metropolis: the small one looks up and every robe stirs. Compare the pulse bloom (gilding to full, lamps further, a gold light from you) with the bubbles room. Too much means lowering the boost.
- [ ] Ochre Basin: the wave comes once on arrival and not again for 9 s.

## 5. Rooms 21 to 30

- [ ] Each object is real and believable at walking distance. The soft ones to watch: the tent (its door is closed), the forest lamp column, the porter trolley, and especially the Neon Spires dashboard (most likely to look fake). The lane rope (Bathers) and the dashboard have no textures.
- [ ] Sea of Pyramids: standing still for 8 s brings the ghost by itself.
- [ ] Forest Sanctum overlook (on a return) and the Luminous Grove: the small one never hangs inside rock at the cap.
- [ ] City Above Clouds: the other hoods' heads lift one after another to the new -0.78. Check that their necks do not break or show a seam at that angle.
- [ ] Neon Spires overlook (42 m up): the small one is beside you in the air, the cord meets the real chair, and nothing is drawn wrongly in a mirror.
- [ ] Fountain of Masks: the real telephone table. Check for flicker in the ghost.

## 6. A-Frame Observatory

- [ ] The tall one's bigger head lift and its lean back read as looking up and out, not as a glitch.
- [ ] Pulse within 4 m: the real desk lamp is at its feet, facing the room (its direction was set by guesswork), bulb lit, a warm pool under the shade. `it left the lamp on.` is voiced.

## 7. Ovoid Terrace

- [ ] Sit at the table: the seats line up with the real chairs. The recall line is voiced.

## 8. World Disc

- [ ] At `__cordHour` 0, 7, 12, 18.5 and 20 (set it in the console): the floor fades into the dark with no hard edge, nothing of the room shows past the window line, and the street-lamp bar shows at night. The room keeps the grain, chroma lag and grade. The disc's near things stand in front of it.
- [ ] A hitch when the room first comes up, or when its lights switch on (lights toggle `visible`, which recompiles the stage's materials).
- [ ] The real room reads as real: the laptop shows the kept Skymall still, the empty chair is turned away, and the desk lamp is off (it lights only in the observatory).
- [ ] The four answers: the door-crack fan, breath on the glass, the casement ajar, the blind down (with the window light dimmed).
- [ ] A pulse at the edge reaches the laptop screen a moment late.
- [ ] `who’s down there.` is voiced. Then `keep it.` or `you’d know it if you saw it.` is voiced; the typed word never is.

## 9. Cypress Maze, going home (first ticket)

- [ ] The small one fetching and holding the cord now grips a beat later (only once it has slowed).
- [ ] At the line, the typed name is shown but not voiced. With no name, `wait.` is voiced. You are eased to a stop at the line and never nearer than 4 m to the arch.
- [ ] The walk back: at most two yeses and one no are said back, in the order asked (none beginning "you said"), voiced once the nine no lines are recorded, and the small one walks beside you in frame.
- [ ] `you have been gone …`: the words on screen match the voice exactly (minutes up to 59, then the nearest of an hour, an hour and a half, 2 to 6 or 8 hours, then "a long time").
- [ ] `get up.` is voiced in the last black.
- [ ] Title afterwards: `you came back` once under the name; the button's small line is only `Silver Cord`.

## 10. Cypress Maze, staying (second ticket)

- [ ] Past the small one's line, after the name, the hour visibly slows. Holding the key does not stay; letting go and stepping toward the arch again does.
- [ ] At 3.4 m from the arch the walk eases out on its own, never into the arch. The view turns round in about 2 s to the small one, whole in the picture (not a hedge). It lifts the cord, `let me hold it once.` is on screen and voiced, and the light runs out in its hands. The view turns back and drifts through the arch. Keys, stick and pulse do nothing. Total 12 to 17 s, with a 15 s fallback: judge whether that feels too long.
- [ ] Skymall: you come out 3.6 m in, facing an arch full of soft gold that lights the floor and the surround. Over about 8 s it draws in to the hall's own wall: real plaster, not a brown panel, with no seam or z-fight with the surround. The mirror floor reflects the gold. Then the view turns to the hall and the tall one is in the picture. Still warm afterwards, with no hitch.
- [ ] Day 3 after staying (`__cordToday`): the counter is blank.

## 11. Leaving and edge cases

- [ ] Switch to Free Explore mid-room in a room with a ghost, at the World Disc while looking down, and in the observatory: nothing story-made remains (no small one, lamp, room below, gold light or voice), and the network shows no further `/models/cord` or `/voice` fetches.
- [ ] Cross two rooms quickly: only the room you end in fetches its voice takes and its leak model.
- [ ] Safari, and older iOS if available: no console errors. Where Opus does not decode, lines are text only.
- [ ] Before release: the voice takes are synthetic placeholders, and the brief rejects synthetic voices. Replace them with human takes (`public/voice/README.md`), or ship without them.

## 12. Round 21 (every Verify bullet of `analysis/qa/cord/r20/PLAN.md`)

Status from the merged play-through of 21 December (`analysis/qa/cord/r21/playthrough/`, see `docs/story-handover.md`) and the stream checks (`analysis/qa/cord/r21/{A..E}/verify.json` or logs). `[x]` measured or seen in a scripted run; `[ ]` still to be judged by hand.

**0. Seams**
- [x] `npx tsc --noEmit` passes; a crossing behaves as before (item 0 check, port 5920).

**A. The small one**
- [x] Zero position jumps over 0.3 m in one frame after the first meeting, other than out-of-view last-resort recoveries (two in the Luminous Grove) and out-of-view moves at crossings.
- [x] Zero appearances ahead of the visitor in the first 1.5 s after a crossing (first meeting excepted).
- [x] A look-back in the first second shows it in the passage or coming out of it (`playthrough/sheets/lookback-act2..4.jpg`).
- [x] At a steady walk the gap stays at 4 m or less (stream A: median 2.34 m, p95 2.83 m, max 3.10 m).
- [ ] At a walk it comes round in front before every line and question (stream A simulated Valley, Terrace, Evapopark; in the play-through 8 of 27 waits still needed turning to it).
- [ ] The Neon Spires slide and long stairs (it can trail 8 to 10 m on Terrace and Apex stairs).

**B. The cord**
- [x] F1: the far cord lies on the walked curve (mean 0.033 m, turn 97.4° walked and laid).
- [x] F2: spinning or strafing on the spot leaves the far cord unchanged (0 mm).
- [x] F3: still frames differ by the drift (11 to 28 mm on the hanging end).
- [x] F4, F5, F10: one filament, no strap, no floor wash (`r21/B/sheets`, `playthrough/sheets/cord-behind-act*.jpg`).
- [x] F6: nothing in mirrors or water (camera layer 2).
- [x] F8: visible in the first frame after the dissolve; tension changes at most 0.014.
- [x] Spare frames: Sanctum overlook hangs down; Spires; Disc rim; Terrace seat (the table is not clearly shown).
- [x] CPU under 0.35 ms per moving frame (mean 0.13 to 0.18 ms).
- [ ] Peripheral wisp at the lower left while walking: not in.
- [ ] Kinks: where the walk itself turned sharply (the harness's own steering) the cord shows the sharp turn. Judge by hand whether a real walk reads smooth.

**C. Story**
- [x] All nine questions asked; every line framed within 5.5 m, except the four said out of frame by design (overlook, look-up, the name, `you have been gone …`).
- [x] `you still have yours.` at 3.5 m or less (1.6 m in the play-through).
- [x] Maze: stopped at the line (6.3 m from the arch); staying needs a second, deliberate push (0.44 s); `let me hold it once.` with the small one 3.4 m away.
- [ ] The held cord in its hands reads (grip moved to one side in the integration commit; one still, `playthrough/stay-hold-after-fix*.jpg`).
- [x] Vesper Falls: spray and sound continue; the bell ghost and the new line come after the first pulse.
- [x] Teach-no captured (two head turns, answers unchanged).
- [x] Walk home says three lines or fewer (three).

**D. Props and bugs**
- [x] Grove still from the gold shows the coil (`r21/D/grove`). In the play-through still it is faint: judge by hand.
- [x] Skymall frames show the passer turning toward the cord (`r21/D/mall`).
- [x] Zero `glGetProgramiv` and `isReady` errors from the Observatory to the stay crossing; the merged play-through had 0 console errors overall.
- [x] The `#cord .dark` harness crash is fixed.

**E. The room below**
- [x] At 1280×720 the four details are at least 84 px a side; a pulse at the edge changes exactly one.

**Voice**
- [x] `someone used to ring back.` and `is it raining here.` play in the game (logged from the voice itself in the play-through).

## 13. Round 22 (the pass bars of the ranked fixes in `analysis/qa/cord/r21/REVIEW.md`)

Status from the merged play-through of 22 December (`analysis/qa/cord/r22/playthrough/`, see `docs/story-handover.md`) and the stream checks (`analysis/qa/cord/r22/{T,L,S}/`). `[x]` measured or seen in a scripted run; `[ ]` missed, or still to be judged by hand.

**1. Answers**
- [x] Real E double-taps during a question at 100, 200, 300, 650 and 1100 ms are no; 1300 ms is yes (`playthrough/taps/taps.json`, 6 of 6).
- [ ] By hand: a quick double-tap on a pad and a phone double-tap also read as no.

**2. One speaking range**
- [x] Every framed line and question at 4.5 m or less (play-through: 35 of 35, max 4.50 m). The four out-of-frame lines are unchanged and by design.
- [ ] 0 of 27 waits needing help: 3 of 27 in the full run (organ, Chromatic Spires recall, Fountain of Masks), 2 of 20 in the 14-room re-run after the last fix (organ, Chromatic Spires). Those two have no floor in the picture to speak from (see the handover).

**3. First meeting**
- [x] A visitor standing still hears `you still have yours.` at 5.75 s, 3.35 m away, framed (target 5 to 7 s).
- [x] A reload in the Processional Way after it is not a first meeting again (`'met'` in the ticket).

**4. The hold**
- [x] `let me hold it once.` with the small one 3.25 m away, framed; lit loop beside the robe; dark in its hands with the view still on it (`night/35-second-ticket-06..07`).
- [ ] By hand: whether the loop reads as the moment the night turns on; it is still a W (loop and drop), not one loop.

**5. Teach-no**
- [x] Both teaching questions at 3.38 m, no resident within 0.8 m of the sightline; both turns in clear view; answers unchanged.

**6. The cord's corners**
- [x] F1 and F2, re-run on the merge (`playthrough/accept/`): far cord on the walked curve (mean 0.031 m, turn 97.3° against 97.4°), spinning and strafing move nothing (worst 0).
- [ ] By hand: villa V-turns and the Neon Spires corner (rounded hairpins stay tight).

**7. Grove and stairs**
- [x] No last-resort recoveries in the play-through, the Grove included.
- [ ] Stair gap p95 under 4 m: Grove 4.14 m, Apex 5.19 m (stream L).

**8. Act I**
- [x] The passer looks at the real cord (aim error at most 2.4°, 2.2 s); one more bead when the first went unseen (stream T).
- [ ] The swing is a 0.4 m bow in the lower-left corner, not 0.12 to 0.18 m: judge by hand whether it is noticed and not distracting.

**9. The coil**
- [x] Radius 0.34 m, seen lying on the boards from 4 m and 2 m; the small one stands beside it, looks down 1.8 s and up 0.8 s, once, without a word (streams T and L).

**10. Timings**
- [x] The goodbye: the small one alone at the sill for about 2.9 s before the first room comes over.
- [x] Vesper Falls: the bell and bicycle on the first pulse, then `someone used to ring back.` framed.
- [x] The World Disc: `who’s down there.` after 5 s of looking at the room below (stream S); in the play-through at 3.11 m.
- [ ] The World Disc's edge needs the visitor at the very end of the gold (0.55 m short, nothing comes up): judge by hand.

## 14. Round 23 (the ranked fixes in `analysis/qa/cord/r22/REVIEW.md` and the owner's decisions)

Status from the full night (`analysis/qa/cord/r23/playthrough/`), focused checks on the merge (`r23/merge/`) and the stream checks (`r23/{T,L,S,V,P}/`). `[x]` measured or seen in a scripted run; `[ ]` missed, or still to do.

- [x] **1. World Disc:** the room comes up and `who’s down there.` is asked from 0, 0.35, 0.55, 0.75 and 1.0 m short, eye ±0.04 m (15 of 15), and never from the stair.
- [x] **2. One speech test:** organ, Masks and Chromatic Spires unaided on the merge; 0 of 27 waits helped on stream L's own full night.
- [x] **2.** On the merged full night: 0 of 28 (the Spores' line is new); every framed line at 4.34 m or less in 3D.
- [x] **1.** The World Disc walked to on foot: asked, and the word taken.
- [ ] Every room on foot in one run of the final code: 32 of 33 crossings (the harness caught on the Lunar Rotunda's stair rail; 33 of 33 the run before, and 3 of 3 there alone).
- [x] **3. Organ and Chromatic Spires:** said from beside the keys (1.54 m) and in the air (3.66 m in 3D).
- [ ] **3.** The organ's line within 0.6 s of the third note (about 3 s).
- [x] **4. Owner's decisions:** the two temptation lines, the three confessions, the Violet Rift line behind the visitor's back, one no at most on the walk home.
- [x] **4.** The nine no lines approved, recorded and in `manifest.json` (`tools/voice/check.mjs` at 0 missing).
- [x] **4.** The five new takes approved by the owner; each heard to play in the full night (logged, not listened to).
- [x] **4.** Walk home: a mixed ticket hears two yeses and one no, an all-no ticket only `you didn’t look at the sky today.`, all with their takes.
- [x] **4.** Violet Rift walked away from in the full night: the line comes from behind, the small one out of the picture.
- [ ] **4.** By ear: the nine no takes (`r23/V/audition-nine.m4a`).
- [x] **5. Pyramids:** `listen.` after 18.5 s, or 25.5 s for someone who has never pulsed.
- [x] **6. Teach-no:** nobody within 0.8 m of the sightline, both turns framed; a turn that was hidden is turned again (stream L).
- [x] **7. The cord:** nothing let go on stopping (stream T); villa and Neon Spires turns round; the hold is one U.
- [x] **7.** The held loop hangs at its side, the owner's choice (`r23/playthrough/hold-compare.jpg`).
- [x] **8. Pursuit:** stairs and walking p95 at 3.0 m or less in Grove, Apex, Sanctum and Spires (stream L).
- [x] **9. The way home:** one bead, the small one's look along the cord, the deck running back on the first steps.
- [ ] **9.** Five unbriefed players; and the rewind by ear.
- [x] **10.** The bell first at Vesper Falls; a still kept at each question; the Gallery's one who turns 1.4 m off the gold.
- [x] **Performance:** the Skymall's entry freeze 281 to 184 ms on the merge; base-game frames unchanged (24 of 32 identical, at most 3/255, as round 22 against itself).
- [x] **The last black:** a key from 14 s on brings the title at 17 s; none is lost, and a held key does not end it.
- [ ] **11.** Human voice, production build.

## 15. Round 24 (the ranked fixes in `analysis/qa/cord/r23/REVIEW.md` and the loading display)

`[x]` measured or seen on the merge in a short scripted run (`analysis/qa/cord/r24/playthrough/`) unless a stream is named; `[ ]` missed, or still to do. No full night was played on the merge (owner's decision).

- [x] **1. Walk home:** a mixed ticket hears three lines and an all-no ticket one; one small one, whole in the picture and facing the visitor for all of each. Full nights of both on stream H's code, not on the merge.
- [x] **2. Waits:** Terrace, looking at the floor (first meeting, Spores, Masks) and up the Chromatic Spires' steps, all unaided. 0 of 29 on stream L's own full night.
- [x] **3. On the move:** 5 of 6 said while walking, facing within 0.7 rad and framed after. Silver Pools is not asked of someone who never stops.
- [x] **4. The cord:** nothing cut in the villa's six look-backs. Apex 0.21 m at the tightest (stream T).
- [x] **5. Guards:** the owed bead, the Falls line, one reload.
- [ ] **5.** The glance home seen by someone who sets off at once (in the picture 6% of it).
- [x] **6. Harness:** steps back when stuck (Lunar Rotunda crossed); logs when words come up.
- [ ] **6.** 33 of 33 crossings in one night.
- [x] **6.** Local production build: loads, Story Mode begins, no errors.
- [x] **Loading:** shows for rooms new to the browser, never for the same rooms after a reload.
- [ ] **Loading:** by the owner's eye; Safari and Firefox.
- [ ] A night by hand: both endings, and the all-no walk home.
- [ ] By ear: everything.
- [x] Phone shape: the Valley's and the Villa's questions; the walk home, its hood in the picture for every answer.
- [ ] Phone shape: the whole of it in the picture on the walk home. And a real phone.
- [x] Staying: the fresh step, the hold, the three days, the new night.

## 16. Round 25 (the owner's verdict: `analysis/qa/cord/r25/OWNER-DECISIONS.md`)

`[x]` measured or seen on the merge in a short scripted run (`analysis/qa/cord/r25/merge/`) unless a stream is named; `[ ]` the owner's to judge, missed, or still to do. No full night (owner's decision). Where sections 0 to 15 speak of the tear, the ghosting or a question passed over, this section replaces them.

**Approved by the owner** (`analysis/qa/cord/r25/OWNER-DECISIONS.md`)
- [x] The car, as the standard for every other object.
- [x] The effect that brings things through.
- [x] The pulse sound: A, the backwards piano.
- [x] The arch hold and the teaching.

**Yes and no**
- [x] Both lessons are shown with the keys and taken only from the visitor's own pulses.
- [x] A question left alone is asked again after its reply to silence.
- [x] The arch is held and let go by two pulses in six of the nine question rooms; all nine on stream Q.
- [x] A reload, the ticket file, going back, `]`, the Atlas, touch and a pad all lead back to the question (stream Q).
- [ ] A lesson left alone for its whole 60 s in its room.

**What comes through**
- [x] The car comes, stands and goes in Silver Pools, wipers going, evenly through the water.
- [x] Nothing of it is left after leaving the room or Story Mode.
- [x] The Terrace table is there at both chairs, with and without a pulse (stream E).
- [x] Every thing that can come through has a new model: 25 rooms, the shoes, the tall one's lamp, the room below (`r25/merge2/check.json`).
- [x] Each loads, comes through with the effect, and leaves none of its stand-in once loaded; no errors.
- [x] No frame over 21 ms from the pulse on; the heaviest three add 0.2 to 0.9 ms a frame on the laptop.
- [ ] By the owner's eye, each against the car: `r25/owner-reel/objects/gallery-phone.mp4`, `gallery.jpg`, and the 28 clips. codex passed none of them close up.
- [ ] The coats in Vestments: partly hidden by the gowns on the way in. Move the board?
- [ ] The chair in the room below: hard to make out through the disc's green haze.
- [ ] The primitive stand-ins never seen: they still show if a pulse comes before the model has loaded, likelier now that the files are larger. Try a slow connection.
- [ ] Frame rate and loading on a phone and a slower machine.

**Sound**
- [x] The new sound is on, ends with the picture and stops with the room.
- [ ] By ear: the heart against the rest late in the night; whether any warble is left.

**Loading**
- [x] Not seen before 430 ms: two cold rooms, and nothing for a quick one.
- [ ] The browser's `glGetProgramiv` warnings (1 run in 6 on stream S; none seen here).
- [ ] Safari and Firefox.
