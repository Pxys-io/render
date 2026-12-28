# THE OARS AT NIGHT

Taken from `films/_queue/THE-OARS-AT-NIGHT.txt` on 28 Dec, straight after THE FOG's render. The spec is
here as `spec.txt`, and `narration.txt` and `narration_style.txt` are cut out of it verbatim: 32 lines,
357 words, longest 78 characters, which is what the spec asks for.

## What it needs that exists

The quay at night, the berths, the head of the quay, the boat at the berth with one lamp, the harbour
water and the far side, the house interior at night with the door and the boots, and the room where the
mother sleeps. All of them are built: they are the harbour and the house from THE FOG and the films
before it. The night state exists as a named state and is what THE FOG's lamp shots are lit in.

## What it needs that does not

- **The cast.** A boy of sixteen, the same man at fifty-one, and the mother. The shared module has the
  father at thirty and the son at nine and at fifty; this film needs its own entries so that the boy and
  the man are the same man across thirty-five years, which is the same problem THE FOG solved for its
  father.
- **The sound has to be believable as a rope.** The film's turn is not that the sound gets louder, it is
  that it comes nearer: a halyard on a mast, a fender between hulls, water under a pontoon, all at one
  slow tempo, then the same tapping moving berth by berth. The mix is a real piece of work and it is the
  half of this film the picture cannot carry.
- **A boat with empty rowlocks and no oars in her.** The kit hull has thwarts; whether it has rowlocks is
  not yet measured. If it does not, the close rowlock shots in beat 14 have nothing to be close on, and
  that is a missing kit piece to be named, not a thing to build from primitives.

## Where it stands

`beats.json`: the spec's 21 beats with their durations and subjects, 137.0 s of beat time, cut out of the
spec verbatim. The take is requested from main. Then the cast entries, the cut map, the cut, the sound.

The sound is the half of this film the picture cannot carry, and it is worth saying plainly now: the
audience has to believe the mother for twelve lines. Three ordinary harbour sounds at one slow tempo -
a halyard on a mast, a fender between hulls, water under a pontoon - and only then the same tapping
moving berth by berth. If the mix gives the game away early the film is a ghost story; if it never does,
the turn has nothing to turn.

## The cast

Three entries in `films/_shared/characters.js`: `oars_boy_16`, `oars_man_51` and `oars_mother`. The boy
and the man are one person thirty-five years apart - same skin, the same hair colour gone grey, the same
jumper under a coat - because the last line of the film is a man sitting down with the boots he wore as a
boy and the audience has to be looking at the same person. The mother is an apron and a bun.

Nothing is staged on them yet: the film has no page.

## The take, and the end of it

`voice_synth.wav`: mono, 24 kHz, 137.84 s, written from main's take. `align_lines.py` reads 32 lines and
4.56 words a second overall, and every line is inside 2.4 to 6.5 words a second except the last one.

**The last line is 0.61 s for 8 words, 13.1 words a second.** That is not a reading of "And it goes past
more slowly every year." Measured straight off the audio in quarter-second windows, the speech after
134.5 s is two bursts: 134.5-136.25 and 136.75-137.4, and then the file ends at 137.84. The line before it
is 15 words and needs about 4.5 s, which puts it at 131.6-136.2 and leaves 0.65 s for the last line.

Main confirmed the take was cut short and sent a second one, 144.20 s. Aligned: the closing line runs
140.95-143.62, 2.67 s for 8 words at 3.00 words a second, which is the pace of the rest of the film. The
first take is discarded.

One line read fast: line 29, "My mother died without ever saying his name again", came out at
128.79-129.90 for 9 words. The speech detector found one chunk there, so it was a quick read and not a
missing tail.

Main re-read that line on its own (4.44 s, speech 0.32-3.96 of it) and it is spliced in place of the old
one: head to the end of line 28, a 1.16 s gap - the median gap between lines in this take - the new line,
another 1.16 s, then the old audio from the start of line 30. Duration 147.48 s, and every line after 29
is the old timing shifted by 3.28 s.

