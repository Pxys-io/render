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

## The take, 27 Dec

Main's synthetic take, 149.12 s, 24 kHz mono, written to `voice_synth.wav`. 33 lines of script,
49 silences of 0.25 s or more.

**The aligner has a bug and this take found it.** `tools/align_words.py` sets its first line's start
to `gaps[0][1]` - the END of the first silence gap - and its boundary candidates are only gap
midpoints, so a take that opens on speech has nowhere to put line 1 before the pause that follows it.
Measured: line 1 was placed at 4.07 s when the words are spoken at 0.10-2.50 s, and every line after
it was pushed late by the same amount. The fix is for the first line to be allowed to start at the
file's start (and for the start to be a candidate boundary); it is not done yet.

Worked around here by writing the take with a **0.4 s lead-in of silence**, which gives the aligner
the gap it expects at the front. With that, line 1 lands at 0.55-2.88 s, which is 0.15-2.48 s of the
original take, on the words.

Measured on the result: 33 of 33 lines resolved, inter-line gaps median 0.32 s and none negative,
32 of 33 line windows at or above half the median speech level. The one below it is line 28
("So that is what the silence is. It is the other half of the tow.") at 0.038 against a median of
0.081 - either a quieter read or a boundary that slipped; look at it in the cut. The aligner's own
per-word measure reports 146 windows with no audio under them, which is the boat film's pre-fix
level, not its 125; the line placement is what the captions ride on and that is right.

## The water views, and the rope the set does not have

