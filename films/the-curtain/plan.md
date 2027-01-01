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

## The dark state, measured

The room is where most of the film is, and `applyState('night')` never touched it: it moves the sky,
the dusk, the town fill, the edge fill, the exposure and the water, and the room keeps its lamp at 14.
Measured on the `kitchenPair` and `curtainOpen` rigs: 88.1 and 120.6 mean, and the frame reads as a
warm lit room, not a night.

The first two passes at it changed nothing (118 then 116 on `cd1`, 86 both times on `cd2`) because the
lamp intensity was written in two places - the page's shot pass and `tools/stills-any.mjs` - and the
harness copy put 14 on any state name it did not recognise, so the value was set and then overwritten.
Both call `window.ROOM_LAMP_INTENSITY(state)` now, which is the only place that decides it.

`curtainDark`: night state, lamp 3.4 lifted 0.26 m so the pool spreads instead of clipping, the warm
curtain fill off, one cold point light outside the pane at the hem's height (0x9fc4e8, 9.0), exposure
0.94, and the kit table's gloss taken down (roughness >= 0.93, metalness <= 0.02, colour x0.86) because
a varnished top 0.3 m under the lamp was a white blob across half the frame. Result: 70.9 then 68.3 on
`cd1`, 51.9 then 48.6 on `cd2`; the curtain reads as cloth with the harbour light at the hem, the table
carries the lamp without a clipped core. Still a still-harness frame, not the film's timeline render.

## The pane and the print

The pane is built once and hidden, and a shot turns it on: `setPane('off' | 'haze' | 'print')`, from
`rig.glass` in the still harness and from the shot's own `glass` in the page. Two generated maps, both
1024 square: the salt film as per-pixel noise, heavier low on the glass where it has run, and the same
film with one patch wiped out of it - four fingers together, heel of the hand, thumb closed along the
index, soft edges, no drag and no streaks.

Measured from inside the room, curtain open, `curtainDarkOpen`, glass off vs print: with the pane off
the window is black (mean 75.2, sd 64.8); with the print on it is a grey haze with a dark hand in it
(87.7, sd 53.8). So the film and the print both render, and the print is in the middle of the pane,
where a hand reaches.

The sign is wrong. Wiped glass is *clearer* than the film, and clear at night from inside is black, so
the print reads as a black smudge on a grey card instead of a clean patch. That is not a texture
problem: the print has to be shot from the harbour side, where the film is lit by the quay lamp and
the wiped patch shows the room's warm light through it. The next pass shoots it from outside with the
quay lamp on, and if it still reads wrong the fix is in the lighting of that shot, not the map.

## The print, measured from the harbour side

The print is drawn in millimetres on a 1024 canvas over the pane, because the first version was drawn
in fractions of the pane and came out as a mitten: palm 78 mm across and 95 mm down, four fingers
18-15 mm wide and 78-60 mm long with a couple of millimetres between them, the thumb closed along the
side of the index. Blur 2 px, because 3 px welded the fingers into one slab.

From outside at 1.9 m, curtain open: pane off 52.5 mean, film alone 84.7, film with the print 63.5-64.
The print sits at 0.36 of the pane's width and 0.62 down, which is where the lamp is behind it, so the
wiped patch is the one place the room's warm light comes through and the hand reads as a hand against
the cold film. The film's colour is held at 0x8e98a2-0xaab4be with roughness 0.88, because at full white
the quay lamp blew it out and the print became the dark thing in the picture.

Open question, for the next pass: the morning shot (line 14, "a mark on the outside of the glass")
needs `day` with the curtain open, and in that state the pane did not read at all in the still - the
harbour was crisp through the window with no film on it. Either the pane is off in that path or the
daylight fill behind it leaves the film's camera-facing side unlit. Probe `window.PANE.mesh.visible`
after the state is applied before changing any material.

## The voice, and what it exposed

`voice_synth.wav` landed from main: 142.000 s, 24 kHz mono 16-bit, 6,823,760 bytes, Achird, the 34-line
block and nothing else spoken. Aligned with `tools/align_words.py`: 34 lines measured against 34 in the
script, max drift 0.895 s against proportional placement, 150 words flagged as having no audio under
them at the -40 dB threshold. Spot-checked line 1 (0.20-2.47 s) and line 34 (135.81-141.44 s) against the
waveform's own envelope: every word in line 1 except one quiet "the" sits on speech, and the last line
ends 0.56 s before the file does. The flags are quiet words, not missing ones, but the alignment has not
been checked line by line by ear and main has been told so.

## The room has nobody in it

The gate now has real solids in this film - the table top as a 7 cm slab, three seats, four walls, all
built from the placed objects rather than the kit's unplaced asset roots - and five cast members, because
the room pair are registered now.

And the gate still passes everything. Measured: `renderAt` + `updatePeople` at 2.0 s (houseIn), 10.0 s
(curtainOpen) and 14.0 s (houseOut) leave `HOUSE.dad.group.visible` and `HOUSE.mum.group.visible` false,
and the three quay figures false with them. A copy of the page with the table raised 30 cm into a seated
body reports 0 faults at 0.06 m tolerance, because the gate skips a cast member who is not in the shot
and nobody is in the shot. The pass is not evidence the collision path works; it is evidence the film
has no people in frame.

So the next piece of work is not the cut: it is staging the cast. The mother at the curtain, the boy at
eleven, the man he becomes, the figure on the quay - built through `buildMannequin`, placed per rig, and
switched on by the same rule the other films use. Then the same raised-table copy has to fail, and until
it does the gate has not been proved on this film.

## A shot declares its cast, and the gate fails it

Main's rule, 23:36: every shot declares who it expects, and an expected member who is absent, non-finite
or rendering no pixels inside the frustum fails the shot. A shot that declares nobody is valid; a shot
that declares nobody because the staging forgot to switch them on must fail.

So `timeline.json` shots carry `cast: [...]`, and `tools/presence-gate.mjs` now fails a shot that has no
declaration at all (kind `undeclared`), a declared member with no entry in `window.CAST` (`absent`), one
that is registered but invisible in that shot (`not-shown`), and one whose bounding box puts no rays on
its own meshes (`no-pixels`: three rays through the projected box, first hit has to be the member or a
child of it). The ray test is narrowed to the member, the other cast and the furniture, because raycasting
the whole scene in software rendering timed out the gate at 115 s.

First run on the clean page, six shots, 0.06 m tolerance: **52 faults**.
- `floor` 8, dad at 0.355-0.364 m below the floor in every room shot. A real bug: the seated drop is
  applied on top of a body that is already placed at the floor.