The global aligner then mis-partitioned around the splice: it gave the first breath of the new line to
line 28 and read line 29 as 130.31-132.32. The lines either side of a splice are not a matter of opinion,
so the timing is fixed by hand where the splice is: line 29 runs 128.68-132.32, 9 words at 2.47 words a
second, and nothing else moves except the shift. All 32 lines are inside 2.0 to 6.5 words a second.

## The rigs each beat can have, and the two pieces that do not exist

Read against THE FOG's rig list, which is the harbour and the house this film inherits. Nothing new is
built for this list; where a beat has no rig, it says so.

- **The quay and the berths** (beats 1, 6, 7, 8, 9, 12, 15, 17, 20): `quayWatch`, `quayMedium`, `quayRun`,
  `quayLamp`, `harbourLow`, `harbourWide`, `boatLine`, `boatStern`, `nightWall`, `waterline`,
  `figureTest`. Nine beats and eleven rigs, which is enough for the picture gate's twelve seconds.
- **The rope and the sound** (beat 4): `boatStern`, `boatLine`, `waterline`, `nightWall`. A halyard on a
  mast is in the kit; a fender between two hulls is not a piece this repo has, and beat 4's second shot
  asks for one. Either it is shot on the halyard and the water, or the fender is named as missing.
- **The house** (beats 3, 5, 10, 11, 18, 19): `kitchenPair`, `kitchenClose`, `kitchenWindow`,
  `kitchenDoor`, `tableTop`, `firePair`, `fireClose`, `fireWide`. The door, the hall and the boots work.
  **The mother's bed does not exist**: there is no bed in the house kit list and the room in this film is
  not the kitchen. Beat 11 is four shots of her asleep, and building a bed from primitives is the thing I
  am not allowed to do. That beat needs a bed model or a different shot of the same fact.
- **The boat at the berth with one lamp** (beats 13, 14, 15): `boatStern` and `boatLine` are the moored
  hull; the lamp is a light and a glow sprite, both of which exist. **The rowlocks do not exist as a
  piece**: beat 14 is five shots of empty rowlocks and the kit hull has thwarts but no rowlock model. If
  it has none, beat 14 is a close on the gunwale and the thwarts, and the line about no oars is carried by
  the caption and the empty boat rather than by a rowlock in frame.

**Main's call, 28 Dec: source neither.** The mother's room is shot without a bed in frame and the room is
a room; beat 14 is shot without rowlocks, because the oars read at night without them. If a beat cannot be
shot without the piece, the beat is cut and the line that lost a shot is reported. Nothing so far needs
cutting: the bed was only ever in beat 11's shots as furniture, and beat 14's close is the gunwale and the
thwarts.

## The cut, built

`line_starts.json` from the alignment (32 lines, 147.48 s) and `cutmap.json` with all 32 lines on sets that
exist. `buildcut` gives **100 shots, 147.25 s, 3,534 frames, no missing set**, on 19 rigs: boatLine 8,
harbourLow 7, boatStern 7, kitchenDoor 7, quayWatch / quayMedium / quayLamp / nightWall / kitchenClose /
kitchenWindow 6 each, quayRun / waterline 5, harbourWide / tableTop / kitchenPair / figureTest 4,
firePair / fireClose / fireWide 3. No fog rig leaked into the cut.

The film has no page yet, so this timeline is the cut's arithmetic and not its picture. The page is the
next piece of work: the harbour, the quay, the house and the boat all come from THE FOG's page, and what
this film adds is the night state over more of the harbour and the mother's room.

## The page, first load

