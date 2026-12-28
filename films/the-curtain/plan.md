# THE CURTAIN

Target 2:20, 1080x1920, 24 fps, first person past tense. Script and beat sheet: `script.md` (the queue
file, copied here so the film owns its own text). Narration: `narration.txt`, 34 lines, one per caption.

## What this film is

A house on the quay where the curtain goes across the harbour window at the last boat and stays across
until morning. A boy of eleven looks once. In the morning there is a mark on the outside of the glass at
the height of his face, and it is not a hand trying to get in: a palm pressed flat and lifted clean,
one for every year of him, at the height he was that year. The curtain was never to keep it out. The
curtain was so that the house was not on the list.

## What exists, and what has to be built

Exists: the built room with its window, lamp and curtain; the harbour and boats seen through that window
at dusk; the quay outside; a camera on the water side facing the house; the outside face of the glass.

To build, in order:
1. **The dark state.** The room lamp-lit with the curtain closed and the quay at full dark rather than
   dusk. One state, not a new location. The film is mostly in it.
2. **The salt film and the print.** A thin, hazy, uneven salt film on the outside of the pane, and in it
   one clean patch: four fingers together, heel of the hand, thumb closed against the index. No spread
   fingers, no drag, no streaks, the haze undisturbed around it. Authored as a texture with alpha and
   placed per shot; the queue says not to author it until this film is the one being built, and it is
   now.
3. **The glass as a per-shot flag.** The boat film looks through a hole where the pane should be; this
   film needs the pane present, absent and half-present depending on the shot, so it is a flag on the
   shot and not a change to the room.

## Cast, and the gate

The cast is the mannequin (`films/_shared/mannequin.js`), which is the standing instruction from 28 Dec:
the boy at eleven, the same man older, the mother, and the figure on the quay whose face is never in
frame. Every one of them is built through `buildMannequin` and registers with the presence gate, which
runs on the shards and fails the job before compose.

## Pace

34 lines over 140 s is 4.1 s a line, which is the slowest of the harbour films so far. The beat sheet
asks for 1.25-1.60 s shots, so the cut is shorter than the read and the shots must be spread across the
lines rather than one per line: the views rule sets the floor at 12 / views per shot, and the film needs
enough distinct views that no rig comes back inside twelve seconds.