- `frustum` 16, dad and mum outside the frame in `curtain`, `curtainOpen` and `houseOut`. The pair are
  staged for the table shot; those three rigs are framed for a person at the glass and neither is there.
- `not-shown` 12, declared members invisible in the shot that declared them.
- `overlap` 16, dad and mum against the table at depth 0.07, which is exactly the table slab's thickness.

That last number is the finding that matters for the gate's design: a whole-body AABB against a 7 cm slab
reports the slab's own thickness whenever the boxes intersect at all, so it cannot tell a hand through the
table from a person standing at it. The interpenetration test needs the parts that can actually pass
through something - hands, feet, the head - not the bounding box of a whole body. Until then the overlap
faults are noise and the raised-table copy cannot be said to fail for the right reason.

Next, in order: the seated drop, the staging for the three window rigs, the per-part interpenetration
test, then the raised-table copy has to fail with a depth that is not simply the slab's thickness.

### The floor fault, fixed and measured

`seatAt` put the group's origin at `floorY - SIT` and nothing measured what the posed body did after that.
The drop is applied first now, then the posed body is measured and lifted by whatever part of it is still
under the floor. Gate, same six shots, same 0.06 m: the 8 `floor` faults at 0.355-0.364 m are gone, 52
faults down to 44. What is left is the three window rigs' staging (`frustum` 16, `not-shown` 12) and the
`overlap` 16 at exactly the table slab's thickness, which is the whole-body-box problem and not a fault
until the test runs on parts.

### The overlap test runs on parts now, and it found the mother standing in the table

`window.CAST` entries carry the rig, so the gate tests the rig's named parts (head, arms, forearms,
legs, knees, torso) against the solids and names the part in the fault. Same six shots, 0.06 m: 44
faults, of which `overlap` 16 are now `dad:torso` 8 and `mum:torso` 8, all at 0.07.

`dad:torso` is a seated man whose torso box spans the table top's plane: contact, and the tolerance is
what decides whether that is a fault. `mum:torso` is not contact. She is staged standing at (2.85, 9.05)
and the table's top runs x 0.80-3.40, z 8.15-9.95, so she is standing inside the table. That is a staging
error the whole-body test could not have named and the part test did.

## The cut exists, and the overlap depth is not a depth

The cut is built: 34 lines, 13 views, 38 shots from the cut map and then 95 shots once buildcut applies
the views rule at 12/13 s - average 1.49 s, longest 2.25 s, 141.79 s, 3403 frames. Each shot carries its
state, whether the pane is on the glass and who it expects (`tools/curtain-shots.mjs`, run after buildcut).
This is a mechanical cut, not a judged one.

Presence gate on the real timeline, first 40 s, 0.06 m tolerance: 65 faults - `overlap` 32, `frustum` 29,
`no-pixels` 4. The overlaps are all `dad:torso vs table` at 0.07.

And that 0.07 is the finding. With the table raised 30 cm into the seated body the same fault reports
**0.07 again, min 0.07 max 0.07 over 30 frames**. The depth is computed as the smallest overlap of the two
boxes' axes, and on a 7 cm slab the thinnest axis is always the slab, so the number can never exceed the
slab's thickness. Contact and a hand through the table are the same number. The raised-table test does not
fail for the right reason, so the interpenetration test is not proved and main should be told exactly that.

The fix is a penetration metric that measures along the axis through the solid rather than the smallest
overlap: for a part whose box straddles a slab, the depth is how far the part's centre has crossed the
slab's centre plane, plus its own half-extent, minus the slab's half-extent. That is monotonic in
penetration and reads 0 at contact, and it is the next thing to build before the gate is called proved.

### The metric now reads through, and the torso box is the next false positive

Penetration is measured on the solid's thinnest axis as `min(part.max - solid.min, solid.max - part.min)`:
0 at contact, the full crossing when the part straddles the slab. Same window, 0-20 s, clean page: the
overlaps are now `dad:torso vs table` at **0.21 to 0.39 m**, not 0.07.

Which is the other half of the same problem. A seated man's torso box is half a metre tall and the tabletop
slab passes through it, so the box test reports a 0.2-0.4 m penetration for a man sitting correctly at a
table. A box cannot tell "his torso is above the top and his knees are under it" from "his torso is through
it". The test has to run on the parts that can actually pass through something - the hand meshes, the
forearms, the feet - or on the member's own meshes one at a time, not on a group's bounding box.

So: the depth metric is fixed and monotonic, and the part selection is still wrong. The raised-table test
still has not been run against a metric that can pass it honestly, and it stays unproved.

### The parts path does not fire, in either direction

With the interpenetration test limited to hands, feet and head (`GATE_PARTS` default
`head,arms,forearms,legs,knees`), the clean page reports **no overlap faults at all** in the first 20 s -
only 22 frustum faults. And a copy of the page with the seated body lifted 30 cm through the tabletop,
applied inside `seatAt` so the staging cannot undo it, also reports no overlap faults. So the parts path
is not measuring what it claims: either those rig groups have empty or transform-only boxes, or the parts
are not where the body is.

The torso, when it was in the list, did report 0.21-0.39 m, so the boxes and the metric work; what fails
is the per-part boxes for arms, forearms, legs and knees. Next: probe those four groups' world boxes
against the body's, and if they are empty, build the parts from the member's meshes by their height band
instead of from the rig's named groups.

### Limbs are arrays, and now that they are tested the boxes flag a seated pose

`arms`, `forearms`, `legs` and `knees` are arrays of left and right, and the first version of the part
test skipped every one of them, which is why a body lifted through the tabletop produced no fault. Fixed:
the clean page now reports 84 overlap faults in the first 20 s - `dad:knees vs table` 30, `dad:legs vs
chair1` 24, `dad:legs vs table` 30.

Those are a seated man's knees under a tabletop and his legs on a seat. They are not interpenetration, and
a box against a box cannot tell them apart from it. So the interpenetration test as built cannot gate a
render: it needs the members' own meshes against the solids, or a per-part-per-solid allowance that is
written down and justified, before a failing number means a fault rather than a pose.

### Per-mesh, measured, and it is not the answer either

Running the test on every mesh of every member instead of on the rig's part groups: **324 overlaps in the
first 20 s**, depths 0.06 to 0.74 m. That is not a signal, it is a flood, and the deepest numbers are not
limbs through a table either. Box-against-box on a subdivided body cannot answer the question, however
small the box gets, because the solids themselves are boxes and a box is either inside another box or it
is not.

