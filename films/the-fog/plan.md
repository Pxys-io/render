# THE FOG

The next film in the queue, chosen because it needs no prop that does not exist.

## Why this one and not the boots

THE WATER IN THE BOOTS is the cheapest on paper: house and quay only, no new location. Its central
object is a pair of boots, and the queue says the boots EXIST as a prop. They do not. There is no boot
model anywhere in the repo - `src/07_boot.js` is the caption boot, not footwear - and seven of its
beats are boots. I am not building a pair out of primitives, so that film waits until a boot model is
sourced, and I have written it down rather than starting it and stopping.

THE FOG needs three things and all three are code or configuration:

- the fog, which the queue says this film inherits from the boat film. It does not, quite: the boat
  film's fog is `FogExp2`, a volume the camera sits inside. This film's fog is a wall with a clean edge
  at the harbour mouth and the camera never inside it, so it is a different object, and it is the
  film's whole image.
- the same man at thirty in both halves of the film. `films/_shared/characters.js` is the cast module
  and a named config is one entry in it, which is exactly the "cast-module work, not set work" the
  queue names.
- beats 15, 16 and 17 are the same beat three times, and the queue's own note says the beat sheet has
  to be able to say "this shot is that shot again". `buildcut.mjs` cannot say it yet. That is a
  template change, not a note on this film.

## The read

32 lines, 361 words, longest 78 characters. Quiet, unhurried, British English, one line per caption.

## The fog, as a decision rather than a mood

It is a wall, not a swirl. It sits at the mouth with a clean straight edge, flat grey, and does not
move for days. The camera stays on the near side of the edge, or on a boat already out that cannot see
the shore. No shot of the inside of it, nothing moving in it. The horror is the edge sitting there and
what comes out of it.

## The cast

The father is thirty when he goes in and thirty when he comes out eleven years of the son's life later,
and the film must show that without a line pointing at it. So he is one named config in
`_shared/characters.js`, used in both halves, with nothing changed between them: same coat, same boots,
same hair, same face. The son ages across the film and the father does not, and the only thing that says
so is that the audience can see it.

## What is in this folder

- `spec.txt` - the queue's spec, verbatim
- `narration.txt`, `narration_style.txt` - the read
- `beats.json` - 21 beats, 137.0 s
- `shots-from-queue.txt` - the shot list, 92 shots

## Not done yet

The page. It has to be built from the boat film's page, which owns the harbour, the mouth, the quay and
the house, with the boat's own subjects removed and the fog wall added. Then the cast config, the
`again:` support in buildcut, the cutmap, and the cut.

## The wall exists, and the first camera on it was a mast

`index.html` is the boat film's page, copied, with the fog wall added: a card 150 m wide and 34 m tall
standing at z -27 with a vertical gradient, transparent at its top so it is not a line across the sky
and dense at its foot so the water carries it up. `window.FOGWALL` is the handle and `stills-any` now
takes a `fog` flag so a still can be shot with it on or off.

First render, from the boat film's `mouthWater` position: the wall draws, and the camera is a hand's
width from a mast, so the frame is a mast and a sail with fog behind the rigging. That is not a fault in
the wall, it is the wrong camera: `mouthWater` was built to look past a hull, not down the harbour.

The next camera to try is a harbour-length view from the quay, `p` -2.00, 2.20, 6.00 looking at -1.00,
1.50, -27.00 on fov 40, with the wall on and off in the same load. It did not finish inside a run: this
page is heavier than the name film's and a load plus two stills is over the limit.

Still to do: that camera, then the cast config for the father, `again:` in buildcut for beats 15-17, the
rigs for 92 shots, the cutmap, and the cut.

## The wall reads

Ten metres high, not thirty-four. At 34 the top of the card sat twenty-eight metres above the camera
and thirty-three metres away, which puts it off the top of the frame: the fog then fills the whole
background and there is no edge to see, which is the one thing this film is about. At ten the top lands
about a fifth of the way down with sky above it.

The camera that shows it is a harbour-length view from the quay, `p` -2.00, 2.20, 6.00 looking at -1.00,
1.50, -27.00 on fov 40. In that frame the fog is a flat grey band across the mouth behind the boats,
straight top edge, blue sky above it, the boats standing in front of it and the water under. That is the
film's opening image and it is one object.

What it does not have yet is any variation along its length: it is a uniform slab, which is what "flat
grey" asks for, but it is worth checking at the mouth itself and from a boat on the near side before the
whole film is cut on it.

