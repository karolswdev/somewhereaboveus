# Silver Cord handover · 22 December 2026

[Visitor guide](guide.md) (no spoilers) · [Story bible](story-bible.md) · [Engine contract](story-engine.md)

**State.** Branch `story/silver-cord`, round 25 merged, both parts: O, E, S and Q, then every other object made as the approved car was (MA, MB, MC). Checked in short focused runs; the production build was last made before the second part. No full night, by the owner's decision. Never pushed. The owner approved the car, the effect, the pulse sound (the backwards piano) and the arch hold. **What waits for the owner's eye now is the objects:** `analysis/qa/cord/r25/owner-reel/objects/`. Production is unchanged.

## What it is

**Spoilers in this section.**

1. You have left your body for one night. A cord of light ties you to where you really are, and it grows heavier through 34 rooms.
2. Every room is somebody's copy of an ordinary place, recorded over the tape that still holds the original. The picture always keeps its VHS look.
3. Your pulse (**E**) lets the older recording through: an ordinary object comes up in the room like a photograph, stands there solid for two seconds with its ordinary sound, and goes.
4. The hooded residents let their cords go and forgot. One small one follows you and asks nine questions about your own life; you answer with one pulse or two, and the arch to the next room waits until you do.
5. At the World Disc you look down at an empty chair, a lit screen and a window at the real hour. In the maze you either walk on through a gold arch, which is staying, or walk back along the cord while the night rewinds, which is going home.

## Play a clean game locally

Use Node.js 22.12 or newer and Chrome.

```sh
git switch story/silver-cord
npm ci
npm run dev
```

Open the address Vite prints and choose **Story Mode**. Wear headphones; the first seconds are black with sound only, and sound needs a first click or key.

- The ticket is kept in the browser's storage for that address, so another port is another ticket. A private window is always a clean game.
- To clear a ticket on the same address, open **Ticket** on the title or in the Dimension Atlas and choose **Start over**. **Download ticket** first if you want it back.
- A ticket that ended by staying leaves one flag behind when it is erased (`skymall.silverCord.stayed`), and the next night shows it. Remove that key in the browser's storage for a night with no history at all.
- The story reads the device's clock. The window at the World Disc follows the hour, and a ticket that stayed changes over the three later calendar days on which the game is opened.
- `npm run build` and `npm run preview` give the production build. In round 24 it was made and opened locally (`r24/playthrough/built.mjs`), and Story Mode begun on it.

## Module map

All of it is in `src/cord/`. The contract for each is in [story-engine.md](story-engine.md).

| File | What it is |
| --- | --- |
| `script.ts` | Every word and every beat: the route, the lines, the questions, the recalls. |
| `director.ts` | The story. Dresses each room, gives the pulse its meaning, stages the World Disc, and decides what changes after an ending. |
| `scene.ts` | What the small one says and asks in the room the night has reached, and the one control letter. |
| `passage.ts` | The last room: the gold arch, the walk back, the rewind, the way home, the last black. |
| `state.ts` | The ticket: its fields, validation, storage, the count of days and of time away. |
| `ticket.ts` | The Ticket panel: download, load, start over. |
| `strip.ts` | How the older recording comes, stands and goes; the breath of snow where there is none; the gilding. |
| `ghost.ts` | Draws the older recording's things into the room at their depth, lit by it, before the film. |
| `hold.ts` | The arch held while the room wants an answer. |
| `below/turn.ts` | What a pulse sounds like. `turning` is the switch. |
| `leaks/wipers.ts` | The car's wipers, and the light in it. |
| `thread.ts` | The cord's live end: the 2.4 m chain from the hip, flight, rides, the pull along the walk, `along`, `kick`. `burden` is the weight on flight. |
| `route.ts` | The walk as a record: crumbs laid, smoothed, locked, reeled in, loops let go, thinned, sampled. |
| `drape.ts` | Floor heights for the cord and stair spans, written to the ribbon. |
| `strand.ts` | What the cord is drawn with. |
| `relief.ts` | The built floor of a room read from above, so the cord lies on stairs and kerbs. |
| `listeners.ts` | The hooded ones: who dips, who turns, the small one, the tall one, the walk to the edge. |
| `footing.ts` | Where anybody can be stood or walked in a room. |
| `rounds.ts` | Two residents on a line of their own: the one in the Skymall's glass, the one in the Ochre Basin. |
| `ways.ts` | The gold prints inward, the extra trail to somebody's feet, the blue prints out. |
| `trail.ts` | The walkable floor and the print meshes the trails are made of. |
| `below.ts` | The sound layer: heart, leaks, the deck's clunk. |
| `below/sounds.ts` | One recipe for each of the thirty ordinary sounds. |
| `below/voice.ts` | The small synth those recipes are written with. |
| `leaks/index.ts` | `leakObject(room,w)`: the room's ordinary object, if the script gives it one. |
| `leaks/one.ts` … `seven.ts`, `kit.ts` | Each object's primitives: its place, box and fallback. |
| `leaks/real.ts` | Swaps in the photoreal `public/models/cord/leak-<room>.glb` when it arrives. |
| `real.ts` | Loads and frees the other real models (`room-below.glb`, `lamp-desk.glb`). |
| `disc.ts` | The room below the World Disc and the overlooks: real furniture on its own lit stage, laid into the dream. |
| `lamp.ts` | The tall one's lamp in the observatory. |
| `small.ts`, `glide.ts` | The small one as a being of its own, and how it moves. |
| `speech.ts` | The small one's voice (`public/voice/small/`). |
| `welcome.ts`, `wonder.ts`, `overlook.ts`, `pull.ts`, `shed.ts` | Staying's gold arch; the wonder rooms' bloom; the overlooks; the two pulls; the dropped cord and the stub. |
| `abyss.ts` | Stars and dust under the horizon, so there is somewhere for that room to be. |
| `slate.ts`, `slate.css` | Words on the picture: the counter, a line, a question, the one word, a letter, the last black. |
| `recall.ts` | The stills kept for recalls, and laying one over a later room. |
| `stops.ts` | Falling water that stops. Unused since round 21 (Vesper Falls keeps running). |

## Checks

All of them drive the game in Chrome with Playwright. Start Vite on a port of your own and pass it as `SKY_URL`; the scripts open `?audit`, which exists only in development. The default port differs from script to script, so always pass it.

