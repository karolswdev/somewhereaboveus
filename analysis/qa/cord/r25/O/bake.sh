#!/bin/zsh
# Bake on the GPU of the box ($BOX, user@host). Borrows it from the box's own services and always gives it back.
set -uo pipefail
cd ${0:h}; R=${BOX:?user@host of the box with Blender}; scp -q blender/*.py $R:dev/silver-cord-assets/car/ || exit 1
ssh $R 'set -uo pipefail
[ $(df --output=avail -k ~ | tail -1) -gt 4194304 ] || { echo "less than 4 GB free"; exit 1; }
[ -f "$XDG_RUNTIME_DIR/qwen4-switch/paused" ] && { echo "paused by someone else; not touching it"; exit 3; }
cd ~/dev/silver-cord-assets/car && mkdir -p tex
trap "rc=\$?; ~/.local/bin/qwen4 resume || exit 5; exit \$rc" EXIT; trap "exit 130" INT TERM HUP
~/.local/bin/qwen4 pause || exit 4
timeout 600 ~/.local/opt/blender-5.3.0-linux-x64/blender -b --factory-startup --python-exit-code 1 -P assemble.py -- $PWD x.glb bake 2>&1 | grep -E "Error|DEVICES|BAKED|TRIS" || exit 1
export OMP_NUM_THREADS=4; P=~/dev/hunyuan3d/venv/bin/python; $P paint.py tex && $P textures.py tex' || exit 1
ssh $R 'for p in 8102 8080; do curl -fsS -o /dev/null http://127.0.0.1:$p/health || { echo "$p is not healthy"; exit 1; }; done; echo healthy; df -h ~ | tail -1'