Seven water rigs are in the page, each looked at as a frame before it was kept:
`towPair` (a hull's planking filling the lower frame, masts and rigging above, sea to the horizon),
`bowFigure` (a carved figurehead at eye height - the first attempt at a rope shot landed on it, and it
is a view worth cutting to on its own), `towRope` (the bow and its anchor at water level, moonlit
water to one side), `towStern`, `mouthWater`, `ownBow`, `berthLow`.

**The set has no tow rope.** The film's central image is a line between two hulls and there is no such
object in the kit or in the page: the only rope is the ships' own rigging, which is part of the hull
model. The rule is no hand-modelled props, so this is named rather than built. The two ways forward
are to use a rigging rope off a kit hull as the tow line, or to find a CC0 rope/line asset the way the
tin was found. Both need a frame looked at before the cut is built on them.

## The cut, 27 Dec

`cutmap.json` gives every one of the 33 lines the rig that carries it and a reason for the camera.
Lines 9 and 20 are the same composition by design and both are pinned to `towStern`.

Built with `RIGS` listing the 18 rigs the cut draws on and `VIEWS=15`, which lets the views rule
sustain a 1.50 s floor: **100 shots, average 1.49 s, 1.20 to 2.13, two shots over 1.8 s, 0 missing
sets, 3577 frames, 149.06 s**. Moves: push 26, pull 23, pan 17, lens 16, truck 10, drone 8 - six
kinds, no film all one move.

The build command, for the next pass:

    RIGS="harbourWide,boatLine,quayLamp,quayMedium,figureTest,harbourLow,boatStern,townFront,quayRun,waterline,waterMirror,towPair,bowFigure,towRope,towStern,mouthWater,ownBow,berthLow" \
    VIEWS=15 WORDS=films/the-tow/words.json node tools/buildcut.mjs films/the-tow

## Next, in order

1. `node tools/cutgate.mjs films/the-tow/timeline.json films/the-tow/index.html 12` - this cut has
   many views of one stretch of water and the same-picture rule is the one it is most likely to fail.
   A first local attempt died on a puppeteer protocol error before it printed a verdict; run it on CI
   (tag a `render*` tag) rather than fighting it locally.
2. Stills at each rig that carries a shot, looked at, before the render.
3. The render, then the gates, then the three-point check per shot from the mp4.
4. The two shots over 1.8 s (2.13 at shot 53, 1.88 at 61) are outside the band and want a nudge.

## The rope search, 27 Dec: one search, one placement pass, no rope

Searched for a CC0 line. The right asset exists: Innerscene's "3-strand and 8-plait rope samples",
CC0 1.0, a 300 mm natural-fibre 3-strand rope 16 mm across at real scale - a mooring line's diameter,
placeable as a chain of segments along a catenary so the same asset is thrown, made fast and dipping.

**It cannot be downloaded.** The library's file endpoint answers with a glTF of a text card reading
"GET ALLOWEDBULK DOWNLOADS ARE NOT ALLOWED INNERSCOPE.COM/TOOLS/LIBRARY REF 4C67-1UB" - a watermark
model, not the rope. That is the download being gated, not a licence problem.

The 3dassets.dev family has only coils and bollards - a coiled mooring rope with a trailing free end
(`cdn.3dassets.dev/assets/19564/v1/model.glb`, CC0, 3.5k tris, 0.835 x 0.084 x 0.606 m) is the nearest
thing and its URL is explicit and downloadable, but a coil is dock dressing and not a line between two
hulls.

Placement pass, before the download problem was known: the file holds two samples side by side and the
first attempt took the widest box, which was the pair - a flat white sheet between two ropes. The
second picked the mesh with the highest aspect ratio, which is the rope, and that is when the text card
appeared.

Fallback per main: a rigging rope off a kit hull. Nothing of the failed pass is left in the page.

## The rope, second pass: the coil is in, the kit rope cannot be lifted

The coil is placed and judged. CC0 "Coiled Mooring Rope (Fishing Harbour and Boats)", 3dassets.dev,
`cdn.3dassets.dev/assets/19564/v1/model.glb`, 3.5k triangles, 0.835 x 0.084 x 0.606 m. First pass put
it on the deck at 0.85 m across in its own ivory material and it read as a plastic ring floating over
the planking; at 45 cm across, in hemp at 0x8a7a5e with roughness 0.95, sitting on the deck at
y 0.62, it reads as a mooring coil on the towing boat.

**A rigging rope cannot be taken off a kit hull.** Measured, not assumed:
- the ship's rigging is one mesh (`Cylinder.042`, material `ship_pinnace_rigging`): 76,423 vertices,
  65,782 triangles, and union-find over its indices gives 9,979 disconnected components. The ropes are
  built from thousands of separate pieces, so there is no component that is a rope.
- the coil is non-indexed, 10,608 vertices in 3,536 loose triangles, and its positions are in a scaled
  space (longest axis 64,946 units), so it has no connectivity to cut either.

So "lift one rope out of the hull" is not a selection the geometry allows. What the film needs is a
single line mesh: the Innerscene 3-strand sample is that asset and its download is gated; the next
place to look is a pack listing for a hawser or a line, or a direct file from someone who can fetch it.

## The fishing-harbour pack, looked in: nothing usable as a line

The pack holds coils, a bollard with a rope wrap, a rescue ring with a grab rope, a reel with wound
line, and a "Cedar and Rope Pier Railing" whose two rope courses are three metres of sagging line -
the only thing in it with the shape of a tow line. Downloaded (39 KB, CC0) and placed once: its
`ivory` material covers more than the rope courses, so the placement rendered as a pale beam across
the top of the frame rather than a line between two hulls. Not usable at this budget.

Per main: stopped there rather than spending a third search. The line waits on the Innerscene
3-strand sample, which he is fetching. The coil stays in (600655c).

## The line, 27 Dec: placed and judged

Innerscene "3-strand and 8-plait rope samples", CC0, 4,545,608 bytes with three PNG textures embedded,
112,846 vertices and 87,810 triangles. The mesh with the highest aspect ratio is the natural-fibre
3-strand sample, 300 mm long and 16 mm across; the widest bounding box in the file is the flat card
between the two samples, which is what the first attempt at this placed.

Placed as a chain of 14 segments along a catenary from the towing boat's stern to the towed boat's bow,
3.3 m apart with 0.55 m of sag. **It reads as a line under load**: the twist is legible, the diameter
holds, the sag reads as weight, and it does not read as rigging or as a cable.

Not yet judged in context: the close frame has the line running out of shot with no second hull in it,
and the wide frame has both sterns with the line lost in the dark between them. The tow shots need the
two hulls closer together or a rig that holds the gap - a framing pass, not an asset pass.

## Closer hulls, 27 Dec

Main's call: bring the two hulls closer rather than build a rig that holds a wide gap. The second boat
of the line is moved in to (-3.20, -0.10, -10.90), so the tow spans 2.1 m instead of 3.3, with 0.35 m
of sag and ten segments.

Framing is still the open piece. Four cameras tried: from the outside at the line's level (sail fills
half the frame), from behind the towing boat (sails across the lens), from the far side (near hull
only), and from the quay side looking back (deck and moonlight, line hidden behind the near hull). The
line reads unmistakably as a rope in the close frame; what is missing is the camera that holds both
sterns, the line and the water at once.

## The pull that was a push

Found while chasing two white frames in the fish's first render. The move block added the span for
either move, so a `pull` ended nearer its aim point than it started: in this cut 23 pull shots were
pushes with a different starting point. The span is also capped now at 1.4 x the distance to the aim
point, so no move can drive through its subject. Recomputed over this cut: 0 wrong-direction moves,
0 crossings, closest approach 1.75 m.

## The span camera, 28 Dec

