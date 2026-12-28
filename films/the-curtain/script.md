THE CURTAIN
Target 2:20. Vertical 1080x1920, 24fps. First person, past tense, dark storybook.
IMAGE: a lit room with the curtain open a hand's width, and a figure standing on the quay outside,
facing the window.
CAPTIONS: 34 lines, longest 86 characters, every one inside three lines at the shipped size.
Narration: 361 words, `narration.txt`, one line per caption.

--- script.md ---

PREMISE: A house on the quay where the curtain goes across the harbour window at the last boat and
stays across until morning, because whatever comes up the harbour after the last boat is not a boat
and it looks for the houses that are still watching. A boy of eleven looks, once. In the morning
there is a mark on the outside of the glass at the height of his face, and it is not a hand trying
to get in.

LOCATIONS, IN ORDER, WITH WHAT EXISTS: the house interior, one room, window on the harbour, lamp,
curtain (EXISTS - the built room); the harbour and its boats seen through that window at dusk
(EXISTS); the quay outside the window, and one shot from the water side facing the house (EXISTS - a
camera position inside the harbour family); the outside face of the glass in daylight (EXISTS - a
close-up pass on the same window). NEW: one dark state, the room lamp-lit with the curtain closed
and the quay at full dark instead of dusk. No new location. Cost: 30 to 90 minutes of location work
plus the cut.

THE RULE, IN THE ONE SENTENCE THE LISTENER MUST BE ABLE TO REPEAT AFTER LINE 1: the curtain goes
across the harbour window at the last boat and stays across until morning.

THE REAL RULE (withheld until beat 18, and arrived at as an object, not a voice): the marks are not
somebody trying to get in. A hand trying to get in is spread, and it drags, and it leaves a smear.
These are a palm pressed flat and lifted clean, the way a page is marked, and there is one for every
year of him, at the height he was that year. The thing is not at the window to be let in. It is
keeping a record of how tall he is. So the curtain was never to keep it out - the curtain was so
that the house was not on the list.

THE MARK, DECIDED, BECAUSE THIS FRAME DECIDES THE ENDING: the outside of the glass carries a thin
salt film, hazy, grey, uneven, and the mark is a clean patch in it - one palm, the four fingers
together and straight, the heel of the hand, the thumb closed against the index finger. No spread
fingers, no drag marks, no streaks, no fingers separated at the tips. It is dry and sharp-edged,
the way a print lifts off a dusty pane, and the salt haze around it is undisturbed. It reads as a
stamp, not as a grip. Where a hand trying to get in would be a smear with the fingers wide, this is
a flat, deliberate, tidy print - and that tidiness is the horror.

STRUCTURE: the rule and the drawing of the curtain (1-4) / the boy, and the winter he looked (5-9) /
the mark in the morning, and his mother cleaning it (10-12) / the years, and the house coming to him
(13-14) / the two marks, seen from the quay (15-17) / what the marks actually are (18-19) / the life
after, and the fresh mark every spring (20-21).

NOTE: the figure on the quay in beat 8 is never seen from the front and is never lit - a shape in a
coat against the harbour, standing still, facing the window. It is not seen again after beat 8. The
window glass is a character in this film: it is shot square on, from inside and from outside, at the
same height, so that the two marks can be compared in one frame without a line of narration
explaining them.