## The two things that are not this film but that this film needs

**`again:` in the cut map.** A line can name another line and take its rigs, lens, state and move.
Tested on a two-line scratch cut: a second line given its own rig and move, with `again: 1`, came out on
the first line's rig list and the first line's move, which is the whole point. Beats 15, 16 and 17 of
this film are the same table, the same question and the same pause three times, and that repetition is
the film's argument; now it is one word in the cut map instead of the same four values typed three times
and hoping they match.

**The father as one entry.** `films/_shared/characters.js` now exports `CAST`, and `fog_father_30` is a
single config used in both halves of the film. The son has two entries, `fog_son_9` and `fog_son_50`, and
the difference between him at nine and at fifty is the film's clock. If the two halves of the father were
two sets of numbers typed twice they would drift; as one entry they cannot.

## The fog only reads from far enough back, and the boats hide it from close in

Two measurements, both from stills of the wall switched on:

- From the quay at `p` -2.00, 2.20, 6.00 looking at -1.00, 1.50, -27.00 on **fov 40**, the fog is a flat
  grey band across the mouth with a clean straight top edge and blue sky above it, boats in front. That
  is the frame the film opens on.
- From the water 17 m off the wall, its top is 6.6 m above the camera and 21 degrees up against a 17
  degree half-frame: the fog fills everything above the waterline and there is no edge in the shot at
  all. So no rig in this film may stand on the water near the mouth; the edge is a thing you see from
  the quay.
- From the quay at the same distance on **fov 34**, the wall is in frame but the boats' masts fill the
  top of the picture and the edge is behind them. The mouth wants a wide lens and small boats, and a
  boat going into the fog has to be a small boat a long way off, not a big one near the camera.

So the fog rigs are: `mouthWall` (verified), `mouthEdge`, `quayWatch`, and two boat rigs that still need
re-aiming to a wide lens from the quay with the boat small against the edge.

## The mouth, settled

The quay this harbour is shot from is z 0 to 8, and z 10 stands inside the town's buildings, where the
frame is brick. The verified mouth frame is from `p` -2.00, 2.20, 6.00 looking down the harbour at -2.00,
1.60, -26.00 on fov 42: the fog is a flat grey band across the mouth, its top edge a clean straight line,
blue sky above it, the boats in front and the water under. Both boat rigs now stand there, so a boat
going into the fog is a boat seen small against the edge rather than a mast filling the frame.

## The room, and the fire that is not there

The queue says the house interior, the kitchen and the fire EXIST. The room does: four metres by three
and a half, floor at the quay's own level, a window in the harbour wall, a kit table, kit chairs, a kit
shelf and an oil lamp. The fire does not. There is no hearth, no grate, no flame and no log anywhere in
this repo, and a fire built out of boxes and planes is a hand-modelled prop, which is the one thing I
am not allowed to add. So the fire is LIGHT: a warm point source low between the two chairs, and the
chairs drawn up to it. The film never needs to see the fire, only what it does to the two men and the
room, and the last line is a man sitting with his father until the fog lifts.

Two measurements that changed the set:

- **The room has no wide two-shot.** Four metres by three and a half is a corridor with a table in it.
  Every camera that tried to hold both men from the middle of the room put a body at the lens: at 2.2 m
  on a 55 degree lens a man is two thirds of the frame. The pair shot is from the far corner,
  `p` 0.62, 3.42, 11.18 looking at 2.20, 2.30, 9.05 on fov 62, and it holds the table, both men and the
  window. It is a medium shot and that is what the room can give.
- **A leg had no knee.** One box from hip to boot cannot sit: rotated at the hip it is a plank across
  the table. `characters.js` now builds a thigh and a shin hinged at the knee, and `sit` folds both. It
  changes nothing standing. And a seated body goes DOWN by `sitDrop`, not up: the group's origin is at
  the feet, so the first version lifted every seated man a third of a metre off his chair.

The pair is one set of two figures moved between two stagings - the table and the fire - rather than
four figures of which two are always in the wrong place. A still now names its rig and stages the room,
so a room still draws the men; before that, every room still was an empty room and I read it as a
fault in the staging.

## Still to do on this film

The rest of the rigs the 92 shots need (the man in the boat off the mouth is built and unverified, the
window and the door), the cutmap with beats 15, 16 and 17 as `again:`, the timeline, the voice mix and
the render.

## The edge, corrected: it was a haze, and now it is a wall

