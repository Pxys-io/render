# Does the wall read at 50 px?

The question the film stands or falls on, asked before anything is dressed on the wall.

## Answer

**The band reads at 50 px, and the remembered lines separate at 1080.**

The wall is not a ladder of lines. Two hundred years of marks on one wall are not two hundred
lines: the marks at the base have been painted over so many times that they are one pale band, and
each year that survives as a line is a year somebody still remembers. So the wall is built as three
things in one vertical run, and the change between them is a falloff, not an edge:

- **the band**, the foot of the wall to 2.05 m: 64 strokes on a ladder whose steps grow upward, plus
  a wash under the solid zone. The paint runs to the ground, the way two hundred years of the same
  hand going over the same surface does. At the base the strokes overlap into solid paint; by the top
  they are separate broken marks with bare stone between them.
- **the remembered lines**, 2.12 m to 2.90 m: 8 separate strokes whose spacing opens geometrically
  from 74 mm to 107 mm, each with bare stone under it (the gap is at least twice its thickness).
- **the hero**, 3.12 m: longer, heavier, with 220 mm of bare wall under it.

At 50 px the band is a pale mass across the base of a dark wall and separates at any size. The eye
reads "many marks" from the band and never has to count them.

## The marks are paint, not rectangles

`strokeRibbon()` in `src_shared/surfaces.js` builds every mark as a triangle strip sampled along its
length, not as a quad. Thickness varies along the stroke and is ragged at the ends, the edge wanders
instead of running straight, per-vertex shade darkens the wet edge, and the whole stroke sits off
level by up to 0.9 degrees. Each remembered line is a body ribbon plus two bristle ribbons dragged
past its end. Per-stroke shade runs 0.55 to 1.0, so some marks are noticeably more opaque than
others. A rectangle that measures well at 50 px still reads as a pale card at 1:1; that is what this
replaced.

## The paint sits on coursed stone

The wash is laid in courses, not as one flat sheet: it is thinner over every course joint, with a
lighter lip just above each joint where the brush gathered, and a fine grain along the wall so the
stone's tooth comes through. A joint is a recess, so it stays a faint dark line under the paint: the
joints are drawn through the band as thin ribbons in front of the strokes, and the coursing reads at
1:1 without the band losing its density.

The wash's top edge ends in tongues rather than at one line: high up it is fragments with bare stone
between them, and it only becomes continuous lower down. The one unbroken line across the whole wall
is the 2019 mark, which is the only line the film is allowed to have running the full width.

This has only been looked at in the harness, at 1080, in the harness key. Whether the coursing reads
in the film's own light is still open, and it is the check the wall has to pass before it is dressed.

## Measurements

Harness: `tools/walltest.html`, shot through `tools/walltest.mjs`. Camera 9.2 m from the wall at
1.72 m, 30 degree vertical fov, so the 3.4 m wall is 1324 px tall in the 1080x1920 frame. The 50 px
column is that frame downsampled (Lanczos) until the wall band measures 50 px, then read back up
for inspection. Contrast is the mean row luminance of the wall's lower third against its upper
third, in 8-bit levels.

| lighting | wall at 50 px | upper third | lower third | contrast |
| --- | --- | --- | --- | --- |
| key at full (2.6) | 52 px | 80 | 123 | 43 levels |
| key at 55% (dusk) | 48 px | 65 | 103 | 38 levels |

The band separates in both. A dimmer key lowers the contrast but does not remove the band, which is
the case that matters, because the hold at the end of the film is a dusk shot.

### The lines at 1080

Row-mean luminance through the lines zone (rows 420 to 809 of the frame), wall median 76. Ten peaks
clear median+8: the eight remembered lines plus the hero's lower edge. Peak-to-trough contrast per
line, top to bottom: 29, 67, 35, 55, 27, 24, 23, 40 levels. Bare stone sits between every pair, and
the weakest line is 23 levels clear of the stone under it.

The earlier build drew sixteen strokes of uniform thickness with a 23 mm gap at the bottom of the
zone, which is a line as thick as its own spacing: at 1080 it merged into a second band. Eight lines
with real gaps was the fix, and losing eight of the sixteen was the cost of it.

## What this does not settle

