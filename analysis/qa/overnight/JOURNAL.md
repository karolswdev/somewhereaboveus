# Overnight refinement journal — *Somewhere Above Us*

Branch `overnight/lucid-refinement`, cut from `main` at `b26809d` (the merged
Crown). One entry per cycle. Every entry that changed the game was verified with
`analysis/overnight/verify.sh` (`tsc --noEmit`, `npm run build` with no
chunk over 500 kB, `node analysis/crown-check.mjs`: 35 assertions, the
AudioWorklet meter, frame times in all 34 realms). Before/after sheets are in
`analysis/qa/overnight/shots/` (top row before, bottom row after).

**Before merging:** the 140 evidence stills in `shots/` weigh 40 MB. If you
do not want them in `main`'s history, squash-merge and leave `shots/` out;
nothing in the game reads them.

Tools added for the shift, in `analysis/overnight/`:
`sweep.mjs` (six off-angle stills per realm: look back, look up, two
sideways from the path, levitated, look down — or any custom camera),
`sheet.py` / `grid.py` / `pair.py` (contact sheets), `verify.sh` (the gate).

Realms are called by their Atlas titles in the summary below; older entries
further down sometimes use the scene ids instead (`citadel` is Vesper Falls,
`reservoir` Cascade Gardens, `forest` Luminous Grove, `temple` Chromatic
Spires, `gorge` Violet Rift, `lobby` Lunar Rotunda, `curtain` Star Drapes,
`organ` Prism Chapel, `ritual` the Anointing, `gallery` Silver Pools).

## Read this first

**State:** 152 cycles. Every commit that touches `src/` or `public/` passed
the full gate before it was made, the latest at cycle 152; commits that only
add checks, tools or journal text say so and did not re-run it. Against
`main` the game itself (`src/`, `public/`, `index.html`) differs in 56 files (+966 / −138 lines; sixteen of the files are repacked models or refreshed thumbnails). `main` and
the crown branches are untouched. Worn VHS is still the default (the Crown
check asserts it on a fresh load).

**What changed, by pillar**

- *Off-angle craft:* turf barrows behind the lone rear arches (01, 04),
  Villa gate lodges (02), Prism Chapel porches (03), Lunar Rotunda dusk windows
  (05), Anointing oculus (06), Solarium pendant (08), Arcade rear bays and
  stairhead (09, 10, 15), pool planter and drums (14, glaze corrected in
  28), Rotunda cypresses (16), stars over Evapopark (92), a moonlit blind
  window on the back of each Skymall escalator (93), carpet runners round
  the Skymall's two upper end decks (96) and blind arches on their end
  walls (99). From above, the Villa's bare roof has a lit roof light
  over each wing (115). The Terrace's bare marble flanks are a starlit
  pool to the platform's edge (119). The Prism Chapel's ring of star
  windows now runs unbroken to its entrance (120). The Solarium's lamps
  light its ceiling (121).
- *Thresholds:* every one of the 114 gates was photographed head-on.
  Vesper Falls' exit was half-buried in spires and a boulder (20); six
  more doorways had portholes, wall light, boughs, columns or velvet
  showing inside them. Gate passages now cut all Crown scenery (21, 22).
- *Solidity:* a walker could pass through the Solarium banquette, the
  Masks' planter beds, the Villa's garden wall and the feet of the
  Anointing fins, then banks, mounds, groves and outcrops in six more
  realms, then rock-cut gates, arch legs and drapes; all now stop you
  (25–27), as do the Sanctum's boulders (29). Slides, pilgrims, phone
  portrait frames and GPU memory were checked and needed nothing (23, 24).
