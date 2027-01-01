# Three pieces THE LAMP needs, and every later film will reuse

Main, 01 Jan 09:45: build them, do not source kits. A door and a bed are architecture, not props. Put all
three in the kit as named, reusable pieces. Do not fake the hand from boxes.

The room these go into, measured off the page: x 0.40 .. 4.40, z 7.85 .. 11.35, floor at y 1.60, the
window in the back wall at z 7.85. The table stands at about 2.40, 2.36, 9.60 and the lamp on it at
2.10, 2.36, 9.47. The camera rigs and the gate assume those numbers.

## 1. door - an opening in a wall that already exists
- Opening 0.90 m wide, 2.05 m tall, in the FRONT wall (z 11.35) at x 3.55, so it is behind the camera in
  most room shots and becomes the subject only when a rig stands in the room looking at it.
- Built as: a reveal (four boards lining the opening), a panel hung on the right jamb standing 0.06 m
  open, and a handle. Materials: the room's own wood, the same map as the table and shelf.
- Reusable as `buildDoor(THREE, { wall, x, w, h })` returning a Group with `userData.open` in radians.
- Serves lines 12 and 16. A camera inside the room looking at the opening sees the quay beyond it, which
  is the picture both lines are about.

## 2. bed - a frame from the room's own wood
- 1.90 m long, 0.90 m wide, frame 0.42 m high, at x 1.05, z 9.10, head against the left wall.
- Built as: four rails, four legs, a slat deck, a mattress box and one folded blanket. Same wood map as
  the table, cloth for the blanket in the same family as the curtain.
- Reusable as `buildBed(THREE, { at, w, l, h })` returning a Group with `userData.occupied`.
- Serves line 17.

## 3. hand at the lamp - the mannequin's own meshes, or nothing
- The mannequin already has hand meshes on armL/armR. The attempt is: pose the right arm so the hand
  reaches the tin's rim at 2.62, 2.39, 9.92, with the elbow bent and the shoulder inside the frame.
- If the pose cannot reach without the arm detaching from the shoulder or the hand passing through the
  tin, the answer is NO HAND SHOT and line 3 is cut to the tin alone. Main's instruction, 09:45: do not
  invent one from boxes.
- Serves line 3.

## Order
1. The tin test that cannot lie (see plan.md 09:52): tin alone, every light off, then lamp only.
2. Door, then bed, each with a still from the film's own renderer before the next one starts.
3. The hand, with the cut-it option open.
4. Re-judge all 28 lines, rebuild through buildcut, assign-rigs and lamp-shots, then the gates.

## 4. candle - main, 01 Jan 09:57
- Wax cylinder 0.03 m across, 0.20 m tall, a wick, a small tin dish under it, and its own warm point light
  at about 0.15 m above the flame so line 25 is lit by something that is not the lamp.
- Reusable as `buildCandle(THREE, { at, h })` returning a Group with `userData.lit`.
- Serves line 25.

## The tin is not the tin - main, 01 Jan 09:57
- Main's correction, and it overrules my note of 09:52: the same tin read correctly in THE TOW at 43 s,
  dark on the coping with the slip in it. The mesh and the material are fine. What is different here is
  distance - 0.36 m from the lens with the wick about half a metre away - so the near field is blowing it
  out, and the tabletop improving only proves the global exposure came down.
- So: leave the tin alone, and fix the LAMP'S FALLOFF CURVE. The lights-off and lamp-only test is how to
  confirm the curve before changing it.
