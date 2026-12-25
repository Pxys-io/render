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
- The approved cast (10 files, `assets/cast/`) faces **+Z** with no rotation. Verified by rendering
  cast01 from both sides: the face is on the +Z view. The earlier "-Z" note was for the hand-built
  builder and is wrong for these files - applying a pi turn shows their backs.
- Scale is **0.6086 m per glTF unit**, not 0.46. Measured world-space bounding boxes: cast01 is
  2.826 units tall and is the 1.72 m adult reference (1.72 / 2.826 = 0.6086). Children measure
  2.03-2.19 units = 1.24-1.33 m. At 0.46 m per unit every adult would be 1.30 m.
- Never rescale by bounding box; the files carry their own height. Feet sit at y = -1.973 units, so
  a character placed at ground level needs +1.973 units of lift (x 0.6086 = 1.20 m).

## Gates before a film is tagged
1. `tools/audit.mjs`: zero subject failures across every shot, and report the empty-frame count
   beside any pass count. A pass count alone is not the state of the film.
2. Three-point check per shot from the rendered MP4, one tag per verified cut, tags from the film's
   own branch.

## Trap: walk() owns group.position.y

`walk(actor, dist, speed, amp, baseY)` writes `group.position.y` every frame from its
fifth argument, which defaults to 0. Set the ground height *before* calling it and pass
it in - setting `group.position.y = 2.4` after or beside the call is silently undone and
the actor sinks to y=0. This is what put the crowd 2.4 units under the paving.
Verify placement by the number, not by eye: log each actor's world Box3 and check
`min.y` equals the set's ground height (2.4 for the square).

## A location is not done until it has eight views

A location is not done until it has **eight views**, because eight views is the fastest cut it can carry
and the pace of every film in it is set by that number, not by the edit.

The rule behind it: the picture gate refuses any two shots inside 12 s that are the same picture, so a
location with V distinct views can carry shots no shorter than `12 / V` seconds, floored at 1.5. Eight
views is the number that reaches the 1.5 s cut. `tools/buildcut.mjs` computes the shot length from the
view count and prints it on every build, and a beat sheet that asks for a faster cut than its location has
views is refused before the build rather than after the render.

What a view costs: a rig is a camera position, a look target and a lens, which is one line in the page.
The cost is looking at the frame it makes and deciding it is a view worth cutting to, 10 to 15 minutes
with a render. Measured 24 Dec: the harbour had 4 views (all four the same water) and could carry 3.0 s;
the house interior had 3, one of which is a test rig and not a film view.

Two locations are short of it and both come before the boathouse, the waterline and the mirror:
harbour 4 -> 8 (40-60 min), house 3 -> 8 (50-75 min).

## Film rules that outlive any one film

**Pans are slow.** A pan crosses no more than a quarter of the frame width per second, and the cap is
computed from the shot's own lens and length rather than set by hand:

    hfov      = 2 * atan(tan(fov/2) * 1080/1920)          # portrait, so the width is the narrow axis
    maxTotal  = 0.25 * hfov * duration                    # degrees
    sweep     = min(0.15 * sizeK, maxTotal)               # degrees, and never more than the cap

A pan that would need more travel than the cap allows is a shorter pan, not a faster one; if a shot needs
to cover more than the cap, it gets split or becomes a push. This is a standing rule for every film,
because the owner gets motion sick from a fast pan and said so after watching The Seventh Boat.

**The camera kit, not one move repeated.** A film was 45 pans out of 68 shots and the owner said so in
four words: have drone shots, not just pan. Every film draws its camera language from this kit and uses
at least three of them, and no film is all one move:

| move | what it is | the rule |
| --- | --- | --- |
| `drone` | high vantage flying forward and climbing, the ground travelling under the lens | slow: about 1.7 m forward and 1 m up across a shot |
| `push` | dolly along the view direction, in | the shot tightens on something |
| `pull` | dolly along the view direction, out | the shot lets go of something |
| `truck` | camera slides sideways without turning | capped like a pan |
| `pan` | camera turns | a quarter of the frame width per second, no more |
| `lens` | focal length ramps, camera still | the subject holds and the frame breathes |

The pan cap applies to every movement of any kind: a drone that whips makes him dizzy exactly as a pan
did. Aerials are assigned in `tools/buildcut.mjs` every fourth unpinned shot, on the aerial rigs in
rotation, so they are spread through the runtime instead of bunched at the front.
