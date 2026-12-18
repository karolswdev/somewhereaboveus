#!/bin/sh
set -eu
export QA_DIR=analysis/followup5/ QA_SHOTS=fifth
node analysis/audit.mjs > "$QA_DIR/audit.log" 2>&1
.venv/bin/python analysis/atlas.py fifth
npm run build > "$QA_DIR/build.log" 2>&1
node analysis/followup/preview.mjs > "$QA_DIR/preview.log" 2>&1
node analysis/followup5/doors.mjs > "$QA_DIR/doors.log" 2>&1
node analysis/followup5/optics.mjs > "$QA_DIR/optics.log" 2>&1
