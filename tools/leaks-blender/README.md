# Leak objects in Blender

These scripts make the photoreal objects that seep through on a pulse: `public/models/cord/leak-<room>.glb`, loaded by
`src/cord/leaks/real.ts`. Each `scenes/<room>.py` builds one room's object from Poly Haven models and textures plus a
few other CC0 models (see `public/models/cord/CREDITS.md`). It works in three.js coordinates in the local frame of the
primitive builder in `src/cord/leaks/*.ts`, and keeps inside that builder's box (`boxes.json`).

    blender -b --factory-startup -t 4 --python run.py -- <room>     # writes out/leak-<room>.glb and out/prev-<room>.png

`lib.py` and `run.py` expect to sit in `~/dev/silver-cord-assets/leaks/`. Poly Haven files are downloaded into `cache/`.
The non-Poly-Haven models are expected under `cc0/<dir>/`; their sources are listed in CREDITS.md.

`citadel.py` and `gallery.py` are left out of this folder. Each embeds about 0.9 MB of base64 textures, transcoded from the
source models' KTX2 maps. They stay with the asset workspace on the Blender box, in `~/dev/silver-cord-assets/leaks/scenes/`.
