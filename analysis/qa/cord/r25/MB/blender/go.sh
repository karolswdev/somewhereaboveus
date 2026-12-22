#!/bin/zsh
# go.sh <thing> geo|all|paint : shapes only; or bake on the box ($BOX), then paint and write the GLB here; or paint and write again. -> $WORK/<thing>.glb
set -uo pipefail
cd ${0:h}; R=${BOX:?user@host}; D=dev/silver-cord-assets/mb; W=${WORK:?}; P=${PY:-python3}; mkdir -p $W; t=$1
if [[ $t == bake ]]; then shift
ssh $R "mkdir -p $D" && scp -q *.py *.npy $R:$D/ && ssh $R "test -f $D/bake.sh && flock ~/dev/silver-cord-assets/blender.lock bash $D/bake.sh $*" || exit 1
for t in $@; do mkdir -p work/$t; scp -q "$R:$D/work/$t/a*" "$R:$D/work/$t/edge*" work/$t/ && $P paint.py $t >/dev/null && $P glb.py $t final $W/$t.glb; ssh $R "rm -rf $D/work/$t"; done; exit; fi
[[ $2 == geo ]] && { $P glb.py $t geo $W/$t.glb; exit; }
if [[ $2 == all ]]; then
ssh $R "mkdir -p $D" && scp -q *.py *.npy $R:$D/ || exit 1
ssh $R "cat > $D/bake.sh" <<'X'
[ $(df --output=avail -k ~ | tail -1) -gt 4194304 ] || { echo "Error less than 4 GB free"; exit 1; }
cd ~/dev/silver-cord-assets/mb
for i in $(seq 60); do [ -f "$XDG_RUNTIME_DIR/qwen4-switch/paused" ] || break; sleep 10; done
[ -f "$XDG_RUNTIME_DIR/qwen4-switch/paused" ] && { echo "Error paused by someone else"; exit 3; }
trap 'rc=$?; ~/.local/bin/qwen4 resume >/dev/null || exit 5; exit $rc' EXIT; trap 'exit 130' INT TERM HUP
~/.local/bin/qwen4 pause >/dev/null || exit 4
for t in "$@"; do timeout 500 ~/.local/opt/blender-5.3.0-linux-x64/blender -b --factory-startup --python-exit-code 1 -P run.py -- $t bake 2>&1 | grep -E 'Error|rror:|Trace|File|TRIS|WRONG|PACK' | grep -v HIP; done
for p in 8102 8080; do :; done
X
ssh $R "flock ~/dev/silver-cord-assets/blender.lock bash $D/bake.sh $t" || exit 1
scp -q "$R:$D/work/$t/a*" "$R:$D/work/$t/edge*" work/$t/ || exit 1; ssh $R "rm -rf $D/work/$t"
fi
$P paint.py $t && $P glb.py $t final $W/$t.glb
