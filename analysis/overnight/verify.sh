#!/bin/sh
# One cycle's gate: types, production build with no chunk warnings, Crown check.
set -e
cd "$(dirname "$0")/../.."
npx tsc --noEmit
out=$(npm run build 2>&1)
echo "$out" | grep -E "kB|built in|warning|error|Circular" | tail -12
case "$out" in *"larger than 500"*) echo "CHUNK WARNING"; exit 1;; esac
node analysis/crown-check.mjs 2>&1 | grep -vE "^  ok  (a |the |eight|three|every|pilgrims|E |C |Z |L,|WASD|Worn|Skymall|no |34 )" 
