# What gets measured, and what proves the number

Every change to this wall is claimed in a number taken out of the film's own renderer, and every
number comes with a control: a second measurement that shows the number is measuring the thing it
says it is. A number with no control is an opinion with a decimal point.

Two frames are the reference for all of this: shot 84 (the wide, 7 m) and shot 90 (the close). A
claim that only holds in one of them is a claim about one frame.

Shot 84 is always the first frame, because the numbers above are measured there and a number is only
comparable to a number taken from the same camera. Every change then gets a SECOND frame that has
never been looked at: a different shot, a different camera height, and where the ledge is in it. A fix
that works at 84 and nowhere else is a fix for 84.

## In the working tree, unrendered (patch at /downloads/runoff-wip.patch)

### 1. The run-off is a texture, not ribbons

Claim: the run-off no longer steps, because it has no geometry edge to step along.

Number: for a stain's left edge, the count of adjacent-row pairs where the edge position jumps by two
pixels or more, divided by the rows it spans. Blockiness is a high count; a soft wash is near zero.

Control: the same statistic on a paint stroke's edge, which IS geometry, and on a patch of the stone's
own grain, which is a texture. If the metric cannot separate those two, it is not measuring blockiness
and the claim is dead. It must come out high on the stroke, near zero on the grain, and near the grain
on the stain.

### 2. The run-off is irregular

Claim: the streaks are not a comb.

Numbers, three of them, because a comb fails on all three axes at once: the coefficient of variation
of the streaks' widths, of their lengths, and of the gaps between neighbouring streaks along a line.

Control: the same three numbers on the render at fa4de87, where widths, lengths and spacing were fixed
by construction, so the control must come out near zero on all three. If the control is not near zero,
the generator was already varying them and the old frame was called a comb for a different reason.

### 3. The tide mark exists and sits at the water

Claim: there is a band of accumulation at the water's own level, darkest just above it, with a clean
top edge.

Numbers: the mean luminance of a horizontal strip 0 to 0.30 m above the waterline, against the strip
0.30 to 0.60 m above it. The first must be materially darker. And the top edge: the largest luminance
step across three pixels at the top of the band.

### 3a. Measured, shot 84, at ab96145

Band top edge: row 1044 in the frame. Predicted from `WATER_LEVEL_Y` + 0.30 m through the camera
(look-at 0.85 m at row 960, 499.7 px/m on the wall face) = row 1065. Off by 21 px, which is 4.2 cm,
inside the band's own +-6 canvas px wobble (3 cm) plus the final blur. So the band is at the water's
level and `WATER_LEVEL_Y` is doing its job: the control is the prediction, not the band.

Contrast, stone only: the strip from the band's top edge down 0.20 m reads 71.9 against 140.3 for the
wall 0.20 m above the edge, so the band is darker by 68.4.

Caveat on the waterline: it cannot be measured off the frame in this shot, because the band's own
darkest part sits just above the water and swallows the step - the strongest downward step lands at
row 1166, 9.8 cm above where the camera says the water is. The waterline here is taken from the camera
model, not the image. A frame where the water reads brighter than the band is needed for that control.

Control, two of them. First, the same two strips in the render at b919b94, which must come out equal.
Second, the constant itself: measure the pixel row of the waterline in the frame and the pixel row of
the band's top edge, convert the difference to metres through the camera, and check it is 0.30 m. That
is the control on `WATER_LEVEL_Y`: if the two drift, the band is at a height that looks right and the
constant is not doing its job.

### 4. The ledge drips instead of continuing

Claim: below the ledge the wall is stained by drips off the lip, not by a continuation of the streaks
above it.

Numbers: the count of distinct dark streaks in the 0.10 to 0.70 m band below the ledge, and the
coefficient of variation of their horizontal spacing.

Control: the same count and spacing for the streaks above the ledge, which come from the lines. Then
the cross-check that matters: the correlation in x between the two sets. A continuation would give a
strong positive correlation; drips give none. That correlation is the actual claim.

## Queued, same discipline

- Ledge joint: mean luminance of the 20 mm strip where the ledge meets the wall against the wall
  100 mm below it. Control: the same strip at x where there is no ledge above it.
- Spatter at the base: count of discrete dark specks per metre in the 0 to 0.3 m band. Control: the
  same count in the 0.3 to 0.6 m band, which should be lower.
- Corner darkening: luminance in the outer 10 per cent of the wall against the centre. Control: the
  same measure on a frame with the overlay switched off.
- Chips on the arris: the number of luminance transitions along the ledge's top edge per metre.
  Control: the same along its bottom edge, which no hand has touched.
- The one-brown pass, and the trap in it: report the stone's luminance, the paint's luminance and the
  frame's mean TOGETHER. The failure mode is the ratio staying at 1.29 while the frame goes dark,
  which looks like progress on the ratio and is not progress. The target is a wider range, not a
  darker frame.

