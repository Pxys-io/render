# THE LAMP - build log

## 01 Jan 06:48 the page exists and loads
- films/the-lamp/index.html is THE CURTAIN's page with the film's own paths. It renders the same room: a
  still at 62 s measured mean 71.6, sd 65.7, identical to THE CURTAIN's frame, so the set, the cast and
  the lighting all came across intact. timeline.json and cloth.json are THE CURTAIN's for now, as a
  stand-in so the page has something to load; they are not this film's cut.
- Added window.LAMP_STATE with five states - lit, low, out, sooted, clean - and window.LAMP_STATES as
  their table. Probed on the page: lit 14.0 with the glow at 1.0, low 5.5 at 0.62, out 0.0 with the glow
  hidden, sooted 7.0 at 0.55, clean 14.0 at 1.0. The values are set and measured; the picture has not
  been judged state by state yet.

## The fault this will hit, named in advance
- LAMP_LIGHT.intensity already has three owners in this page: window.ROOM_LAMP_INTENSITY (a function of
  the room state), applyCurtainDark (sets 3.4 and moves the light), and the per-frame state pass. That is
  the fault that cost THE CURTAIN two rebuilds - a value set in two places silently overwrites itself and
  the measurement comes back unchanged. Before any shot carries a lamp state, LAMP_STATE has to be the
  single owner and the other two have to go through it. Then each of the five states gets a still, and the
  still is what says whether the state exists.

## Order of work
1. Make LAMP_STATE the one owner of the lamp's intensity and glow; route ROOM_LAMP_INTENSITY and
   applyCurtainDark through it.
2. Judge the five states with a still each from the film's own renderer, in the same shot, so the only
   thing that changes is the state.
3. Narration audio for the 30 lines in narration.txt, then words.json and line_starts.json, then the cut.
4. Cut to the picture plan in script.md: one picture per line, none used twice, no head close-ups.

