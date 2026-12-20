# Last Call · production plan

[Visitor guide](guide.md) · [Atlas](atlas.md) · Earlier build and every earlier review: [review log at `98775a5`](https://github.com/karolswdev/somewhereaboveus/blob/98775a51a3c827088d6d314090bb7aac2a3b15d2/docs/story-feedback.md)

This page has spoilers. It replaces the December 19–20 production book, recut plan, presentation plan and review log, which described a build the owner rejected. Those files are in history at the commit above. Nothing in them is binding here.

## What was wrong

The December 20 playthrough exposed a pattern. The characters offered objects without a clear reason, and the game supplied directions before the player could wonder what had happened. The owner wanted to keep the drawn footsteps and asked for memories that would give earlier moments a second meaning. The table records the response to that feedback.

| Complaint | Decision |
| --- | --- |
| Synthetic voices | Removed. All 134 files are deleted and nothing speaks. A room-tone recordist stays silent on her own takes, so the recording is heard as sound and read as her take log. |
| Writing that does not make sense | One premise, three rules, written by one hand in [`script.ts`](../src/story/script.ts). Every card can be understood alone. |
| Strangers handing over items | Gone. Nobody gives the walker anything. There is no inventory, no delivery and no return. |
| Instructions | No objective text. The cards say what the tape heard; the walker then does it. A single control letter appears only after a long wait, and only for an action never used before. |
| Footsteps | Kept and promoted. They are the story's evidence as well as its guidance. |
| Headphones that ignore the bow | Fixed at the cause. See *Rig*. |
| 238 puzzle shifts, relays, current meter | Removed. They were errands. |

## The story

A sound recordist is hired for one minute of an empty mall, for a film called *Last Call*. Every take is spoiled by one pair of shoes. She follows the steps through an arch that was a wall that afternoon, and through thirty-three rooms after it. The steps are the walker's, and the tape has them an hour early.

Three rules. The player can follow them before knowing what they mean.

1. **The tape hears only the walker.** The hooded people make no sound at all.
2. **The tape hears the walker early.** So prints appear ahead, and what a card describes, the walker then does.
3. **The place keeps whatever is quiet.** She went quiet by listening. The hooded ones did the same before her.

She works out that the only clean minute available is one in which the walker stands still, and that standing still for a minute is exactly how the place keeps people. Take 60 is that minute. It is played, in the mall, with no interface: keep still for sixty seconds, or don't.

- **Clean.** She gets her minute, becomes audible, and walks out. The walker's steps no longer sound.
- **Spoiled.** Take 60 has footsteps like the other fifty-nine. She stays, by choice.

Neither is marked as correct. Both can be recorded on one ticket.

The loose cards carry a second story for a walker who looks: the machine was already running when she arrived, the ticket on it is in her own handwriting, and she did not record the tape she has been logging. The head of the reel, for a walker with all 59 cards, already holds one clean minute.

## What the player does

| Room | What the tape heard | Room | What the tape heard |
| --- | --- | --- | --- |
| Skymall | arrives | Bubble Causeway | bursts a bubble |
| Hall of Emergence | arrives | Spore Metropolis | rises |
| Forest Sanctum | rises off the floor | Ochre Basin | her prints take over |
| Spectrum Arcade | **first question** | Evapopark | rides the coaster |
| Lunar Rotunda | arrives | Violet Rift | **question** |
| Solarium | time slows | Sea of Pyramids | eight seconds of stillness |
| Vestments | arrives | Luminous Grove | arrives |
| Processional Way | the small one appears | Chromatic Spires | rises |
| Star Drapes | **question** | Canal District | wades |
| Prism Chapel | plays any three notes, which she has written down | Moonrise Villa | **question** |
| Red Basilica | arrives | City Above Clouds | arrives |
| The Anointing | rises over the ring | Neon Spires | rides the chute |
| The Bathers | wades | Fountain of Masks | **question** |
| Silver Pools | goes behind the waterfall | A-Frame | arrives |
| Valley of Spires | **question** | Ovoid Terrace | wades |
| Cascade Gardens | time slows | World Disc | rises |
| Vesper Falls | wades | Cypress Maze | no take |

Questions are answered by knocking: once, twice, or not at all. Each has three replies. The answer is on her card before she asks, which is rule 2.

## Depth

Four different activities. None repeats an errand and none waits on a clock.

| Layer | Count | How it is found |
| --- | --- | --- |
| Kept takes | 33 and take 60 | The route. Prints lead. |
| Loose cards | 26 | By ear. A card lies in the far part of a room and hisses. The gaps in the take numbers say which rooms. |
| Replies | 18 | Three to each question. A station can be asked again after the ending. |
| The quiet ones | 34 | After take 60. One hooded figure in each room used to listen. Stand beside it and keep still. |
| Arches | 114 | Every doorway in each direction, walked in Story Mode. |
| Both endings, leader | 3 | The desk will record take 60 again. The leader needs all 59 cards. |

No human has timed this. "Weeks" is the owner's target and an estimate, not a measurement.

## Rig

The hood nods and turns in the vertex shader, about a pivot at 1.33 m. The old headphones hung from a skeleton bone that knew nothing about it. The small one now wears the ordinary robe, and the headphones sit in a socket that applies the same rotation as the shader each frame. Above 1.58 m the nod and turn are rigid, so the socket follows them; the shader's small height-weighted sway is approximated at ear level. Independent GPU sampling measured the bow slip at 1.88 mm, down from 67.94 mm.

## Intentional omissions

- No spoken voice of any kind.
- No objects to carry.
- No map markers, compass or objective line.
- The skinned hand-off rig and the 34 prop models are unused.
- Earlier tickets cannot continue. The old save stays in the browser untouched and the title says so.

## Recall

Five cards run the tape back to an earlier take. The picture is the walker's own view of that earlier room, kept as a small still two seconds after they first walked in (stored locally beside the ticket, with the Atlas picture standing in if a still is missing). It is laid over the present room as a second exposure, time slows, the earlier walk is drawn on the floor beyond the microphone, the old line returns in blue, and she adds what it meant.

| At | Returns to | What changes |
| --- | --- | --- |
| Red Basilica | "I held the microphone a hand from one. Nothing." | She should have held it to herself. |
| Chromatic Spires | "This afternoon that was a wall." | It opened because it heard the walker. The walker made the door she went through. |
| Moonrise Villa | the robe "laid out for a guest" | Nobody there has a hand free to lay out a coat but her. |
| Ovoid Terrace | the small one "nods, once for each" | It was counting. |
| Cypress Maze | "If you can hear me writing this, knock." | Depends on whether the walker did. |

Take 60 recalls the whole night: every card the walker read passes on the slate while the room goes down to nothing.

## What the knocks change

| Question | Later |
| --- | --- |
| Arcade: can you hear me writing | The maze recall has a different ending for a walker who never knocked. |
| Star Drapes: is there a way out behind you | Her card at Chromatic Spires, where she tries to leave. |
| Valley: can you hear me at all | Her card at the Terrace. |
| Violet Rift: are you alone | Her card at the City Above Clouds. |
| Villa: should I put the robe on | Her card at the A-Frame. If yes, she is standing at the desk in it for take 60, and is gone after a clean take. |
| Masks: will you give the minute | Said back to the walker on the slate of take 60, and again after it if they did the opposite. |

## Verification at this checkpoint

| Check | Result |
| --- | --- |
| `npm run build` | Type-checks and bundles. No `tape/` audio is shipped. |
| [`analysis/story-routes.mjs`](../analysis/story-routes.mjs) | In all 34 rooms the standing spot is clear and the drawn route in and the route on to the next arch are walkable, sampled against `world.blocked` every 8 cm. |
| [`analysis/story-run.mjs`](../analysis/story-run.mjs) | One ticket through all 34 rooms, then take 60 spoiled and take 60 clean in real time, then a reload. Stillness, knocks, levitation, Dream Time, the organ, wading and the waterfall use real input or real positions. The two rides and the bubble are completed through the story's hook in this script. |
| Independent QA (Codex) | Uninterrupted 34-room run; real-time bubble, chute and coaster; 34 routes; backup and restart on the built preview; 216 first-edition ticket fixtures left intact; headphone slip 1.88 mm on GPU vertex samples. |

Fable’s first run stopped at the World Disc during development. A server reload may have interrupted it. The cause was never confirmed. A repeat from room 31 passed both endings. An independent run on an isolated copy with identical game sources passed all 34 rooms, both endings and the save reload.

## Remaining risks

- **Nobody has listened to it.** The tape sounds are synthesised and were checked in code only. They need a human ear on headphones, especially the step, the knock and the rewind.
- **Nobody has played it through by hand.** Pacing, how long a card stays up, and whether the prints read on every floor are unmeasured. Prints are faint on the mall's mirror floor.
- **Microphone placement is automatic** in 30 rooms (a point on the room's tour path, moved to clear ground). Routes are proven walkable; composition was inspected by eye only in the mall and the Processional Way.
- **Loose cards and the quiet ones are placed by rule,** not by hand: far from the door, in a corner. The 26 loose cards have tested approaches. Check the framing of each find and the placement of the quiet ones during the optional run.
- **Acts that need a place** (water, the waterfall, the rides) rely on the card to say so. A walker who misses it gets no further help; only levitation, Dream Time and knocking have the delayed one-letter prompt.
- **Touch and controller** paths exist (double tap and X to knock, on-screen Levitate and Dream Time, organ keys) and the take log is ordinary buttons, and a touch viewport was tested in Chrome. Physical devices still need a playthrough.
- **Story load** adds roughly 130 ms inside the room dissolve for the navigation survey; a redrawn route costs 6–18 ms.
- **"Weeks to 100%"** is a design target. No completion time has been measured.
- `night.glb` still carries the unused skinned figures. It could be re-exported smaller.
