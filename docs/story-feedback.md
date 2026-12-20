# Last Call review and decision log

[Production book](story-production.md) · [Player guide](guide.md) · [Playthrough branch](https://github.com/karolswdev/somewhereaboveus/tree/playthrough/last-call)

This is the change record for the production book. The source reports are attached in full, with repository links made relative. They describe the version each reviewer saw. In particular, 340 boards was a proposal under review, never the number in the public build. A pitch in a source report is an alternative considered by the team. The production book sets the agreed direction where proposals conflict.

## December 20 · after the 10:31 playtest

The owner rejected the previous release as an experience even though the mechanical checks passed. The [new plan and evidence](last-call-recut.md) record the response to [Fable 5.2](story-reviews/11-fable-recut.md) and [Neon XHigh](story-reviews/12-neon-recut.md). The player now leaves a walk the recorder can recognise. Six side recordings, three readings of the Disc, a second kind of encounter, a wearable Blender prop and changes to how the room renders grew out of that review.

## December 20 · the found recording

The owner rejected the writing, sudden arrival of text and menus, the box at the child, where the counter stood, and the cast as a whole. They chose the sound of one person speaking privately into a recorder and supplied the opening line. The [presentation plan](story-presentation.md) replaces the earlier fiction and interface decisions below. The earlier reviews stay intact to show how the game changed.

| Feedback | Disposition in this build |
| --- | --- |
| I want to start again before reaching the ending | Added **Start over** on the title screen and in the Journal for any saved story. Offer a ticket download before replacement and leave Free Explore discoveries intact. [Restart checks](../analysis/story-restart.mjs) |
| The whole story felt wrong here | Rewrote the five opening cuts, all 102 main passages, 34 field notes, six exchanges, seven shift notes, two conclusions and morning. The recorder can only testify to what she heard. The child has a single question. No imposed family history. |
| Text, controls and windows appeared all at once | Cover, silence, one line with audio, silence, direction. Let the player move through it. Keep the index voluntary. Include checks for interrupted audio and the actual opacity of all three layers. |
| The child seemed to open a form | Stage the child outside the counter, looking at the visitor. A question drifts in at conversational distance. Hold out a hand to take the ticket. No confirmation page. The six decisions use two unframed lines laid over the room. |
| Lost & Found was in the wrong place | Leave the initial vista open. Build the counter into a service bay under the right gallery and repeat its outline, in miniature, at the end. Move the first stamp to the upper landing. |
| The people felt wrong | Keep the local garment mesh, breathing, bow and turn. Use a dark hood, different cuts of cloth, fine embroidery and constellations. Remove rigid ornaments. Keep all existing ambient travellers in Free Explore. |
| [Neon XHigh on the voice](story-reviews/05-neon-voice.md) | Used agy’s proposals for brevity, ambiguity, architectural cues and a count that follows the visitor. Kept the personal tape the owner selected. An official closing announcement would change the speaker's relationship to the listener. |
| [Fable 5.2 on the voice](story-reviews/06-fable-voice.md) | Used the discrepancy between 114 doors and number 115 as the premise for a recording that will never come out empty. Kept the existing geography. A conspicuous extra door or a stated identity for the footsteps would resolve the mystery too early. |
| [Fable 5.2 on live frames](story-reviews/07-fable-frames.md) | Enlarged and re-inked the claim ticket, replaced the opening slogan, removed the label and visible close icon on choices, gave the answers the same type as the voice, and let movement dismiss an exchange. Controls recede during a walk. The approach text drops away at the desk. Unheard cuts stay hidden. The ticket holds the counts. Retained accessible navigation and direct travel for recovery. |
| [Neon XHigh on live frames](story-reviews/08-neon-frames.md) | Removed same-room travel in the index, changed the repeated first heading and replaced the title’s chapter count. Moved the clerk clear of the reels, strengthened contrast over the cream panel, and used a side A stamp. Re-recorded the first handoff to fit an open counter. The child speaks when visible. Restaged speakers on narrow screens. Shortened nine cuts across the tape while retaining the save positions. |

## The conversation itself

The owner asked whether actually using a menu felt mysterious. A question with transparent buttons still worked like a conventional prompt. Each possible answer now has a constellation, a sound in the current chord, a change of light on the witness and a glimpse of a place. A finger can move between answers before releasing. The first five witnesses speak through separate recordings and have two recorded responses each. The sixth question belongs to the operator. The Atlas, index, deck and controls share the revised visual treatment. Settings retain their names and numerical scales. [Interaction plan and before-release checks](story-presentation.md#playing-a-question).

## The Blender comparison

The owner clarified that Blender was for physical objects, rigging and animation. They asked us to put both artists in direct competition and reject generic gestures. We sent the same animation brief to [Claude Fable 5.2](story-reviews/09-fable-motion.md) and [agy Neon XHigh](story-reviews/10-neon-motion.md). We asked for specific keys, then passed both designs to each artist for a separate judgement. The linked reports contain the proposed numbers and both critiques.

| Finding | Direction and result |
| --- | --- |
| [First motion study](story-stills/initial-motion.jpg) | The child's elbow stopped halfway at the outer edge of range. The paper floated next to the till. Replaced four averaged poses with a full, skinned Blender animation. Give the cuff its own attachment and both sleeve linings a spring. The actor starts the reach and completes it independently of the visitor's last step. |
| [Fable timing study](story-stills/fable.jpg) | Kept the glance in the hold, a smaller reach past the mark and the elbow opening after release. Both artists rejected the chest clutch. At this scale it hid the cuff and made the character act out shyness. |
| [Neon staging study](story-stills/neon.jpg) | Used the grounded turn, asymmetric weight, three-quarter angle of the cuff and shoulder leading the reach. The first long output ended during frame 63. We completed the recovery and tall figure from the acting notes for this render. The separate compact chart is also in the report. |
| The two artists disagreed on frame 38 | Keep the glance toward the machine. Keep the sleeve near the figure and let the paper travel first. Dampen the turn at the hem. The second glance on release replaces a large bow and keeps the face visible over the paper. |
| The clerk must have a separate thought | The operator looks down with a six-frame delay and watches the paper go by. The adult version has its own keyed action. The clerk only uses a restrained section of it, with a different clock. |
| The whole work has to hold up on a second look | Make the promised minute playable. Five replies, the closing decision and an extra morning layer at 100% change the stereo master. Carry the knock, organ, counter drawing and beginning of the tape through to the end. |

The two long requests did not both finish. We stopped the first Fable session after its separate compact take and cross-review had arrived. Neon’s first response stopped at frame 63. Its compact take and review both finished. A separate Blender render exposed the folded yoke through the capelet on the taller figure. We raised the curve over the shoulders, checked the camera view in Blender, rebuilt and compared the two exported kits byte for byte. The [final study](story-stills/motion.jpg) and both competing takes use the same camera and input times. The initial diagnosis used a slightly different sample cadence. The [run script](../analysis/story-motion.mjs) records the release transform, measures the prop’s distance from the animated cuff and checks both normal and interrupted transfers.

## What the player asked for

| Request | Action and acceptance test |
| --- | --- |
| Make a real choice between wandering and story | Two named entries. Check a deep link in Free Explore. Start Last Call and switch back during an assignment. The story must stop advancing and its sets disappear. |
| A long original story that belongs to Skymall | Leave the architecture and geography intact. Write around its floor discs, procession, instruments, rides and dream logic. Track 107 story steps, 238 optional jobs and 114 physical crossings. Time a complete human run separately. Counting jobs cannot prove weeks of play. |
| Ask agy to invent as well as critique and consider the first minutes | Use Gemini Neon XHigh for structure, troubleshooting, staging and animated set construction. Check the first five steps on a fresh save and explain the journal before the first handoff. |
| Keep a limited number of dialogues with choices | Six two-answer conversations. Each has a later test in the [continuity table](story-production.md#decisions-and-continuity-checks). A single ticket can reach morning through either ending. |
| Plan actors, props and the entire production before expanding the game | The first implementation jumped to markers too quickly. Break the second production down by address, costume, object, staging and response. Test the real scene as well as the state machine. |
| Bring Claude Fable 5.2 into creative production | Ask it to challenge the story, propose stage business and build a prop library. Give the circuit a visible and audible cost. |
| Preserve the plan, feedback and dispositions in Markdown | Archive the reviews, record changes and alternatives here, and keep the release evidence in the production book. |
| Leave a branch for a full playthrough | Target `playthrough/last-call`. Keep the prior public build on main. Push the tested branch without merging or deploying it. |

## [Neon’s first design review](story-reviews/01-neon-design.md)

| Feedback | Decision and reason | Where to check |
| --- | --- | --- |
| The prologue closes too early | Reopen the question at the ceiling. The child disappears, the ticket names Ada and the villa brings back the recording. Keep the existing ceiling and put the paper at the desk so a visitor can approach at their own pace. | Skymall → villa → observatory |
| Give the flood, blueprints, carrier signal and change of shift one cause | Adapted as a neighbourhood preserved by borrowed power. Build to a choice about keeping watch or going home. Morning changes the atrium and adds a coda. Keep the Deck stocks, moving stairs and open doors available throughout for free visitors. | [Script](../src/story/book.ts), final choice and register |
| A few quiet decisions with delayed physical echoes | Two guests or three, a personal call or a release, a blanket, a door, the supply and the last announcement. Use lights, cloth and music. Avoid a hidden third answer based on silence, a VHS penalty, or chairs as a second counting puzzle. | [Choices](../src/story/choices.ts) |
| Use the instruments and room geometry | The organ, cascade, complete coaster and chute rides, lifting, slowing time, disc crossing, a sky test and staged scenes translate the six initial pitches into actions. Keep timed sprinting with an expiring sound, inversion timing, an under-island bench, required Deck presets and camera exports out of the critical path. They would make input hardware, hearing or display preferences affect access. | [Field tasks](../src/story/field.ts), [performances](../src/story/theatres.ts) |
| Replace repeated mandatory grids and give the first repair a reward | Four compulsory repairs in the electrical chapters. A postcard for each first optional board. A delivery, a contact route, three advanced boards and a relay fill the remaining shifts. End-of-shift writing is reserved for a whole circuit. | Journal → chapter → Night shifts |
| Multi-week saves, route map, discoveries | Download and re-import a claim ticket. Per-room counts and 46 individual overheard lines record actual crossings. The desk displays chapter lights. The existing ceiling retains its separate history for both modes. Keep the arch colours as destination cues. | [Save](../src/story/save.ts), [door fragments](../src/story/overhears.ts) |
| Explain modes, restrict skips and support quiet play | Subtitles, guided action text, visual note keys, repair hints and a return button. Let visitors preview any room. Advance tasks only at the right address and give door credit only at the threshold. | Title, Atlas, controls and chapter one |

## [Neon’s verification review](story-reviews/02-neon-verification.md)

| Concern | Disposition | Regression check |
| --- | --- | --- |
| Rejection sampling and accumulated solved boards | Preserve the fixed ticket seeds, run the finite catalogue, delete completed mandatory cells after reading. Keep optional large boards for the later shifts. | Generate and solve each seeded layout. Reload partial and completed repairs. |
| Large Chimes and D-pad traversal | Generate from a small set of reversible strikes. Vertical pad movement uses the grid width. | Compare [lamps](../src/story/lamps.ts) with the controller handler in [main](../src/main.ts). |
| Duplicate doors or impossible relays | Test every graph entry against a reachable gate and run all five legs per origin. Give the last leg a message and a chord. Preserve the 114 distinct directed keys. | [Circuit test](../analysis/story-circuit.mjs) |
| Chute lift race | Check for landing credit before reloading at the lift. Remind the player how to get back up. | Leave the ride, use the lift and check the ticket step. |
| Revealing a register page too soon | Gate the whole-shift passage on all 34 locations. Deliver the personal postcard on the first repair. | Compare the first and final room of a shift. |
| Organ auto-play and pointer lock | Individual notes for each input method. A played note supplies one digit. Keep the controls available for touch. | Try an incorrect pitch, then 1, 3, 5, 8. |
| Awkward instructions and an invisible finish | Give the current movement method, Journal key, count the final gaze and introduce the ticket. Reserve a page for the ending. | [Desktop](../analysis/story.mjs) and [touch](../analysis/story-touch.mjs) |
| Missing visual echoes and too much looking up | Add the blanket, grass, loaf, star, warm or cool supply and ending light. Use the existing flight and time tools, physical props and staged performances. Zoom and photography stay optional. | Inspect both sides of the continuity table. |

## [Neon’s second production pitch](story-reviews/03-neon-staging.md)

* **Cast and gestures.** Reuse the garment mesh, cloth response, breathing, blinking, attention and head turns. Add small profiles, insignia, a crown, keys, patches and pale sleeves. Keep Ada inside the visual language of the robes. The print on glass breaks the rule about hands. This approach preserves existing crowd animation and avoids a second skeleton.
* **Transfer.** Move a visible object by an arc into the lower field of view, then into a fitting. Restore the last position on a return visit. Give paper, glass, cloth and metal a different attack. Keep the postcard in the journal so its text can scale on a phone.
* **Four ways of working.** Walking, tuning, making a connection and lining things up recur. Keep the most complex circuits in the Basilica, Chromatic Spires, cloud city and Disc. Use the established action inputs. Allow a pause in any room.
* **Six performances.** Neon supplied the moving staircase and boots, moon curtain and radio, folded houses, letterbox door, tape-powered skyline and two palms in steam. Play these as local mechanical scenes. This keeps the rooms recognisable and leaves the camera with the player. Multiple off-screen reflections, crowds with separate audio loops and continuous spoken announcements would obscure the quiet moments.
* **After closing.** Deliver objects to workers, repair contacts and leave signs of restoration in the rooms. Keep the established 34 addresses and music system. A secret 35th room, an additional ambient sequencer and rewriting past answers in place would conflict with the map, the score and the continuity of a saved ticket. Export before a choice to explore another branch.

## [Fable 5.2’s production review](story-reviews/04-fable-production.md)

| Proposal | Treatment |
| --- | --- |
| Pay for open doors with light, pitch and names | Carry a six-window load on the existing mix. A physical crossing takes a light. Sound an arch to ground it. Chapters and contact repairs return current. The losing of names belongs to the switch holders. Retain every earned postcard and accept either last answer at any load so progress is safe. |
| Sky screws, basket, bird, queue and Tuesday | Keep those details in the script and room responses. Put the key, glass and crate into the player’s possession. Use the desk for the count so the same information survives leaving the arcade. |
| Silent white squares, relit moons and octave | The floor, hanging moons and playable organ form one sequence. Keep the note order explicit and avoid a forced trek backwards or a repeated announcement on failure. |
| Six catches at the falls and a bubble salvage game | Use a passing bowl, a rising window, popping an actual bubble and a recovered kitchen chair. The room remains open to a visitor who needs to pause or take the long way around. |
| The town becomes a fist during the loop | Carry the punched ticket round the circuit, show the drawing folding and let the compass lead to Kit’s door. Preserve the existing train controls. |
| A timed charge and missing mask voices | Carry the ticket on the existing chute, print faces at the landing and make the masks answer the earlier decision. Keep every voice available after a successful ride. A missed corner cannot erase an earlier choice. |
| Say the names, raise the cypresses, climb past 34 rooms and draw the door | Use the desk drawing, lights, final announcement and a door that opens at completion. Retain the walk through the maze and the original camera. The existing daylight landscapes make a global night-only rule incompatible with the world. |
| Vary length and let the workers change | Short handoffs alternate with mechanisms and rides. Keep familiar people recognisable. Restore rooms and the desk as work finishes. Keep the seven jobs for existing tickets, move two into the world, reward repairs immediately and reunite the paper halves at the glass. |
| Begin beneath the desk, fog a message, delay Mum and add a seventh choice | Introduce the desk in the opening atrium, make the first cost recoverable, keep the handwriting and glove clues, and put fog on the observatory glass. Keep the five-step call and six choices so existing saves still mean the same thing. |
