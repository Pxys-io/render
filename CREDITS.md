# Credits

## Music

**The Escalation** — Kevin MacLeod (incompetech.com)
Licensed under Creative Commons: By Attribution 4.0 License
http://creativecommons.org/licenses/by/4.0/

Source page (licence stated on this page): https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400041
Audio file: https://incompetech.com/music/royalty-free/mp3-royaltyfree/The%20Escalation.mp3
Local file: `audio/music/escalation.mp3` (256 kbps stereo, 5:27)
Genre: Horror. Feel: dark, driving, intense. Tempo: 96 bpm.

Attribution to print wherever the films are published:

> "The Escalation" Kevin MacLeod (incompetech.com)
> Licensed under Creative Commons: By Attribution 4.0 License
> http://creativecommons.org/licenses/by/4.0/

## Sound design

All sound design is generated procedurally in `tools/mix.py` (sea, rain, struck
bell, footsteps). No third-party samples.

## Narration

Recorded by the film's owner. Scripts live in `films/<slug>/script.md` and
`films/<slug>/narration.txt`.

## Notes on use

- CC BY 4.0 permits commercial use and redistribution with attribution. The
  attribution above must travel with any published cut.
- Music is arranged against picture time (segments with their own source
  offsets and gains, crossfaded), then ducked under the voice by a sidechain
  measured from the narration envelope. It is not looped.
- If a future film needs a different track, add it here with the same four
  fields: title, artist, source URL, licence — and confirm the licence text on
  the track's own page before use.

## Facade textures
- beige_wall_001, beige_wall_002, clay_plaster, brick_wall_001 - Poly Haven, CC0. albedo + normal(GL) + roughness, 1k JPG, in assets/tex/.
- brick_wall_08, castle_brick_02_white - Poly Haven, CC0. albedo + normal(GL) + roughness, 1k JPG.

## Town buildings
- building-a .. building-k (11 models) - Kenney, CC0. "City Kit (Commercial)" from kenney.nl, taken from the
  CC0 mirror at github.com/shorepine/kenney (3d/city-commercial). GLB, 1 atlas material each, colormap.png
  in the same folder. Measured 22,394 triangles across all eleven, 1,100 to 5,246 each.

## Street props
- bench, chair (Kenney "Furniture Kit", CC0), shelf-boxes, display-fruit, display-bread, shopping-basket,
  cash-register (Kenney "Mini Market", CC0). All from the CC0 mirror github.com/shorepine/kenney
  (3d/furniture, 3d/mini-market), GLB with the kit's colormap beside them in Textures/.
  Measured 2,279 triangles across all seven.
