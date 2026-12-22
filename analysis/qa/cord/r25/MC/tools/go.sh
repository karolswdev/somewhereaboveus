#!/bin/zsh
# go.sh "<thing> <thing>..." [draft]: build blender/<thing>.py on the box ($BOX), one Blender at a time, on its GPU borrowed once for all of them, and fetch <thing>.glb
set -uo pipefail
cd ${0:h}; R=${BOX:?user@host of the box with Blender}; D=dev/silver-cord-assets/mc; mkdir -p out
ssh $R "mkdir -p $D/blender $D/work $D/tex" && scp -q blender/*.py $R:$D/blender/ || exit 1
[[ -d tex ]] && rsync -q tex/* $R:$D/tex/
ssh $R "NAMES='$1' ARGS='${2:-}' flock ~/dev/silver-cord-assets/blender.lock bash -s" <<'B' 2>&1 | grep -vE "^(Fra|Info: Saved|[0-9:. |]+(INFO|bake))|Baking map|^$" | tail -${TAIL:-40}
set -uo pipefail
[ $(df --output=avail -k ~ | tail -1) -gt 4194304 ] || { echo "less than 4 GB free"; exit 1; }
for i in $(seq 60); do [ -f "$XDG_RUNTIME_DIR/qwen4-switch/paused" ] || break; sleep 10; done
[ -f "$XDG_RUNTIME_DIR/qwen4-switch/paused" ] && { echo "paused by someone else"; exit 3; }
# systemd refuses a tenth start of the speech service in ten minutes: not more than seven bakes in that time, whoever's they are
[[ "$ARGS" == *geo* ]] || for i in $(seq 40); do [ $(journalctl --user -u pantrybot-speech.service -S -10min 2>/dev/null | grep -c "]: Started pantrybot") -lt 7 ] && break; sleep 15; done
cd ~/dev/silver-cord-assets/mc && rm -f work/borrowed; for n in $NAMES; do rm -f work/$n.glb; done
trap 'rc=$?; [ -f work/borrowed ] && { ~/.local/bin/qwen4 resume || { systemctl --user reset-failed pantrybot-speech.service; ~/.local/bin/qwen4 resume; } || echo RESUME FAILED; }; exit $rc' EXIT; trap 'exit 130' INT TERM HUP
# (finish() in paint.py borrows the GPU just before it bakes; it is always given back here.)
export OMP_NUM_THREADS=6
for n in $NAMES; do timeout 600 ~/.local/opt/blender-5.3.0-linux-x64/blender -b --factory-startup -t 6 --python-exit-code 1 -P blender/$n.py -- $PWD/work/$n.glb $ARGS; rm -f work/$n.glb-*.png; done
B
for n in ${=1}; do scp -q $R:$D/work/$n.glb out/$n.glb && ls -la out/$n.glb; done
