#!/usr/bin/env bash
# One command from a clean clone to an mp4.
#   ./render.sh            full film, frames into ./frames, mp4 to ./out/the-quiet-hour.mp4
#   ./render.sh 0 240      just frames 0..239, for a check
# Needs: node 20+, npm, ffmpeg. No absolute paths, no assumptions about the machine.
set -euo pipefail
cd "$(dirname "$0")"

START=${1:-0}
END=${2:-}
if [ -z "$END" ]; then END=$(node -e 'const t=require("./timeline.json");console.log(Math.round(t.total*24))'); fi
OUTDIR=${OUTDIR:-frames}
FPS=${FPS:-24}

command -v node >/dev/null || { echo "node is required"; exit 1; }
command -v ffmpeg >/dev/null || echo "warning: ffmpeg not found; frames will render but the mp4 will not"

[ -d node_modules ] || npm install --no-audit --no-fund
[ -f scene.js ] || ./build_qh.sh

echo "rendering frames $START..$((END-1)) of the quiet hour at ${FPS}fps into $OUTDIR"
START=$START END=$END FPS=$FPS OUT=$OUTDIR POST=${POST:-0} AA=${AA:-0} STRICT=${STRICT:-0} node render.mjs

if command -v ffmpeg >/dev/null && [ "$START" -eq 0 ]; then
  mkdir -p out
  node tools/make_ass.mjs timeline.json out/captions.ass
  echo "encoding out/the-quiet-hour.mp4"
  ffmpeg -y -loglevel error -framerate "$FPS" -i "$OUTDIR/f_%05d.png" \
    -i films/the-quiet-hour/voice_synth.wav \
    -vf "subtitles=out/captions.ass:fontsdir=fonts" \
    -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p \
    -c:a aac -b:a 160k -movflags +faststart -shortest out/the-quiet-hour.mp4
  ls -lh out/the-quiet-hour.mp4
fi