## Rendering

Renders are stopped while the box is saturated by the ad re-render (main, 13:13). Try again when it is
idle; if the browser still will not navigate with nothing else running, it is broken and that stops
the film, so it gets reported rather than worked around.

## The one pass: ledge and wall together

The wall dissolves at a metre and a half (shot 191) and the ledge's end faces go black. Both come from
the same surfaces, so they are one pass and one set of numbers. The wall's course lines are NOT to be
touched: the seam main read as a wire is the ledge's top edge, and the fix is the joint, not the courses.

### 5. No face of the ledge falls into black

Claim: the ledge's end faces are shadowed stone, not a hard black wedge.

Number: the mean luminance of each ledge block's end face, against the front face of the same block and
against the wall behind it.

### 5b. Discriminators run, shot 191

Hemisphere ground 0x2a2620 -> 0x5a4430 and intensity 0.18 -> 0.30: the end face moved 34.0 to 35.3
(ratio 0.25 to 0.26), the wall's shadowed band 108.0 to 108.7, the band's contrast 68.4 to 68.5.
Reverted. A face that takes a 67 per cent lift on a ground colour twice as bright and moves by 1.3 of
255 is not being lit by that light.

Unlit flat material over the whole ledge: the end face reads 98.8 against 104.9 for its own front face,
a ratio of 0.94. So the surface is there, it is a ledge surface, and its colour and map are correct.
What is zero is its LIT shading - and a hemisphere light cannot give zero to a face of any orientation,
which leaves the third candidate: the shadow term being applied where it should not be, i.e. ambient
being multiplied by the shadow map somewhere in that material's shader.

### 5c. Closed: the end face is stone in shadow, at 858ee65

A black wedge has a floor near nothing and almost no spread. A shadowed stone has a floor well above
nothing and grain across it. Fifth percentile and interquartile range, shot 191:

- end face: p5 39.0, IQR 11.0, mean 63.6
- wall's shadowed band: p5 61.0, IQR 57.0, mean 119.2
- ledge's lit front face: p5 102.0, IQR 28.0, mean 138.3

The floor at 39 is the result that matters: nothing in the face is near zero any more. The raw spread
comparison is not like for like - the wall's band spans a vertical gradient, so its IQR is mostly that
gradient - so the spread is read against the lit front face scaled to the face's own luminance: 28 x
(63.6/138.3) = 12.9 against the face's 11.0. Same family. Item 5 is closed on the floor and the
scaled spread, not on the 0.6 ratio, which compared two surfaces that do not face the same way.

### 5a. Baseline, shot 191, at 899278d

The ledge's end face reads 34.0 against 137.1 for the front face of the same block: a ratio of 0.25.
The wall beside it reads 160.2, and the wall's own shadowed lower band reads 108.0 against that, a
ratio of 0.67. So the end face sits at a quarter of its block while shadow in this frame does not go
below two thirds. It is a black wedge by the test above, and the pass has not touched it yet.

Control: the same ratio on the wall's own shadow side in the same frame. A ratio the wall's shadow side
does not reach is a black wedge, not a shadow. Shot 191, where the face is 30 per cent of the block.

### 6. The joint at the ledge's top is a joint, not a line### 6f. The silt, measured where it can be seen

Shot 84 cannot measure the top surface: it is one to two pixels there, and the peak per column in those
rows is the stone above the silt, not the silt. The measurement belongs in shot 191, where the top is a
large surface. There, along x 760-1060 at three depths:

- row 1180 (deep, against the wall): dark runs 81, 18, 11, 6, 4; light runs 66, 36, 34, 24, 16, 4
- row 1210 (mid): dark runs 31, 5, 5, 5, 5, 5, 4, 2; light runs 79, 49, 33, 19, 16, 15, 15, 4
- row 1240 (near the lip): dark runs 44, 3, 1; light runs 141, 72, 33, 6

Long-tailed on both sides in the deep and mid bands, which is an interrupted deposit rather than a
stripe. The one clustered set is the mid-band dark runs at 5, which are the tails of the tongues - even
widths there are the thing to fix next, not the depth.

Shot 84's control still stands for the line as a whole: silt 149.1/30.6 against the same rows on the
wall at 173.6/6.0.

### 6e. Run lengths: a worn edge, not a dash pattern

The spread alone cannot tell a broken edge from a striped one, because a regular alternation of two
values has a large spread and is still a pattern. So threshold the peak brightness per column along the
arris at the midpoint of its range and list the run lengths of lit and dark separately. A worn edge has a
long tail on both sides; a pattern clusters around one length on both sides.