--- narration.txt (this is the read, one line = one caption) ---
In our house, the curtain goes across the harbour window at the last boat.
It stays across till morning.
Not for the cold, and not for the light.
Whatever comes up the harbour after the last boat is not a boat.
It looks for the houses that are still watching.
My mother drew it every evening, without hurrying.
She said, we do not watch the water after the last boat.
I was eleven the winter I looked.
I heard something come in with no lamp and no oars.
I opened the curtain a hand's width and put my eye to it.
There was a boat at the quay with nothing burning on it.
And a man standing on the stones, facing our window.
I let the curtain fall.
In the morning there was a mark on the outside of the glass, at the height of my face.
A palm, fingers together, pressed flat and lifted clean.
Not a hand trying to get in. A hand leaving a print.
My mother cleaned the window that afternoon, and did not ask.
My sister had gone up the coast by then.
Years later my mother died, and the house was mine.
I draw it every evening at the last boat, and I do not look.
Last spring I went out with a lamp to check the mooring.
There were two marks on the glass.
One at a child's height. One at the height of my face.
I had always thought the first one was my sister's.
She was taller than that when she left.
The mark was at the height I was that winter.
So it has been keeping a record. Not of the window. Of me.
It has never tried to come in.
It marks me every year, at the height I am.
So the curtain was never to keep it out.
The curtain was so that the house was not on the list.
I draw it at the last boat, and I have not looked for thirty years.
And every spring there is a fresh mark on the glass at my height.
I have stopped telling myself it is measuring the window.

--- narration_style.txt ---
Quiet, unhurried storyteller telling a true thing that happened years ago: low energy, long pauses
at the paragraph breaks, no performance, British English.

--- beats.json: the beat sheet, with the subject each beat is shot on ---
  tc_rule        7.0s  subject: pt:0,1.2,0     the room at dusk, the window, the curtain half across
  tc_draw        7.0s  subject: mother        she draws the curtain at the last boat, unhurried
  tc_watch       6.0s  subject: pt:0,1.2,0     the curtain edge, the strip of glass, the harbour beyond
  tc_boy         6.0s  subject: narrator      the boy at eleven, in the room, at the table
  tc_hear        7.0s  subject: pt:0,1.2,0     the window in the dark, the sound outside, the room still
  tc_open        7.0s  subject: narrator      he crosses the room and opens the curtain a hand's width
  tc_boat        8.0s  subject: pt:0,0.6,0     the boat at the quay with nothing burning on it
  tc_man         7.0s  subject: pt:0,0.9,0     a man on the stones facing the window, unlit, a shape in a coat
  tc_fall        5.0s  subject: narrator      he lets the curtain fall and stands with his back to it
  tc_morning     7.0s  subject: pt:0,1.2,0     THE MARK, in daylight, outside the glass: a clean palm in
                                               the salt film, four fingers together and straight, heel of the
                                               hand, thumb closed. No spread, no drag, no smear. It reads as a
                                               stamp, not a grip. This is the frame the ending depends on.
  tc_clean       6.0s  subject: mother        she cleans the whole window that afternoon and asks nothing
  tc_sister      6.0s  subject: pt:0,1.2,0     the empty half of the window, the harbour through it
  tc_years       6.0s  subject: narrator      the man alone in the room, older, the same window
  tc_quay        7.0s  subject: street        he goes out with a lamp, and the house is seen from the quay
  tc_two         7.0s  subject: pt:0,1.2,0     two marks on the glass, seen square on from outside
  tc_height      6.0s  subject: pt:0,1.2,0     the two marks at two heights, both palms, both clean
  tc_realise     6.0s  subject: narrator      he stands at the glass, the lamp low, and does the arithmetic
                                               of a boy's height against his own
  tc_record      7.0s  subject: pt:0,1.2,0     the newer mark close: the salt haze undisturbed around it,
                                               the print dry and sharp-edged, nothing about it trying
  tc_now         7.0s  subject: narrator      he draws the curtain at the last boat, and does not look
  tc_spring      6.0s  subject: pt:0,1.2,0     spring light, the glass, a fresh clean palm in the salt
  tc_last        6.0s  subject: narrator      the last line, his back to the curtain, the room lamp-lit

  Total: 21 beats, 137.0s of beat time (2:17).

--- shots.json: 95 shots, 1.25-1.60s each, cut from the beats above ---
Beat 1  tc_rule        7.0s  subject: pt:0,1.2,0
  001  1.40  pt         the room at dusk, the window square on, the curtain half across
  002  1.40  pt         the harbour through the open half: boats, the quay, the water flat
  003  1.40  pt         the curtain, heavy cloth, rings on a pole, the light behind it
  004  1.40  pt         the window frame, the sill, salt bloom on the paint
  005  1.40  pt         the room from the door, the window the only light in it

