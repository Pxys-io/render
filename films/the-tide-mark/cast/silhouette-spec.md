# The cast silhouette, drawn before the rig

`silhouette-spec.png`: 1080x1920, one figure 950 px tall, flat black on white, drawn in 2D and accepted
by eye before any 3D exists. This is the spec and the acceptance test at the same time. The rig is built
to match this outline, and the overlay test compares the rig against this drawing, not against a
photograph.

Proportions used, as fractions of the figure's height:

| part | fraction of height |
|---|---|
| head width | 0.090 |
| head height | 0.125 |
| neck width | 0.072 |
| shoulder span | 0.250 |
| chest width | 0.225 |
| waist width | 0.190 |
| hip width | 0.205 |
| crotch height from ground | 0.470 |
| hand at | 0.365 from ground |
| leg gap at the ankle | 0.052 |

What makes it read, checked one at a time by looking: the neck (a head sitting straight on the shoulder
line is the bottle), the shoulder slope, the arm joined at the shoulder and parting at the armpit (a
gap running the whole way down is a handle), the waist narrower than the chest, and the split between
the legs. Every one of those is a narrowing. The rig that failed twice had none of them.

Source: drawn here, from the person-column proportions, and corrected three times against the eye
before it read as a person. No photograph was used; the reference routes were all blocked or unusable.

## Status: NOT ACCEPTED

The drawing above does not read as a person. Main's verdict, and it is right: a paper doll, then a
scarecrow. Six faults, all one family - parts that are separate when they should be joined: the arm
never touches the torso (a hairline from armpit to hand, three times now), square shoulder corners that
stick out past the arm, no feet, legs as two uniform posts, hips as a flat bottom with a V notched into
it, and a neck too long and too thin so the head sits on a stalk.

Two further passes are kept as `silhouette-attempt3-rejected.png`. The first made the arm join at the
shoulder and part at the armpit; the second merged the arm into the torso entirely and turned the figure
into a bell. Both are worse than the drawing they replaced.

What that says about the method: patching polygons by eye is not converging. Each fix moves one edge and
breaks the one next to it, because the outline is being assembled from parts that have to agree with each
other and nothing makes them. The next attempt draws the whole body as ONE closed contour with bezier
segments and control points at the landmarks - crown, jaw, trapezius, shoulder point, elbow, wrist, hip,
crotch, knee, ankle, heel - so the arm's inner edge and the torso's outer edge are the same curve by
construction and cannot open a gap.

**The habit this run is about:** my verdict on my own picture has been wrong three times, always in the
same direction - I look at what I just fixed instead of at what I did not think about. Every claim about
a picture from here gets checked against the six faults above before it is made, and the drawing is put
inside the real frame beside the rig before anything is called right.

## The instruction that caused the loop

Main, 09:48: the figure was made flat black on request, and that was the wrong call. THE QUIET HOUR's
figures read at 800 px in a 960 frame because they are lit and they have internal edges - hair mass,
collar, tunic edge, sleeve, skin against cloth. Those edges say "person" without the outline doing any
work. Flatten the same body to one black fill and every edge disappears, so the outline has to carry the
whole reading by itself, which a blocky body's outline cannot.

**Acceptance test, revised:** not "does the black shape read as a person", but "does the lit figure read
as a person in the frame beside the film's existing figures". `raw=1` on the render switch leaves the
rig's own materials in place so the lit figure can be judged; the first frame in that mode shows the
shirt, belt and trousers carrying the reading immediately, and shows two faults still to undo: the
silhouette substitute skull is still in the scene (a black disc where the head should be) and the arms
are the default pale material that main flagged in the Quiet Hour.
