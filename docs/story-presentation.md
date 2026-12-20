# Last Call · how the words arrive

[Production book](story-production.md) · [Review decisions](story-feedback.md)

The first playthrough exposed a failure in how the story was presented. At the click, the title was still fully opaque and already said Continue story. A complete paragraph and a movement tutorial appeared under it in the same frame. Taking an object opened a journal and asked for confirmation. On narrow screens the actor disappeared behind the page. Progression tests let all of this through.

## Timeline

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Cover in index.html | Lead | Select a mode | 650 ms | Existing fade | Keep the chosen label still until the cover is gone. |
| Atrium | Static | Immediately | Continuous | Existing scene | Keep walking, looking and interacting available throughout. |
| First line in #line | Lead | After the cover clears and the room settles | 480 ms | Fade in, hold a whole thought, fade away | Let the visitor see who is speaking before giving directions. |
| Navigation in #objective | Support | Once the line clears | 180 ms | Fade in | Give the first useful action. A new task supersedes a stale hint. |
| Later lines | Lead | An action, discovery or arrival | 260 ms | Replace at zero opacity | Keep the scene visible. A crossing waits for the destination to resolve. |
| Answer choices | Lead | A question | 560 ms for the question, 280 ms for the pair starting 120 ms later | Draw the constellations while the voice speaks. Let the chosen line linger for half a second on its own. | Neither answer expires. |

## What stays still

* No letter-by-letter effect. Words arrive as complete, legible thoughts.
* No independent movement for a key hint, answer, distance or countdown. Players look at those to steer.
* The camera stays in the player's hands. The desk and its occupant remain visible when the claim ticket changes hands.
* The journal keeps the longer passages and the route back. Routine handoffs belong in the scene.

## Feel check

Scrub from the frame before the click to the first moment the direction can be read. Check for title changes, stacked messages, text that appears before its cause, and instructions that change the position of a sentence while it is being read. Light a disc immediately, interrupt with the Atlas, switch modes, and return. Look for an old line appearing in a new room. Repeat with reduced motion and a narrow phone.

## Second production direction · the found recording

This supersedes the domestic plot, dialogue panels, costumes and freestanding placements in the first production book. The visitor chose a private recorder. The opening is **“I left the tape running. Listen to what came in after closing.”** There is no disembodied narrator explaining the visitor’s past. Only the operator's testimony, a few voices caught through glass and what the visitor can establish for themselves. The speaker was asked to supply a minute of empty room sound. Repeated attempts to record it have picked up the visitor's journey in the wrong order. The missing minute is number 115. The choice at the end concerns what to leave on that minute for the next person.

* **Interface.** A title that dissolves without relabelling itself. An unframed caption in space over the film. Silence between lines. Reserve a full page for the tape index and deliberate puzzle work. Plain text choices sit over the live shot like subtitles with enough room to breathe. No forced chapter reports.
* **Space.** Return the atrium to its original uninterrupted view. Build the desk into a side bay under the right gallery with its own deep shadow, warm practical lights, storage for lost articles, a counter and a listening station. Move the child off the counter line and leave a path through the columns.
* **Cast.** Discard the glowing eyes on every actor, hard necklaces, floating badges and novelty hats. Cut motifs into the existing folded cloth with light, dye, fine stitching and translucent edges. Recognise a returning figure by the way their fabric catches the light, their height, their bearing and the way they withdraw.
* **Action.** Objects sit in the room. Keep brass reticles off the cast. Let a gesture bring the object across and allow the recording to keep playing as the visitor moves. Light suspended above the ground, the shape of the object and context near an action serve as guidance. Retain the six decisions and the effects of old tickets.
* **Sound.** One private recording, with a quiet transport mechanism, air in the gaps, slight speed drift and separate control of the voice. The speaker pauses for the existing rooms, listens for the organ and sometimes stops before finishing a thought. Caption every spoken line. Respect mute, interruptions, changed scenes and mode switches.
* **Test.** Inspect the first five seconds, the first encounter from the approach and at arm's length, a handoff, the first two answers and the ending. Check changing rooms in the middle of a recording, switching to Free Explore, moving during a line, answering with a controller, and the narrowest phone.

## Playing a question

The next review asked whether the act of answering felt like the rest of the world. The unframed text still worked like a conventional prompt. Treat each exchange as a brief chance to hear across a doorway.

* Give the speaker the first beat. Two little constellations emerge beside the possible answers. They recall things that could happen later. The first pair should show the difference between leaving two lights in the water and leaving three.
* Give each possibility a pitch in the current chord, a different pattern of lights and a fragment from a place the visitor may recognise later. Focus or point to listen without committing. A finger can slide between the answers. Release over the chosen one. Preserve tap, keyboard and pad navigation. Silence and indecision must be safe.
* At the decision, save once. Let the rejected words disappear first, then let the chosen line linger for a beat. Give the witness time to answer before the recordist resumes. No timer for choosing. Walk away or cancel and try again. No camera takeover.
* Carry that language into the entry choices, the index, the Atlas, controls and deck. A destination can leak through an opening in the Atlas. The tape reels should move under a hand before playback. Settings still need legible scales and a predictable way back. Test the gesture with the sound off and with reduced motion.

## Physical production in Blender

The reply controls stay in the browser. Build a working two-spool field recorder in the bay, with cut reels, a tension path and moving meter. Tailor two new cuts of cloth around a jointed figure. Pose the hood, shoulders and covered arms separately so a listener can incline their head, offer something, draw back and acknowledge its return. First test the lightweight shape keys used for walking figures. Switch to a live rig if the handoff will not hold together. Check the physical timing of the paper leaving the sleeve, the operator at the machine and the stillness after a choice in the running world.