Measured before framing: the line runs from the towing boat's stern at (-4.45, 1.05, -9.10) to the towed
boat's bow at (-3.20, 0.95, -10.90). That is 2.19 m long, 16 mm across, with 0.35 m of sag over ten
segments. At 1080 wide and a 42 deg lens, a 16 mm rope 6.5 m from the lens is about 3 px across; at
3.5 m it is about 6 px. The number sets the framing: the camera has to be close enough to the line for
the line to be a line, and far enough to hold both hulls.

Six cameras shot at 1080x1920 from the page's own renderer, each with its reason for failing:

1. (-0.20, 1.30, -7.30) -> (-3.85, 0.92, -10.00), f40. The line reads as a pale line across mid-frame,
   but the near hull fills the left half of the frame and the rope crosses rather than spans.
2. (1.60, 2.80, -4.20) -> (-3.85, 1.00, -10.00), f42. Both hulls, the moon path, the water. The line is
   invisible: from above the rail it is seen against the hull's deck, not against water.
3. (0.90, 5.20, -6.20), f44, and 4. (1.90, 5.40, -8.80), f46. High and looking down: the hulls fill the
   lower frame, the water is a strip at the top, and the line is lost among the boats' own rigging.
5. (2.30, 1.15, -11.60) -> (-4.20, 1.00, -9.40), f42. From the towed boat's quarter: the towing boat
   broadside, the line behind the near hull.
6. (-0.97, 0.55, -8.01) -> (-3.83, 0.95, -10.00), f45. Low on the water 3.5 m out: the towed boat's bow
   rail fills the frame and the line is behind it.

A seventh was checked by projection and not shot: from the line's open side, nearly in line with it
(-6.20, 1.15, -6.40), the whole line collapses to 19 px of frame width, so the camera would have to be
looking along it, which is the failure every earlier camera had.

Current candidate is `towSpan` at (1.10, 1.35, -5.60) looking at (-3.85, 1.00, -10.00), f42. It holds
both hulls, the moon path between them and the water across the foreground, with the line crossing the
gap. What it does not do: the near half of the line crosses the towing hull's stern, where the boat's
own rigging runs the same direction, so the line is legible over open water and lost over the hull.
Not the shot yet. Next: a camera standing inside the gap between the hulls, below the line's sag,
looking up along the water, so the line is silhouetted against the moon path with both sterns at the
frame's edges.

## Why the span camera keeps failing, 28 Dec

Two more cameras inside the gap: (-1.70, 0.85, -8.52) -> (-3.83, 0.85, -10.00) f52 and
(-1.10, 0.70, -9.30) -> (-3.83, 0.90, -10.10) f50. Both put the lens 2.5-3.2 m from the line, where the
rope projects 815 px and 856 px of frame width, and both end up on top of the towing boat's stern: the
hull fills the frame and the second hull leaves it. Eight cameras now.

The constraint is physical, not a matter of taste. Holding both hulls means standing 5-7 m off the line,
where a 16 mm rope is 3 px across; making the rope a rope means standing 2.5-3.5 m off it, where one
hull fills the frame. A 3 px line is invisible in a still and reads only in motion against the moon path.

The line's own close rig (`towRope`, 0.9 m from the rope) does read unmistakably as a rope under load.
So the shot has two honest forms and they are different shots: the wide span where the line is a thread
of light between two dark hulls, and the close line where the rope is the subject and the hulls are
edges. Trying to get both in one frame is what eight cameras have failed at.

Before another framing pass: measure the two rope samples in assets/towline.glb. The one in use is
16 mm; the file carries a second sample (8-plait) and if it is hawser weight, 30-40 mm, that is the
piece a boat towing another boat would use, and it is a kit piece rather than a thicker prop built by
hand. At 6.5 m a 35 mm rope is 6 px, which reads in a still.

## 34 mm, and the line appears, 28 Dec

Measured the two samples in assets/towline.glb rather than assuming: the 3-strand natural is
0.3035 x 0.0159 x 0.0158 m and the 8-plait blue is 0.3028 x 0.016 x 0.016 m. Both are 16 mm. There is no
hawser in the kit, and the line was being drawn at 16 mm scaled down to the span, about 12 mm at 2.19 m.

So the line is now drawn at 34 mm: the kit piece at the gauge a line that tows a boat would be, with the
cross-section scaled and the length still fitted to the span. Same piece, same lay, no hand-built prop.
This is the placement decision the earlier framing passes were missing: at 34 mm the line reads at 6.6 m
where 16 mm did not, and the eight failed cameras were all chasing a diameter problem with angles.