The fog wall's first gradient thinned to nothing at the top, on the reasoning that a hard line across
the sky would look painted. It made a haze. Measured on a still from the quay, the band had no edge at
all: the sky ran into it through forty rows of gradient, which is a fog bank and not the thing the queue
asks for. The spec is a wall with a clean straight edge that does not move, so the density is now
near-constant from the top row down and the card ends in a line. That is the film's opening image and it
is the first version of it that exists.

Two other things changed to get that frame:

- **The mouth is shot from the edge of the quay.** From six metres back the coping is four and a half
  metres ahead and sixty centimetres down, so half the frame is stone and the harbour is a strip above
  it. From z 2.60 the stone is under the lens and the frame is water, hulls, the edge and the sky.
- **The line of seven boats is not in this film.** Seven boats pulling out is the-seventh-boat's opening
  image; this film's rule is that no boat leaves when the fog comes down. With them in, every view of
  the mouth was a forest of rigging and the boat in the fog was one more hull in a row. They are hidden
  for this film, and a per-render pass that turned every hull back on put them back in every frame until
  it was told about it - which is why the first attempt at removing them changed the picture by nothing
  at all.

Still wrong: the boat that comes out of the fog is a clone of the same kit hull and stands at
-6.50, -18.00, and in the crew frame the moored hull at the quay fills the picture and the fog boat is a
small shape below it. The IMAGE line is not yet a shot: the boat needs to be the only thing on the water
in that frame, which means the moored hull goes out of the crew rigs too.

## The man in the boat, measured

The boat that comes out of the fog is at -6.50, -18.00: a six-metre clone of the kit hull. The crew is
one figure from the shared cast, `fog_father_30`, placed on her at -4.95, 0.896, -18.00. Measured by
projecting him through the arrival camera (-2.00, 2.00, -8.00 looking at -4.95, 1.70, -18.00 on fov 34)
his feet land at 540, 1201 and his head at 540, 675: five hundred and twenty-six pixels of a 1920 frame,
dead centre. He is a figure, not a lump.

What he is not is a young man. Backlit against the mouth his coat is a dark mass and the audience cannot
read his age, which is the one thing the return is about. A nine-candela point light on the camera side
of the boat moved the frame's mean by 2.4 levels and changed nothing; it is out of the page again rather
than left in doing nothing. The crew's light is an open problem and it belongs to the arrival shots,
where he is close enough to the quay to be lit by the quay's own lamp.

Also fixed: a boat's stern lamp is added to the scene on its own, so hiding a hull left its lantern and
its glow floating on empty water in the middle of the fog. The lamps now go out with the boat.

The arrival is shot from the water, not the quay: from the quay the boat is twenty metres off and the
edge behind her is a wall of grey with no scale in it. From z -8 she is eleven metres away, the man is a
figure and the fog is what she has come out of.

## The take, and the cut

Main's take: 140.32 s, 24 kHz mono, 32 lines. `align_lines.py` partitioned its 69 speech chunks into
the 32 lines - 4.60 words a second of speech, per line 2.31 to 6.36 - and every line landed on its own
group of chunks. Picture is 140.4 s, which is the 2:20 the queue asked for, and the beat sheet's 2:17
was a good guess at a take that had not been read yet.

94 shots, 1.14 to 2.17 s, 4 of them outside the queue's 1.25-1.80. The shot count and the length are
the picture gate's arithmetic, not taste: twelve seconds with no repeat means as many distinct views as
the film can put in twelve seconds, and this film puts forty-three shots on one object.

Two faults found by building the cut, both of which would have shipped:

- **The fog wall was never switched on.** It was created, it read in every still I shot through the
  harness, and `renderAt` never touched its `visible` flag. The film would have rendered as a harbour
  with no fog in it. The fog is now a state of the shot, and the room's light is too - daylight at the
  table in the mornings, the fire at night, the lamp when neither.
- **The cut map was being ignored.** `buildcut` scheduled every shot from the whole rig list by an age
  rule, so a kitchen line three shots in was standing on the harbour: the room never appeared in its own
  timeline. A line's shots now come from the line's own rigs, and the age rule only chooses among them.

The room and the mouth each needed more views than they had - six and five - because a location with V
views cannot carry shots shorter than 12 / V seconds without repeating itself. The mouth has twelve
views now and the room eight, all of them distances on the same object rather than new places.

Five pairs still sit inside the gate's twelve seconds. They are aerials and one kitchen pair, and the
gate measures picture distance rather than rig identity, so they may pass; I have not run it.

