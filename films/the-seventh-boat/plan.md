# the eight lines with no set, and what each actually needs

Main's order: no new families unless a line cannot be carried any other way. Costs are hands-on set
time, cut work excluded.

| line | what the line is about | the picture | cost |
|---|---|---|---|
| 6 | she closed the curtains on the harbour side | the room, closed | built; 2 passes (15 min) |
| 20 | he keeps them open | the same room, other state | 0, it is the parameter |
| 7 | seventeen, his name read at the boathouse | a doorway with light coming out and a boy outside it in the dark | 30-60 min, interior template |
| 8 | the tin, the oldest fisherman draws | an insert: tin on a table, a hand, one lamp | 20-30 min on top of 7; the tin is the one prop to find or name missing |
| 11 | the fog came in, then six lamps | fog on the harbour, one lamp hidden | 30 min, a state |
| 14 | something said his father's name under the hull | waterline rig, camera at the water looking up at a hull | 20-30 min |
| 15 | the town below, lit | the town that exists, mirrored under the water plane, dimmed, bent by the water's own normal map, shot from just above the surface with the gunwale in frame | 1-2 h, no new family |
| 21 | the wall at night, counting the lamps out | night state on the harbour, wall rig, lamps going out | 30 min, shared with 11 |

Total 3-4.5 h, no new family. Three of them (fog, night, six lamps) are states every later film inherits.