```sh
npx vite --port 5391 --strictPort
SKY_URL=http://localhost:5391 node analysis/cord-trails.mjs
```

| Script | What it does | Writes to `analysis/qa/cord/` |
| --- | --- | --- |
| `cord-trails.mjs [room…]` | Walks every room's gold trail with the engine's own walker and reports whether it reaches the next arch. No rendering. A few minutes for all 34. | nothing |
| `cord-run.mjs [walk\|disc\|home\|stay]…` | The first eight rooms on foot with real keys, then a ticket jumped to the World Disc and the maze for both endings, a later day and a new night. | `run/` |
| `cord-run.mjs night` | One continuous night from an empty ticket through all 34 rooms at walking pace (`cord-night.mjs`). `ROOMS=`, `FROM=`, `STOP=` narrow it; `OUT=name` redirects it. About half an hour. | `night/`, with `night.json` |
| `cord-run.mjs after` | Only the second ticket, which stays, and the days after. | `night/` |
| `cord-run.mjs nopulse` | A visitor who never finds the pulse: when the letter appears. | `night/` |
| `cord-strip.mjs tape\|dead\|zero` | The pulse frame by frame at fixed stations; the observatory's dead pulse; and that a room at level 0 draws the same frame before and after a pulse. `OUT=` redirects. | `tapeover/` |
| `cord-leaks.mjs [room…]` | Every ordinary object seen from the prints: arrive, walk, glance, close, and contact sheets. `LOOK=solid\|ghost\|pulse`. | `leaks2/` |
| `cord-disc.mjs [look\|hours\|play\|phone\|free]…` | The edge of the World Disc at four hours, played through to the word, on a phone viewport, and that nothing is left in Free Explore. `HOURS=` narrows it. | `disc2/` |
| `cord-rewind.mjs [walk] [home] [stay]` | The last passage: the walk back, the way home to the black, and the gold arch. `FROM=`, `INTO=`, `OUT=`. | `rewind/` |
| `cord-thread.mjs [room…]`, `cord-thread2.mjs [room…]` | The cord in several rooms and states, with measurements. | `thread/`, `thread2/` |
| `cord-sounds.mjs [--wav dir] [--sheet file]` | Renders every sound offline and meters it. Needs no Vite. | `below/`, `below.png` |
| `cord-probe.mjs`, `cord-probe-rooms.mjs` | Scratch probes for the cord. Not checks. | optional |

The folders `strip/`, `strip2/`, `leaks/`, `disc/`, `listeners/`, `slate/` and `thread/` hold stills from earlier builds. **`run/`, `strip/` and `strip2/` show the first build's stripped picture, which the owner rejected. Do not take them as reference.**

## Round 25, second part (22 December 2026): the objects

`cord/r25-MA`, `-MB` and `-MC` merged with `--no-ff`; the only conflicts were in `CREDITS.md`; `npx tsc --noEmit` 0 after each. Checked on port 6210 with the scripts in `r25/merge2/`.

**For the owner:** `r25/owner-reel/objects/`: 28 clips with the game's sound (`01-mop-mall.mp4` to `28-room-below-disc.mp4`), `gallery.jpg`, and `gallery-phone.mp4` (all of them, 4 minutes, 27 MB). Rebuild: `serve.mjs` in `r25/merge/` with `PORT=6210`, then `node objects.mjs <dir>` and `python gallery.py <dir> <work>`. In these films a pulse keeps the thing for 8 s; in the game it is 2. The small one is hidden. The last clip draws the lens in, which the game does less.

| What | Result (`check.mjs`, `arrive.mjs`) |
| --- | --- |
| Things with a new model | all 25 rooms the script gives a thing, plus the shoes in Vestments, the tall one's lamp, the room below |
| Loaded, nothing of the primitives left once loaded | 25 of 25 rooms; no page errors, no failed requests |
| Longest frame in the 2.3 s from the pulse | 20.9 ms at worst (60 Hz) |
| Heaviest three, frame without a limit, before and during the pulse | coats (133,311 triangles) 2.4 and 2.8 ms; wedding chairs (111,560) 2.1 and 2.3; aeroplane seats (111,020) 2.6 and 3.5. The car (118,286) 2.3 and 3.0. On the owner's laptop only |
| Coming into a room | one more stop of 80 to 140 ms than with the old files, while the picture is still dissolving; nothing over 40 ms once the room is up. Local files: a real connection was not tried |

**On an old model:** nothing that can be seen. `leak-reservoir`, `leak-bubbles` and `leak-spores.glb` are old, but the script gives those rooms no thing.

**What still falls short**

