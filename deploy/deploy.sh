#!/usr/bin/env bash
# Publish, roll out the exact digest, then test the public site.
set -euo pipefail
cd "$(dirname "$0")/.."
image=$(./deploy/publish.sh)
if [[ -z "$image" ]]; then
  echo "No published image digest returned." >&2
  exit 1
fi
echo "Deploying $image"
./deploy/rollout.sh "$image"
node deploy/verify.mjs