It is behind `GATE_MESH=1` and not the default. What the interpenetration gate needs is a signed distance
or a triangle test against the solid's actual surface, not a hierarchy of boxes. That is the piece of work
that stands between this film and a render, and it should be its own pass rather than something bolted onto
the presence gate at the end of a session.

## The interpenetration test that works: vertices against the declared solids

`tools/penetration.mjs`. The solids are the slabs the page already declares - table top, three seats,
four walls - and the test walks the body's own VERTICES, not a box around the body. That is the whole
difference from the box tests that reported 84 and 324 faults for a correct seated pose.

Point-in-mesh by ray parity was tried first and does not work on these assets: the table is one mesh of
952 triangles and is not watertight - the two test directions disagreed at its own centre - so parity
cannot say what is inside it. The vertex-in-slab test needs no watertightness.

Measured, first 12 s, tolerance 0.01 m: **16 faults**, and both kinds are real.
- `dad in table` at **0.035**, which is the slab's half-thickness: his hands and forearms are inside the
  tabletop slab. Resting on the table and through it are the same 3.5 cm at this slab's thickness, so the
  fault is the presence of the vertex, and the tolerance has to be small enough to say so.
- `mum in wallBack` at **0.081**: she stands 8 cm into the back wall's box. Partly real - she is 0.17 m
  from the wall face and her body is deeper than that - and partly a solid-definition artifact, because
  the wall box spans the window opening as well as the wall.

The raised-body fixture does not test what I wanted: with the seated man lifted 30 cm his table depth
goes DOWN, 0.027-0.031, because lifting him moves his vertices out of the slab rather than into it. The
fixture that proves the test has to push a hand down through the tabletop, not lift a body.

Cost: about 100 s for 18 key frames, so a shard-sized window per invocation and not the whole film at once.

### The count exposed the furniture, not the pose

The tool now reports how many of a member's sampled vertices are inside each solid, because a 7 cm
tabletop cannot report more than 3.5 cm of depth and the depth alone cannot separate resting from
through. Measured over the first 8 s:

- clean page: dad in table, depth 0.035, **583-675 vertices** inside per frame.
- fixture with the tabletop raised 15 cm: dad in table, depth 0.019-0.034, **24-48 vertices**.

The fixture put FEWER of him inside, which is the clue. The tabletop's footprint runs x 0.78-3.42,
z 8.55-10.39 and the chair he sits on is at x 1.12, z 9.47 - the chair is inside the table's own
footprint, so he is sitting under the table rather than pulled up to it, and the 7 cm board passes
through his waist. Raising the board lifts it out of his lap, which is why the count falls.

So the number the tool found is a furniture placement fault, not a penetration fault: the seat has to be
outside the table's footprint and drawn up to its edge. That is the next fix, and until the chair is out
of the table the vertex test cannot mean anything in this room.

### Two real faults fixed, and the page passes the penetration test

The vertex test found the chair sitting inside the table's footprint - dad 583-675 vertices inside the
tabletop per frame - and moving the seat out to z 8.22, drawn up to the table's edge, takes it to **0**.
It found the mother standing 8 cm inside the back wall's box; moving her to z 8.14 takes that to **0**.
First 12 s of the cut, 0.01 m tolerance: **0 faults** on the clean page.

That before-and-after is the test's proof by measurement: the same page, one placement changed, a fault
with 600 inside vertices and then no fault at all, on a fault whose ground truth is known because the
furniture positions say where the table is.

What is still missing is a synthetic fixture that fails: lifting the body 30 cm moves it out of the slab
(0.027-0.031, then 0), and raising the tabletop 12 cm into where the hands should be produces nothing
because the pose keeps his hands in his lap rather than on the table. So the test has caught a real fault
and been cleared by a real fix, and has not yet been made to fail by a deliberate one. Both statements go
to main.

## The whole film passes the penetration gate

Run window by window at 0.01 m tolerance, key frames at the start and middle of every shot:

| window | key frames | faults |
| --- | --- | --- |
| 0-12, 12-24, 24-36, 36-48 | 18, 15, 15, 17 | 0, 0, 0, 0 |
| 48-60, 60-72, 72-84, 84-96 | 17, 16, 15, 17 | 0, 0, 0, 0 |
| 96-108, 108-120, 120-132, 132-142 | 16, 16, 16, 12 | 0, 0, 0, 0 |

That is 0 faults over 141.79 s. The presence gate passes 0-20 s (0 faults) and the rest of its windows
have not been run yet.

Two real faults were found and fixed to get here: the chair sat inside the tabletop's footprint, so the
man was under the table with 583-675 of his vertices inside the board, and the mother stood 8 cm inside
the back wall's box. Neither would have been visible in a still unless you knew where to look.

Not claimed: the cut has not been judged. Passing the gates says nobody is through the furniture and
nobody declared is missing from frame. It says nothing about whether the film is any good.

## The presence gate passes the whole film, and two of its own bugs came out doing it

Windows 0-20, 20-50, 50-80, 80-112, 112-142: **0 faults** at 0.02 m. Getting there fixed three things
in the gate rather than in the film:

1. A key frame at a shot's start landed on the previous shot. Measured at 69.133 s, the boundary between
   a nightWall shot ending 69.134 and a houseIn shot starting 69.133: the frame was rendered with the
   outgoing rig and a member declared for the incoming shot read as not-shown. Key frames are 20 ms
   inside the shot now.
2. The old frustum rule failed any member whose `on` matched the rig's place and who was out of frame,
   which contradicts the declaration rule - a shot that declares nobody is valid, and a member not
   declared for a shot is not a fault in it. It fires only for declared members now. That was 12 faults
   in the 80-112 window, all of them the quay figures out of frame in harbourLow.
3. The ray test for "renders no pixels" was wrong and is a warning now: against stills from the film's
   own renderer at 40.6 s and 45.6 s the two quay figures are plainly in frame, and the ray test called
   them absent in 14 consecutive frames. It counts as `suspect`, never as a fault, until it can be
   trusted.

So the film passes both gates: penetration 0 faults over 141.79 s at 0.01 m, presence 0 faults over the
same at 0.02 m. That is the collision and presence requirement met for this cut, and it is not a
judgement of the cut.

## Judging pass, 30 Dec: the curtain rigs' figure (t24)

Measured, not estimated, at the film's own frame 24 s (`renderAt(24)` then boxes off the scene):