Line 15 is the one that could be wrong: if the mirrored town reads as a reflection rather than a place,
the fallback is a shallow sea floor (hull's shadow on weed, a glow from below), 30 min, honest but
weaker. Show the first frame of the mirror before building anything on it.

## Order of work

1. Curtain's three fixes, in this order: light from the room side, bow the panel so its silhouette is a
   curve, overlap the closed pair by 6 cm. Do not touch the material until the light is right.
2. Beat sheet with a reason per beat, then the cut off it. The rig rule is automatic but a beat can
   override it; the reason column is written by hand. Build the template against this film's own 23
   beats, so the template and the film are one pass.
3. Wire align_words.py into buildcut and make the pipeline refuse to encode when words land on silence.
   Measure the aligner on the continuous read before trusting it; if it is worse than on per-line clips,
   say so and go back to per-line clips with a 160 s film.
4. The eight lines above, cheapest first.

## Owed: the character kit, once, for every film (24 Dec)

A torso is one flat quad, and one flat quad is one value however it is lit: a light two metres away
falls off almost not at all across half a metre of board. So the values that make a body read have to
come from the garment and the geometry, not from the light. Measured tonight on the open-state shot:
raising the material floor flattened the figure (spread across the torso fell to 8.3 of 255), and a
point fill at the camera landed (+3.8 on the mean) without making any gradient at all (8.3 to 7.9).

Do it once in `films/_shared/characters.js`, so every film gets it:

- a yoke across the shoulders and upper chest, a value lighter than the body
- a hem band, a value darker than the body, already there on the jumper and too small to read
- a side panel or a seam, so the silhouette has an edge for light to fall across
- the sleeve needs a bend or a cuff rather than one box: it is the darkest large shape in a frame and
  lifting its colour only makes a lighter bar

Check it on the darkest rig in the film, not the brightest, and measure the spread across the figure
rather than the mean: a handful of values across a body means a box, whatever the average says.

A first attempt at the yoke measured sd 13.1 to 14.2 and range 41 to 44 on that shot. It was reverted
rather than kept: a third of the job left in the shared kit is a regression risk for the other films.

## Order of work from 25 Dec (main's call, 24 Dec 21:18)

1. The character kit: a yoke, a hem and a side panel, and a sleeve with a bend or a cuff, done once in
   `films/_shared/characters.js` so every film gets it. Check it on a close rig at night, not a wide one
   in daylight, and measure the spread across the figure rather than the mean. Main has put this ahead of
   the remaining pictures, because a close shot is worth more to a film than a seventh wide.
2. The open state's second distance and the sleeve.
3. The four remaining pictures: 21 (the wall at night, lamps going out), 11 (fog), 7 (the doorway with
   light), 8 (a hand and the tin - the tin is a prop no kit has; name the missing piece, do not model it).
4. Load time: ship and house textures, one group at a time, page-ready measured after each change.

Settled on 24 Dec and not to be reopened: the motion sizes stay as they are. Median 26.08 with pans of
about 17 degrees reads as a drift when checked a quarter second apart, not a whip, because the number is
accumulated over the whole shot.

## Line 8, the tin: found, in the repo, not yet shot (25 Dec)

The bounded search found a tin: a CC0 button tin from 3dassets.dev (608 triangles, metal body and an
ivory inner, no textures), committed as `assets/tin.glb` and loaded in `index.html` as `TIN`. It reads
as a tin at insert scale: the frame at `door-tin` work shows a round metal tin with pale contents.
Scaled to 0.16 m across, material roughened and darkened off the kit's near-white default.

Two things stop line 8 being shot:
1. The kit has no hand. The characters' arms end in blocks; at insert scale a block is not a hand, and
   building one from primitives is the hand-modelling rule. So "a hand and the tin" cannot be shot as
   written, and the insert has to be the tin alone.
2. No camera for it reads yet. Against the lit doorway the tin sits on a flat brown fill and the shot
   loses all depth; on the quay coping the nearest hull and mast get in front of the lens. The rig
   `tinInsert` exists but the composition needs another pass with the harbour behind it and nothing
   between the lens and the tin.

Line 8 stays `set: missing` in the cut map: 5.6 s of 136.04 s, 4.1%.

## The doorway's interior, 25 Dec: what the measurement found

The threshold light works and it is measured: on frame doorK, mean brightness across the stone at the
threshold is 141 and it falls to 30 within two metres. That is a pool, not a wash.

The room behind the opening does not work, and the reason is not a value. The kit building's harbour
face at z 8.10 is solid: there is no hole in it. So the four interior surfaces placed behind that face
are occluded by it, and what the frame shows through the opening is the building's own front face lit
from outside by the threshold light, with the jamb bars standing on top. No amount of falloff on those
surfaces changes the picture, because they are not in it.

The fix is geometry, not lighting: either a hole cut in the building's face, or the room built as a
stage flat in front of the face with the jamb around it. Both are the next pass.

## Line 8, 25 Dec: the insert as a small dark object

The first cut with line 8 in it had the tin filling two thirds of the frame: a near-white drum on a
near-white coping, the same value front and back, so it did not read as metal at all. It was also a
macro of a drum, which is the wrong shot for a tin of name slips.

What the frame measures now (1080x1920 still at the `tinInsert` rig): tin body luma 30, the coping
either side of it 136 and 138, the folded slip 183. The tin is the dark object and the slip is the
bright thing on it.

Three changes got there:
- the camera pulled back to `p [-1.95, 2.32, 4.10]`, `look [-1.95, 1.92, 2.28]`, fov 30, so the tin
  is a small object on a wide coping with the ships behind it;
- the open top was catching the quay lamp from above and read as a lit cream disc, the same value as
  the coping behind it. The quay lamp drops to 1.2 on this shot and the tin's own light sits at rim
  height in front of it, so the inside goes dark and only the near face and the slip catch light;
- the paper is one folded corner, 0.050 x 0.062 with a 1.8 mm crease, standing out of the rim. The
  previous 0.026 slip was too small and too stiff to read as paper.

The composition still carries a dark bollard at the left edge and the shadowed deck across the lower
third. Neither is a fault: the post is what puts the coping in a quay rather than on a table, and the
deck grounds the frame.

## 25 Dec: what the room broke, and what the encode did

The room built for line 7 is four metres by three and a half at x 2.40, z 9.60, so it spans
x 0.40..4.40 and z 7.85..11.35. Four rigs have their camera inside that box: houseIn, curtain and
curtainOpen, which are the room's window shots and are meant to be there, and figureTest, which was
not. Its four shots - 6, 26, 44 and 65 - were a cream plaster wall filling the frame.

The shards' notflat check caught it on frames 01199 and 01200 (YMIN 218, YMAX 241, YAVG 235, span 22)
and compose was skipped. That is the first time that check has caught anything on CI. It only samples
the first and last frame of each shard, so the other three dead shots would have shipped.

Fixed: figureTest moved to [2.40, 2.70, 7.40] looking at [-1.60, 2.05, 4.60], on the quay in front of
the room with the two figures and the water behind. It also drew no people at all - visibility was
gated to quayMedium - so it does now.

The encode dropped the last frame on the next run: -shortest ends the file at the shorter stream, and
the voice mix is 136.04 s against 3265 frames needing 136.041667 s. The encode is now bounded by -t at
frames/24, and the master verified at 3265 frames, 136.041667 s, 1080x1920.

Open for the next cut: tinInsert is used twice. Shot 24 carries the `tin` state and shows the tin;
shot 63, the reprise at 128.01 s, had no state and played the same camera over an empty coping. Its
state is now set in the timeline. The characters are still boxes with flat faces and slab hair.
