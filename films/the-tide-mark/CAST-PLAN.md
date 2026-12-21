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

## Standing constraints on all 35 shots (from main's watch of THE QUIET HOUR, 21 Dec)

These apply to every people shot in this film and to the rest of the batch.

1. **No default material on a person.** Arms and hands must carry the same skin treatment as the face and
   neck. Pale cylinders with white blobs read as an untextured model, not a style. The fix belongs in
   `src_shared/blockbody.js` once, and it changes every film's frames, so it gets its own commit with a
   before-and-after number.
2. **Every shot needs a reason for its camera.** A straight-on eye-level medium of one figure from
   behind is a default, not a shot. Vary distance, height, off-centre placement, or put something in the
   near foreground. Holding a picture is not the same as a camera that never moves.
3. **No empty frames.** One small figure in a large frame with nothing else in it is the ten-second cut
   in a new costume: nothing is happening between the words. Each shot needs a foreground, a second
   figure, a detail or a change in the light. The red corridor shots are the standard - something is
   happening to the light.

The silhouette itself is not yet settled: the test still of 21 Dec failed on measured proportions (head
0.67 of torso width against a person's 0.35; shoulder span 1.31 m on a 1.72 m body). No rig is built
until a still passes.

## The camera for a people shot, settled by measurement

The arm pose was never broken. The elbow rises 0.155 m and travels 0.275 m toward the wall when the
shoulder rotates, and the frame still read as a hanging arm, because **from directly behind, a forward
arm foreshortens into a stub at the shoulder and a stub is indistinguishable from a hanging arm.**

So a people shot cannot be shot straight behind the figure. It is shot **three-quarter back, 30-45
degrees off the figure's axis**, so the drawing arm travels ACROSS the frame instead of into it. That
keeps the face hidden, which is what "from behind" was for, and shows the action, which is what the shot
is for. This applies to all 35 people shots.

## The outline is the work: what the trace has to supply

The silhouette failed twice - a bottle, then a monolith - and both were the same failure: **no narrowing
anywhere.** No neck, no waist, no gap under the arm, no split between the legs. A body reads as a body
because of what its outline takes away. A shape with no narrowing is a slab whatever sits on top of it,
which is why replacing the head did not save it.

Measured on the current rig at 950 px: head 0.30 m wide, torso 0.425 m wide, so the head is inset only
35 px each side and adds no narrowing at all. The head is in the frame - confirmed in the scene, visible,
at world y 1.578 with radius 0.149, and the rounded top of the mass IS it - it simply cannot be seen as a
head because it is nearly as wide as the body under it.

**The acceptance test, from here on:** a photograph of a person standing, from behind, at about this
camera height, cut to a flat black silhouette; the rig matched to that outline until the two overlay at
950 px; the overlay kept and shown. Numbers come out of the trace, not out of a written table. Every
test run so far passes when the body is wrong; this one cannot.

## Recorded from the A/B, not to be worked on until the head reads

Three faults in the cast test that are not the head, written here so they are not lost when the head
starts to read:

1. **The torso is a kite.** Wide at the shoulders, tapering to a point at the waist. A torso goes wide
   shoulders, narrow waist, then slightly wider again at the hips. It must never come to a point.
2. **The mint is wrong.** Mint is reserved for badges and arrows in this film's grammar and must never
   be a garment or a surface. This is a rule from the reference measurement and is already written down.
3. **The legs are one brown column split at the ankle.** They have to separate at the crotch.

## The head, from the Quiet Hour's 1:1 crop

The crop is the spec, and three things in it are not what you would guess:

- **The hair is bigger than the skull.** A mass wider than the head, covering the whole skull and coming
  down past the ears onto the collar. Not a cap of hair on top of a head: a shape the head is inside.
- **There is no neck in this view.** Not short, not dark - absent. The hair runs straight down into the
  collar. The glowing ribbed neck in the test was a shape that should not exist at all.
- **The cap sits on the hair, not on the skull.** The float was a symptom: with nothing under the cap
  there was a gap; once the mass exists the gap closes by itself.