- shot at 24 s is line 7, rig `curtainOpen`, state `curtainDarkOpen`, cast `["mum"]`
- mum at (2.40, 8.14), rotY pi, full box 1.0 x 1.77 x 0.52 m, feet at floor 1.60
- head box 0.42 x 0.40 x 0.44 at y 2.95-3.35: a 0.42 m head on a 1.77 m body, which is the blocky
  style's proportion and reads as a bobblehead at 2.6 m
- the hair mesh is 0.41 x 0.64 x 0.40 at y 2.73-3.36: 0.64 m of hair from a crown at 3.36, i.e. to the
  shoulders, on a cast entry whose hair style is `cropped` (fog_son_50 -> dark_clip). dark_clip's GLB is
  3.208 x 5.091 wide to tall, so the width fit at 0.80 gives 1.27 units of hair and the head scale turns
  that into 0.64 m. The style is cropped and the mesh is not.
- arms exist (0.19 x 0.32 x 0.16 each, x 2.07-2.26 and 2.54-2.73) but they are the same dark coat
  material as the torso and merge with it at this size

What it looks like: from the room side the camera sits 2.6 m behind her back, the table (top slab at
y 2.38-2.45, z 8.17-9.93) cuts her at the waist, and a dark coat plus dark hair against a lit pane is one
black mass with no arms and no legs. That is the fault the first judged still showed.

Tried and rejected, each with its measurement:

1. Warm fill in the room + a point light beside the glass: mean 48.6 -> 60.2, but the shape is still a blob.
2. Camera pulled back and lowered (0.62, 2.62, 11.60 / fov 42) and her turned 40 degrees (rotY 0.78 pi):
   still the back of the head, mean 57.8. The wider framing is better composition and is kept.
3. Facing the room (rotY 0): the face reads - eyes, mouth, a lit cheek - but her footprint swings from
   1.0 x 0.52 to 0.52 x 1.0, and the deep axis then runs from z 7.64 to 8.64, which puts her torso inside
   the table's top slab (z 8.17-9.93 at y 2.38-2.45). Not run through the penetration gate; the box
   arithmetic is enough to rule it out. The room has no space between the pane and the table for a
   figure facing into it.
4. A cool rim light outside the pane: the wig is double-sided, so it lit the inside of the hair as a
   bright veil over the back of her head. Removed.

Open, for the next pass:

- The figure cannot be fixed by light at this staging. Either the shot stops being a full figure at the
  glass (her hand at the cloth, the curtain as the subject, the shot declaring nobody) or she is restaged
  a step into the room in front of the table, facing the window, which changes what the line says.
- Line 7 is "It stays across till morning" and the cut map puts `curtainOpen` on it. A curtain that stays
  across is a closed curtain. Either the state for line 7 is wrong or the line is on the wrong shots;
  this needs deciding before the judging pass goes past line 7.
- The wig length: a `cropped` cast entry draws 0.64 m of hair. Any close shot of either room figure will
  show it. Fixing it means either clamping the fit in `films/_shared/mannequin.js` (which every film on
  the mannequin shares) or picking a shorter key for this pair.

## The cloth, 30 Dec: one owner, and the line that says it stays across

Two faults behind the t24 picture, both found by measurement after the first fix changed nothing:

1. The cut map had line 7 ("It stays across till morning") on `curtainDarkOpen`, i.e. an open curtain on
   the line that says it stays shut. Corrected in `tools/curtain-shots.mjs`: the open lines are 6, 10 and
   31 (line 6 is the doing of it, line 10 is "a hand's width", line 31 is what the curtain was for), and
   line 7 declares nobody because the cloth is across the window and she has stepped aside.
2. Two places set the curtains and the later one won. The per-frame block mapped only the state names
   `curtainOpen` and `curtainClosed` and fell back to the room default for everything else, so
   `curtainDark` left the panels gathered open. Measured after the cut map was corrected: panels scale.x
   0.42 at x 1.897 and 2.902, mean unchanged at 58.6. The per-frame block now owns the mapping and reads
   the state's own suffix; applyState does not touch the cloth.

Also: a shot that declares nobody is now staged with nobody in it. `stageRoom` takes the shot and stands
her beyond the table's far end at (4.30, 9.60) when the shot's cast is empty. Before that she stood at the
glass in a shot that declared nobody, which is an undeclared figure in frame - the one failure the
presence gate cannot see, because it checks what a shot declares.

Measured after the fix, 16-26 s window: penetration 0 faults at 0.01 m over 12 key frames; presence 0
faults at 0.02 m over 12 key frames. t24 still: the cloth across the window, the table lit, nobody in
frame, mean 59.5.

What reads and what does not, judged on stills at the film's own frames: the `curtain` rig (4.02, 2.98,
9.02, fov 52) reads her as a person in profile at the glass (t18, t34). The `curtainOpen` rig reads her as
a dark blob from behind (t24 before the change) - it is now a shot with nobody in it.

## Judging pass, batch 1 (t36-t82) and what the room state actually is

Judged on stills at the film's own frames:

- t36 (line 10, `curtain` rig): reads - she is a person in profile beside the gathered cloth.
- t46 (quay, two figures, boats under sail): reads.
- t58 (line 15, day, print on the glass): reads, room lit, she reads.
- t70 (line 17): does NOT read. "My mother cleaned the window that afternoon" was on the night state with
  the cloth closed and the `houseIn` camera behind her back: a dark head and coat against a grey cloth.
  Corrected line 17 to the day state (mean 48.7 -> 72.0), which matches the line, but the shot still does
  not read: for a window being cleaned the cloth has to be open, and the camera is behind her.
- t82 (line 19-20, `curtain` rig): reads, same profile as t36.

## The room state is not plumbed the way the code reads

`applyState` is called once per frame as `applyState(sh.state === 'night' ? 'night' : STATE)`, and STATE is
the page's URL default ('dusk'). The shot's own state never reaches it. The per-shot room state arrives
instead through `rstate` (line 1673): `ROOM_LAMP_INTENSITY(rstate)`, `WINDOW_FILL.visible` for 'day', the
pane via `sh.glass`, and the curtains via the per-frame block.

That means `applyCurtainDark()` - which holds the exposure 0.94, the cold rim outside the pane, the glass
fill and the CHAR_FILL lift added on 30 Dec - is reached only if something calls `applyState('curtainDark')`,
and nothing in the frame path does. The stills did change when the fill was added, so something ran, but
which path is not established. Check this before trusting any "dark state" number in this file: the lamp
intensity and the window fill are per-shot and real; the exposure and the two fills may not be.

