# Pipeline: settled decisions

Things that are decided. Do not re-litigate them per film; change them here if they change.

## Shot list
- 1.2-1.8 s per shot, target 1.5. `tools/shotgen.mjs` enforces the band and assigns the coverage
  variant (wide / medium / close) from a hand-written beat sheet. The beat sheet is the judgement:
  what each beat is about and who is in it.
- Every shot carries `subject` (an actor id, `crowd`, or `pt:x,y,z`) and `look` (what the audience is
  looking at and why). A shot whose subject is missing, out of frame, occluded, or whose head sits
  under the caption band fails the render with the shot number and timestamp. `?strict=0` collects
  the failures instead of throwing, which is how `tools/audit.mjs` reports all of them in one pass.

## Camera
- Framing is measured, never typed: the subject's height comes from its own geometry, the lens
  distance from the fit, and the sight line is tested with a raycast. A plan that produces a
  non-finite number is refused rather than used.
- Lens package 18 / 35 / 50 / 85 mm as vertical FOV. Fit varies per shot so a cut is not the same
  body size repeated.

## Captions
- One word at a time, Anton, white with heavy black outline, stressed word yellow, fixed lower third
  250 px off the bottom. The band is NDC -0.740 to -0.573 and no subject's head may intersect it.
- Timing comes from `tools/align_words.py`, whose standing method is: boundaries only at real pauses,
  then each internal boundary moves to the cut that leaves the most audio under both words either
  side of it, and only when that score improves. Measured on the synthetic take: 150 -> 125 aligner
  problems, 73 -> 32 words shown on silence, drift 1.243 -> 1.233 s. On a recorded take: 132 -> 106
  and 65 -> 36, drift 1.646 -> 1.656 s, accepted because 10 ms is under a quarter frame.
- Two measures, never one: "aligner problems" and "word windows on silence" are different numbers.

## Narration
- `tools/narration.mjs` resolves the track: a recorded take wins wherever one exists, otherwise the
  synthetic one. Captions are cut to whichever file is in place, so a re-record never forces a re-cut.
- `node tools/narration.mjs <film> --spec` prints the speech request for a film.

## Cast
- The cast is assembled behind `assembleCharacter(seed, opts)` in `src_shared/characters.js`. Nothing
  in the shot list or the camera path reads a body proportion, so a cast change needs no camera pass.
- The assembled avatar's front is -Z. The cast carries its own height at 0.46 m to the world unit
  (1.72 m adult, 1.24 m child). Never rescale by bounding box.

## Gates before a film is tagged
1. `tools/audit.mjs`: zero subject failures across every shot, and report the empty-frame count
   beside any pass count. A pass count alone is not the state of the film.
2. Three-point check per shot from the rendered MP4, one tag per verified cut, tags from the film's
   own branch.
