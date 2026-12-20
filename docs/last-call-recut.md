# Last Call · footsteps on the empty take

Production plan, 20 December, following the 10:31 CET playtest. Baseline `3c775f3`. Preserve the 34 rooms, six conversations, longer optional register, old tickets, keyboard, touch and controller access, and unaltered Free Explore. The playthrough branch is the release target.

## The question the player can answer

Vale was asked for a minute of empty mall. How did our steps get on her tape before we arrived? Give the player something specific to recognise. From the first walk, keep the pattern of contacts on the floor, including the side they chose and the space between steps. Store only a short sequence of in-game coordinates and beats on the ticket. No microphone. A short run, an old save or instant resonance must still play coherently.

1. Let a second set of contacts answer from across the atrium. On return, play the walk back overhead. The line continues beyond where we stopped, to the person who has the ticket. Let the child see the picture before the player takes it. Move the same drawing to the front of the desk. In the last movement, return what we did to us in sound and light. The stop key must have a visible consequence.
2. Revise the recording through the whole route. A witness should notice a particular thing about the player. A later scene should prove or contradict it. Keep the chosen opening, match the sound to the words, and preserve the chapter and replay addresses. Give the six answers consequences that can be heard or played.
3. Break up the handoff loop. In some rooms approach sets the scene in motion and the action in the room finishes it. In others keep the deliberate handoff, especially at the desk and at a conversation. Keep difficult repairs and optional routes. Quiet the directions during a performance. Let objects leave the foreground after inspection. Direct the two people in the last scene separately.
4. Measure cost before spending more. Inspect the heaviest assets and repeated work. Keep new marks batched and avoid extra render passes. Check the real opening, first return, interruptions, a complete simulated ticket, the last minute, and frame times at the same camera positions. Log results and outstanding risks here before pushing.

## Motion review

| Before | After | Why |
| --- | --- | --- |
| The carried object follows the lens indefinitely | Settle the prop out of view after the transfer and bring it back at the fitting | The room needs the foreground back |
| A timer replaces the instruction each second | Hold the scene and let the instrument respond | Watch the action instead of reading the clock |
| A new event interrupts the previous recording | Protect the handoff between recordings | The next clue depends on hearing what preceded it |
| Two witnesses freeze in the last room | Let their gaze and sleeves answer on separate beats | The last question is addressed to someone |

The blocking issues are loss of the previous line, guide text competing with the actor, and a repeated action with no dramatic cost. Check pointer, keyboard, reduced motion and a narrow view. Cinematic action follows the recording. Frequent controls must stay responsive.

## Refinement after review

[Fable 5.2](story-reviews/11-fable-recut.md) and [Neon XHigh](story-reviews/12-neon-recut.md) both saw a courier loop. Adopt Fable’s personal walk, miniature replay, independent witnesses and fewer explicit pickups. Take Neon’s early footfalls, three readings of the evidence, and cuts to idle mixers, pedestal repetition and lighting cost. Bring the stakes out of the optional postcards. Keep the two authored replies to each of six questions so the player can answer in words, back out or use a controller. Retain the ascent, the optional direct journey, and the four repairs. Removing them entirely would take out the physical trip to the far side of the mic, accessible travel and the longer puzzles. Give the player time to discover the way before prompting.

## Implemented scenes and choices

The atrium exposes the first walk in blue on the ceiling. The smaller gold pair takes a different route under the gallery. The child gives you the pencil drawing on a torn ticket. Compare it with the counter and the leader inside the Journal. At the Disc the track appears again. A copy of the cadence, with one channel dropping out, enters Take 115 between seconds 18 and 24. Up to 40 entries survive in the ticket. An earlier ticket with no walk uses an authored short walk. Restarting clears it. Free Explore leaves it alone.

| The walk overhead | The other pair |
| --- | --- |
| ![The opening walk on the ceiling](story-stills/ceiling.jpg) | ![The trail to the side bay](story-stills/return.jpg) |

The two listeners share a pair of studio headphones with three apertures in each cup, like the three holes on the recorder spool. Blender supplies the spring, brass, felt, case and red jewel. The runtime binds them to the hood. After the encounter, approach the listener, look at the headphones and stop moving. The jewel responds. Each room reveals a few seconds of work in the projection booth. The film in the [Journal](story-stills/other-ear.jpg) gains another frame. Completing the six uncovers a seventh cut. These are available after the ending and tracked separately from the original percentage so old completed tickets stay complete.

The five earlier answers now change the water task, organ phrase, villa action, cloud crossing and Disc contact. The recorder can hear one of three different things when she removes her voice. At the extremes the room has nearly disappeared or she can hear how the sound was made. A mixture leaves the recorder on the player's tape. The sixth answer remains the player's own decision. No route locks the morning ending.

