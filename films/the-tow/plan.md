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
