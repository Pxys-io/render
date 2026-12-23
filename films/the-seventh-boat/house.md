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

## State, 23 Dec

Built and rendering: the room (2.15 x 2.15 x 2.35 m inside the kit building at (2.4, 9.6)), surfaces
with real textures, a real hole for the window, the curtain as one rig with `?curtains=open|closed`,
the kit lantern lit on the sill. The room was first put in the building at (9.6, 9.8) and that window
pointed at open water with the boat line off to its left; moved to (2.4, 9.6), which faces the hulls.

Props fetched and in the repo, not yet placed: `house/props/WoodenTable_01`, `WoodenChair_01`,
`Shelf_01`, `vintage_oil_lamp` (Poly Haven CC0, 1k, 4.2 MB).

Open, and these are decisions and not polish:
- A standing figure does not fit. The father at the window with the camera 1.35 m behind him fills the
  frame and clips. Either the camera goes outside and shoots in through the window, or the beats are
  close shots of him with the window behind his shoulder.
- The curtain still reads as two dark slabs rather than cloth; the folds need a harder edge and the
  closed state needs the two panels to meet on a fold.
- The lamp is too weak now: the blowout is gone and the room's light went with it. The fixture has to
  read without the sill blowing out.
- Furniture not placed.

The frame bars and the curtain occupied the same plane in the first pair, which is what put thin sticks
through the cloth. Bars are in the wall plane, curtain 0.30 m into the room.