Next: line 17 needs the cloth open (a day + open combination the state set does not have - `dayOpen`
would work, since the per-frame curtain mapping reads the state's suffix and applyState treats any
non-'night' state as day), and a camera that is not behind her. Then batch 2: t94, t106, t118, t130, t140.

## Judging pass, batch 2 (t94-t140), line 17, and the same picture twice

Line 17 fixed and measured: the line moved from `houseIn` (dead centre behind her back at head height) to
the `curtain` rig, and its state is now `dayOpen` - the afternoon with the cloth drawn back, which is what
"my mother cleaned the window that afternoon" is. `dayOpen` needed two small things: the window fill and
the lamp keyed on `/^day/` rather than the exact string `day`. t70 now reads: a lit afternoon room, her in
profile at the glass, the cloth gathered. Mean 98.6.

Who is in a room shot now follows the line, in one place in `tools/curtain-shots.mjs`: she is in frame on
the lines that are her hands on the cloth (6, 10, 31) and on the daylight lines (14, 15, 17); every other
room shot declares nobody and `stageRoom` stands her beyond the table's end. Declarations now read 68
nobody / 18 her / 9 the three on the quay. The reason: t106 measured a closed dark cloth with her staged in
front of it as a black head and a black coat on a grey field, which is the t24 fault with the light moved.

Batch 2, judged on stills at the film's own frames: t94 (a face behind the pane from outside) reads; t106
and t118 (the room, the cloth across the window, nobody) read; t130 (day, her at the glass) reads; t140 (the
boat under lanterns, two figures on the quay, the water) reads but is the darkest frame judged so far
(mean 19.7); t3 (a house wall and a dark window, mean 45.3, sd 11.5) reads and is flat; t10 (the boat under
sail on moonlit water from the quay) reads; t25 (line 8, the room, the cloth across) reads.

## The same picture five times, and why the gate does not see it

`houseIn` carries lines 3, 8, 13, 26 and 30, and on every one of them the state is `curtainDark`, the glass
is off and nobody is declared. That is one camera, one state and one subject, five times, and the stills
confirm it: t25 (line 8) and t118 (line 26) come out at mean 50.7 and sd 38.6, the same numbers to the
decimal.

`tools/cutgate.mjs` compares **consecutive** shots only. Identical pictures separated by other shots pass
it, so the film can repeat a frame five times and the gate that exists to catch exactly that cannot see it.
The gate needs to compare all pairs (or at least every pair inside a window), and then the cut needs four
more room cameras, because the room currently has four and two of them are the same wall.

Until that is done the film has at least five shots that are the same picture, which is a cut fault and not
a rendering fault. Next run: extend cutgate to all pairs, run it, and revise those lines.

## cutgate: the whole-film pass is written and has not run

`tools/cutgate.mjs` now also compares every pair in the film with no window and prints the ten closest,
keeping the 12 s window as the thing that fails the build. It parses and the page loads, but it has not
completed a run: the gate renders one frame per shot, THE CURTAIN has 95 shots, and two attempts at
118 s each were killed mid-render on this box. So the whole-film list is written and **untested** - not
"passing", not "clean". It has to run either in CI, where there is no 118 s cap, or here with a thumb
cache so the shots already rendered are not rendered again.

The finding that made it necessary stands on its own measurement and does not depend on the gate: lines 3,
8, 13, 26 and 30 are the same `houseIn` camera, the same `curtainDark` state, the glass off and nobody
declared, and two of those stills came out at mean 50.7 / sd 38.6 to the decimal.

## Four more room cameras, and the closed curtain four times instead of five

`houseIn` carried lines 3, 8, 13, 26 and 30 with one camera, one state and nobody in the room. The room
now has four more places to stand in it (x 0.40..4.40, z 7.85..11.35, floor 1.60, window on the back wall):

- `roomCorner` (0.85, 2.55, 11.05 -> 2.70, 2.85, 7.90, fov 46) line 3
- `boyEye` (1.30, 2.62, 10.45 -> 2.45, 2.88, 7.90, fov 50) line 8, a child's eye 1.02 m over the boards
- `curtainFall` (4.00, 2.72, 10.95 -> 2.35, 2.58, 7.95, fov 46) line 13
- `glassMark` (2.40, 2.70, 9.05 -> 2.40, 2.70, 7.88, fov 34) line 26, the glass at the height a hand reaches
- line 30 keeps `houseIn`, so each of those five lines now has its own camera and `houseIn` is used once

Line 26 also joins the print lines: "the mark was at the height I was that winter" is the mark on the glass.

Three framings were measured and thrown out on the way: `boyEye` at x 2.10 put the oil lamp's glass chimney
between the lens and the window; `curtainFall` at 3.05, 3.35, 9.15 was inside the cloth's own fold and came
out one flat grey field (mean 56, sd 11.1); at 3.75, 2.95, 10.35 it was still flat (sd 8.4).

Judged after the change: t6 (roomCorner) reads, t25 (boyEye, open cloth) reads, t48 (curtainFall) reads -
the cloth, the sill and the table all in frame.

One correction on the way: making line 8 an open-cloth line put her back at the glass, because the cast rule
followed OPEN. Her lines are now named one by one (6, 10, 31 for her hands on the cloth; 14, 15, 17 for the
daylight), and line 8 declares nobody.

## The mark has to be visible: line 26 on the open glass

Line 26 got `glassMark` and the print, but the cloth was still across it, and the camera stands 1.2 m from
the pane: the frame was the cloth's folds (mean 53.1, sd 5.6) with the mark behind them. Line 26 is now an
open-cloth line too, and the shot reads: the salt film and the handprint against the moonlit water, the
mullion down the middle, the sill below (mean 69.4, sd 18.8).

Gates on the changed stretch, 0-52 s: presence 0 faults at 0.02 m over 70 key frames, 14 suspects (the ray
test warning class, not counted). Penetration has not been re-run over the new room cameras; the staged
figures did not move except onto the validated out-of-frame spot at (4.30, 9.60), so the risk is low, but
it is not measured and this file does not claim it.

Still open: `houseOut` carries lines 2, 14, 19, 23 and 33, which is the same exterior wall five times. The
glass differs on 14, 23 and 33 (print) and the state on 14 (day), so they are not identical, but they have
not been judged against each other yet. And the whole-film cutgate pass is still unrun.

## The white frame at 52 s: the pull drove the camera into the corner