- The year cuts are not on the wall yet.
- The wall has not been seen from the film's own camera at its own timestamps. These frames come
  from the harness, which builds the same `agedWall()` geometry under the same key, but a harness
  frame is not a film frame.

## First look in the film's own scene

`films/the-tide-mark/scene.html` and `scene.js` are the film's own scene: twelve metres of wall,
the water in front of it, the dusk sky from the same HDRI the films use, and the camera at 9.2 m
and 30 degrees. `tools/tidestill.mjs` renders a still of it through that scene.

The first still said the harness was too kind: at 50 px, in the film's own light, the band measured
**darker** than the lines above it, -16 levels at the key and -4 at dusk. That reading was wrong,
and so is the commit message on `72f1f9e`, which repeats it.

**Correction of record.** The band was never failing and there was no inversion. The measuring
script built its rectangles from a pixel-per-metre 3.4 times too large, so the lower-third
rectangle ran off the bottom of the image and wrapped around to the top of it: the "lower third"
was the sea and the sky, not the wall. The wall was fine; the ruler was not. The measuring helper
now raises if any rectangle is outside the image or has a non-positive extent, so a rectangle that
leaves the frame can never again be reported as a number. The helper is `tools/measure.py`
(`check_rect`, `rect_mean`, `row_band`), and every figure below comes from it.

Not yet in the frame: the year cuts, the dressing, the timeline, and the film's own grade. The sky
in these stills reads flat because the still harness captures the scene before the post chain runs.

## The rake, the second source, and the paint as a skin

The key is raked across the wall from the left, close in and past the near end, with physical decay
so the far end of the wall is lit by less of it than the near end.

One raking key on its own does not make a near end and a far end. Across the wall it measured **+9**
levels, which is flat. Driving that key to 2.6x bought +13 and cost the band its contrast, +49 down
to +33, so the extra light is not more of the same key: the near end gets a second, tighter source
close to the wall, and the key stays where it is. With it, the wall falls **+47** levels from the near
third to the far third at the key and **+35** at dusk, and the band keeps its contrast.

The paint gained relief: every remembered line and the hero carry a short shadow quad under the lower
edge of the stroke (`ribbonShadow()` in `src_shared/surfaces.js`), so the stroke is a skin standing a
few millimetres off the stone with a shadow on its lee side, and the stroke's own feathered end is
where the brush ran out. The shadow is deliberately absent from the 64-stroke band: at 50 px
overlapping dark strips inside a dense mass read as black slabs.

## The year cuts

Every remembered year is cut into the stone beside its line: four figures incised with a chisel, a
dark recess with a lit lip under it, 61 mm tall for the remembered years and 100 mm for the hero,
placed 100 mm past the end of the line and 52 mm above it so the cut never sits on the paint. The
figures are type, not geometry, so they are drawn into a canvas and the plane is sized in metres:
the wall sets the size of the cut, not the canvas. `yearCut()` builds them; `agedWall()` adds one per
line unless it is asked for a bare wall. At 50 px a cut is under a pixel and reads as a smudge, which
is correct: the cuts are for the 1080 frame, the band is what carries the size.

## The shot, and the hold

The film's image is held once, at the end, from the water side, so the shot is an approach that
settles: `shotPose(t)` brings the camera in from 11.9 m and 2.04 m of eye height to the hold pose of
9.2 m and 1.72 m over the first twelve seconds, and everything after that is the hold. The hold pose
is the pose every number in this file was measured in, so the measurements describe the frame the
film actually holds.

## The water carries the wall

A true reflection shimmers into bands at this grazing angle, and a flat dark plane is a hole in the
bottom fifth of the frame, so the water carries a drawn reflection instead: the wall's own paint
colour smeared out from its foot, broken by the reflected course joints, fading before it reaches the
camera, over a dark water material. Mean luminance of the bottom fifth: 77 at the key, 76 at dusk,
against 41 for the flat dark plane it replaced.

## Measurements

The hold pose, out of the film's own scene (`films/the-tide-mark/scene.html` through
`tools/tidestill.mjs`). Wall band 1324 px tall at 1080, downsampled to 50 px. "Lower" is the wall's
lower third measured above the waterline, so the water is not inside the number. "Across" is the mean
of the wall's near third against its far third.