## 01 Jan 06:51 the lamp has one owner, and the room still does not go out
- Refactor done: LAMP_STATE is now the single owner. The room sets a base (LAMP_BASE, from
  ROOM_LAMP_INTENSITY or the curtain's dark state) and the shot sets a factor; LAMP_APPLY is the only
  place that writes LAMP_LIGHT.intensity. The two old assignment sites now call LAMP_BASE. Probed on the
  page, base and state in six combinations: 14/lit -> 14.0, 14/out -> 0.0, 14/low -> 5.5, 3.4/lit ->
  3.4, 3.4/out -> 0.0, 2.5/sooted -> 1.25. A state change no longer gets overwritten by the room pass.
- Added ?lamp=<state> so a still can name the state. Rendered the same dark-state shot twice, lit and out:
  the frames differ (1,621,234 of 2,073,600 pixels change, max difference 95 levels, mean 112.5 lit
  against 106.6 out) and I looked at both. THE ROOM DOES NOT READ AS OUT. It is six levels dimmer and
  nothing else: the wall behind the figure still has its warm pool, the curtain is still lit.
- Why: the lamp is not the room's light in this page. The bounce off the floor, the window fill, the
  character fill and the glass fill all carry the room and none of them is tied to the lamp state. That is
  the same shape of fault as the three owners of the intensity, one level up: the state exists, and the
  picture is made by something else.
- Next step, and it is a design decision not a number: at night the lamp is the room's light, so the warm
  fills have to be driven by the lamp state too - each with one owner - and the cold harbour light left to
  carry the window. Then lit / low / out / sooted / clean get a still each in the same shot, and the still
  is what decides whether the state exists.

## 01 Jan 06:54 tying the fills in, measured one at a time
Same shot, ?lamp=out against ?lamp=lit, mean brightness of the frame:
- lamp light only tied to the state: out 100.5 (lit 106.0) - the room does not go out
- bounce, character fill and glass fill tied to the state, applied last before the draw: out 96.4
- the hemisphere light dimmed with the lamp to a 35% floor: out 96.2 - the sky was not what lit the room
- scene.environmentIntensity dimmed with the lamp to the same floor: out 92.8 (lit 112.5)
So each owner I found is worth 2-4 levels and the room is still nowhere near dark. What is left carrying
it is the window fill and the door and quay lamps, and behind them the fact that this shot is a
curtainDark state written for another film, where the curtain had to stay a lit sheet.
- The lesson, for the third time in this page: a state is only real when the picture says so, and tying
  one light at a time is the only way to find out which light is actually making the picture.
- NEXT RUN: author THE LAMP's own night look rather than inheriting THE CURTAIN's. Target, stated so it
  can be measured: in the same shot, ?lamp=out under 60 mean with the window as the only source, and
  ?lamp=lit between 95 and 115. Then the five states get a still each and are judged.
- Tried making the window fill daylight-only (18% at night) on the theory that it was the last owner:
  measured 99.0 before and 99.0 after, no change at all. The fill is not visible in a night state, so it
  was never the owner and the change is reverted rather than kept. What is left carrying the room at 99
  is the environment at its 35% floor and the door and quay lamps; the pale curtain fills half the frame
  and it is lit by the environment, not by any point light.
- That is the shape of the job for next run: the environment floor is the owner, so either the floor goes
  lower at night (and the room is genuinely dark except the window) or the shot is built so the lamp is
  the thing in frame rather than the curtain.
- Lowered the environment floor from 0.35 to 0.12 and measured again: out 97.8 against 99.0 before, lit
  unchanged at 112.5. One level. Kept, because it is the right direction and it costs nothing, but it is
  not the owner either.
- STOPPED ITERATING HERE, and why: the shot I have been measuring is shot 1 of THE CURTAIN's timeline,
  copied in as a stand-in. Its state is not this film's state, its lighting was authored for a different
  film, and I have now spent four stills finding owners in a picture that will not be in THE LAMP. Every
  light I tie down is measured against the wrong frame.
- The next step is not another light: it is THE LAMP's own timeline with its own states, cut to the
  picture plan in script.md, and then the night look authored against a shot that is actually in the
  film. The lamp states, the single owner and the warm fills tied to it are all in place and measured;
  they are waiting for a shot that belongs to this film.

## 01 Jan 07:00 the room goes out - the owner was the curtain fill
- Probed every light on the frame instead of guessing again: at that shot the strongest lights were the
  harbour's street spot (58) and the harbour lantern fill (45), both outside the room, and the room's own
  curtainFill at 14 - the light that keeps the pale cloth from being a black sheet. That was the owner.
- Tied it to the lamp state, and with the lamp out the frame measured 2.8 mean against 112.5 lit: black.
  Every warm light in the room belonged to the lamp, so nothing was left. The room needed what it has
  instead of a lamp - the harbour through the glass - so the cold window fill is now on at night at a low
  value and off by day.
- Measured on the same shot, same camera, only the state changed: lit 117.8 mean, out 19.8. Looked at the
  out frame: the room is dark, the cloth is black, the wall and floor hold a faint cold light and the
  figure is a silhouette with a lit face. It reads as the lamp being out, and the room is still legible.
- Four owners found and tied in, in this order: the lamp light, the warm fills (bounce, character, glass),
  the sky ambient and the environment intensity, and finally the curtain fill, which was the one that
  mattered. Each was measured on its own still; three of them moved the picture by 1-4 levels and the
  fourth moved it by 90.
- Judged the remaining states on the same shot: low 73.4 mean, sooted 82.4, against lit 117.8 and out
  19.8. Five states, five measurements, all distinct.
- The table had a `glass` value per state (sooted 0.28, out 0.72) that nothing applied - a fifth owner
  that did not exist. Removed rather than left in: a state that claims to dirty the glass and does not is
  worse than a state that only changes the light. If the soot is wanted in the picture it is a material
  on the lantern's glass, built once and swapped, and it gets its own still.

## 01 Jan 07:40 the cut exists: 59 shots over 120.08 s
- Voice landed from main: 120.28 s, 24 kHz mono, voice Achird. Committed as films/the-lamp/voice_synth.wav.
- Aligned with tools/align_words.py against narration.txt: 28 lines, first at 0.35 s, last ends 119.73 s,
  max drift 1.151 s against proportional placement, 115 word-level warnings where a word lands on a
  quiet patch. The line boundaries are what the cut uses and they look right line by line; the word
  boundaries are not used for anything yet.
- line_starts.json from the alignment, cutmap.json with a pool of eight rigs per line taken from the
  picture plan, then buildcut (SHOT_MIN 2.0, VIEWS 20) and assign-rigs: 59 shots, 120.08 s, 2882 frames,
  19 cameras used, 0 same-rig pairs inside 12 s.
- tools/lamp-shots.mjs declares every shot: lamp state per line (lit 34 shots, low 12, sooted 3, out 8,
  clean 2) and nobody in frame, because the hands are not modelled and the head is a build item. The page
  applies the shot's own lampState in renderAt, so the same camera can be the lamp lit and the lamp out.
- Judged the opening frame: line 1 at 1.15 s measures 163.6 mean with the tabletop blown to 255 - a white
  slab with a warm edge, and the lamp itself is not in the picture. Tried raising the lamp light from
  0.28 m to 0.46 m above the table top: 163.6 to 163.0, no real change, reverted.
- NEXT: the blowout is the table's gloss under the environment at full strength, not the lamp's height.
  Set the tabletop's envMapIntensity and the lamp's intensity together, one at a time, until the opening
  frame lands around 100-120 with no pixel at 255; then the lamp has to be IN the frame for lines 1-2,
  which means a camera that sees the lamp and the table edge together rather than the table alone.
- THE FILM HAD NO LAMP. The camera aimed at the lamp rendered the wall, the glow and the wood and no
  object: the lamp on that table was a point light and a glow sprite with nothing under them. The kit's
  oil lamp now stands on the table at 0.34 scale with the light above its chimney, and the frame reads:
  brass base, floral ceramic body, glass chimney, the curtain behind it. Two new rigs, lampOnTable and
  lampClose, and lines 1, 2 and 26 draw them.
- The blowout took four measurements to find: lamp base 14 -> 7 -> 2.5 and the environment ceiling 1.0 ->
  0.6, which took the opening frame from 163.6 to 121.5 mean with the wood reading as wood. The remaining
  clipped pixels are the near edge of the table under the lamp, not the whole surface.
- Rebuilt after the rigs: 59 shots, 120.08 s, 0 same-rig pairs inside 12 s, lamp states declared
  (lit 34, low 12, sooted 3, out 8, clean 2), shot 1 on lampOnTable.
- NOT DONE YET, in order: judge all 28 lines with a still each (only the opening frame has been judged),
  master voice_mix.wav from the take, write render.json, then the cut gate and the presence gate in CI.
- CUT GATE ON THE FIRST BUILD: PASS. CI run 53096646421, head c7092b3: "cut gate: 59 shots, threshold 12,
  window 12s", nearest pair inside the window 23.0 at 12.0 s apart (glassMark to roomLamp) - nearly double
  the threshold, where THE CURTAIN's best build passed at 12.7. The pictures are distinct because the cut
  was built from a picture plan rather than from cameras alone.
- Cancelled that run before it rendered. The film has not been judged line by line yet and the loop is
  design-then-judge: 28 lines, one still each, is the next work. Only the opening frame has been judged.

## 01 Jan 08:27 the 28 lines judged, from one still each
Rendered every line's midpoint from the film's own renderer (28 stills at scale 0.4) and read them as a
sheet. What passes: 1, 2, 4, 8, 10, 11, 15, 18, 19, 20, 21, 23, 24, 26, 27, 28 - the lamp is in frame
where the line is about the lamp, the wood reads, and the dark states (24, 27, 28) are dark on purpose.
What fails, and why:
- 14 was a white frame: the rig tinInsert was authored to look into THE SEVENTH BOAT's tin, and this film
  had no tin, so the lens stood inside geometry. tinInsert is out of every pool.
- 3, 6, 12, 16, 17, 22 are the bare curtain - a flat cloth with nothing in it (line 3 measured mean 50,
  sd 8). These are the lines main called "nothing to show", and they need pictures, not cameras: the
  filling, the spill, the door onto the quay, the room in the dark.
- 13 is the harbour street lamp, not the lamp in the doorway: wrong subject for "he held the lamp up".
- 9 is the figure by the curtain where the line is about the mark on the wood.
- 25 is too dark to read as a candle: there is no candle in any kit, so it is a named missing piece.
- Heads are in frame on 4, 7, 9, 15, 18, 20 and they still read as dark blobs - the mannequin head build
  item is open and those lines cannot be finished until it is.
Fixed this run: the tin now stands on the table at 2.62, 2.39, 9.92 (0.23 m, kit piece from THE SEVENTH
BOAT), visible through the film because the oil comes out of it and goes back in; and the blown rig is
out of the cut. The cut is rebuilt after both: 59 shots, 120.08 s, 0 same-rig pairs inside 12 s.

## 01 Jan 09:41 second judging pass - cameras moved, three still broken
- Found and fixed a real bug in assign-rigs: a rig missing from the FAMILY table has family undefined, and
  two undefined families compare equal, so every new camera collided with every other new camera and the
  pool order was ignored. THE LAMP's six new rigs are in the table now. That is why line 3 drew houseIn
  when tinClose stood first in its pool.
- tinClose was 0.6 m from a 0.23 m tin at fov 30: the frame was the inside of the tin's own lid, mean 193.
  Pulled back to 1.35 m at fov 34. It now reads as a tin on the table with the lamp behind - but the tin
  itself is a featureless grey tub, not an oil tin, and its lid is off.
- lampAtWindow was aimed at the window at 2.72 m, which put the lamp at 2.36 under the bottom of frame:
  the shot was the curtain. Re-aimed at the lamp; it now has the lamp at the left edge, half out of frame.
- Still failing after both moves: 12 (lamp cut off at the edge), 13 (the harbour street lamp, wrong
  subject), 16 and 17 (curtain), 9 (the lamp, not the mark).
- THE PATTERN IS THE POINT: this room holds a table, chairs, a shelf, a lamp, a tin and a window, and the
  film has 28 lines. Nudging cameras cannot make twenty-eight pictures out of six objects. What each
  failing line needs, as a build, not a camera:
  * 3 and 6, the filling and the spill: a hand on the lamp - the mannequin's hand meshes posed at the
    tin and the wick - and a spill mark on the table. Neither exists.
  * 12 and 13, watching from the door and holding the lamp up: the room has no door. A doorway in the
    wall is a set build.
  * 16, the lamp is for the room: needs a room-wide that puts the lamp as the brightest thing in frame
    with the chairs and table in it - the current wide always lands on the curtain.
  * 17, the bed: there is no bed in any kit. Named missing piece.
  * 22, the empty tin: the tin renders as a grey tub. Its metal material is not being matched (the code
    looks for /metal/i in the material name and this asset's body is not named that), and the lid is off
    with nothing beside it.
- Nothing here is a number to tune. The film is short of objects, which is the same thing main said about
  THE CURTAIN, one film later.
- Chased the grey tub and it is not a material fault at all. A raycast from the line-3 camera reports the
  object under the pixel: button-tin_0, material 'metal', colour 2f2a25, at 0.36 m from the lens. The
  object and the material are the ones I patched; changing metalness 0.65 -> 0.22 and the colour measured
  101 -> 103.5, no change worth the name. What makes it pale is the lamp 0.36 m away: intensity 2.5 with
  decay 1.6 at that distance is about 12x, and any surface inside half a metre of the wick blows out.
  That is the same exposure problem as the table, and the same reason the tabletop clipped at 255.
- NOT CHANGING THE EXPOSURE AT THE END OF A RUN. The fix is a global one (renderer exposure, or the lamp's
  intensity and decay together) and it would need all 28 lines judged again, not one frame. Written down
  as the next job: set exposure and the lamp's falloff so that a surface 0.36 m from the wick reads as
  painted metal and the tabletop does not clip, then re-judge every line.
- State of the film at the end of this run: cut built (59 shots, 120.08 s), gate passed at 23.0, mix
  mastered, tin on the table, families fixed in assign-rigs. Six lines still have nothing to show, one
  line has the wrong subject, and the exposure problem above affects every shot with something close to
  the lamp.

## 01 Jan 09:52 the corrected light, and the tin I could not explain
Main's instruction at 09:45: the exposure fault comes first, before the pieces and before the film ships;
then build the door, the bed and the hands from the room's own materials and the mannequin's own meshes;
do not fake a hand from boxes.
- Corrected light, measured: renderer exposure 1.06 -> 0.88 and the lamp base 2.5 -> 1.7. Clipped pixels
  per frame at the new light: line 1 0.61%, line 3 0.46%, line 9 2.72%, line 12 0.68% of the frame at or
  above 250. Before, the tabletop clipped across the whole surface.
- THE TIN, UNEXPLAINED, AND I AM NOT PRETENDING OTHERWISE. It renders as a pale grey tub. Measured in this
  order: the object under the line-3 pixel raycasts to button-tin_0; its material is MeshStandardMaterial
  named 'metal', colour 14110f (near black), emissive 000000, metalness 0.22, roughness 0.92, envMap 0.15,
  no vertex colours; the lights within a metre of it are the lamp at 0.74 m and the bounce at 0.49 m.
  Painting every mesh of the tin red did change the frame (99.5 -> 114.8), so the object is right.
  Darkening the colour to near black, clearing its map, and hiding the ivory inner by colour each changed
  the frame by nothing at all (90.7 every time). A near-black albedo cannot render mid-grey, so something
  in that mesh's shading is not what the probe reports, and I have not found it. All three experiments are
  reverted; the tin stays placed on the table because that part works.
- Next run, in this order: (1) judge all 28 lines under the corrected light; (2) settle the tin with a
  test that cannot lie - render the tin alone against a grey card with every light in the room off, and
  compare against the same frame with only the lamp on; (3) build the door opening, the bed frame and the
  hand pose, as named reusable pieces in the kit.

## 01 Jan 09:58 line 5 moved, and it is half fixed
Line 5 now draws houseOut - the house from the quay at night with the lit window - instead of the bare
curtain. Judged: mean 54, and it reads as a dark harbour side with one window lit. It is not yet the
harbour THROUGH the glass, which is what the line is about: that needs a camera inside the room looking
out with the cloth drawn back, and the cloth state is THE CURTAIN's machinery, not this film's. Written
down as the remaining half of line 5.

## 01 Jan, pieces built and judged (door, bed, candle)

Built in `films/_shared/roompieces.js` as `buildDoor`, `buildBed`, `buildCandle`, wired in the page.

**The door was wrong twice, and the panel material was never the fault.**
1. It was built at 3.55 on the back wall, straight through the wall shelf: `Shelf_01` sits at
   3.95, 11.08, 0.84 wide. Every "door" frame that showed a pale strip and a flower knob was the
   shelf standing in front of the door, not the panel.
2. Even moved to the right wall it read as a slab leaning on a wall, because the room's walls are
   flat planes with no holes in them. The frame stood proud of a solid wall and the camera saw wall
   between the jambs. Fix: the right wall is now built as three pieces around a 0.90 x 2.05 opening
   at z 9.00, the same shape the window wall already used, so there is a real hole. Through it is
   the quay and the water.
   The door itself: right wall, x 4.40, z 9.00, rotated -90 deg, panel swung OUT (open -1.0) so the
   room sees a doorway with the night in it, and the beyond panel pushed to local z -1.2 so the open
   panel does not stand in its face.

Framings that read (measured stills, lamp lit):
- door: p 1.70/2.40/8.10 look 4.40/2.15/9.05 fov 40 - the doorway with the panel and the night
- bed:  p 2.55/2.35/11.15 look 0.95/1.70/10.60 fov 50 - frame, mattress, blanket, mean 80.5
- candle: on the table at 2.78/2.47/9.55, judged earlier and reads as a candle

Rigs added: `doorOpen`, `doorFromBed`, `bedSide`. Lines 12 and 16 now take `doorOpen`, line 17
takes `bedSide`.

Still open: the hand at the tin, the lamp falloff curve (the tin test), line 13, the head, and the
28-line re-judge.

## 01 Jan, the tin: it is not the light

Main's call was that the lever is the lamp's falloff curve. Measured, and it is not.

- The lamp is at 2.10/2.64/9.47 and the tin at 2.62/2.39/9.92: 0.73 m apart, light decay 1.6, so the
  tin takes about 2.8 units of the 1.7 intensity - more than a surface a metre away gets. Distance
  falloff is not starving it, and turning the curve down would make it darker, not better.
- Same framing, lamp out vs lamp lit: mean 39 vs 92. The lamp is putting 53 levels on that corner.
- The tin is present, at the right place, and visible: mesh and both parents read visible, material
  opaque, colourWrite true, depthTest true, no map, 160 triangles, world scale 0.08.
- A plain red box placed at the tin's exact world position DRAWS. The tin's own geometry drawn in a
  plain green basic material at the same spot DRAWS.
- Switching the tin off (?notin=1) leaves the frame byte-identical (md5 e7a6fd... both times).

So the mesh is in the right place, its geometry is sound, and it contributes no pixels. The fault is
in how that mesh draws, not in the light, the distance, the material colour or the falloff curve.
Diagnostic hooks in the page: ?notin, ?tinlift, ?tinraw, ?tinside, ?tinprobe, ?tinswap. Next: why a
MeshStandardMaterial mesh with a sound geometry and a valid transform is skipped at draw time when
the same geometry in a basic material at the same world position is not.

### The tin draws now, and the cause was the loader's hierarchy

The mesh was visible, opaque, colour-writing, correctly placed, and contributed no pixels. Ruled out
one at a time, each by a render that came back byte-identical to the plain frame:

- frustum culling (?tinnocull) - identical
- the camera's layers (?tinlayer) - identical
- a plain green basic material on the mesh in place (?tinbasic) - identical
- double-sided faces (?tinside) - identical

and ruled in: a plain red box at the tin's world position draws; the tin's own geometry on a fresh
mesh at that world position draws; and moving the tin's meshes onto the scene with their world
transform preserved (?tinrep) makes them draw.

So the GLTF root the loader returns is what stops them. The meshes are now reparented onto the scene
with `scene.attach`, world transform kept, and each one remembers whether it was meant to be seen so
the ivory button discs stay hidden. The tin is in the picture for the first time.

Its material reads very dark - an open tin with a dark well - and that judgement is finally being made
on pixels rather than on a picture the tin was never in. Nothing about the material has been changed.

### First judgement on the tin, now that it draws: line 3

Rendered at line 3's midpoint (9.20 s), half size, the page's own rig. The tin fills the lower half of
the frame and reads as a pale grey plastic tub: too close, too big for a table object, and the wrong
surface for a painted oil tin. That is the first judgement about this object made on pixels, and it
fails. Two separate faults, in this order: the framing (a table shot that puts a 16 cm tin across half
the frame) and the surface (pale, flat, no paint).

The material is untouched and the framing is untouched. Both are the next thing after the gates.

## The tin's surface, measured (01 Jan, later)

Main reopened the material at 14:37. Three measurements, each changing the picture:

1. **The paint was on the mesh and did nothing.** Setting a dark canvas map, roughness 0.62,
   metalness 0.12 on `button-tin_0` left the body exactly as pale as before (mean 173.5 vs 173.4).
2. **The kit's tin has no UVs.** Probed `geometry.attributes.uv` on both tin meshes: `hasUV false,
   uvCount 0`. A map on a geometry with no UVs is sampled at 0,0 for every fragment - one texel of
   the canvas - so the body took a single flat colour from the paint's top-left corner, which is the
   seam line. That is why it read as a pale flat tub no matter how dark the canvas was.
3. **`?notin=1` no longer removes the tin.** It still renders with the hook set (mean 172.9 vs 173.5),
   because the reparenting that fixed the GLTF root remembers `wantVisible` and `applyState` restores
   visibility every frame. The hook is now a no-op; it is not evidence about the tin.

Fix: planar UVs built at load from each mesh's own bounding box (u across x, v up y), then the paint
map and metalness 0.35 / roughness 0.42 / envMapIntensity 0.55 so the lamp lands a highlight on the
rim rather than an even matte. Wear is six small patches at 0.30 alpha, the seam a 2 px line at the
top of the canvas.

Judged on `/downloads/tinpaintC/L03.png` (harness still, half size, `tinClose` rig p 1.10/2.46/8.05
look 2.45/2.50/9.70 fov 46). What reads now: a deep olive-green painted body, a bright pressed seam
round the top, a highlight down the left side, wear where hands would go, on a lit table with the
shelf behind and the lamp at the right edge. The framing is the smaller one main asked for: the tin
is a supporting object, not the subject.

What does not read: the oil level. The tin's opening is a dark interior and no level line is visible
in this frame, so the state the story needs - oil in the tin - is not on screen yet. That is the next
thing to solve on this piece, and it is not solved by moving the camera.

## Main's four, 01 Jan 14:55 (state for the next pass)

1. **The mouth.** Shot from 2.46 the tin is a closed drum, so the oil level cannot exist in the picture.
   Next pass: raise the camera and tilt down until the open top is in frame, so the level is a surface
   with an edge and a highlight that can change shot to shot.
2. **The rim.** The tin is a bare cylinder. Give it a rolled rim at the top and a pressed seam where the
   lid sits, as geometry. The kit has no rim geometry and no UVs, so this is geometry on a kit piece;
   main's instruction overrides the no-hand-modelled rule for this piece. The first attempt drew as a
   saucer wider than the tin - avoid that, do not abandon the rim.
3. **The shelf's "candlestick"** is a second copy of the kit oil lamp at 3.75/2.46/11.05. The tall
   upright is its glass chimney; the slim brass rods beside it are WoodenChair_01's back spindles at
   2.20/10.62 and 3.10/10.62. The kit props in this room are exactly four: oil lamp, WoodenTable_01,
   WoodenChair_01, Shelf_01, plus tin.glb. No candle kit piece exists; the only candle is the one built
   for this film at 2.78/2.36/9.55, unlit, which main called out on 28 December and may yet cut.
4. **The lamp is the kit's own asset**, films/the-seventh-boat/assets/house/props/vintage_oil_lamp/
   vintage_oil_lamp_1k.gltf, three meshes (glass globe, base, flame). The roses are painted into the
   asset's own base-colour texture vintage_oil_lamp_diff_1k.jpg (checked by eye: pink roses on cream
   china, brass and dark brown elsewhere). Nothing was substituted. It is the only lamp asset in the
   repo. Main decides whether a floral parlor lamp stays in a story about an oil lamp; do not touch it
   until he answers.

**Also mine to fix**: a second identical lamp stands on the shelf as dressing. Remove it unless main
wants it.

## The rim, the seam, the level - and the tin has no mouth (01 Jan, after main's 15:00)

Built: a rolled rim (torus on the tin's own radius, read from the placed bbox) and a pressed seam ring
below it, both bare metal, metalness 0.95 roughness 0.34, so they sit on the tin's radius rather than
wider than it. The second oil lamp is off the shelf - one lamp in the room now, the story lamp.

The level draws nothing. Measured: the oil disc's colour was changed from 0x3b2a13 to 0x5c451d and
its roughness from 0.10 to 0.16, a change that would move a visible surface's pixels, and the frame
mean and sd are identical to the decimal (92.8 / 53.9 both times). The disc contributes no pixels, so
the kit's tin body has a closed top face and there is no mouth to look into. The lid mesh
(`button-tin_1`) is hidden, but the body's own top face stays, which is why every earlier frame read
as a closed drum. Main's item one assumed an open tin; it is not open, and the level cannot exist in
the picture until the body's top face comes off the geometry or the tin is replaced.

Framing: raising the camera to see over the rim puts the table's near edge and the floor in the bottom
third (measured on three attempts at 2.56, 2.62 and 2.80 above a 2.36 table). The tin is 0.06 m tall
with a 0.23 m mouth, so a sight line about 10 degrees above the rim is needed, and from outside the
table that angle always brings the near edge into frame. The framing that keeps the tin a supporting
object and shows the top is not found yet.

Current rig: tinClose p 1.30/2.62/8.35 look 2.45/2.36/9.70 fov 40.

## tin_open, the second kit piece (01 Jan, after main's 15:03)

Built: `TIN_OPEN`, a named variant of the closed tin - the same painted geometry with the body's top
face removed (every triangle whose three vertices sit at the body's local max y) and the lid left as a
separate mesh, so it can be set down beside the tin or left on. The closed tin is untouched and stays
for every other shot. `?tinopen=1` shows the open piece instead of the closed one, for judging only.

Measured on the first frame with it (`/downloads/tinH/tinClose.png`, half size): the tin is open - the
top face is gone and the interior is in the picture. Two faults on the same frame:

1. **The body is faceted now.** `computeVertexNormals` on the rebuilt, non-indexed geometry gives flat
   shading per triangle, so the silhouette is polygonal where it used to be round. The rebuild has to
   carry the original normals through, or the body has to be rebuilt indexed.
2. **The level does not read.** The interior is a pale surface, not an oil surface with an edge; the
   pale is the inner wall, and the oil disc at 0.011 below the rim is either under it or lit flat.

Framing is now main's: camera over the table at 1.95/2.50/9.05 looking at 2.45/2.40/9.70, fov 40 -
table fills the foreground, no floor in frame, the tin at the left with the lamp raking light across
it from the right. That part works.

## The tin's last pass this film (01 Jan, after main's 15:06)

Carried the original normals through the tin_open rebuild instead of recomputing them: the silhouette
is rounder but the top edge still shows segments, so the rebuild is closer and not clean.
The oil is now dark amber (0x2a1a06, roughness 0.045) sitting 0.028 below the rim with a separate
darker edge ring, so a band of wall shows above it. On the frame the interior reads as a dark ring with
a lit far wall; the oil surface's hard highlight is still not there.
The kit's flame mesh is made emissive (0xffb45a, intensity 3.2, toneMapped off) on the table lamp, and
no flame appears at the chimney in the frame - either the flame mesh sits inside the globe or it is not
in frame at this angle. Measured on `/downloads/tinJ/tinClose.png`, half size.

Per main: that is the last tin pass for this film. If it is still not right, shoot it smaller and
darker and let the line carry it, and come back after the film exists.

## The flame test (main's cheap test, 01 Jan 15:07)

Ran the frame with the china font hidden (`?nofont=1`). The lamp becomes the chimney tube and a brass
burner at its base, and **no flame appears anywhere**. So the flame is not hidden inside the china: the
kit's `vintage_oil_lamp_flame` mesh draws nothing at all, whatever its emissive value, and the fault is
its scale or its material rather than its position inside the globe. The burner is visible at the base
of the chimney, which is where the flame belongs, and where the room's light should come from.
Measured on `/downloads/tinK/tinClose.png`, half size.

## The flame, second test (01 Jan 15:09)

Took the flame mesh out of the loader's hierarchy with `scene.attach`, world transform kept, forced
opacity 1, transparent false, emissive 0xffb45a at 3.2, tone mapping off. Rendered the same frame: **no
flame at the chimney**. So the tin's fix does not transfer - the flame is not suppressed by the loader
root the way the tin was. What has not been measured yet is where that mesh's world position actually
is and how big it is; that is the next measurement, not another guess at material.

## The flame measured (01 Jan 15:10)

One measurement pass, as main timeboxed it. The flame mesh after the reparent: world position
2.10/2.36/9.47, which is the lamp's **foot, inside the brass base** - the kit puts the flame at the
base, not at the burner. Everything else was fine: world scale 0.424, 16 vertices, 24 indices, position
and uv and normal present, a double-sided MeshPhysicalMaterial at opacity 1 with a map.

So the fault was the position, and only the position. Lifted 0.21 m to the burner (the difference
between the mesh's world y before the reparent, 2.57, and after, 2.36). Rendered again: still no flame
visible, and the frame mean and sd are identical (160 / 43). The chimney draws as a solid polished tube
in this render, so the flame at its base is inside an opaque tube. That is the next thing to look at -
either the chimney is glass and the glass material is wrong, or the flame belongs in front of it.

## The chimney as glass (01 Jan, last pass on the lamp)

The chimney is now glass: metalness 0, roughness 0.06, transparent at opacity 0.16, depthWrite off,
double-sided, transmission 0.9 where the renderer has it. It reads as glass in the frame - the tube is
a faint outline instead of a chrome rod, and the light shows through it.

The flame, moved to 0.175 m above the foot: an orange sliver appears, but at the TOP of the frame,
nowhere near the burner. So the flame's world position is still wrong after the reparent - the lift is
being applied in a space that is not the world - and it needs one more measurement, not another guess.
Measured on `/downloads/tinN/tinClose.png`, half size.

Per main this is the last lamp pass: the lamp is lit by the burner's glow with no visible flame at this
size if the flame will not sit at the burner, and the work moves to line 13, line 5 and the heads.

## The flame placed from the chimney's box (main's fix, 01 Jan 15:13)

The flame is now a scene child and its world position is set from the chimney's world bounding box:
box.min.y for the burner height, the box centre for x and z. No delta, no second transform.

Rendered: the orange sliver at the top of the frame **did not move**, so that sliver is not this mesh.
The flame is still not visible at the burner, and the sliver is an unidentified object that needs a
probe of its own before anyone calls it a flame. Measured on `/downloads/tinP/tinClose.png`, half size.
Per main: the lamp is finished for this film; the glow at the burner carries it and the work moves to
line 13, line 5, the six heads, the candle and the re-judge.

## The curtains were closed in every undeclared shot (01 Jan 19:03)

Measured: the staging read `const st = sh ? (/Open$/.test(String(sh.state)) ? 'open' : 'closed') : HOUSE_STATE`,
so any shot with a state that did not end in "Open" - and every shot with no state at all, because a
shot object is truthy - closed the curtains. That is why lines 5, 7, 10, 16 and 23 drew a cloth wall
where the picture plan says the harbour through the glass.

Fixed: only an explicit closed declaration closes; a shot that declares nothing inherits the room's
state. Re-rendered the five affected lines at half size (`/downloads/cur/`): line 7 now shows the
harbour buildings and night sky through the glass, line 10 shows the water and the moon through it,
line 16 shows the window past the door frame. Line 5's pane is gathered open but blown out - the
harbour is not readable through it - and line 23 is still too dark to read.

Line 13 was also reordered in the cut map: the harbour street lamp now leads, and the frame at 51.8 s
shows the lit street lamp, the boats and the night sky, which is the subject that line needs.

## The 28 lines re-judged at half size (01 Jan 19:07)

Rendered one frame per line at each line's first shot, half size, with the curtain fix and the line 5
and 13 rigs (`/downloads/lines4/`, sheet `/downloads/lines4_sheet.png`).

What the fix bought: the window and the harbour now carry the film instead of a cloth wall. L01, L05,
L07, L10, L11, L12, L15, L16, L19, L20, L21, L24, L25, L26 and L28 all show the glass with the sea or
the night sky behind it. L13 is the street lamp over the quay, which is its subject. L27 is the boat's
deck and rigging.

What still fails: the figures. In L02, L04, L06, L08, L14 and L23 a person reads as a black mass,
cropped by the top of the frame, with no face and no lit edge. That is the next fault to fix - it is a
lighting and framing problem, not a staging one, and it is the biggest one left in the film.

## The figures were lit at 2.4 (01 Jan 19:09)

The only light that reaches the actors is `charFill`, a point light at the camera, and it was set to 2.4.
At that value L02, L04, L06, L08, L14 and L23 drew a person as one black mass with no face and no lit
edge. Raised to 9.0 and re-rendered the six (`/downloads/fig/`): the face reads in L02, L06, L08 and
L14, and the coat has a lit edge instead of being a silhouette.

Still failing on those lines: the head is cropped by the top of the frame in L02, L06, L08 and L14. That
is framing, not light, and it is the next fault on the list.

## The cropped heads (01 Jan 19:10)

`tableTop` and `kitchenClose` aimed at the lamp, so a person standing over it lost their head to the top
of the frame. Raised both look targets (tableTop 2.30 -> 2.58, kitchenClose 2.38 -> 2.66) and widened
kitchenClose 36 -> 40, rebuilt and re-rendered the six affected lines (`/downloads/fig2/`).

Now: L02, L06, L08 and L14 have the head in frame with a visible face and the person reads as a person.
L04 and L23 still crop the head at the top edge, because the figure stands closer to that camera than
the look target can cover without losing the lamp - those two need a different rig, not a higher look.

## Lines 4 and 23, pulled back rather than re-subjected (01 Jan 19:12)

Line 4 is "He filled it whether anyone was coming or not" and line 23 is "When it went out, the room
went dark in a way it had not before" - both are the father at the lamp, so the room rigs that framed
the window were the wrong subject even though they looked clean. `kitchenClose` leads both again, and
the rig itself is pulled back (2.45/3.10/10.10 -> 2.72/3.16/10.62, look 2.66 -> 2.62, fov 40 -> 42) so
the head fits.

Measured on the re-render (`/downloads/fig4/`): L04 has the father at the table, head fully in frame,
face lit, hands over the lamp; L23 is the same figure darker with the lamp out, which is its line.

## The 28 lines after the light and framing passes (01 Jan 19:17)

Sheet `/downloads/lines5_sheet.png`, frames `/downloads/lines5/`. The father now reads as a person with
a face and his head in frame in L02, L04, L06, L08, L14 and L23. The glass and the harbour carry L01,
L05, L07, L10, L11, L12, L15, L16, L19, L20, L21, L24, L25, L26 and L28. L13 is the street lamp over
the quay, L27 the boat's deck.

Still failing: L03 puts the tin half out of the frame's right edge; L17 is a door frame with a carved
panel and no clear subject; L24, L25 and L28 are dark enough to read as near-black on a phone. Those
four, then the gates.

## Line 3 at the framing main accepted (01 Jan 19:18)

`push_by_rig.tinClose` set to 0.0 so the film uses the camera main approved rather than a pushed-in
version of it. The push is applied at render time, not written into timeline.json (the shot still
records 0.6), so the check is the frame, not the file: re-rendered line 3 at 7.97 s and the tin sits
fully in frame at the left, open, dark painted body with its rim, the lamp cropped at the right edge -
which is the supporting framing main accepted at 15:07.
