# BAR.md - the judge's bar

Version 1.0, 2026-12-19. This file is the contract a rendered frame is measured against. It is versioned by the commit that changes it. The judge does not design, and does not move a threshold to make a frame pass.

Every item is pass/fail on a frame pulled at random from the newest render. Measurements are taken on the frame as delivered (1080x1920 master) and on a 720-wide copy for the type item. A frame that fails three or more items is a defect frame; the worst item it fails is what the judge reports.

## B1 Value range across the frame
Pass when the 5th-to-95th percentile luminance span is >= 110 of 255 levels, and at least 8 of 16 luminance bins each hold more than 0.5% of the frame.
Fail: a frame that sits in one narrow band reads as a colour field, not a place.

## B2 Flat fill
Pass when no more than 30% of the frame is covered by 8x8 blocks whose luminance variance is below 4.
Fail: large areas of one value are paint, not material.

## B3 Surface and material variation
Pass when a frame shows at least three distinguishable surface classes (for example masonry, timber, cloth, skin, metal), each carrying visible local texture at 720 wide (8x8 block variance between 4 and 400), and no single untextured colour plane covers more than 25% of the frame.
Also fail when a tiling texture repeats at a visible period below 200 px at 720 wide, or when a prop is a plain colour with no edge wear, bevel or grain.

## B4 Lighting direction, falloff and contact
Pass when one key direction is identifiable in the frame, a flat surface carries a luminance gradient of at least 15 levels over 200 px in that direction, and every object in contact with the ground has a shadow within 40 px of the contact that is at least 8 levels darker than the adjacent lit ground.
Fail: an object that floats, or a shadowless contact, or a frame with no identifiable key direction.

## B5 Silhouette readability at thumbnail size
Pass when, at 200 px wide, the principal subject separates from its background by at least 12 luminance levels or 25 units of chroma along 70% or more of its outline, and the subject's shape is identifiable without the caption.
Fail: a subject that merges into the wall, floor or sky, or whose outline only resolves at full size.

## B6 Composition and intentional negative space
Pass when the subject's centre of mass is not within 10% of the frame centre unless the frame is a deliberate symmetrical composition, when negative space is a defined region with its own tonal value rather than leftover background, and when the frame is not more than 60% empty of subject and secondary objects.
Fail: default centring with an empty remainder, or a frame that is mostly wall, sky or floor.

## B7 Type legibility at 720 wide
Pass when the caption's cap height is at least 34 px at 720 wide, its contrast against the local background is at least 4.5:1, its outline is at least 3 px, no glyph is clipped or replaced by a missing-glyph box, and the caption does not cover a face.
Also fail when the caption style changes inside one film (for example an active word in yellow in one shot and the same role in white in another).

## B8 Face or hand presence where the narration is about a person
Pass when, in any shot whose narration names a person or an action by a person, a face or a hand is visible, is not covered by hair or geometry, and moves at least 8 px between two frames four frames apart.
Fail: an absent face on a line about a person, a face that does nothing, or a head that reads as a shredded or open mesh.

## B9 Motion inside the frame
Pass when, between frames six apart inside one shot, at least two elements change position rather than opacity, and no element appears or disappears at a cut without having moved in or out.
Fail: a still frame with a camera drift, or elements that pop.

## B10 Head and hand integrity
Pass when every head is a closed form with a visible face plane, and every arm ends in a hand shape or is deliberately out of frame.
Fail: hair or head geometry that reads as torn shards, a head hidden inside a hair mass, or an arm ending in a flat cut plane.
