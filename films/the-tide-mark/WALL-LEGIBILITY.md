# Does the wall read at 50 px?

The question the film stands or falls on, asked before anything is dressed on the wall.

## Answer

**The band reads at 50 px. The individual lines do not, and are not supposed to.**

The wall is not a ladder of lines any more. Two hundred years of marks on one wall are not two
hundred lines: the ones at the base have been painted over so many times that they are one pale
band, and each year that survives as a line is a year somebody still remembers. So the wall is
built as three things in one vertical run, and the change between them is a falloff, not an edge:

- **the band**, bottom of the wall to 2.05 m: 64 strokes on a ladder whose steps grow upward. At
  the base the strokes overlap into solid paint; by the top they are separate broken marks with
  bare stone between them.
- **the remembered lines**, 2.07 m to 2.90 m: 16 separate strokes whose spacing opens from 23 mm
  to 107 mm, so the density keeps falling away instead of stopping.
- **the hero**, 3.12 m: longer, heavier, with 220 mm of bare wall under it.

At 50 px the band is a pale mass across the base of a dark wall and separates at any size, which is
the whole point: the eye reads "many marks" from the band and never has to count them.

## Measurements

Harness: `tools/walltest.html`, shot through `tools/walltest.mjs`. Camera 9.2 m from the wall at
1.72 m, 30 degree vertical fov, so the 3.4 m wall is 1324 px tall in the 1080x1920 frame. The 50 px
column is that frame downsampled (Lanczos) until the wall band measures 50 px, then read back up
for inspection. Contrast is the mean row luminance of the wall's lower third against its upper
third, in 8-bit levels.

| lighting | wall at 50 px | upper third | lower third | contrast |
| --- | --- | --- | --- | --- |
| key at full (2.6) | 52 px | 111 | 142 | 30 levels |
| key at 55% (dusk) | 48 px | 101 | 119 | 18 levels |

The band separates in both. A dimmer key lowers the contrast but does not remove the band, which is
the case that matters, because the hold at the end of the film is a dusk shot.

For the record, the earlier wall of separate lines only, measured the same way:

| lines on the wall | line thickness | height at 50 px | rows that separate | contrast |
| --- | --- | --- | --- | --- |
| 34 (spacing 47 mm) | 22 mm | 0.32 px | 0 | none measurable |
| 19 (spacing 115 mm) | 75 mm | 1.10 px | 7 of 20 | 31 levels |
| 16 + hero | 80 mm, hero 110 mm | 1.18 px | 7 of 17 | 31 levels |

A 22 mm line is 0.32 px when the wall is 50 px tall, so it vanishes; that is why the old version
failed. The band does not depend on a line surviving at that size, so it does not fail the same way.

## What is still open

The script says each remembered line has "a small year cut beside it". That is dressing, and it is
not built yet. It cannot help at 50 px; it is there for the close shot.

## What is in the repo

- `src_shared/surfaces.js`: `quayWall` (stone courses in metres, salt stains clamped inside the
  wall, a face plane for anything painted), `paintLine` (a year, a height, a coverage), `bucket`,
  `brush`, `wallOfYears`, `whitewashBand`, `agedWall`.
- `tools/surfaces_test.mjs`: 40 tests, all passing, asserting measurements.
- `tools/walltest.html` and `tools/walltest.mjs`: the harness that produced these numbers.