Shot 84, x 660-850, threshold 150, 82 per cent of the columns lit:
- lit runs, longest first: 67, 51, 13, 8, 7, 4, 4, 3 - mean 19.6, sd 23.3
- dark runs, longest first: 15, 8, 3, 3, 2, 1, 1 - mean 4.7, sd 4.7

Both spreads are at or above their means, so neither is clustered: two long intact stretches of 67 and 51
columns, one 15-column bite and a scatter of small ones. That is a worn edge. A dash pattern would have
had both sds well under both means.

### 6d. The wire is the arris, and it is uniform by construction

Raycasting (700, 955) in shot 84 - the brightest row in the ledge's own column range - returns a ledge
block at (0.30, 0.88, 0.75) with normal (0, 0.01, 1): the top FRONT edge of the block, which carries the
worn arris. The arris is a separate mesh, `face(1.22)`, deliberately lighter than the faces either side
of it, one continuous box per block. Measured as a line: peak brightness per column along x 660-850,
mean 172.1, sd 2.1, min 167, max 174. It is the most uniform line in the frame because it is built that
way, and that is the "wire".

The silt cannot break it: silt lies on the top surface BEHIND the arris, so the line it leaves is the
arris's own edge and nothing on the surface changes it. That is why every silt variant measured
identically at that row.

The fix is therefore in the arris, not the top surface: it has to be chipped, broken and varied in tone
along x, so the line reads as the worn edge of a stone rather than a drawn line.

### 6b. Correction: row 1053 is not the ledge's top

Raycasting the running scene at (400, 1072) in shot 84 returns the WALL at (-0.28, 0.64, 0.36): the rows
the baseline above was measured on are the wall BELOW the lip, carrying the ledgeWeather joint, not the
ledge's top surface. The ledge's top is at 0.88 m, which on this camera is row 929, and its face is seen
almost exactly edge-on from 0.15 m above it at 7 m, which is why it reads as a one-pixel line.

So 6a measured the wrong surface. The numbers there describe the joint under the lip and are useful as
that, but they are not the seam. The seam's row is 929.

### 6c. The silt: built, in the scene, and not visible

ledgeTopSilt() builds a plane over the ledge's top with a wedge of silt (deepest at the wall, thinning to
the lip), grain, clumps at irregular intervals and tongues erased through it, at y = LEDGE_TOP + 0.032.
The mesh is in the scene, its texture is 515x184 with alpha up to 233 of 255, and it draws - with
depthTest off it covers rows 1138-1266 in shot 191. With depthTest on it is invisible at both cameras,
through transparent, depthWrite and alphaTest variants alike. Nothing about the surface changed at row
929 in shot 84 (mean 160.2, sd 7.4 before and after).

So the next run's first question is what occludes it, and the probe now answers that in one call:
raycast (400, 929) in shot 84 and read the chain. Do that before touching the texture again.

### 6a. Baseline, shot 84, at d0c7ecb

The seam at the ledge's top is at row 1053 and reads mean 165.9, standard deviation along x 7.9.
Course joints at mid-wall read 127.2 (sd 17.1), 145.5 (sd 34.5), 131.2 (sd 19.8) and 156.9 (sd 19.2).

Two things follow. The seam is BRIGHTER than every course joint on the wall, not darker, so the wire is
a light line rather than a dark one: it is the ledge's own top face seen edge-on at this camera, a
uniform bright band with nothing on it. And its standard deviation is a third of a course joint's, so it
is the most uniform line in the frame. The joint it needs to become is darker and much less even.



Claim: the seam where the wall meets the ledge's top is broken by shadow under the lip, dirt in it, and
stones coming down into it.

Number: the luminance along the seam's row - its mean just under the lip (must drop) and its standard
deviation along x (must rise, because the seam is no longer uniform).

Control: the same two statistics along a course joint at mid-wall, which is a real joint and already
reads. If the seam's numbers land on the course joint's, the seam is a joint.

### 7. The masonry reads at a metre and a half

Claim: the stones' joints and arrises carry the wall at close range, not only the courses.

Numbers: across a vertical scanline over 0.5 m of wall, the count of distinct edges and the mean
luminance step across them, in shot 191.

Control, two of them. First, the same count and step in shot 84 at eight metres, where the wall does
read: if 191 comes out far below 84 the wall still only exists at one distance, whatever it looks like
at 191 in isolation. Second, and this one pins the count to the geometry rather than to static: the
number of edges in that half metre must match the number of course joints the wall actually has there,
taken from the scene, not from the frame. Noise is edges, so a count that rises without the geometry
rising is texture being paid in static rather than masonry, and it fails.

### 8. The ledge's face is not empty

Claim: the band the ledge puts across a third of the frame carries as much incident as the wall.

Number: the standard deviation of luminance across the ledge's front face, against the same statistic on
the wall beside it, in shot 84.