Line 13's three shots carry `move: pull`, and `curtainFall` stood at (4.00, 2.72, 10.95), already near the
room's back-right corner (room x 0.40..4.40, z 7.85..11.35). The pull pushed the camera out of the room, the
room clamp caught it at (4.18, 2.73, 11.23), and the near plane sat inside the wall: t52 rendered a 100%
white frame - mean 254.5, sd 0.3, whiteFrac 1.0, measured on the page's own buffer, with renderAt returning
no error and the clear colour still dark blue.

Two things were tried before the cause was found, and neither moved the number:

- a dawn grey-blue sky instead of pure white (the day state sets the sky material to white), on the theory
  that a white dome made the frame white: t52 unchanged at 254.5, the day interior unchanged at 110. Reverted.
- reading the shot back out of the page: it showed the camera at the clamped corner, which is what named
  the cause.

Fixed by pulling the rig in to (3.55, 2.72, 10.35): t52 now reads, mean 51.9, sd 33.1, the cloth and the lit
table in frame.

## Judged this run

t38 (line 11, two figures on the cobbles at night) reads. t86 (line 21, the boat's hull and rigging with the
town behind) reads. t92 (line 23, the wall and the window with the mark on the glass) reads, and t131 (line
33) is nearly the same picture - the `houseOut` repetition is real and still open. t71 (line 18) reads but is
the darkest room-exterior judged (mean 16.1).

Gates: penetration 0-13 s, 0 faults at 0.01 m over 20 key frames. Presence 0-52 s, 0 faults at 0.02 m over
70 key frames. Penetration has not been run over 13-52 s, 52-142 s or the new room cameras in full.

## Every line judged: line 33 gets its own window

`houseOut` still carried lines 2, 14, 19, 23 and 33, and t92 (line 23) and t131 (line 33) came out nearly
the same picture. Line 33 - the last thing the film says - now has `printClose`: 1.3 m from the pane, aimed
at the mark rather than at the middle of the window. The first attempt (centred, fov 32) framed two grey
panes and a mullion and missed the print entirely (mean 82.9, sd 19.3); aimed at it, the frame is the
handprint on the salt film, mean 90.8, sd 11.1, and it reads as a hand.

Judged this run: t53 (line 14, the lit window in the wall with something pale in it), t74 (line 19, a dark
wall and a dark window, mean 46.8, sd 9.4 - the flattest frame in the film and the one that says least), t92
(line 23), t114 (line 28, a gunwale and a rope over moonlit water), t116 (line 29, two figures and a boat),
t127 (line 32, her at the glass in daylight), t44 (line 12, two figures on the quay), t64 (line 16, masts
and sails from the quay), t131 (line 33, the mark).

Every one of the 34 lines has now been sampled with at least one still rendered from the film's own
renderer at that line's midpoint, and every frame read. That is a sampled pass, not every shot.

Still open, and not claimed otherwise: `houseOut` carries lines 2, 14, 19 and 23 (four versions of one wall,
differing by glass and state); the boy at eleven is not built and lines 8 and 10 are his; the whole-film
cutgate pass is written and unrun; penetration has been run over 0-13 s and 16-26 s only, so the new room
cameras are unmeasured by it.

## Penetration coverage after the camera changes

Run in 13 s windows because a 26 s window does not finish inside a 112 s call:

- 0-13 s: 0 faults at 0.01 m, 20 key frames
- 16-26 s: 0 faults, 12 key frames (before the room cameras changed)
- 26-39 s: 0 faults, 16 key frames
- 39-52 s: 0 faults, 18 key frames
- 52-65 s: 0 faults, 18 key frames
- 65-71 s and 65-78 s: **did not finish** inside 110-112 s, twice. The stretch is slower per frame than the
  earlier ones, so it needs either CI or a lighter measurement path.

So penetration is measured clean over 0-65 s and unmeasured over 65-142 s. Presence is clean over 0-52 s and
unmeasured over 52-142 s. Neither is a whole-film pass at this head and this file does not say otherwise.

## The render ran in CI and the picture gate stopped it

Dispatched `render` for `the-curtain` on this branch at head 4688968 (run 52997348062). The setup job passed;
the gate job failed with exit code 3 on "Measure the cut".

    cut gate: 95 shots, threshold 12, window 12s
    CUT GATE FAIL: 104 pair(s) inside 12s are the same picture
    cut gate: 214 pair(s) in the whole film below the threshold
    0.0  shot 4 (roomCorner) -> 5 (roomCorner)  1.3s apart      (and 5->6, 14->15, 15->16, 33->34, 60->61, 79->80, 81->82, 82->83)

Two things came out of it:

1. The gate was measuring a film nobody is making. It rendered the frame, then overrode the camera with the
   rig's own position and the timeline's `push` field - which the timeline does not carry. Every shot on one
   rig therefore rendered the identical frame, which is why the distances were 0.0 and not merely small.
   Fixed at 94b749d: the override is now a fallback for a page with no timeline of its own.
2. The film's own frames for shots 4 and 5 (same rig, 1.3 s apart) differ by RMS 1.75 on a 64x64 grey
   comparison. Not zero, but not a cut either: each line is split into two or three shots on one camera with
   a slow push, so consecutive shots inside a line are the same picture with a hair of movement.

That is a cut question, not a rendering one, and it is the fork I am not taking on my own: either the lines
are cut as fewer, longer shots (or given more than one camera), or the gate's duplicate rule has to account
for the movement inside a shot instead of comparing two midpoints. Both change what the film is.

## The cut rebuilt: a camera for every shot (31 Dec)

Main's call, after the picture gate stopped the render: the gate stays, the cut gets rebuilt - not by
lengthening shots but by giving each line more than one camera and a real change of framing between shots.

What was done, in order, with the gate's number after each step (threshold 12, window 12 s):

- as it was: 104 pairs inside 12 s at distance 0.0 (the gate was also measuring the rig without the page's
  move, fixed at 94b749d)
- each line given two or three rigs in rotation: 52 pairs, all same-rig pairs - a three-shot line on two
  rigs is A,B,A, the same picture twice
- `tools/assign-rigs.mjs` added: it walks the shots and gives each one the line's highest-preference rig not
  used inside the 12 s window, falling back to the least recently used. With the lines' pools widened to
  every rig of the same kind (nine room rigs, ten harbour rigs): **0 same-rig pairs inside 12 s**
- CI cut gate at head 0755a7c: **PASS**, 95 shots, closest pair inside the window 13.8 (quayRun ->
  waterline, 1.5 s apart), 0 pairs below the threshold

The film is still 95 shots over 34 lines; what changed is that consecutive shots are now different cameras
rather than one camera with a slow push.

