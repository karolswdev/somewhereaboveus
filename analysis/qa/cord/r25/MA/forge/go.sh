#!/bin/zsh
# go.sh <thing> [bake]: build it on the box ($BOX, user@host), one Blender at a time, and bring it home. The box's own services give up the
# GPU only for a bake, and always get it back.
set -uo pipefail
cd ${0:h}; R=${BOX:?user@host of the box with Blender}; D=dev/silver-cord-assets/ma; W=${WORK:?a scratch folder}; n=$1; b=${2:-}
[[ $n == [a-z]## || $n == [a-z]* ]] || exit 2
ssh $R "mkdir -p $D" && scp -q forge.py street.py fold.py assemble.py ../things/*.py $R:$D/ || exit 1
ssh $R "N=$n B='$b' bash -s" <<'E' | grep -vE "^$|glTF|INFO|Blender 5|quit" 
set -uo pipefail
[ $(df --output=avail -k ~ | tail -1) -gt 4194304 ] || { echo "less than 4 GB free"; exit 1; }
cd ~/dev/silver-cord-assets/ma; rm -f $N.glb $N.npz
exec 9>~/dev/silver-cord-assets/blender.lock; flock 9
if [ -n "$B" ]; then
  [ -f "$XDG_RUNTIME_DIR/qwen4-switch/paused" ] && { echo "paused by someone else; not touching it"; exit 3; }
  trap 'rc=$?; ~/.local/bin/qwen4 resume >/dev/null || echo "RESUME FAILED"; exit $rc' EXIT; trap 'exit 130' INT TERM HUP
  ~/.local/bin/qwen4 pause >/dev/null || exit 4
fi
nice timeout 600 ~/.local/opt/blender-5.3.0-linux-x64/blender -b -t 6 --factory-startup --python-exit-code 1 -P assemble.py -- $N $B 2>&1 9>&-
E
mkdir -p $W; scp -q "$R:$D/$n.glb" $W/$n.bare.glb && scp -q "$R:$D/$n.npz" $W/ || { echo 'nothing came'; exit 1; }
[[ -z $b ]] || { scp -q "$R:$D/$n-*-ao.png" $W/; ssh $R 'for p in 8102 8080; do curl -fsS --retry 30 --retry-delay 3 --retry-all-errors -o /dev/null http://127.0.0.1:$p/health && echo "$p ok" || echo "$p NOT healthy"; done'; }
