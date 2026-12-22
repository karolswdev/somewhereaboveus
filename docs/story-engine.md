# Silver Cord · engine contract

Spoilers throughout. The story is [story-bible.md](story-bible.md). The text and beats are [`src/cord/script.ts`](../src/cord/script.ts), written by one hand; do not edit its wording. This page is the contract between the modules as built. Each module owns its files. Exported names and signatures below are binding; internals are the owner's. How to play it and what has been checked is in [story-handover.md](story-handover.md).

## Ground rules

- **Nothing in Story Mode ever removes, flattens or neutralises the dream's look.** No un-graded frames, no grey skies, no flat light, anywhere: not for a pulse, not at the World Disc, not in the last passage. The only time the dream is not on screen is black: before the tape starts, and after it stops. Whatever the story adds to the picture, it adds as more of the same film.
- Free Explore must be untouched when Story Mode is off: no new cost, no visual change, `Worn VHS` still the default. With Story Mode on and nothing coming through, the frame is the one Free Explore draws.
- The small one is the only voice: each of its lines is heard as well as read, from where it stands, if there is a take of it (`speech.ts`, `public/voice/`). No objective text, markers, counters or tooltips. A control letter appears only for a control never used: the pulse's in the first minute (with its one word, `pulse`), the others after a long wait.
- Nothing typed or answered leaves the device. The story makes no request of its own; the only files it loads are the Atlas stills, the small one's voice (`public/voice/small/`) and the real things from below (`public/models/cord/`, CC0, credited in its `CREDITS.md`, asked for only when the room that shows them is built, through `real.ts`), all shipped with the site.
- Nothing gates a door but one thing: a question the visitor has not answered (`hold.ts`, round 25). Lines and recalls are passed over by a visitor who walks on.
- `npx tsc --noEmit` stays at 0 errors.
- Keep each module short, about 300 lines where it can be, and match the house style of the surrounding code.

## Outside `src/cord`

The story reaches the rest of the game through a few named hooks, each inert when unused.

| Where | What |
| --- | --- |
| `src/main.ts` | Builds one `Story`, calls its surface (below), draws the title from `label`, `summary` and `line`, opens the Ticket panel, and switches off Drift, arch names and Ascendancy while a night is in progress. In Story Mode there are no ride, organ or arch labels, the Atlas's "Go to" button is hidden, and the title eyebrow reads `titles.returned` after a return and Free Explore's own line otherwise. |
| `src/engine.ts` | `pull?:Vector3`, metres per second the cord draws the visitor by. Unset, walking is what it was. |
| `src/loading.ts`, `src/met.ts` | Not the story's, but shown in it: see "Round 24" at the end of this file. |
| `src/levitation.ts` | `flight.sink` (m/s), `flight.low` (0..1) and `flight.seat` (metres the eye is lowered on foot, for sitting). All 0 outside the story. |
| `src/postprocessing/index.ts` | Film uniforms `tear`, `torn`, `hiss`, `gild`, `rewind`, `spool`, `expose`, `wound`, `reel`, and the ghost plate mixed under the dream in `develop`. All zero outside the story. |
| `src/audio/index.ts` | `still(level,seconds)`: the falls of the standing room are turned down, or run again. |
| `src/materials/fog.ts` | `rebake()`: a bank that has thinned (falls that stopped take their haze with them). |
| `src/materials/surfaces.ts` | The robe shader's hem stir, driven by `clothMotion.z`; 0 everywhere outside Story Mode. |
| `index.html`, `src/style.css` | `#cord` (the slate's root), `#recall` (a recalled still), the `#ticket` dialog, and the `Ticket` buttons on the title and in the Atlas. |

Three keys in `localStorage`: `skymall.silverCord.v1` (the ticket), `skymall.silverCord.memories` (stills for recalls), `skymall.silverCord.stayed` (a flag left by a ticket that stayed and was erased). The keys of the story this replaces are never read or written.

## Modules

### `script.ts` — every word and every beat

`route` (34 room ids in order), `beats` and `beatOf` (per room: act, `leak:{sound,object}|null`, `turns`, and optionally `line`, `verb`, `after`, `ask`, `recall`, `stops`, `teach`, `wonder`, `pull:{verb:'look-up'|'sit',line?}`, `overlook:{stage:1|2|3,line?}`, `tall`), `asks`, `word`, `passage` (`gone`, `wake`, `threshold`, `hold`), `titles` (`fresh`, `returned`, `stayed`), `mode`. Types `RoomId`, `Verb`, `Sound`, `Answer`, `Ask`, `Beat`. No three.js.

### `state.ts` — the ticket (no three.js)

```ts
export type Ending='returned'|'stayed'
export interface Ticket{v:1,at:number,stage:number,met:string[],leaks:string[],answers:Record<string,0|1|2>,word:string|null,
  recalls:string[],known:string[],ending?:Ending,endedOn?:string,visits:string[],startedAt:number,awayMs:number}
export function today():string
export function fresh():Ticket
export function parse(text:string):Ticket   // throws, naming the first field that is wrong
export class Progress{
  data:Ticket
  warning:''|'unread'|'unsaved'
  readonly started:boolean; readonly ended:boolean
  /** 0 at the first room, 1 at the maze: how heavy the cord is. */
  readonly weight:number
  /** After staying: 0 on the day of the ending, rising to 1 over three later calendar days on which the game was opened. */
  readonly fade:number
  save():void; erase():void; export():string; restore(text:string):boolean
  /** Call once per launch: records today's local date in visits. */
  open():void
  /** Every frame the story runs, with the real milliseconds: the time away. Kept every 15 s. */
  tick(dtMs:number):void
}
```

`at` moves forward only when the visitor enters the next room in route order. `stage` is the director's count within that room. Nothing is written that could not be read back. The checks may set `globalThis.__cordToday` (a `YYYY-MM-DD` string) to live through a later day.

### `ticket.ts` — the one panel

`ticket(story,pages,changed,close)` returns `{render}`. Download ticket (`silver-cord-ticket.json`), Load ticket, Start over, each destructive one behind a confirmation. It says nothing about the story.

### `strip.ts` and `ghost.ts` — the picture under the picture

**Rebuilt in round 25.** There is no tear, jitter, colour drag or double exposure any more. The text below describes the old effect wherever it mentions them; see "Round 25" at the end.

```ts
export class Strip{
  constructor(e:Engine)
  /** How much of a room was never taped over. 1 at the Evapopark: a pulse there tears nothing and brings nothing. */
  keep:number
  /** Called when a room is built, and again when whoever stands in it has been stood. Reveal after each. */
  attach(w:World):void
  /** The tracking tears, and the older recording is through for `seconds` after the tear has crossed the frame. */
  pulse(seconds:number,depth?:number):void
  /** The tear comes and nothing comes through: a breath of snow, and the dream as it was. */
  dead(seconds:number):void
  /** Only the tear: after staying, on the day nothing comes through it any more. */
  rip():void
  /** Hold it through (beside the one who turns, a slowed hour, behind the water). Eased. */
  hold(amount:number):void
  /** A thing of the older recording. It stands in the room and is seen only while that recording is through. */
  reveal(group:T.Object3D):void
  /** Warmer than the default grade: the arch of the last passage, and a ticket that stayed. 0..1 */
  gild(amount:number):void
  /** Back to the dream at once: leaving Story Mode, or a new ticket. */
  clear():void
  update(dt:number):void
  /** 0 the dream alone, 1 the older recording as far through it as it comes. */
  readonly level:number
}
```

The dream is a recording made over an older one. A pulse makes the heads lose the new track: a tear climbs the frame once (about half a second), and behind it whatever was handed to `reveal` ghosts through the dream as a second exposure, then sinks back over about a second. The class keeps the name `Strip` and its API from the first build; nothing it does strips anything.

`ghost.ts` (`Ghosts`, a post pass owned by `Strip`) is how the older recording is drawn. A revealed thing is never drawn in the dream. While the level is above zero, the same lens photographs those things alone on a stage of their own, as the real things of our world they are: each keeps its own textures and colours (a `MeshStandardMaterial` twin of whatever it was painted with), lit by a plain overhead key, the ceiling's return and an ordinary room's light (`RoomEnvironment`, made when a story room is built and let go with Story Mode), with the shadows it threw. A light left switched off inside a revealed group (`visible` false) is lit on the stage only, so a lamp left on lights itself and nothing of the dream; whatever arrives under a revealed group after it was revealed (a model still loading) is on the tape too. That plate is played back as old tape (its detail kept along the line and its colour smeared and late, a little warmth, its lines a little out against the dream's, its brightness dragging off to one side) and mixed under the dream in `develop` as a double exposure that holds the dream back where the thing stands (60 to 86 %, by its brightness), so the dye, chroma lag, scanlines and grain take both recordings alike. Where a floor reflects, a second set stands for the mirror's lens. No pass runs and nothing is drawn while the level, the tear and the hiss are zero.

### `thread.ts`, `drape.ts`, `strand.ts`, `relief.ts` — the cord, and weight

```ts
export class Thread{
  constructor(e:Engine)
  /** The cord enters the room at `arch` (ways.ts `archFrom`: the gate actually crossed, or the arch leading back). */
  attach(w:World,arch:Arch):void
  detach():void
  update(dt:number,weight:number):void
  /** 0 slack, 1 taut. */
  taut:number
  /** Metres per second added to the visitor's motion, along the cord toward the arch. Below zero it holds them back instead. */
  drag:number
  /** Optional: a walkable line between two floor points, for a visitor carried out of the cord's sight. */
  route?:(ax:number,az:number,bx:number,bz:number)=>T.Vector3[]|undefined
  /** Metres of cord paid out. */
  readonly paid:number
  /** The way the cord leaves the visitor. */
  home(out:T.Vector3):T.Vector3
  /** The point `metres` back along the cord from the hip, following the walk actually walked. */
  along(metres:number,out:T.Vector3):T.Vector3
  /** The first pulse of the night: one bright bead runs from the hip down the cord to the arch. */
  kick():void
  /** Let go. `keep` leaves it lit until `drain`. */
  part(keep?:boolean):void
  grip(at:T.Vector3):void
  drain():void
  visible:boolean
  readonly mesh:T.Mesh
}
export function burden(e:Engine,w:World,weight:number):void
```

The cord is a record of the walk, not a string pulled tight (round 21). `route.ts` keeps the walk as crumbs (up to 320): one every 0.2 m after collision, more at turns over 12° and rises over 8 cm. The newest 1.2 s of crumbs are smoothed (only where the result is clear of walls), then locked: a locked crumb never moves again. Walking back over the newest 3 m reels the cord in (`retract`, at any speed); standing on an older part of it for 0.3 s, on the same level and in clear sight, lets the loop between go with a 0.45 s fade (`cutLoop`). The oldest half is thinned within 3 cm (never more than 12 cm, never across a wall), and `sample` draws a centripetal curve through the crumbs, straight along long thinned runs. `attach` seeds the route from the passage's mist screen across the sill to the visitor, so the cord is whole on the first frame of a room. Only the newest 2.4 m is alive: `Tether`, 17 points stepped at 1/120 s, hanging from the hip (0.70 m below the eye, 0.22 m left, 0.05 m behind, on the body's heading, which follows the direction of travel at up to 4 rad/s and holds still below 0.2 m/s, so turning on the spot never moves the cord). Flight pins the take-off point and lays `air` crumbs, which sag toward the floor on landing; a ride that ends where it was boarded lets its stretch go, one that ends elsewhere is re-laid along the walkable way, and with no way the old cord fades and starts again from the visitor. Nothing is laid over the World Disc's void. Walking residents push it 8 cm clear of their hems. `drape.ts` gives crumbs their floor height (cached) and spans stairs; `strand.ts` draws one premultiplied ribbon, a 1.4 to 2.2 px core with a faint halo, brightest near the body and gone by 36 m, with a slow drift keyed to where it lies (so standing still it breathes and walking drags no wave). It is on camera layer 2, which the main camera enables at attach, so mirrors and water (three's `Reflector`, on layer 0) never draw it. There is no tight-line lift, no floor wash, no second strand and no hum ghost. `relief.ts` reads the built floor once from above so that it lies on treads and kerbs.