### Animation tests and revision

The first Blender study baked four poses. At the outer edge of the interaction, the sleeve could stick halfway up while the ticket hovered over the counter. At close range the initial easing could put the ticket in front of the child's face. This led to three changes in the production rig.

* A live armature plays the actual rotation curves. The player can enter listening range, stop, approach, withdraw, take an object early or inspect it indefinitely. Distance triggers a movement. It never sets an elbow angle directly.
* Each forearm has a separate weighted lining. A spring follows the forearm pitch and is baked in Blender. An independent bone at the cuff supplies the position for the ticket. The object keeps its world position, orientation and scale at the instant of release. The adult at the recorder has a separate clock.
* The recorder's moving coils read a forty millisecond sample of the recording. The two tape packs have different radii. Both carry the same length of tape per second. The six windows on the portable instrument respond to the live electrical load.

The child and the woman behind the glass share a set of monitoring headphones. In Blender the yoke, felt band, brass caps and ruby indicators follow the hood. The game applies the inverse bind matrix to the rigid pieces and scales the adult fitting across the temples.

Open the [editable Blender scene](../scripts/blender/night-shift.blend) directly or rebuild it from the repository root with Blender 5.3. The generator writes the game kit to [night.glb](../public/models/night.glb) and a native project with editable rigs, timeline markers and a transport study to `analysis/qa/story/night-shift.blend`. Rebuilding leaves the checked-in source file untouched. Keep manual edits in a separate copy. In the native file, scrub frames 1 through 144 at 30 fps. The game supplies dye, embroidery, lighting, the sound meter and interactive timing.

```sh
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/night.py
node analysis/story-motion.mjs
```

The [motion study](../analysis/story-motion.mjs) advances the real world by fixed 1/60 second steps and renders the approach, offer, release and recovery. The [film capture](../analysis/story-film.mjs) instead records real time at three saved positions. It records only the game's Web Audio output. Both use a local Vite development server on port 5187. Playwright's ffmpeg, command-line ffmpeg and ffprobe are needed for film capture.

### Sound source and edit list

The recording is original writing with synthetic performances. The [local renderer](../scripts/story/render.py) uses [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). Put `kokoro-v1.0.onnx` and `voices-v1.0.bin` from that release in a directory outside the web root. Use a Python environment with `kokoro-onnx==0.4.9`, NumPy and ffmpeg on PATH. The player downloads only the needed MP3 cuts. No voice model runs in the browser.

```sh
export KOKORO_DIR=/path/to/model-files
python scripts/story/render.py
RERENDER=1 CUTS=0,5 python scripts/story/render.py
```

The first command after setup fills missing files. The last replaces only the opening and ticket cuts. Omit `CUTS` to replace all 134. After editing the script, render the corresponding takes and check their captions. The test in [story-audio.mjs](../analysis/story-audio.mjs) uses the built preview on port 4187 and checks that every cut decodes and contains signal.

| Files | Source |
| --- | --- |
| 000–004 | Five opening cuts |
| 005–106 | Three recordings for each of the 34 addresses |
| 107 | Morning |
| 108–109 | The two answers at the end of the tape |
| 110–124 | A question and two possible replies from each of five other voices |
| 125–126 | Alternate versions of cut 103 from the first five answers |
| 127–132 | The six headphone recordings in the projection booth |
| 133 | The missing frames |

The operator mixes three voices. The high shelf of the recording is rolled off, speed wanders slightly and a tiny mechanical contact precedes speech. The first walk returns in the gap between the second and third witnesses. In the suite a quiet copy arrives before the main sound. The child's sentence at the counter appears silently. The first voiced exchange is under the stairs.

## The room on the other side

The last request was for the same care at every distance, through the last minute of the game. A risk in the script is promising a minute of room tone and then describing it in a journal. Make a literal sixty-second recording. At the end let a listener approach the original desk and play the minute. The ticket drawing should light up in the order of the journey. Hear familiar knocks, a rolling pear, the ghost of the organ. Thread in just the replies that were earned. The last choice determines whether the original recording starts over or the train takes the recordist away. The full register lets morning in. Caption the sounds, keep the camera free, allow immediate interruption and leave the earned ending safe.

Run `python scripts/story/minute.py` with NumPy and ffmpeg to remake the three stereo elements. The same choice data produces the same minute on replay. The desk uses the original action control. This sequence requires no microphone. To run it in real time use `node analysis/story-minute.mjs --through`.

## In-game frames

[Watch Lost & Found and the first question with sound](story-stills/encounter.mp4). These are two real-time captures from separate checkpoints, joined with a fade.

| Arrival | Room |
| --- | --- |
| ![The two ways in](story-stills/title.jpg) | ![The opening line over the atrium](story-stills/tape.jpg) |
| ![Under the balcony](story-stills/bay.jpg) | ![The silent question](story-stills/child.jpg) |
| ![The first handoff](story-stills/ticket.jpg) | ![The listening index](story-stills/index.jpg) |
| ![The first answer pair](story-stills/question.jpg) | ![The pool comes through](story-stills/reflect.jpg) |
| ![The Atlas](story-stills/atlas.jpg) | ![The missing minute](story-stills/minute.jpg) |

| Touch | Slide | Release |
| --- | --- | --- |
| ![The question](story-stills/story-phone-choice.jpg) | ![The other possibility](story-stills/story-phone-preview.jpg) | ![The single answer remains](story-stills/story-phone-selected.jpg) |