Control: the wall beside it in the same frame. A face smoother than the wall it is cut from is the empty
middle, and no amount of the band's paint fixes it.

## Where the one pass stands, 15:52 at d30b102

- Item 5, the ledge's end faces: CLOSED. End face p5 39.0, IQR 11.0 at mean 63.6 after the bounce off the
  water (37.1 -> 63.6, ratio 0.25 -> 0.46), with the front face unchanged at +0.1 per cent and the tide
  band's contrast intact at 68.4.
- Item 6, the joint at the ledge's top: the seam everyone was looking at is the ARRIS, the block's top
  front edge, a separate mesh deliberately lighter than the faces either side. It is now a run of segments
  with bites, densest at the block ends: line sd 2.1 -> 10.7 with the max held at 172 against 174, and the
  run lengths are long-tailed on both sides (lit 67, 51, 13, 8, 7, 4, 4, 3; dark 15, 8, 3, 3, 2, 1, 1), so
  a worn edge and not a dash pattern.
- Item 6, the silt: in. A wedge deepest at the wall thinning to the lip, a wandering inner boundary,
  tongues with long-tailed widths, three-scale grit, clumps at irregular intervals, and deeper under every
  arris bite. Shot 84's line 173.6/6.0 (wall control) -> 149.1/30.6.
- Item 7, the masonry at a metre and a half: NOT STARTED. The stones' joints and arrises still have to
  carry the wall close up; the edge count against the geometry control is unwritten.
- Item 8, the ledge's face: the three-scale grain is in (blotch sd 15.58 -> 8.98), which is the grain half
  of it. The incident half - a face as varied as the wall beside it - is not measured yet.
- The joint where the top meets the wall: p5 34.0, IQR 75.0, mean 98.2, so stone in shadow and not a
  wedge. Left alone deliberately.

## The one-brown pass, written before its code

The frame reads as a sepia render of three objects: a brick wall, a wooden shelf and a dark pool, with pale
worms painted on it. The paint is at the albedo ceiling (0.95), so whitewash cannot be made to read white by
brightening it - the stone comes down, or the light comes up - and the trap is that dropping the stone's
albedo without raising the light just makes a darker frame with the same ratio. Every claim below has a
control, and every one is measured on shot 84 and on a frame nobody has looked at yet.

### 9. One brown, not three

Claim: the stone, the ledge and the cup are one material family under one light, not three browns.

Number: the spread of hue across the stone's pixels - the standard deviation of hue angle over every pixel
in the wall, the ledge and the cup above a luminance floor.

Control: the same statistic across the paint, which is lime and should stay outside the stone's family. If
the paint's spread moves with the stone's, the metric is measuring the light rather than the material.

### 10. A wider value range, not a darker frame

Claim: the gap between paint and stone widens without the frame going dark.

Numbers, two of them, because either alone can be gamed: the ratio of the paint's mean luminance to the
stone's, and the frame's own mean luminance.

Control: the frame's mean. A ratio that rises while the mean falls is the trap - it is a darker frame, not a
wider range. The target is ratio up with the mean held within a few points.

### 11. The key has a direction

Claim: the light comes from somewhere, so the wall's luminance runs in a direction across the frame rather
than sitting flat.

Number: the slope of a plane fitted to the wall's luminance over x and y, and the fraction of the wall's
variance that plane explains.

Control: the same fit on the stone's own grain (high-passed), which has no direction and must come out with
almost no slope and almost no explained variance. If the grain's fit explains as much as the wall's, the
number is measuring texture.

### 12. The shadow side carries sky, not black

Claim: the shadow side is blue-ish because it sees the sky, not merely dark.

Number: on the wall's shadowed side, the blue channel minus the red channel, meaned.

Control: the same difference on the lit side, which is warm and must be negative. A shadow side that is not
bluer than the lit side is not carrying sky.

### 13. The sky, the water and the cup are in the frame

Claim: the frame is a place, not a wall with a shelf on it.

Numbers: the fraction of the frame each of the three owns, and each one's mean hue - three areas with three
hues, not three areas of wall.

Control: the wall itself, which should be the largest single area. If the sky and the water both read as the
wall's hue, the pass has re-valued everything into one material and the claim fails.

### 14. The dates are paint

Claim: the years are painted, so they sit inside the paint's value range rather than reading as grey type.

Number: the years' mean luminance against the paint's mean luminance, and their hue spread against the
paint's.

Control: the paint. If the years' hue spread is tighter than the paint's by a wide margin, they are type.

## What a shot costs, measured at 23:00

Shot 84, 1.5 seconds at 24 fps, 36 frames, rendered end to end and encoded:

- 9 frames a session, four sessions appended by index, 67 seconds of rendering each plus a 35-second build
- 7.4 seconds a frame at 1080x1920 with the full grade chain
- 1.500 seconds of video, 36/36 in the manifest, consecutive frames differing by a mean of 0.038 with no
  jump and no duplicate
- about seven minutes a shot including the builds

The plate is 137 seconds over 91 shots, so a film is roughly seven and a half hours of wall clock at this
rate - not the one hour forty-five the per-frame figure implies on its own, because the builds do not
disappear when frames are split across sessions. That is the number for the four-a-day question, and it says
the renderer is not what stands between here and four films: a film is 91 shots and the judging is the cost.

## The cast test still, measured (21 Dec, 09:00-09:35 run)

The test: one figure at the height it will be seen, drawing a brush level, to answer main's acceptance
question - does a silhouette read as a person doing a thing.

**Verdict: it does not pass, and the reason is measured rather than argued.**

| quantity | measured | a person |
|---|---|---|
| figure height in frame | 950 px of 1920 | - |
| torso mesh (own geometry) | y 0.72-1.44 m, 0.425 m wide | - |
| head (own geometry) | y 1.44-1.72 m, 0.286 m wide | ~0.155 m |
| head width / body height | 0.166 | ~0.090 |
| head width / torso width | 0.67 | ~0.35 |
| shoulder joint from centre | 0.657 m (span 1.31 m) | ~0.45 m span |

Control: the same rig at the same camera with the head hidden reads no worse as a bottle, so the head
is not what is failing; the ratio of head width to torso width is. At 950 px the figure is a body with
a head two-thirds the width of its torso, a torso of constant width from shoulder to hip, and a
shoulder span 76 per cent of its height. That is a toy proportion, and at this size a toy proportion
reads as an object. The rig is correct for the other films, where the figure is a fraction of this
size in frame.

**Faults found and fixed on the way, each one real:**
1. No ground. The wall set is a wall standing in water; the figure's legs were under the water plane
   and it read as a torso floating. A slip now stands at the wall foot (test-only geometry, behind
   `actor=1`). Every one of the 35 people shots needs this to exist as a set item.
2. The rig is built in 4.215 local units and was being placed at 4.215 m: the figure filled the frame.
   Scaled from its own measured bounding box to 1.72 m, the same way `makeBlockActor` does it.
3. `worldBox(rig.torso)` returned a box containing the head and both arms, because the rig parents the
   neck and head under the torso. Measured from the torso's own mesh it is 0.425 m wide, not 0.798 m.
   Any proportion measured off a group in this rig has to name its own meshes.
4. The head was hidden and replaced by a rounded skull at the head's own centre (r 0.149 m) with a neck
   from 1.411 to 1.488 m. It is in the scene at the right place; against a dark wall at night a black
   head does not separate from the wall, which is the second half of why the outline stayed a bottle.

**Not done, and named rather than guessed at:** the arm pose. `rightArm.sh.rotation.x = -1.15` is set
and reads back as -1.15, but the arm does not swing forward in the frame. The brush was placed from the
elbow's world position and lands at hand y 0.80 m, which is a hanging arm's hand height, not a raised
one. So either the shoulder group's rotation is not reaching the limb meshes or the limb is parented
somewhere that ignores it. Until that is settled the action has not been tested at all.

## The arm question, settled (21 Dec, 09:38)

Main's read was that the arm never swings. It does. The measurement:

| pose | elbow world y | elbow world z |
|---|---|---|
| shoulder rotated -1.15 | 1.224 m | 0.725 m |
| rotation zeroed, same frame | 1.069 m | 1.000 m |

The elbow rises 0.155 m and travels 0.275 m toward the wall when the rotation is set, and seven meshes
ride the shoulder group. So the rotation reaches the object being rendered and nothing overwrites it.
The frame read as a hanging arm because from behind a forward-pointing arm foreshortens to a stub, and
a stub at the shoulder is indistinguishable from a hanging arm. **The action was never visible because
of the camera, not the pose.** Any test of the action has to be shot from the side.

The silhouette is now flat black (`MeshBasicMaterial`), not a lit standard material: no highlight, no
shading, so the figure is an outline and cannot read as a lit slab.

Still open: the head. The skull is in the scene at the head's own centre (1.578 m, radius 0.149 m) and
the torso's own mesh ends at 1.441 m, but the frame shows a flat top at the head's height, so a mesh
that is not the head is covering it - the coat's collar is the candidate. Named, not yet confirmed.

## The A/B: the Quiet Hour's cast, stood at this wall (21 Dec, 14:10)

Main's instruction: take the figure that already reads, put it at this wall at this camera, and measure
the delta rather than guess at it.

The cast does load into this scene - `src_shared/cast.js` + `/assets/cast/`, 59 meshes, head, both arm
pivots and both legs present, measured 1.76 m tall standing on the slip - but it arrives mis-assembled:

| what the frame shows | why |
|---|---|
| the cap floats ~0.2 m above the skull | the head is lofted by `makeActor` and the cap is not re-seated on the new skull |
| no hair mass at all | `applyHair` runs inside `makeActor` and produces nothing visible here |
| no arms visible | the arm pivots exist; the sleeve and hand geometry is not where the frame can see it |
| the body is a stack of boxes | coat, trousers and collar are the model's own painted parts |

So the A/B does not support "copy the figure and the problem goes away". The Quiet Hour's figures read
because of the whole assembly - hair mass, seated collar, framing, and a figure that is never this large
against a hard-edged wall - not because of the model on its own. Dropped into this scene at 950 px, the
same model reads as a coat stand with a head.

The one thing the A/B does confirm is main's prediction about the mechanism: in a 1:1 crop of the finished
film, the hair mass is the dark band between cap and shoulders that says "head" at any size, and this
scene's figure has none.

## The magenta frame (21 Dec, 14:22): what the head actually is

Main's instrument: render the hair in solid magenta, nothing else changed, one frame. It answers three
questions that box arithmetic cannot - is the mesh there, where is it, how big is it.

**The answer: the hair mass is in the scene, it is exactly the dome, and it is where the head is.**
`head-magenta-test.png` shows the whole visible head filled magenta and nothing else magenta anywhere in
the frame. So the "bald skin dome" was never skin. It was the hair mass, lit warm by the lamp, and the
dark ring around it was the rim where the lamp does not reach. Four renders were spent "covering" a head
that was already covered.

What that leaves, and it is a much smaller problem:
1. **The hair reads as skin because of its value under the lamp.** A warm brown at this exposure is the
   same colour as lit skin. It needs to be dark enough that no lamp makes it skin - near black.
2. **The cap's transform is wrong, not its coverage.** Parented to the head it disappears from the frame,
   so its local position is inside or behind the skull. That is a local-space number to measure, not a
   world-space one to guess.

The lesson worth keeping: when the same measurement keeps agreeing with itself and the picture keeps
disagreeing, the measurement is measuring the wrong object. A one-colour frame found in one render what
four box measurements could not.

## The villager's head and wig (21 Dec, 19:36): three numbers and three controls

Main's order was head to about 20 per cent, shoulders narrowed until the head is not swallowed, then his
wigs on that head with no bare scalp from behind. Each line below is a measurement with the frame that
controls it.