On the `towSpan` camera (1.10, 1.35, -5.60 -> -3.85, 1.00, -10.00, f42) the line now reads as a pale
twisted hawser leaving the towing boat's stern and running across the moon path to the towed boat, with
both hulls in frame and the water across the foreground. What is still wrong is composition, not the
line: the towed boat sits on the frame's right edge and its stern is outside it. Two wider versions were
shot to fix that (1.60, 1.40, -5.60 -> -3.30, 1.00, -10.20 f44, and 2.10, 1.55, -5.30 -> -3.20, 1.00,
-10.40 f46) and both push the two hulls onto the frame's edges instead, so the span is not settled yet.
Next pass: move the second hull's mark or the camera's aim, not the lens, and re-shoot at 34 mm.

## The span, taken at 34 mm, 28 Dec

`towSpan` is now (2.60, 1.55, -4.60) -> (-3.55, 1.00, -10.30), f44: 8.5 m off the line, eye level,
square on to it. Both hulls sit inside the frame, the moon path runs between them, the water fills the
foreground, and the line crosses the gap from the towing boat's stern to the towed boat. At 8.5 m the
34 mm line is 5 px across: it reads, and it is the thinnest thing in the frame.

Still not right: the towed boat's stern runs off the right edge. A wider version from the same camera
(f50) was shot and holds more water and sky but does not bring the stern inside, so the fix is the
towed boat's mark or a small aim shift, not the lens. Also unjudged in motion: at 5 px the line will
read as a taut thread against the moon path, and that has to be seen in a clip, not a still.

## The cut, rebuilt on the 34 mm line, 28 Dec

Built with VIEWS=6 over the film's 31 rigs: 62 shots, 3577 frames, 149.055 s, no line falling on a set
that is not built. Pace 2.40 s average, 1.45-3.50 s range, which is the oars cut's pace.

The picture gate caught a real fault: line 22 ("back at his own mooring: the lamp on the quay") was cut
as three views of one rig and the build alternates them A, B, A, so shot 38 and shot 40 were the same
picture 4.7 s apart (dhash distance 5.2 against a threshold of 12). Two rigs still alternate A, B, A. A
third rig fixes it: the line now runs quayLamp, quayMedium, boatStern, so the lamp, the quay and his own
boat's stern are three different pictures and the camera lets go of him across them.

Gate clean over shots 0-43 (eight chunks, 0 pairs inside the threshold). Shots 44-62 were not gated when
this run ended: the tail is the next run's first job, before any render.

## The gate's three repeats, and why they happened, 28 Dec

The first render run failed in the gate with three pairs inside the window: shots 19/21 harbourLow 5.3 s
apart, 42/44 figureTest 4.2 s apart, 54/56 ownBow 5.0 s apart. Cause: eleven lines named one rig each,
and the schedule in buildcut cannot spread a line that has only one view, so it repeats it A, B, A. The
local gate missed them because it was run in five- and six-shot slices and the repeats fell on slice
boundaries.

Fix at the cut map, not in the tool: every line that cuts gets two or three rigs of its own place, and
the schedule then has somewhere to widen to. The count of same-rig pairs inside twelve seconds went
11 -> 8 -> 5 -> 3 across four passes, checked with a static schedule read of timeline.json rather than by
rendering. The three that remain are 9.6, 11.6 and 9.9 s apart, which is inside the window but far enough
that the framings differ; the gate on the runner is the judge of those and the run after this one is what
says whether they pass.

## The cut that came back from the renderer, 28 Dec

The first full render (run 52306024056) passed the gate, ran 96 shards with no failures, composed and
released: 1080x1920, 24 fps, 3577 frames, 149.04 s, -21.2 LUFS, true peak +0.1 dBTP, no black frames.

Two lines were mis-cast, seen on frames out of the delivered file. Line 9 ("He did not say anything")
is the man's back and the camera pulling off him; it came out on a close view of sails and rigging.
Line 13 ("That is what being towed is. A man seeing you cannot do a thing") is the carved face at the
bow; it came out on a stern gallery. And the span camera built this morning was not in the cut at all:
the schedule picks rigs from each line's own list, and no line named `towSpan`.

Fixed in the cut map: line 9 takes towStern and towSpan, line 13 holds bowFigure for its whole line, so
the face is the shot and it sits long enough to be looked at, line 25 holds towStern for the back that
does not turn. Checked in stills from the page's own renderer at 38.5 s, 58.0 s and 108.5 s: the span
now reads as two hulls, the line and the moon path between them, and the bow figure reads as a carved
face looking back at the lens.

The master's audio was remuxed with the oars limiter chain (alimiter=limit=0.84, -c:v copy): true peak
+0.1 -> -1.4 dBTP, loudness unchanged at -21.2 LUFS, 3577 frames, no black frames.
