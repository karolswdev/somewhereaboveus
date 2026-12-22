#!/usr/bin/env bash
# On the remote box, with takes-nine.py beside it as r23_takes_nine.py: borrow the GPU, make the candidates, always give it back.
# Fails if the GPU was not given up, or did not come back.
set -uo pipefail
cd ~/dev/speech-endpoint/silver-cord
[ -f "$XDG_RUNTIME_DIR/qwen4-switch/paused" ] && { echo 'already paused by someone else; not touching it'; exit 3; }
trap 'rc=$?; ~/.local/bin/qwen4 resume; back=$?; echo "resumed $back"; (( back )) && exit "$back"; exit "$rc"' EXIT
trap 'exit 130' INT TERM HUP
~/.local/bin/qwen4 pause || exit 4
export OMP_NUM_THREADS=4 TOKENIZERS_PARALLELISM=false HF_HUB_OFFLINE=1 PYTHONUNBUFFERED=1
SP=~/dev/speech-endpoint/.venv/lib/python3.12/site-packages
export LD_LIBRARY_PATH="$(ls -d $SP/nvidia/*/lib | paste -sd:)"
timeout 900 nice ~/pantrybot-node/venv/bin/python r23_takes_nine.py
