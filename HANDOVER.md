# Handover: what broke, in the order it broke

Not the story of the fixes. This is the list of what was wrong and what the symptom looked like,
so the next person recognises the shape instead of rediscovering it.

## 1. A length that comes from the timeline, arriving as 0

**Symptom, first appearance.** The compose job of a full render failed 66 seconds in, at
"Master the audio":

```
File tools/audiomaster.py, line 61, in bell
ValueError: operands could not be broadcast together with shapes (14400,) (86400,) (14400,)
```

**Symptom, second appearance, after the "fix".** The same job failed 55 seconds in with:

```
env:
  TOTAL_FRAMES: 4181
  FILM_SECONDS: 0
master_audio: total must be more than a second, got 0
```

**What it was.** The setup job published the film's length with

```
eval "$(node tools/expected.mjs)"
echo "seconds=$SECONDS" >> "$GITHUB_OUTPUT"
```

`expected.mjs` prints `SECONDS=174.19`, and `SECONDS` is a bash builtin that counts the current
shell's own uptime. Assigning to it sets the counter's base; reading it gives elapsed time. So the
setup job published `seconds=0`, and had done so for as long as the workflow existed. Nothing
consumed it until the audio master step did.

**How to recognise it.** A number that comes from `timeline.json` is 0, or absurdly small, in the
job that consumes it. Look at how the setup job publishes it, not at how the consumer reads it.
Both workflows now read it as data: `node tools/expected.mjs --json` through `jq`.

**The lesson that outlives the bug.** The first fix renamed the variable at the point of use. The
second failure looked new and was the same defect wearing different clothes. When a fix changes the
symptom but not the shape, stop and find the producer.

## 2. Instruments that report success while doing nothing

**Symptom.** A still came back with the face still on a character that was supposed to be stripped.

**What it was.** `stripFace` hid `a.eyeL`, `a.eyeR`, `a.browL`, `a.browR`, `a.mouth`. The approved
cast does not build its face that way: `src_shared/cast.js` adds the face as named meshes on the
model (`Eye`, `EyeSocket`, `Pupil`, `EyeLid`, `EyeHighlight`, `Brow`, `Mouth`). On a cast actor every
one of those properties is `undefined`, so the loop ran over nothing and reported success.

**How to recognise it.** A function that hides, finds, clamps or checks something has to say so
when it finds nothing. A strip that strips nothing must throw or log, never return quietly.

**Same shape, seen elsewhere in this repo:** a font falling back silently, a page drawn before its
wood was in the cache, a shadow map's normal bias set to a value that did nothing.

## 3. The pale wedge on the cast heads (not a bug)

**Symptom.** A pale shape on the back of a dark head at film size, brightest object on the figure.

**What it looked like it was.** A gap in the hair coverage. Three changes were made to the hair
hood (grow 3 per cent, widen the nape rows, render double-sided). All three came back
pixel-identical, and all three were reverted.

**What it was.** The skull. A raycast through the pixel hit `Head` 10 cm in front of the hair, and
hiding the `Head` mesh turned the wedge into a hole. The cast's faces are stripped by design -
skull, hair and ear, nothing drawn on them - so what was being read as a defect was the bare face
in three-quarter view.

**How to recognise it.** When the instrument names a surface, test that surface. The raycast said
"skull" before the first hood change; three experiments were spent not believing it.

## 4. Two smaller ones from the same night

- **`walk()` on a cast actor does not always read.** Explicit `legL.rotation.x` / `legR.rotation.x`
  on the boy at 0:40.75 produced no visible stride at that camera. The pose variation that shipped
  came from the angle and the head turn, not the legs.
- **A compose-only run is not the cost of a film.** A release built by `compose-qh` took 5m12s from
  tag to release, but it reused frames a full run had already rendered in twelve minutes. Report
  both numbers, never the flattering one.

## 5. The village's hair and a figure's hair are the same object

**Symptom.** A black mass with no head under it in the picture (a wig standing on a post at t=38,
one over the pool wall at t=66, one beside a head at t=68), and, in the same film, a figure with
no hair at all. Hiding the first produced the second.

**What it was.** In this scene the village ships hair meshes in the same names and the same two
dark colours the figures' hair uses (0x2a1a12 and 0x2a1a0a). Every villager mesh carries
`userData.villagerId`, so a tag cannot separate a village wig from a standing villager's hair:
excluding villagers leaves the three wigs in the film, including them takes a real head's hair.

Measured, on the film's own renderer:
- colour+name hide, every shot: catches the wigs it was widened for, and a villager's own hair
  with them. A/B of frame 0 at SCALE 0.5, the same frame with the hide on and off: hair on the
  middle villager with it off, bald with it on.
- a geometric test (small dark mesh, above the ground, no figure's box under it): 160 meshes
  hidden in the first frame of a pass, because the page's actor records do not exist yet when the
  clearance runs and the figure is rebuilt afterwards. It looked clean only because of the rebuild.
- the same test narrowed to displayed sRGB values: 10 meshes in the first frame, 0 after, and the
  bare head above still there - the fault is not the colour.
- excluding villager meshes by tag: 0 meshes hidden anywhere, so all three wigs come back.
- hiding only meshes whose ancestor box floats above the ground: 100 villager hair meshes hidden
  in frame 0 and none of the three wigs caught.

**What to do in the next build.** The figures should carry their own hair from the catalogue, and
the village should ship no hair meshes at all. Then a hair mesh in a frame is always a head's hair,
and there is nothing to disambiguate. Until that is true, do not add a hide rule for hair: restage
the shot instead, which is what this film did for all 18 shots that had the fault.
