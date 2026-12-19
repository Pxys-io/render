#!/usr/bin/env bash
# Render the next contiguous run of missing frames, for as long as one call allows.
# Frames land in ./frames; the first missing index is where the next chunk starts, so a
# killed run or a gap left by a shard test is filled in on a later pass.
set -uo pipefail
cd "$(dirname "$0")/.."
BUDGET=${1:-105}
FIRST=""
for i in $(seq 0 4084); do
  f=$(printf 'frames/f_%05d.png' "$i")
  if [ ! -s "$f" ]; then FIRST=$i; break; fi
done
if [ -z "$FIRST" ]; then echo "all frames present"; exit 0; fi
MAT=${MAT:-lambert} START=$FIRST END=4085 FPS=24 OUT=frames POST=0 AA=0 STRICT=0 BUDGET=$BUDGET node render.mjs 2>&1 | tail -1
echo "started at $FIRST"
