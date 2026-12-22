# Silver Cord · real things from below

Every model and texture in this folder is CC0 (public domain). Credit is given anyway.
File prefixes: `room-*`, `lamp-*`, `ghost-*` belong to the room below, the lamp and the ghost pass; the ordinary
objects of the pulse are added by their own section below.

## The room below and the lamp (`room-below.glb`, `lamp-desk.glb`)

Modelled for this game, from nothing: no bought, downloaded or generated mesh is in them. The boards, the desk, the chair
and the cardigan on it, the laptop, the mug, the papers, the window, its blind and the door follow reference pictures made
for this game with an image model (codex image tool). Built in Blender 5.3 by script (`analysis/qa/cord/r25/MC/tools/`),
every surface painted by script and baked to its own pictures on the GPU. See *Pictures under the new surfaces* below.

## The ordinary things of the pulse (`leak-*`)

One file per room, in the frame of the primitive builder it stands in for (src/cord/leaks/*.ts), loaded only in that room
(src/cord/leaks/real.ts). All that come through in the game are modelled for it and described below. The three here are not
seen (their rooms let no thing through, src/cord/script.ts); they were composed in Blender 5.3 from these sources, decimated, their textures re-encoded as WebP; steps and what else the
sources lack are modelled from the textures below (also CC0).

| Files | Source | Author | Licence |
| --- | --- | --- | --- |
| leak-reservoir.glb | Poly Haven model [garden_sprinkler_01](https://polyhaven.com/a/garden_sprinkler_01) (Garden Sprinkler 01) | Amal Kumar | CC0 |
| leak-spores.glb | Poly Haven model [rubber_boots](https://polyhaven.com/a/rubber_boots) (Rubber Boots) | L | CC0 |
| leak-spores.glb | Poly Haven texture [dark_wood](https://polyhaven.com/a/dark_wood) (Dark Wood) | Dario Barresi, Dimitrios Savva, Rico Cilliers | CC0 |
| leak-spores.glb | Poly Haven texture [dirty_carpet](https://polyhaven.com/a/dirty_carpet) (Dirty Carpet) | Rohit Seervi | CC0 |
| leak-bubbles.glb | Poly Haven texture [kitchen_wood](https://polyhaven.com/a/kitchen_wood) (Kitchen Wood) | Rob Tuytel | CC0 |
| leak-spores.glb | Poly Haven texture [white_planks_clean](https://polyhaven.com/a/white_planks_clean) (White Planks Clean) | Rob Tuytel | CC0 |
| leak-bubbles.glb | [Dish Drying Rack](https://mint.gg/free-3d-models/dish-drying-rack) (mint.gg, generated mesh) | Mint | CC0 1.0 ([proof](https://mint.gg/free-3d-models/dish-drying-rack#license)) |
| leak-bubbles.glb | [Stainless Steel Kitchen Sink](https://mint.gg/free-3d-models/stainless-steel-kitchen-sink) (mint.gg, generated mesh) | Mint | CC0 1.0 ([proof](https://mint.gg/free-3d-models/stainless-steel-kitchen-sink#license)) |

## The car (`leak-gallery.glb`)

Modelled for this game, from nothing: no bought, downloaded or generated mesh is in it. The design is an invented small
hatchback of the late 1970s, after reference pictures made for this game with an image model (codex image tool). It is
built in Blender 5.3 by script (`analysis/qa/cord/r25/O/blender/`): the panels are pressed onto one mathematical body and
carry its true normals, with real shut lines, rolled edges, glass, lamps, wheels and a whole interior; about 118k
triangles in 29 meshes, its largest pictures 2k. Occlusion is baked on the GPU; the enamel, the tweed, the wet, the lenses, the tyres, the dials and
the plate are drawn by script (`textures.py`, `paint.py`). The plate's characters are nobody's.

One picture in it is not our own: the grain of the vinyl is the normal map of Poly Haven's
[brown_leather](https://polyhaven.com/a/brown_leather) (Rob Tuytel, CC0). The sky used for the preview renders (Poly
Haven, CC0) is not shipped. Its wipers are moved by `src/cord/leaks/wipers.ts`.

## Ten things made as the car was (`leak-citadel`, `-gorge`, `-canal`, `-forest`, `-valley`, `-pyramids`, `-pool`, `-sanctum`, `-mall`, `-emerge`)

Modelled for this game, from nothing: no bought, downloaded or generated mesh, and no photograph or texture of anybody
else's, is in them. Each follows reference pictures made for this game with an image model (codex image tool). The shapes
are built in Blender 5.3 by script (`analysis/qa/cord/r25/MA/things/`, with the tools in `forge/`) at true size: tubes,
castings, cloth, sawn timber, kerbstones, every piece with its own unfolded charts. Occlusion is baked on the GPU. The
surfaces (enamel and its chips, chrome, galvanising, concrete, asphalt, wood, wool, nylon, rubber, the bus on its flag, the
notes on the music stand, which are nobody's tune) are worked out by script from where each dot lies on the thing
(`coats/`). 37k to 104k triangles, 2 to 4 meshes, pictures up to 2k as WebP. The sky used for the preview renders (Poly
Haven, CC0) is not shipped.

## The breakfast table, the kitchen, the birthday, the telephone, the pew, the wedding chairs, the coats, the bench, the shoes

`leak-terrace.glb`, `leak-procession.glb`, `leak-temple.glb`, `leak-masks.glb`, `leak-organ.glb`, `leak-cathedral.glb`,
`leak-wardrobe.glb`, `leak-arcade.glb` and `shoes.glb` (the pair under the bare hanger, `src/cord/rail.ts`) are made for this
game from nothing: no bought, downloaded or generated mesh and no picture but our own is in them. They follow reference pictures
made for this game with an image model (codex image tool). The solids are written out by script with their true normals; the
cloth (tea towel, sash, coats, hoods, scarf) is hung by a small solver of our own; occlusion and edge wear are baked on the GPU in
Blender 5.3; the wood, paint, glaze, iron, cloth and the rest are worked out by script for every texel in the board, the clay
or the cloth it was cut from (`analysis/qa/cord/r25/MB/blender/`). The figures on the telephone's dial are drawn with a system
typeface; no font file is embedded. Colour and normals up to 2k, WebP.

## The clock, the case, the trolley, the bed, the aeroplane seats and the driver's place

`leak-suite.glb`, `leak-villa.glb`, `leak-lobby.glb`, `leak-curtain.glb`, `leak-cloud.glb` and `leak-spires.glb` are
modelled for this game the same way (`analysis/qa/cord/r25/MC/tools/blender/`), after reference pictures made for it with
an image model (codex image tool): no bought, downloaded or generated mesh is in them. The dashboard, dials, screen,
wheel, mirror and wipers of the driver's place are the car's own (`leak-gallery.glb`, above), with its wet glass.

### Pictures under the new surfaces

Woods, leathers and cloths begin from Poly Haven textures, brought to their colours, worn and dirtied by script; the moquette,
the ticking, the knitting and everything else is drawn by script. All CC0:

| Files | Poly Haven texture | Author | Licence |
| --- | --- | --- | --- |
| room-below.glb, leak-curtain.glb | [walnut_veneer](https://polyhaven.com/a/walnut_veneer) (Walnut Veneer) | Jenelle van Heerden | CC0 |
| room-below.glb | [teak_veneer](https://polyhaven.com/a/teak_veneer) (Teak Veneer) | Jenelle van Heerden | CC0 |
| leak-lobby.glb | [oak_veneer_01](https://polyhaven.com/a/oak_veneer_01) (Oak Veneer 01) | Jenelle van Heerden | CC0 |
| leak-lobby.glb | [wood_table_worn](https://polyhaven.com/a/wood_table_worn) (Wood Table Worn) | Dimitrios Savva, Rico Cilliers | CC0 |
| room-below.glb, leak-curtain.glb, leak-cloud.glb | [rough_linen](https://polyhaven.com/a/rough_linen) (Rough Linen) | colormass, Rico Cilliers | CC0 |
| leak-villa.glb, leak-lobby.glb, leak-cloud.glb, leak-spires.glb | [brown_leather](https://polyhaven.com/a/brown_leather) (Brown Leather) | Rob Tuytel | CC0 |

## The small one

`small-one.glb` is built for this game. Its shape comes from a mesh generated with Hunyuan3D-2.1 (image-to-3D) from a
reference picture that was itself generated with an image model (codex image tool) after our concept art. That ~2M-face
shell was not shipped: in Blender 5.3 it was read with rays and rebuilt as clean grids (the robe from its axis, the
hood's lace and lining from a point in its pocket, about 76k triangles in all); the lace shawl is a Blender cloth
simulation over that robe, and the star clasp is modelled. Its textures were generated with an image model (codex
image tool) after crops of the concept and processed by script into PBR sets: gold-thread constellation embroidery on
indigo-violet velvet (albedo, metal/roughness, normal, emissive star cores), a gold web-and-flower lace and its
scalloped border (alpha cut from the picture, metal/roughness, normal, glints), re-encoded as WebP at 2k. The sunset
sky used for the preview renders (Poly Haven, CC0) is not shipped. No other third-party assets.

The small one's base mesh was made with Tencent Hunyuan3D-2.1, whose licence (Tencent Hunyuan 3D 2.1 Community
License) does not apply in, and so excludes, the European Union, the United Kingdom and South Korea.
