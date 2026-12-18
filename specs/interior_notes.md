# Interior production notes

The frame numbers refer to the first cut sheet, with the corresponding extracted 4K JPGs in analysis/frames. I used the larger frames to distinguish the reflected light from the lamps themselves, and to trace which parts of each silhouette need to persist during a walk.

## The two galleries

* **Skymall, frames 54 and 59.** Recess the upper galleries behind a run of tall, hollow, round-headed arches above an uninterrupted orange cornice. Keep the end-on view symmetrical, with a large, very dark ceiling, small pins of light, almost black interiors below the balcony and a floor bright enough to reflect the procession of skylights. The overhead irises have three distinct rings of light, with irregular blue-violet hanging glass and a smaller central diffuser. Repeat orange ellipses down the floor, leave a clear center aisle, pot large green fans between alternate shop windows. Use stair/escalator runs along the edges of the well to reach a continuous balcony overlooking the lower shops. Both ends of the deck need strong visual destinations.
* **Rainbow arcade, frames 57 and 58.** Bend the luminous grid into a barrel vault with a dark frame, visible glass dividers, and overlapping broad bands of red, gold, green, lavender. Lift the far end to a terraced landing. Line the undercroft with lit arched recesses, slim columns and a red-orange floor border. Continue into the dark pendant-lit gallery with narrow beams of pale light.

## The ceremonial wing

* **Procession, 4 and 38.** Lower the ceiling to a tube of concentric, thick arches with an alternating red and pale mosaic. Darken the next stretch to a near-black series of voids behind lit ivory portals. Travelers meet at the edges of the checkerboard, leaving the central yellow discs clear. Cast long, angled shadows behind the figures.
* **Curtains, 3 and 56.** Pleat the apricot curtains, gathering them at the rail and spreading the fabric below. Alternate them with saturated spherical pendants. Punch luminous discs into the darker walls opposite the curtains and carry their color across the glossy floor in bands. Set pale nested arches against a starry ceiling.
* **Scarlet nave, 60 and 69.** Model the repeated recessed nave and the narrow elevated fluted piers. Preserve the sidelight, streaks of red on the carpet and deep blue apse with its small, distant red sun. Put the tallest portal beneath that light.
* **Fountain and organ, 39 and 40.** Shape a circular hall of lancets with a dark star oculus and a many-stranded illuminated fountain on a round altar. Repeat the violet-to-coral hue ramp up the strands. Place the console near the pink traceried windows and allow a visitor to circle the instrument.
* **Wardrobe, 32 and 33.** Two long rails with a repeating rhythm of hangers above sleeves and varied hemlines. Alternate clothing colors from muted tea rose to cadmium, blue and spring green. Warm ceiling border, dim fluorescent diffuser panels, moonlit desert at the far end. Pivot from full racks into a gathering of empty mannequins.

## The residential wing

* **Stair lobby, 41, 42, 47, 52 and 65.** An intimate room around a dark, circular reflecting pool with contrasting tiles. A sculptural ascending stair hugs the far edge. The ceiling has milky pale blue lens lights, the outer walls mix large archways and circular openings around potted topiary and orange spheres.
* **Moon suite, 64 and 66.** Preserve the intimate, nearly empty brown room. Narrow cream drapes surround the gridded arch window. Warm globe sconces wash the walls but the dominant source is the lavender shaft of light hitting the floor. A second curtain assembly opens onto a cool mountain moonrise with silent robed attendants.

## Walkability and framing

A continuous aisle must reach the far threshold in every hall. Keep collision volumes away from the face of each exit, and block upper-deck edges and stair sides independently of ground paths. The atlas camera starts looking along the axis. Give the drift path an off-axis detour around each central ornament so the three-dimensional relief of the light, geometry and inhabitants can be read in parallax.

## Scale and thresholds

| id | Intended visual anchor | Walkable route |
|---|---|---|
| mall | #59 azure shaft, #54 orange islands, 12 m void, 5.2 m galleries, ~70 m axis | Central throughway cloud to arcade, side access to gallery and pool, an elevated branch to forest |
| arcade | #57 10 m canopy | Central terraced approach mall to lobby and side curtain exit |
| lobby | #42 green lens lights and #47 warm stair treads | Circumnavigate basin from arcade, ascend toward suite or drift out to villa |
| suite | #64 blue lattice light on walnut | Leave the window unobstructed, with lobby behind and wardrobe to one side |
| wardrobe | #32 close rails lengthening the short room | Pass the hanging rail into #33a mannequin gallery, with #33b framed in the distance and a lateral exit |
| procession | #38 yellow disc rhythm | Walk under ribs from wardrobe to curtain or branch into gallery |
| curtain | #56 peach folds against black | Walk the star vault from procession to organ past a side portal to arcade |
| organ | #40 tall, narrow emission taper in a circular void | Process around central illuminated fountain from curtain toward cathedral |
| cathedral | #60 heavy red drape rhythm | Direct line from organ to ritual with temple at transept |

The extracted highlights in analysis/colors.json run around #aacff6 for the main atrium, #d7fbc3 for the spectrum roof, #95a8f0 for the deeper lobby, #b5abef for the suite, #95a1e8 for the garment aisle, #cbc8e1 for the white arcade, #d1e383 for the drapery, #c2eaea for the fountain and #e08772 for the scarlet nave. Use the high end of each color in emissive details and retain substantial shadow intervals.

## Verification

The first reference views are in `analysis/qa/one/`. Subsequent indoor passes are in `analysis/qa/indoors/` and `analysis/qa/indoors2/`. Chrome rendered all nine rooms through the project engine at 960 × 540. The first pass localized the light and reduced the broad pink cast on the marble, exposed the stair treads, opened the organ sightline, moved the chapel path clear of topiary and rebuilt both faces of the solarium. The second pass added upper-level window displays, formed the curved brackets under the Skymall balcony, filled out the clothing gallery around the source portrait, and refined shafts, moons and projected shadows. The portrait uses a perspective-corrected crop of frame 33b, stored as `src/scenes/interior-portrait.jpg`.

An in-browser flood fill sampled the interior walk volumes every third of a metre, using the active eye height to distinguish the two levels. Every published gate was reachable. No accepted step required a change of more than 46 cm in floor height. All 501 test points per camera spline cleared the collision volumes. The Skymall runs on two inclined, walkable flights with moving highlights along the rails. Its steps do not convey the player automatically. The source's cuts between different buildings become continuous walkable rooms, so the exact sequence and spacing of props changes.