| lighting | 1080 upper | 1080 lower | contrast | 50 px upper | 50 px lower | contrast | across the wall |
| --- | --- | --- | --- | --- | --- | --- | --- |
| key | 79 | 149 | **+70** | 78 | 149 | **+71** | **+43** |
| key at 55% (dusk) | 63 | 128 | **+65** | 62 | 128 | **+66** | **+32** |

The 50 px column is the 1080 bands scaled by 89/1920 and measured on the 50 px still, so it is the
same rectangle of wall, not a second guess at where the wall is.

Water strip, same pose: 98 near the wall against 60 far out at the key (**+38**), 86 against 53 at
dusk (**+33**). It was a flat plane at 41.

### Correction: the dusk figures in e384102

The dusk numbers in that commit were measured by a still harness that set the key's intensity to
`2.1 * keyScale` instead of `900 * keyScale`, so "dusk" there was the key almost off, not the key at
55%. The dusk numbers above are the first ones taken with the key at a real 55%.

## What is still open

- The water's reflection is drawn, not reflected: it carries the wall's colour and the reflected
  joints, but it does not move with the surface and it does not carry the props.
- The waterline is a hard horizontal edge where the surface meets the wall.
- The coping meets the sky in a hard line, with no atmosphere above it.
- The grade is not applied. These stills are the scene before the post chain runs.

## The four fixes

**The ledge is a projecting course of the wall's own stone.** Three blocks with joints between them,
a separate thinner lip stone on the front edge giving it thickness, its top on a course line, its
colour lifted to the wall's tan (`0x8c8470`, `0x827a67`, `0x968c77`) so it reads as the same stone
projecting and not a plank on the wall. It casts and receives shadow, and the courses run on behind
it. Top of the course 0.88 m, depth 0.40 m, 0.17 m thick.

**The years are cut, and they read at 1080.** The recess is near-black (`rgba(4,4,4,1.0)`) with a
lit lip offset down-right of the numeral, and the cut is 0.070 m tall at its minimum (2.3x the paint
line's thickness) and 0.125 m for the hero year. Judged on a 1080 crop, not magnified: `2013` and
`2011` read as cut into the stone.

**The water is one surface.** The two stacked transparent planes that produced the hard-edged dark
polygons are gone; the reflection is baked into the water's own material, a 256x1024 canvas mapped
per-vertex from each vertex's world z so the wall's foot is exactly v = 1 and nine metres out is
v = 0. The pale smear loses alpha as it travels out. It is self-lit (`emissiveMap`, 0.62 falling to
0.47 at dusk) because a flat horizontal plane under a low key catches almost no light and a map
alone renders black.

The dead black bar was never the water. `water` was built, textured and never added to the scene:
what filled the bottom fifth of the frame was the quay's front face at z = 0.1, nine metres away,
unlit. `scene.add(water)` is the fix, and every water measurement before it was measuring the quay.

**The boots are dropped.** The film's set list asks for a bucket and a brush; the boots were an
addition and at forty pixels they were one dark blob. A bucket and a brush on a course is the story.

## The years: two hundred, not ten

The eight readable years are the most recent eight of two hundred. The film's text: "two hundred
years of painted lines in whitewash", and the band below the years is the two centuries before them.
The density is right for a long accumulation, not for ten coats.

## The water was never in the scene

Read this before touching the foot of the frame. The mesh called `water` was built, textured and
never added to the scene, so for the whole of the first build **the film had no water in it at all**.
The dead black bar across the bottom fifth was the quay's front face at z = 0.1, nine metres from
the camera and unlit. Every water measurement taken before `scene.add(water)` was measuring that
face, not a surface. If you change the water and the bottom of the frame does not change, check that
the water is in the scene before you touch the texture.

## The two hard edges

Neither belongs in the grade. The grade is lift / gamma / gain and a saturation trim: it has no idea
where the coping or the waterline is, so it cannot gather haze at one edge or soften the other. Both
are gradients pinned to the geometry instead, so they hold through the camera move:

- **The coping.** A 2.4 m plane across the wall at the coping height, in front of the wall face, with
  a vertical alpha gradient peaking at the coping (0.48, doubled on review) and thinning 1.2 m either
  side. It softens the wall's top edge into the sky.
- **The waterline.** A 0.55 m strip on the water surface from the wall out, darkening toward the wall
  (0.34 at the foot, 0 out at half a metre). Its uvs are written per vertex from world z, because a
  gradient whose direction is guessed lands the dark end in the middle of the water, which is exactly
  what the first attempt did.

## The reflection drifts

The shot moves for twelve seconds and then holds. A reflection that never moves reads as a painted
backdrop, so the water's map offset drifts 6.7e-6 per second in u (about four pixels across the wall
over the hold) and breathes 0.0035 along v at 0.6 rad/s. It is not a simulation; it is enough to say
liquid.