Round 22 (cord). `route.ts` rounds turns over 55° (measured on the walked path) across 0.65 to 0.9 m, only where every moved crumb stays within 0.45 m of where it was walked and the floor there is clear; reversals over 145° are pulled back within 0.42 m along the last 4 m (clipped, measured along the path), otherwise kept as a small rounded hairpin, and `cutLoop` spares near-opposite segments within the newest 8 m so the way back out of a hairpin survives. `drape.ts` draws the hanging chain as a smooth curve and the ribbon keeps extra points where it bends. `Thread.hold(on)` holds the cord up in somebody's hands (after `part(true)` and `grip`): the near fade shortens from 0.6 m to 0.04 m (`held` uniform in `strand.ts`), the first 0.75 m hangs as one curve 0.25 m toward the camera and 0.32 m down to a second hand 0.3 m to the side (the side chosen once, toward the middle of the picture), 45% brighter, easing in and out over 0.2 s; `drain()` then runs the light out over 2.2 s instead of 1.85 s. In Act I only, the live tether swings into the lower-left corner of the picture for 0.7 s (dimmed to 15% near the frame edge) on the first 0.5 s of walking in a room and on a turn over 60° within 0.5 s, at most every 3 s; the spec's 0.12 to 0.18 m swing could never reach the picture from a hip 0.7 m below the eye, so the bow is about 0.4 m. `kick()` sends the first-pulse bead; if none of the drawn ribbon was on screen while it ran, one more bead is owed and sent 0.2 s after the cord is first on screen.

Round 23 (cord). Turns over 40° are arcs tangent to the walk (radius 0.16 m or more, at most 0.45 m off it). The last heading is kept while standing, so stopping never lets a leg go. The cord goes round a robe eased over 0.35 m. `Thread.beckon()` sends one bead home over 2 s of real time (`passage.ts`, once the word at the line has been read; the small one looks along the cord in the same moment, `Listeners.homeward`). `Thread.rewind()` is called every frame of walking home and plays the deck running back on `Thread.tape`, the channel `director.ts` gives it. `passage.ts` still grips 0.42 m to one side: the 0.08 m inward is inside `Thread`.

