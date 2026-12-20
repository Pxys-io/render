#!/usr/bin/env bash
# Master a film's narration to the delivery target, measured on the encoded output.
# The narration track is per-line synthesis joined by anullsrc, so on its own it has digital
# silence in every gap and nothing under the voice; audiomaster.py lays a continuous room tone
# and gives the end card an event, then this normalises to -14 LUFS integrated with a -1.0 dBTP
# ceiling and re-measures, correcting once if the encode moved the number.
set -euo pipefail
VOICE=${1:-films/the-quiet-hour/voice_lines.wav}
OUT=${2:-films/the-quiet-hour/voice_mix.wav}
TOTAL=${3:?total seconds}
ENDCARD=${4:-}
case "$TOTAL" in
  ''|*[!0-9.]*) echo "master_audio: total seconds must be a number, got '$TOTAL'" >&2; exit 2;;
esac
python3 -c "import sys; sys.exit(0 if float('$TOTAL') > 1.0 else 1)" || { echo "master_audio: total must be more than a second, got $TOTAL" >&2; exit 2; }
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
python3 tools/audiomaster.py --voice "$VOICE" --out "$TMP/raw.wav" --total "$TOTAL" ${ENDCARD:+--endcard "$ENDCARD"}
ffmpeg -hide_banner -v info -i "$TMP/raw.wav" -af loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json -f null - 2>"$TMP/p1.txt"
python3 - "$TMP/p1.txt" <<'PY' > "$TMP/args.txt"
import json,re,sys
t=open(sys.argv[1]).read()
m=re.search(r'\{[^{}]*"input_i"[\s\S]*?\}',t)
d=json.loads(m.group(0))
print("measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s" % (d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset']))
PY
ARGS=$(cat "$TMP/args.txt")
ffmpeg -hide_banner -v error -y -i "$TMP/raw.wav" -af "loudnorm=I=-14:TP=-1.0:LRA=11:${ARGS}:linear=true" -ar 48000 -ac 2 -c:a pcm_s16le "$TMP/m1.wav"
# measure what came out and correct the residual in one static gain, so the delivered number is
# the output's number and not the filter's intention
I=$(ffmpeg -hide_banner -v info -i "$TMP/m1.wav" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Integrated loudness/,+2p' | awk '/I:/{print $2}')
GAIN=$(python3 -c "print(round(-14.0-(${I}),2))")
ffmpeg -hide_banner -v error -y -i "$TMP/m1.wav" -af "volume=${GAIN}dB" -ar 48000 -ac 2 -c:a pcm_s16le "$OUT"
ffmpeg -hide_banner -v info -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | grep -E "I:|Peak:|LRA:" | sed 's/^/  /'
echo "mastered $OUT (gain ${GAIN} dB applied after the loudnorm pass)"
