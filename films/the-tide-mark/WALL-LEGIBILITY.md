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

The first still says the harness was too kind. At 50 px, in the film's own light, the band is
**darker** than the lines above it: contrast between the wall's lower and upper third is -16 levels
at the key and -4 at the 55% dusk key. The mass does not read as the heaviest thing in the frame;
the clean lines do. This is the inversion to fix, and it is not a number to tune in the harness.

Not yet in the frame: the year cuts, the dressing, the timeline, and the film's own grade. The sky
in these stills reads flat because the still harness captures the scene before the post chain runs.
