# THE SIXTH PLATE

Target 2:20. Vertical 1080x1920, 24 fps. First person, past tense, ordinary daylight: a bright
kitchen, a laid table, nothing in shadow. The horror is that the table keeps being set for someone
who is arriving.

PREMISE: In this town every table is laid with one plate more than there are people, for whoever
is on their way. The narrator's grandmother kept the rule for fifty years. The narrator skips it
once, out of tiredness, and from that morning the extra plate is always used. The chair moves a
little each night, toward the door, and then it is not empty any more.

STRUCTURE: the rule and the grandmother (1-3) / she dies, the table becomes his (4-5) / the night
he lays five (6-7) / the plate found used (8-10) / the fork and the chair (11-13) / he goes back to
six and it does not help (14-16) / the mother stops eating (17) / the count at the end (18-20).

SETS: a kitchen with a wooden table and six chairs, a window over a sink, a dresser of plates; the
same table at morning light with one plate used; the same table at night with the fifth chair
turned toward the door; a doorway looking back into the kitchen at the end.

NARRATION: first person, past tense, flat and unhurried, as if explaining something practical to a
stranger who has just arrived in town. No performance on the frightening lines.

## Beats

| # | picture | narration |
|---|---|---|
| 1 | the table laid, six plates, five people | the rule, stated plainly |
| 2 | the grandmother's hands setting the sixth plate | who the sixth is for |
| 3 | the empty chair at the end of the table | "do not let them come to a table that has been cleared" |
| 4 | the kitchen, spring light, her chair empty | she dies; the table becomes his |
| 5 | his hands counting plates | a year of doing it properly |
| 6 | night, the sink, five plates in the rack | the night he laid five |
| 7 | the table cleared, chairs pushed in | nobody said anything |
| 8 | morning, one plate on the table, dirty | the plate is there |
| 9 | the fork laid straight, tines down | her way of laying it |
| 10 | the mother at the doorway, not sitting | the house starts to answer |
| 11 | his door open onto the dark hall | he sleeps with the door open |
| 12 | the chair pulled out, turned slightly | it moves a little each night |
| 13 | six plates again, and one still used | going back to the rule does not help |
| 14 | the mother's empty place, food going cold | she stops eating with them |
| 15 | the table at night, four people, five chairs | the count |
| 16 | the doorway, the kitchen behind him | he is telling this from the doorway |
| 17 | the fifth chair, not empty | the last line, held |

## Voice and timing (measured, 2026-12-22)

Narration: Zubenelgenubi, one continuous read, **134.840 s**. Delivered at 0.0 dBFS / +0.1 dBTP
peak, so it is trimmed -3.5 dB into headroom before the film chain: voice_mix.wav is -22.2 LUFS
integrated, true peak -3.4 dBFS.

The tool gives no line timings, so line_starts.json is measured from the file itself: silence gaps
at -40 dB, minimum 0.20 s (69 gaps), boundaries snapped to the expected word rate (395 words over
134.84 s = 0.341 s/word) and then relaxed by coordinate descent to minimise the squared error of
each line's duration against its word count. Result: mean 0.357 s/word, 18 of 21 lines between
0.30 and 0.44. The two outliers are line 12 (0.195) and line 14 (0.522); the read pauses after
"So I went back to six plates", which is the turn, so the two are treated as one long beat either
side of it and the caption track will be checked against the encoded frame.

## Set, first pass (2026-12-22)

Told on objects: the narrator is never seen. One kitchen, one table, six chairs, six plates. No
figures at all, which is what the story wants and also means this film has none of the hair fault
the town films fought with.

films/the-sixth-plate/index.html builds the set in Three.js and renders any time t on its own
(window.READY, window.SCENE, window.renderAt, the same contract as the-rule). State is a function
of time, so a frame can be rendered alone: the sixth plate turns used at 52.0 s and the sixth chair
turns toward the door between 96 and 128 s. Nine framings cycle through the film; the timeline and
the cut rate are not written yet.

## Detail pass (2026-12-22, second)

Surfaces are drawn, not flat: wallpaper with a stripe and paper grain, floorboards with grain,
staggered joints and seams, wood grain on the table and chair backs, an abstract landscape in the
frame, and a view out of the window - rooftops, a street and a lit sky - set into a reveal with a
sill, so the room has a world beyond it.

The plates are lathed with a foot, a well and a rim rather than cylinders, the cloth is a
subdivided plane with two low folds and casts a shadow under its edge, the sink is a cabinet with
a steel top, a basin and a tap instead of a floating box, and the dresser's five plates are spaced
so they can be counted, which is what the story is about.

One light with a reason: a pendant over the table (shade, cord, bulb, point light with shadows)
plus daylight through the window. Chair legs land on the floor.