## The opening frame, and what was standing in it

Shot 1 of the cut, at 1.00 s, through the film's own renderer: the fog stands across the mouth as a
flat grey band with a clean straight top edge, dark sky above it, the water in front and one boat at the
left. That is the frame the film is built on and it is the first time the cut itself has produced it.

Getting there took three passes, each one removing something that was in the way and nothing else:

- an aerial. `buildcut` turns every fourth shot into a drone shot, so shot 1 of a film whose first line
  is a wall of fog was a drone looking down at the quay at dusk. The aerial rigs are out of this film's
  rig list; this is not a film that flies over anything.
- the moored hull's stern lantern, which hung across the right of the frame at a metre and a half.
- then the moored hull's own masts and gold rigging, in the same place. The mouth is shot from the
  quay's edge beside her, so she is not in the fog shots at all: this harbour is empty because nothing
  leaves it, and she belongs to the quay shots where the people are.

One repeat still sits inside the gate's twelve seconds - kitchenPair at 11.5 s - and the gate measures
picture distance rather than rig identity, so it may pass. It has not been run.

## Two things about the room, measured through the cut

- **The daylight fill was over the table.** At 1.70 m above the floor and 0.35 m inside the room it sat
  a metre above a 76 cm table: the table measured 162 mean and blew to white in every morning shot. It
  stands in the window opening now, at 1.95 m and 0.05 m outside the wall, at half the intensity. The
  same frame measures 122.7.
- **The insert aimed at nothing, and had nothing to aim at.** A rig added to give the room enough views
  was pointed between the two men, and the shot was a photograph of a table top. Two separate faults
  behind it. The aim was between them, and the `sit` pose hung the hands 29 cm under the cloth: a
  seated shoulder is 0.21 m above a 76 cm table and the upper arm alone is 0.28 m, so an arm forward at
  35 degrees puts the elbow at table height and a forearm bent 7 degrees hangs to 0.47 m, where the
  table hides it. The elbow now goes to the cloth and the forearm lies along it (upper arm 0.70 rad
  forward, forearm bent the rest of the way to horizontal). Measured through the shot's own camera: the
  father's hand at y 2.37, the table top at 2.36.
- **And a still of the room drew no men at all.** The harness shoots framings that are not in the
  page's rig list, and the people's visibility is decided from the rig name: a rig the list does not
  know has no set, so the room's pair was hidden and I spent four frames reading a chair back as a
  hand. The rig now carries its set through to the page (`__rigSubj`), and the visibility is run
  before the render instead of on its 100 ms tick.

## The picture gate, in slices

94 shots do not fit in one gate run (it renders one frame per shot and the browser dies around 110 s),
so the timeline is sliced with a one-shot overlap and the seam pair is checked by the neighbouring
slice. First pass found three pairs inside 12 s:

- **shot 15 mouthWall -> shot 19 mouthFar, 10.6.** mouthFar was mouthWall's camera with the lens opened
  from 40 to 52. It is shot from the water now, low and to the west.
- **shot 7 kitchenPair -> shot 9 kitchenWindow, 1.1.** The window rig stood 0.4 m from the pair rig and
  looked the same way, so the two shots were the same photograph. The window rig is at the table, low,
  looking up into the glass.
- **shot 7 -> shot 15, both kitchenPair, distance 0.** Two shots of the same rig with the same picture
  11.6 s apart. Not fixed: the builder picks the least recently used of the line's own rigs, and a line
  that names one room rig gets it twice. The rule needs a floor - no rig inside 10 s - with the film's
  other room rigs as the fallback.

Gate state at 70c2bfc, four slices: mouth (0-32) clean, harbour (31-64) clean after mouthFar, room
(63-80) still failing on shots 7 and 15, room tail (79-94) clean. One pair left.

## The gate, clean

93 shots, 140.4 s, four slices, no pair inside 12 s. The last pair was the room: nine shots of the same
eight rigs in thirteen seconds cannot avoid a repeat, so line 27 is a held fire wide instead of two
shots, and the room is now eight shots on eight rigs. Line 27 had an `again: 26`, and `again` copies the
source's `hold` as well as its rigs, so a hold written on the line was overwritten by the line it copied.

## The voice, mastered to the timeline