The cord changes by act (`Thread.act`, set by the director) in slack (6, 5, 3 and 2 %), brightness and bead pace, never in shape: Act I bright and loose, Act II dimmer and slower, Acts III and IV quicker and tighter. At the arch `part(true)` lets it go but leaves it lit, `grip(point)` lays its near end in somebody's hands, and `drain()` puts the light out of it.

Flight is never taken away. `burden` leaves it unchanged for most of the night and adds a sink of up to 0.2 m/s between weight .62 and 1. The rest of the weight is `drag` (0 in Act I, then .1, .17, .25 and .32 m/s by act, felt only against a step) and the heart.

### `listeners.ts` and `footing.ts` — the hooded ones

```ts
export class Listeners{
  constructor(e:Engine)
  /** Metres at which the tall one leaves. 0 and it stays where it is put. */
  shy:number
  /** Where the room's ordinary object stands, if there is one: whoever stands by it is the one who turns. Set before attach. */
  by?:T.Vector3
  /** The small one has something to say: it comes round to where the visitor is looking and looks up. */
  speaking:boolean
  /** The last room: a line the small one cannot cross, and how it keeps the visitor company ('home' beside them on the walk back, 'left' standing where it was left). */
  bar?:{x:number,z:number,r:number}
  company:''|'home'|'left'
  /** The tall one is stood somewhere other than its arch, facing `yaw`, head back by `up`. With `shy` 0 it stays. */
  stand(x:number,z:number,yaw:number,up?:number):void
  attach(w:World,options:{turns:boolean,small:boolean,tall:boolean,fade:number}):void
  detach():void
  /** A pulse was given at p. Returns the one who turns, if any. Every other hood in earshot dips. */
  pulse(p:T.Vector3):T.Group|undefined
  readonly one:T.Group|undefined
  readonly small:T.Group|undefined
  readonly tall:T.Group|undefined
  /** 0..1: this one's hood comes down and it looks at the floor. */
  lower(actor:T.Group,amount:number):void
  /** Moves the small one off the gold if it was stood on it. */
  aside(off:(x:number,z:number)=>number):void
  /** Something only a body does happened at `point`: hoods within `reach` turn their heads that way. */
  heed(point:T.Vector3,reach?:number,seconds?:number):void
  /** Every standing resident walks to the edge that faces `point` and looks down. */
  gather(point:T.Vector3):void
  /** The visitor has come away from the edge. The small one comes with them; the rest stay. */
  leave():void
  readonly faced:boolean
  readonly settled:boolean
  update(dt:number,p:T.Vector3):void
}
```

Heads go by act (`act`): in Acts I and II level, with a slow sway and a few pairs drifting together; in Acts III and IV lowered and turned toward the arch the visitor came in by. A hood otherwise moves only for a pulse, or for something a body did. `mirror(answer)` is the small one giving an answer back (a head dip for yes, the face turned away for no); `stir(seconds)` makes every robe stir with no head lifting (Evapopark's drop); `skyward` (0..1) lifts every head at the City Above Clouds, where `crowd` stands five hoods on the avenue; `marvel` (0..1) lifts the small one's head alone (the wonder rooms, on arrival); `draw(point)` brings nearby hoods up to 1.2 m closer (sitting at the Terrace); `fetch`, `fetched` and `cradle` send the small one to pick up the let-go cord at the arch and hold it. A room where a hood turns is topped up to three residents standing where a visitor can join them (six at the World Disc). The one who turns is the resident by the room's ordinary object, or else one standing away from the door, the same one every visit. The small one joins at the Processional Way, follows within sight, and is the only one who ever says anything. It is not a resident's robe but a being of its own (`small.ts`, `Small`, the model `public/models/cord/small-one.glb` from Blender, about 1.3 m to the hood's point): an antique lace hood (its own node, `hood`, pivoted at the neck, so dips, turns and look-ups move it) with a scalloped border, falling into a lace shawl that drifts at the shoulders, clasped by a small star, over a floor-length robe of midnight velvet embroidered with stars (`MeshPhysicalMaterial`: violet sheen on the velvet, an emissive star map with four-point glints that twinkle; lace cut by `alphaHash`, double-sided, lit through in warm gold where the thread is thin, with a few sparkles). Inside the hood no face: a warm dusk (the lining's vertex colours on its inner side), two additive mist sprites turning slowly, and a small warm `PointLight` (no shadow) that `Listeners` stands in the scene beside it. The model is asked for on the first room of the story (`prepare`); until it is dressed the small one is not drawn. A few motes of dust lag behind it. It has no feet: every move it makes goes through `glide.ts` (`Glide`), which eases speed, bends and turns (an unhurried 1.3 m/s, up to 3.7 m/s only when it has fallen behind, rising a little as it does; its hood turns before its body) and keeps it a hand above the floor with a slow breath and sway; `analysis/cord-glide.mjs` runs it without a browser and prints its largest speed, acceleration and turn rates. Re-placed only where it is wholly out of the picture. `aloft` (set by `Overlook`) is the overlook's eye: whoever goes up there finds it beside them, in the air if need be, looking down with them. The tall one (scale 1.75, midnight, head tilted up, gliding above the floor, no shadow) waits in front of the next arch with its back to the room in the Valley of Spires, the Violet Rift, the Luminous Grove and the Canal District, and leaves when approached; in the observatory it stands at the mouth of the gap in the glass instead (`Listeners.stand`), and stays. It never answers a pulse, except in the observatory, where it answers its lamp once (`lamp.ts`). `fade` (after staying) scales every response down to nothing. The small one trails a single frayed dead stub of cord from under the back of its hem (`shed.ts`).

`footing.ts` (`Footing`, `roll`) samples what can be walked in a room from the walker's own test, so nobody is stood inside a wall, across a doorway or somewhere a visitor could not join them.

`plan.ts` (`Plan`) is the one reading of a room's floor that `Footing` and the prints' `Ground` share. `Plan.of(w,eye)` is made in `loaded` and read 14 ms a frame from `always` (`Plan.warm`); nobody is stood (`Listeners.present`) and no gold is laid until it is whole, then the gold and the one trail to somebody's feet take a frame each. No frame of a room's entry is over 50 ms (`analysis/cord-cost.mjs`, table in `analysis/qa/cord/framing/timing.txt`).

**The small one is in the picture when it speaks.** `Listeners.framed` is true when its hood and hem are inside the camera's frame at this aspect and field of view and nobody stands between; `faced` also asks that it still will be in a second, so somebody walking past it has not stopped to be spoken to. At the door it waits where the arriving camera sees it whole, or wholly outside the frame, never cut (`wish`, `arrives`, `Footing.entry(free,wish)`). Standing, it is sent to a place chosen from the gaze (`ahead`): far enough off for its hem to be above the words (nearer, with its hem lower in the picture, where that distance is all doorway, wall or the room beyond, as for somebody a few steps short of an arch and looking at it), nearer the visitor's own line on a narrow screen, on its own floor if that is a step below theirs. `leads` (set from `Scene.pending`) sends it before a visitor who walks straight in, along `route` (the gold), so it is in their picture when its line or question comes due; it stops and turns when the words are up. `coax` is the pulse asked for without a word: it looks at the visitor's chest, round at the hood who would turn, and back, every 5.6 s, and the heart swells each time (`pleading`).

**Round 21: the small one comes through with you.** `Story.crossed(from,to,gate)` stores a one-use crossing (`Listeners.carry()`: how far behind along its breadcrumbs, which side, its speed, and whether it was ahead), and `dress` hands the same `archFrom` arch to `Thread.attach` and `Listeners.arrive(ctx,arch)`. In every room but the first meeting it starts behind the passage's far veil, so it is never seen to appear, walks out over the sill (its hood glancing back once) and on from the room side; during the second half of the crossing `Story.between(dt)` drives `Listeners.entering(dt)` and `Thread.update`. `shown` (placed and visible) is separate from `present` (everyone standing, for the gold), and the arrival cover waits for `shown`. Following, it pursues at the visitor's pace plus 1.3 × (gap − 2.3), capped at 3.7 m/s while any of it is in the picture and 7 m/s while wholly out of it, in collision-tested substeps, working past residents and walls; the catch-up jump is gone. The only remaining jump is the last resort: lost for 4 s or more, it is set down 6 to 9 m back along the visitor's path, out of view and behind them. With `due` set and the visitor walking, it comes round past their shoulder (trying a 0.7 m shoulder path in narrow walkways) to stand in front; with the visitor stopped it detours round them into view. The first meeting (route index 7) keeps `wish()`: it is placed before it is shown and may be in view there on purpose (a flag in memory, not on the ticket). With no crossing (checkpoint, atlas, reload) it is placed out of the picture behind the start. `aside()` changes only its target; `soar()` rises continuously; the Valley overlook's line waits for `perched`. `doing` is a diagnostic string for the checks. `footing.ts` `passes(x,z,y,gate)` accepts points inside the passage box that `fits()` rejects.

**Round 22: one speaking range.** `ahead()` looks for a place 3.2 to 4.2 m off (`talk`, then `talkWide` up to 4.4 m), and with something to say (`told`) `follow()` holds a place only within `speaks` (4.4 m), the same range the stage speaks from (`scene.ts` `reach`, 4.5 m): the old 7.5 m and 5 to 6.2 m bands are gone. A place it cannot reach for 1.2 s (3 s on a detour) is dropped and another looked for 0.6 s later, on the visitor's other side first. A place it has reached with something to say but is still not `framed` from for 1.5 s (somebody between, its hem under the words) is given up and not chosen again until the visitor moves 1.6 m (`shunned`); so is a place it has kept moving toward for 2.5 s without coming 0.3 m nearer (pushed to and fro by residents or a colonnade), trying the visitor's other side first. Held up for 0.45 s it routes round by the room's plan (`detour`, `Footing.flood`/`toward`) and may be let down a ledge of up to 0.8 m; `Glide.rise()` takes a speed factor so it steps down a flight as fast as the visitor. The first meeting has a fixed place 3.35 m ahead (offset 0 or ±0.7 to ±1.55 m, clear of the procession's files and of the line to the door) with the hem allowed to 0.97 of the frame until the line is said (`hemMeet`); the place is released if the visitor stands more than 3.46 m off for a second. When `you still have yours.` lands, `'met'` is pushed into `Listeners.known`, which the director sets to the ticket's `known` before every `attach`, so a reload in the Processional Way is not a first meeting. At the Processional Way (`strict`) the place is 3.0 to 3.8 m off with 0.8 m of sightline clear of residents, walking ones included over their next few seconds. `grieve` (round 22): the first time the visitor is within 4.5 m of the Grove's dropped coil (found by mesh name), the small one goes to a point 0.65 m beside it, looks down for 1.8 s and at the visitor for 0.8 s, once, without a word.