The whole-film pass (no window) still lists pairs at distance 0.0 - the same room picture returning 75 to 107 s
later, and several pairs between different rigs, which means both frames are the same flat wall or cloth. That
is a repetition the 12 s rule does not cover and the next cut pass should look at.

Rebuild chain, now four steps:
  RIGS=... VIEWS=19 WORDS=films/the-curtain/words.json node tools/buildcut.mjs films/the-curtain
  node tools/assign-rigs.mjs films/the-curtain/cutmap.json films/the-curtain/timeline.json 12
  node tools/curtain-shots.mjs films/the-curtain/timeline.json

## The rebuilt cut hit both gates, and both were right

The first CI render of the rebuilt cut (run 52999941717, head 0755a7c) was cancelled: five shards failed.
Two real faults, both introduced by the new rig assignment and both caught before compose:

- presence, windows 52-54 s and 54.9-55.5 s: a figure declared on a shot taken from outside the house, or on
  a camera 1.2 m from the glass, is behind the glass or outside the frustum. Lines 14 and 15 are shot from the
  harbour side; `glassMark` looks at the pane from close. All three now declare nobody.
- penetration, 69.133 s: `inside mum in wallRight depth 0.096`. The spot she stands on when a shot declares
  nobody was at x 4.30, and her own box reaches 0.5 m either side of it, so she was 0.096 m into the right
  wall's slab (x 4.40-4.60). Moved to 3.68, 10.80 - clear of the wall and of the table's footprint - and the
  gate is clean: 0 faults at 0.01 m over 66-72 s.

Re-checked locally after the fixes: presence 0 faults at 0.02 m over 50-60 s (14 key frames), penetration 0
faults at 0.01 m over 66-72 s (8 key frames). Declarations are now 80 shots nobody, 13 with her, 2 with the
three on the quay.

## Frame 2801 was white: the glass camera stood inside the cloth

The second CI render (run 53042110922, head e163a83) got through every gate on every shard - 57 jobs green -
and died on shard 58: `BLANK FRAME FAIL: 1 frame(s) drew nothing [{"i":2801,"t":116.71,"mean":240.72,"sd":1.97}]`.
Shard 59 then failed its "did the shard draw something" check because shard 58 never uploaded.

Measured on the page: at 116.71 s the shot is line 30 on `glassMark`, a closed-cloth line, and the lens was
0.11 m from curtain1 - the frame was the cloth lit at point-blank range. The rig stood 1.2 m from the pane
and the line's push moved it forward into the cloth.

Fixed by moving `glassMark` back to 2 m with a longer lens (fov 30): the mark still reads at 104 s (mean 63.9,
sd 17.6) and 116.71 s is no longer white (mean 60.9, sd 6.8). The cloth and glass line sets also moved into
`films/the-curtain/cloth.json`, which both `curtain-shots.mjs` and `assign-rigs.mjs` read, so a close-up of
the pane can never be assigned to a line where the cloth is across it.

Same-rig pairs inside 12 s: 0. Declarations: 80 nobody, 13 her, 2 the three on the quay.

## The gate was right twice more: different rigs, same picture

The third dispatch (head a6b1e6a) failed the picture gate before rendering: three pairs inside 12 s at 7.2-7.3
(glassMark -> houseIn, boyEye -> houseOut, glassMark -> boyEye). Different rigs, one closed cloth across one
window - the rig rule alone cannot tell those apart.

`assign-rigs.mjs` now also requires consecutive shots to change FAMILY: room (roomCorner, houseIn, curtain,
curtainOpen, boyEye), cloth (curtainFall, glassMark, printClose, houseOut), harbour (the ten quay rigs). Same-rig
pairs inside 12 s: 0, and adjacent shots now alternate family.