- codex never passed one of them close up. It passed set MB at playing distance; it failed A's and C's, whose fixed versions it mostly did not see again.
- Cloth is behind the hard things: blanket and pillow, the folded mackintosh, the tea towel, the two alike hoods, the puffer. Toast, napkin and the carved pew ends are simple.
- In Vestments the hanging gowns and a robe stand hide part of the coats on the way in. Moving the board is the owner's word.
- At the World Disc the disc's green haze lies over the chair and its cardigan, so they are hard to make out from the edge.
- The torch lights the tent and not the grass (the effect never lights the room's own ground).
- The primitive stand-in still shows if a pulse comes before the model has loaded, and the files are now 4 to 27 times larger, so on a slow connection that is likelier than before. `shoes.glb` has no stand-in: if it fails there are no shoes.
- Over the 60,000 triangle aim: coats, wedding chairs, seats, bicycle, bed, lane rope, case, breakfast table, room below, fence, pavement, tent. Over 4 MB: coats, bicycle, pavement, room below, street, seats.
- The seven things of Act I show only to somebody who comes back to those rooms later in the night.

## Round 25 (22 December 2026): merged, focused checks only

Built from the owner's verdict after playing (`analysis/qa/cord/r25/OWNER-DECISIONS.md`). Merged O, E, S, Q without conflicts, `npx tsc --noEmit` 0 after each; then S's `wiring.patch` and O's `for-E.patch`. What it does is in [story-engine.md](story-engine.md), "Round 25". Evidence: `analysis/qa/cord/r25/{O,E,S,Q}/` and, for the merge, `r25/merge/` (Vite on 6120, `serve.mjs`).

**The owner's reel** (`r25/owner-reel/`, rebuilt by `merge/reel-car.mjs`, `reel-pulse.mjs`, `film.mjs`, `turn.mjs`, `labels.mjs`, `reel.sh`, `concepts.mjs`): `car.mp4`, `pulse-sound.mp4`, `yes-no.mp4`, `concepts.jpg`. The car is only in Silver Pools in the game; the Skymall part of `car.mp4` is staged for the film and says so.

| What | On the merge |
| --- | --- |
| Lessons | `can you see the gold.` with one key, `is it raining here.` with two; each taken only from the visitor's own pulses |
| Asked again | Pyramids: `listen.`, then the question again 16.5 s later, answered |
| The arch held | Curtain, the `pool` room, Evapopark, Villa, Masks, Terrace: held 7 s of pushing, small one in the picture in every sample from 2 s, let go at once on two pulses, crossed. The Villa, Masks and `pool` runs were before the last fixes |
| The car, effect and sound together | Silver Pools, outside and from the back seat with the wipers going; staged in the Skymall |
| Loading, two rooms new to the browser with every shader new | room drawn after 1.3 and 1.8 s; first visible 430 ms after it was asked for. A room drawn in 0.2 s showed nothing |
| Leaving Vesper Falls 0.9 s after the pulse | the bell and the lowered room stop with it |
| Leaving Story Mode with the car through | nothing left behind |

0 page errors in all of these.

**Fixed on the merge.** codex reviewed the four streams together (`merge/codex-1.txt`) and then the fixes (`merge/codex-2.txt`).

- The object's sound ended about 0.35 s before the picture. A held pulse asked for again could sound on for half a minute after being let go. A pulse's sound went along into the next room. A bell decoded late rang early and ended late.
- Coming down from the air behind a held arch threw the visitor forward (48 m/s in `merge/sims.mjs`, now at most 1.3).
- An answer to a question carried into another room could start that room's encounter. The first lesson could begin over what the pulse had brought.
- The loading display did not wait for the shaders of what lies under the room.
- The car broke into bright sparks as it came and went through the water.

**Still open after round 25**

- **Nobody has listened to any of it.** Sound was judged by levels only. On a late ticket the heart (below 90 Hz) is far louder than the rest of the mix (stream E: about 16 dB), and this has not been changed.
- If a warble is still heard on a pulse, it is the base game's own resonance, which story mode shares with Free Explore. It was left alone.
- With Dream Time held at a held arch, the room's sound can stay a little too low until Dream Time ends (codex 1, item 4; left).
- The car: 118,286 triangles against an aim of 40 to 90 thousand; at the far left of the alcove its inner edges show; frame cost is in the second part above.
- The primitive stand-in shows if a pulse comes before a model has loaded.
- At Vesper Falls the small one is in the picture for only half of the 2.5 s after it speaks to somebody who keeps walking (Q).
- Not tried: a whole night, a lesson timing out, the Apex and the tall one's lamp with the new sound, a real phone or pad, Safari, Firefox.
- `analysis/cord-strip.mjs` still tests the old tear.

## Round 24 (22 December 2026): merged, focused checks only

The ranked fixes of `analysis/qa/cord/r23/REVIEW.md` and the loading display (`r23/OWNER-DECISIONS.md`, whose last section says: no full night in this merge). Merged T, L, H, X without conflicts, `npx tsc --noEmit` 0 after each. Then wired: H's patch to `Listeners.last()`, `regard()` called directly, the lamp's line on `Slate.ready`. What each stream built is in [story-engine.md](story-engine.md), "Round 24". Evidence: `analysis/qa/cord/r24/{T,L,H,X}/` and, for the merge, `r24/playthrough/` (Vite on 6021 by `serve.mjs`, the build on 6020). 0 page errors.

| What | On the merge |
| --- | --- |
| Walk home, mixed ticket (started from three rooms, then the maze) | 3 lines, each 68 of 68 samples whole in the picture, face at most 0.15 rad off, 2.75 to 3.25 m, no extra wait; one small one in the stills |
| Walk home, all-no ticket (set up the same way) | 1 line, 66 of 66, 0 rad off |
| Terrace, sat looking at the table and at the floor | `it can stay this hour.` 5.0 and 4.9 s after the chair, unaided |
| Looking at the floor (-0.62): first meeting, Spores, Masks | 5.8, 4.5 and 6.2 s, unaided |
| Chromatic Spires, walked to the steps, looking up or level | said in 5 of 5; 3.5 s after stopping at the slowest |
| Questions and recalls walked straight through (6) | 5 said, facing within 0.7 rad, framed for all of the 1.8 s after; Silver Pools not asked |
| Villa, six recorded look-backs | nothing cut |
| Bead owed, Falls line under failed bells | still sent after the bead home; 1.63 and 2.77 s |
| The last black | a key at 15.5 s answered at 17.0 s; two at once, one navigation |
| Lunar Rotunda | the harness caught on the stair post, stepped back and crossed on foot |
| Walk home on a phone shape (390×844), from the line and from the entrance | 3 lines each, hood in the picture for all of each (0 of 68 from the line before the fix below); the stricter whole-in-the-picture test fails in most samples |
| Questions on a phone shape | Villa 6.7 and 7.5 s after stopping; Valley about 5 s in, stood at the entrance |
| Staying, a second ticket | halted 6.49 m off, held 4.5 s with nothing, stayed 0.45 s into a fresh step; `let me hold it once.` framed at 3.25 m; three later days and a new night as before |
| Loading, on the production build | shown for three rooms new to it, not for the same three after a reload; longest still moment 17 ms |
| Loading, every program made new (dev) | shown throughout in Masks, and in Sanctum and Masks as the story dresses them; longest still moment 367 ms, as it comes up |

**Fixed on the merge** (`listeners.ts`, found by codex, `r24/playthrough/codex.txt`)

- On a narrow screen, somebody who walked to the line and turned home had the small one behind them for all three answers. It now keeps 1.15 m to the side until it is before them. Reproduced in the browser, then fixed (`tall-before/`, `tall-after/`).
- The glance home could turn it away as the first answer began, for somebody who had backtracked and set off early. It now gives way to the answer. Reproduced by codex in a simulation only.

**The harness** (`r24/playthrough/cord-run.mjs`, `cord-night.mjs`): when it is stuck on the gold it steps back and goes round (logged in `backs`); distance, framing and facing are logged when words come up (`up`); the Terrace wait is counted; the walk home is logged frame by frame. The step back was run in the Rotunda only, so 33 of 33 crossings is still unproven.

**Not checked on the merge:** a whole night, a night of noes from the start, Apex's bend, and anything by ear.

**Still open**

- Someone who never stops walking is not asked at Silver Pools (and, from stream L, in the Valley). At Vesper Falls and the Terrace the small one can leave the picture just after it asks (L).
- Seated and looking down more than about 0.55 rad, the Terrace line waits. Pressed against the organ's keys there is nowhere to be seen (L).
- Stopped with a wall or a column filling the picture (easily done on a phone, at the Valley's far arch), nothing is said until they look elsewhere.
- The stay run logged 12 browser warnings, `GL_INVALID_VALUE: glGetProgramiv` (round 23's had none). Nothing was seen to go wrong. Most likely the loading display's question about a program that has just been let go (`Engine.unmade`); not proven.
- The World Disc: it asks with its back turned (staged apart, left).
- Setting off for home the moment the name has gone, the visitor mostly walks past the small one's glance home (in the picture 6% of it on the merge; all of it for someone who stands).
- Backward from the maze's entrance can reach the arch before the first all-no line (codex, older).
- A room's first entry takes 3 to 9% longer (X). Private windows and new browser versions count as new. Safari and Firefox were not run.

**The owner's verdict after playing round 23, answered in round 25** (full text in `r23/OWNER-DECISIONS.md`): yes and no are never taught, and a question must be asked again until it is answered; the ordinary objects look like cheap low-poly assets; the effect that brings them through looks bad; its hiss and warble are hated and are to be replaced (the objects' own sounds stay).

## Round 23, the full night (22 December 2026)

`analysis/qa/cord/r23/playthrough/` (Vite on 5980, `serve.mjs`; harness `cord-run.mjs` and `cord-night.mjs`, copied from the merge; `REPLY=off:2,hear:2` answers those questions otherwise). `night/` and `run.log` are the final code; `night-run1/` and `run1.log` are the night before the Violet Rift fix; `allno/` is the all-no walk home, `nos/` the other two confessions. `sheets/` has every still of each act (title, ticket panel and typed-word frames left out). 0 page or console errors in all of them.

| What | Bar | Result (final code) |
| --- | --- | --- |
| Rooms reached on foot | all | 32 of 33 crossings. In the Lunar Rotunda the harness, after walking backward to look at the cord, ended on the wrong side of the stair's rail and steered into it. The first night made all 33, and the Rotunda alone 3 of 3 |
| Waits needing help | 0 | 0 of 28 (the 27, and the Spores' line, new) |
| Framed lines, in 3D | 4.5 m or less | 36 of 36, most 4.34 m |
| Said out of the picture | by design only | the Valley's overlook, the look-up, the Violet Rift's line, the name, `you have been gone …`; the organ's line is seen to the breast |
| World Disc, walked to | asked | the room came up, `who’s down there.` framed at 4.06 m (3D), the word taken |
| Walk home, mixed ticket | two yeses, one no | `you didn’t look at the sky today.`, `someone expects to hear from you.`, `you have eaten.`, all voiced |
| Walk home, all no | one line | `you didn’t look at the sky today.`, voiced, and nothing else |
| New lines, voiced | all | Spores (in the air, 3.58 m), Terrace sat (2.2 m), the three confessions, Violet Rift from behind |
| Pyramids | about 18 s | `listen.` 18.5 s after the question |
| The hold | at its side | as `r23/T/hold-spec.jpg`; `hold-compare.jpg` puts them together |
| Staying | a fresh step | halted 6.49 m off, held 4.6 s with nothing, stayed 0.44 s into the fresh step |

"Voiced" means the take was really played by the game's voice (logged from it). Nobody has listened.

**Fixed in this pass**

- **The title after the last black** (`passage.ts`). What stream L saw was a night that did *not* go back to the title: a key pressed before 17 s of the black was dropped without a sign, though everything there is up from 14 s. L's harness pressed once, close to 17 s. A press from 14 s on is now kept and answered at 17 s; earlier ones still do nothing. A key only held down (W, from the walk home) no longer ends the black by itself. `black.mjs` reproduces it.
- **The Violet Rift line is said from behind** (`director.ts` `converse()`, `Listeners.lets`). In earlier full nights the small one overtook the visitor and said it in view, 3.2 m ahead. While that question stands and they walk off, it now stays behind them. Answered on the way, or stopped, it comes round as before (`off.mjs`: pulse, two pulses, a stroll, a stop, a sprint).

**Known, left**

- In the Spores, someone who comes down before the line and then keeps looking more than about 30° down at the floor does not hear it until they look up: at that angle its hood is out of the picture wherever it stands. Risen, or looking anywhere higher, it comes by itself (the first night's one helped wait).
- A pad's press kept from before 17 s and another on the very frame of 17 s ask for the reload twice (codex). One reload results.

## Round 23 (22 December 2026): merged, focused checks only

Items 1 to 10 of `analysis/qa/cord/r22/REVIEW.md`, the owner's four story decisions (`r22/OWNER-DECISIONS.md`) and the performance pass. Five streams merged in order T, L, S, V, P with no conflicts; `npx tsc --noEmit` 0 after each. Evidence: `analysis/qa/cord/r23/{T,L,S,V,P}/` and, for the merge, `r23/merge/` (Vite on 5970, `serve.mjs`).

- **T, the cord:** stopping never lets a leg go, turns are arcs, the robe clearance is eased, one clean held loop, a bead home and the deck heard running back.
- **L, the small one:** `Listeners.speakable`, one 3D test of whether it can speak; the organ and the Chromatic Spires staged; it follows off ledges; it looks along the cord home; the Gallery's one who turns is by the gold.
- **S, story:** a forgiving World Disc, the owner's lines, the Violet Rift line behind the visitor's back, two yeses and one no on the way home, the bell fetched first, a still kept at each question.
- **V, voice:** five new takes, not yet listened to by anybody. `r23/V/audition.m4a` plays them between shipped lines.
- **P, performance:** a room's programs compile side by side; the small one is drawn once unseen; less garbage a frame.
- **Integration:** the Pyramids' own wait (`stands`), a rise that still counts once landed (`rose`), the Terrace's and the tall one's lines on `speakable`, the bead and rewind wired in `passage.ts`, P's patches for `ghost.ts` and `route.ts`, and the walk-home no lines. A codex review of the merge (`r23/merge/codex.txt`) found six defects; five are fixed: the tall one's line can no longer come after its lamp has gone (looked away from, nothing is said and another pulse brings it back), the rewind waits up to 0.8 s for its sound, the small one looks home exactly when the bead goes, sitting no longer shortens the speaking range, and the first-pulse rehearsal draws what is out of the picture too.

**The nine walk-home no lines: approved and recorded**

- Text: `plainNo` in `src/cord/script.ts`, the Recommended column of `analysis/qa/cord/r23/WALK-HOME-LINES.md`, approved by the owner. Which one is said when there are several: `spares`, just below it, the owner's order.
- Takes: nine files in `public/voice/small/`, keyed in `manifest.json` by the same text with the curly apostrophe (’). Every treated take was transcribed and scored against the same words with the "n’t" or the "d" lost (`r23/V/judge-nine.py`); all nine keep them, "you’d" included. Nobody has listened to them yet: `r23/V/audition-nine.m4a`, details in `r23/V/TAKES-NINE.txt`.
- `node --experimental-strip-types tools/voice/check.mjs`: 0 missing. Thirteen takes of replaced lines show as `UNUSED`.

**Focused checks on the merge** (no full night; 0 page errors)

| What | Result |
| --- | --- |
| World Disc, stopped 0, 0.35, 0.55, 0.75 and 1.0 m short, eye 0 and ±0.04 m | asked in 15 of 15, never sank; a walk that stopped 0.9 m short was asked; never began from 45 places on the stair and the gold |
| Organ, Masks, Chromatic Spires, unaided | said at 1.54 m, 3.86 m and 3.66 m (3D), 3.3 s after the third note, 6.8 s and 6.1 s into the room; again unaided on foot in a six-room route |
| Pyramids | `listen.` 18.5 s after the question, 25.5 s for someone who has never pulsed |
| Terrace | `it can stay this hour.` once in each of three set-ups, framed, at 4.5 m or less |
| Violet Rift | `it’s still there.` once, 11.03 m from where it was asked, the small one out of the picture |
| Spores | `you don’t weigh anything here.` while risen, and after landing |
| Three confessions | each said, framed, in its room |
| Walk home (before the nos were recorded) | a no read without a take, then two voiced yeses, 10 s apart; the stills were those kept at the questions |
| Falls, observatory | the bell, then the line; `it left the lamp on.` framed |
| Cord | villa and Neon Spires turns round; the hold one U, drained 3.16 s after the line, view leaves at 6.62 s; one bead, 39 m in 2.0 s |

**Performance, round 22 against the merge** (longest frame on entering, same machine; "new" is with shaders it has never compiled, one run)

| | Round 22 | Merge |
| --- | --- | --- |
| Skymall, three runs | 284, 282, 278 ms | 186, 189, 178 ms |
| Skymall, new | 308 ms | 295 ms |
| Processional Way in the story, three runs | 230, 219, 228 ms | 155, 165, 165 ms |
| The Anointing, new | 1810 ms | 855 ms |
| Luminous Sanctum in the story, new | 3598 ms | 1695 ms |
| First pulse, Sanctum, new | 240 + 349 ms | none over 9 ms |
| First pulse, Processional Way, new | 84 to 112 ms, four times | none over 9 ms |
| Main thread standing, Skymall / Processional Way | 2.2 / 1.7 ms | 2.1 / 2.1 ms |

Eight base-game rooms, 32 fixed-clock frames: 24 identical to the pixel, largest difference 3/255, the same as round 22 against itself. P's `ghost.ts` and `route.ts` patches change nothing more than two runs of the same build do (15 story frames).

**Still open after round 23**

- Nobody has listened to the nine walk-home takes in the game, or to the rewind sound. (The owner approved the five new takes.)
- The held loop hangs at the small one's side, its outer end about 0.2 m clear of the robe: the owner chose this over `r23/T/hold-variant.jpg`.
- From some angles a step edge hides the tip of the villa's hairpin. Bends can be tighter than 0.16 m for a moment while the small one passes through one.
- At the organ the line comes about 3 s after the third note, not 0.6 s: it has to come round first.
- Stopped at the World Disc by being put there, the small one can still be on its way when it asks. On foot it is in the picture.
- Someone sprinting off can see a line begin past 4.5 m (words come up 0.35 s after they are sent).
- The Processional Way costs about 0.4 ms more of main thread a frame than round 22 (1.7 to 2.1 ms).
- Someone who first pulses in the maze itself, without the cord in sight, does not get the second bead that is otherwise owed: the bead home takes its place (codex, item 4; left).
- Five unbriefed players for the way home; a human voice; a production build.

## Round 22 (22 December 2026): merged and played through

Plan: items 1 to 10 of the ranked fixes in `analysis/qa/cord/r21/REVIEW.md` (item 11 waits for the owner, see `analysis/qa/cord/r22/OWNER-DECISIONS.md`). Three streams merged in order T, L, S with `git merge --no-ff` and no conflicts; `npx tsc --noEmit` 0 after each. Stream reports and evidence: `analysis/qa/cord/r22/{T,L,S}/` (untracked, images ignored by git).

- **T, the cord** (`thread.ts`, `strand.ts`, `route.ts`, `drape.ts`, `rounds.ts`, `shed.ts`): `Thread.hold()` (the held loop), rounded corners and hairpins, the Act I passer looking at the real cord, the corner swing, the owed second bead, the coil at radius 0.34 m.
- **L, the small one** (`listeners.ts`, `glide.ts`): one speaking range (3.2 to 4.4 m), the first meeting's fixed place, the clear teach-no place, routing round and down ledges, the coil recognised (`grieve`).
- **S, story timing** (`director.ts`, `scene.ts`, `passage.ts`): quick no-pairs heard during a question, the hold timed (lit 3.2 s, drain 2.2 s, 0.8 s dark) and fetched nearer, teach-no staged clear, the goodbye's `lead` 2.95 s, the Falls' bell on the first pulse, the Disc's 5 s of looking.
- **Integration:** `passage.ts` calls `thread.hold()` directly (the streams' guard removed); `director.ts` sets `listeners.known=d.known` before `attach`, so `'met'` is kept with the ticket; `scene.ts` `reach` 5.5 → 4.5 m, the one speaking range; `passer(w,e,this.thread)`. Two fixes found in the play-through, both in `listeners.ts` `follow()`: a place reached with something to say but not framed from for 1.5 s is given up and not chosen again until the visitor moves 1.6 m (it had stood at the Sea of Pyramids and the Terrace in its place, framed-false, for ever); and a place it has kept moving toward for 2.5 s without coming 0.3 m nearer is given up too (it was pushed to and fro behind the Fountain of Masks' colonnade).

**Merged play-through** (`analysis/qa/cord/r22/playthrough/`, round-21 harness copied there with port 5950, Vite via `serve.mjs`): `OUT=r22/playthrough/night FULL=1 node analysis/qa/cord/r22/playthrough/cord-run.mjs night after`. Three full runs were made; `night/` and `run.log` are the third (fresh ticket, all 34 rooms on foot, home ending, a second ticket that stays, three later days, a new night, about 35 minutes, 0 page or console errors). `night-run1/` (before the two `follow()` fixes) and `night-run2/` (the World Disc's edge not reached, below) are kept. Contact sheets per act and of the look-backs and the cord are in `sheets/` (title, ticket panel and typed-word frames left out). `subset/` is a re-run of 14 rooms after the last `follow()` change. Also: `taps.mjs` (answers), `meet.mjs` (first meeting and reload), `stand-probe.mjs` and `disc-probe.mjs` (diagnostics).

- **Answers (item 1):** real E double-taps while `is there a window near you.` stood, 97, 197, 299, 648 and 1099 ms apart, all recorded no; 1299 ms recorded yes (`taps/taps.json`).
- **Speaking range (item 2):** every framed line and question was at 4.5 m or less (35 of 39; max 4.50 m; the four others are said out of frame by design). Waits needing help: 3 of 27 in the third run (the Prism Chapel's line at the organ, the Chromatic Spires recall, the Fountain of Masks question), down from 8 in round 21 and 5 in the first run of this round. The organ and the Chromatic Spires are geometry: at the organ console there is no floor in the picture for it to stand on, and in the Chromatic Spires the visitor is risen 7.8 m above it. The masks wait was the small one caught behind the colonnade with the visitor stopped just inside the door; the second `follow()` fix came after this run. The re-run of 14 rooms with it (`subset/`): 2 of 20 waits needed help (the organ and the Chromatic Spires again), every framed line at 4.27 m or less.
- **First meeting (item 3):** `you still have yours.` at 5.75 s for a visitor standing still, 3.35 m, framed; after a reload in the Processional Way `first` is false and the ticket's `known` has `'met'` (`meet/out.json`).
- **The hold (item 4):** `let me hold it once.` with the small one 3.25 m away, framed; the lit loop reads beside the robe, and 5.4 s after the line the cord is dark in its hands with the view still on it (`night/35-second-ticket-06..07`).
- **Teach-no (item 5):** both teaching questions at 3.38 m, both head turns in clear view, answers unchanged.
- **Vesper Falls, the Disc, the goodbye (item 10):** the bell and bicycle on the first pulse and `someone used to ring back.` framed at 4.29 m; `who’s down there.` at 3.11 m after the room had come up; the small one alone at the sill before the first room comes over.
- **The cord (item 6):** T's F1/F2 test re-run on the merge (`accept/`): far cord mean deviation 0.031 m (max 0.112 m), turn 97.3° laid against 97.4° walked; spinning, strafing and the whole walk moved no crumb (worst 0).
- **Jumps:** none over 0.3 m in view except the first meeting's placement during the dissolve (by design); three 2.6 m moves out of view at crossings. No last-resort recoveries anywhere, the Grove included.

**Still open after round 22**

- The organ and Chromatic Spires waits (above): a player at the organ or high in the Chromatic Spires has to look round or come down before the line comes. It is never said out of frame.
- At the Fountain of Masks, a visitor who stops just inside the door can have the small one caught behind the right-hand colonnade; with the round-22 give-ups it finds another place, but it took 14 to 16 s in the stand-still probe.
- The World Disc's edge test (`disc.ts` `seen`) is strict: standing 0.55 m short of the last gold print at the rim, the room below does not come up until the visitor steps on or rises (run 2: the harness stopped 0.9 m short, nothing was asked, and the home ending could not run). The harness now walks to within 0.35 m. Left as it is; judge by hand whether a player stops short there.
- L's Grove stair gap p95 is 4.14 m (target 4 m) and Apex 5.19 m; T's swing bows about 0.4 m, not 0.12 to 0.18 m (the small swing cannot reach the picture); hairpins of 150 to 165° stay tight (radius 0.07 to 0.1 m); the Neon Spires corner keeps some kinks; points of the cord in the air still move (T's notes).
- The held cord still makes a W (the loop and the drop to the floor), not one clean loop.
- Item 11 (new lines and takes) and item 12 (human voice, production build) are for round 23.
- Two harness-only oddities, not reproduced: in run 2 the walk stalled once on the Lunar Rotunda stair (the harness then travelled on); in run 3, after staying, the visitor rose only 1.3 m beside the tall one in the Skymall (a repeat of the stay rose to 9.6 m as in round 21).

## Round 21 (21 December 2026, evening): merged and played through

Plan: `analysis/qa/cord/r20/PLAN.md`. Five streams merged in order B, A, C, D, E with no conflicts; `npx tsc --noEmit` 0 after each. Stream reports and evidence: `analysis/qa/cord/r21/{A,B,C,D,E}/` (untracked, images ignored by git).

- **A, the small one comes through with you** (`listeners.ts`, `glide.ts`, `footing.ts`, `overlook.ts`).
- **B, the cord as a record of the walk** (`route.ts` new, `thread.ts`, `drape.ts`, `strand.ts`).
- **C, story** (`scene.ts`, `passage.ts`, `script.ts`): speak only in frame, the deliberate stay step, Vesper Falls keeps running with `someone used to ring back.`, teach-no `is it raining here.`, at most three said back.
- **D, props and bugs** (`shed.ts`, `rounds.ts`, `ghost.ts`, `analysis/cord-night.mjs`): the Grove's dead cord across the gold, the mirror-floor passer looks at the cord, the `compileAsync` race ended (`warm`).
- **E, the room below is readable** (`disc.ts`).
- **Voice:** two new takes in the small one's voice, `someone-used-to-ring-back.ogg` and `is-it-raining-here.ogg`, in the manifest (141 lines).
- **Integration fixes:** `listeners.ts` uses `warm` instead of `compileAsync` (D's hand-off); `speech.ts` `heard()` lists `teachNo`; the stay ending's grip moved to one side of the small one so the held cord is not hidden behind its robe.

**Merged play-through** (`analysis/qa/cord/r21/playthrough/`, harness `cord-run.mjs` + `cord-night.mjs` there, Vite on 5930 via `serve.mjs`): `OUT=r21/playthrough/night node analysis/qa/cord/r21/playthrough/cord-run.mjs night after`. One fresh night through all 34 rooms at walking pace, home ending, then a second ticket that stays, three later days and a new night, in about 31 minutes. Page and console errors: 0. Every room was reached on foot. The harness also turned round on every arrival (six frames over 1.5 s), walked backward along the gold looking at the cord near and far, watched the small one every frame for jumps over 0.3 m and for being made visible while in view, and logged every take the voice actually played. Contact sheets per act and for the look-backs and the cord are in `sheets/`; the beat log is `beats.txt`, the raw measures `night/night.json`, the console `run.log`.

- On every arrival from the curtain to the World Disc the small one was behind, in the passage or just out of it, and came on toward the visitor; it was never made visible while in view except at the first meeting, where it is shown during the dissolve on purpose.
- 38 lines were put up, 34 with the small one in frame and within 5.5 m. The four others are said out of frame by design (overlook, City Above Clouds look-up, the name at the gold arch, `you have been gone …`). 37 were voiced, including both new takes; the typed name is never voiced.
- 19 of 27 waits for a line or question were met with the visitor standing still and the small one coming into view by itself within 10 s; the other 8 the harness had to turn to it.
- Teach-no: one pulse, it answered itself with two turns of the head (yaw to -1.25 twice), answers unchanged. Vesper Falls ran through the pulse; the bell came through, then the new line, framed at 5.5 m. Walk home: three answers said back. Stay: halted 6.3 m from the arch, nothing on holding for 4.5 s more, a fresh step stayed in 0.44 s, `let me hold it once.` with the small one 3.4 m away.
- Jumps over 0.3 m: two last-resort recoveries in the Luminous Grove (26 m and 12 m, out of view) after the visitor went down off the boardwalk to the one who turns, and three 2.6 m moves out of view at crossings.

**Still open after round 21**

- The Grove: the small one cannot follow the visitor down off the boardwalk to the one who turns, and is recovered twice (out of view). It also showed outside the railing once.
- The four out-of-frame lines above are by design; if the owner wants them in frame too, the overlook and look-up lines need a different staging.
- A4 is not perfect: eight waits needed the harness to turn to the small one after 10 s of standing (procession line at 3.5 m by design, the organ, Valley, Evapopark, Sea of Pyramids, Chromatic Spires recall, Fountain of Masks question, Terrace).
- The peripheral wisp of the cord (B4) is not in: with the hip 0.7 m below the eye the cord never reaches the forward view. The passer's look is aimed 1.5 m behind the visitor, not at the real cord.
- The procession first meeting is a flag in memory: a reload in the Processional Way treats it as the first meeting again.
- Long stairs and slopes: the small one can trail by up to 8 to 10 m (Terrace, Apex) before it catches up. A sprinting visitor (about 6 m/s) can leave lines unasked.
- Scripts that call `thread.attach(w,{x,y,z})` (`analysis/cord-probe*.mjs`, `cord-thread*.mjs`) break at runtime; they were not updated.
- Not done this round: Neon review of the contact sheets, a hand play-through with sound, a production build.

## What has been verified

Each line says who checked it and how. "This round" means the documentation pass of 21 December, against the working tree as it stood shortly after midnight, on a development server.

**Checked this round**

- `npx tsc --noEmit`: 0 errors.
- `cord-trails.mjs`, all rooms: every trail could be walked through its arch. On the full pass the observatory reported no trail; run alone, twice, it passed. The script reads each room a quarter of a second after loading it, and that is probably too soon on a busy machine.
- `cord-sounds.mjs`: 99 renders, all finite, none silent, none clipping, no nodes left wired. Nobody has listened to them in this round. A meter cannot say whether a kettle sounds like a kettle.
- `cord-strip.mjs zero`: 22 of 34 rooms drew a byte-identical frame without the strip, with it at level 0, and after a pulse, a hold and a dead pulse. The other 12 animate without the clock, so their frames cannot be compared; in those the film uniforms, passes and renderer state were found as they were left. None wrong.
- `cord-rewind.mjs` with `INTO=5`: the walk back took 40 seconds of effort, the answers the ticket held were said back over the picture, the way home passed through the six rooms to the black, and the ticket was `returned` with the time, `get up.` and the word. Through the gold arch the ticket was `stayed`. No page errors. Stills looked at: the rewind bars and double exposures lie over the dream's picture, which is never flattened.
- With the script's default `INTO=9`, the walk-in went straight through the gold arch and the ticket stayed before the walk back began. The default needs lowering, or the walk-in needs to stop short of the arch.
- The Story Mode half of `deploy/verify.mjs` was run once against the development server and passed: a fresh title, the Ticket panel, the opening to the counter reading Skymall, the switch to Free Explore, and **Continue** after a reload.

**Recorded earlier, not repeated this round**

- `analysis/qa/cord/night/night.json` (20 December, 23:13 to 23:42): one continuous night reached all 34 rooms with no page errors, every room's prints were on walkable floor, the small one was standing unobstructed near the door on arrival from the Processional Way on, and the night ended `returned` with `23:37 / get up. / anna`. The second ticket stayed and was opened on eight days. A visitor who never pulsed saw the letter after 36 seconds, and after 13 seconds of a standing question. `director.ts` and `slate.ts` were edited two minutes after that run ended. A shorter run (the opening, two rooms, the stay and the letter) is in `verify/`, made after those edits.
- Stills in `tapeover/`, `leaks2/`, `disc2/`, `rewind/` and `thread2/` were made on 20 December. Three were looked at this round (a ghost held at the Fountain of Masks, the edge of the World Disc at dawn, Silver Pools on arrival) and all are in the dream's film. The rest were not reviewed here.

**Not verified**

- Nobody has played it through by hand, at their own pace, with sound. Every run above is scripted, and looking is steered by the script because a headless page has no pointer lock.
- The production build. `npm run build` was not run, and `deploy/verify.mjs` was not run against any deployed site. Its Free Explore half is unchanged.
- Free Explore being pixel-identical to the release. The zero check compares a story room at level 0 with the same room without the strip; it does not compare against the released build.
- A physical phone, a controller, and typing the one word on a touch keyboard. `cord-disc.mjs phone` uses a touch viewport on a desktop.
- The later days with real dates. They were lived only by overriding the date.
- Downloading a ticket and loading it on another device.
- Frame rate, in any room, on any device.
- `cord-run.mjs` in its default parts, `cord-disc.mjs`, `cord-leaks.mjs` and `cord-thread*.mjs` were not run this round.

## Resume here

1. Play one night by hand from an empty ticket, with headphones, before changing anything. Note the room and the input for each thing that reads wrong.
2. Re-run `cord-run.mjs night` on the tree as it stands, then replace the stills in `run/` (or delete that folder) so nothing of the rejected look is left in the repository.
3. Fix the two check defects above: the wait in `cord-trails.mjs` and `INTO` in `cord-rewind.mjs`.
4. Build, preview, and run the story half of `deploy/verify.mjs` against the preview before any release.

## Round 5: integration (no browser)

Five parts were built without a browser: the voice and the pulse letter, the real room below and lamp, the 25 real leak objects, the small one as a being, and the ending, title and rooms 16 to 20. `npx tsc --noEmit` is at 0 and `npm run build` succeeds (largest chunk 379 kB). `public/models/cord` is 20 MB (`room-below.glb` 4.9 MB, `lamp-desk.glb` 2.5 MB, 28 leak files 11 MB, three of them unused), `public/voice` 2.1 MB. Nothing is fetched at startup or in Free Explore. Renders: `analysis/qa/cord/r5-real-room/`, `r5-real-leaks/sheet.jpg`, `r5-small/`. **The one play-through that checks all of it in the game is [`analysis/qa/cord/FINAL-CHECKLIST.md`](../analysis/qa/cord/FINAL-CHECKLIST.md)**; the two sections below are its sources.

## Round 5: the voice and the pulse letter (not yet heard or seen)

Built without a browser; checked only by `npx tsc --noEmit` and `node --experimental-strip-types tools/voice/check.mjs` (139 lines, every one with a take and a file). In the final play-through, with headphones:

- **The letter, first minute.** After the Skymall's bloom and the instruments' return: `E` in a key cap with `pulse` beside it, low and centred, as soon as you stand within 5.5 m of a hood, or 12 s after the bloom. It stays until the first E, and never comes back that night. Check it does not sit on the line or the stick on a phone (`double-tap  pulse`) and that it fades in, not pops.
- **Processional Way.** With no pulse yet given, it comes back 8 s in, under `you still have yours.`, and goes on the first pulse. From then on no letter for the pulse.
- **The voice.** Each line is heard about a quarter second after its words begin to come up, from the small one's side (turn your head: it should move), never lost at a distance, never over a ghost's sound (the room is drawn back only when no leak is playing). Level of the takes against the room (`LEVEL` in `speech.ts`, now 1.7) and the duck (`UNDER` .72) are guesses: set them by ear.
- **Questions** are voiced when asked and again when the teach question is asked again; replies, recalls, the overlook, the lamp and the cloud lines; `keep it.` / `you’d know it if you saw it.` at the edge; never the typed name at the arch (`wait.` is voiced when there is none); the answers said back on the walk home; `you have been gone …` with the same words on screen as in the voice; `get up.` in the last black.
- **Safari / iOS:** Ogg Opus decodes only on recent Safari. Where it does not, lines are text only and nothing else changes; confirm no error in the console.
- **Free Explore** must fetch nothing from `/voice/` (network panel).

## Round 5: the ending, the title and rooms 16 to 20 (not yet seen)

Built without a browser; checked only by `npx tsc --noEmit`, by reading the code paths, and a node run of `Welcome`'s timeline. In the final play-through:

- **Staying (maze).** Past the small one's line, after the name, the room's hour visibly slows. At 3.4 m from the arch the walk eases out on its own (never into the arch), the view turns round in about 2 s to the small one, which is whole in the picture, walks to the cord, lifts it, looks up, `let me hold it once.` is on screen (and voiced), and the light runs out of the cord in its hands. Then the view turns back to the arch and drifts in; the crossing dissolve plays. No key or stick does anything meanwhile, and a pulse does nothing. If the small one stood somewhere odd: the look-back must not stare at a wall (it aims at the small one's hands; with no small one it is about 3 s). The whole of it should be 12 to 17 s.
- **Staying (Skymall).** You come out 3.6 m in, facing the arch: the opening is soft gold, brightest in the middle, and lights the floor and the surround. Over about 8 s it draws in and dims until the opening is the hall's own wall, with the hall's own plaster grain and colour, not a flat or brown panel; the surround still stands round it. Then the view turns to the hall (about 3 s) and the tall one is in the picture. The picture stays warm (gilded .35) after. Check the mirror floor reflects the gold, that no seam or z-fight shows between the fill and the wall, and that there is no hitch when the hall appears (the gold light is stood at load).
- **Title after returning.** `you came back` under the name once; the Story Mode button's small line is only `Silver Cord`.
- **Rooms 16 to 20.** On arrival, without a pulse: Cascade Gardens' water hangs for a breath and its sound dips; at Vesper Falls the hoods turn to you and back; in the Bubble Causeway the small one looks up at the bubbles; in the Spore Metropolis it looks up and every robe stirs; in the Ochre Basin the wave comes in once (and not again for 9 s). The gold in these five rooms runs straight where it can: check it never crosses water, a ledge, a wall corner or a hood, and still reaches the arch.
- **Spore Metropolis pulse.** Should bloom as strongly gold as the Bubble Causeway's (lamps, a gold light from the visitor, gilding to full); compare the two side by side. If it is too much, lower `boost` in `director.ts` (`wonder.attach(...,id==='spores'?1:0)`).
- **The counter.** It reads `Date.now()`; nothing in the code can make it run backwards. The 11:16 grove still against the 10:59 temple still was a harness artefact: `night/24-forest-*` was re-shot at 11:16 after the main run had passed the temple at 10:59. On day 3 after staying it is blank (no time, no room name).