**Round 23: one test of it.** `Listeners.speakable(most=4.5,alone=0)` is the only test of whether the small one can say something now, asked of where it really is: shown, whole in the picture, no resident or wall between, at most `most` metres from the visitor's feet in three dimensions and 1.5 m up or down (3.5 m for the first meeting). `Scene.seen/shows`, `follow`, the Terrace's line (`pull.ts`) and the tall one's line (`lamp.ts`) all ask it. Every place it gives up goes through `reject` (barred 5 s, 1.6 m or 20°; the oldest let go if all are barred). At the organ alone, being seen to the breast beside the keys is enough. In the Chromatic Spires and the Spore Metropolis it flies up to a risen visitor (`soar`). Said without the test, by design: the overlook and look-up lines, the World Disc's question, what is said in the last passage, and the Violet Rift's walked-away line (`Story.converse`).

### `below.ts` (with `below/sounds.ts`, `below/voice.ts`) — sound

```ts
export class Below{
  constructor(audio:Soundtrack)
  readonly ready:boolean
  /** The visitor's heart. Rate and gain rise with weight; past 1 (to 1.5) is the last passage; below 0 it stops. */
  heart(weight:number):void
  /** Seconds of somewhere ordinary, with the dream pulled down to `under` beneath it. */
  leak(sound:Sound,seconds:number,gain?:number,under?:number):void
  /** Whatever is leaking stops inside a quarter of a second. The heart goes on. */
  hush():void
  /** A cassette deck engaging. */
  clunk():void
  hum(gain:number):void
  silence():void
  update(dt:number):void
}
```

Also `answer(1|2)` (one warm low tone; two muted taps), `quiet(level,seconds)` (the room's sound ducks a moment), `under(level,seconds)` (the same, for the small one's voice, unless something already holds it lower), `swell()` (one slow wave, the Ochre Basin) and `calm(level)` (the warm hush of a pull). All synthesised in Web Audio; no files. One recipe for each of the thirty `Sound` ids in `script.ts`: one channel, dry, band-limited, made of noise and plain tones, with no reverb tail and no musical pitch. Nothing exists until the story asks for it.

### `leaks/` — the ordinary objects

`index.ts` exports `leakObject(room:RoomId,w:World):T.Group|undefined`: one builder for every beat with `leak.object: true` except the World Disc, split across `one.ts` to `seven.ts`, the later ones sharing `kit.ts`. Each is first built from primitives at true size, stood where the room's walk passes it; those give the thing its box, pivot and growth, and stay as its fallback. (`two.ts`, `four.ts` and `seven.ts` also hold builders for Cascade Gardens, the Bubble Causeway and the Spore Metropolis, and `leak-reservoir/bubbles/spores.glb` exist, but the script gives those rooms no object, so neither is ever built or fetched.) They are listed in the bible's rooms table. The director hands each to `Strip.reveal`, so none is ever drawn in the dream itself. The Solarium's wall clock shows the real time.

`real.ts` is what makes them photoreal. `leakObject` also starts fetching `public/models/cord/leak-<room>.glb` for that room only. Since round 25 each file is modelled for this game after its own reference pictures (the car, then streams MA, MB and MC), in the builder's local frame and about its box. When the file arrives, its meshes replace the primitives in the same group. Parts that share a material are merged into one draw, every material becomes a `MeshStandardMaterial` with its maps, and glass becomes a thin clear film. `group.userData.ready` then resolves true and the director calls `dress` again, so the strip picks up the new meshes. The box, pivot and growth stay as they were measured from the primitives. If the file fails to load, the primitives stay. The clock keeps the real time by turning the GLB's own `wall_clock_*_hand` meshes about the centre of the face. Sources are listed in `public/models/cord/CREDITS.md`. The scripts that build them are in `analysis/qa/cord/r25/{O/blender,MA,MB,MC/tools}/`; `tools/leaks-blender/` made the older ones. The canvas shoes under the bare hanger are not a leak: `rail.ts` fetches `shoes.glb` with the room, and if it fails there are none.

