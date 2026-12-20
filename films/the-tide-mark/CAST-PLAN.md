# The 35 people shots

The argument in one line: 56 of the film's 91 shots are the wall, 16 are the narrator, 10 the harbourmaster,
4 the mother, 5 the pier. 62 per cent of the film is a surface, and the 35 shots that would put a person in
frame do not exist. A viewer does not watch a wall for two minutes to find out what happened to a boy.

This is the plan for those 35 shots and nothing else. The wall is done.

## What a person has to be able to do

Read off the shot descriptions, not imagined. Every verb below appears in the plate:

| verb | shots | what it actually needs |
| --- | --- | --- |
| walk along the quay | 006, 022, 027, 030 | weight transfer, no foot slide, a stride that reads at 300 px |
| stand and look | 019, 020, 021, 088, 089, 090 | a body that settles, and a head that turns to a thing |
| carry and set down a bucket | 006, 007 | a hand that connects to a handle, and the weight in the shoulder |
| hold a long brush and draw it level | 008, 009, 052, 053, 055 | two hands on a shaft, the brush tip staying on the stone |
| shrug, one shoulder | 054 | a small, readable gesture - the hardest thing on this list at phone size |
| step back | 010 | a plant of the foot and a shift of weight |
| hands in pockets | 019 | arms that fold into the body without a gap |
| hold a lamp up and read | 074, 075, 076 | a raised arm, and light that follows the lamp |
| sit with his back to the wall | 077 | a sit that is not a crouch - the back contacts the stone |
| speak at a kitchen door, another turns | 048, 049, 050, 051 | two bodies in one frame, one of them turned away |
| carry a basket, hand to the face, walk on | 027, 028, 029, 030 | a prop against the side, and a hand that reaches the face |
| stand small on a pier, then be gone | 061-065 | a figure at 200 px that reads as a person, and an empty frame with a coat on the boards |

So the build is one body rig with six actions - walk, stand, carry, draw, sit, turn - and four props: a long
brush, a bucket, a lamp, a basket, plus a folded coat. Three bodies: the boy at seventeen, the man at
thirty-six, the mother. The harbourmaster is a fourth.

## What makes this cheaper than it sounds

The film's own rules do the work. The brother is never shown, never described, and has no belongings but a
pair of boots. The narration is first person, past tense. No shot in the plate is a close-up of a face: the
closest is a head turn at 1.5 seconds, and every figure is 200 to 600 pixels tall in a 1080x1920 frame.

So faces are not required at close range. What is required is that a silhouette reads as a person doing a
thing, that feet stay on the ground, and that hands meet their objects. That is a rig, a walk cycle and four
actions - not a character pipeline.

## What it costs

- Rendering: 35 shots at the measured rate of about five to seven minutes a shot including builds is three to
  four hours. That is a known number and it is not the problem.
- Building: the rig, the walk, the six actions, three bodies and five props. This is the real cost and it is
  not a rendering number. It cannot be estimated honestly from today's work, because today built one surface
  and no character.

## Decided, 23:03

1. **No face is ever seen.** Not one, not a suggestion of one in silhouette. A silhouette that reads as a
   person doing a thing is a rig; a face that reads at 400 px is a character pipeline, and we are not building
   one.
2. **The narrator is one body, from behind, in silhouette**, for all sixteen shots. It does not age on screen:
   if time passes, the voice and the wall do it.
3. **Three bodies** - narrator, harbourmaster, mother. The brother has no body and never gets one. A fourth
   figure for a crowd is a duplicate of one of the three.

So the build is one rig, three bodies, six actions, five props, no faces. The acceptance test is one
sentence: does a silhouette read as a person doing a thing, do the feet stay on the ground, do the hands meet
their objects.

**Before the rig is built, one still settles it**: a single figure at the height it will be seen, drawing the
brush level - the hardest of the six actions. If that silhouette does not read, the plan is wrong, and it is
better to find out for the price of one frame than a week.

## The decisions this plan needed (answered above)

1. How many bodies. One boy who ages, plus a mother and a harbourmaster is three. A single body with a
   change of coat and a change of posture would be one, and at 200-600 px it may be enough.
2. Whether the faces are ever seen. The plan above assumes they are not, which is the cheap version and the
   one the film's own rules support. If a face is required at any point, that is a different build.
3. Whether the 16 narrator shots are one body seen from behind and in silhouette, which is what the plate
   describes in almost every one of them.
