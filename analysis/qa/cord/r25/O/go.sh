#!/bin/zsh
# Send the scripts, build on the box ($BOX), fetch the GLB. go.sh [game] [final] [noatlas]
set -uo pipefail
cd ${0:h}; R=${BOX:?user@host of the box with Blender}; D=dev/silver-cord-assets/car
for f in $@; do [[ $f == (game|final|noatlas) ]] || { echo "no such flag: $f"; exit 2; }; done
scp -q blender/*.py $R:$D/ || exit 1
ssh $R "cd ~/$D && rm -f car.glb && ~/.local/opt/blender-5.3.0-linux-x64/blender -b --factory-startup --python-exit-code 1 -P assemble.py -- \$PWD \$PWD/car.glb $*" 2>&1 | grep -E "Error|TRIS|WROTE"
scp -q $R:$D/car.glb car.glb || { echo 'no model came'; exit 1; }
