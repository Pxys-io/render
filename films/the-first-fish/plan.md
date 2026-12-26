# THE FIRST FISH - build plan

Source: `films/_queue/THE-FIRST-FISH.txt`. 35 narration lines, 360 words, 21 beats, 137 s of beat
time. The queue's note: no new location, "the day state only" - the same state THE NAME ON THE STERN
needs. "Cost: 30 to 90 minutes of location work plus the cut, once day exists."

## What is in place

- `narration.txt` - the 35 lines as the script gives them (360 words, checked)
- `beats.json` - the 21 beats with durations and subjects, from the script's beat sheet
- `render.json` - page, timeline, voice, captions, output

## What it needs

1. **The day state.** The set has dusk and night (`applyState` treats only the night name as night);
   there is no day. This film and THE NAME ON THE STERN both wait on it, so it is built once here and
   used by both.
2. **The voice** - main's, the same way as THE TOW. `node tools/narration.mjs the-first-fish --spec`.
   The aligner no longer needs a lead-in in the take: a take that opens on speech now starts at 0
   (fixed in `tools/align_words.py`, verified against THE TOW's take).
3. **Two props the set does not have, both named and neither hand-modelled:** a fish (silver, wet, on
   grey stone) and an ordinary knife. The script says the fish "EXISTS, a prop and a close-up pass",
   and it does not exist in the repo - `find films -iname '*fish*'` returns this plan and nothing else.
   Both are CC0-asset searches or they are cut.
4. `cutmap.json`, the rigs, `buildcut`, stills, render.

## Note on the subject ids

The beat sheet uses `pt:0,0.05,0` (an eye 5 cm off the stones - a fish on the quay) as well as
`pt:0,0.6,0` (a boat's eye) and `narrator`. The 5 cm subject is the close-up pass the script mentions
and it is a camera height, not a location.