Beat 2  tc_draw        7.0s  subject: mother
  006  1.40  mother     she comes to the window with the last light behind her
  007  1.40  mother     she takes the curtain in both hands
  008  1.40  mother     she draws it across, ring by ring, unhurried
  009  1.40  mother     her hands smoothing it flat at the join
  010  1.40  mother     she turns back into the room, the curtain closed behind her

Beat 3  tc_watch       6.0s  subject: pt:0,1.2,0
  011  1.50  pt         the edge of the curtain, the strip of glass beside it
  012  1.50  pt         the strip: a sliver of harbour, a boat's mast, the water
  013  1.50  pt         the gap at the join, a finger's width of light
  014  1.50  pt         the whole window, the curtain closed, one bright edge

Beat 4  tc_boy         6.0s  subject: narrator
  015  1.50  narrator   the boy at eleven at the table, a lamp beside him
  016  1.50  narrator   he looks at the closed curtain, then at his hands
  017  1.50  narrator   he gets up and stands where he can see the edge of it
  018  1.50  narrator   he sits again, the chair turned towards the window

Beat 5  tc_hear        7.0s  subject: pt:0,1.2,0
  019  1.40  pt         the window at night, the curtain closed, the lamp low
  020  1.40  pt         the curtain, and something moving the air near it
  021  1.40  pt         the lamp flame leaning, the room still
  022  1.40  pt         the curtain's hem, the floor, a draught under it
  023  1.40  pt         the window from inside, the dark pressing on the cloth

Beat 6  tc_open        7.0s  subject: narrator
  024  1.40  narrator   the boy crossing the room, barefoot, one hand out
  025  1.40  narrator   his hand on the curtain at the join
  026  1.40  narrator   he opens it a hand's width and puts his eye to the gap
  027  1.40  narrator   his shoulder, the curtain, the light on his cheek from outside
  028  1.40  narrator   he does not move, the gap held open

Beat 7  tc_boat        8.0s  subject: pt:0,0.6,0
  029  1.60  pt         the boat at the quay, no lamp, no oars shipped, water flat
  030  1.60  pt         her gunwale and the stones, the rope not made fast
  031  1.60  pt         the quay stones, wet, the boat's shadow across them
  032  1.60  pt         the harbour behind her, empty, the town dark
  033  1.60  pt         the boat's bow, the paint, nothing burning anywhere on her

Beat 8  tc_man         7.0s  subject: pt:0,0.9,0
  034  1.40  pt         a figure on the stones, a coat, standing still
  035  1.40  pt         the figure from the side, facing the house, no face in frame
  036  1.40  pt         the figure's boots on the wet stones, not moving
  037  1.40  pt         the figure small against the quay, the window's light on the stones
  038  1.40  pt         the window's light, and the figure standing in it

Beat 9  tc_fall        5.0s  subject: narrator
  039  1.25  narrator   his hand lets the curtain go
  040  1.25  narrator   the curtain swinging, settling
  041  1.25  narrator   his back against the wall beside the window
  042  1.25  narrator   the room, the closed curtain, the boy on the floor by the wall

Beat 10 tc_morning     7.0s  subject: pt:0,1.2,0
  043  1.40  pt         the outside of the glass in daylight, salt film hazy and grey
  044  1.40  pt         the clean palm in the salt: four fingers together, heel of the hand
  045  1.40  pt         the print square on, sharp-edged, the haze undisturbed around it
  046  1.40  pt         the print at the height of a boy's face, the sill below it
  047  1.40  pt         the whole window from outside, the print small on the big pane

Beat 11 tc_clean       6.0s  subject: mother
  048  1.50  mother     she comes out with a cloth and a bucket
  049  1.50  mother     she wipes the glass, corner to corner, unhurried
  050  1.50  mother     her hand passing over where the print was
  051  1.50  mother     she goes back in with the bucket, and does not look at the boy

