# THE TOW - build plan

Source: `films/_queue/THE-TOW.txt`. 33 narration lines, 361 words, 21 beats, 137 s of beat time,
94 shots specified by hand at 1.20-1.60 s. The queue's own note calls it the cheapest film on the
slate: no new location, no new state, "30 to 90 minutes of location work plus the cut".

## What is in place

- `narration.txt` - the 33 lines exactly as the script gives them (361 words, checked)
- `beats.json` - the 21 beats with their durations and subjects, from the script's beat sheet
- `shots.json` from `tools/shotgen.mjs beats.json 137`: 93 shots, avg 1.47 s, min 1.40, max 1.60,
  none outside 1.2-1.8, every shot with a subject
- `render.json` - page, timeline, voice, captions, output
- `index.html` - the boat film's set, unchanged except the title note and its own timeline path.
  Assets are read from `films/the-seventh-boat/assets/` rather than copied: same 36 MB of kit and
  textures, and a copy per film is 288 MB across the queue for nothing. It reaches READY in 10.8 s
  with all 23 rigs and ASSET_OK true; its own timeline 404s until buildcut has run.

## What it still needs, in order

1. **The voice.** `tools/narration.mjs` resolves a take, it does not make one: a recorded take wins,
   otherwise `voice_synth.wav`. The boat film's voice_mix.wav was produced outside this repo path and
   the queue's films have no take yet. This is the first thing to settle.
2. **`line_starts.json`** - start, end and duration of each of the 33 lines in that take, then
   `tools/align_words.py` for the word times, which is what `buildcut` wants in `WORDS`.
3. **`cutmap.json`** - 33 lines, each with the rigs that carry it, whether the set is built, and a
   reason for the camera that is a reason and not a restatement of the shot.
4. **The water rigs.** The film's subjects are `pt:0,0.6,0` - a boat's eye at 0.6 m - and `narrator`.
   The existing 23 rigs are quay, house and aerial views; there is no camera on the water. A view is
   one line in the page and 10-15 minutes to look at the frame it makes. The film needs at least
   eight distinct water views, because the picture gate refuses two of the same inside 12 s and the
   cut is 1.47 s: eight views is what 1.5 s needs.
5. **`buildcut.mjs films/the-tow`** then stills at every rig, then the render and the gates.

## Two rules that bind this film

- The camera kit: every film uses at least three moves and no film is all one move. The script says
  "no camera move"; `PIPELINE.md` says that rule is decided and not re-litigated per film. The cut
  gets its three from the kit, and the two tow shots - 025 and 063 - stay identical in composition,
  because that is the whole argument of the film.
- Shot 063 is shot 025 recomposed: same height, same lens, same half-turned back, same coiled rope,
  the narrator where the stranger was. The beat sheet has no `again:` field yet; it is honoured here
  by pinning both shots to the same rig and lens.
