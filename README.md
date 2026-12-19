# THE SECOND MOON - renderer

Scene, narration and render pipeline for a 23.72s vertical (1080x1920) short at 24fps.

- `scene.js` - the whole film: 14 shots, characters, set dressing, lighting, reflections
- `index.html` - page that boots the scene (import map points at `node_modules/three`)
- `timeline.json` - shot boundaries and per-word caption timing
- `audio/mix.wav` - final audio bed (narration, rain, bell, riser, music ducked under the voice)
- `render.mjs` - renders a frame range with headless Chrome
- `.github/workflows/render.yml` - 16-way sharded render on Actions, assembles and releases the MP4

569 frames total (23.72s x 24fps).

## Render locally

```bash
npm install
npm run render:local          # renders frames 0..568 into ./frames
ffmpeg -y -framerate 24 -i frames/f_%05d.png -i audio/mix.wav \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart -shortest second-moon.mp4
```

Render a slice:

```bash
START=0 END=36 node render.mjs
```

`START` is inclusive, `END` exclusive, `OUT` sets the frame directory.

## Trigger a render on GitHub

```bash
git tag render-1 && git push origin render-1
```

Any tag matching `render*` runs the pipeline. You can also run it from the Actions tab
(`workflow_dispatch`). The workflow shards the 569 frames across 16 jobs (36 frames each,
last shard clamped), uploads each shard as an artifact, then one job downloads all of them,
orders the frames, runs ffmpeg with `audio/mix.wav`, and attaches `second-moon.mp4` to a
release for that tag.

## Audio

`audio/mix.wav` is the finished bed: narration, rain, the church bell, the sub pulse and
the riser, with the music track ducked underneath the voice. Source track and licence are
in `CREDITS.md` (Kevin MacLeod, CC BY 4.0).

## Notes

- Renderer is software WebGL (SwiftShader) so it runs on any CPU runner. Measured 4.7s per
  frame at 1080x1920 on 2 cores; a 4-core runner should be faster.
- Lights are baked where they do not move (street lamps are emissive plus a ground pool
  decal); only the key, rim, fill and face lights are real.
- Frame ranges are computed from `TOTAL_FRAMES=569` and `SHARD_FRAMES=36` at the top of the
  workflow. Change the clip length and those two numbers are the only thing to edit.

## Captions

Captions are burned by the pipeline itself, in the same ffmpeg pass as the encode. No manual step.

- `captions/gen_ass.py` reads `timeline.json` (word-level timings) and writes `caps.ass`.
  Stdlib only - no Pillow, no frame-by-frame compositing, so it costs seconds rather than minutes.
- Words are grouped into 2-3 word lines on punctuation and pauses. The spoken word is yellow,
  the rest white, Anton with a black outline, sitting in the lower third at 112px.
- The font ships in `fonts/Anton-Regular.ttf` and is passed to libass with `fontsdir=fonts`,
  so the runner does not need it installed system-wide.
- The compose job installs ffmpeg, checks that libass is present, builds `caps.ass`, then encodes
  with `-vf "subtitles=caps.ass:fontsdir=fonts"`.

To preview the captions without rendering: `python3 captions/gen_ass.py` then
`ffmpeg -f lavfi -i "color=c=0x101820:s=1080x1920:r=24:d=24" -vf "subtitles=caps.ass:fontsdir=fonts" -frames:v 1 /tmp/cap.png`

## Render

Full film: 4454 frames at 24fps (185.57s), 1080x1920, H.264, burned one-word captions
(Anton, 150px, pos 540,1490), narration mixed at audio/mix.wav.

Push a tag matching `render*` (or run the workflow by hand). Sixteen shards of 279
frames; the compose job stitches, burns captions, and attaches `second-moon.mp4`
to the release.