- *Sealed sets:* the Skymall showed hairlines of void along its end
  walls and, when levitating, behind its coffers; the Vestments along its
  skirting. Closed (31, 32). Every realm is now sealed from every
  reachable point (33). Cycle 34 found no z-fighting; that was wrong, and
  86 and 87 found and fixed nine places where two surfaces shared a plane
  (stair treads, the Grove's paving, the Masks floor, the Silver Pools' floor
  discs, a half-buried arch at the Arcade's stairhead and others). From the
  top of levitation the Canal, the Valley and the Cascade Gardens showed
  sky under the mountains; their ground now runs out to them (60, 61).
- *Feel:* joining Dream Drift from far off glides instead of being flung
  (17 → 7.8 m/s peak from 13.6 m; 49). The Silver Pools drift looks
  ahead instead of into a wall (52). Dream Drift no longer whips in
  the Apex (399 → 61°/s) or the Valley (18); Lucid Levitation can no longer rise out through the Arcade's
  glass, over the Processional Way's arches, or through the new vaults (12, 13),
  nor above the roof in the Arcade's end halls (57), through the
  Spore canopy (58), into the Villa's upper floor or over the Basilica's
  vault (59), over the Star Drapes' arches (62), into the stone of the
  Violet Rift's gate (64) or above the Hall of Emergence's globes (65).
  On the Terrace the gate under the landing can be walked to along the
  stair instead of only through a slot between two beds (69).
- *Since you woke (119 to 145), in one place:* the Terrace's flanks
  are a pool and its apron carries two coral rings (119, 129); the
  Prism Chapel's ring of windows is closed (120); the Solarium's lamps
  light its ceiling (121); the Arcade's stair is lit to the walls and
  its aisle soffits have lamps (124, 137); a spiral with a pilgrim at
  its heart lies in the Ochre Basin, seven figures stand in a dell
  behind the Cascade Gardens, and the Canal District's roofs are lit,
  all for whoever levitates (122, 130, 125, 126); the Bubble Causeway
  has a meadow (127); birds cross the Valley of Spires and pass the
  sun at Vesper Falls (128, 131); the Skymall's rear gallery stands
  on piers (133); the Spore Metropolis's canopy is a mushroom, stalks
  and gills (134, 135); the Penthouse Observatory's ceiling is an
  astrolabe (136); the Villa has a crescent of moonflowers and the
  Rotunda's stair landing a moon-phase dial, and both answer Dream
  Resonance (138, 139, 144); the Bubble Causeway's arch is turfed and
  the Violet Rift and Vesper Falls stand in land that runs to a
  horizon (140 to 142); the Skymall's upper level has night windows
  (145); and the HUD withdraws after 30 s as you asked, thumb-stick
  included (123, 132, 143).
- *Living world:* Dream Resonance did nothing visible in seven realms.
  The Rotunda's lamps now answer in a ring that climbs the drum (38);
  the Terrace, Disc, Sanctum, Spires and Masks glow fuller with it
  (39–41); and the city skyline of the Apex, Spires and Masks lights more
  of its windows (44). The Disc's planets glow (46) and the opening hall
  hints at its centre (45). All 34 realms now answer from the arrival
  point. Four waters a walker can enter made no wake and no sound
  (the Violet Rift's river, Vesper Falls' pool, the Valley of Spires'
  pond, the trough under the Bathers' weir); they do now (109).
  Standing pilgrims are solid (35, 42). One pilgrim now stands
  in the Ochre Basin to give the dunes their size (75).
- *No way backstage:* the Prism Chapel let a walker slip behind its drum
  (36).
- *Sound:* parquet, carpet and sand footsteps (11); carpet also on the
  Skymall's upper runner and the Masks' colonnade runners (103); stone
  under the Luminous Grove's promenade and the Chromatic Spires' path,
  stair and terrace (104); carpet on the `spires` arrival runway (105); stone on the bare rock of Vesper Falls and the Violet Rift's banks (110). Measured: all 34
  realms sit in one loudness band with headroom (67).
- *Web:* tagline wrap (07), Atlas tiles share a top edge (54), link-preview card and description (17), Atlas
  thumbnails refreshed for the Arcade (15), Vesper Falls (20), Bathers, Star Drapes,
  Silver Pools and Solarium (28) and the Ochre Basin (75). The Atlas
  dialog announces its name to assistive technology (74). On a touch
  screen a double tap is `E`, so resonance and the rides are reachable
  on a phone (79).
- *Load:* the waiting Enter button breathes (81); the three heaviest
  models, then foliage and geology, are packed like the Crown kits:
  4.9 MB off the first load (82, 83); all twelve download together,
  starting with the page (85).
- *Checked and left alone (64–75):* a day-old clock, the world at
  2560 × 1080, invisible walls, stairs underfoot, loudness per realm,
  twenty minutes of every actor, frame cost at the top of levitation.

**Needs your ears or eyes — I could not judge these myself**

1. **Footsteps (11, 103–105, 110).** Checked by meter only. Walk the Solarium (wood),
   the Vestments and the Basilica's runner (carpet), the Ochre Basin (sand).
2. **Link preview (17).** URLs assume `https://somewhereabove.us`; the
   description sentence is mine.
3. **Apex drift (18).** The route is the same but two glances changed
   direction; watch one full `C` drift there.
4. **Solidity (25–27, 29).** Dozens of things that looked solid and
   were not now stop a walker. Most are plainly right (walls, rock,
   columns). Two are taste: the Disc's eight toy groves and six basins
   are now obstacles on a small meadow, and the Star Drapes' velvet beside
   the way back is a wall. Each is one `w.round`/`w.solid` line to undo.
5. **Pilgrims are solid (35).** Standing figures now stop you half a
   metre away instead of letting you walk through them. One block in
   `World.blocked()` to undo.
6. **Resonance answers (38–41, 44).** Press the resonance key in the
   Rotunda, Terrace, Sanctum, Spires, Disc, Masks and Apex. I judged them from stills
   only.
7. **The opening hall's hint (45).** A resonance from the doorway now
   brings the centre's light down for a moment. One line in
   `src/scenes/emerge.ts` to undo.
8. **`C` from the Skymall's gallery dissolves the room (48).** Already
   so on `main`: from 13% of reachable spots (all of the Mall's upper
   level, the Luminous Grove's floor, half the Terrace) Dream Drift cannot find a
   clear line to the path and re-arrives instead. Measured, not changed.
9. **The longer glide onto the drift path (49).** `C` from a far corner
   now takes up to 4.5 s to reach the path instead of always 1.2 s.
10. **Touch (55, 79).** A double tap now stands in for `E` (resonate,
    board, ascend); please try it on a real phone. Levitation, sprint,
    zoom, Dream Time and previous/next realm still have no touch
    equivalent, and the Controls panel still lists mostly keys.
11. **Levitation caps (57–59, 62, 64, 65).** Eight realms now stop a
    levitating visitor under a roof they used to pass through. The one
    that is taste rather than repair is the Hall of Emergence (65),
    capped under its globes.
12. **The Terrace's flanks (72, 119).** The bare marble outside the
    garden wall ran 8 to 17 m to the platform's edge with nothing on
    it. It is now a still pool to the edge, with one coral kerb line.
    If you meant a plinth in space, it is one block in
    `src/scenes/terrace.ts`; see `shots/119-terrace-flank-pool.jpg`.
13. **The lone pilgrim in the Ochre Basin (75).** The only thing this
    shift added to a realm's cast. One line to remove if the basin was
    meant to be empty; see `shots/75-ochre-basin-lone-pilgrim.jpg`.
14. **The lens on a phone held upright (78).** Same vertical lens as a
    desktop, so a narrow horizontal view. `wideLens()` in
    `src/engine.ts` is where a portrait rule would go (it already has
    one for the Disc). See `shots/78-portrait-lens-58-vs-74.jpg`.
15. **First load (81–85).** It was 16.9 MB before Enter; packing five
    of the older models with your own `pack()` brings it to about 12 MB,
    and the models now download together from the first moment (7.3 →
    4.9 s at 20 Mbit/s). Safari and Firefox were not tried (see 85).
    All twelve GLBs still load up front. Loading each realm's models
    when it is first visited would cut the wait much further, but that
    restructures the material modules and wants you awake. Please also
    glance at the Spires, the Disc's planets and the Hall of Emergence
    once: I compared 74 stills and found no visible change.
16. **The Skymall's upper floor (93, 96, 99).** The opening realm
    gained three things nobody asked for: a blind moonlit window on the
    back of each escalator, carpet runners round both end decks, and
    the galleries' blind arches on the two end walls. All use the
    hall's own colours and motifs, and none shows in the opening view.
    Ride an escalator up and walk the circuit; each is a few lines in
    `src/scenes/interiorMall.ts` to undo.
17. **Stars over Evapopark (92).** The Park's sky was the only clear
    night sky without stars; if that was deliberate, it is one argument
    in `src/scenes/exteriorPark.ts`.

18. **Wading in the Violet Rift (109).** The realm's whole path is its
    river, so every step there is now a wade with rings instead of a
    footstep. That matches the Bubble Causeway, but it changes how the
    Rift sounds end to end. If the river was meant as a glass floor,
    remove the `gorge` case in `src/presence.ts`.

19. **Footprints in more realms? (113, not done.)** Glowing prints
    follow a walker in five realms only. They would work as they are
    in the Maze, on the Masks' runner, in the Prism Chapel and the
    Anointing: add the ids to the list in `src/presence.ts`. See
    `shots/113-footprint-trial-not-kept.jpg`.

20. **The Villa's roof lights (115).** The only thing added tonight
    that exists purely to be found from the air. Levitate over the
    garden and look down. Six lines in `src/scenes/exteriorGrove.ts`
    to remove; see `shots/115-villa-roof-lights.jpg`.

21. **Movement III is the quiet one (117).** Metered alone in the
    Skymall, Rhodes (III) sits about 10 dB under Spires (VI) and 6 dB
    under the others. Ten-second windows, so partly the music's own
    dynamics; if it is not meant, the balance is in `src/audio/score.ts`.
22. **The HUD now withdraws (123).** You asked for it mid-shift:
    gone 30 s after entering, one dissolving line on how to wake it
    (**H**; on touch, the top of the screen), line gone at 45 s. Mine
    to check: the wording *The instruments sleep · H wakes them*, that
    it withdraws again 30 s after each recall, and the touch path,
    which now passes in touch emulation (143: the thumb-stick fades
    with the rest and shows while held) but has not been on a real
    phone.
23. **Three things to find from the air (122, 125, 126).** A spiral
    drawn in the Ochre Basin's east plain; seven robed figures round a
    light in a dell behind the Cascade Gardens' east ridge; lit roof
    lights on the Canal District's houses. None shows from the ground
    except a hint of the spiral. The spiral is the boldest; each is
    one block to remove.
24. **Smaller finish (119 to 121, 124).** The Terrace's flanks are a
    pool; the Prism Chapel has its two missing windows; the Solarium's
    lamps light its ceiling; the Arcade's stair is lit to the walls
    (its Atlas thumbnail was refreshed).
25. **Birds (128, 131) and a meadow (127).** A V of white birds
    crosses the Valley of Spires' sky for 35 s in every 96, and a
    gold one passes the sun at Vesper Falls; the Bubble
    Causeway's banks have grass and pale flowers (thumbnail
    refreshed). Both are one block each.
26. **Two first impressions (133, 134).** The Skymall's rear gallery
    stood on four bare grey drums, the first thing seen on turning
    round at the start; they are piers now. The Spore Metropolis's
    arrival canopy stood on four plain tubes; they are stalks now,
    and the cap has gills (135).
27. **An astrolabe overhead (136).** The Penthouse Observatory's
    black ceiling band carries hour lines, an off-centre ecliptic and
    small fixed stars; its Atlas thumbnail was refreshed.
28. **Moonflowers (138).** A crescent of pale flowers on the Moonrise
    Villa's east lawn; levitate (`L`) to see what shape it is.
29. **The Rotunda's landing and undercroft (139, 147).** Climb the
    grand stair in the Lunar Rotunda: the landing has a moon-phase
    medallion. Then go under it: someone is there.
30. **Three realms grounded from above (140 to 142).** The Bubble
    Causeway's arch is turfed; the Violet Rift and Vesper Falls sit
    in land that runs to a horizon instead of empty sky. Levitate
    (`L`) in each.
31. **The Skymall has windows (145).** Take the escalator up: the
    blind arches round the upper level look out on the stars.
32. **The Basilica's windows (146).** Tracery in all thirteen; its
    Atlas thumbnail was refreshed.
33. **Four look-backs (147, 150, 151, 152).** Under the Rotunda's
    stair landing; the walls you entered the Silver Pools and the
    Bathers by; and, from the altar of the Red Basilica, the wall
    over the door.

**Audits you can re-run** (dev server on 5193; all in `analysis/overnight/`):
`drift-audit.mjs` (drift path vs collision), `drift-feel.mjs` (turn rates),
`reach-audit.mjs` (every gate reachable on foot), `leak-audit.mjs` (GPU
memory over repeated tours), `steps.mjs` (walking audio meter), `ui.mjs`
(three viewports), `gate-audit.mjs` (head-on viewpoints for every gate),
`walkthrough-audit.mjs` and `phantom-audit.mjs` (collision against what is
seen), `slice.mjs` (ASCII plan of a patch), `actor-audit.mjs`, `portrait.mjs`,
`hole-audit.mjs` (void seen through gaps; `RISE=2,4,7` for levitation),
`zfight-audit.mjs` + `zfight-view.mjs`, `context-loss.mjs`, `atlas-drift.py`,
`doorway-audit.mjs` (scenery in a gate's approach), `join-audit.mjs` (where `C` dissolves), `drift-sheet.mjs` (what each drift shows), `rise-audit.mjs` (levitating through what is overhead), `aerial.mjs` (open-air realms from the top of levitation), `top-sheet.mjs` (highest view over each path), `inside-audit.mjs` (levitating into an object), `loudness.mjs` (master level per realm), `squeeze-audit.mjs` (gates reached only through a narrow gap), `long-clock.mjs` (views after hours of clock time), `unseen-wall-audit.mjs` (stops with nothing visible to cause them), `long-run-actors.mjs` (twenty minutes of every actor), `first-load.mjs` (the wait before Enter on a throttled link), `closeup.mjs` (surfaces at arm's length), `coplanar-audit.mjs` (boxes sharing a plane), `plane-audit.mjs` (any two meshes sharing a plane), `feet-audit.mjs` (pilgrims' feet against the ground), `hover-audit.mjs` (props hovering over what is under them), `wander.mjs` (stray corners), `resonance-audit.mjs` + `resonance-film.mjs`, `live-resonance.mjs`,
`sweep.mjs` with `KINDS=end,side`, `KINDS=top,topback`, `KINDS=exit` or
`KINDS=midup,endup`; and from 90–98: `closeup.mjs` (`WANDER=1`),
`from-gates.mjs`, `stocks.mjs`, `blank-audit.mjs`, `high-ground.mjs`,
`ascents.mjs`; and `water-audit.mjs` (walkable water the wake system
does not know) with `wade.mjs` (photograph a wake), and `movements.mjs`
(meter each movement of the score alone), `organ-keys.mjs` (the Prism
Organ played in every movement).

---

Baseline before any change: build clean, largest chunk 324 kB, Crown check
35/35, 0 silent and 0 non-finite quanta, worst median frame 16.7 ms.

---

## 01 · Barrows behind the lone arches (`f2f44df`)

- **Seen:** looking back from the landing spot in Reservoir, Lantern Forest,
  Temple, Bubbles and Spores, the arch you came through stood alone on open
  grass like a prop — a door with sky all round it. (Valley, Citadel, Desert
  and Gorge already set theirs into rock.)
- **Changed:** `barrow()` in `src/scenes/fallsCrown.ts` raises a turfed
  tumulus behind the rear arch — steep where the door is cut, long and low
  where it runs back — with two splintered crag jambs and scree at its feet
  (existing `CragTall`/`CragBroad` castings, two instanced draws). Bubbles
  gets the bare mound to keep its smooth hills. A collision strip keeps the
  visitor out of the turf; the gate itself is untouched.
- **Why it is better:** the way back now reads as a door cut into the land,
  the oldest image of a threshold there is, instead of scenery.
- **Verified:** tsc 0 errors; build clean, `realms-outdoor` 201.1 kB (+1.2);
  Crown check 35/35; 0 silent / 0 non-finite quanta; worst median 16.7 ms,
  worst 95th 16.8 ms.
- **Shots:** `shots/01-barrows.jpg`

## 02 · Gate lodges for the Villa (`574d608`)

- **Seen:** turning round on the Villa lawn, the way back was a small lone
  arch between two fat terracotta bollards — a cylinder, a ball and three
  hoops each. The crudest primitives left in the outdoor realms, and the
  first thing you see if you look behind you.
- **Changed:** the bollards are now two round gate lodges (`SluiceTower`,
  `SluiceRoof`, `SluiceLights` castings in the house's rose stone, slit
  windows lit amber like the Villa's own), with a low garden wall and a
  clipped hedge running from the arch out to the pines. Five instanced
  draws replace ten primitive meshes; collision is unchanged.
- **Why it is better:** the estate now has a boundary and a gate that
  belong to the house, and the lit slits answer its windows across the lawn.
- **Verified:** tsc 0 errors; build clean, `realms-outdoor` 201.6 kB;
  Crown check 35/35; 0 silent / 0 non-finite quanta; worst median 16.7 ms,
  worst 95th 16.8 ms.
- **Shots:** `shots/02-villa-lodges.jpg`

## 03 · Vaulted porches for the Prism Chapel (`22d624d`)

- **Seen:** the organ hall is a round drum inside a square box, and both
  thresholds were bare slots cut the full 18 m height of the drum. Looking
  back from the hall you saw a black stripe above the arch; standing in the
  arrival spot and turning your head you saw the dark space *between* the
  drum and the box — and you could walk into it, behind the set.
- **Changed:** each slot is now a portal bay shaped like the hall's star
  windows (same moulding, wider and lower), opening into a short barrel
  vault with side walls, a pale band at the springing, an end wall behind
  the gate and three small stars under the crown. Collision follows the
  porch walls, so the void behind the drum is no longer reachable.
- **Why it is better:** the first and last thing seen in the Chapel is now
  architecture rather than the edge of the stage; the arrival frame toward
  the organ is unchanged.
- **Verified:** tsc 0 errors; build clean, `realms-indoor` 157.3 kB; Crown
  check 35/35; 0 silent / 0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/03-organ-porches.jpg`

## 04 · Dusk windows in the Lobby's arrival wall (`05d6deb`)

- **Seen:** the Moon Lobby's flanks open on a twilight treeline through
  tall arched windows, but the wall you arrive through was a blank maroon
  slab with one small arch in it — the flattest back wall of the interiors.
- **Changed:** two more of the same arched windows, one either side of the
  entry, looking out on the same dusk. The `twilight()` horizon shader gained
  an `across` switch so it can face along z as well as x (the Suite's veil
  is untouched). Two panes and two mouldings; no new materials or lights.
- **Why it is better:** turning round now gives horizon on three sides, so
  the room reads as a pavilion in a landscape rather than a box.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms, worst 95th 16.8 ms.
- **Shots:** `shots/04-lobby-dusk.jpg`

## 05 · A barrow for the Sanctum, and a clean bill for Dream Drift (`2c5b301`)

- **Seen:** the Sanctum's arrival arch had the same fault as the five
  fixed in 01: a door standing alone on the forest floor.
- **Changed:** the same turfed barrow and crag jambs, in the Sanctum's
  moss tone.
- **Audit (no change needed):** `analysis/overnight/drift-audit.mjs` walks
  every realm's Dream Drift (`C`) spline in 15 cm steps and tests each
  point against the collision volumes and the floor. All 34 paths
  (1,570 m in total) are clear, including the new porch and barrow volumes.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms, worst 95th 16.8 ms.
- **Shots:** `shots/05-sanctum-barrow.jpg`

## 06 · An oculus for the Anointing, and a clean bill for GPU memory (`eb81be9`)

- **Seen:** look up in the Ritual chamber and the great column of light
  simply ended against a flat black ceiling box 11 m up.
- **Changed:** the beam now leaves through a round oculus open on the
  night — the Chapel's own `galaxy` aperture shader, a dark stepped collar
  and one thin amber line. One disc and three tori; no lights added.
- **Why it is better:** the rite now points somewhere. The landing frame is
  unchanged (the ceiling is out of shot); the reward is for looking up, and
  for the Drift camera as it climbs past the pillars.
- **Audit (no change needed):** `analysis/overnight/leak-audit.mjs` tours
  all 34 realms five times. Geometries, textures and shader programs are
  identical on the last two laps for every realm (textures settle at 52
  once all 34 Atlas plates are cached; programs at 99 in Skymall), and the
  JS heap after a forced GC is 72 → 73 → 73 → 73 → 73 MB. No WebGL or heap
  leak across 170 realm loads.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms, worst 95th 16.8 ms.
- **Shots:** `shots/06-ritual-oculus.jpg`

## 07 · Page audit at three viewports; the tagline no longer orphans a word (`10e413b`)

- **Audit:** `analysis/overnight/ui.mjs` opens the real page at 2560×1080,
  1366×768 and 390×844 and captures the title card, the world, the
  Dimension Atlas (`M`) and the Analog Deck (`F`). Nothing overflows the
  viewport at any size, 0 console or page errors, Worn VHS is selected in
  the Deck on all three.
- **Seen:** on a phone-width screen the breathing tagline wrapped as
  "Release the weight of the waking / world", one orphaned word.
- **Changed:** `text-wrap:balance` on the tagline (one CSS declaration).
  It now breaks "Release the weight / of the waking world".
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/07-narrow-tagline.jpg` (left before, right after),
  `shots/07-ui-laptop.jpg`, `shots/07-ui-narrow.jpg`, `shots/07-ui-ultrawide.jpg`

## 08 · A rose and a pendant for the Solarium ceiling (`022078b`)

- **Seen:** the Solarium has velvet, parquet, a crown moulding and a cove
  wash — and above them a completely blank dark ceiling. Looking up, or
  back from the far door, the top third of the frame was empty.
- **Changed:** a plaster ceiling rose (`RoundReveal`) and one alabaster
  pendant in a brass cage (the Arcade's castings and `alabaster` glass)
  hang off-centre toward the door, with a soft halo. No light added.
- **Why it is better:** the room gains a centre and a warm point that
  answers the wall sconces; the opening frame toward the sun window is
  pixel-for-pixel as before (the pendant sits just above it).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/08-suite-pendant.jpg`

## 09 · The Spectrum Arcade's rear bays join the nave (`4741d73`)

- **Seen:** the Arcade's nave ahead of the landing spot is all fluted
  columns, blind arches and jewel lancets — but turn round and the bays
  under the rear galleries were four bare cylinders and four flat,
  dark-mauve arch shapes painted on the wall.
- **Changed:** the rear bays now carry the nave's order: the same
  `ArcadeColumn` castings with brass collars in place of the cylinders,
  `BlindArch` niches, and a slim jewel light in each (violet and blue, the
  cool end of the vault's spectrum) with a faint halo. Kit capacities
  12 → 16; four primitive meshes and four flat panes removed.
- **Why it is better:** the room is now finished in the round; the opening
  frame toward the stair is unchanged.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/09-arcade-rear-bays.jpg`

## 10 · The Arcade's stairhead stops bleaching (`7e332da`)

- **Seen:** a second sweep (`KINDS=end,side`: look back from each exit,
  look sideways late on the path) showed the top of the Arcade's grand
  stair — where the visitor stands before leaving — as a bare mauve block
  under a lamp so strong that floor and arches burned out to flat white,
  with blank dark walls either side.
- **Changed:** the landing is tiled, the nave's terracotta runner with its
  pale edge lines is carried up to the far arch, each flank closes with a
  blind arch and a jewel light, and the landing lamp is turned down
  (78 → 30) so stone keeps its tone.
- **Why it is better:** the last view of the Arcade, looking back down the
  stair into the spectrum, is now framed by finished architecture instead
  of an overexposed stage block. *(Corrected in 15: the opening frame did
  change — the stairhead glow dimmed.)*
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/10-arcade-stairhead.jpg`

## 11 · Parquet, carpet and sand underfoot (`2426cc7`)

- **Heard (in the code):** footsteps knew three grounds — wet tile, stone
  and soil — so the Solarium's parquet, the Vestments' carpet, the Red
  Basilica's runner and the Ochre Basin's dunes all rang like stone or soil.
- **Changed:** `Room.ground(pos)` in `src/audio/index.ts` picks what is
  underfoot, by realm and position: **wood** in the Solarium (a dry knock
  with the board's note, heel then toe), **carpet** in the Vestments and on
  the Basilica's 6 m runner only (no click, a soft low press; step off the
  runner and the terrazzo answers again), **sand** in the Ochre Basin (a
  soft give and a short run of grains after it). Same `burst`/`tone` voices,
  same panning and bus, levels at or under the existing steps.
- **Honest note:** I cannot listen. This was checked by meter only —
  `analysis/overnight/steps.mjs` walks each realm for 3 s under an
  AudioWorklet: 0 non-finite samples, walking peaks 0.34–0.43 against
  0.18–0.39 for the untouched Skymall and Valley, RMS within 10 % of
  standing still. Please give the four realms a listen; each recipe is
  four lines and easy to retune or drop.
- **Verified:** tsc 0 errors; build clean, `sound` chunk 39.8 kB; Crown
  check 35/35; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 12 · Levitation respects the new vaults and the Solarium lamp (`cf68dbf`)

- **Seen (self-review of 03 and 08):** Lucid Levitation (`L`) takes its
  headroom from a per-realm ceiling table. The Chapel's table still said
  18.4 m everywhere, so a visitor rising inside one of the new porches
  would have passed straight up through its vault; and the new Solarium
  pendant hung in open flying space.
- **Changed:** the Chapel now has a `w.ceiling` that follows the porch
  vault outside the drum, and the Solarium one that dips under the lamp.
- **Tested in the engine:** holding rise for 15 s — Chapel porch tops out
  at 6.4 m (vault crown 7.6), under the dome 17.4 m as before; Solarium
  5.2 m in the room, 2.5 m directly under the pendant.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35 (including
  `L` and double-Space); 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 13 · Levitation stays inside the Arcade's glass and under the Procession's arches (`f16bcac`)

- **Seen:** a third sweep (`KINDS=top,topback`) holds rise for 25 s in
  every realm and looks down both ways from wherever Lucid Levitation tops
  out. Two realms broke the dream: in the **Spectrum Arcade** the visitor
  rose through the stained-glass barrel and hovered *outside* it, looking at
  the back of the panes; in the **Procession** they rose above the coffered
  arches and looked at their bare extrados and the pendulum brackets.
  (Both predate tonight; the other 32 realms hold up from the top.)
- **Changed:** each gets a `w.ceiling` that follows its real vault — the
  Arcade's glass profile, the Procession's arch intrados (and a lower cap
  in the aisles).
- **Why it is better:** the highest view in the Arcade is now the best one
  in the realm — inside the spectrum, level with the balustrades, shafts
  falling past. The Procession's is a clean bird's-eye of the pilgrims
  between the piers.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/13-levitation-ceilings.jpg` (top: before, bottom: after)

## 14 · The pools' dark masses become glazed things (`114fbe9`)

- **Seen:** at walking range two bath realms had large flat-dark volumes
  that read as holes: the olive box and black slab beside the Silver
  Pools' cascade (a planter and its mural wall), and the near-black balcony
  drums under the Bathers' slide parapets.
- **Changed:** the planter is glazed sea-green tile with a pale coping and
  greener planting, its wall is aubergine tile; the Bathers' drums are
  aubergine tile with a pale course under the melon parapet, so they catch
  the pink pool light instead of swallowing it.
- **Judgement:** a small gain, kept because nothing got busier — first try
  at the planter (bright mint) was too loud and was deepened before commit.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/14-pools-dark-masses.jpg`

## 15 · Arcade beacon restored; Atlas drift check (`2c0c04c`)

- **Seen (self-review of 10):** I rendered every realm's opening still and
  measured it against its Atlas thumbnail. 28 of 29 are within film-grain
  noise, so tonight's work has not disturbed the landing frames — except
  the Arcade: turning the landing lamp down to 30 had dimmed the glowing
  stairhead that draws the eye down the nave. Entry 10 wrongly said the
  opening was unchanged.
- **Changed:** landing lamp 30 → 46: the stairhead glows from the nave
  again, and stone on the landing still keeps its tone (the original 78
  bleached it white). `public/atlas/arcade.webp` refreshed from the new
  opening still. (Five realms — sanctum, masks, terrace, disc, maze — have
  no `main` view in `analysis/crown/views.mjs`, so they were not compared.)
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/15-arcade-opening-before-after30.jpg` (left column:
  old thumbnail above the too-dim version), `shots/15-arcade-final.jpg`
  (opening, look-back, landing at 46).

## 16 · The Cypress Rotunda's trees stop wearing camouflage (`c44f160`)

- **Seen:** up close and from the side, the cypresses' foliage shader laid
  big hard yellow-green blotches over near-black (grain sampled at one
  coarse scale, contrast 0.27–1.16) — the harshest surface left in the
  last realm, right beside the path.
- **Changed:** the same shader now reads fine sprays (grain at 2.7×) over a
  soft clump tone (0.37×), with contrast roughly halved and the yellow tips
  smaller and quieter. No geometry, texture or draw-call change.
- **Why it is better:** the trees read as dense dark cypress with depth, so
  the lit niches and the white figure carry the frame again.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/16-maze-cypress.jpg`

## 17 · A link preview for the dream (`6d25b95`)

- **Seen:** `index.html` had a title and theme colour only — no description
  and no share card, so a pasted link to the site shows as a bare URL.
- **Changed:** added a meta description, canonical URL, Open Graph and
  Twitter large-card tags, and `public/share.jpg` (1200×630, 147 kB): the
  Skymall's opening frame under Worn VHS, no text on it. Nothing in the
  running page changes; the image is only fetched by link unfurlers.
- **Please check:** the absolute URLs use `https://somewhereabove.us`,
  the host named in `deploy/gateway.py`. If the site is served elsewhere,
  change the three URLs in the head. The description line ("An interactive
  dream. Thirty-four rooms of a place somewhere above us, to walk through
  with headphones on.") is mine — edit freely.
- **Verified:** tsc 0 errors; build clean; `dist/share.jpg` and the tags
  ship; Crown check 35/35 (0 failed requests); 0 silent / 0 non-finite
  quanta; worst median 16.7 ms.
- **Shots:** `shots/17-share-card.jpg`

## 18 · Dream Drift no longer whips its head in the Apex and the Valley (`30e6e6d`)

- **Measured:** `analysis/overnight/drift-feel.mjs` flies all 34 Dream
  Drifts at 60 Hz and reports how fast the camera turns. 30 realms peak
  under 50°/s. Two did not: the **Apex** snapped at **399°/s** two seconds
  before its exit (and at 178 and 107°/s earlier), and the **Valley**
  swung at 87°/s. Cause in every case: the gaze target travelled straight
  through, or within a metre of, the drifting camera.
- **Changed (gaze only, plus one waypoint):** Apex — the look past the
  seated figure now leads ahead instead of behind, the reversal at the
  pyramid pans wide across the skyline (one path/gaze waypoint added, and
  the turn pulled 1.2 m back from the end wall), and the final gaze stays
  beyond the gate. Valley — the turn-back toward the exit begins earlier
  and sweeps across the falls instead of spinning on the spot.
- **Result:** Apex peak 399 → 61°/s (peak acceleration 2564 → 142°/s²);
  Valley 87 → 39°/s. Stills along both drifts show finished views the
  whole way round. Drift collision audit still clear in all 34 realms.
  Left alone (brief, 58–64°/s): Emerge, Sanctum.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/18-apex-drift-frames.jpg`, `shots/18-valley-drift-frames.jpg`
  (stills along the new drifts; there is no "before" still for a whip).

## 19 · Every gate can still be walked to (`ba23655`)

- **Why:** tonight added collision in eight realms (barrows, porch walls,
  lodges). The Crown check travels by loading realms, not by walking, so it
  would not notice a gate sealed behind new stone.
- **Added:** `analysis/overnight/reach-audit.mjs` flood-fills the walkable
  floor of each realm from its start point (0.2 m steps at eye height,
  following height-dependent floors such as the Skymall's galleries and the
  Lobby stair) and checks each gate's threshold is inside the filled area.
- **Result:** all 114 gates in 34 realms can be walked into. No code
  change was needed. Also added a "Read this first" summary at the top of
  this journal.
- **Verified:** no source change since 18, whose gate run stands (35/35,
  0 silent / 0 non-finite quanta); the gate was not re-run for this commit.

## 20 · The Citadel's gate is an open doorway again (`34e3172`)

- **Seen:** a fourth sweep (`KINDS=exit`: three metres short of each
  realm's way out) showed the Citadel's exit arch half-filled with scenery:
  the base of a spire cluster and a dome plinth hung inside the top of the
  passage, a spire stuck through its right wall, and a black boulder from
  the lowest waterfall covered the left jamb and a third of the opening.
  It showed in the opening frame too, as a ragged arch.
- **Changed:** the first terrace's spires and dome stand 3.2 m further
  back, behind the passage; the side cluster stands clear of its wall; and
  `spillway()` gained an optional `tight` side so the fall that ends
  against the gate keeps a slim shoulder stone there.
- **Why it is better:** the way out of the Citadel reads as a clean dark
  portal from the first frame to the threshold. Atlas thumbnail refreshed.
- **Also:** `analysis/overnight/gate-audit.mjs` lists a head-on viewpoint
  for every gate (its automatic "intruder" list is too noisy to trust —
  use the viewpoints with `sweep.mjs` and look). All 112 gate photographs
  are in `shots/20-all-gates-a.jpg` and `-b.jpg`; the ones that still need
  work are taken up in the next entries.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 silent /
  0 non-finite quanta; worst median 16.7 ms; Citadel gates reachable.
- **Shots:** `shots/20-citadel-gate.jpg`

## 21 · Gate passages cut through Crown scenery, as they cut through walls (`4931bcf`)

- **Seen:** the head-on photographs of all 112 gates (entry 20) showed
  six more doorways with something inside them: two planet portholes
  crossing the Dream Curtain's east gate; water-light "marble" filling the
  side gates of the Bathers and the Silver Pools; spectral light in a Lobby
  gate; fir boughs hanging inside gates in the Temple and the Villa; a
  rotunda column and an obelisk inside two Cloud gates.
- **Cause:** every `w.mat` surface already discards fragments inside a
  gate's passage (`inVault`). The Crown materials added later did not.
- **Changed:** the passage test is exported from `surfaces.ts` (`vault`,
  `gateCut`) and applied to the Crown finishes (`finish`, `travertine`,
  `gilt`), `masonry`, conifer and conservatory foliage, and the three
  wall-light shaders (`caustic`, `waterLight`, `spectralCaustic`). The two
  portholes that crossed the Curtain's east gate are removed.
- **Why it is better:** a doorway is a clean dark threshold in every realm,
  and future scenery placed across one will be cut automatically.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors (all shaders compile); 0 silent / 0 non-finite quanta; worst
  median 16.7 ms; all 114 gates still reachable on foot.
- **Shots:** `shots/21-gate-passages.jpg` (before above, after below),
  `shots/21-all-gates-after.jpg`

## 22 · Velvet stays out of the doorways too (`b70305c`)

- **Seen:** after 21, the Emerge hall's gate to the Masks still showed two
  thin slivers of the neighbouring drapes inside its passage.
- **Changed:** the same `gateCut` on two velvet materials (the Emerge
  hangings and the ceremony velvet). The Solarium's velvet is left as it
  was; no gate crosses it. Summary at the top of this journal updated.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.
- **Shots:** `shots/22-velvet-at-gates.jpg` (Emerge gate, Curtain gate,
  and both halls from a distance: drapes otherwise unchanged)

## 23 · Three checks that found nothing to fix (`b5b7062`)

- **Pilgrims:** `analysis/overnight/actor-audit.mjs` — all 205 pilgrims in
  34 realms stand inside the walkable bounds, none in a doorway. (It also
  lists those "inside a solid"; that is each pilgrim's own collision ring.)
- **Phone portrait:** `analysis/overnight/portrait.mjs` — the landing frame
  of every realm at 390×844. All 34 keep their subject on the axis; the
  weakest are the Solarium (no focal point upright) and the Spires (the
  chute fills the foreground). Left alone.
- **Water edges:** close stills of six outdoor shores (Reservoir, Valley,
  Citadel, Canal, Pyramids, Gorge) — nothing harsh; no change.
- **Verified:** no source change since 22, whose gate run stands; the gate
  was not re-run for this commit.
- **Shots:** `shots/23-portrait-landing-frames.jpg`

## 24 · Slides ridden, memory re-checked (`f6cd883`)

- **Slides:** `analysis/overnight/ride-frames.mjs` walks onto each of the
  four water slides (one in the Bathers, three in the Silver Pools) and
  photographs five moments of the descent. Every ride runs from mouth to
  splash and settles in the pool facing a finished view. No change.
- **Memory:** the gate cut in 21–22 wraps shader compilation for many
  materials, so the leak audit was run again: five tours of all 34 realms
  (170 loads) — geometries, textures and programs identical on the last
  two tours, heap after forced GC 72 → 73 → 73 → 73 → 73 MB. (With only
  three tours the texture count is still settling as gate preview plates
  load; use `LAPS=5`.)
- **Not changed, on purpose:** the brisk turns left in the Emerge and
  Sanctum drifts (58–64°/s) are part of authored spirals and look-ups.
- **Verified:** no source change since 22, whose gate run stands; the gate
  was not re-run for this commit.
- **Shots:** `shots/24-bathers-slide.jpg`, `shots/24-silver-pools-slides.jpg`

## 25 · Four things a walker could pass straight through (`cdb9bf4`)

- **Seen:** a new audit, `analysis/overnight/walkthrough-audit.mjs`,
  flood-fills the walkable floor and compares it with a top-down slice of
  the scene between knee and eye height. In the level-floored realms it
  found four solid-looking things with no working collision:
  the Solarium's velvet banquette and the Masks' eight planter beds (their
  volumes stopped at 1.2 m and 1.63 m, just under the 1.67 m eye that
  collision tests against, so they never blocked anyone); the Villa's
  garden wall and hedge (no volume at all); and the feet of the Anointing
  hall's leaning fins (the volume sat under the fin's centre, 0.9 m
  outside where its foot meets the floor).
- **Changed:** the banquette and beds now reach past eye height and still
  let a levitating visitor over; the garden wall has a volume either side
  of the gate; each fin gained a low second volume at its foot, kept
  under the Dream Drift line.
- **Left alone:** shrub and bough edges (Villa, Forest), the Spore and
  Bubble mounds (ground the slice cannot follow) and a 0.8 m² corner of a
  Reservoir boulder. Realms with sloping floors are skipped by the audit.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Drift
  audit: all 34 paths clear. Reach audit: every gate can be walked to.
- **Shots:** `shots/25-walk-through-before.jpg` (camera standing inside
  each object), `shots/25-walk-through-after.jpg` (the closest a walker
  now gets to the fins, banquette, beds and garden wall)

## 26 · The same audit on slopes: six more realms stop a walker properly (`deec4ac`)

- **Seen:** the walk-through audit now takes one slice per 0.2 m of floor
  height, so sloping and multi-level realms are covered, and
  `analysis/overnight/slice.mjs` prints an ASCII plan of any patch
  (`#` blocked, `X` walkable with geometry between knee and eye). Found:
  - *Sanctum:* the mossy banks either side of the vault stood about 1 m
    proud of their volume, and the talus behind the vault had none.
  - *Temple, Villa:* every shrub mound had one fixed radius whatever its
    size; the big ones (up to 2 m) could be walked into.
  - *Disc:* basins, drum villages, small spires and short pines had
    volumes measured from the ground up, all ending below the 1.67 m eye
    that collision tests, so none of them stopped anyone; the eight
    groves blocked only a 0.2 m trunk under a crown hanging at eye level.
  - *Terrace:* the channel walls' volume ended 3 m short of the walls.
  - *Valley:* two Crown outcrops near the Pink Arch had no volume.
- **Changed:** collision only — nothing looks different. Each volume now
  matches what it guards; a levitating visitor still clears the low ones.
- **Left alone:** boughs, ferns and stones under ~2 m²; the Bubble and
  Spore mounds, which are ground the slice cannot tell from an obstacle.
  Largest remaining flag per realm is listed by re-running the audit.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Drift
  audit: all 34 paths clear. Reach audit: every gate can be walked to.
- **Shots:** `shots/26-walk-through-before.jpg` (the camera standing
  inside Temple mounds, a Terrace wall, Disc groves and a Sanctum bank)

## 27 · The audit learns to see columns; arch legs, drapes and gate rock made solid (`ec3b7bf`)

- **Seen:** the walk-through audit of 25–26 looked straight down, so it
  could not see anything with vertical sides — a column is edge-on from
  above. `analysis/overnight/slice-lib.js` now also cuts the scene open
  1 m above the floor and looks in from four steep slants; a point counts
  as solid when two slants see the inside of a mesh there. With that:
  - *Every outdoor return gate cut in rock* (Valley, Citadel, Desert,
    Pyramids, and the Reservoir's and Desert's side arches): the rock
    flares out behind the arch with no volume; a walker could step up
    to a metre into it beside the doorway.
  - *Arcade:* the legs of the four great arches over the stair stand in
    the side aisles and could be walked through.
  - *Curtain:* the velvet either side of the way back was passable, into
    a dead strip behind it.
  - *Reservoir:* two buttresses on the dam's flanks; *Forest:* the far
    bank begins a metre before the boundary.
- **Changed:** collision only. `Landscape.escarpment()` now brings its
  own volume either side of the opening, so every rock-cut gate is
  covered at once; the rest are single volumes beside what they guard.
- **Also new:** `analysis/overnight/phantom-audit.mjs`, the reverse
  check — volumes with nothing visible inside them. 20 of 1,948 remain,
  all thin things seen edge-on (rails, panes, jambs) or deliberate (the
  ring that keeps you out of the Anointing circle).
- **Left alone:** the Gorge's irregular rock walls (strips under 1 m),
  Sanctum ferns and stones, shrub and bough edges.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Drift
  audit: all 34 paths clear. Reach audit: every gate can be walked to.
- **Shots:** `shots/27-solidity-flags.jpg` (what the camera saw standing
  in the flagged spots before the change)

## 28 · A hot slit on the Bathers drum (my own, from 14), and four stale thumbnails (`d0243b1`)

- **Seen:** the opening stills were compared with the Atlas thumbnails
  again. Two had drifted. *Curtain:* only the floor light from the east
  gate cleared in 21 — intended. *Bathers:* a bright pink vertical slit
  on the balcony drum. Rendering main's source at the same view showed
  it was not there before tonight: the mirror glaze I gave the drums in
  14 drew a lamp as a hard streak. The earlier drift check missed it
  because it only looked at the mean.
- **Changed:** the drum glaze is satin (roughness .66): the tile joints
  stay, the streak goes. Four thumbnails refreshed from the current
  stills: `pool.webp`, `curtain.webp`, and two smaller drifts the same
  check had let through, `gallery.webp` (the planter of 14) and
  `suite.webp` (the pendant of 08).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. All 29
  opening stills now match their thumbnails to within film grain, by
  mean and by peak difference.
- **Shots:** `shots/28-drum-glaze.jpg` (before | after, 28° lens from the
  opening position)

## 29 · The Sanctum's mossy stones are stones (`8b7bff4`)

- **Seen:** the largest flags left in the Sanctum by the walk-through
  audit were the mossy boulders scattered through the wood: up to a
  metre high and nearly two across, and a walker passed straight
  through all of them.
- **Changed:** each scattered stone that stands above the knee (0.6 m)
  now has a round volume at 70% of its smaller radius; lower ones are
  still stepped over. Placement is untouched (same random sequence).
  Also checked my other re-tiled surfaces (Silver Pools planter, Arcade
  landing) for the glossy streak found in 28: none.
- **New tool:** `analysis/overnight/atlas-drift.py` — the thumbnail check
  as a script, reporting peak as well as mean, with `--refresh <id>`.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Drift
  path clear; every Sanctum gate can be walked to; no pilgrim stands in
  a stone.
- **Shots:** `shots/29-sanctum-stones.jpg` (the stones in question)

## 30 · Five more checks that needed no change (`f42cf38`)

- **Lost GPU context:** `analysis/overnight/context-loss.mjs` loses and
  restores the WebGL context in the real app. The picture goes black and
  comes back identical (mean brightness 85 → 0 → 85), no errors.
- **`P` still:** pressed in the real app; a 1280×720 PNG of the finished
  film pass downloads (`skymall-<realm>-<date>-<time>.png`).
- **Arrival points:** after the collision work of 25–29, every realm's
  arrival point and its neighbours 0.4 m either side are free.
- **Dream Drift against pilgrims:** closest pass measured in 3D for all
  34 routes. Only the Procession comes inside half a metre, where the
  drift walks in step with the column; ten frames show no clipping.
- **Invisible walls:** the 20 volumes `phantom-audit.mjs` still reports
  were each looked at: pilgrim rings, the Anointing circle, the Park
  lagoon's shore, two thin Masks rails and two Disc basins (low, visible).
- **Verified:** no source change since 29, whose gate run stands; the gate
  was not re-run for this commit.

## 31 · Two rooms leaked the void through their joins (`4bc7347`)

- **Seen:** `analysis/overnight/hole-audit.mjs` draws each indoor realm
  with a magenta void from a grid of walkable points in six directions
  (about 450 views a room) and counts magenta pixels. Twelve rooms were
  sealed. The Skymall showed a hairline the full width of both end walls
  where they meet the star ceiling; the Vestments showed one along the
  skirting. In play the void is near-black, so these read as a faint
  dark seam rather than a hole — but the Skymall is the first room.
- **Changed:** the shared room shell (`room()` in `interiorForms.ts`)
  met floor, roof and corners edge to edge. Its walls now overrun each
  by 0.3 m. Nothing else moves.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Hole
  audit: all 14 indoor realms sealed. All 29 opening stills still match
  their thumbnails (peak difference 9 of 255).
- **Shots:** `shots/31-void-gaps-before.jpg` (void shown magenta),
  `shots/31-sealed-after.jpg`

## 32 · The Skymall's coffers were open at both ends, seen when levitating (`0861951`)

- **Seen:** the hole audit now also looks from levitation heights
  (`RISE=2,4,7`, 20,730 views in all). One room leaked: floating up to
  the Skymall's ceiling near either end wall, a strip of void showed
  between the top of the wall and the back of the coffers.
- **Changed:** a dark closing panel at each end of the star ceiling.
- **Not a hole:** one view in the Anointing hall reported nine pixels;
  at five times the resolution there are none (the additive beam can
  saturate to the same magenta).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Hole
  audit sealed at walking height in all 14 indoor realms and at
  levitation heights in 13 (the Anointing note above); the Skymall's
  opening still is unchanged (peak 7 of 255).
- **Shots:** `shots/32-coffer-ends-before.jpg` (void shown magenta),
  `shots/32-coffer-ends-after.jpg`

## 33 · The hole audit on all 34 realms (`58b16cd`)

- **Checked:** `hole-audit.mjs` now samples only points a walker can
  reach (it first reported the Rotunda's corners, which lie outside its
  drum and cannot be reached) and runs on every realm. From walking
  height, all 34 are sealed: no view shows the void through terrain,
  walls, floors or sky. The 21 open-air realms are also sealed from
  5 m and 12 m up (`RISE=5,12`). No change needed.
- **Verified:** no source change since 32, whose gate run stands; the gate
  was not re-run for this commit.

## 34 · Looked for z-fighting: none (`a4da3c6`)

- **Superseded by 86:** this audit missed seven real cases; see there.

- **Checked:** `analysis/overnight/zfight-audit.mjs` draws about 11,000
  views from reachable points twice, with only the near plane moved by
  1.3 mm, and looks for patches that swap colour — the signature of two
  surfaces sharing a plane. 27 realms report nothing. The 23 views that
  do report are in seven realms. I opened the five strongest with
  `zfight-view.mjs`: each is an outline where the near plane cuts
  something the camera is standing against (a robe, a waterfall sheet,
  a column), not flicker. The other 18 are weaker and at the same kinds
  of spot; I did not open them one by one. (A first version that moved the camera instead was useless:
  near objects shift by many pixels.)
- **Verified:** no source change since 32, whose gate run stands; the gate
  was not re-run for this commit.
- **Shots:** `shots/34-flicker-reports.jpg` (frame A | frame B |
  difference ×4, for the five strongest reports)

## 35 · Standing pilgrims have bodies (`9bc0bd7`)

- **Seen:** the flicker audit kept reporting views where a robe filled
  the frame and was cut by the near plane. Pilgrims had no collision at
  all (only the Emerge and Anointing rings had their own): you could
  walk into a hooded figure and look out through it.
- **Changed:** `World.blocked()` now treats a pilgrim as a body 0.3 m
  across (scaled with the figure) from its feet to above its hood, so a
  walker goes round and a levitating visitor passes over. Only pilgrims
  still standing where they were placed count: the 23 the Procession
  moves and the four Bathers who drift stay passable, as do all walking
  pilgrims, so nothing in motion can ever pin the visitor.
- **Judgment call — please feel it:** walking through the congregation
  is no longer possible; you thread between them. I think meeting a hood
  at half a metre is better than passing through one, but it changes how
  crowded rooms (Arcade, Skymall, Sanctum) are crossed.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Reach
  audit: every gate can still be walked to. Drift audit: all 34 paths
  clear. Every arrival point free. Walking straight at a pilgrim in the
  Arcade, Lobby and Valley stops 0.56 m from its centre.
- **Shots:** `shots/35-closest-to-a-pilgrim.jpg`

## 36 · The Organ hall had a way backstage (`c88ac13`)

- **Seen:** a new tool, `wander.mjs`, photographs four reachable spots
  per realm far from the drift path, looking back across the room. In
  the Organ hall all four were bare, unlit wall: by squeezing past the
  jamb of either doorway a walker could slip through the porch's end
  wall and walk the dark gap between the drum and the outer box.
- **Changed:** the porch end walls are solid either side of both
  doorways. Walkable area in the hall is now the drum and its two
  porches (367 m²).
- **Also looked at, no change:** the other 33 realms' stray corners. The
  Terrace's outer paving beyond its walls is reachable but finished.
  Sound sources against visible water: every realm with open water
  already has a water voice.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Both
  Organ gates still walkable; drift path clear.
- **Shots:** `shots/36-organ-backstage-before.jpg` (what could be
  reached; there is no "after" because the place can no longer be
  stood in)

## 37 · Fern fronds stood in a Sanctum doorway (`fc213b7`)

- **Seen:** the Sanctum's east gate had fern fronds growing inside its
  passage (the forest floor scatter did not know about the side gates).
- **Changed:** fronds within 2.7 m of any of the five thresholds are not
  planted. The random sequence is untouched, so every other fern, stone
  and tree stays exactly where it was.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. The
  Sanctum's Atlas thumbnail was not re-compared: the drift check covers
  29 realms and the Sanctum is not one of them. The only fronds removed
  are at doorways, the nearest of which is behind the arrival view.
- **Shots:** `shots/37-sanctum-thresholds.jpg` (top before, bottom
  after; the five gates head-on — only the first had fronds in it; the
  mist differs between takes because it moves)

## 38 · The Rotunda answers Dream Resonance (`a5413b1`)

- **Seen:** `resonance-audit.mjs` draws each realm's arrival view with
  and without a resonance and measures the difference. 27 realms answer
  visibly (the Ochre Basin's mirage sun, the Arcade's shaft). Seven
  showed no change at all from where you arrive: Sanctum, Spires, Masks,
  Apex, Terrace, Disc and the Rotunda. (Masks and the Apex have answers
  in their code that need you to stand close to a pool or the dais; I
  did not test those from close up.)
- **Changed:** in the Rotunda the niche lamps now answer in a ring that
  leaves the visitor, crosses to the wall and climbs the drum tier by
  tier over about four seconds, then is gone. One shader, no new
  objects; nothing changes until the key is pressed.
- **Judged:** quiet. In stills it reads as a band of brighter lamps
  moving up the wall; I have not seen it in motion at full frame rate,
  so please press it once there.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Audit:
  Rotunda from 0.0% to 6.1% of the frame changing.
- **Shots:** `shots/38-rotunda-resonance.jpg` (before, then 1.8 s,
  2.8 s and 4.2 s after)

## 39 · The Terrace answers Dream Resonance (`aa15a66`)

- **Seen:** the hanging garden was one of the seven realms that did not
  react to a resonance (38).
- **Changed:** the coral light lines along every tier glow fuller with
  the note and settle with it, and the garden's lamps swell one after
  another outward from the visitor. No new objects.
- **Judged:** reads clearly in stills without changing the garden's
  palette; the lamp swell on its own was too faint to see from the
  arrival balcony, which is why the lines join in.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Audit:
  Terrace from 0.0% to 4.6% of the frame changing.
- **Shots:** `shots/39-terrace-resonance.jpg` (before, then 1.2 s,
  2.4 s and 5 s after)

## 40 · The Disc, the Sanctum and the Spires answer Dream Resonance (`c2f755f`)

- **Seen:** three more of the realms that did nothing on a resonance.
- **Changed:** two small shared answers on `Resonance` — `swell()`
  (glowing surfaces grow fuller with the note) and `lamps()` (every lamp
  in the realm does). The Disc's rim, gems and stair thread swell; the
  Sanctum's gills, lanterns, orb and lamps warm the undersides of the
  mushrooms; the Spires' twin suns and warm trim glow. All return to
  rest as the note fades. The Terrace's lines (39) now use the same
  helper.
- **Judged:** the Sanctum is the best of the three (the caps light from
  below). The Disc's answer is small in the arrival view because the
  island is small in it (0.5% of the frame).
- **Still silent from the arrival point:** Masks and the Apex. Both have
  close-range answers already; I left them.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Audit:
  Sanctum 0.0 → 3.8%, Spires 0.0 → 3.2%, Disc 0.0 → 0.5% of the frame.
- **Shots:** `shots/40-disc-sanctum-spires-resonance.jpg` (left before,
  right 1.2 s after)

## 41 · The Masks answer Dream Resonance from the arrival point (`eba0ffc`)

- **Seen:** the Masks' only answer was at the pools, far down the hall.
- **Changed:** the ember ceiling glass and the pool rims swell with the
  note (the helper from 40).
- **Tried and reverted:** the same for the Apex rotunda's warm edges. It
  changed under 1% of the frame and I could not see it in the stills, so
  it is not in the branch. The Apex still answers only beside the seer's
  orb. (A lamp swell there would also have frozen the amber light's own
  breathing, so it was never an option.)
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Audit:
  Masks 0.0 → 2.6% of the frame.
- **Shots:** `shots/41-masks-resonance.jpg` (left before, right 1.2 s
  after)

## 42 · A pilgrim that walks a loop can never close on the visitor (`17f90f9`)

- **Seen (by reading my own change in 35):** a moving pilgrim was
  passable only while away from its starting mark. One that walks a loop
  (the Procession) would turn solid again each time it crossed that
  mark — around a visitor who happened to be standing there, which
  would pin them.
- **Changed:** the first time a figure moves from its mark it gives up
  its body for good.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Over 90
  simulated seconds in every realm, no pilgrim that moved was still
  solid (127 standing ones are; 14 that moved are not). Every gate can
  still be walked to.

## 43 · Every doorway's approach checked: nothing to fix (`4b2f96e`)

- **Checked:** after the fern fronds of 37, `doorway-audit.mjs` draws
  the slab of air in front of each of the 114 gates on its own and
  reports any scenery in it. 110 are empty. I photographed the other
  four: the Lantern Forest's two side gates stand under mushroom caps
  (the cap's underside is what is counted; the opening is clear), one
  pine bough tip hangs at the top corner of the Temple's side gate, and
  a fold of velvet touches the edge of the Curtain hall's way back. None
  blocks or hides a door, so nothing was changed.
- **Verified:** no source change since 42, whose gate run stands; the gate
  was not re-run for this commit.

## 44 · The city wakes to Dream Resonance (`fbd58ec`)

- **Seen:** the Apex was the last realm with no answer from the arrival
  point, and a glow swell there was too faint (41).
- **Changed:** the skyline shader shared by the Apex, the Spires and the
  Masks lights more of its windows while the note sounds — they come on
  a few at a time as the note swells and go dark again as it fades. One
  uniform and one threshold in `skyline()`; nothing changes at rest.
- **Judged:** the clearest of the resonance answers in stills: the dark
  tower behind the Apex dais and the towers either side of the Masks'
  hall fill with lit windows. It adds light only for the few seconds of
  the note, so the rooms are no busier at rest.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Audit:
  Apex 0.0 → 1.2%, Spires 3.2 → 4.1%, Masks 2.6 → 3.8% of the frame.
  With this every one of the 34 realms answers from where you arrive.
- **Shots:** `shots/44-city-windows-resonance.jpg` (left before, right
  1.2 s after: Apex, Spires, Masks)

## 45 · The first hall hints at its centre when you resonate (`96f886e`)

- **Seen:** in the opening hall a resonance from where you arrive did
  almost nothing (0.7% of the frame): the vault only answers a visitor
  standing inside the ring of pilgrims, and a newcomer pressing the key
  for the first time is ten metres from it.
- **Changed:** a resonance from anywhere in the hall now half-wakes the
  vault for the length of the note — the warm shafts come down on the
  centre and the floor disc glows — at 55% of what standing there does.
  At the centre itself nothing changes.
- **Judged:** it points at the centre without a word, which is what the
  room wants a newcomer to find. This is your opening room and the one
  change I would most like you to look at.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Audit:
  0.7 → 8.1% of the frame. The arrival still is unchanged (Atlas drift
  check within grain).
- **Shots:** `shots/45-emerge-resonance.jpg` (top before, bottom after;
  each row: at rest, 1.5 s and 2.5 s after the note)

## 46 · The Disc's worlds glow with the note (`876fd02`)

- **Seen:** the Disc's answer (40) was the smallest of all, because the
  island is small in its arrival view while the four planets fill it.
- **Changed:** each planet's rim of air glows with a resonance and
  settles (one uniform in the planet shader).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Audit:
  Disc 0.5 → 1.9% of the frame.
- **Shots:** `shots/46-disc-worlds-resonance.jpg` (left at rest, right
  1.2 s after)

## 47 · The five Atlas thumbnails the drift check does not cover (`e4a642b`)

- **Checked:** `atlas-drift.py` compares 29 thumbnails; the Sanctum,
  Masks, Spires, Disc and Rotunda are not in its still set. I rendered
  those five arrival views and laid them beside their thumbnails by
  eye: all five match (only moving things differ — the saucer, the
  sparkling figure, mist). Also looked at stray corners of every realm
  tilted up and down (`TILT=up|down` on `wander.mjs`): nothing to fix.
- **Verified:** no source change since 46, whose gate run stands; the gate
  was not re-run for this commit.

## 48 · Where Dream Drift cannot be joined (measured, not changed) (`4d68aad`)

- **Checked:** pressing `C` away from the path looks for a clear line
  onto it; if there is none the realm dissolves and you re-arrive.
  `join-audit.mjs` tries it from a 2 m grid of reachable spots in every
  realm: 914 of 7,045 spots dissolve (13%). The same audit on `main`'s
  source gives 924 of 7,317, so the night's new solid things did not
  make it worse overall (the Organ's backstage is gone; the Sanctum,
  Arcade, Disc and Masks each lost a handful of spots to new stones,
  arch legs, groves and beds).
- **Where it happens:** the Skymall's upper gallery (322 of 324 spots
  there), the Lantern Forest's ground below the boardwalk (103 of 109),
  half of the Terrace's lower ground (134 of 267), the Cloud terraces
  (40 of 195), and under a tenth of the spots elsewhere.
- **Tried:** letting the join rise early or descend late instead of
  flying a straight line. It rescued 40 Terrace spots and none in the
  Mall, Forest, Cloud or Arcade (the things in the way are full-height),
  so I did not change the engine. A real fix would walk the visitor to
  the path, which is a design decision for you.
- **Verified:** no source change since 46, whose gate run stands; the gate
  was not re-run for this commit.

## 49 · Joining Dream Drift from far away no longer flings the camera (`b1f51de`)

- **Seen:** while measuring 48: the glide onto the drift path always
  took 1.2 s, however far away you were. Over 6,131 reachable spots the
  median join is 5.7 m, but one in ten is over 13.7 m and the longest is
  47 m (the Skymall). From 13.6 m that is a peak of about 17 m/s — sprint
  is 6.3.
- **Changed:** the join lasts 1.2 s from close by, as before, and
  longer from farther off (distance ÷ 5 m/s, capped at 4.5 s). Three
  constants at the top of `src/engine.ts`.
- **Measured after:** from 13.6 m in the Skymall 2.7 s, peak 7.8 m/s;
  from 11.3 m in the Sanctum and the Ochre Basin 2.3 s, peak 7.3–7.7 m/s;
  from 2.3 m unchanged (1.2 s). Peak turn during those joins 1–45°/s.
  Beyond 22 m the cap applies, so the very longest joins are still
  fast (47 m in 4.5 s).
- **Cost:** a longer glide covers more of the path while it blends, so
  16 more spots (930 of 7,045 instead of 914) find no clear line and
  dissolve instead.
- **Please feel it:** press `C` from a far corner of the Skymall floor.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 50 · Regression pass over the whole branch (`a83247f`)

- **Checked, at `b1f51de`:** hole audit at walking height — all 34
  realms sealed; drift audit — all 34 paths clear of collision; reach
  audit — every gate can be walked to; Atlas drift — all 29 compared
  stills within grain (worst peak 9 of 255); leak audit over five tours
  (run after 41) — no growth in geometries or textures, 75 shader
  programs throughout. Nothing to fix.
- **Verified:** no source change since 49, whose gate run stands; the gate
  was not re-run for this commit.

## 51 · The resonance answers and the drift, in the real app (`29fe445`)

- **Checked:** the answers of 38–46 were built and judged on the check
  page. `live-resonance.mjs` opens the app itself, enters, travels to
  each of the 34 realms, presses `E`, then `C` twice. In all 34 the
  note sounded and the bloom rose, `C` started the drift from the
  arrival point, and there were no console or page errors.
- **Verified:** no source change since 49, whose gate run stands; the gate
  was not re-run for this commit.

## 52 · The Silver Pools drift no longer stares at a wall (`fa7e199`)

- **Seen:** `drift-sheet.mjs` (new) lays five frames of every realm's
  Dream Drift side by side. 33 drifts read well throughout. In the
  Silver Pools, from about 50% to 62% of the way (three seconds), the
  camera passed the slide housing while looking sideways into it: a flat
  orange wall filled half to most of the frame.
- **Changed:** three gaze points in `src/scenes/pools.ts`. Over that
  stretch the camera now looks ahead through the arch to the fall
  columns and the lit steps. The path itself is unchanged.
- **Judged:** kept. Peak turn in the drift is 21°/s.
- **Shots:** `analysis/qa/overnight/shots/52-gallery-before-after.jpg` (top
  before, bottom after, at 44, 50, 55, 60 and 66% of the drift); all
  realms in `analysis/qa/overnight/shots/52-driftsheet-sheet0–3.jpg`.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 53 · Dream Drift on a phone held upright (`60eadf5`)

- **Checked:** the same five frames of every drift at 360 × 640
  (`VIEW=360x640` on `drift-sheet.mjs`). In all 34 realms the thing the
  drift is looking at stays inside the narrow frame; no drift spends a
  sampled frame on a blank wall. Also looked again at two stretches that
  read dark or close in the wide sheets: the Sanctum's tunnel (pilgrims
  walking toward light at the far end) and the Terrace's sunken walk
  between planters. Both are as authored and read well. Peak turn over
  all drifts is 64°/s (Sanctum, looking up into the caps).
- **Shots:** `analysis/qa/overnight/shots/53-driftphone-sheet0–2.jpg`.
- **Verified:** no source change since 52, whose gate run stands; the gate
  was not re-run for this commit.

## 54 · Atlas: the Forest Sanctum's thumbnail sat higher than its row (`e9440fb`)

- **Seen:** re-running the viewport check (`ui.mjs`: no overflow at
  2560 × 1080, 1366 × 768 or 390 × 844). In the Dimension Atlas the one
  name that wraps to two lines, "Forest Sanctum of Crimson Beams",
  pushed its picture 9 px above the other four in its row, because each
  tile centred its contents vertically.
- **Changed:** tiles align to the top (`justify-content:flex-start` on
  `#grid button` in `src/style.css`). Pictures in a row share one top
  edge; a long name wraps downward.
- **Shots:** `analysis/qa/overnight/shots/54-atlas-row-before-after.jpg`
  (top before, bottom after).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 55 · The other panels by eye (`eda1543`)

- **Checked:** after 54 I stopped trusting the overflow check alone and
  looked at the title card, the world view, the Atlas, the Analog Deck
  and the Controls panel at 2560 × 1080, 1366 × 768 and 390 × 844.
  Everything sits inside its panel and lines up; the Controls panel
  fits without scrolling at all three.
- **Not changed, for you to decide:** on a touch screen the Controls
  panel still lists keyboard keys only (W A S D, Shift, E …). The stick
  and the on-screen buttons are not described there. Writing a touch
  version means choosing words, so I left it.
- **Verified:** no source change since 54, whose gate run stands; the gate
  was not re-run for this commit.

## 56 · Still capture in the real app (`d2376ee`)

- **Checked:** entered the app and pressed `P` at 1366 × 768,
  2560 × 1080 and 390 × 844. Each saved a PNG named
  `skymall-mall-<date>-<time>.png` with no page errors: 1366 × 768,
  2150 × 907 (the ultrawide frame, same shape, at the renderer's pixel
  cap) and 390 × 844. The laptop still, opened: the Worn VHS look is in
  it and no interface is.
- **Verified:** no source change since 54, whose gate run stands; the gate
  was not re-run for this commit.

## 57 · Spectrum Arcade: levitation could rise above the roof in the end halls (`6a9e134`)

- **Seen:** `wander.mjs` now takes `RISE=<metres>` and lifts each stray
  spot as far as levitation really allows. In the Arcade's two end halls
  (beyond the glass vault) the cap was 11.4 m at eye level: above the
  gallery slab and the springing of the vault. A visitor could float up
  among the lanterns, into one of them, and look at the flat top of the
  slab and the outside of the glass against black.
- **Changed:** `w.ceiling` in `src/scenes/interiorMall.ts`. The end
  halls use the nave's headroom profile and stay under their lanterns:
  eye height tops out at 7.3 m on the centre line (lantern bottoms are at
  7.9–9.0 m) and 5.0 m at the sides, as in the nave.
- **Judged:** kept. The highest views are now from beneath the lanterns
  looking down the vault. On the raised rear landing at the far sides
  levitation now lifts only 0.3 m (eye 4.7 → 5.0 m); say if that feels
  pinned.
- **Shots:** `analysis/qa/overnight/shots/57-arcade-before-after.jpg` (top
  six before at up to 11.2 m, bottom four the highest views after);
  levitated stray corners of every realm in
  `analysis/qa/overnight/shots/57-levitated-sheet0–5.jpg` (the Arcade tile there
  is from before the change).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 58 · Spore Metropolis: levitation passed up through the entrance canopy (`2ad7958`)

- **Seen:** in the levitated stills of 57. The dark canopy over the
  entrance (a ring 11 m across at 8.5 m, with an orange-rimmed oculus)
  was no obstacle to a levitating visitor: from anywhere beneath it the
  eye rose through the disc and stood over its flat unlit top.
- **Changed:** the canopy is a ceiling for levitation, oculus included
  (`w.ceiling` in `src/scenes/exteriorMist.ts`). Beneath it the eye tops
  out at 7.4 m, and a visitor already high over the open ground cannot
  glide in above it. Away from the canopy nothing changes.
- **New audit:** `rise-audit.mjs` casts a ray up from every reachable
  spot and reports where levitation ends above the first opaque surface.
  It lists 668 spots; most are boughs, spore balls, gate crowns and
  orbiting planets. The ones that look real are taken in 59 onward.
- **Shots:** `analysis/qa/overnight/shots/58-spores-before-after.jpg` (top:
  eye 1.7, 4 and 8.7 m before; bottom: the two highest views under the
  canopy after, and the canopy from 20 m over open ground).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 59 · Villa and Red Basilica: levitation went through the roof (`9bbf39e`)

- **Seen:** `rise-audit.mjs`, then stills from the spots it named.
  *Villa of Lights:* from the porch a visitor rose through the soffit
  (4.4–4.8 m) into the empty upper floor of the house and looked out
  through the back of its windows. *Red Basilica:* the cap was a flat
  16.9 m, above the vault web (16.3 m at its lowest) in the nave, and in
  the aisles high enough to stand over the arcade wall and see the back
  of the nave vault against black.
- **Changed:** two `w.ceiling` lines. Villa: under the porch (z < −7.2)
  the eye tops out at 3.5 m. Basilica: 15.6 m in the nave, under the
  web; 9.3 m in the aisles and between the columns, under the arcade
  arches.
- **Looked at and left:** the audit's other reports with stills — the
  Bathers' slide platforms, the Valley's rock arch, the Bubble
  Causeway's dark arches and the Arcade's gallery slab (the eye stops
  level with it) all look fine from above. Boughs, spore balls, gate
  crowns and the Disc's planets are meant to be passed.
- **After:** the audit lists nothing in the Basilica but one hanging
  swag, and in the Villa only boughs and gate crowns.
- **Shots:** `analysis/qa/overnight/shots/59-villa-basilica-before-after.jpg`
  (top before: inside the house twice, over the aisle, on the vault;
  bottom after: the two highest porch views, the nave at 15.6 m twice).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 60 · Lantern Canal: the ground ended in open sky when seen from the air (`635877c`)

- **Seen:** following the last rise-audit reports. From high levitation
  over the Canal, looking back past the entrance or out over the houses,
  the land stopped at the edge of the banks (14 m either side, 28 m fore
  and aft) and the bright band of lower sky showed between it and the
  foot of the mountains. Invisible from the water; plain from 8 m up.
- **Changed:** a dark forest-floor apron from the banks out past the
  skyline (`canal()` in `src/scenes/exteriorGrove.ts`, one flat mesh with
  the basin cut out of it, just under the top of the banks).
- **Judged:** kept. From the water nothing changes (the Atlas still
  matches the arrival view, peak 6 of 255); from the air the houses now
  sit in a wooded valley.
- **Also looked at and left** (stills from the audit's remaining
  spots): the Anointing, Evapopark, the Apex and the Terrace's tiers
  read well from their highest points. In the Star Drapes the eye can
  enter the crown of the last arch by the exit, and in the Hall of
  Emergence it can clear the soffit ring by 0.2 m at the walls; both
  are slight and I left them.
- **Shots:** `analysis/qa/overnight/shots/60-canal-before-after.jpg` (top
  before, bottom after: from 14 m and 26 m looking back).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 61 · Valley of Spires and Cascade Gardens: the hills stopped short behind the arrival (`72da35c`)

- **Seen:** `aerial.mjs` (new) photographs the 16 open-air realms from
  22 m up, looking outward and down from over both ends of the path.
  Fourteen run to the horizon (the Canal since 60; the Terrace floats in
  space by design). In these two the terrain ended 34 m behind the
  arrival, 20 m short of the foot of the mountain backdrop, and a
  scalloped band of pale sky showed under the mountains.
- **Changed:** each realm gets a second strip of the same terrain
  (same height function, same tint, same vertex spacing) from z = 34 to
  64 (`src/scenes/exteriorFalls.ts`, two lines).
- **Judged:** kept. The hills carry on into the mountains from the air;
  no seam shows at the join from 8 m or from 26 m; ground views are
  unchanged.
- **Shots:** `analysis/qa/overnight/shots/61-hills-before-after.jpg` (top
  before, bottom after; Valley left, Cascade Gardens right);
  `analysis/qa/overnight/shots/61-aerial-sheet0–1.jpg` (all 16, before this
  change).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 62 · Star Drapes and Hall of Emergence: the last two places levitation cleared a roof (`592b8f7`)

- **Seen:** the two cases I had called slight in 60, measured. In the
  Star Drapes the nested arches step down toward the exit (7.0 m at
  z = −16, 5.5 m at −20) but the cap stayed at 7.4 m, so near the exit
  the eye stood over the arches and looked at the top of the gate. In
  the Hall of Emergence the eye cleared the cornice at the wall by half
  a metre and had its ledge across the bottom of the frame.
- **Changed:** Star Drapes: the levitation ceiling follows the arches
  down (`src/scenes/interiorCeremony.ts`). Emergence: within 0.9 m of
  the wall the cornice is the roof (`src/scenes/emerge.ts`). I was wrong
  to call the Drapes case slight.
- **Shots:** `analysis/qa/overnight/shots/62-drapes-emergence-before-after.jpg`
  (top before, bottom after: Drapes at z = −18 and −20, Emergence at the
  wall twice).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 63 · The highest view over every path (`3b1f2c9`)

- **Checked:** `top-sheet.mjs` (new) rises as far as levitation allows
  at 20, 50 and 80% of each realm's path and looks along it. After
  57–62 all 34 realms hold up from there: the Skymall from 9.5 m under
  its coffers, the Basilica from under the web, the Arcade inside its
  vault, the open-air realms out to their horizons. Nothing to fix.
  Two I looked at twice: the Hall of Emergence at 19 m is among its
  pendant globes, which fill the frame with glare (as built; say if you
  want the cap under them), and the Rotunda's dark upper band is its
  coffered dome.
- **Shots:** `analysis/qa/overnight/shots/63-top-sheet0–2.jpg`.
- **Verified:** no source change since 62, whose gate run stands; the gate
  was not re-run for this commit.

## 64 · Violet Rift: levitating inside the great gate put the eye in the stone (`c98e773`)

- **Seen:** `inside-audit.mjs` (new) looks for places where a levitating
  eye is inside a closed object: at every 1.25 m above each reachable
  spot it casts six rays against each object around the point and
  counts how many leave through back faces. Of 401 reports nearly all
  are harmless or false (standing in a gate arch, a hall's own dome, the
  Disc's orbiting planets, spore crystals, the Bubble arches seen from
  inside). One was real: under the Rift's 9 m exit arch the eye could
  rise into the arch itself, and the frame went dark.
- **Changed:** inside the gate the arch is the levitation roof
  (`gorge()` in `src/scenes/exteriorPark.ts`): eye height tops out at
  7.9 m on the centre line and lower toward the legs.
- **Shots:** `analysis/qa/overnight/shots/64-rift-before-after.jpg` (first
  frame before, at 9.2 m; then after: the highest view back down the
  Rift, into the gate, and the portal from 12 m in the open).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 65 · Hall of Emergence: levitation stops under the pendant globes (`a77ea08`)

- **Seen:** the item I left open in 63, compared side by side. The dome
  let the eye rise to 21.5 m at the centre, 3 m above the ring of
  globes. From there, looking down, two blown-out globes sit in the
  frame and, looking across, a globe covers the witnesses and the bare
  dome fills the top half. From 16.4 m, just under the globes, the floor
  is a clean wheel of pilgrims round the sun and the witnesses' gallery
  stands under the moon in its shaft of light.
- **Changed:** the levitation roof is the underside of the globes
  (`w.ceiling` in `src/scenes/emerge.ts`): eye height tops out at
  16.4 m, 15.4 m at the wall. The gallery behind the witnesses is still
  reached as before. This is a taste call made in your absence: it is
  one line to undo.
- **Shots:** `analysis/qa/overnight/shots/65-emergence-above-below-globes.jpg`
  (looking down and across from 21.5 m, then the same two from 16.4 m).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 66 · Regression pass after the levitation and ground work (`f0ed3d2`)

- **Checked, at `a77ea08`:** leak audit over five tours of all 34
  realms — no growth in geometries or textures over the last two laps,
  75 shader programs throughout, 74 MB heap after collection (the same
  as before the new ground in 60 and 61). Hole audit — all 34 realms
  sealed. Reach audit — every gate can be walked to. Drift audit — all
  paths clear. Also compared the Prism Chapel from its 17 m cap and from
  12 m: both read well (the top is level with the organ's crown under
  the star dome), so its cap stays.
- **Verified:** no source change since 65, whose gate run stands; the gate
  was not re-run for this commit.

## 67 · Loudness, realm by realm (`1f92caf`)

- **Checked:** `loudness.mjs` (new) enters the real app, stands at each
  realm's arrival point and meters the master output with an
  AudioWorklet: RMS and peak over 10 s after 6 s of settling. Across the
  34 realms the median is −19.4 dB RMS; 31 sit within 4 dB of it, and
  no realm peaks above −4.6 dBFS. The three that read quiet (Vestments
  −27, Evapopark −25, Chromatic Spires −24) were re-measured over 20 s
  in a different order and came back at −19 to −22 dB: the first
  reading had caught the score in a quiet bar, not a quiet room. The
  highest peak seen in either run was −4.4 dBFS.
- **Under stress:** in the Rotunda, the Disc, the Prism Chapel, the
  Skymall and the Bathers: six resonances in under three seconds, a run
  of eighteen organ keys in the Chapel, then a sprint. Highest peak
  −6.1 dBFS (the Chapel); no non-finite samples; no page errors.
- **Conclusion:** no realm is markedly louder or quieter than the rest
  and there is headroom everywhere. Nothing changed. This says nothing
  about how it sounds; that is still yours to hear.
- **Verified:** no source change since 65, whose gate run stands; the gate
  was not re-run for this commit.

## 68 · What the new ground and the high views cost (`8aee5eb`)

- **Checked:** GPU time per frame (40 frames, forced to finish) at the
  arrival view and at the top of levitation over the middle of the
  path, in all 34 realms at 1280 × 720 on this machine. Worst arrival
  3.6 ms (Hall of Emergence); worst top view 2.8 ms (the same hall);
  the open-air realms from 25 m are at or under 2 ms. Seeing a whole
  realm from above costs nothing extra.
- **Also:** looked back from the arrival at eye level in the Valley,
  the Cascade Gardens and the Canal: the ground added in 60 and 61 does
  not show from there.
- **Verified:** no source change since 65, whose gate run stands; the gate
  was not re-run for this commit.

## 69 · Terrace: a walk along the stair to the gate under the landing (`b816268`)

- **Seen:** `squeeze-audit.mjs` (new) repeats the reach audit for a
  walker who needs 0.45 m free on every side, and names the gates that
  can then no longer be reached, with where the narrow stretch lies.
  Five gates were flagged. Four are only snug (they pass with 0.3 m
  free each side: the Silver Pools' far exit, both side gates of the
  Luminous Grove, one in the Masks) and I left them. The fifth was
  real, and is the same on `main`: on the Terrace the gate to the Cloud
  realm stands in a court under the arrival landing, in plain view from
  above, but the bed at the foot of the stair closed the way along the
  stair's flank (a half-metre gap to the eye, none to the walker). The
  only way in was a slot between two beds at the far west wall with
  less than 0.2 m to spare.
- **Changed:** that one bed is smaller and stands off from the stair
  (radius 2.39 → 1.9 m, centre 0.66 m further out;
  `src/scenes/terrace.ts`). The walk along the stair is 1 m clear at
  its narrowest and opens straight into the gate's court.
- **Shots:** `analysis/qa/overnight/shots/69-terrace-stair-walk-before-after.jpg`
  (top row before, bottom after: from the stair foot toward the court,
  the arrival view, from the stair, from above, from the court looking
  back, and from the lower plaza). The arrival view is all but
  unchanged; the Atlas thumbnail still matches.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Reach
  audit and drift audit clean for the Terrace.

## 70 · A session left open for a day (`e5d552a`)

- **Checked:** `long-clock.mjs` (new) renders each realm's arrival view
  with the clock at 6 s and again hours later. All 34 realms at 2 hours,
  and the four most shader-heavy (Canal, Bathers, Cascade Gardens, Ochre
  Basin) at 24 hours at full size: water, falls, sky, stars and the VHS
  grain are as crisp as at the start. No banding, stepping or frozen
  motion. The only differences are things that move (planets, pilgrims,
  a cloud bank that has drifted clear over the desert).
- **Shots:** `analysis/qa/overnight/shots/70-day-old-clock.jpg` (top row at
  6 s, bottom row at 24 h).
- **Verified:** no source change since 69, whose gate run stands; the gate
  was not re-run for this commit.

## 71 · The world at 2560 × 1080 (`fced0aa`)

- **Checked:** cycle 7 looked at the panels at ultrawide; this looks at
  the world. Two drift views of each of the 34 realms rendered at
  2560 × 1080 (`VIEW=2560x1080 FRACS=0,.5 drift-sheet.mjs`). The wider
  field shows no edge of terrain, skyline, floor or sky in any realm,
  and every composition still holds its centre.
- **Viewed and left:** halfway along the Solarium's drift the camera
  passes through the three sun shafts and the picture hazes over for
  about a tenth of the path. The shaft material already fades near the
  eye and its own comment says the light is meant to stay visible from
  inside, so this is the room's intent rather than a fault. If it reads
  too bleached to you, the `energy` of the shafts in `suite()` (0.4) is
  the dial.
- **Shots:** `analysis/qa/overnight/shots/71-solarium-through-the-shaft.jpg`
  (seven frames from 30 % to 70 % of the drift).
- **Verified:** no source change since 69, whose gate run stands; the gate
  was not re-run for this commit.

## 72 · Looked for invisible walls: one design question, no faults (`e6d0745`)

- **Checked:** `unseen-wall-audit.mjs` (new) is the converse of 25–27.
  From every reachable spot that borders a blocked one, inside the
  realm's bounds, it casts rays toward the blocked side at five heights
  and reports stops with no mesh within 1.6 m. 142 clusters came back
  across the 34 realms; I photographed the 24 largest. All but one are
  stopped by something plainly there that the rays miss or that sits
  below them: standing pilgrims and mannequins, urns, thin railings and
  balustrades, pool and pond rims, platform kerbs, rocks, lamp posts.
- **The one to look at (yours):** on the Terrace, either side of the
  plaza where it meets the tiled garden (x = ±11, z from −7.5 to −2.3),
  the walker stops on open marble: the floor slab runs on bare for
  another 17 m and ends in the void. The same apron can be walked out
  to the realm's bounds a few metres north of there. It reads as a
  plinth in space, which may be exactly the intent, so I did not wall
  it in; it is item 12 below.
- **Shots:** `analysis/qa/overnight/shots/72-terrace-apron-east.jpg` (from
  the plaza's east flank, looking out along the slab).
- **Verified:** no source change since 69, whose gate run stands; the gate
  was not re-run for this commit.

## 73 · Stairs underfoot, five untouched realms, and the evidence put on the branch (`aa306b2`)

- **Stairs:** recorded the eye height frame by frame walking and
  sprinting the Terrace stair both ways, the Lobby's curved stair and
  the Arcade's. The eye glides: it never trails the floor by more than
  0.15 m and vertical acceleration peaks at 20–46 m/s² (a raw 17 cm
  step would be over 600). Nothing to change.
- **Five realms this branch had not touched** (Ochre Basin, Lunar
  Pyramids, Bubble Causeway, the Cloud realm, Chromatic Spires): the
  standard six off-angle stills each (look back, down, high, two
  sideways, up). All hold; nothing to fix.
- **Bookkeeping fault of mine, corrected:** from cycle 52 on I had
  written the before/after sheets to per-cycle folders that `.gitignore`
  excludes, so the journal pointed at files that were on disk but not
  on the branch. They are now in `analysis/qa/overnight/shots/` with
  the cycle number as prefix (33 files, 11 MB) and every path in this
  journal has been checked to exist.
- **Verified:** no source change since 69, whose gate run stands; the gate
  was not re-run for this commit.

## 74 · The Atlas dialog has a name; panels and sound sources checked (`c463dcf`)

- **Seen:** probed the three panels in the real app for controls without
  an accessible name, images without alt text, tab order and Escape.
  All controls are named, there are no unlabelled images, focus stays
  inside the open panel and Escape closes each one. One gap: the
  Controls and Deck dialogs announce their titles, the Atlas dialog
  announced nothing.
- **Changed:** `index.html`: the Atlas dialog is labelled by its own
  heading. Read back from the accessibility tree as
  `dialog "Dimension Atlas"`. Nothing visible changes.
- **Also checked, no change:** every scene that builds a waterfall,
  spillway or fountain (Valley, Cascade Gardens, Citadel, Violet Rift,
  Masks, Bathers, Silver Pools, Spires) places a `falls` or `pool`
  sound source at it. (My first listing said three were missing; that
  was a parsing mistake of mine, caught before touching anything.)
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 75 · One pilgrim in the Ochre Basin; twenty minutes of every realm (`d734a0a`)

- **Checked:** `long-run-actors.mjs` (new) runs twenty simulated minutes
  of each realm and watches all 242 actors. None leaves its realm,
  sinks, rises or goes non-finite; the furthest any walker ends from
  where it began is the Procession's 50 m, which is its route.
- **Seen:** the same table shows twelve realms with no figure at all.
  Most read well empty. The Ochre Basin is bare dunes under a violet
  sun with nothing to give them size.
- **Changed (a taste call, made in your absence):** one pale-robed
  pilgrim stands in the saddle beside the great dune, off the route,
  back to the arrival, facing the far basin (`desert()` in
  `src/scenes/exteriorPark.ts`, one line). From the arrival it is a
  small moonlit mark at the dune's shoulder, and the dune becomes large.
  My first placement, on the crest under the sun, lost the figure
  against the mesa behind it, so it moved. The Atlas thumbnail is
  refreshed (`public/atlas/desert.webp`).
- **Also:** re-rendered all 29 opening stills the atlas check covers
  and compared again: only the Ochre Basin had moved. The Terrace's
  thumbnail, which that check does not cover and which I had called
  matching in 69 without a fresh render, was laid beside a fresh
  arrival render: it matches.
- **Shots:** `analysis/qa/overnight/shots/75-ochre-basin-lone-pilgrim.jpg`
  (top row before, bottom after: arrival, mid-route, from the left
  flank) and `shots/75-ochre-basin-pilgrim-close.jpg`.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms (run
  again after the thumbnail was replaced). Reach and drift audits clean.

## 76 · Keys the Crown check does not press; the exposure of every arrival (`b5d23ae`)

- **Checked in the real app:** `H` hides and restores the header and
  footer; `V` takes the master to silence and back to 0.75; `]` and `[`
  step to the next realm and back. No page errors.
- **Exposure:** measured the 34 Atlas thumbnails (which match the
  arrival views; 75). Mean luminance runs from 30 (the Disc, which is
  open space) to 104 (the Spectrum Arcade) of 255; every other realm
  sits between 47 and 95. Nothing is clipped to white in any of them
  and none is crushed (5th percentile 2–40). The realms are one family
  of exposures; nothing to change.
- **Verified:** no source change since 75, whose gate run stands; the gate
  was not re-run for this commit.

## 77 · The first changes of the shift, looked at again; my own diff re-read (`5d1985a`)

- **Checked by eye:** the look-back and look-up views in the eight
  realms changed in cycles 01–15 (Arcade beacon and rear bays, Lobby
  dusk windows, Prism Chapel porch, Ritual oculus, Sanctum and Valley
  barrows, Solarium pendant, Villa lodge). Sixty later cycles have not
  disturbed any of them.
- **Re-read** the whole engine-level diff against `main` (`world.ts`,
  `engine.ts`, `resonance.ts`, the audio room, the stylesheet) for
  mistakes of my own. Found none. One thing confirmed on the way: the
  levitation ceilings added in 57–65 cannot stop anyone on foot;
  `canGlide` returns early for a walker.
- **Verified:** no source change since 75, whose gate run stands; the gate
  was not re-run for this commit.

## 78 · Arrivals and landings after the solidity work; resizing; the portrait lens (`5a6ef76`)

- **Arrivals and landings:** cycles 25–35 made many things solid. Checked
  that none of them took an arrival point or a slide landing: all 34
  arrival points and the four slide landings are outside every solid
  with at least 1.2 m to walk in some direction.
- **Gate graph:** all 114 gates name a real realm, none leads to its own
  realm, no realm has two gates to the same place, and every realm is
  the target of at least one gate.
- **Resizing mid-session:** the running app taken through 390 × 844,
  2560 × 1080, 844 × 390, 320 × 568 and back. The canvas, its buffer and
  the camera's aspect follow each time, nothing overflows (also with
  the Atlas open through a resize) and there are no errors.
- **For your eye, not changed:** held upright, a phone gets the same
  vertical lens as a desktop (46–63° by realm), which leaves about 25–30°
  of horizontal view. The engine widens the lens in portrait for the
  Disc only, so this is a choice. I rendered four realms at the current
  lens and at 74°: the current one is tighter and more monumental, the
  wide one shows more room and a smaller subject. Neither is plainly
  better; it is item 14 below.
- **Shots:** `analysis/qa/overnight/shots/78-portrait-lens-58-vs-74.jpg`
  (pairs, current lens left, 74° right: Skymall, Bathers, Luminous
  Grove, Red Basilica).
- **Verified:** no source change since 75, whose gate run stands; the gate
  was not re-run for this commit.

## 79 · A finger can resonate and ride: double tap is `E` (`817c2bf`)

- **Seen:** on a touch screen the visitor can walk (the stick), look
  (drag), play the organ and pop bubbles (tap), and reach Drift, the
  Atlas, the Deck and the still button. Nothing stood in for the `E`
  key, so Dream Resonance, the coaster, the Sky-Chute's crest and lift
  and the two ascents could not be reached on a phone at all.
- **Changed:** a double tap on the scene (two taps within a third of a
  second and a thumb's width) does what `E` does (`src/main.ts`). No
  button is added to the screen. A tap that plays an organ key or pops
  a bubble does not count toward it. On a coarse pointer the prompts
  that end in "· E" (Vertigo Chute, Sky lift, Coaster) end in
  "· double-tap", and the organ prompt says "tap a key". The Controls
  panel's Resonate · Ride row reads "E / Double-tap". Mouse and keyboard
  behaviour is untouched.
- **Tested with touch emulation at 390 × 844 in the real app:** a single
  tap starts nothing; a double tap starts a resonance (bloom reaches 1);
  two quick taps far apart start nothing; two slow taps start nothing.
  No errors. The page audit shows no overflow at the three viewports.
  I could not test on a real phone: that is yours, with item 10.
- **Still not reachable by touch:** Lucid Levitation (`L`), sprint,
  zoom, Dream Time, previous/next realm. Those need a decision from you
  about gestures or controls.
- **Shots:** `analysis/qa/overnight/shots/79-controls-on-a-phone.jpg`.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 80 · The interface on an emulated phone, and two fingers at once (`8a9d113`)

- **Checked with touch emulation:** the in-world interface at 390 × 844
  and 844 × 390: the stick, header and footer sit clear of each other
  and of the screen edges in both. With one finger holding the stick
  forward, a second finger dragging on the scene turns the view while
  the walk continues (2.7 m walked, then 0.42 rad turned over the next
  3.4 m). No errors.
- **Shots:** `analysis/qa/overnight/shots/80-phone-interface.jpg`.
- **Verified:** no source change since 79, whose gate run stands; the gate
  was not re-run for this commit.

## 81 · The door breathes while the world arrives (`acbf811`)

- **Measured on the production build:** before Enter is ready the page
  fetches 36 files, 16.9 MB: twelve GLBs are 15.4 MB of it (the Spires
  5.0, the planets 3.7, the Hall of Emergence 1.7), scripts 1.2 MB.
  All models load before the first frame because the material modules
  await them at the top level. At 20 Mbit/s that is 7.3 s on the title
  card; on a 4 Mbit/s phone link it would be about half a minute.
- **Seen:** through that wait the Enter button sat dimmed and perfectly
  still, and still lifted on hover although it could not be pressed. On
  a slow line that reads as a page that has hung.
- **Changed:** `src/style.css` only. While disabled the button breathes
  slowly between 24 % and 50 % opacity (2.8 s each way; off under
  reduced-motion) and no longer lifts on hover. No spinner, no text, no
  percentage. When the world is ready it stands at full strength as
  before.
- **Tested on the build over a throttled link:** opacity sampled every
  0.7 s reads 0.27 0.36 0.46 0.50 0.46 0.37 0.27 0.24 …; hovering while
  disabled leaves the transform at none; ready gives opacity 1 and the
  2 px lift.
- **For you (not changed):** loading the models per realm instead of
  all at once would cut the wait to a second or two for most visitors.
  That is a change to how the material modules are structured and I
  would not make it unattended; it is item 15 below.
- **Shots:** `analysis/qa/overnight/shots/81-enter-breathing.jpg` (the
  button at two moments of the wait).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 82 · The three heaviest models through your own packer: 15.4 → 11.0 MB (`3330c12`)

- **Seen:** following 81. `crown_clay.pack()` (byte normals, byte
  pigment, triangle strips; `KHR_mesh_quantization`) is what took the
  six Crown kits from 7.6 to 3.0 MB. The three heaviest models predate
  it and still shipped float normals, 16-bit pigment and plain triangle
  lists: `spires.glb` 5.0 MB, `second.glb` 3.7 MB, `emerge.glb` 1.7 MB.
- **Changed:** ran the same `pack()` on those three files as they
  stand (inside headless Blender 5.3.0, the function unmodified):
  spires 5.01 → 2.86 MB, second 3.67 → 2.11 MB, emerge 1.68 → 0.94 MB.
  All models together 15.4 → 11.0 MB, so the first load is 4.5 MB
  lighter. Geometry is not regenerated; positions stay float. The three
  export scripts (`scripts/blender/spires.py`, `second_assets.py`,
  `emerge.py`) now call `pack()` after export so a re-export stays
  lean; I edited them but did not re-run them.
- **Judged by:** 74 stills in the eleven realms that use these models
  (six off-angle views each, plus eight closer views), taken before and
  after from identical cameras. Rendering is deterministic, so most
  pairs differ by exactly 0; where the packed models are on screen the
  largest difference after a 2 px blur is 12 of 255 in one view and 5
  or less in the rest. By eye the pairs are indistinguishable. The loader
  reads the format natively (the Crown kits already use it) and nothing
  reads these normals or pigments on the CPU.
- **Shots:** `analysis/qa/overnight/shots/82-packed-models-before-after-diff.jpg`
  (before, after, difference ×12: the Spires' rider, the Masks' nave,
  the Skymall's far gate).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Atlas
  thumbnails still match (peak 9). Leak audit over five tours: no
  growth, 73 MB heap after collection.

## 83 · Foliage and geology packed too: all models now 10.5 MB (`6aa015d`)

- **Changed:** the same `pack()` on `foliage.glb` (0.72 → 0.42 MB) and
  `geology.glb` (0.52 → 0.36 MB), and the pack call added to their two
  export scripts (edited, not re-run). `vestments.glb` is left as it
  is: it carries shape keys, which `pack()` would drop. The twelve
  models now total 10.5 MB (15.4 at the start of 82), so the first load
  before Enter is about 12 MB instead of 16.9.
- **Judged by:** trees and rocks are in most realms, so 102 stills
  (look-back, mid-path and high views in all 34 realms) before and
  after. 61 pairs are identical to the last bit; the other 41 differ by
  at most 7 of 255 after a 2 px blur. Indistinguishable by eye.
- **As a host would serve it (gzip -9):** the models were 7.3 MB on
  `main` and are 5.1 MB now; models, scripts, styles and page together
  are 5.5 MB compressed before Enter.
- **Shots:** `analysis/qa/overnight/shots/83-packed-foliage-geology.jpg`
  (before, after, difference ×12: the Lunar Pyramids from above, the
  Luminous Grove's boughs).
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 84 · The pause inside a threshold (`2eb1a23`)

- **Measured:** stepping through a gate builds the next realm and draws
  its first frame in one go, under the dissolve. Timed for all 34
  realms at 1280 × 720 on this machine, GPU forced to finish: median
  150 ms on a first visit (worst 367 ms, the Skymall, whose first frame
  compiles the most shaders) and 137 ms on a second visit (worst
  296 ms, the Valley, 182 ms of which is building terrain). The ground
  I added to the Valley and the Cascade Gardens in 61 is part of their
  build time; both remain within the band of the other outdoor realms
  (Spores 175 ms, Citadel 136 ms).
- **Conclusion:** a sixth of a second, once per crossing, behind the
  dissolve and with the score running on its own clock. Nothing to
  change tonight. If crossings ever feel sticky on a slower machine,
  the terrain builders are the first place to look.
- **Verified:** no source change since 83, whose gate run stands; the gate
  was not re-run for this commit.

## 85 · All twelve models arrive together, starting with the page (`c07f0fa`)

- **Measured (new `analysis/overnight/first-load.mjs`, production build,
  throttled link):** the models downloaded one after another, and the
  first did not start until the scripts had arrived and run: vestments
  at 0.39 s, then the Spires, then the planets … the last (geology)
  began at 4.9 s. Each material module awaited its own file in turn.
- **Changed:** a small `src/materials/castings.ts` asks for all twelve
  files at once and the seven material modules await their kit from it
  (one line each). `index.html` preloads the same twelve files at low
  priority, so they begin with the page, behind the scripts.
- **Result (time until Enter can be pressed, after 83's packing):**
  5.50 → 4.92 s at 20 Mbit/s; 1.81 → 1.36 s at 100 Mbit/s; 23.8 →
  22.7 s at 4 Mbit/s. With 82 and 83 the 20 Mbit/s wait is 7.3 → 4.9 s.
  Still 34 requests: nothing is fetched twice, and Chrome raises no
  "preloaded but not used" warning at any of the three speeds or on
  the dev server. (Preloading alone did raise it on the slow link,
  which is why the modules now ask together.)
- **Not checked:** Safari and Firefox. If either does not match a
  preload to the fetch, the cost is a second download of that file and
  a console warning, not a failure; worth one look in Safari's network
  tab.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms.

## 86 · At arm's length: seven places where two surfaces shared a plane (`d2f4e01`)

- **How it was found:** the close-up pillar had been done by angle, not
  by distance. New `analysis/overnight/closeup.mjs` stands 0.9 m from
  four different surfaces along each realm's path. Most frames are
  simply a wall or a robe up close (the robes, marbled columns and urns
  hold up well). Two showed hatched patches on stair risers: z-fighting.
- **Correction to cycle 34:** I wrote "Looked for z-fighting: none".
  That audit compared whole views and missed these. New
  `analysis/overnight/coplanar-audit.mjs` finds them by geometry
  instead: boxes of different materials whose faces lie in one plane,
  face the same way and overlap. It reported 530 pairs. I photographed
  every group that a visitor could see; seven were real and are fixed,
  the rest are outside walls, under floors or not visible in the
  photograph. 165 pairs remain, all in those categories.
- **Fixed (each by a few millimetres, nothing restyled):**
  1. *Silver Pools and Gallery stairs* (`pools.ts`): the cream tread
     sat flush inside the clay step, 292 fighting faces. The tread now
     stands 4 mm proud on every side.
  2. *Fairground boarding stair* (`parkRail.ts`): the same on its
     risers; the enamel tread is 8 mm longer.
  3. *Luminous Grove* (`exteriorGrove.ts`): the plaster walk and the
     tiled walk overlapped for a metre at the same height, a sawtooth
     patch 4 m² in the middle of the path. The plaster now ends where
     the tiles begin.
  4. *Lantern Canal* (same file): the fourteen house plinths were level
     with the lawn they sit in; raised 4 mm.
  5. *Masks* (`masks.ts`): the plaza terrazzo ran 0.6 m under the
     polished nave floor at the same height; it now stops at the nave.
  6. *Spires* (`spires.ts`): the brass caps on the stair piers were
     flush with the pier ends; 1 cm longer.
  7. *Prism Chapel* (`interiorCeremony.ts`): the organ's backboard was
     flush with the keydesk ends; 1 cm wider.
- **Limits:** the audit sees only axis-aligned boxes made with
  `w.box`. Planes, extrusions, rotated boxes and the Blender castings
  are not covered, and I did not photograph the few-square-centimetre
  pairs at the Skymall and Cloud ceilings.
- **Shots:** `analysis/qa/overnight/shots/86-stair-treads-before-after.jpg`
  (Pools above, Gallery below), `86-shared-planes-before-after.jpg`
  (fairground stair, Grove paving, Canal plinth, Masks floor),
  `86-spires-cap-before-after.jpg`.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Atlas
  thumbnails still match (peak 9).

## 87 · A buried arch at the Arcade's stairhead, and the Gallery's floor discs (`b714d72`)

- **How it was found:** 86's audit only saw boxes. New
  `analysis/overnight/plane-audit.mjs` files every triangle of every
  visible mesh under its plane and reports overlaps between different
  meshes and materials: 137 groups in the 34 realms. Most are
  undersides resting on floors, outward wall faces, or the pilgrims'
  contact shadows overlapping each other (photographed: no artefact). I
  photographed the ten a visitor could see. Two were real.
- **Spectrum Arcade (`interiorMall.ts`):** the dark wall that lines the
  great stair carried on behind the landing, flush with the face of
  the blind arch on each flank. It blacked out the lower 1.6 m of the
  arch and its jewel light, with a checkered seam either side. The
  wall now ends where the landing begins; both arches stand whole.
- **Gallery (`pools.ts`):** the row of orange and violet floor discs
  overlap and all lay at one height, tearing into triangles where they
  cross. The orange discs now lie 4 mm over the violet ones.
- **Looked at and left:** Skymall fascia and vitrine undersides, the
  Solarium and Pools ceilings, the Cloud lawn, the Terrace soffit, the
  Disc's pedestals: clean in the photographs.
- **Limits:** the audit does not know about geometry moved in a vertex
  shader (water, cloth), and skips meshes over 400,000 triangles.
- **Shots:** `analysis/qa/overnight/shots/87-arcade-stairhead-arch-before-after.jpg`,
  `87-gallery-discs-before-after.jpg`.
- **Verified:** tsc 0 errors; build clean; Crown check 35/35; 0 console
  errors; 0 silent / 0 non-finite quanta; worst median 16.7 ms. Hole
  audit: Arcade and Gallery still sealed. Atlas thumbnails still match
  (peak 9).

## 88 · Do the pilgrims stand on the ground? Yes. And surfaces a hair apart (`fa8cfe1`)

- **Feet (new `analysis/overnight/feet-audit.mjs`):** for all 206
  actors, the height of the feet over the walking floor through two
  simulated minutes, and (with `SEEN=1`) over the surface actually
  drawn beneath them. 46 and 21 reports; every one explained by a
  photograph or the code: bathers and waders in water (Pools, Gallery,
  Reservoir), the Skymall's upper floor, the Apex dais, pilgrims on the
  Rift's rock ledge, the 6–7 cm offsets you set where a slab or mirror
  floor is that thick (fairground, Masks), and the Apex walkers that
  sink as they dissolve. Nobody floats and nobody is buried.
- **Surfaces within 2.5 mm of each other** (`GAP=0.0025` in
  `plane-audit.mjs`): at this camera's depth range such a pair can
  shimmer when seen square-on from tens of metres. 30 large pairs
  listed. Most are floor layers only ever seen at a grazing angle,
  where the depth gap is ample, or water sheets. I photographed the
  Cloud rotunda and the Skymall keystones through a long lens from
  20–40 m: clean. Two Cloud pairs (5.8 m² each near z −21) I failed to
  frame and did not pursue; the Spires pair is 30 m below the deck,
  black on dark. Nothing changed.
- **Verified:** no source change since 87, whose gate run stands; the gate
  was not re-run for this commit.

## 89 · Looked for props that hover: none (`1255eda`)

- **Checked:** new `analysis/overnight/hover-audit.mjs` measures, for
  every mesh and every instance of a casting, the gap between its
  underside and whatever is drawn beneath its centre, and lists gaps of
  2.5–45 cm (a lamp on a chain hangs far higher; a pot set slightly too
  high would be caught). 1,693 reports, almost all by construction:
  collars above their piers, foliage above its pot, ferns and moss, a
  lantern head above its post. I photographed twelve that could have
  been real from ankle height (firs in the Grove, the Masks planters
  and statues, the Cloud topiary and terrace walls, the Temple columns,
  the Maze trees, the Terrace planters, the fairground Bather, Ochre
  Basin sagebrush, Valley and Rift rocks). All stand on what is under
  them.
- **Verified:** no source change since 87, whose gate run stands; the gate
  was not re-run for this commit.

## 90 · A second round at arm's length, from off the path: nothing to fix (`857cd8b`)

- **Checked:** `closeup.mjs` now takes `WANDER=seed`: instead of the
  drift path it starts from sixty reachable spots chosen at random and
  skips gate arches and mirage panes. 136 more close-ups, four per
  realm. Robes, drapery, marbled and fluted columns, the Spore caps,
  rock, fir boughs, the Maze's topiary and the Spires' neon all hold at
  0.9 m. Flat painted walls are flat, as they are meant to be.
- **One thing I chased and cleared:** behind the far Cloud rotunda a
  column seemed to end in mid-air. Rays and six more photographs show
  it is the cloud bank closing over the column's foot: the rotunda
  stands half in cumulus on its seaward side. Left alone.
- **Verified:** no source change since 87, whose gate run stands; the gate
  was not re-run for this commit.

## 91 · A backgrounded phone tab comes back whole (`8869d8d`)

- **Question:** phones throw away a backgrounded tab's WebGL context.
  Nothing in `src/` listens for `webglcontextlost`; does the world come
  back, or return as a black or white rectangle?
- **Checked:** new `context-loss.mjs` enters the real app, loses the
  context for 1.2 s, restores it, then opens the Atlas, walks, and
  travels to the City Above Clouds. The Skymall returns complete
  (reflections, shaft, pilgrims, tape wear), walking continues, and the
  next realm builds normally. three.js rebuilds everything by itself.
- **One blemish, left alone:** on the first realm change after a
  restore Chrome logs "object does not belong to this context" while
  the old realm's buffers are disposed. It is a warning about handles
  that are already gone; nothing is drawn wrong and it cannot happen on
  a normal visit.
- **Also re-run after 86 and 87:** hole audit, all 34 realms sealed.
  The first load makes 34 requests; the 34 Atlas thumbnails (0.63 MB)
  wait until the Atlas is opened.
- **Verified:** no source change since 87, whose gate run stands; the
  gate was not re-run for this commit.
- **Shots:** `shots/91-context-loss.jpg` (before, after restore, after
  walking, next realm).

## 92 · Stars over Evapopark (`682017c`)

- **Looked:** `sweep.mjs` gained two views, `midup` and `endup`: straight
  overhead from the middle and from the end of every path (68 stills).
  Most realms reward the look: coffers and rose windows, the Maze's
  candle dome, canopies, bubbles, ringed planets.
- **Defect:** the Park is a night fairground, but its sky was the one
  clear night sky in the world with no stars. Look up past the string
  lights and there was a flat blue card.
- **Change:** `exteriorPark.ts`: the Park's sky dome now carries the
  same star field as the Canal, the Villa and the Gorge. One argument.
- **Judged:** from the gate the stars sit small and dim above the
  marquee arch and do not compete with the bulbs; overhead the rail and
  its lamps now hang against a sky. Kept. Atlas thumbnail refreshed.
- **Also seen, left alone:** away from its pendant (08) the Solarium's
  ceiling is a bare warm plane. It is a low private room and a plain
  ceiling suits it.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/92-park-stars.jpg` (top before, bottom after: from
  the gate, and looking up).

## 93 · A moonlit window on the back of the Skymall's escalators (`09870c2`)

- **Looked:** new `from-gates.mjs` stands in front of each of the 114
  gates with its back to the arch and looks into the realm: what you
  see on turning away from a threshold.
- **Defect:** in front of the Skymall's rear gates (Spectrum Arcade,
  Hall of Emergence, the Spires) the view was half filled by a blank
  near-black slab, 3 m wide and 5.2 m tall: the back of each
  escalator's undercarriage.
- **Change:** `interiorMall.ts`, in `escalator()`: each back now has a
  blind arched window in the hall's pale stone, a brass sill, a dusk
  violet pane and one small lamp that reads as a moon. First tries (a
  dark full-height arch, then a full-height violet one) looked like a
  sealed door or a fifth gate; raising it onto a sill made it a window.
- **Judged:** quiet, in the hall's own vocabulary (it echoes the
  vitrines along the walls), and it gives the three rear gates
  something to face. It cannot be seen from the opening view, so the
  Atlas thumbnail is unchanged and the drift check was not re-run.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/93-skymall-escalator-window.jpg` (top before,
  bottom after), `shots/93-skymall-escalator-window-near.jpg`.

## 94 · Every realm with the tape wear switched off (`ea3dfcd`)

- **Question:** Worn VHS is the default and forgives a lot. A visitor
  who picks Clean Digital on the Analog Deck sees the world with no
  grain, scan lines, chroma bleed or halation. Does anything fall
  apart: seams, banding in the skies, hard polygon edges, flat light?
- **Checked:** new `stocks.mjs` photographs all 34 opening views in
  any stock; run with Clean Digital and read sheet by sheet. Nothing
  breaks. Skies grade smoothly, reflections and shafts hold, robes and
  drapery keep their folds, and every realm keeps its palette.
- **Also finished from 93:** the rest of the 114 turn-around views.
  Nothing else like the Skymall slab. Three frames that looked wrong
  (the Disc's Anointing gate, the Pyramids' lake gate, a dune in the
  Ochre Basin) were my tool standing behind an arch or facing a slope.
- **Verified:** no source change since 93, whose gate run stands; the
  gate was not re-run for this commit.
- **Shots:** `shots/94-clean-digital-sample.jpg` (nine of the 34).

## 95 · Looking for blank walls: none worth dressing (`60d1203`)

- **Question:** the Skymall slab (93) was found by luck. Is there
  another big blank surface a walker ends up facing?
- **Checked:** new `blank-audit.mjs` stands on 40 random reachable spots
  per realm, looks in eight directions with the tape wear off, and keeps
  the views whose middle is one flat tone on something 2.5–9 m away
  (10,880 views). Twenty realms have none. The other fourteen have one
  to nine each; I photographed the 24 flattest, eight of them again
  with a wide lens.
- **Found:** all are meant to be plain or are small. Dark returns in
  the Arcade, Vestments, Star Drapes and Basilica between lit bays; the
  inside of the Sanctum's barrow passage, which is black by design with
  the forest framed in its arch; the Solarium's bare walls beside the
  window; a boulder's back in the Citadel and the Bubble realm. The
  Skymall's rear corners under the mezzanine are plain dark wall, but
  they are corners with a vitrine wall and a gate either side.
- **Verified:** no source change since 93, whose gate run stands; the
  gate was not re-run for this commit.

## 96 · The Skymall's upper decks join the carpet circuit (`cd7c14d`)

- **Looked:** new `high-ground.mjs` finds the highest places a walker
  can reach in each realm (13 realms have any: galleries, stairheads,
  slide towers, hilltops) and looks back across the realm: 34 views.
- **Defect:** the two end decks of the Skymall's upper floor, where
  both escalators arrive and the Forest gate stands, were bare orange
  slabs 33 m by 9 m. The wine runner of the side galleries stopped
  dead at their edge.
- **Change:** `interiorMall.ts`: the runner now turns each corner and
  crosses both decks with the same brass edging, so the upper floor is
  one circuit; on the rear deck a spur leads to the gate. Fourteen
  boxes, laid clear of the escalator comb plates.
- **Judged:** the decks read as part of the hall and the floor now
  points at the gate. The end walls above were still plain; I left them
  here and came back to them in 99. Not visible
  from the opening view (thumbnail unchanged).
- **Also seen, left alone:** the other 28 high views (Arcade stairhead,
  Rotunda stair, the slide towers, hilltops, the Apex dais, the
  Terrace landings) hold up.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/96-skymall-deck-runners.jpg` (top before, bottom
  after: rear deck twice, front deck).

## 97 · The four ascents, filmed (`468dd58`)

- **Question:** the world's rarest moments are its four ascents: `E`
  at the centre of the Hall of Emergence, levitating into the
  Anointing's pillar, under the Apex pendant, and high above the Disc.
  Nothing this shift had looked at them, and several cycles changed the
  rooms they start in (levitation ceilings in 59 and 65, the oculus in
  06, the Disc's planets in 46).
- **Checked:** new `ascents.mjs` enters the real app, stands at each
  trigger, presses `E` and takes seven stills across the nine seconds.
  All four fire, rise, bloom to white-gold, and resolve on the Disc
  seen from above, with the interface hidden throughout and restored
  after. No console errors. The levitation ceilings do not clip the
  climbs (17.2 m in the Hall, through the oculus in the Anointing).
- **Verified:** no source change since 96, whose gate run stands; the
  gate was not re-run for this commit.
- **Shots:** `shots/97-ascent-anointing.jpg` (six stills, left to
  right, top row first).

## 98 · The visitor's traces and the attunement echo (`b31e806`)

- **Question:** two quiet systems had not been looked at this shift.
  A walker leaves fading footprints on five polished floors and wakes
  in seven waters (`presence.ts`); and after several minutes of
  drifting or standing still, the picture gains a faint double
  exposure at its edges (`echo` in `ascendancy.ts`). Do they still
  read after 96 cycles of changes to floors and thresholds?
- **Checked:** walked five seconds in eight realms in the harness and
  turned round. Footprints glint and fade on the Skymall, Procession,
  Star Drapes, Basilica and Rotunda floors; rings spread on the Canal
  and the Gallery pool. Then forced the echo to full strength in four
  realms: a soft colour-shifted ghost at the frame's edge, nothing in
  the centre, nothing harsh.
- **Found:** nothing to change. The Gallery still wakes after its
  floor discs were re-laid in 87. A second pass waded the rest: the
  Masks' fountain basin and long pool (floor re-laid in 86), the
  Terrace rill, the Reservoir, the Silver Pools and the Bubble
  causeway all ring and glint (`shots/98-wading.jpg`).
- **Verified:** no source change since 96, whose gate run stands; the
  gate was not re-run for this commit.
- **Shots:** `shots/98-traces-and-wakes.jpg`,
  `shots/98-attunement-echo.jpg` (top without, bottom with).

## 99 · The Skymall's end walls take up the galleries' arches (`635ba26`)

- **Defect:** left over from 96. Above the two end decks the walls were
  flat brown from floor to coffers, 33 m wide, while the side walls
  beside them carry a blind arch in every bay. In 96 I thought arches
  there would compete with the Forest gate; they are the hall's own
  motif, so I tried it.
- **Change:** `interiorMall.ts`: nine blind arches, the same frame and
  the same two dusk panes as the side galleries, five on the front
  wall and four on the rear either side of the gate.
- **Judged:** on the decks the walls now belong to the hall. Down the
  nave with a long lens the rear arches sit dim behind the light shaft
  and the gate still owns the wall. The opening view is unchanged
  (Atlas drift peak 7, mean 0.77: matches). Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/99-skymall-end-wall-arches.jpg` (top before, bottom
  after: rear deck twice, front deck),
  `shots/99-skymall-end-wall-arches-far.jpg` (down the nave, and along a
  gallery).

## 100 · The other upper floors and platforms: nothing bare (`ae81f2a`)

- **Question:** the Skymall's decks (96, 99) were bare because nobody
  photographs a room from its own upper floor. Are the other raised
  places as thin?
- **Checked:** nine wide stills of the Arcade's stairhead hall and the
  Rotunda's upper landing, then `high-ground.mjs` again with the
  threshold dropped to 0.8 m for the 21 realms that have no upper
  floor (only the Evapopark boarding platform and the Villa's steps
  qualify). The stairhead is the nested arcade of blind arches and
  jewel lights built in 09, 10 and 15; the Rotunda's landing has its
  balustrade, gate and skylights; the Park platform and the Villa
  steps look back on finished views.
- **Found:** nothing to change.
- **Verified:** no source change since 99, whose gate run stands; the
  gate was not re-run for this commit.

## 101 · Memory after the Skymall work, and the summary brought up to date (`47a3f7d`)

- **Checked:** `leak-audit.mjs` over four tours of all 34 realms after
  the additions of 92–99. Geometries and textures: no growth between
  the third and fourth tour in any realm; 77 shader programs
  throughout; heap after collection 71, 72, 72, 72 MB. (A three-tour
  run reports growth of up to 12 between the second and third tour:
  shared textures are still being created for the first time then. Use
  four or more laps.)
- **Journal:** the summary's diff size is refreshed (53 files, +559 /
  −120 lines against `main`), items 16 and 17 added to the list of
  things to judge by eye, and the audit list now names the six tools
  written since cycle 90.
- **Verified:** no source change since 99, whose gate run stands; the
  gate was not re-run for this commit.

## 102 · Bare soffits: one trial, reverted (`8148bfe`)

- **Looked:** `blank-audit.mjs` gained `UP=1`: the same 320 views per
  realm, tilted steeply upward, to find flat ceilings within reach.
  Five realms flag: the Skymall (60 views, all under its galleries),
  the Solarium (36), the Arcade (20, under its galleries), the
  Vestments (19, a black ceiling between its light slots) and the Apex
  (2, between its rings).
- **Tried:** a shallow beam under the Skymall's galleries at every
  pier, to give the soffit a rhythm along the vitrine aisles.
- **Judged:** in four before/after stills the beams can hardly be
  told from the dim soffit they hang from; the row of downlights
  already gives the aisle its rhythm. No clear gain, so **reverted**;
  `src/` is as it was at 99.
- **Left alone:** the others are plain ceilings in low, dim rooms,
  lit by pendants, slots or rings that are the thing to look at.
- **Verified:** no source change since 99, whose gate run stands; the
  gate was not re-run for this commit.

## 103 · Carpet sounds like carpet in the Skymall and the Masks (`1ebd06d`)

- **Defect:** cycle 11 gave the Vestments and the Basilica's runner a
  soft carpet footstep, but the two other carpets a walker crosses
  still rang like stone: the wine runner round the Skymall's upper
  floor (longer since 96) and the three runners down the Hall of
  Masks' colonnade.
- **Change:** `src/audio/index.ts`, `ground()`: on the Skymall's upper
  floor the runner's footprint (galleries, both end decks, the spur
  to the Forest gate) returns carpet; so do the Masks' centre runner
  and the two beside it. Stepping off either is stone or tile again.
- **Checked:** asked the running app what is underfoot at sixteen
  points: on the runner, beside it, below it on the ground floor, on
  the bare deck. All sixteen answer correctly. Walked both under the
  meter: Skymall 0.068 → 0.070 RMS, Masks 0.096 → 0.101, no
  non-finite samples, no errors.
- **Not judged:** I cannot hear it. It is the same synthesis as the
  Basilica's runner, so if that one sounds right, these do.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.

## 104 · Masonry underfoot in the Luminous Grove and the Chromatic Spires (`89e7329`)

- **Defect:** every outdoor realm that is not on a short list of paved
  ones gives a soft earth footstep everywhere. Two of them are walked
  almost entirely on masonry: the Luminous Grove's tiled lantern promenade and
  plaster walk (`forest`), and the Chromatic Spires' flagged path (`temple`), its 21-step stair and
  the terrace the pillars stand on. Both sounded like turf.
- **Change:** `src/audio/index.ts`, `ground()`: stone inside those
  footprints, earth outside them (the Forest's far lawns, the Temple's
  grass either side of the path).
- **Checked:** fourteen points asked of the running app, on and off
  the masonry: all correct. Under the meter the Forest walks at 0.066
  RMS and the Temple at 0.113, no non-finite samples.
- **Not changed:** the realms with curved paths over lawn (Villa,
  Cloud, Spores, Valley, Citadel) keep one surface each; their paths
  cannot be described by a rectangle or two, and a wrong edge would
  be worse than a uniform step.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.

## 105 · The last walkable carpet: the `spires` arrival runway (`0cbd768`)

- **Looked:** listed every floor in `src/scenes/` made of the carpet
  or cloth material and compared it with what `ground()` answers.
  After 11, 103 and 104 one was left: the ten-metre orange runway a
  visitor arrives on in the `spires` realm, which rang like the stone
  deck under it. (The Apex's velvet is a solid dais nobody walks on;
  the Vestments' whole floor is already carpet.)
- **Change:** `src/audio/index.ts`, `ground()`: carpet inside the
  runway's footprint, stone beside and beyond it.
- **Checked:** six points asked of the running app (on the runway, off
  each side, past each end): all correct.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.

## 106 · The whole visit, on the production build (`20d6190`)

- **Question:** every check since 85 ran on the dev server. Does the
  built site (`npm run build`, served by `vite preview`) carry the
  same world, with all of 86–105 in it?
- **Checked:** on a fresh profile at 1366 × 768: Enter ready 0.57 s
  after navigation on localhost; entered; walked; resonated; five
  seconds of Dream Drift; levitated; opened the Analog Deck (Worn VHS
  is the selected stock, storage empty); pressed `P` and received
  `skymall-mall-….png`; opened the Atlas (34 realms and a close
  button) and travelled to Evapopark, where the address became
  `?scene=park` and the stars of 92 are overhead. The drift frame
  shows the Skymall's end-wall arches of 99 behind the light shaft.
- **Found:** no console errors or warnings, no failed or 4xx/5xx
  requests.
- **Verified:** no source change since 105, whose gate run stands; the
  gate was not re-run for this commit.
- **Shots:** `shots/106-production-flow.jpg` (entered, drift, levitate;
  Deck, Evapopark).

## 107 · Regression read: the standard sweep again, after 106 cycles (`f1b5a41`)

- **Question:** the look-back, two sideways and look-down views of
  every realm were last read as a set near the start of the shift.
  Has anything since (solids, gate cuts, packing, shared materials,
  z-fight fixes, new dressing) quietly damaged one of them?
- **Checked:** re-shot all 136 views on the current branch and read
  them on nine sheets. Also looked from the Hall of Emergence's
  levitation-only gallery, behind the witnesses.
- **Found:** nothing regressed and nothing new to fix. Every gate
  seen from behind still carries its vista; floors, reflections and
  runners are intact; the Evapopark's stars show in its side views.
  One odd shape in the Bubble Causeway's side view (a dark slab on a dark
  oval) is the leg of the great arch the river climbs through, with
  its rock, seen edge-on: as built, left alone.
- **Verified:** no source change since 105, whose gate run stands; the
  gate was not re-run for this commit.

## 108 · The third stock: all 34 realms in 1970s Print (`9aea807`)

- **Question:** Worn VHS is what every still of this shift was judged
  in, and 94 read the realms in Clean Digital. The third Analog Deck
  stock, 1970s Print, had not been looked at since the changes began.
- **Checked:** the opening view of all 34 realms in 1970s Print, read
  on three sheets.
- **Found:** every realm holds. The print's warmer, softer grade
  suits the additions as well as the originals (Evapopark's stars,
  the Skymall's upper floor, the Arcade's rear bays); nothing clips,
  bands or goes muddy, and no console errors.
- **Verified:** no source change since 105, whose gate run stands; the
  gate was not re-run for this commit.
- **Shots:** `shots/108-print-stock-sheet.jpg` (twelve of the 34).

## 109 · Four waters that made no wake (`f3da5f3`)

- **Defect:** cycle 98 waded the seven realms the wake system lists
  and found them fine. It never asked whether the list was complete.
  `water-audit.mjs` (new) drops a ray at every unblocked spot of all
  34 realms and compares "a water sheet is at or above the floor
  here, with no ground over it" against what `Presence` believes.
  Three realms had walkable water it knew nothing about, and one had
  a part missing:
  - **Violet Rift** (`gorge`): the whole river, 746 spots. The path
    of the realm *is* the river, walked on like the Bubble
    Causeway's, yet it gave dry earth footsteps and no rings.
  - **Vesper Falls** (`citadel`): the pool beside the path, 367 spots.
  - **Valley of Spires** (`valley`): the pond under the falls, 79.
  - **The Bathers** (`pool`): the trough under the lower weir, 52.
- **Change:** `src/presence.ts`, `submerged()`: four cases, each from
  the scene's own numbers (the Rift's channel shelves, the Falls'
  waterline and sheet, the Valley pond's ellipse, the weir trough's
  rotated rectangle). Walking there now leaves rings on the water
  and plays the wading sound in place of a footstep, exactly as in
  the other seven.
- **Checked:** the audit again: 1,756 on-water spots in the four, 5
  still silent (single cells on a shoreline); the seven older waters
  unchanged. `wade.mjs` (new) walks 2.5 s through each and looks
  back down: wet on 150 of 150 frames in all four, rings plain on
  the Rift and the Falls. Under the meter both walk clean (Rift
  0.073 RMS, Falls 0.115, no non-finite samples).
- **Not judged:** the sound itself; it is the same wade as the Canal.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/109-wakes-rift-and-vesper-falls.jpg` (looking back
  at the walker's rings; before, the same water was unmarked).

## 110 · Rock sounds like rock in Vesper Falls and the Violet Rift (`9373450`)

- **Defect:** the same question as 109, asked of the footstep lists.
  Open-air realms step on soft earth unless they are on a short
  "paved" list. Two realms not on it have no earth at all: Vesper
  Falls (`citadel`) is one sheet of bare rock with a road across it,
  and the Violet Rift's banks (`gorge`) are rock and shingle beside
  the river.
- **Change:** `src/audio/index.ts`: both ids join the paved list, so
  a step there is the stone step the Spore road and the Canal quay
  already use. In the Rift it is heard only on the banks; the river
  itself wades (109).
- **Left as earth:** the Sanctum's forest floor, the Reservoir's and
  Pyramids' lawns, the Disc's meadow, the Valley (lawn with a path).
- **Checked:** Vesper Falls under the meter walks at 0.071 RMS, no
  non-finite samples.
- **Not judged:** I cannot hear it.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.

## 111 · How deep the waters go (`4e85de8`)

- **Question:** now that eleven realms have water a walker can enter,
  can the eye ever sink under a surface?
- **Checked:** `water-audit.mjs` now also reports the deepest
  walkable water per realm (sheet height above the floor).
- **Found:** no. The deepest is the Valley of Spires' pond at 0.67 m,
  then the Bathers at 0.60 and the Reservoir at 0.45; the eye is 1.67 m
  above the floor, so it stays a metre clear everywhere. The Rift
  and the Bubble Causeway are walked on the surface (0.01 and 0.00).
  After 109 the wake system misses 52 of 7,175 on-water spots, all
  single cells along a shoreline (38 of them on the Canal's banks).
- **Verified:** no source change since 110, whose gate run stands; the
  gate was not re-run for this commit.

## 112 · The interface by keyboard alone (`01dac5f`)

- **Question:** can the page be used without a pointer, and can a
  keyboard user always see where focus is?
- **Checked:** on a fresh load, Tab reaches Enter and the Enter key
  starts the visit. Inside, Tab opens the Dimension Atlas (it is
  bound to it, like `M`); focus lands on its close button and walks
  the 34 realms in order; Escape closes it. Every stop shows a 2 px
  focus ring. The three panels are native dialogs, so nothing inside
  a closed one can take focus.
- **Found:** nothing to fix. Along the way the 68 spots where the
  Vesper Falls rule makes a wake "on dry ground" turned out to be
  pool water under the stones that line its edge: correct.
- **Verified:** no source change since 110, whose gate run stands; the
  gate was not re-run for this commit.

## 113 · Footprints elsewhere: tried, not kept; the Valley's rings (`2382ce1`)

- **Question:** 109 found the list of waters incomplete. The list of
  realms where a walker leaves glowing footprints has five names
  (Skymall, Processional Way, Star Drapes, Red Basilica, Lunar
  Rotunda). Is it incomplete too?
- **Tried:** switched prints on in seven more polished-floor realms
  and walked each. The floor shader already supports them, and they
  appear cleanly in the Maze, on the Masks' runner, in the Prism
  Chapel and the Anointing. On the Arcade's animated floor they are
  one more moving thing; in the Hall of Emergence and the Apex they
  barely show.
- **Judged:** not mine to extend. The five are a choice, not an
  oversight: the Chapel and the Anointing are original realms with
  glazed floors and were left out. Unlike a river that makes no
  ripple, a floor without prints is not a defect. **Reverted**;
  `src/` is as it was at 110. Listed as item 19 for you.
- **Also checked:** the Valley pond's wake rings (109) are hard to
  see against its caustics. The Reservoir, which has always had
  wakes, looks the same from the same angle, so the pond matches
  its sibling.
- **Verified:** no source change since 110, whose gate run stands; the
  gate was not re-run for this commit.
- **Shots:** `shots/113-footprint-trial-not-kept.jpg` (Skymall as it
  is, then the seven trial realms).

## 114 · All 34 Atlas thumbnails against the realms as they are now (`72741a1`)

- **Question:** after 113 cycles, does every Atlas thumbnail still
  show its realm's opening view?
- **Checked:** `atlas-drift.py` for the 29 realms it covers: highest
  peak 8 of 255 (the threshold for "drifted" is 12), means under 0.9.
  It does not cover the Sanctum, Masks, Terrace, Disc or Maze, whose
  thumbnails come from another pipeline, so I shot those five opening
  views and laid each beside its thumbnail.
- **Found:** all 34 match. In the five hand-compared realms the only
  differences are things that move: the drifting white apparition in
  the Terrace, Disc and Maze is at another point of its path, and the
  Sanctum's saucer light is at another moment. The Terrace's stair
  change of 69 does not show from the arrival point.
- **Also, from the morning:** the dev server (5193) reloads every open
  page when a source file changes, which throws a visitor back to the
  entry screen. If you play while a shift like this is running, use
  the production preview on 5194. Portals themselves were crossed
  nine times on both servers without a reload or an error.
- **Verified:** no source change since 110, whose gate run stands; the
  gate was not re-run for this commit.

## 115 · A house lit from within: the Villa's roof (`e9fdbb9`)

- **Opportunity:** the goal asks for rare, wordless discoveries from
  a high vantage, and the shift had added none. From the top of
  levitation over eight open-air realms, the Villa was the one with
  nothing to find: two bare lavender slabs and a pair of chimneys.
- **Change:** `src/scenes/exteriorGrove.ts`: a roof light on each
  wing, behind the chimneys: a dark kerb, a warm pane in the colour of
  the windows below, one mullion and two glazing bars. Ten small
  boxes in all, no lights, no shadows cast, no new materials. From
  above, the house is plainly lived in; nothing announces it.
- **Judged:** first pass at full window brightness bloomed and lost
  its bars; lowered by a third, the glow sits with the windows and
  the bars read. Kept. It cannot be seen from the ground: the
  arrival view matches its Atlas thumbnail as before (peak 6).
- **A slip, for the record:** the first save reused a variable name
  from further down the function and broke the dev server's page for
  about a minute while you were in it. Fixed before anything was
  committed.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/115-villa-roof-lights.jpg` (top row before, bottom
  row after; from the top of levitation and from over the west lawn).

## 116 · The other fourteen rooftops, and the rims of the older waters (`1d89f55`)

- **Question:** 115 dressed the Villa's roof. Is any other open-air
  realm bare or broken from the top of levitation, and does it want
  the same treatment?
- **Checked:** forward and back from the highest reachable point in
  fifteen open-air realms (Sanctum, Grove, Villa, Canal, Pyramids,
  Chromatic Spires, Reservoir, Valley, Evapopark, City Above Clouds,
  Vesper Falls, Spore road, Ochre Basin, Bubble Causeway, Violet
  Rift).
- **Found:** nothing else to do. The Canal's roofs are small and sit
  among lit windows and water; the City's domes, the Falls' towers
  and the Evapopark's track fill their frames; the rest are land and
  sky. One discovery is a discovery; a second roof light would be a
  habit.
- **Also:** listed every spot where the seven older waters make a
  wake with no open water underfoot (111 of them). All are rim cells:
  the Masks fountain's kerb, the foot of the Reservoir's dam, the
  Gallery's basin edges. Nothing a walker would notice.
- **Verified:** no source change since 115, whose gate run stands; the
  gate was not re-run for this commit.

## 117 · Each of the six movements under the meter (`0dcc09f`)

- **Question:** the gate's meter and the loudness survey of 67 both
  listened with the score on Auto. The Analog Deck lets a visitor
  pin any one of six movements. Has each ever been checked alone?
- **Checked:** `movements.mjs` (new) selects Auto and then I to VI in
  turn through the Deck's own buttons, in the Skymall and in the
  Prism Chapel, and meters ten seconds of each with a resonance sung
  halfway through. 14 windows, about 3,750 audio quanta each.

  | | Skymall RMS / peak | Chapel RMS / peak |
  |---|---|---|
  | Auto | 0.086 / 0.36 | 0.160 / 0.54 |
  | I Mallets | 0.104 / 0.37 | 0.073 / 0.37 |
  | II Fanfare | 0.085 / 0.40 | 0.101 / 0.44 |
  | III Rhodes | 0.045 / 0.22 | 0.056 / 0.28 |
  | IV Celesta | 0.075 / 0.31 | 0.101 / 0.43 |
  | V Emerge | 0.075 / 0.38 | 0.095 / 0.44 |
  | VI Spires | 0.152 / 0.50 | 0.163 / 0.53 |

- **Found:** no silent quantum, no non-finite sample and nothing at
  full scale in any window; the loudest peak anywhere is 0.54, so
  there is 5 dB of headroom even with a resonance on top. No console
  errors. The one thing to hear for yourself is the spread: III is
  the quietest by a clear margin (item 21).
- **Verified:** no source change since 115, whose gate run stands; the
  gate was not re-run for this commit.

## 118 · The Prism Organ, played hard in every movement (`6a25daa`)

- **Question:** the gate sounds four organ notes once, on Auto. What
  happens when a visitor plays the whole keyboard at once, over each
  movement?
- **Checked:** `organ-keys.mjs` (new) finds a spot the organ accepts
  (within 3.2 m, facing the keys), then in Auto and in I to VI plays
  the scale 1 to 8, then keys 1-3-5-8 and 2-4-6-8 struck together,
  and meters about five seconds. A first run stood in the wrong place
  and metered only the score; its numbers are not used.
- **Found:** with eight voices ringing over the score the peak is
  0.57 to 0.63 in every setting (4 dB under full scale), RMS 0.137
  to 0.204. No silent quantum, no non-finite sample, nothing at full
  scale, no console errors. Under III, the quiet movement of 117, the
  organ carries the room by itself (0.137 against 0.049 without it).
- **Not judged:** whether the notes sit in tune with each movement;
  that needs ears.
- **Verified:** no source change since 115, whose gate run stands; the
  gate was not re-run for this commit.

## 119 · The Terrace floats in water (`4e3064e`)

- **Defect:** item 12, open since cycle 72: outside the garden wall
  the Terrace's slab ran on as bare marble for 8 to 17 m and stopped
  at a hard edge against the stars. Seen from the south apron, and
  between the columns and through the oval windows all the way
  round, it read as the back of a set.
- **Change:** `src/scenes/terrace.ts`: the two flanks beyond the wall
  are a still pool that runs to the platform's edge on three sides,
  cut to the wall's ellipse so no water shows inside the garden. One
  low kerb with a coral line (the realm's own motif, and it swells
  with Dream Resonance like the rest) marks where the south apron's
  marble ends. Two sheets and four boxes; the water is the realm's
  existing material, so the columns now stand in a mirror of
  glints under the night sky.
- **Judged:** from between the columns the frame goes from an empty
  floor to a garden afloat; from the apron the long edge gains a
  horizon line of water. Kept. A walker cannot reach it (it lies
  outside the bounds), so no wake is needed.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; the
  Terrace is still sealed from all 186 audited views.
- **Also:** the idle-tour run of 118's aftermath was spoiled by this
  edit's page reload after 11 realms (all 11 handed on unaided, no
  errors). `idle-tour.mjs` is there to finish it.
- **Shots:** `shots/119-terrace-flank-pool.jpg` (left before, right
  after: from the apron, between the columns, and from above the
  wall).

## 120 · The Prism Chapel's ring of windows closes (`72a3630`)

- **Defect:** fourteen bays of the chapel's drum could hold a star
  window; twelve did. The two beside the entrance were skipped, which
  left a blank wall four metres wide and fourteen high on each side
  of the porch: the first thing seen on turning round, and the
  plainest frame in the realm's side views.
- **Change:** `src/scenes/interiorCeremony.ts`: those two bays get
  the same window as the others (arch, galaxy pane, one small star).
- **Judged, twice:** the first pass also gave them the cypress and
  urn every other window has. In the arrival view the left-hand tree
  stood in front of the organ's gold pipes, which is presumably why
  the bays were left empty. Took the two trees out and kept the
  windows: the arrival frame is unchanged but for a sliver of stars
  at each edge (thumbnail peak 6), and the wall behind the visitor is
  finished.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; the chapel
  is sealed from all 108 audited views.
- **Shots:** `shots/120-chapel-entrance-windows.jpg` (top before,
  bottom after: each side of the entrance porch).

## 121 · The Solarium's lamps reach its ceiling (`4a0de38`)

- **Defect:** look up in the Solarium and the ceiling was one flat
  dark brown from wall to wall. A lit alabaster globe hung 70 cm
  below it and four wall lamps glowed under the cornice, and none of
  them put any light on it; the plaster rose read as an outline.
- **Change:** `src/scenes/interiorPrivate.ts`: one soft warm wash on
  the ceiling round the pendant, thinning toward the cornice, and a
  half-pool against the wall above each wall lamp. Five additive
  planes on the existing `pool` material.
- **Judged, twice:** the first pass set the four small pools 75 cm
  out from the walls, where from below they read as floating blobs.
  Moved against the walls they read as spill. The rose now has a lit
  field to sit on and shows its depth; the room keeps its dusk. The
  arrival frame is unchanged (thumbnail peak 6).
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Also:** a new `edges.mjs` photographs the outward view from the
  rim of the walkable ground (eight spots a realm). Run on 18
  open-air realms it found no place where the set visibly ends; the
  blank frames it gave were all a gate's own frame at arm's length.
- **Shots:** `shots/121-solarium-lit-ceiling.jpg` (left before, right
  after: from the couch side, and from the far corner).

## 122 · A line in the sand, for whoever rises (`df7ed88`)

- **Opportunity:** pillar 3 asks for rare, wordless discoveries from
  high vantage. Levitation in the Ochre Basin lifts 26 m over open
  dunes, and the wide east plain beyond the rocks, which no walker
  can reach, held nothing.
- **Change:** `src/scenes/exteriorPark.ts`: one unbroken line drawn
  in that plain, a four-turn spiral 14 m across whose tail runs out
  north over the ridge toward the sun. It is a shallow furrow with a
  pale lip on one side, laid on the dunes' own height function, lit
  and shadowed like the sand. Two strips, about 640 triangles.
- **Judged:** from the air it is unmistakable and belongs to the
  decade (the first pass had a kink where the tail met the spiral;
  fixed, and the line toned a step softer). From the route it shows
  only as a few thin ellipses beyond the rocks, enough to make
  someone wonder and rise. Arrival frame unchanged (thumbnail peak
  7). Kept. **For your eyes:** this is the boldest addition of the
  shift; it is one block if you would rather the plain stay empty.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/122-ochre-basin-spiral.jpg` (left before, right
  after: from 27 m up, and from the route at eye height).

## 123 · The instruments sleep (`d1cbda5`)

- **Asked for (in person, mid-shift):** thirty seconds after
  entering, the HUD must disappear, with a brief dissolving line in
  the centre of the screen saying how to bring it back, itself gone
  fifteen seconds later.
- **Change:** `src/main.ts`, `src/style.css`, `index.html`. At 30 s
  the header and footer fade out over 2.4 s. The first time only, a
  line in the title face resolves out of blur in the centre: *The
  instruments sleep · H wakes them* (on touch screens: *touch the sky
  to wake them*, and a touch in the top seventh of the screen does
  it). At 45 s it dissolves. **H** brings the HUD back; so does
  leaving pointer lock with Esc, so the buttons are there whenever
  there is a cursor to press them. Each time it is called back it
  withdraws again after 30 s, without the line. The reticle, the
  touch stick and the Ascend whisper are untouched; M, F, ? and every
  other key work while it sleeps. H with the HUD showing still hides
  everything, as before.
- **Decisions of mine to check:** the wording; that the HUD
  re-withdraws after each recall; that the line shows once a visit,
  not once ever.
- **Verified:** a timed run in the real app (`veil.mjs`): HUD
  visible at 28 s, hidden with the line up at 37 s and 44 s, line
  gone at 51 s, H restores, H hides, H restores, withdrawn again 30 s
  on; no errors. tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms. The touch
  path is by reading only; it has not been on a phone.
- **Shots:** `shots/123-hud-withdraws.jpg` (left 37 s, right 51 s).

## 124 · The Arcade's stair is lit to the walls (`5840595`)

- **Defect:** the Arcade's great stair is 22 m wide, and only its
  middle 8 m carried the glowing nosings. Under the galleries on
  either side the flight was fifteen unlit dark steps between grey
  arch legs: from the side aisles, where a walker actually meets it,
  it read as a ramp of shadow.
- **Change:** `src/scenes/interiorMall.ts`: each nosing runs on from
  the white centre out to the side wall as a finer ember line, the
  colour of the wash already at the foot of those walls. Thirty thin
  boxes.
- **Judged:** from the aisles the flanks now read as stairs and lead
  the eye up to the jewel-lit blind arch at the stairhead; from the
  nave the white centre still carries the picture and the ember
  lines only widen its base. Kept.
- **Thumbnail:** the lines show at the edges of the arrival frame
  (peak difference 17), so `public/atlas/arcade.webp` was refreshed
  from the new arrival still.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/124-arcade-stair-flanks.jpg` (left before, right
  after: at the foot of the west flank, and from the east aisle).

## 125 · Seven in a dell (`0c3c027`)

- **Opportunity:** pillar 3 again. From the top of levitation the
  Cascade Gardens' hills roll away empty in every direction.
- **Change:** `src/scenes/exteriorFalls.ts`: in a dell 25 m east of
  the gardens, behind a ridge 6 m high, seven robed figures in the
  Anointing's seven colours stand in a ring round one small light.
  They sway as every pilgrim does and do nothing else. Seven
  pilgrims, one ball, one glow, added last in the scene so nothing
  already placed by the realm's random sequence moves.
- **Judged:** invisible from anywhere a walker can stand (checked
  from the east edge of the ground, looking straight at the ridge);
  from the air a small coloured ring and a spark in the fold of the
  hills. It is small on purpose: something to find, not something
  shown. Arrival frame unchanged (thumbnail peak 7). Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/125-cascade-gardens-ring.jpg` (left before, right
  after: from 20 m up, and from the ground at the east edge).

## 126 · The Canal District glows from above (`89f33ae`)

- **Defect:** rise over the Canal District and its fourteen houses,
  all lamplight from the water, turned into fourteen blank lilac
  slabs: the same bare-roof look the Villa had before cycle 115.
- **Change:** `src/scenes/exteriorGrove.ts`: nine or ten of the
  fourteen roofs carry a lit roof light, oval over the houses with
  an oval front window and a four-pane square over those with
  casements; every third house stays dark so the row is not a
  pattern. Same warm glazing as the Villa's. No random numbers
  drawn, so the planting below is where it was.
- **Judged:** from the air the village now reads as lived in, two
  rows of warm lights along the dark water. Nothing shows from the
  water (arrival frame unchanged, thumbnail peak 6). Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/126-canal-roof-lights.jpg` (left before, right
  after: from 22 m and from 14 m).

## 127 · A meadow for the Bubble Causeway (`a429fc1`)

- **Defect:** every other green realm has grass in tufts; the Bubble
  Causeway's banks were smooth bare green from the edge of the river
  to the skyline, and a walker stands a metre from them the whole
  way.
- **Change:** `src/scenes/exteriorMist.ts`: 2,600 tufts on the banks,
  thickest beside the path and thinning up the slopes, laid on the
  land's own height function (the realm's `floor` only describes the
  river), and at one tuft in six a small pale flower the colour of
  the river. Two meshes, built last so the bubbles keep their places.
- **Judged:** modest and right: the bank beside the path now has a
  nap, and the flowers scatter up the dusk slopes like the first
  stars. Not busier; the bubbles still own the frame. Kept.
- **Thumbnail:** the flowers show in the arrival frame (peak 44), so
  `public/atlas/bubbles.webp` was refreshed from the new still.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/127-bubble-causeway-meadow.jpg` (left before,
  right after: the east bank, and the arrival view).

## 128 · Birds over the Valley of Spires (`32a44c2`)

- **Opportunity:** pillar 3, a living world. Nothing in the 34
  realms flew. The Valley's wide blue sky above the spires was the
  emptiest place for it.
- **Change:** `src/scenes/exteriorFalls.ts`: a `skein` of nine white
  birds in a loose V crosses high beyond the spires, west to east,
  in about 35 s, then the sky is empty for a minute. The first pass
  begins 24 s after arriving, so the opening picture is as it was.
  Slender two-panel wings beat out of step in the vertex shader; the
  V fades in and out at the ends of its path. Silent. One mesh, 108
  triangles, one tick.
- **Judged, three passes:** first the birds were fat darts overhead,
  out of an ordinary view; then slender but lost against the pale
  spires; last, higher and a little larger, in the blue just above
  the spire tips, where a walker looking down the valley sees them
  without looking up. They are small and far and gone again. Kept.
  The function takes any two points, so another realm could have its
  own; I left it at one.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; arrival
  thumbnail unchanged (peak 6). `at-time.mjs` takes stills at chosen
  world times.
- **Shots:** `shots/128-valley-skein.jpg` (38 s and 42 s after
  arriving).

## 129 · Two rings on the Terrace's apron (`50b0f4c`)

- **Defect:** the rest of item 12. Between the ovoid house and the
  tiled arch garden the Terrace's apron was eight metres of plain
  marble in the house's shadow, the one floor in the realm with
  nothing drawn on it.
- **Change:** `src/scenes/terrace.ts`: two fine coral inlays, 5 cm
  wide, concentric with the house wall and 2.3 m and 4.6 m out from
  it, sweep across the apron from kerb to kerb. They are the realm's
  own coral line (the bands on the house, the kerb from 119) and
  swell with Dream Resonance as those do.
- **Judged:** the first build was laid face down and showed nothing.
  Turned over, the lines give the dark floor a direction and tie
  house, apron and pool together as rings going out from the wall;
  from the air they complete the plan. Fine enough to stay quiet.
  Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms. The
  arrival view is inside the house and does not see the apron.
- **Shots:** `shots/129-terrace-apron-inlay.jpg` (left before, right
  after: looking east along the apron, and from its east end).

## 130 · Someone at the heart of the spiral (`a987a74`)

- **Opportunity:** the spiral of 122 was a drawing with no one in
  it, and nothing by which to tell its size.
- **Change:** `src/scenes/exteriorPark.ts`: one pale pilgrim stands
  at the centre of the spiral, at the end of the line it walked.
- **Judged:** from the air the figure gives the spiral its scale and
  a story without a word. From the route it is a small white shape
  far out in the sand with a few faint lines round it: reason enough
  to rise and look. The basin's other pilgrim, on the crest, still
  measures the dune. Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; arrival
  thumbnail unchanged (peak 7).
- **Shots:** `shots/130-spiral-pilgrim.jpg` (from 27 m up, from the
  route at eye height, and from 6 m up beside it).

## 131 · Birds going home past the sun at Vesper Falls (`a3cc08d`)

- **Opportunity:** Vesper Falls is the world's one sunset, a great
  low sun behind the citadel. Birds going home across it is the
  picture that sky was missing. (In 128 I said one realm was enough;
  this is the one other sky that asks for it, and I stop at two.)
- **Change:** `src/scenes/exteriorFalls.ts`: `skein` takes a tint,
  and Vesper Falls has its own, east to west past the sun, 21 s in
  every 112, first at 30 s.
- **Judged, three passes:** too far away they were behind nothing
  but invisible; as dark silhouettes they vanished on the disc
  itself (the glare swallows small dark shapes) and against the dark
  red sky either side. Lit gold by the sun they show the whole way:
  in the rays to its right, beside it, and over the black crags to
  its left. Kept that. They are drawn after the glare so the rays do
  not wash them out.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; both
  realms' arrival thumbnails unchanged (peaks 7 and 6).
- **Shots:** `shots/131-vesper-falls-skein.jpg` (39 s and 43 s after
  arriving).

## 132 · A free cursor finds the instruments again (`ab5c843`)

- **Defect (mine, from 123):** with the pointer unlocked (after Esc,
  or in a browser that refuses pointer lock) the HUD still withdrew
  after 30 s, and then the only way back was the H key: a visitor
  with a cursor in hand and no buttons to press it on.
- **Change:** `src/main.ts`: when the pointer is not locked, carrying
  the bare cursor into the top or bottom seventh of the screen, where
  the instruments were, brings them back, and they stay while it
  rests there. Moving about the middle of the picture does not, and
  nor does dragging to look, so the HUD still goes for anyone
  playing.
- **Verified:** in the real app: unlocked, withdrawn with its line
  at 32 s, unchanged by movement mid-screen, back on reaching the
  top edge; no errors. The locked-pointer run of 123 repeats as
  before. tsc 0 errors, build clean with no chunk over 500 kB, Crown
  check 35/35, 0 silent quanta, 0 non-finite samples, 0 console, page
  or HTTP errors.

## 133 · The Skymall's rear gallery stands on piers (`66ca399`)

- **Defect:** turn round at the very first spot in the game and the
  rear gallery, over the three gates behind you, stood on four bare
  grey drums: plain untextured cylinders, in a hall whose every other
  support is a fluted travertine pier with a brass capital and an
  uplight. It was the least finished thing a new visitor could see
  in their first ten seconds.
- **Change:** `src/scenes/mallCrown.ts`, `src/scenes/interiorMall.ts`:
  the four drums are four more of the hall's own piers (same kit,
  7.5 % taller to meet the rear gallery's soffit), each with its
  capital and its amber uplight on the face toward the hall.
  Collision unchanged.
- **Judged:** the back wall now belongs to the room. Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; arrival
  thumbnail unchanged (peak 7); the Skymall is sealed from all 690
  audited views.
- **Shots:** `shots/133-skymall-rear-piers.jpg` (left before, right
  after: close to the rear gates, and turning round at the start).

## 134 · The Spore Metropolis's canopy stands on stalks (`10b39b6`)

- **Defect:** found by searching every scene for tall bare cylinders
  after 133. The Spore Metropolis's arrival canopy, the ring with the
  ember oculus that a visitor steps out under, stood on four plain
  tapered tubes 8.6 m tall.
- **Change:** `src/scenes/exteriorMist.ts`: each post is turned on
  the lathe as a stalk: a swollen foot, a slender waist, and a
  trumpet that opens into the canopy, with one thin ember collar
  where it flares, the colour of the oculus rim. Collision widened to
  the new foot.
- **Judged:** they now belong to a city of spores, and the collar
  ties post to oculus. Kept. The only other such cylinders in the
  game are the Bathers' tiered trees, which are a designed form.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; arrival
  thumbnail unchanged (peak 6).
- **Shots:** `shots/134-spore-canopy-stalks.jpg` (left before, right
  after: from beside the path, and looking back at the gate).

## 135 · Gills under the cap (`e891d64`)

- **Defect:** with the posts turned into stalks (134), the canopy
  they carry was still a flat dark washer with an ember hole: look
  up on arriving in the Spore Metropolis and there was nothing on
  it.
- **Change:** `src/scenes/exteriorMist.ts`: the underside has gills:
  72 fine ribs running from the oculus to the rim, every other one
  starting further out, faintly lit by the ember ring. One merged
  mesh.
- **Judged, three passes:** first too red, like rays of light;
  toned down they read as ribs. Then they bit notches out of the
  stalks' trumpets where the two met; the ribs now stop short of
  each trumpet. Stalks, collars, gills and oculus are one mushroom
  now, which is what a gate into a city of spores should be. Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; arrival
  thumbnail unchanged (peak 6).
- **Shots:** `shots/135-spore-canopy-gills.jpg` (left before, right
  after: looking down the path from the gate, and up from under the
  cap).

## 136 · An astrolabe on the observatory's ceiling (`e9cfcc5`)

- **Defect:** look up on arriving in the Penthouse Observatory and
  between the brass wheels the ceiling was six metres of flat black:
  in an observatory, the one surface that should say what the room
  is for.
- **Change:** `src/scenes/apex.ts`: the dark band is the plate of an
  astrolabe. Twenty-four fine brass hour lines run out from the
  inner wheel, alternately long and short; the ecliptic is one thin
  glowing circle set off-centre so that it touches both wheels; and
  46 small fixed stars are scattered over the plate, a few of them
  larger. One strip mesh, one torus, one instanced mesh; no random
  numbers drawn.
- **Judged:** fine enough to read as engraving, and it gives the
  great dark disc a subject while the oculus keeps the real stars.
  Kept.
- **Thumbnail:** the plate shows along the top of the arrival frame
  (peak 74), so `public/atlas/apex.webp` was refreshed from the new
  still, which I looked at: the room below is unchanged.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/136-apex-astrolabe-ceiling.jpg` (left before,
  right after: looking up from the arrival landing, and from the
  floor by the west glazing).

## 137 · Lamps along the Arcade's aisle soffits (`e43da13`)

- **Defect:** the upward audit's largest remaining count (32 flat
  views): over each side aisle of the Arcade the gallery soffit was
  one bare terracotta plane, 5 m wide and 26 m long, under the most
  coloured vault in the game.
- **Change:** `src/scenes/interiorMall.ts`: a shallow beam with a
  brass fillet runs from every column to the wall, and between the
  beams one small warm lamp is let into the plaster: six bays a side.
- **Judged:** the beams are nearly lost in the dusk under the
  gallery; the lamps are what shows, a line of small lights receding
  down each aisle that gives the soffit depth and a rhythm with the
  columns. A small gain, but a clear one from the aisles. Kept.
- **Thumbnail:** two of the lamps show in the arrival frame (peak
  32); `public/atlas/arcade.webp` refreshed again.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/137-arcade-soffit-lamps.jpg` (left before, right
  after: down the east aisle, and looking up beside a plant).

## 138 · A crescent of moonflowers at the Villa (`85494f9`)

- **Opportunity:** the Moonrise Villa's east lawn was plain turf
  from the path to the pines, and from levitation height the realm
  had nothing that answered being seen from above.
- **Change:** `src/scenes/exteriorGrove.ts`: 430 moonflowers on the
  east lawn, planted in the shape of the crescent that hangs over
  the house. Each is a stem and five pointed, cupped petals, violet
  at the throat and pale at the tips. Two merged meshes; positions
  come from a hash, so no random numbers are drawn and nothing else
  in the scene moved.
- **Judged, three passes:** first near-white, which glared on the
  dark lawn, then toned to moonlit lilac; first as filled pentagons,
  which from a metre away were paper discs, then as separate pointed
  petals, which read as flowers at your feet. From the path it is a
  drift of pale blooms that one might take for chance; from above it
  is the moon. Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; arrival
  thumbnail unchanged (peak 6: the crescent lies out of the arrival
  frame, to the right).
- **Shots:** `shots/138-villa-moonflower-crescent.jpg` (left before,
  right after: from the gate end of the path, and from 14 m up),
  `shots/138-villa-moonflowers-close.jpg`.

## 139 · The moon's phases at the head of the Rotunda's stair (`b14ad20`)

- **Defect:** looking back from the top of the Lunar Rotunda's grand
  stair, half the frame was the landing itself: a bare lilac slab
  five metres square, the plainest floor in the room at the one
  place the stair exists to take you.
- **Change:** `src/scenes/interiorPrivate.ts`: a dark terrazzo disc
  ringed in brass is inlaid in the landing, and round it the eight
  phases of the moon in pale stone, each in a fine brass ring: new at
  the stairhead, full before the gate. A faint moonlit pool sits at
  the centre. (One import added: `mergeGeometries`.)
- **Judged:** the first pass glowed hard enough to bloom; toned to
  pale stone the phases read as inlay. The dark disc also mirrors
  the gate's picture, which the lilac plaster never did. The landing
  is a place now, and it says whose room this is. Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; arrival
  thumbnail unchanged (peak 6).
- **Shots:** `shots/139-rotunda-landing-moon-phases.jpg` (left
  before, right after: arriving at the stairhead, and looking back
  from the gate).

## 140 · Turf over the Bubble Causeway's arch (`c8decd5`)

- **Defect:** noted at cycle 127 and left: levitate over the Bubble
  Causeway and the great arch is a flat maroon slab with a bare dark
  dome at either end, three crude shapes sitting on green hills.
- **Change:** `src/scenes/exteriorMist.ts`: a saddle of turf lies
  along the crown of the arch, narrowing and fraying where it gives
  out on the flanks, and each rock shoulder has a green cap, so from
  above the two hills are joined by a land bridge.
- **Judged, three passes:** the first saddle was wound face-down and
  did not show; the second dipped into the stone and came out striped
  like a melon; lifted clear it is one green back. From the path the
  arch is the same dark frame as before; only the tops of the two
  shoulders now show green at the corners of the arrival frame. Kept.
- **Thumbnail:** those corners changed (peak 46), so
  `public/atlas/bubbles.webp` was refreshed from the new still, which
  I looked at.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/140-bubbles-turfed-arch.jpg` (left before, right
  after: from 24 m over the path, and from above the arch).

## 141 · The Violet Rift is a cleft in a high moor (`a77602e`)

- **Defect:** levitate in the Violet Rift and the canyon's walls
  turned out to stand on nothing: past the outermost crags there was
  only flat blue sky down to where the ground should be, so the whole
  gorge read as a model floating in a void.
- **Change:** `src/scenes/exteriorPark.ts`: a dark moor now lies
  behind the walls on both sides, level with their shoulders and
  rolling off into the violet haze, with a wavering lip where it
  breaks into the cleft. One 230 m terrain sheet, low under the
  canyon itself so nothing inside it changes.
- **Judged:** the six ground views I compared are identical before
  and after (the crags already hid everything below their tops). From
  above the Rift is now what its name says: a split in the land, with
  the lit river at the bottom of it. Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; arrival
  thumbnail unchanged (peak 7).
- **Shots:** `shots/141-rift-high-moor.jpg` (left before, right
  after: from 18 m up over the river, and from the levitation
  ceiling over the far gate).

## 142 · Dusk upland behind Vesper Falls (`d3b3dcf`)

- **Defect:** after the Rift I looked outward from the levitation
  ceiling in the sixteen other open-air realms. Fourteen have land,
  cloud, city or deliberate space to the horizon. Vesper Falls did
  not: its cliffs were an island in flat orange with no horizon at
  all.
- **Change:** `src/scenes/exteriorFalls.ts`: dusk upland runs away
  behind the cliffs on both sides, plum against the orange sky, with
  far ridges for a horizon; the valley floor carries on dark before
  and beyond the city. One terrain sheet, low under the citadel
  itself.
- **Judged:** arrival and the look back from the falls are identical
  before and after. From above there is now a horizon for the sun to
  be setting behind, and the lit river reads as the one bright thing
  in a darkening country. Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms; arrival
  thumbnail unchanged (peak 7).
- **Shots:** `shots/142-vesper-dusk-upland.jpg` (left before, right
  after: looking back over the arrival gate, and toward the sun over
  the city, both from the levitation ceiling).

## 143 · On a phone the thumb-stick withdraws too (`5921222`)

- **Defect:** I had only read the touch path of the HUD withdrawal
  (123), never run it. Run in a phone-sized touch browser it works as
  written: header and footer gone at 30 s, the reminder reads "touch
  the sky to wake them", a tap mid-screen does nothing and a tap at
  the top brings everything back. But the thumb-stick's ring and
  knob stayed on the picture throughout, which is not "the HUD must
  absolutely disappear".
- **Change:** `src/style.css`, `src/main.ts`: while the HUD is
  withdrawn the thumb-stick fades out with it. It keeps its place
  and still answers a thumb; it shows itself for as long as it is
  held and fades again on release. Recalling the HUD brings it back
  for good.
- **Tested (touch emulation, 844 × 390):** stick opacity 1 at 27 s,
  0 at 36 s with the reminder up, 1 while held (and the walker moved),
  0 again 3 s after release; no errors. Still not tried on a real
  phone.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/143-touch-stick-withdraws.jpg` (left: withdrawn
  at 36 s; right: the stick showing while held).

## 144 · The two moons answer Dream Resonance (`ec97632`)

- **Opportunity:** the moon-phase dial (139) and the moonflower
  crescent (138) were still things: the rooms round them brighten to
  Dream Resonance (`E`) and they did not.
- **Change:** `src/scenes/interiorPrivate.ts`: the dial's phases
  fill with light while the note lasts (`resonance.swell`).
  `src/scenes/exteriorGrove.ts`: the crescent's petals brighten with
  the lawn's fireflies.
- **Judged:** at the note's peak the phases glow like lit glass and
  the crescent throws a soft halo on the grass; both settle back
  over six seconds. Small, and of a piece with how every other realm
  answers. Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms. Arrival
  frames untouched (neither is in one, and both rest at their old
  brightness).
- **Shots:** `shots/144-moons-answer-resonance.jpg` (left at rest,
  right at the note's peak).

## 145 · Night windows round the Skymall's upper level (`d7a1c97`)

- **Defect:** walk the Skymall's upper galleries and the outer wall
  is 27 blind arches filled with flat dark plum: nine on each long
  side, between and behind the vitrines, and nine across the two end
  walls, where they are all there is to look at.
- **Change:** `src/materials/crown.ts`: `starGlass` takes a facing
  (`up`, as before, or `x` / `z` for a pane in a wall), so the stars
  lie behind a wall pane along the wall's own axis and the sky pales
  a little toward the sill. `src/scenes/interiorMall.ts`: all 27
  blind arches are glazed with it. The ceiling panes are unchanged.
- **Judged:** the upper level is now ringed with windows onto the
  same firmament the ceiling shows, the stars slide behind the frames
  as you walk, and the end galleries have a reason to be walked to.
  It is also the first thing in the Skymall that says the mall is in
  the sky. From the floor the windows are small and far; the arrival
  frame barely moves (thumbnail peak 12, within tolerance). Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/145-skymall-night-windows.jpg` (left before,
  right after: along the south end gallery, and up from the nave
  floor).

## 146 · Tracery in the Red Basilica's windows (`7d7ae89`)

- **Defect:** the Basilica's thirteen aisle windows were plain slabs
  of salmon light, 3.8 m wide and nearly 11 m tall. Between the
  carved columns and the ribbed vault they were the one thing in the
  room with nothing on it, and one of them is in the arrival frame.
- **Change:** `src/scenes/interiorCeremony.ts`: each window has dark
  tracery standing just proud of the glass: a frame, two lancets, a
  rose with four small spokes over them and a transom. All thirteen
  are one merged mesh, so the room gains a single draw call.
- **Judged:** the leads are fine, which suits glass this tall; from
  the nave they turn the slabs into windows, and close to they give
  the eye something to climb. The light itself is unchanged. Kept.
- **Thumbnail:** the arrival frame's left window now shows its
  tracery (peak 62), so `public/atlas/cathedral.webp` was refreshed
  from the new still, which I looked at.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/146-basilica-window-tracery.jpg` (left before,
  right after: under a window in the south aisle, and down the nave
  from beside a column).

## 147 · A moon window in the Rotunda's undercroft (`a01cad1`)

- **Defect:** under the landing of the Lunar Rotunda's stair an arch
  invites you in, and inside was a bare violet wall five metres wide
  and the underside of a slab: a dead end with nothing at the end
  of it.
- **Change:** `src/scenes/interiorPrivate.ts`: low in that wall is a
  small round moon window, frosted and pale gold in two brass rings,
  with a faint pool of its light on the floor, and one robed figure
  stands before it. The lens is the same frosted glass as the three
  oculi beside it, so it answers Dream Resonance as they do.
- **Judged:** first pass the lens sat inside the wall and only its
  ring showed; brought forward it glows. Seen through the arch from
  the floor the figure's head is haloed by the window, which is the
  picture I would have composed on purpose; from the arrival spot it
  is a small light under the stair that asks to be walked to. Kept.
- **Thumbnail:** that small light is in the arrival frame (peak 136
  over a very small area), so `public/atlas/lobby.webp` was refreshed
  from the new still, which I looked at.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/147-rotunda-undercroft-moon.jpg` (left before,
  right after: through the arch, and from inside the undercroft).

## 148 · Evapopark's beds are planted (`015f49f`)

- **Defect:** the code calls them "broad geometric planting beds",
  and that is all they were: six flat discs of dark lawn inside a
  brass kerb and a ring of bulbs, up to 14 m across. The coaster
  circles the largest one and the west walk runs along it, so a rider
  spends half the ride looking down at a blank green plate.
- **Change:** `src/scenes/exteriorPark.ts`: each bed is a parterre:
  a clipped hedge ring, a band of night-blooming flowers inside it
  (coral, one in three gold) and a topiary cone at the centre with a
  small lamp at its tip. Hedge, cone and lamp are scaled to the bed;
  the flowers of all six are two merged meshes, placed by a hash so
  the scene's random layout is untouched.
- **Judged:** from the walk it is a garden bed; from the coaster and
  from above the rings read as design, which is what the kerb and
  bulbs were already promising. The arrival frame is unchanged
  (thumbnail peak 8). Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/148-evapopark-parterres.jpg` (left before, right
  after: from the west walk, and from coaster height).

## 149 · The Apex astrolabe turns (`5fcab40`)

- **Opportunity:** the astrolabe drawn on the observatory ceiling in
  cycle 136 was a still engraving, and it was the one part of the
  room that did not answer Dream Resonance.
- **Change:** `src/scenes/apex.ts`: the ecliptic circle wheels about
  the pole once in four minutes, still touching both brass wheels as
  it goes. A small amber sun and a quicker, paler moon ride it. The
  46 fixed stars swell with resonance.
- **Judged:** slow enough that you do not see it move, only that it
  has moved when you look up again; the sun is a warm bead crossing
  the dark of the plate. No new clutter at eye level. Kept.
- **Thumbnail:** the moon bead sits in the top of the arrival frame
  (peak 74 over a few pixels); `public/atlas/apex.webp` refreshed
  from the new still, which I looked at.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/149-apex-astrolabe-turns.jpg` (left: two minutes
  in, the sun at lower left of the plate; right: the stars under
  resonance).

## 150 · Shell niches in the Silver Pools' entry wall (`a0fa159`)

- **Defect:** turn round in the Silver Pools and the wall you came in
  by was thirty metres of bare maroon under its mosaic frieze, with
  only the door arches to break it. Every other wall of the room is
  worked.
- **Change:** `src/scenes/pools.ts`: the wall is now cut for four of
  the spa's own shell niches (the kit already used beside the silver
  curtain), three to the right of the doors and one at the far left,
  each with its urn, their heads just under the frieze.
- **Judged:** the look-back now has a rhythm that matches the rest
  of the hall and the niches mirror in the wet floor. The arrival
  frame is unchanged (thumbnail peak 6). Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/150-silver-pools-entry-niches.jpg` (left before,
  right after: close to the wall, and looking back across the pool).

## 151 · A rose window over the Red Basilica's door (`98aed5a`)

- **Defect:** walk the nave of the Red Basilica, turn round at the
  altar, and the wall over the door was thirteen metres of bare dark
  red between the columns. A basilica keeps its rose there.
- **Change:** `src/scenes/interiorCeremony.ts`: a rose window 5.6 m
  across, centred 9.3 m up: a violet eye, twelve petals of amber and
  rose, an outer ring of crimson and gold, held in dark tracery of
  three rings, twelve spokes and twelve foils (merged into the same
  mesh as the aisle tracery of cycle 146), inside a stone surround.
  A soft pool of its colour lies on the carpet below, and the glass
  brightens with Dream Resonance.
- **Judged:** it is the one cool note (the violet eye) on a wall of
  reds, and it rhymes with the violet apse at the other end. From
  the altar it is small and jewel-like through the haze; from under
  it, and from levitation, it fills the view. The arrival frame
  looks the other way and is unchanged (thumbnail peak 6). Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/151-basilica-rose-window.jpg` (left before, right
  after: from the nave floor, and levitating level with it).

## 152 · The Bathers' entry wall joins the hall (`9e38a4e`)

- **Defect:** the same fault as the Silver Pools, one realm earlier:
  the wall behind you in the Bathers was a bare plum slab with a
  door in it, while the side walls and the far wall carry pilasters,
  shell niches and the turquoise-and-gold frieze.
- **Change:** `src/scenes/pools.ts`: six travertine pilasters, the
  frieze carried across at the height of the side walls so the band
  now runs round three sides of the hall, and a shell niche with its
  urn either side of the door.
- **Judged:** looking back down the pool the door now sits in a
  composed wall and the frieze meets at the corners. The arrival
  frame is unchanged (thumbnail peak 7). Kept.
- **Verified:** tsc 0 errors, build clean with no chunk over 500 kB,
  Crown check 35/35, 0 silent quanta, 0 non-finite samples, 0 console,
  page or HTTP errors, worst median 16.7 ms, 95th 16.8 ms.
- **Shots:** `shots/152-bathers-entry-wall.jpg` (left before, right
  after: down the pool, and from the poolside).
