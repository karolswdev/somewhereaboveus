[Review decisions](../story-feedback.md) · [Production book](../story-production.md)

### 1. Constructive Critique: Why V1 Feels Shallow

The first release proves the engine works—34 rooms, working relays, procedural audio—yet it currently treats an extraordinary domestic-mythic script like an electrician’s obstacle course. Two structural flaws cause this:

1. **Waypoints and grids flatten the drama.** Generic brass waypoints reduce exploration to checking off glowing pins, while repetitive logic-board grids interrupt emotional momentum with abstract puzzles that belong to a different game.
2. **The art direction contradicts the script.** Hooded pilgrims with no visible hands create an iconic silhouette, yet the script obsesses over hands: a ticket in a palm, a thumb poking through a work glove, three fingers in water, knuckles meeting glass. Attempting clunky 3D hand rigs will break the aesthetic; ignoring those beats empties the story of touch.

The fix is not more UI or more rigged bones. It is a disciplined theatrical staging grammar tailored specifically to Three.js and procedural Web Audio.

---

### 2. Coherent Actor Blocking Language

Every actor should operate as a **parametric puppet** built from four cheap, expressive engine primitives: a 3-bone damped torso/hood rig, a vertex-shader cloth skirt driven by velocity and audio amplitude, glowing eye-slits with smooth look-at tracking, and a procedural foley signature.

* **Silhouette Casting:** Distinguish named characters immediately without faces. *Ivo* wears an asymmetrical ochre shoulder-drape accompanied by soft brass key-clinks; *Kit* carries an oversized, low-slung green hood with dry pencil-scrape transients; the *Paper Queen* wears a stiff, floating folded crown encircled by radio-static crackle. Choir crowds use `InstancedMesh` cloth cones pulsing in unison. *Ada* is the sole figure who breaks the rule—appearing unhooded in shirtsleeves only in Act VI.
* **Five Blocking Stances:** Replace idle loops with crisp spring-damped transitions:
  * *Hush* (hood bowed 18°, eyes dimmed to amber slits, slow 0.25 Hz breath sway).
  * *Beckon* (eyes track the player while the shoulder opens 35° toward the next lamp).
  * *Present* (torso leans forward 10°; tilted sleeve hem blooms with a tight local point light).
  * *Resonate* (cloth waves synced directly to Web Audio low-frequency envelopes).
  * *Part* (pilgrims slide laterally off the player’s vector, eyes remaining locked on a revealed prop).
* **The Glass Rule:** Hands appear *exclusively* as flat 2D silhouettes pressed onto frosted glass, steam, or water reflections—zero 3D finger rigging, maximum poetic charge.

---

### 3. Prop Handoffs Without Hands

Eliminate invisible inventories. Stage every exchange through a 0.9-second **Offer → Arc → Socket** choreography:

1. **Offer:** The giver enters *Present*. The prop hovers 6 cm proud of the sleeve hem, casting a warm specular rim onto the cloth and pulsing a quiet tonal cue.
2. **Transfer Arc:** On interaction, the prop detaches along a weighted Bezier arc into a foreground carry-anchor at camera bottom-right (glove, brass key, pine needle, locker token, screwdriver, brass `17`), paired with spatialized material foley.
3. **Permanent Socket:** Placing a prop into the environment—pressing the pine needle into the glass vault, slotting the key into the banister, clipping the ticket to kerb leads—mechanically embeds it in the scene forever. Tilting the active ticket/card in camera space flips it diegetically to reveal Ada’s blue-pen `postcard` notes.

---

### 4. Removing Grids as the Pacing Crutch

Cut literal logic-board grids from at least 80% of chapters, reserving exposed wiring strictly where the text invokes circuits (`cathedral`, `temple`, `cloud`, `disc`).

Let the script’s opening comment govern room pacing: *“The three passages are read at separate lamps, in walking order.”* Replace generic brass waypoints with **three theatrical light beats**. Walking to each lamp shifts the room’s amber-to-violet key light and triggers an actor re-block, turning reading into physical choreography. Re-map your existing relay backend onto **four spatial verbs**:

* **Step:** Floor-geometry choreography (walking white tiles while avoiding vocal yellow circles in `procession`).
* **Tune:** Spatial pitch and phase matching via procedural audio filters (`organ`, `masks`).
* **Bridge:** Physically spanning two live contacts with a carried prop to arc volumetric sparks (`temple`, `cloud`).
* **Align:** Parallax sightlines that lock reflections or survey beams into focus (`lobby`, `pyramids`, `park`).

---

### 5. One Signature Time-and-Space Scene per Movement

* **I · `lobby` (*A room with two floors*):** A planar `Reflector` floods the marble stairwell. Above, the Attendant leans across brass; below, a reflection-only decal reveals a child holding up three fingers. Turning Ivo’s key in the banister physically extrudes the inverted water-stairs upward toward an amber window flanked by muddy, impossibly knotted boots.
* **II · `curtain` (*The understudy*):** Behind a shader-rippling violet curtain hang 180 instanced miniature moons on brass wires, murmuring layered spatialized closing announcements. Stepping to the microphone triggers a rolling radial blackout across all 180 emissives—two full seconds of vacuum silence—before one startled organ pipe blooms through the cloth.
* **III · `valley` (*An arch for ambulances*):** Beneath a colossal dusty-pink arch, single-file `InstancedMesh` pilgrims cradle glowing blankets wrapped around miniature lit houses, each emitting a localized domestic sound loop. The final traveller halts and parts an empty blanket directly toward the lens, staging Exchange 3 as physical inheritance.
* **IV · `forest` (*A door off its hinges*):** A freestanding scratched front door leans against a twilight cypress with nothing behind it. Bandpass-filtered procedural voices pan across the impossible interior as Ivo and Ada argue. Knocking snaps the forest silent; the brass letterbox flaps open and slides a blue-handled screwdriver into an amber shaft.
* **V · `villa` (*Seventeen*):** Mounting the brass `17` opens onto a balcony overlooking hundreds of pulsing distant windows synced to a foreground reel-to-reel tape machine. Physically lifting the ribbon off the magnetic head plunges the entire 3D skyline dark; letting it drop restores the child’s breath and waves the city lights back on block by block.
* **VI · `apex` (*The woman at the glass*):** Inside the brass-ribbed sky dome, an unhooded silhouette wipes condensation off curved glass. Approaching prints her bare palm onto a dynamic `CanvasTexture` steam layer opposite yours, tracing a glowing circuit between both ticket halves—breaking the “no hands” taboo for the climax.

---

### 6. Long-Term 3D Play After the Credits: The Seven Shifts

After `maze`, refuse a static end screen. Trigger `morning`: permanently shift global lighting from claustrophobic amber-violet night to crisp dawn shafts, and open every two-way door and Kit’s shortcuts into one seamless, non-linear Skymall.

Convert the script’s seven `shifts` into grid-free 3D world-state loops:

* **Living Restoration:** Carry misaddressed floating `postcards` back to their origin lamps to unlock hidden architecture—including the extra room between bakery and dentist—and watch pilgrims shed hoods, stack pears at the desk, and ride the penny railway.
* **Acoustic & Lighting Toybox:** Re-pitch the five ceramic mouths (`masks`), `organ` pipes, and `reservoir` channels to compose persistent cross-room ambient music while re-routing live cables to toggle districts between late-shift amber and morning daylight.
* **Re-stagable Echoes:** All six `exchanges` remain playable toggles inside the open world, allowing players to revisit `pool`, `villa`, `cloud`, `disc`, and `mall` to witness both timelines physically transform the mall.
