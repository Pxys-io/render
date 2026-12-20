# Does the wall read at 50 px?

The question the film stands or falls on, asked before anything is dressed on the wall.

## Answer

**It does not read at 50 px. It reads at 1080.**

At the delivery size (1080x1920, which is also phone size) the wall reads as a wall of whitewash
strokes with one standing above the rest. At 50 px the same wall reads as a dark streaked surface:
the strokes survive as pale bands, they cannot be counted, and the one that stands above the rest
does not separate from its neighbours.

The limit is arithmetic, not art direction. When the wall is 50 px tall, one pixel is
3.4 m / 50 = 68 mm of wall. A whitewash line thinner than 68 mm cannot occupy a full pixel at
that size.

## Measurements

Harness: `tools/walltest.html`, shot through `tools/walltest.mjs`. Camera 9.2 m from the wall at
1.72 m, 30 degree vertical fov, so the 3.4 m wall is 1324 px tall in the 1080x1920 frame. The
50 px column is that frame downsampled (Lanczos) until the wall band measures 50 px, then read
back up for inspection. Contrast is the brightest line row against the median wall row, in 8-bit
levels.

| lines on the wall | line thickness | line height at 50 px | rows that separate at 50 px | max contrast at 50 px |
| --- | --- | --- | --- | --- |
| 34 (spacing 47 mm) | 22 mm | 0.32 px | 0 | none measurable |
| 19 (spacing 115 mm) | 75 mm | 1.10 px | 7 of 20 | 31 levels over a 66-level wall |
| 16 + hero (gap 350 mm) | 80 mm, hero 110 mm | 1.18 px | 7 of 17 | 31 levels over a 66-level wall |

Two hundred years of lines, as the script has it, is 200 lines over 3.4 m: 17 mm spacing,
0.25 px per line at 50 px. They do not become thin lines, they become one band. No lighting,
grade or camera choice changes that; it is the size of a pixel.

The 1080 frame (`wall_e_hero.png`, attached to the report) reads: 17 strokes of uneven whitewash,
each continuous, the 2019 line longer and heavier and separated by a clear gap of bare wall.

## What this means for the film

The image is fine at delivery size. It fails the thumbnail test, and the script asks for both:
"they must read at phone size" (line 52) and "two hundred years of painted lines" (lines 21, 42).

Three ways out, all of them a decision rather than a fix:

1. **Hold the wall close.** The image is only ever the close shot from the water side, where the
   wall is 1000+ px tall. The 50 px case never arises because the wall is never small in frame.
   Costs nothing in the script; gives up the wide establishing shot of the wall.
2. **Fewer lines than two hundred.** About 16 to 20 is the most that separates at 50 px. The
   narration can still say two hundred years; the wall then shows the top of a longer record, with
   the older lines faded into the whitewash band below them. Costs a line of the world's logic
   unless the fade is made explicit.
3. **Accept that the wall reads at phone size and not at thumbnail size.** Deliver the wall at
   1080 and stop calling 50 px a bar.

The system itself is built and tested either way: `src_shared/surfaces.js` takes a line count,
thickness, spacing and a hero line, and `tools/surfaces_test.mjs` holds 24 tests over the geometry,
the scrub and the repaint.