`voice_mix.wav`: mono, 48 kHz, 140.400 s, exactly the timeline's duration, -22.4 LUFS integrated and a
-0.6 dBFS sample peak. Same treatment as the delivered films: the take is resampled and trimmed to the
timeline with silence at the tail (the take runs 140.32 s against a 140.4 s picture) and nothing else is
done to it. The fish's mix measures -22.1 LUFS against its take's -22.0, so there is no gain stage
between a take and a mix in this repo. No captions are burned; the user sets his own.

`render.json` names the page, the timeline, the mix, the caption file and the output, the same shape as
the four delivered films.

## Two blank frames, and the fog card that filled the frame

Run 52190530848 died on two frames: 136 at 5.67 s and 2255 at 93.96 s, both a flat 230 mean with a
standard deviation under 2. Both were the same rig, `outOfFog`, and the frame was the fog card and
nothing else: the card is 150 x 10 m at (-2, 4, -27), so from 30 m its top edge sits about 12 degrees
above the camera, and a camera aimed 1 m below the horizon puts the card across the whole frame with no
sky and no water in it. The card is opaque (alpha 0.98) and its colour is 230, so the frame is a flat
cream field - the blank check was right to refuse it.

The rig aims above the horizon now (look y 3.30 from a camera at 2.35), which puts the card's clean top
edge a third of the way down the frame with dark sky above and the water below: measured 101.4 mean,
70.1 sd, against 4.4 sd before. The camera also stood inside the quay lamp post at (-1.4, 2.5) - every
ray in the frame hit that cylinder at 0.1 m - so it moved 2 m west of it.

What is in that frame is the harbour's pinnace, standing 10 m out. The rule that hides the moored hull on
fog rigs did not hide it here, and the frame is better for it: the line is a ship out of the fog. Whether
it should be the pinnace or the boat the film puts in the fog is a question for the next pass.

## The boat in the fog is her, and the man is in her

He asked whether the return beat was the film's own boat. It is: line 2 is "my father went into it the
year I was nine" and line 20 is "he was standing in her, and he was thirty", and both of the `outOfFog`
shots are those lines. Measured through the shot's own camera, the hull in the frame is `FOG_BOAT` - the
clone of the kit hull that the film puts in the fog - centred at (226, 552) of a 540 x 960 frame. The
pinnace is not in it; what made the silhouette look like a ship is that `FOG_BOAT` is a clone of her.

The crew was not drawn at all: he belongs to the set 'boat' and the fog rigs resolved to 'quay', so every
fog shot of the boat coming out of the edge was a boat with nobody in her. Fog rigs show the boat's set
now, and he stands on the deck at (308, 621) of the same frame. He still reads as a dark slab rather than
a man at twenty metres, which is the crew's light - still open.

## Rendered

Run 52195822536 on ec5215a. Every frame shard passed, the gate job passed, the preflight job was
cancelled and the run is therefore marked cancelled, and compose ran anyway: release `render-the-fog`
carries `the-fog.mp4`, 79,469,329 bytes.

Checked on the file itself, not on the job list: 1080 x 1920, 24 fps, video 140.416667 s, audio AAC
48 kHz mono 140.400 s at -22.4 LUFS integrated and -0.6 dBFS peak, which is the mix unchanged. Frames
pulled at 1.0, 5.67, 60.0, 93.96, 118.6 and 139.0 s all draw; blackdetect finds nothing.

Open: the man in the boat still reads as a dark slab at twenty metres, and that is the crew's light.

## The man in the boat, fixed

He was there all along and he was not readable, for two reasons and neither of them was brightness.

**He was edge-on.** He faced straight down the hull with his arms at his sides, so from the quay he was a
flat dark back: at the size the shot puts him that is a post, not a person. He stands three-quarters to
the camera now, with his near hand out on the rail (`oar` pose), and the silhouette has a shoulder, an
arm and a head in it.

**He had no light on his front.** The fog card behind him measures 230 and his coat measured 42. A lamp
stands on the boat's rail a metre and a half in front of him, warm, with a short falloff so it lights him
and leaves the fog alone. Measured on the same box of pixels: 41.9 before, 84.8 after.

**And line 21 was on the wrong hull.** "He asked me where his son was" was shot on `quayWatch` - the
moored pinnace's quarterdeck at close range, warm-lit, no fog, no man. The question the father asks in the
boat was answered by a cut to a ship that is not in the fog at all. Lines 21 and 22 carry the fog state
and the mouth rigs now.

Gate re-run on all four slices against d340f8b (the crew pose, the crew lamp and lines 21-22 on the fog
rigs): 0-32 clean, 31-64 clean, 63-80 clean, 79-93 clean. 93 shots.