Beat 12 tc_sister      6.0s  subject: pt:0,1.2,0
  052  1.50  pt         the empty half of the window, the harbour beyond it
  053  1.50  pt         the sill, a comb, a girl's hair ribbon left on it
  054  1.50  pt         the room's other corner, a made bed nobody sleeps in
  055  1.50  pt         the window again, the harbour, the boats gone out

Beat 13 tc_years       6.0s  subject: narrator
  056  1.50  narrator   the man alone in the room, older, at the same table
  057  1.50  narrator   he stands at the curtain and puts his hand on it
  058  1.50  narrator   he does not open it
  059  1.50  narrator   he turns away and sits down, his back to the window

Beat 14 tc_quay        7.0s  subject: street
  060  1.40  street     the quay at night, the man with a lamp, the mooring rope
  061  1.40  street     the house from the quay, one window, the curtain drawn
  062  1.40  street     the window square on from outside, the lamp light behind the cloth
  063  1.40  street     he comes closer with the lamp, the glass taking the light
  064  1.40  street     the pane, and something on it that the light finds

Beat 15 tc_two         7.0s  subject: pt:0,1.2,0
  065  1.40  pt         two prints on the glass, side by side, at two heights
  066  1.40  pt         the lower one, a child's height, old, the edges gone soft
  067  1.40  pt         the upper one, at the height of a man's face, sharp
  068  1.40  pt         both in one frame, the lamp light across them
  069  1.40  pt         the whole window, two marks, the dark room behind

Beat 16 tc_height      6.0s  subject: pt:0,1.2,0
  070  1.50  pt         the upper print, square on, fingers together, heel of the hand
  071  1.50  pt         the lower print, the same shape, smaller
  072  1.50  pt         the distance between them on the glass, measured by the sill
  073  1.50  pt         both prints, the harbour behind them through the glass

Beat 17 tc_realise     6.0s  subject: narrator
  074  1.50  narrator   the man with the lamp at the window, looking at the glass
  075  1.50  narrator   he stands back, and stands level with the upper print
  076  1.50  narrator   he looks down at the lower one, then up, twice
  077  1.50  narrator   he puts the lamp on the sill and puts his hand flat beside the print

Beat 18 tc_record      7.0s  subject: pt:0,1.2,0
  078  1.40  pt         the print close, the salt haze dry and even around it
  079  1.40  pt         the print's edge, clean, nothing dragged, nothing smeared
  080  1.40  pt         the four fingers, together, straight, the thumb closed
  081  1.40  pt         the print, and beyond it through the glass the lit room and the curtain
  082  1.40  pt         the glass, the print, the harbour behind the camera in the reflection

Beat 19 tc_now         7.0s  subject: narrator
  083  1.40  narrator   he comes back in and draws the curtain at the last boat
  084  1.40  narrator   his hands on the cloth, ring by ring
  085  1.40  narrator   he does not look at the window while he does it
  086  1.40  narrator   the curtain closed, the room lamp-lit, his back to it
  087  1.40  narrator   he sits at the table with his back to the window

Beat 20 tc_spring      6.0s  subject: pt:0,1.2,0
  088  1.50  pt         spring light on the outside of the glass
  089  1.50  pt         a fresh print in the salt, at a man's height, sharp
  090  1.50  pt         the old prints below it, faded, the new one clean above them
  091  1.50  pt         the window, three prints now, the light behind the glass

Beat 21 tc_last        6.0s  subject: narrator
  092  1.50  narrator   the man at the table, the lamp, his back to the curtain
  093  1.50  narrator   he looks at his hands on the table
  094  1.50  narrator   he looks up, at nothing, and does not turn round
  095  1.50  narrator   the room, the lamp, the closed curtain, the man

  Shots: 95. Total 137.0s of shot time (2:17), every shot inside 1.25-1.60s. Narration is 361
  words, 2:17 at the house pace, so picture and voice end together. No camera move: the window is
  always shot square on, from inside or from outside, at the same height, so the two prints compare
  without a line of narration doing the work.