## Evidence and limits

Both measurements used local Chrome at 1440 × 900. [The sampler](../analysis/story-budget.mjs) measures 3.5 seconds per fixed view, with draw calls and triangles accumulated across all rendering passes each frame. The comparison used a separate checkout of the baseline and the same sampler. Timings include the browser's frame pacing. They say little about minimum-spec hardware.

| Camera | Draw calls per frame, before → after | Triangles per frame, before → after | After, fps | After, 95th percentile frame interval |
| --- | --- | --- | --- | --- |
| Opening | 688 → 488 | 1,304,484 → 933,699 | 60.0 | 18.3 ms |
| Ticket | 254 → 195 | 970,691 → 689,528 | 60.0 | 18.0 ms |
| Lobby | 220 → 156 | 335,612 → 230,873 | 60.0 | 18.6 ms |
| Pool | 222 → 163 | 879,420 → 613,734 | 60.0 | 18.5 ms |
| City | 88 → 88 | 529,699 → 529,699 | 60.2 | 18.6 ms |
| Maze | 177 → 124 | 1,062,765 → 712,835 | 60.0 | 18.6 ms |

Idle reflections reuse their last projection for up to 40 ms. Steering, meaningful camera movement, lens changes and resizing refresh them. Dormant actors reuse their sampled pose. The city has no floor mirror to save. Both versions ran near the display limit. The measurable change was lower rendering cost in five scenes.

| Playtest | What happened |
| --- | --- |
| [First walk](../analysis/story-walk.mjs) | Walked via keyboard from the orange disc through the arch and ascent to the handoff. The test steers the view directly on return. A portal name intruded on the voice and light shafts washed out the footsteps. Hid competing labels and removed the second flash. Retested with 38 marks. |
| [Other ear](../analysis/story-channel.mjs) | Visited six later checkpoints. The strip inherited fixed positioning from the WebGL canvas and covered the title. Scoped that rule, checked actual bounds, verified replay, reload, three variants and the audio difference made by a saved walk. |
| [Full tickets](../analysis/story-run.mjs) | Both alternating sets of choices reached 107 steps, 238 shifts, 114 directed crossings, 140 repairs and 100%. The wrong phrase fails in both chapel versions. This simulates stations, input events and puzzle solutions. |
| [Presentation](../analysis/story-presentation.mjs), [touch](../analysis/story-touch.mjs), [controller](../analysis/story-controls.mjs), [restart](../analysis/story-restart.mjs) | Verified timing, cancellation, reduced motion, phone layout, simulated gamepad navigation, backup and replacement. |
| [Sound](../analysis/story-audio.mjs) and [minute](../analysis/story-minute.mjs) | Decoded 134 files with signal, 565.7 seconds of synthetic voice and effects across all branches. Tested both mixes, interrupted decode, and the complete 60-second loop in real time. |
| [Reachability](../analysis/story-circuit.mjs) and [first chapter](../analysis/story.mjs) | Checked doors and stations, old ticket migration, bad data, mode separation, first repair, download and import. |

The performance measurements cover stationary views on this computer. The phone and controller checks use browser emulation. No human completion time or audience reaction has been established.

## Interruption review

Fable's [follow-up](story-reviews/11-fable-recut.md#review-of-the-new-channel) identified a difference between finding something and hearing it to the end. The Journal already retained the sixth cut and its splice, so neither was lost permanently. The in-room opportunity did disappear. The ticket now keeps separate discovery and completed playback flags. If you interrupt a recording it can play again in place. If you heard the last recording but missed the splice, the monitors can play just that part. The test interrupts both with the Journal, closes it, waits for playback and checks the resulting save.

For discovery, cue the listener to turn on approach. Give the ruby a single pulse and let a few perforations pass through the projector gate at the listener’s position. Re-arm it only after the visitor has walked away. The visual cue works when muted. Keep the handwritten clue for visitors who look in the Journal.

Neon’s longer follow-up timed out without a response. The [focused follow-up on discoverability](story-reviews/12-neon-recut.md#headphone-discovery-follow-up) recommended inviting players who are still walking, then progressively increasing the light. The jewel already brightens with stillness. The approach pulse and sound now start within four metres even in motion.

[Release check](../analysis/story-listener.mjs) on the built preview starts with a ticket immediately after the handoff. Walk to the counter and turn to face the headphones. Aiming at the brass bell left the recording unheard. Turning towards the child brought in the voice and saved the discovery. [Frame from the preview](story-stills/listener.jpg).