## The grade

This film had no post chain; it has one now, and it is the house chain's grade verbatim: the same
lift / gamma / gain and the same saturation trim as the root `scene.js`, then an `OutputPass`.

**Without the `OutputPass` the chain ends in linear values shown as sRGB, and that is what turned the
wall orange.** Measured on the same pose: the raw scene's lower courses are rgb(202,182,156),
saturation 0.23; through the chain without `OutputPass` they were rgb(182,122,72), saturation 0.61;
through the chain with it, rgb(207,185,157), saturation 0.24. So the orange was neither the light nor
the grade's intent - it was a missing colour-space conversion. Lime whitewash stays pale.

**Falloff, measured on one build with one set of rectangles** (upper third rows 306-750, lower third
1180-1630, full width; "across" is the wall's near third against its far third):

| | upper | lower | contrast | across |
| --- | --- | --- | --- | --- |
| the scene with no post | 100 | 147 | **+48** | **+41** |
| through the grade | 122 | 151 | **+29** | **+39** |
| through the grade at dusk | 112 | 130 | **+18** | **+29** |

The grade lifts the wall's top more than its foot, so it takes the falloff from +48 to +29. Earlier
numbers in this file (+70, +41) were measured on different builds - before the atmosphere and the
water changed - and must not be quoted next to these. The graded column is the picture the film
ships.

**No other film in the house has a wall.** Only this scene builds one, so a cross-film upper-against-
lower comparison cannot be made on a wall; measuring the same rectangles on a different subject would
be a number without a meaning. If the comparison matters, it has to be made on a surface both films
share.

**Bloom and SMAA render a black frame at 1080x1920 in this renderer.** They are out of the chain until
that is solved; bloom would help the paint.

## The light the film actually uses

Every judgement before this one was made on a day key the film does not use. The wall's scenes in
the text are at night and in the morning: the bucket set down on the quay at night, the wall in the
morning with the clean patch paler than the rest, the man at the wall at night with a lamp.

`SHOT({light:'night'})`: the key is gone (`keyScale` 0) and **the lamp is the only thing lighting the
wall** - a `PointLight` 0xffb070 at 1.15, 1.62, 1.55, intensity 17, decay 2. The near light is 0 at
night; it was what flattened the wall. The environment is 0.04 and the fill 0.02. Everything self-lit
comes down with the light: the coping haze to 0.30, the water contact to 0.45, the water's emissive
to 35%.

The sky is built, not dimmed. Dimming the sunset HDRI gave a pale grey-blue that read as overcast
afternoon; night is a sky dome, dark blue at the horizon going to near-black overhead, shown only at
night.

Nothing clips at night: the wall's lower fifth peaks at 198 with a 99th percentile of 188, and no
pixel in the frame reaches 245. At lamp intensity 26 that same fifth ran mean 116 with a 99th
percentile of 208, which is what read as near-white on the frame; 17 uses the headroom that was there.

The sky is the right way round: 37 luminance at the top of frame, 55 midway, 72 just above the coping.
It is darkest overhead and lifts toward the horizon.

At the hold, night: upper third 91 against lower 120 (**+29**), and **across the wall 71 near against
141 far, -61**, which is the wall falling away from the lamp - the lamp sits right of centre, so the
left end goes dark. Sky luminance 40. The paint lines and the years read better here than they did in
daylight, because the light is close and raking.

Still wrong at night: the lamp's reflection in the water is a round pool in the bottom right corner
where it should be a vertical streak broken by the ripple; the waterline is still where lit stone
meets water that is not carrying the same light; the coping haze is still sky-coloured when at night
it should be warm and dense only where the lamp is. Morning is not built.