### `disc.ts` and `abyss.ts` — the room below

```ts
export const vantage:Pt
export const said:(answers:Record<string,number>)=>Said   // {door,mist,ajar,blind}
export function roomBelow(w:World,still?:string,_keys?:boolean,s?:Said,place?:Place):{group:T.Group,aim:T.Vector3,shown:number,
  seen(p:T.Vector3):boolean,pulse():void,update(dt:number,looked:boolean,hour:number):void,dispose():void}
```

Nothing of the dream's picture is taken away; the room is in the same film, grade and grain. Off the stretch of rim at `vantage`, a little more than thirty degrees under the horizon: a pool of light on a floor, a desk, a chair pushed back, a screen showing the visitor's own kept still of the Skymall (`album.still('mall')`, else `/share.jpg`), and a window at the real hour (night: dark panes, one street lamp and its bar on the boards; dawn: grey-blue; day: daylight; evening: dusk). No bed, no walls. It is made of real things (`room-below.glb`: a desk, a wooden chair with a cardigan over it, a laptop whose screen shows the still, the window with its sashes, sill and blind, the door, a round of real boards; `lamp-desk.glb` on the desk, off), standing on a stage of their own with their own lights and shadows: the screen (warm, a spot out of it), the window at the hour, the street lamp after dark (its bar on the boards: an unseen wall keeps every outside light to the glass), the crack under the door, and almost no fill. It takes nothing from the disc's lights and gives them nothing. The stage is photographed through the same lens into a plate, and the plate is laid into the dream at the depth it was taken at (`gl_FragDepth`), before anything of the disc's that blends, alpha only where its own light falls. Until it is looked at it is one warm star under the horizon. It lies nearer than the firmament's stars so none hangs in front of its floor. `abyss.ts` adds stars and a little dust under the horizon, additive only, and is removed with the room. `said(answers)` turns four answers into the room (cold: breath on the glass; warm: a window ajar; no window: the blind down; someone in the next room: a door with light under it), and the desk lamp, off, stands on the desk. `roomBelow` also takes a `place` so that it can lie under an overlook, with an `iris` that clips it to the overlook's round. The checks may set `globalThis.__cordHour` to see the window at another time of day.

Round 21: once the room has come up at the World Disc and is still looked at, it grows smoothly to 2.5× over about 4.2 s about the same aim point (so `aim` and `seen` are unchanged), and back over about 2.2 s when the visitor leaves the edge; narrow screens keep 1.6× and overlooks keep their size. Round 22: `who’s down there.` waits for 5 s of the room's centre actually on screen once it is near enough to read (`near>=.95`) and for 3 s after a pulse sent down; past 40 s at the edge it is asked anyway. The door is turned 0.62 rad toward the edge with a faint warm light at its foot so its face reads. At 1280×720 the door, ajar casement, blind and breath each cover at least 84 px a side. A pulse there changes one said detail, in this order: feet break the light under the door; else a draught lifts the blind; else the casement swings; else the breath blooms; with none, the street lamp stutters (by day the window light dips). `stage` is exposed for the checks.

### `slate.ts` and `slate.css` — words on the picture

```ts
export class Slate{
  constructor(root:HTMLElement)
  /** In the page while a night is on, and out of it the rest of the time. */
  mount(on:boolean):void
  /** The counter loses the hour and is blank (after staying, on the day nothing answers). Set before `room`. */
  timeless:boolean
  /** The tape counter: real local time, running. It never shows a room's name. */
  room(title:string):void
  /** A pull has been taken up: the hour stops where it is and fades. Let go, it comes back and jumps on to the real time. */
  stop(on:boolean):void
  stir():void
  say(text:string,options?:{hold?:number,dim?:boolean,mute?:boolean}):Promise<void>
  ask(text:string):void
  /** Called as a line or question comes up (and for the last black's line, with near false). `mute` lines never are. */
  voice?:(text:string,near:boolean)=>void
  /** The one word. Resolves '' if the visitor leaves it. */
  word():Promise<string>
  /** A control (a short one drawn as a key cap) and, beside it, one lower-case word. */
  hint(key:string,word?:string):void
  /** Black over the picture: at once when it comes, lifting over `seconds` when it goes. */
  dark(on:boolean,seconds?:number):void
  /** The last black: the time, then the two words, then theirs. */
  wake(time:string,word:string|null):void
  clear():void
  update(dt:number):void
  readonly busy:boolean
}
```

Owns its own DOM under `root`. Lower case, small, low on the picture; the counter in the corner like a VCR display, shown on arrival and again after standing still. The word is one field, at most 24 characters, no spaces, kept in lower case; Enter keeps it and Escape leaves it.

### `speech.ts` — the small one's voice

`Speech(audio,below)`: `learn(texts)` on room entry (from the Processional Way on; `heard(beat,answers,extra)` lists what may be said there) fetches those takes 1.5 s later and lets every other room's go; `say(text,from?)` plays the take on the tape's own channel (`Soundtrack.tape().out`) through a `PannerNode` at the small one's head (equal-power, linear distance from 2 m to 26 m, never below about half), with `Below.under(.72,…)` drawing the room back unless a leak, a hush or a pull holds it lower. A take not decoded within 1.2 s of its words is left unsaid; nothing waits for one. `hush()` on unload, `silence()` on leaving Story Mode. Wired as `Slate.voice`; the visitor's own word is `mute`. `tools/voice/check.mjs` checks every line in `script.ts` against `public/voice/small/manifest.json` and the files (139 lines, 68 of them time-away phrases; about 2 MB of Opus). The takes there now are TTS placeholders put through `tools/voice/treat.sh`; the brief rejects synthetic voices, so they are to be replaced by human takes under the same names (`public/voice/README.md`) before release. Opus in Ogg does not decode on older Safari: there the lines are read only.

### Loading and lifetime

Round 23, compiling: `Engine.warm` starts all of a room's programs side by side in its first draw; `prime.ts` draws a thing once, unseen, while the room dissolves in (the small one, a ghost's floor echo); `Ghosts.rehearse` draws the old tape's stage once onto its own plate, so that the first pulse in a room does not stop the picture. `Below.preload('bell')` fetches the bell first at Vesper Falls, and `Below.ring` waits for it up to 0.75 s.

