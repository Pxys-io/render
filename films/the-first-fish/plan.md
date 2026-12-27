# THE FIRST FISH - build plan

Source: `films/_queue/THE-FIRST-FISH.txt`. 35 narration lines, 360 words, 21 beats, 137 s of beat
time. The queue's note: no new location, "the day state only" - the same state THE NAME ON THE STERN
needs. "Cost: 30 to 90 minutes of location work plus the cut, once day exists."

## What is in place

- `narration.txt` - the 35 lines as the script gives them (360 words, checked)
- `beats.json` - the 21 beats with durations and subjects, from the script's beat sheet
- `render.json` - page, timeline, voice, captions, output

## What it needs

1. **The day state.** The set has dusk and night (`applyState` treats only the night name as night);
   there is no day. This film and THE NAME ON THE STERN both wait on it, so it is built once here and
   used by both.
2. **The voice** - main's, the same way as THE TOW. `node tools/narration.mjs the-first-fish --spec`.
   The aligner no longer needs a lead-in in the take: a take that opens on speech now starts at 0
   (fixed in `tools/align_words.py`, verified against THE TOW's take).
3. **Two props the set does not have, both named and neither hand-modelled:** a fish (silver, wet, on
   grey stone) and an ordinary knife. The script says the fish "EXISTS, a prop and a close-up pass",
   and it does not exist in the repo - `find films -iname '*fish*'` returns this plan and nothing else.
   Both are CC0-asset searches or they are cut.
4. `cutmap.json`, the rigs, `buildcut`, stills, render.

## Note on the subject ids

The beat sheet uses `pt:0,0.05,0` (an eye 5 cm off the stones - a fish on the quay) as well as
`pt:0,0.6,0` (a boat's eye) and `narrator`. The 5 cm subject is the close-up pass the script mentions
and it is a camera height, not a location.

## The take, 27 Dec

Main's synthetic take, 148.28 s, 24 kHz mono, no lead-in, 60 silences of 0.25 s or more. Written to
`voice_synth.wav`.

Aligned with the fixed `tools/align_words.py` (d4d4070) straight off the file: **35 of 35 lines**,
first line at 0.30 s, last ends 147.72 s, inter-line gaps median 0.59 s and none negative, and **zero
lines below half the median speech level** - every caption window sits on speech. The aligner's
per-word measure reports 128 windows with no audio under them, which is better than THE TOW's 146 and
close to the boat film's 125.

That is the first take cut with no workaround at all, and it confirms the aligner fix.

## Props, searched once each

- **Knife: usable.** CC0, "Fillet Knife and Sheath (Fishing Harbour and Boats)" from 3dassets.dev,
  `cdn.3dassets.dev/assets/19581/v1/model.glb`, 10 KB, downloaded to `films/the-first-fish/knife.glb`.
  A curved filleting blade with a pinned handle and a fitted sheath - an ordinary knife, which is what
  the script asks for.
- **Fish: not usable.** The fish-market pack's manifest lists no single fish. Its fish are market
  display props: `Fish box, iced`, `Fish box stack`, display slabs, creels, a lobster tank. There is
  no standalone fish anywhere in the pack, so the film's central object cannot be placed from it.

The shots that depend on the fish are the whole premise: `ff_rule` (the first fish on the quay stones,
the knife beside it), `ff_why` (the fish going back over the side whole), `ff_cut` (the knife going in,
the fish in two), and the returning fish in the closing beats. Cutting the fish cuts the film's
argument, so this needs a decision rather than a workaround.

## The fish: searched, judged, rejected

The iced box (CC0 3dassets 37294) is in the film and its own `fish` material turned out to be flat grey
slabs, so it is hidden and the box shows ice only.

One bounded search for a real fish, Poly Pizza / Quaternius, CC0:
`https://poly.pizza/m/ypEYhCImAB` ("Fish", Quaternius, Public Domain), model at
`https://static.poly.pizza/6c98561f-4fb5-404c-91e9-a54024e1f6c5.glb`. It loads and renders, and it fails:
the rest pose stands upright on two legs with two arms, and laid on its side it reads as a creature on
its back. Judged in two frames on the stones and in the box. Not placed, not kept in the repo; the URL
is here so it can be fetched again if the decision ever changes.

## The move that went through the iced box

The first render of this cut failed its blank-frame gate on shard 20: frames 974 and 978, at 40.58 s
and 40.75 s, came out uniform white (mean 254.96, sd 0.14). Not a capture flake - rendering those
two times by hand reproduces it, and 40.625 s between them draws normally.

The cause was in the camera move, not in the props. Shot 27 is `fishBox` with a `pull`, the iced box
is 1.21 m from the rig, and the move was 1.49 m long, so the camera drove through the box and the
frames are the inside of its white inner shell.

Two faults in one block, shared with the other two films:

- the span was ADDED for both moves, so a `pull` ended NEARER its aim point than it started. Push
  and pull were the same move under two names. Measured across the three films: 24 pull shots here,
  23 in the tow and 7 in the seventh boat all moved the wrong way.
- the span came from the shot's length alone, never from how far away the subject was, so on a close
  rig it was longer than the distance to the subject.

Fixed in the block itself: a pull now recedes, and the span is capped at 1.4 x the distance to the
aim point, so the closest approach stays a quarter of the way out. Recomputed over all three cuts:
0 wrong-direction moves, 0 crossings, closest approach 0.25 m here, 1.75 m in the tow, 1.43 m in the
seventh boat.

## The day state that was dusk with the lights turned up

Found while opening THE NAME ON THE STERN, which needs the same state. Shooting the harbour from this
film's own rigs at `day` still came out as night: dark navy sky, the quay lamp lit with its glow.

The day branch set `sky.material.color` to a pale tint, but the sky is a canvas gradient texture with
a basic material, and a colour multiplies the map. A dusk gradient multiplied by 0.8 is a dusk
gradient. The environment map, which is what makes the water read as water, was built once from the
same dusk texture and never changed, and nothing in the day branch touched the quay lamp, its glass
or its glow.

Measured on the harbour from this film's own rigs, before and after (mean of the whole frame):
harbourWide 37.6 -> 116.2, boatLine 81.4 -> 166.8, quayMedium 42.9 -> 92.4, townFront 42.9 -> 121.0.

Now: day has its own sky texture and its own environment, both built once at load and swapped by
reference (applyState runs every frame, so it cannot build anything); the quay lamp's light, glass and
glow go out; the stern lanterns are forced out in day, including against the line-21 rule that
otherwise relights them per frame; and any state that is not day puts the dusk sky and dusk
environment back, so one day shot cannot leave the film in daylight.

The page's default state is now `day`, because this is the day film: the cutmap carries no per-shot
state and the page's STATE was `dusk`, so the first render was about to come out in dusk while every
prop had been judged in day.
