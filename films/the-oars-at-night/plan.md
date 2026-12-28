# THE OARS AT NIGHT

Taken from `films/_queue/THE-OARS-AT-NIGHT.txt` on 28 Dec, straight after THE FOG's render. The spec is
here as `spec.txt`, and `narration.txt` and `narration_style.txt` are cut out of it verbatim: 32 lines,
357 words, longest 78 characters, which is what the spec asks for.

## What it needs that exists

The quay at night, the berths, the head of the quay, the boat at the berth with one lamp, the harbour
water and the far side, the house interior at night with the door and the boots, and the room where the
mother sleeps. All of them are built: they are the harbour and the house from THE FOG and the films
before it. The night state exists as a named state and is what THE FOG's lamp shots are lit in.

## What it needs that does not

- **The cast.** A boy of sixteen, the same man at fifty-one, and the mother. The shared module has the
  father at thirty and the son at nine and at fifty; this film needs its own entries so that the boy and
  the man are the same man across thirty-five years, which is the same problem THE FOG solved for its
  father.
- **The sound has to be believable as a rope.** The film's turn is not that the sound gets louder, it is
  that it comes nearer: a halyard on a mast, a fender between hulls, water under a pontoon, all at one
  slow tempo, then the same tapping moving berth by berth. The mix is a real piece of work and it is the
  half of this film the picture cannot carry.
- **A boat with empty rowlocks and no oars in her.** The kit hull has thwarts; whether it has rowlocks is
  not yet measured. If it does not, the close rowlock shots in beat 14 have nothing to be close on, and
  that is a missing kit piece to be named, not a thing to build from primitives.

## Where it stands

`beats.json`: the spec's 21 beats with their durations and subjects, 137.0 s of beat time, cut out of the
spec verbatim. The take is requested from main. Then the cast entries, the cut map, the cut, the sound.

The sound is the half of this film the picture cannot carry, and it is worth saying plainly now: the
audience has to believe the mother for twelve lines. Three ordinary harbour sounds at one slow tempo -
a halyard on a mast, a fender between hulls, water under a pontoon - and only then the same tapping
moving berth by berth. If the mix gives the game away early the film is a ghost story; if it never does,
the turn has nothing to turn.

## The cast

Three entries in `films/_shared/characters.js`: `oars_boy_16`, `oars_man_51` and `oars_mother`. The boy
and the man are one person thirty-five years apart - same skin, the same hair colour gone grey, the same
jumper under a coat - because the last line of the film is a man sitting down with the boots he wore as a
boy and the audience has to be looking at the same person. The mother is an apron and a bun.

Nothing is staged on them yet: the film has no page.

## The take, and the end of it

`voice_synth.wav`: mono, 24 kHz, 137.84 s, written from main's take. `align_lines.py` reads 32 lines and
4.56 words a second overall, and every line is inside 2.4 to 6.5 words a second except the last one.

**The last line is 0.61 s for 8 words, 13.1 words a second.** That is not a reading of "And it goes past
more slowly every year." Measured straight off the audio in quarter-second windows, the speech after
134.5 s is two bursts: 134.5-136.25 and 136.75-137.4, and then the file ends at 137.84. The line before it
is 15 words and needs about 4.5 s, which puts it at 131.6-136.2 and leaves 0.65 s for the last line.

Main confirmed the take was cut short and sent a second one, 144.20 s. Aligned: the closing line runs
140.95-143.62, 2.67 s for 8 words at 3.00 words a second, which is the pace of the rest of the film. The
first take is discarded.

One line read fast: line 29, "My mother died without ever saying his name again", came out at
128.79-129.90 for 9 words. The speech detector found one chunk there, so it was a quick read and not a
missing tail.

Main re-read that line on its own (4.44 s, speech 0.32-3.96 of it) and it is spliced in place of the old
one: head to the end of line 28, a 1.16 s gap - the median gap between lines in this take - the new line,
another 1.16 s, then the old audio from the start of line 30. Duration 147.48 s, and every line after 29
is the old timing shifted by 3.28 s.

The global aligner then mis-partitioned around the splice: it gave the first breath of the new line to
line 28 and read line 29 as 130.31-132.32. The lines either side of a splice are not a matter of opinion,
so the timing is fixed by hand where the splice is: line 29 runs 128.68-132.32, 9 words at 2.47 words a
second, and nothing else moves except the shift. All 32 lines are inside 2.0 to 6.5 words a second.