| change | number before | number after | control that proves the number is about the thing you can see |
|---|---|---|---|
| head height | 0.288 = 14.4 % of figure | 0.372 = 19.8 % of 1.875 (headS 1.4) | PROP reads the skull mesh, not the box around the hair |
| shoulder span | 0.853 world at shoulderK 1.0 | 0.737 at shoulderK 0.80 (1.9 head widths on the frame, the reference sheet's villagers are 1.78) | the same diag at both settings moved with the pivots |
| wig width | 0.773 raw, seated at the skull's width 0.479 | 0.731 = 1.08 x the skull's **corner radius** 0.339 | at 1.02 x the half-width 0.24 the box's corners poke through: the back frame showed a tan band 0.06 wide across the skull |
| hair liner (his crownCap) | 0.473, narrower than the skull | 0.718 = 1.06 x the corner radius | before: tan band across the back of the skull; after: no skin anywhere in the back frame |
| wig vertical | 1.10 x | 0.70 x | at 1.10 the fringe covers both eyes; at 0.70 both eyes and the mouth are clear |

**The black band at the top of every frame is named: a tree canopy, 1.7 units from the lens.** A raycast
through the top-left pixel of the shot returns a BoxGeometry coloured #15803d, the underside unlit
(0,12,0), child of the village group at (6, 0, 14.2) - the tree beside the old camera at (7.2, 1.35, 14.2).
Hiding the sky dome did not remove it because the sky was never in front of it. The camera moves to
(7.2, 1.4, 12.8), where the same ray hits the sky dome at 108 units.

**What the 1.02 figure in the brief could not do:** a wig scaled to 1.02 x the head's half-width sits
inside the corners of a box head. Covering a box needs 1.02 x its corner radius, which is 1.41 x the
half-width. That is why the first "correct" shell showed skin from behind.

## The hairline and the shoulder wedge (21 Dec, 19:39)

**Main's reading was right: the mushroom was the 0.70, not the liner.** The wig is back at full height
(1.10) and the fringe itself is shortened - the lower edge of the front strands is lifted to the brow,
1298 vertices moved, the lowest front vertex 1.262 -> 1.729 (the brow, read off the eye meshes' top plus
0.04). Crown untouched. Control: at 0.70 the same wig reads as a flat brim with hair hanging off it; at
1.10 with the fringe lifted both eyes and the mouth are clear and the hair keeps its mass. From behind the
shell is closed: no skin, no disc.

**The pale wedge at the screen-left shoulder is the shirt's own shoulder corner.** A raycast through it
returns the torso mesh - white, the fine grid map, an ExtrudeGeometry 0.441 wide and 0.268 deep whose top
sits 0.038 above the coat sleeve tops and whose inner edge stands outside them, so the pale shirt corner
shows above and beside the blue sleeve. Two controls: hiding that mesh removes exactly that region of the
frame (diff bbox 301,746-614,1277) and hiding the white base body cylinder changes nothing at all (diff
bbox empty - it is not drawn). Fixed by tucking the shirt inside the coat: 0.93 x and 0.88 z about its own
centre, 0.015 back. Torso 0.441 -> 0.408 wide, 0.268 -> 0.240 deep. The sleeve now covers the shoulder.

## The fine grid on the face is shadow acne, not a texture

Measured before the fix, on the cheek under the right eye (a 54x37 px box at 533,670 in the
1080x1920 frame), against the frame main was sent at 19:39:

| frame | mean | sd | pixels more than 3 off the box median |
|---|---|---|---|
| control, shadow map 1024, bias -0.0008 | 116.25 | 5.05 | 904 of 1998 |
| normalBias 0.06, shadow map 2048 | 120.41 | 2.75 | 186 of 1998 |

The hatch drops 79 per cent and the skin goes flat. Cause: the sun's shadow map is 1024 over a
24-unit box, so one shadow texel is 0.047 units, a tenth of the head's 0.48-unit width; a box head
then self-shadows in a grid. Depth bias does not fix acne at that texel size, normalBias does.
Both values are now the scene's defaults, not flags.

## The pale slab behind the hair is the fountain's column, not the villager

Named by hiding the actor: with `noactor=1` the slab pixels become village, and the object the probe
hits at that pixel is a `#cbd5e1` CylinderGeometry at 14.4 units. It is the fountain's central
column, and the fountain's water ring is in the same crop, at screen-left. Hiding every white actor
mesh leaves it in place, which is why the wedge hunt did not find it: it was never the actor.

The fix is placement, not geometry: the figure stands at vx 3.5, vz 6.0 with the column directly
behind his head from the comparison camera. Camera (8.3, 1.35, 11.5) looking at (3.5, 0.95, 6.0)
puts the column clear to the right of the head at the same figure size.

## Arms down: the walk's forward swing was what put the sleeves across the chest

The builder hangs each sleeve under a shoulder pivot (blockbody's buildArm: sh at th - 0.16, upper
sleeve below it). The scene then rotated both shoulders 0.55 rad forward for a walk, and from a 3/4
camera a 31.5-degree forward swing projects as a plank across the chest with the hands out in front
of the hips. Measured in the arms-down frame: shoulder swing 0.06 rad, splay 0.07 rad, hands at
x 3.22 and 3.78 against a figure centre of 3.50 and a hip span of 0.43, so each hand sits 0.065
outside the hip edge, at y 0.75 against a hip height of 0.85. Sleeve geometry untouched.

## The crowd: twelve off the six wardrobes

Placed on the plaza between the fountain's basin (radius 2.3) and the plaza edge (9.6), on the path
mouths and at the fountain edge, in the +x/+z quadrant the comparison camera sees. Twelve actors,
six wardrobes, twelve distinct rotations (none repeated), all dressed through the one dressActor
pass so a crowd villager wears exactly what the single villager wears. Camera (10.2, 2.5, 14.6)
looking at (3.6, 1.15, 6.4), fov 38.

## The long wigs: the fall shortened to the coat line and set clear at the depth

dark_clip and twilight hang to y 0.724 on this rig, past the coat's back line, and the fall crossed
the shirt's back plane (z -0.136 in the actor's own frame), which is where the pale grid speckle on a
long-haired villager came from. Two moves at the wig, both in dressActor: 270 fall vertices lifted to
y 1.026 (the shirt's hem plus the belt), and 857 fall vertices set 6 mm outside the shirt's back
plane, so the fall and the garment never meet. Back view at 4.8 units: no speckle.

What is still pale on that back view is not the hair fighting the shirt. Below the fall the shirt's
own back is visible, which is correct, and the light streaks inside the hair are his texture:
assets/hair_app/dark_clip.png is 7.8 per cent pixels above mid-grey.

## The first row of the town: 28,034 triangles, 29 ms a frame

Measured on the comparison camera (10.2, 2.5, 14.6 looking at 3.6, 1.15, 6.4, fov 38) at 1080x1920,
twelve villagers in the square, the town either off or on, same frame, same settings:

| scene | triangles | render time, one frame |
|---|---|---|
| control, town off | 252,244 | 496.4 ms |
| with 14 buildings and 6 props | 280,278 | 525.5 ms |

So the row costs 28,034 triangles (+11.1 per cent of the scene) and 29.1 ms a frame (+5.9 per cent).
Loading the eighteen GLB files takes 514 ms once, at scene start, not per frame.

The models are Kenney city-commercial, scaled to a target height between 5 and 12 units, placed on an
arc at radius 21 with up to 2.7 units of depth jitter so the row is not a flat wall, each turned to
face the square, never the same model next to itself. One atlas material each, which is why the cost
is this low.

## The demo scene's flower cubes are gone

Sixteen coloured boxes (four patches of four at the four corners of the plaza) were the studio demo's
placeholders, not props. Removed from buildVillage. Real objects stand at those corners now: a bench,
a market fruit display, a stack of crates and a chair, with a shopping basket and a till beside the
table. Seven downloaded models, 2,279 triangles, listed in CREDITS.md.

## Two rows, two kits, tinted: 43,365 triangles, 103.6 ms a frame

Main's four faults at 20:15, and what each cost.

The crowd came off the long wigs. dark_clip and twilight are out of the wardrobe table until their
shell is right; the twelve villagers now wear katrina, straight and princess. A short-hair crowd reads
better than eleven villagers and one black smear.

One kit was one wall. A second kit (Kenney city-suburban, twelve models, 15,403 triangles) and a second
row at radius 31 behind the inner row at 21, heights 5-12 inside and 9-17 outside, with depth jitter in
both. Every building is tinted from the Poly Haven facade palette already in assets/tex - beige, clay,
brick, concrete, white - which multiplies its atlas and breaks the grey.

The props were the wrong scale. Bench 1.6 to 0.85, fruit display 1.7 to 0.95, crates 1.5 to 0.75, chair
1.6 to 0.85, basket and till 1.6 to 0.8, against a villager 1.87 units tall.

His house was flat. buildHouse now adds eaves that overhang the wall, a cornice, a sill under each
window, a canopy over the door and two steps up to it. Same roof, same window, same flower box.

| scene | triangles | render time, one frame |
|---|---|---|
| control, town off | 252,104 | 496.2 ms |
| two rows, 24 buildings, 6 props | 295,469 | 599.8 ms |

24 buildings and 6 props: 43,365 triangles (+17.2 per cent) and 103.6 ms a frame (+20.9 per cent).

## Shop fronts, and the last environment increment

Ground-floor shop fronts on the inner row, from Kenney's building kit (wide glazing and a door) and
fantasy-town (banners as hanging signs): a glazed band and a door across each base, a banner above.
Scaled against the villager at 1.87 units.

Two more of main's faults closed. The near blank wall: the inner arc ran from 55 degrees, which put a
building's blank side square in the camera's face; the arc now starts at 100 degrees at radius 24, so
no building presents a side to the lens. His blue house: the tree that hid the new eaves moved from
(-8.8, -8.5) to (-5.6, -13.4), so the overhang, cornice, sills, canopy and steps are all visible, and
his blue stays.

Final cost of the town as it stands: 252,104 triangles and 496.2 ms a frame without it, 296,793 and
581.8 ms with it - 44,689 triangles (+17.7 per cent) and 85.6 ms a frame (+17.3 per cent) for 23
buildings, 13 shop fronts and 6 props. Noted, not optimised: main's call at 20:16 is that the town is
good enough to put a story in.

## Painted sign bands, not pennants

Main at 20:18: the red, green and yellow hanging flags above the shop fronts read as a medieval
festival and were the loudest colour in the frame. They are out, and the banners are gone from the
assets folder with them.

In their place, a painted sign band across the grey strip between the glazing and the first floor:
2.0 x 0.5 units, a canvas texture with an invented name in the register this street already speaks in
- HALIM, THE KETTLE, FINE CLOTH, NOOR, TIN & TAR, BAKER, RADIO, SALT, COPPER, MERCER, OYSTER, FIG,
PLAIN DEAL, ALMOND, ANCHOR, SISTERS. One band and one name per building on the inner row.

The frame cost, measured three times each on the same frame, because one sample on this box is noise:

| scene | runs | median |
|---|---|---|
| control, town off | 485.4, 461.5, 453.3 ms | 461.5 ms |
| town, signs in | 678.3, 619.9, 615.5 ms | 619.9 ms |

So 158.4 ms a frame (+34.3 per cent) for 23 buildings, 13 shop fronts with sign bands, and 6 props,
43,417 triangles on top of the scene's 252,104. Earlier single samples read 496.2 and 581.8 ms for the
same comparison, which is why the three-run median is the number to quote. Not optimised: main's call
is that the town is good enough to put a story in.
