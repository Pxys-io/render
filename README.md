# Render pipeline

Story films rendered from three.js pages: 1080x1920, 24 fps, vertical, narration over a still-ish
camera. One repo, one entry point, any number of boxes.

Every film is a folder, `films/<slug>/`, described by its own `render.json`. Nothing about a
particular film lives in the renderer or in this file, so a new film is a config change, not a code
change.

```json
{
  "page":       "films/the-lamp/index.html",
  "timeline":   "films/the-lamp/timeline.json",
  "voice_lines":"films/the-lamp/voice_mix.wav",
  "voice_mix":  "films/the-lamp/voice_mix.wav",
  "captions":   "films/the-lamp/the-lamp.ass",
  "output":     "the-lamp.mp4",
  "caption_at": 6.0,
  "audio":      "voice"
}
```

## Requirements

node 20 or newer, npm (for puppeteer), and ffmpeg on the path. No GPU: the renderer runs headless
Chrome on SwiftShader, so a box is CPU-bound and the number of cores is the only thing that makes it
faster.

```bash
git clone https://github.com/Pxys-io/render && cd render
npm install
```

## Render a film on one box

One slice is the whole film:

```bash
node tools/shard.mjs slice --film the-lamp --slices 1 --slice 0 --out out/the-lamp-s0
node tools/shard.mjs assemble --film the-lamp --out out/the-lamp.mp4 out/the-lamp-s0
```

`assemble` encodes the film with its own mix and then runs `tools/verify_mp4.mjs` on the result. If
the verifier refuses the file, the assembler says so and exits non-zero. The frames and the manifest
are still there; it is the encode that failed.

## Render a film across boxes

The picture is deterministic: the same frame range rendered twice comes back byte-identical. That is
what lets slices rendered on different boxes reassemble by frame number.

Pick a slice count that divides the wall time you want by the boxes you have. Each box runs one
command, with its own slice index and its own output folder:

```bash
node tools/shard.mjs slice --film the-lamp --slices 8 --slice 3 --out out/the-lamp-s3
```

Eight slices of THE LAMP (2882 frames) is 361 frames a box. A slice that finishes writes
`segment.mp4` next to its frames and records the segment's size and sha256 in its manifest, so the
frames do not have to travel: only the segment does.

Collect the segments on one box:

```bash
node tools/shard.mjs collect --film the-lamp --out out/the-lamp.mp4 out/the-lamp-s0 ... out/the-lamp-s7
```

`collect` checks every segment against its manifest hash, refuses a gap in the frame ranges, refuses
segments that do not cover the film, joins them with a stream copy (no re-encode), muxes the film's
own mix, and verifies the result. `assemble` is the same ending for a box that already has all the
frames.

## Resuming

A slice renders in chunks and records each chunk in `manifest.json` the moment it lands. Rerun the
same command after a crash, a pause or a kill and it skips every chunk already recorded:

```bash
node tools/shard.mjs slice --film the-lamp --slices 8 --slice 3 --out out/the-lamp-s3
```

`--chunk N` sets the chunk size (default 24). A box that gets killed often wants a smaller chunk: a
chunk is the unit that either lands or does not.

## Eight machines, one film: THE LAMP, exactly

This is the whole run, from a clean clone. Nothing is fetched: every asset the page loads is tracked in
the repo (the kit under `films/the-seventh-boat/assets/`, the cast under `assets/cast/`, the font under
`fonts/`), and the narration mix is `films/the-lamp/voice_mix.wav`. A clone plus `npm install` plus
ffmpeg is everything.

On each machine, first time only:

```bash
git clone https://github.com/Pxys-io/render && cd render
git checkout film-the-tide-mark
npm install
ffmpeg -version          # must be on PATH; the encoder and the assembler both call it
```

Then one slice per machine. The slice index is the machine's number, 0 to 7. `--slices 8 --slice i`
computes the frame range itself, so the range below is what each machine covers, not something to pass
in:

| machine | command | frames | output folder |
| --- | --- | --- | --- |
| 0 | `node tools/shard.mjs slice --film the-lamp --slices 8 --slice 0 --chunk 24 --out out/s0` | 0..359 | `out/s0` |
| 1 | `node tools/shard.mjs slice --film the-lamp --slices 8 --slice 1 --chunk 24 --out out/s1` | 360..719 | `out/s1` |
| 2 | `node tools/shard.mjs slice --film the-lamp --slices 8 --slice 2 --chunk 24 --out out/s2` | 720..1079 | `out/s2` |
| 3 | `node tools/shard.mjs slice --film the-lamp --slices 8 --slice 3 --chunk 24 --out out/s3` | 1080..1440 | `out/s3` |
| 4 | `node tools/shard.mjs slice --film the-lamp --slices 8 --slice 4 --chunk 24 --out out/s4` | 1441..1800 | `out/s4` |
| 5 | `node tools/shard.mjs slice --film the-lamp --slices 8 --slice 5 --chunk 24 --out out/s5` | 1801..2160 | `out/s5` |
| 6 | `node tools/shard.mjs slice --film the-lamp --slices 8 --slice 6 --chunk 24 --out out/s6` | 2161..2520 | `out/s6` |
| 7 | `node tools/shard.mjs slice --film the-lamp --slices 8 --slice 7 --chunk 24 --out out/s7` | 2521..2881 | `out/s7` |