`index.html` is copied from THE FOG's page on 28 Dec and changed in four places: it fetches this film's
timeline, the default state is night rather than dusk, the boat in the fog and the man in her are switched
off (they are the other film's image), and the header says what it is. It loads, it renders, and `renderAt`
drives the cut.

What it does not have yet is its own framings. Three frames pulled through `renderAt` at 1.0, 60.0 and
140.0 s all come back as the moored hull's quarterdeck at close range with a spar across the top: THE FOG's
quay rigs stand against that hull, which in that film was hidden on the fog shots and was the point on the
quay ones. Here the quay is meant to be empty and the only boat that matters is the one at his own berth.

So the next piece of work on this film is a rig pass of its own: an empty quay from the shore end, the
berths with their rings and ropes, the head of the quay with its lamp, the boat at his berth with the lamp
in her bows, and the house door. The sets are all there; the cameras are not.

Two faults found by looking at the film's own frames, both inherited from the page it was copied from:

- **THE FOG's two men were standing on this quay.** They are registered on the set 'quay', so every quay
  shot had two men in daylight clothes, at night, on a quay the narration says is empty. The copy
  registers them on a set this film never shoots.
- **`quayWatch` is not a framing this film can use.** In THE FOG it stands a metre from the moored hull's
  quarterdeck, which was right when the quay shots were about the people standing on it; here every frame
  it gave was a ship's stern at close range with a spar across the top. It is out of the cut map - twelve
  lines named it - and the quay beats run on `harbourWide`, `harbourLow`, `quayMedium`, `quayRun` and
  `quayLamp`.

With those two out, 1.0 s is what the film opens on: an empty quay at night, cobbles, a bollard in the
foreground, the houses dark, the lamp's light lying on the stones. `harbourWide` at night gives the quay
with its lamp, the houses, the moored boat and the lamp's reflection in the water.

Still to do on this film: the rest of the rig pass (the berths and their rings, the head of the quay, the
boat at his berth with the lamp in her bows, the house door), staging the three people, then the gate.

Two more frames through the cut, and both are wrong in a way that has to be fixed before the rig pass is
finished: 100.0 s measures 19.8 mean and 145.0 s measures 9.5 mean with a maximum of 133, which is a nearly
black frame. At 145 s the film is on line 31 - the man on the step with his boots beside him - and the
frame is a dark quay wall, water, and the roofs of the town with nothing lit in them: no door, no step, no
man, no lamp.

That is the same fault as quayWatch in a different place: the house rigs were built for THE FOG's kitchen
and its fire, and the night state here has no light at the door at all. The rig pass needs a lamp at the
door and a framing that has the step in it, or those last two lines are shot somewhere else.

**The fog's room pair was in this film too.** They are registered on the room set, so the room shots here
were two men at a table this film does not have - at 145 s, the beat where the man sits on the step, the
frame was the father's and the son's faces at close range. Out, the same way the quay pair went.

**And the widening bridged the two sets.** Lines 4, 5, 31 and 32 named a quay rig alongside the house rigs,
and the co-named widening then pulled harbour rigs into the room's lines: 145 s was shot on `harbourLow`
and measured 9.5 mean - a dark quay wall with nothing lit in it. With those four lines house-only, 145 s is
in the room at 75.2 mean.

The room at night is an orange wall and two chairs with nothing in it: correct for a film whose own three
people are not staged yet, and not a frame yet either. That and the door are the next pass.

### The rig pass, 28 Dec 09:15-09:30

**The house's own door is built.** Until now the only doorway in the page was the boathouse's on the far
side of the quay, and the house the film ends at was a plaster wall: the last four lines had no step to sit
on and no light to sit in. There is a door on the harbour face at x 3.62, z 7.85 - jamb, leaf folded back
against the wall, a stoop, a lantern on the wall beside it and a pool on the cobbles - all of it built from
the same pieces as the boathouse doorway, because the kit has no door in it.

**The stoop is 42 cm, not 17.** A man sitting on a doorstep has his knees up round his ears; the shared sit
pose puts the thighs forward and the shins down, so the seat has to be about a chair's height or the figure
is a crouch. Measured on the figure after the change: hips at 2.04, stoop top at 2.02, lowest point 1.599
against a ground of 1.60. He is seated on it, with his boots on the stones.

**Three rigs on the door and one at the head of the quay**: houseStep, houseStepWide, houseDoor, headQuay.

**The three people are in.** oars_boy_16 at the head of the quay facing the water, oars_man_51 seated on the
stoop, oars_mother asleep in the chair by the fire (no bed - main's call). The boy and the man are one
person forty years apart and are never drawn in the same shot: the era comes from the line, 29 and after is
the man.

**The lamp in her bows** is on the moored hull at her forward end, and it goes out at line 28, which is the
line that says so.

**A line that names its own rigs now shoots them.** buildcut rotated every shot through the whole rig list
by shot number, so the last four lines - a man at his own door - cut to the harbour, the berths and the open
water. `ownRigs: true` on a cut-map line keeps the rotation inside that line's own rigs. Measured at 145.2 s
before and after: the water with a lamp on it, then the lit door and the man on the step.

**Still wrong at 145 s**: his arms. The shared sit pose puts the hands on a table, and there is no table on
a doorstep, so he sits with both arms out in front of him at nothing. The seat, the step, the light and the
lantern all measure right; the arms are the next pass.

**Line 27 took the door rigs.** It is the head of the quay, where he stops, and the door is where he did not
go: with four door rigs on it, the frame at 120.6 s was the side of an empty stoop at night with no figure
in it, because the boy is at the head of the quay and the seated man is not in this era. The line is back on
headQuay, quayMedium, harbourLow and boatLine.

**Open fault, 09:26.** `ownRigs: true` is set on the eight lines that name their own rigs and the branch is
in tools/buildcut.mjs (line 157), and the built timeline still rotates line 27 through the whole rig list:
it comes out headQuay, harbourLow, houseStepWide, houseStep, houseDoor, which is the global rotation and not
the four rigs the line names. STATE_RIGS is empty in this build, so the state branch is not the cause.
Unresolved; the next run starts here. Until it is fixed the timeline on lines 18, 22 and 27 does not match
the cut map, and line 27 carries two door shots it should not have.

### The door beat, measured 28 Dec 09:55

The first framings of the door were 1.5 m from a stoop and framed the side of a stone: houseStep and
houseDoor both stood inside two metres of the step with the man's head out of frame. Measured after the
move, at 145.2 s (line 32, houseStep): he is seated on the stoop with his hands on his knees and his boots on
the cobbles, the doorway lit behind him, the wall lantern at the right of frame, mean 86.6.

His arms were the fault the shared sit pose put there - both forearms level, holding a table that is not on a
doorstep. Upper arm hanging, forearm down onto the knee: -0.24 rad and -0.55 rad.

And his front was black because the lantern is on the wall beside and behind him. A short warm fill on the
stones in front of the step (7.0, reach 4.2) is the lantern coming back off the cobbles, and it is what makes
his face read.

**The last beats are holds.** The door has three views and lines 30-32 are fourteen seconds: at 1.5 s a shot
that is ten shots and a rig comes back inside the gate's twelve seconds. One shot a line is three long looks
at the same man on the same step, and the film slows where the telling does. Lines 17, 18, 21, 22 and 27 are
holds for the same reason.

### Picture gate, 28 Dec 10:10

The cut is gate-clean. Three slices covering all 53 shots at threshold 12: **0 pairs inside 12 s below the
threshold** in every slice.

Getting there took three measurements, not a guess:
- **The door lines were not the fault the gate found first.** It found the same room rig twice twelve
  seconds apart (dist 2.2) and a room shot 10.9 from the water outside the mouth five seconds earlier. The
  first was line 4 ending on tableTop and line 5 opening on it; the second was the room's opening shot being
  the pair at the table, which is a flat field like the water. Line 5 lost tableTop and line 4 opens on
  kitchenWindow.
- **Then the pace.** At VIEWS=34 the schedule allowed 1.5 s shots, which needs eight distinct views inside
  twelve seconds; the harbour has ten and the room eight, and the schedule could not spread them. VIEWS=6
  gives 2.0 s shots and 53 shots for the film, and every slice passes. VIEWS=5 passed too at 47 shots; 6 is
  the faster cut that still holds.

render.json is written. Next run: the blank-frame sweep over the 53 shots, then the tag and the render.

### The blank sweep, unfinished, 28 Dec 10:16

Every shot has to be drawn. The picture gate compares pictures and a black frame compares to nothing, so
this is a separate check and it is not done.

Measured so far, through the film's own renderer at each shot's mid-time at full size: shot 0 quayMedium 30.4,
shot 1 quayRun **9.8**, shot 2 quayLamp 22.8, shot 3 harbourLow 37.6. THE FOG's delivered master sits around
26-30 mean on the frames that were checked, so 9.8 is the outlier: quayRun at night is a view along the quay
from the water with one lamp in it and almost nothing else.

tools/blanksweep.mjs was written to do all fifty-three cheaply at 270x480 and it does not survive the run: the
renderer's target closes part way through, in one evaluate and in batches of six, and it reports a protocol
error instead of a number. The working path is stills-any at full size, which is about 25 s a shot and about
60-90 s of page load per process, so ten shots a process is the most that fits in one call.

Next run: sweep in batches of ten, fix whatever measures near the blank threshold (quayRun first), re-run the
three gate slices, then the tag and the render.

**waterline is out of the cut.** Measured at 36.0 s through the film's own renderer: mean 5.7, max 96.7, sd
12.9 - a black frame with a lamp reflection in it, and the render's blank check refuses that shape of picture.
It is THE FOG's rig (the eye a hand's width above the water, looking up a hull) and this film does not need
it: dropped from the thirteen lines that named it, and the three gate slices pass again at 53 shots.

The night's sky light went up (hemisphere 0.30 -> 0.62) and the water's night colour with it. That moved
these two views by 0.1, which is the measurement saying the sky is not what they lack - they are dark because
the geometry faces away from everything. Recorded so the next run does not repeat the change expecting more.

**quayRun is still the dark one**: mean 9.9, sd 15.5, max 174. It has a lamp in it and it varies, so the blank
check should hold it, but it is the shot to watch in the sweep.

### What the first render showed, 28 Dec 11:30

The mp4 is up (release render-the-oars-at-night, run 52256418789, 93,625,078 bytes) and it verifies on the
file: 1080x1920, 24 fps, 147.25 s, AAC 24 kHz mono, -21.8 LUFS, true peak +0.2 dBTP, blackdetect clean. The
24 kHz is the source wav's own rate, not the render's.

Two beats in it are wrong, and both are framing rather than engine:
- **Line 21, "a boat at our berth with a lamp lit in her bows"**: at 92 s the frame is her deck and rigging
  with the moonlit water. The bow lamp is forward of that lens and out of frame. Fixed with berthBow - her bow
  from the quay, lamp and its reflection in frame, measured 32.6 mean.
- **Line 27, "I stood at the head of the quay"**: headQuay frames the quay and the ships and the boy is a
  speck. Six framings were tried. From the quay a bollard stood between the lens and him; from the water the
  moored hull's mast ran through him. The one that reads is headQuayNear from the water at 2.2 m: he stands at
  the edge, pale against the dark, with the mast at the right of frame and a warm fill on his near side. Not
  right yet - he is still a flat pale block - but he is a man at the head of the quay and not a speck.

The first render is superseded by these two framings; the next tag renders the fixed cut.

### Line 27, reframed to main's note, 28 Dec 11:54

His note on the first attempt: at 2.2 m the boy filled a third of the frame as a pale slab with a sail across
him - a monument, not a boy who stopped walking. The line is distance and refusal: the quay going on without
him.

Measured after six more framings, the one that reads is from the water at 14.5 m, fov 34, at 116.5 s: he
stands small under the harbour lamp with the water and its reflections in the lower third and the moored
ship's bow to the right, nothing between him and the lens. Two of the rejects are worth recording because
they are the same fault twice - from the quay a bollard or a lamp post stood in the sightline, and the one
that put the camera inside the house at z 8.5 came back as a plaster wall.

### The audio limiter, measured on the first master, 28 Dec 13:21

Main's note: +0.2 dBTP is over full scale, put a limiter on the remux with no picture change.

The chain, run and measured on the first master before the new render landed:

  ffmpeg -i master.mp4 -c:v copy -af "alimiter=limit=0.84:level=false:attack=5:release=50" \
         -c:a aac -b:a 128k -ar 24000 -movflags +faststart out.mp4

Result: video 3534 frames copied untouched, 1080x1920, 24 fps; audio mono at the source's own 24 kHz;
integrated -21.8 LUFS before and after; true peak +0.2 -> **-1.2 dBTP**. Duration 147.285 s against 147.25,
which is the aac frame padding and not a picture change.

limit=0.89 was tried first and measured -0.7 dBTP, which is under full scale but not under the -1 dBTP the
repo's own master_audio.sh targets, so the limit is 0.84.

Worth recording: tools/master_audio.sh targets -14.0 LUFS with true peak under -1.0, and both delivered
masters measured about -22 LUFS, so the narration is not going through that target on this pipeline. That is
a separate question from this film and not one to answer in the last minutes of a run.
