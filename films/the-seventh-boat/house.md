# the house interior — the library's first room

Covers narration lines 6 ("she kept the curtains closed on the harbour side") and 20 ("I keep the
curtains open on the harbour side"). One location, two states, one rig. It is also the measurement
of what a marginal location costs, so the clock on it is set time only, cut work excluded.

## What it is made of, and why not the kit

The kit buildings are one mesh, one material each (`building-small-a.glb`: one node, one mesh, one
material). There is no interior and no window opening that is a hole, so the room cannot be the kit
building with a camera inside it — you would be looking at the outside of a wall from behind.

So the room is surfaces with real textures, which is the pattern the quay already set: a plane
carrying Poly Haven cobble. Floor, walls, ceiling are planes; the window opening is four wall pieces
around a hole; the frame is kit-scale timber from the set's own material library.

| surface | texture | source |
|---|---|---|
| walls | clay_plaster 1k (diff, nor_gl, arm, disp) | Poly Haven, CC0 |
| floor | old_wood_floor 1k (diff, nor_gl, arm, disp) | Poly Haven, CC0 |
| curtain | rough_linen 2k (diff, nor_gl, disp) | Poly Haven, CC0 |

Linen over velvet because it is a fishing town. The displacement map carries the fine creases on top
of fold geometry, so the curtain is cloth and not a card with noise on it.

## The curtain

Cloth, not a prop. Segmented plane with a fold displacement so the silhouette at the window edge is
cloth; the normals and creases come from rough_linen. Open and closed are one rig with a parameter
(`curtains=open|closed`, and the value on the shot), never two models, because the pair of lines is
the whole point: she closes them, he keeps them open.

## Light

Both beats are a person and a window at night. If the harbour through the hole is the only light, the
room is a black box with a bright rectangle and the curtain is a silhouette against nothing. So the
oil lamp (Poly Haven `vintage_oil_lamp`, already listed as available) is lit, warm, low, and close
enough to the curtain that the linen catches it. Cold blue harbour outside, warm room inside, curtain
lit on one face and dark on the other: closing it becomes a visible act.

## The frame that decides it

First frame out of this room is from inside, window open onto the harbour. It answers two things at
once: whether the harbour reads from inside a room at all, and whether a lit interior against a cold
exterior looks like a film rather than a render. If it does, this room is the template for every
interior after it.

## State, 23 Dec, late

The room is **4.0 x 3.5 m**, window in the long wall, floor at y = 1.60 (the quay top), ceiling at 4.10.
It started at 2.15 m because it was sized to fit inside the kit building at (2.4, 9.6); that was an
inherited footprint, not a constraint, and a room that inherits one is a cupboard. The kit building that
stood there is now hidden and the room's own walls (double sided, real textures) are the house.

Passed: two people fit. Father and mother at the window, both full length, camera at the far wall
2.75 m back at 50 degrees.

Done since: the lamp is off the sill onto a table at 45 degrees (14 intensity, decay 1.6); the curtain
bows and the closed pair overlaps 6 cm; the outside face exists (frame, sill, pane as a per-shot flag
`?glass=1`, same height and lens from both sides); furniture in (table, chair, shelf, oil lamp on the
shelf); the cast's waist and sleeve fixed in `_shared/characters.js` so a figure reads from behind.

Open, in the order main set:
0. The outside face does not yet read as OUTSIDE: the room's floor is at the quay's level so the table
   appears to stand on the cobbles, and the pane does not read as glass. Needs the wall's thickness and
   the proud sill in the foreground, and the lamp's spill on the glass at a low angle.
1. The figures are silhouettes, and that is physics, not a lighting fault: two people at a window at
   night with the light behind them are dark shapes. The fix is the source, not the level. The lamp comes
   off the sill onto a table to one side of the window at about 45 degrees, so it rakes across whoever
   stands there and lights the side of a face when they turn. Count the sources the shot depends on: a
   shot that needs three lights costs three lights in every room in the library.
2. The curtain still reads as two dark strips at the window edges; the folds need a harder edge and
   the closed state has to meet on a fold.
3. Furniture fetched, not placed: `house/props/` WoodenTable_01, WoodenChair_01, Shelf_01,
   vintage_oil_lamp.
4. Roof: not needed. The house does not appear in a wide, so the box the town row would show is not a
   shot. Left as it is, by main's call.

Then the marginal-location number, with the passes in it, cut work excluded.

Query flags on the page: `?curtains=open|closed`, `?nofather=1` hides both figures.
Rig: `houseIn`.

## What THE CURTAIN adds to this room (read 23 Dec, do not build yet)

The next film is set in this room and puts its ending on the outside face of this window. Three things
it needs that the room does not have, all of them room work rather than new locations:

1. A real pane. The window is a hole today; there is no glass. It needs glass with a salt-film texture
   and an alpha for the palm print, reading from both sides.
2. An outside face. The walls are double-sided planes with the kit shell hidden, so from the quay there
   is a plaster surface but no window frame, no sill and no pane. The film compares two prints square on
   from inside and from outside at the same height, so the outside face has to be real and the rig has
   to repeat to the centimetre from both sides.
3. The print itself is an authored texture and alpha, not a fetched asset: palm flat, four fingers
   together and straight, heel of the hand, thumb closed against the index, dry and sharp-edged, the
   salt haze undisturbed around it. If it reads as spread fingers the film says the opposite sentence.