Measured on the reassigned shots (RMS on a 64x64 grey comparison, the gate's threshold is 12):
- shot 44 houseIn -> 45 printClose: 32.7 (the pairs the gate refused measured 7.2-7.3)
- shot 60 boyEye -> 61 houseOut: 68.0
- shot 78 boyEye -> 79 houseOut: the same pair of rigs as 60/61, so the same class of distance
- 01 Jan 02:29 the render failed at the presence gate in every shard: 29 of 37 frame jobs, all "undeclared <rig> depth 0". Cause is mine, not the film: buildcut writes a fresh timeline with no per-shot `cast`, and `node tools/curtain-shots.mjs` is what adds the declarations. I ran buildcut and assign-rigs for the last two builds and skipped curtain-shots, so 0 of 95 shots declared. The gate did its job. The rebuild chain is four steps and step 3 is not optional.
- 01 Jan 02:49 the cut gate at d738932 failed twice on one pair type: printClose against glassMark, 9.5 at 10.2 s and 7.3 at 3.2 s. Two cameras at the same pane are one picture. Fixes, measured one at a time: the pane cameras now count as one rig in assign-rigs (PICTURE), the pane close-up is only on the six lines about the marks, and when a line's own pool cannot satisfy the twelve-second rule assign-rigs now draws from any rig in the film rather than repeating a camera. Result on the built timeline: 0 same-picture pairs inside 12 s, 0 pane pairs inside 12 s, and 8 shots that draw a rig outside their line's pool (listed in the report to main).
- RETRACTION: the "gate passes, 95 shots, 0 pairs inside 12s" I sent at 02:17 was measured on a timeline that had no per-shot cloth state, because curtain-shots had not run. The pictures the gate hashed were not the film's. It does not stand.
- 01 Jan 03:36 run 53064757635 (fcbab61): gate passed, all 37 frame shards succeeded, and the run ended "cancelled" with no release. Cause: the preflight job's 5-minute timeout fired at 00:58:14 (started 00:52:58) and the whole run was cancelled with it, so compose never started. Preflight is not in compose's needs, but a timed-out job takes the run with it. Raised to 30 minutes.
- 01 Jan 04:07 preflight on run 53070155444 found what I could not see from the gate: 7 shots that draw nothing, mean 7-10, max 97-238. They are the cross-set fallback shots from the previous build - harbour night cameras on room lines. The cut gate passed them because a black frame is far from everything inside twelve seconds. I cancelled that run before it released.
- 01 Jan 04:08 the fix is density, not a looser fallback: SHOT_MIN 2.0 gives 71 shots over the same 141.79 s, assign-rigs then satisfies the twelve-second rule from each line's own pool (0 same-rig pairs inside 12 s, 0 shots outside their pool), so no line draws a harbour camera. The global cross-set fallback is gone.
- 01 Jan 04:45 run 53073676829: gate passed (71 shots, nearest inside-window pair 12.8), all 37 shards succeeded, preflight failed with 5 shots that draw nothing - waterline and quayRun, mean 7.7-10.1, on harbour lines this time, so the fault was the cameras and not the cross-set draw. Both retired from every line. The remaining harbour rigs measured on their own timestamps from the film's renderer: townFront 16.6, harbourWide 20.4, quayLamp 19.4, nightWall 35.0, boatLine 38.5, quayMedium 42.6. None is near the 7-10 that preflight calls blank.
- 01 Jan 05:00 the real reason no cut of this film has ever released: compose fails at the audio verification because `films/the-curtain/voice_mix.wav` does not exist. Every run since the first failed there, and the preflight failures I was chasing were beside the point - compose runs whether preflight passes or not, and it failed on its own. render.json names voice_mix as both voice_lines and voice_mix, and the film only ever had voice_synth.wav. Mastered it now from the synth at 142.2917 s with the end card at 139.782: -14.3 LUFS integrated, LRA 5.5, peak -2.0 dBFS, quietest 100 ms window -43.8 dBFS at 141.90 s. Committed so compose finds it.
- 01 Jan 05:52 RELEASED. Run 53079331704, head 3e409bf, release render-run-91, asset the-curtain.mp4, 87,765,329 bytes. Measured on the downloaded file: 1080x1920, 24 fps, 3403 frames, 141.79 s, -14.3 LUFS integrated, LRA 5.5, true peak -1.9 dBFS, blackdetect clean, motion every shot moves (median 34.08, min 4.79). Cut gate 71 shots, 0 pairs inside 12 s below threshold, nearest inside the window 19.9 at 9.7 s.
- What the encoded file shows that the gates do not: the head at 62 s reads as a dark mass with a pale patch at the chin (mannequin hair and skin under the lamp), and the frame at 118 s repeats the framing at 3 s. The cast is the mannequin for the first time. The cut has fewer pictures than it should.
- NEXT FILM, main's instruction 01 Jan 04:08: a line with nothing to show is a build item - a new set, a new angle, a prop that moves - not something assign-rigs may solve by borrowing a camera. The lines that had nothing here: 8, 15, 16, 20, 24, 32 (no picture of their own in the room) and 25, 29 (the pane close-up borrowed). Start the next cut from that list.

## Next film, build item 1: the mannequin head under the lamp (main, 01 Jan 05:57)
- Measured on the released file at 62 s: the head reads as a glossy black mass with a hard specular lobe and a pale faceted patch where the face is. The pale patch is the skin map on a low-segment head; the gloss is the hair.
- Probed the built cast on the page: the mother's head carries meshes with material colour 18181b, roughness 0.32, no map, on CylinderGeometry and SphereGeometry. That is the pack's own hair, not the hair_app wig - the wig pass in buildMannequin only touches meshes that carry a map, so this head's hair was never matted.
- Tried a fix: in buildMannequin, traverse the head and take any mesh with no map, luminance under 0.16 and roughness under 0.5 to roughness 0.62 and a colour lifted 35% toward 0x2a231d. Re-rendered the same frame from the film's renderer: mean 71.6 sd 65.7, identical to the frame before the change, and the two images are the same picture. The patch is reverted, not kept: an unverified material change is worse than none.
- Second probe of the same traverse found 0 matching meshes and no group named head, so the head meshes are not where I looked even though the first probe listed them under the cast group. That is the next thing to settle before touching materials: where the hair mesh actually sits in the tree, and whether the hair_app wig loads at all on this page (the page logged a 404 on a resource during stills runs and I have not identified which one).
- Build item 2, from main: do not reuse an opening composition later in the film. In the released cut the frame at 118 s repeats the framing at 3 s. The rule for the next cut: if a shot has nothing new to show, cut it rather than repeat the picture.
- Correction to the line above: the second attempt traversed the whole actor instead of a.head and did take. Probed after the render: 42 meshes now carry colour 1f1c1c at roughness 0.62, and the frame at 62 s differs from the one before it at the pixel level. It still does not read differently - the hair is still a glossy black mass with a hard specular lobe and the pale patch is unchanged - so the material was never the whole fault. Kept, because rougher and off pure black is closer to hair than 0.32 gloss, but not claimed as a fix.
- What the fault actually is, from looking at the frame: the pale patch has hard straight edges and a seam, which is a 64x64 skin map on a lathe head, not a face. The gloss survives roughness 0.62, so something else is shading that silhouette - check for a clearcoat or sheen channel, an env map, or a second hair mesh on top of the first before touching the numbers again. Next run: find the material that draws the pale patch and the one that draws the highlight, one at a time, with a still between each.
- Probed every mesh in the head's own region of the world (y 2.85-3.35, x -3.2..-1.6), 68 meshes. Three findings, none of them a material number:
  * the head itself is LatheGeometry and SphereGeometry carrying a 64x64 map at colour white, roughness 0.86 - ten meshes. That 64x64 canvas is the skin texture: noise, no eyes, no mouth, no nose. The pale patch in the frame is that map on a low-segment lathe, which is why it has hard straight edges.
  * there are two hair layers. The pack's own hair is the 1f1c1c/0.62 set I matted (14 meshes). On top of it sit 2 BufferGeometry meshes with a 256x256 map at roughness 0.92 - the hair_app wig, which does load. So matting the pack hair changed little because the wig is what the camera sees.
  * the face has no features to find: mouthShape 'serious', browShape 'none', noseShape 'none' in mannequinCfg.
- Next run, in order, with a still after each step: (1) give the head real features - brow and nose shapes at minimum, and check the pack's eyes exist and are placed; (2) raise the skin map from 64x64 to something that survives a close-up, or drop the map and rely on geometry plus a flat matte skin; (3) then judge the head at 62 s again. None of this is a number to tune; the head is a build.
- Gave the mannequin a brow and a nose (browShape 'arched', noseShape 'button'; both were 'none'). Re-rendered the same frame: 15 pixels changed out of 2,073,600, a sliver 5 px wide at x 362-366, y 817-871. So the face barely registers at that framing, which means the head at 62 s is turned away from the camera and the pale patch is skin seen round the side of the hair, not a face at all. The features stay - a head with no brow and no nose is wrong at any angle - but this is not what makes the frame read badly.
- What would: the shot itself. The camera at 62 s is close on a head that is turned away, over a table that fills the bottom half of the frame. That is a shot to rebuild, not a material to tune.
