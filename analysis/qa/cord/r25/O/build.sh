#!/bin/zsh
# bake, then both files: model.glb (life size, on its own wheels) and car.glb (as it stands in the game). NOBAKE=1 keeps the last bake.
set -e
cd ${0:h}; [[ -n ${NOBAKE:-} ]] || ./bake.sh; ./go.sh final; mv car.glb model.glb; ./go.sh game final
