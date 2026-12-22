# Stream MB: nine objects of the pulse, made the way the car was

`blender/` holds everything: `kit.py` (solids out of numpy, with their true normals and flat charts), `xpbd.py` (a small cloth
solver), `mats.py` (what things are made of, worked out for every texel in the board, clay or cloth it was cut from) and one file
for each thing. The cloths are hung first: `python <thing>_cloth.py` writes the `.npy` files beside it.

    export BOX=user@host WORK=<folder> PY=<python with numpy, scipy, pillow, mapbox_earcut>
    ./go.sh <thing> geo          # shapes only, no box needed
    ./go.sh bake <thing> ...     # packs, bakes occlusion and edges on the box (one Blender at a time, services given back), paints, writes
    ./go.sh <thing> paint        # paints and writes again from the last bake (work/)

`serve.mjs` (port 6202), `view.html`, `shoot.mjs`, `compare.sh`, `sheet.sh`, `game.mjs`: how they were looked at. `m/` wants the
sky of `../O` (`sky.hdr`) only without `env=room`.
