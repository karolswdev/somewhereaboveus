#!/bin/sh
# Commit one verified cycle, then stamp its hash into the journal heading
# in a second small commit so the tree is always clean.
#   analysis/overnight/commit.sh "<journal heading text after '## '>" "<commit title>"
set -e
cd "$(dirname "$0")/../.."
git add -A
git commit -qm "$2

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
h=$(git log --format=%h -1)
.venv/bin/python - "$1" "$h" <<'PY'
import sys
p='analysis/qa/overnight/JOURNAL.md';s=open(p).read();t='## '+sys.argv[1]+'\n'
assert t in s, 'heading not found'
open(p,'w').write(s.replace(t,'## '+sys.argv[1]+' (`'+sys.argv[2]+'`)\n'))
PY
git commit -qam "Journal: stamp $h"
git log --oneline -2
git status --short