Each machine ends with `done: true` in `out/si/manifest.json`, three gates recorded in that manifest,
and a `segment.mp4` beside it. A machine that dies is restarted with the same command and skips every
chunk already in its manifest.

Bring the eight output folders to one machine, anywhere under the repo, and collect:

```bash
node tools/shard.mjs collect --film the-lamp --out out/the-lamp.mp4 \
  out/s0 out/s1 out/s2 out/s3 out/s4 out/s5 out/s6 out/s7
```

`collect` checks every segment against the sha256 in its manifest, refuses a gap in the frame ranges,
refuses segments that do not cover all 2882 frames, joins them with a stream copy, muxes
`films/the-lamp/voice_mix.wav`, and runs `tools/verify_mp4.mjs` on the result. It prints
`assembled and verified` or it exits non-zero; there is no third outcome.

The whole-film gates, on the machine that has the repo:

```bash
node tools/cutgate.mjs films/the-lamp/timeline.json films/the-lamp/index.html 8
node tools/presence-gate.mjs films/the-lamp/timeline.json films/the-lamp/index.html 0.02
```

Both are slower than a shell timeout on a small box; the sharded forms are under "Gates for the whole
film" above.

## What a slice checks before it calls itself done

Each slice runs three gates on its own frames and its own seconds, and writes the result into its
manifest:

- `notflat` - the slice's first and last frame are not a blank or a flat wash.
- `presence` - the cast is inside the frame and not passing through the set, at 0.02 m tolerance.
- `penetration` - bodies against the set's solids, at 0.01 m.

A slice with a failed gate sets `done: false`, the assembler refuses it, and `collect` refuses a
segment from it. A manifest is a claim; `assemble` and `collect` re-hash the bytes before they encode
anything.

## What it costs

Measured on one core at 1080x1920, THE LAMP (2882 frames). The cost is not flat across a film: it
follows how much of the frame the glass chimney covers.

| | |
| --- | --- |
| page load per invocation (before the first frame) | about 20 s |
| cheap stretches (harbour, wide room) | about 22 s a frame |
| the room shots | about 48 s a frame |
| the lamp-close stretch | about 98 s a frame |
| whole film on one core, at about 70 s a frame | about 56 h |
| whole film on eight boxes, one slice each | about 7 h |

The chimney is the reason for the spread. It is a transmission material, so its cost scales with how
much of the frame it covers: a wide shot pays little, a close-up of the lamp pays four times the
cheap-stretch rate. That is the material that makes the glass read as glass, so it stays.

Two consequences for anyone sizing a run. A slice that is mostly lamp-close costs about twice what a
slice of the same length in the room costs, so split slices by frame count rather than by expected
time and let the slow ones run long. And load the page once per chunk rather than once per frame:
`--chunk 24` is where the 20 s of page load stops mattering, and on a slow box a chunk has to fit
inside the call that runs it or the whole call is lost.

A faster box measured 11 s a frame on the cheap stretches, so the per-frame number is a property of
the box as well as the shot.

## Gates for the whole film, not just a slice

Two gates need the whole cut and neither finishes in one process on a slow box. Shard them:

- `node tools/cutgate.mjs <timeline> <page> 8` compares consecutive shots by picture hash and fails a
  near-duplicate pair. Shard it by writing a timeline slice per chunk of shots with one shot of
  overlap, so the boundary pair is still measured.
- `node tools/presence-gate.mjs <timeline> <page> 0.02 --from <s> --to <s>` takes a time range.

Use a different `PORT` for each run: a killed run leaves its port held.

## CI

GitHub Actions is off on this repo. All seven workflows are `disabled_manually` and stay that way.
Rendering happens on your own boxes with the commands above.

## What you get at the end

One mp4, checked: 1080x1920, 24 fps, the frame count and duration the timeline declares, the film's
own audio track at the same duration, and the line starts matching the cut. That file is the master.
Do not call a half-size render a master; `--scale` exists for checking a shot, not for shipping.

## Options

`tools/shard.mjs`:

| flag | what it does |
| --- | --- |
| `--film <slug>` | the folder under `films/` |
| `--slices N --slice i` | split the film into N ranges, render range i |
| `--scale S` | render scale, default 1. Below 1 is for checking, never for a master |
| `--chunk N` | frames per recorded chunk, default 24 |
| `--from a --to b` | override the slice's frame range |
| `--out DIR` | where the frames, manifest and segment go |
| `--port N` | page server port, default 8200 + slice index |

`render.mjs` reads `START`, `END`, `FPS`, `SCALE`, `OUT`, `POST`, `AA`, `STRICT`, `BUDGET`, `PAGE`,
`PORT` from the environment. `tools/shard.mjs` sets all of them for you.

## Adding a film

Write `films/<slug>/script.md` and the narration, build the scene as its own page, generate the
timeline with the shot list, write the mix, add `films/<slug>/render.json`, then slice. The gates
apply to any film and the shard runner does not care which film it is rendering.
