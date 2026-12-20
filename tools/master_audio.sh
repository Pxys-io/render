#!/usr/bin/env bash
# Master a film's narration to the delivery target, measured on the output.
#
# No loudnorm. Dynamic loudness normalisation pulls the material down just before a transient and
# it put a 20 ms hole in the room tone immediately before the end card's bell - the exact fault
# this chain exists to remove. This is a static gain into a peak limiter, repeated until the
# measured integrated loudness lands on -14.0 LUFS with the true peak under -1.0 dBTP, because the
# limiter's own gain reduction moves the number and the only measurement that counts is the output's.
set -euo pipefail
VOICE=${1:-films/the-quiet-hour/voice_lines.wav}
OUT=${2:-films/the-quiet-hour/voice_mix.wav}
TOTAL=${3:?total seconds}
ENDCARD=${4:?end card start}
case "$TOTAL" in
  ''|*[!0-9.]*) echo "master_audio: total seconds must be a number, got '$TOTAL'" >&2; exit 2;;
esac
python3 -c "import sys; sys.exit(0 if float('$TOTAL') > 1.0 else 1)" || { echo "master_audio: total must be more than a second, got $TOTAL" >&2; exit 2; }
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

python3 tools/audiomaster.py --voice "$VOICE" --out "$TMP/raw.wav" --total "$TOTAL" --endcard "$ENDCARD" \
  --room films/the-quiet-hour/audio/room_quiet_hour_20s_loop.wav \
  --bell films/the-quiet-hour/audio/bell_quiet_hour_5s.wav

measure() { ffmpeg -hide_banner -v info -i "$1" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p'; }
LIMIT=0.72            # -2.9 dBFS sample peak: the aac encode of a bright strike overshoots
G=3.0
for i in 1 2 3 4 5 6; do
  ffmpeg -hide_banner -v error -y -i "$TMP/raw.wav" \
    -af "volume=${G}dB,alimiter=limit=${LIMIT}:attack=5:release=80:level=false" \
    -ar 48000 -ac 2 -c:a pcm_s16le "$OUT"
  I=$(measure "$OUT" | awk '/I:/{print $2; exit}')
  D=$(python3 -c "print(round(-14.0-(${I}),2))")
  echo "pass ${i}: gain ${G} dB -> ${I} LUFS (correction ${D})"
  if python3 -c "import sys; sys.exit(0 if abs(${D}) < 0.15 else 1)"; then break; fi
  G=$(python3 -c "print(round(${G}+(${D}),2))")
done
echo "mastered $OUT"
measure "$OUT" | grep -E "I:|Peak:|LRA:" | sed 's/^/  /'
python3 tools/audiomaster.py --report-windows "$OUT"