Nothing of this round is made or fetched at startup or in Free Explore: `Story` builds only inert objects (`Ghosts` is an idle pass, `Speech` fetches nothing until `learn`). Per room, in `loaded` and only while `active`: `leakObject` (one `leak-<room>.glb`), `roomBelow` (`room-below.glb` and `lamp-desk.glb`, at the World Disc and under an overlook), `Elder` (`lamp-desk.glb`, observatory), `Small` (Processional Way on), `Welcome` (Skymall after staying), the voice (from the Processional Way). `unloaded` disposes each (`release` in `real.ts` frees the GLB's geometry, materials and maps; a model that arrives after its room is gone is released on arrival); leaving Story Mode also rebuilds the room (`main.ts`).

### `ways.ts` and `trail.ts` — prints

`Ways(w,to,home)` lays the gold: inward from the visitor's start to the next arch (or to a point the story gives, as at the World Disc), and with `toward(actor)` one more trail that leaves that line and ends at somebody's feet. Nothing leads to the small one. With `home` true (a ticket that returned) one line of blue runs beside the gold, walked the other way. `archTo` and `archFrom` find the arches. `trail.ts` (`Ground`, `Prints`) samples the walkable floor and draws the prints, so no trail points through a wall or ends somewhere unreachable.

### `recall.ts`, `stops.ts`, `rounds.ts` — small parts

- `Album(picture,snap)`: keeps one small still of each room that a later room recalls, the first time it is seen, and lays it over the later room for about nine seconds. Stills stay in this browser and are not part of the ticket.
  Round 23: it also keeps, in memory only, one 640×360 still of the picture as each question is asked (`mark`, `moment`). The walk home lays an answer over that, or over the Atlas still where there is none.
- `saidBack(answers)` (`script.ts`) picks what is said on the walk home: two yeses (`weighs`) and one no (`spares`) at most, in the order asked. The no lines are `plainNo`. A line with no take in `public/voice/small/manifest.json` is read at the same pace and not heard. `stands(id,pulsed)` is how long a question waits.
- `Stops(audio)` (unused since round 21: no beat has `stops`, so Vesper Falls keeps running; the director's calls do nothing): falling water shut off at the lip, the highest fall first, then the froth and the haze. Only in a room whose beat has `stops`, and only from the visitor's first pulse there.
- `Prints.stray(x,y,z,yaw)` and `Prints.light(i,amount)` (`trail.ts`): one print off the gold, lit or dimmed (the overlooks).
- `shed.ts`: the Luminous Grove's dead cord, three loose turns on the lit right edge of the boardwalk at (1.25, 7) with its loose end in across the gold prints, drawn the way the live cord is but dead (one dull grey camera-facing filament about 2 mm thick, never under about 2 px, lit by the room with a low grey emissive, no glow); and the small one's stub in the same look, fraying into four finer threads (children added to the group; `small.ts` is not touched). Built in `loaded` only.
- `passer(w,e,thread)`: somebody crossing the Skymall's mirror floor who is drawn only in the reflection, while the night is in Act I. `spiral(w)`: the one in the Ochre Basin who walks a spiral and hears nothing. Once its reflection is in the middle 70% of the picture with nothing in the way and the visitor has moved 0.6 m, it stops and turns its head and body to `thread.along(1.5)` (the real cord, 1.5 m back) for 2.2 s, then walks on; looked away from, it waits up to 2 s more without spending its look.
- `rail(w)` (`rail.ts`): the Vestments in Story Mode. The room's own robes on stands are cut from child-size to towering down each side, the last hanger of the right-hand rail is bare and a pair of canvas shoes stands under it. It returns what undoes all of it (`unloaded`).
- In Act I the tall one is stood at the head of the Spectrum Arcade's stair (`glimpsed`, `shy` 25) and has gone through the far arch before a walker is half way.

### `scene.ts` — what the small one says and asks

**Round 25 changed this.** Silence is never stored as an answer, and the small one never answers for the visitor: only their own one pulse, then two, completes the lessons. A question left alone gets its reply to silence once and is asked again after 16, 32, 60 and 100 s (`spells`); it is kept in the ticket (`open`) and holds the arch. Where the text below says otherwise, see "Round 25" at the end.

`Scene(story)` runs the room the night has reached, in order: its line; the thing only a body can do there, or the first pulse, and what is said after; its question; its recall. A missing step is passed over, and where a question or a recall follows, a verb not done within 16 seconds is passed over too (`enough`: at 45 a walker was through most rooms before their question). Two pulses within 1.2 s are no, counted at once; one pulse is yes once that window has passed (round 22: while a question stands a second press 80 ms or more after the first counts, measured in real time; otherwise presses closer than 0.3 s are one); 75 seconds unanswered, or eleven metres walked away, is neither. The answer is given back first (`Below.answer`, `Listeners.mirror`), its reply about 1.3 s later. At the Processional Way, once the second pulse's ghost has gone (3.4 s after the last pulse), the beat's `teach` is asked the same way: yes gets the dip and nothing more, no gets the face turned away and the question again. It is never written to `answers`. It also owns the one word at the World Disc and the single control letter (`letters`, by `Device`: `'keys'|'touch'|'pad'`), shown after `patience` (40 s) to someone who has never used that control; the pulse's own letter comes after 20 s in a room (`letter`), or after 14 s of a standing question, to someone who has never pulsed.

Nothing is said out of frame (round 21). A line, question, reply or recall fires only when the small one exists and is visible, `Listeners.shown` and `framed`, within 4.5 m (`reach`; 5.5 m before round 22), and `s.age` has reached `lead()`: the room's waits (the time a walker needs for two fifths of the way to the next arch, at most 6.5 s, 0.3 s in the Valley of Spires; 4.5 s for stage-0 lines) are only the earliest time. There is no timeout. With no small one nothing is said. `Scene.due` reports, with no side effect, what the stage will say next (`''|'line'|'ask'|'recall'`); the director hands it to `Listeners.due` every frame so the small one comes round in front of a walking visitor for it. `you still have yours.` waits until it is within 3.5 m, then it lowers its head to the visitor's cord for a second (`lower(small,.6)`) and lifts it as the line comes. Answers are saved the moment they are given; a reply still pending at a crossing is dropped (`walked`, from `Story.crossed`), and a walked-away `none` reply is said only if the small one is in frame at that moment (otherwise dropped once the visitor is 11 m off). At the Processional Way, after the yes-dip to `teach`, `teachNo` (`is it raining here.`) is asked: two pulses get the normal no; one pulse, or nothing for 6 s, and it answers itself (two muted taps, `mirror(2)` twice 2.3 s apart). It cannot be walked away from; only a crossing drops it. Both lessons are kept in `data.known` as `'yes'` and `'no'`, and neither is written to `answers`. Round 22: both teaching questions and the second turn wait (`shows`) until the small one is framed within 3.8 m (4.1 m for the second turn) with no resident within 0.8 m of the sightline or of it, for 12 s at most; `'no'` is kept only once the second turn has played. At Vesper Falls the first pulse always brings the bell and bicycle, and the line may come 1.6 s after that first leak (`rang`).

### `passage.ts` — the last room

`Passage` owns the choice, the walk back and the way home. After the name has been said, walking on to within 3.4 m of the gold arch lets go of the cord (`let`): the heart stops, the ticket is `stayed`, and the small one walks to where the cord crosses its line, takes it up (`Listeners.fetch`, `Thread.grip`), says `passage.hold` and the cord drains in its hands; meanwhile the visitor is shown it (`guides`, `lead`): the walk eases out, the view is turned round to the small one (up to 2.6 s) and held there until the cord has drained and 0.8 s more (6.2 s after the line; if it has not started speaking 15 s after the turn round, they are turned back anyway), turned back to the arch (1.9 s) and drawn on through it, and `onward(target)` (set by the director: `crossed` and the same `travel` a step through the arch would make) takes them into the Skymall. `slows` is true past the small one's line once the name is said, and while guided: the director's `slow` eases the room's hour. A visitor through the arch some other way gets the line on the other side. `phase` is `''`, `'open'` (the choice stands), `'home'` (drawn back through the rooms) or `'woke'` (the last black); `carries` is true for the last two. While the choice stands `Listeners.bar` keeps the small one 6.5 m from the gold arch; 1.6 m past that line it says the visitor's word with a full stop (`passage.threshold` if there is none), once, and the heart rises to 1.5 at the arch. `stay()` is called on letting go, or by the director when the visitor crosses the maze's arch: the cord parts, the heart stops, the ticket is `stayed`, and `landing` is set for the room they come out in. Walking back along the cord for 40 seconds of effort (counted only while walking, with the cord giving just fast enough that the arch is always that far away) runs the film's `rewind` and `spool`, says the answers back over the Atlas stills of the rooms they were given in (`expose`, `reel`) with the tape all but held under each line and `Listeners.company='home'` keeping the small one in frame, then takes over for eight seconds without leaving the maze: the counter is put away, the camera is turned round (1.45 s, toward the small one if it is within 9 m of that arch, `company='left'`) and drawn backward into the arch it came in by, the small one is seen standing at the sill with nothing over it until 2.95 s (`lead`, 1.85 s before round 22), then the Atlas stills of the Ovoid Terrace, Evapopark, the Processional Way and the Skymall are exposed over the picture one after another, each for less time, the bars quicken, the tape runs off (`rewind` past 1), and it ends in `Slate.wake` with the address set to the Skymall. The ticket is `returned`. After 17 seconds of black, any key reloads to the title. `span(ms)` words the time away.

Round 21: on reaching the small one's line (6.5 m) the visitor is eased to a stop over 0.6 s (`halt`, through `Thread.drag`) and never let nearer than 4.0 m to the arch; the name, or `wait.`, shows there. Staying needs a fresh step: after the name has read (`!slate.busy`) plus 0.8 s, the key must be let go for at least 0.15 s, then a step toward the arch for 0.4 s inside the line; holding the key throughout never stays. `let` finds the fetch point along `Thread.along`, 2.6 to 3.0 m back (round 22), and the visitor's walk-out is capped so they end 3.0 to 3.2 m from the small one. At the grip `Thread.hold(true)`; the cord stays lit 3.2 s after the line starts (`lit`), drains over 2.2 s (`drains`), the camera stays on it 0.8 s more in the dark (`dark`), then turns back, all on the in-room frame clock (`Passage.after`), so an open panel cannot move the camera ahead of the cord. `hold(false)` on every exit, including `Passage.cancel()` from `Story.leave()`. The grip is at chest height (`small.y+.9`), 0.42 m to one side of its middle so the cord it holds is not hidden behind its own robe from the turned-round view. `carry` follows a polyline sampled from `Thread.along` back to the door. On the walk home at most three answers are said back, yes answers first in the order asked, and no held line beginning "you said".

### `director.ts` — the story

`Story extends Progress`. It is the only module that knows about the others. Surface used by `main.ts`: `active`, `label`, `summary`, `line`, `destination`, `silent`, `carried`, `slow`, `listening`, `tool`, `wantsNotes`, `offers(what)`, `begin()`, `leave()`, `restart()`, `loaded()`, `unloaded()`, `crossed(from,to,gate?)`, `between(dt)`, `forget()`, `heard(kind,value)`, `press()`, `always(dt,ms)`, `frame(dt,speed)`.

As built:

- **Opening.** A first night opens on black with about three seconds of room tone (`Below.leak('room')`), the deck's clunk, and then the picture, with the counter running. The interface stays off the black and the bloom and comes back afterwards.
- **A room is dressed when it is built:** the cord at the arch the visitor came by, the listeners, the room's object handed to `Strip.reveal` (from the Processional Way on, and until the second day after staying), the prints on the second frame once everybody is standing.
- **`press()` is the pulse.** It is not a pulse where the control would board a ride, unless a question stands. A pulse dips the hoods, swells the heart, and counts toward a standing question. In Act I nothing more happens. After that the first pulse only turns a hood; later ones call `leak`. In the Ochre Basin no hood moves, and neither there nor at The Anointing does anything come through.
- **`leak(seconds,depth,held)`** plays the room's sound and drives `Strip.pulse` or `Strip.hold`. The first leak of a night uses the opening's room tone. In the observatory it is `Strip.dead` and static. At the Evapopark `Strip.keep` is 1, so only the sound changes. From above 1.4 m the object is scaled up to the room.
- **What holds a leak:** standing still within 2.8 m of the one who turned (its hood comes down; released past 3.8 m); a pulse given while the hour is slow, until it runs again; standing behind the water in Silver Pools. Each bubble burst is a short, shallow leak, and eight seconds of stillness in the Sea of Pyramids is one too.
- **Body and realm.** Wading and rides call `Listeners.heed`. Organ notes count as pulses to the hoods.
- **The cord.** `Thread.drag` by act, `taut` from weight and cord paid out, and the heart. Finding the cord by turning round is recorded once and answered by the heart.
- **Vesper Falls:** the falls run on. The first pulse there is the usual leak (the bell and the bicycle); the beat's `after` line, `someone used to ring back.`, follows it, in frame.
- **The World Disc** (`beneath`). Looked at from within 13 m of `vantage` for .7 s: the visitor is lifted by `flight.toggle` and held with `sink=0`, `Listeners.gather(aim)` brings every standing hood to the brink, and `roomBelow` comes up while it is looked at. Room tone plays. `Scene.edge` asks the small one's line once they have settled (11 s, or 26 s if someone is still on the way). Away from the edge for two seconds, it sinks; the hoods stay. Once the word is given the gold is laid again, from the edge on to the arch. Round 23: a visitor standing within 1.02 m of the last of the gold is taken to be at the edge, with their eye 0.25 m higher (`brink`, `tiptoe`); once lifted, the strict test (`under.seen`) applies again.
- **Act II's wonder rooms** (`wonder.ts`, `Wonder`): a pulse calls `bend`, the room's own lights swell and warm toward gold from the visitor outward, the film is gilded and the room's sound hushes (`Below.quiet`). No hood turns, nothing comes through, no trail leads to anyone. The Spore Metropolis is mostly lit by its own shaders, so `attach(w,base,boost)` gives it `boost` 1: the lamps swell further, the gilding goes to 1, and a gold point light of its own (stood at attach at 0) swells from the visitor.
- **Arrivals in rooms 16 to 20** (`arrive`, 1.6 s in, not after staying): Cascade Gardens slows its own hour for 3.6 s (`slow`) with `Below.quiet`; Vesper Falls `Listeners.heed`s the visitor; Bubble Causeway and Spore Metropolis lift the small one's head (`Listeners.marvel`, 2 to 8.5 s), and the spores `stir` every robe; the Ochre Basin's wave comes once. In those five rooms `Ways` draws the gold taut (`straighten`: furthest straight walkable run, shoulder-clear, no step over .3 m, refilled every half metre).
- **Ochre Basin:** a pulse, or five seconds still, brings `Below.swell()`, at most once every nine seconds. **Evapopark:** the car's drop calls `Listeners.stir`.
- **Ghost objects** are built only where the beat's `leak.object` is true.
- **The overlooks** (`overlook.ts`, `Overlook`), in `loaded` only, where the beat has `overlook` and the ticket has not stayed: the chime, the stray print, and while standing or hovering within reach looking straight down (camera direction y < -0.93) for two seconds, `roomBelow` under the visitor inside a round where the floor thins (three full-screen veils, the room drawn with the dream's grade). Near it, `flight.sink` is 0. In the Forest Sanctum a story-only override of `w.floor`/`w.ceiling` lets the great cap be stood on, removed on unload. Stage 2's line is said once (`known` gets `below`).
- **The pulls** (`pull.ts`, `Pull`): `end` stops the gold mid-avenue at the City Above Clouds until the sky has been looked at (pitch over 0.72 for 2.9 s near it); `holds` makes the room's hour slow; `seats` are the two chairs of the Terrace's table (`flight.seat` 0.62). Both call `Slate.stop` and `Below.calm`; the gold is relaid on letting go (`relay`).
- **The lamp** (`lamp.ts`, `Elder`, `lampGhost`: the same real lamp as the desk's, its bulb on and lighting it on the old tape): in the observatory a pulse within 4.2 m of the tall one is taken by `Elder.pulse` before anything else: its lamp is revealed at its feet with a warm glow in the dream, `known` gets `lamp`, the head is driven through `Listeners.stand`, and `beat.tall` is said. A second time, `Strip.rip`.
- **Title hint:** after an ending the button's line (`summary`) is `Silver Cord` alone; the ending's own line (`titles.returned`) is shown once, under the name (`line`).
- **Endings and after.** `heft` is the ticket's weight, .2 for one that returned and 0 for one that stayed. A returned ticket gets blue prints, keeps its listeners, and is offered the choice again in the maze. A stayed ticket has no cord, no small one, no hood that turns, silent steps, and a gilding of .35 that fades; the Skymall's arch from the maze is filled in and solid (`shut`), the opening is filled with the hall's own wall material (found by a ray from the arch into the wall behind it), the visitor who has just come through it is stood a few steps inside it looking back at it, and `welcome.ts` (`Welcome`) fills it with soft gold light (an additive sheet and a gold point light stood at load, so nothing compiles later) that draws in and dims over 8 s until it is the wall, the gilding easing from 1 to the stayed .35, then turns the camera to the hall (7.4 to 10.2 s; `carried` until then). The tall one stands 9 m in with `shy` 0. `fade` rises by a third on each later day: the first takes a leak's sound, the second everything but the tear (`Strip.rip`, no object built), and at 1 `leak` returns false and `Slate.timeless` leaves the counter blank. `restart()` on a stayed ticket leaves the `stayed` flag, and a later night stands one more hood in the Skymall (`stayer`): 6.5 m along the gold and a step to one side of it, facing the way it leads, at scale 1.16 with its head up like the tall one's, deaf.

## Checks

Scripts are `analysis/cord-*.mjs`; how to run them and what they have shown is in [story-handover.md](story-handover.md). Stills go under `analysis/qa/cord/`. The audit interface (`?audit`, development only) exposes `story`, `engine`, `load` and `travel` to them.

## Round 24

**Words are judged when they come up.** `Slate.ready` (nothing up, nothing queued, no field open and the 0.35 s gap over) is what `Scene`, the overlooks, `pull.ts` and the tall one's lamp (`lamp.ts`) wait for, not `!busy`, so `speakable()` is asked in the frame the words appear. A line of the last passage is the exception: it waits for `Passage.meets()` and `!busy`.

**Where it goes to be seen** (`listeners.ts`). After 1.5 s of not being able to be seen (`vainly`) it goes nearer (`talkNear`, down to 1.2 m), rises off its floor (`stretch`, 1.21 m at most) or sinks toward it (`stoop` 0.35 m; `sat` 0.5 m for somebody seated). At the Terrace, `pull.ts` raises the look to the chair opposite as the visitor sits; any look of their own ends that.

**Speaking on the move.** `Glide.regard()`, asked for each frame, turns the body to the visitor however fast it goes; `Glide.minds` says it is doing so. `escort()` uses it for a question met walking, `last()` for the walk home, where the small one keeps 3.2 m ahead (less to the side on a narrow screen) and may draw back from somebody who walks into it. `Passage` begins the turn 3 s before a line and waits at most 1.5 s more, and only while the visitor walks. The walk stops 5.5 m short of the arch while lines remain and closes that in its last 9 s.

**One small one** (`recall.ts`). `Album.moments` holds canvases (it held URLs before round 24). The small one, its glow and its reflection are cut from each and the colours round it blended in.

**The cord.** `Drape.turns()`/`step()` carry a turn made beside a step (0.2 m high at most, within 0.48 m) at the step's height, eased over 0.7 m each side. `Route.wheel()` gives turns over 80° a radius of 0.22 m or more wherever one fits. `Thread.beckon()` leaves an unseen first bead owed; it goes after the bead home. `director.ts` keeps the time of the first failed bell at Vesper Falls. The last black reloads once.

**The loading display** (`src/loading.ts`, `src/met.ts`, `src/engine.ts`, `src/main.ts`, `#loading` in `src/style.css`; every mode).
- `Met` writes every shader program and every room (`id`, or `id+` when dressed for the story) this browser has drawn to `localStorage` `skymall.met.v1`. Another browser version starts empty.
- `load` arms the display about 0.1 s before a room not on that list is built; it stays unseen 0.21 s. If fewer than three programs are new it is dropped.
- `Engine.stage()` does all of a frame but the picture, and begins the programs. `Engine.unmade()` counts the unfinished ones without waiting. `animate` polls it, at most 9 s, until about a third are left, then draws: to draw sooner stops Chrome's whole display, this one included.
- Only `transform` and `opacity` may be animated in it, on the compositor. Hidden interface (H) hides it.

## Round 25

- **How a thing comes through** (`strip.ts`, `ghost.ts`). In 0.84 s: a shadow on the floor, then the thing darks first and feet first, then sharp, then its colour. It stands solid. It goes in 1.2 s, colour first and shadow last (`cues` in `strip.ts`). It is drawn into the room's own picture at its depth, before the VHS film, lit and reflected by one look round the room (`regard`). Glass, clearcoat and sheen are kept (`leaks/real.ts`). `Strip.stay` keeps the Terrace table through for as long as somebody sits.
- **A thing standing in falling water** (`userData.parts`, a plane; `userData.breadth`, how far it reaches in x). It is laid just this side of the sheet, and while it is through that sheet is drawn just before it (`Ghosts.falls`). Used by the car in Silver Pools.
- **The sound of a pulse** (`below/turn.ts`, `Below.through`). One small sound turns the tape and the object comes up behind it from 0.4 s, gone 1.05 s after the time asked for (`linger`, to match the picture). `turning` chooses it: `'backwards'`, `'printed'` or `'felt'`. In development `window.__turnKind`, set before Story Mode starts, does the same. `steady` lists object recordings that are plain noise and are kept low; take a name out when it has a better one. `Below.leak` is still the old way, used only by the opening, the overlook, the edge and the way home.
- **Yes, no and the arch** (`scene.ts`, `hold.ts`, `state.ts` `open`). The cord eases the visitor to rest 4.2 m short of the arch (`Engine.tether`, never set in Free Explore), its light sinks, the small one stands between. `Story.refuses(target)` is what the arch and `]` ask. The Atlas may still leave: the question goes along (`Scene.away`).
- **Loading** (`loading.ts` `patience` 430 ms). Not seen before that, and never if the room is drawn first. `Engine.begun` collects the programs of the room that is standing, those of what lies under it included.
