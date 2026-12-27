# THE FOG

The next film in the queue, chosen because it needs no prop that does not exist.

## Why this one and not the boots

THE WATER IN THE BOOTS is the cheapest on paper: house and quay only, no new location. Its central
object is a pair of boots, and the queue says the boots EXIST as a prop. They do not. There is no boot
model anywhere in the repo - `src/07_boot.js` is the caption boot, not footwear - and seven of its
beats are boots. I am not building a pair out of primitives, so that film waits until a boot model is
sourced, and I have written it down rather than starting it and stopping.

THE FOG needs three things and all three are code or configuration:

- the fog, which the queue says this film inherits from the boat film. It does not, quite: the boat
  film's fog is `FogExp2`, a volume the camera sits inside. This film's fog is a wall with a clean edge
  at the harbour mouth and the camera never inside it, so it is a different object, and it is the
  film's whole image.
- the same man at thirty in both halves of the film. `films/_shared/characters.js` is the cast module
  and a named config is one entry in it, which is exactly the "cast-module work, not set work" the
  queue names.
- beats 15, 16 and 17 are the same beat three times, and the queue's own note says the beat sheet has
  to be able to say "this shot is that shot again". `buildcut.mjs` cannot say it yet. That is a
  template change, not a note on this film.

## The read

32 lines, 361 words, longest 78 characters. Quiet, unhurried, British English, one line per caption.

## The fog, as a decision rather than a mood

It is a wall, not a swirl. It sits at the mouth with a clean straight edge, flat grey, and does not
move for days. The camera stays on the near side of the edge, or on a boat already out that cannot see
the shore. No shot of the inside of it, nothing moving in it. The horror is the edge sitting there and
what comes out of it.

## The cast

The father is thirty when he goes in and thirty when he comes out eleven years of the son's life later,
and the film must show that without a line pointing at it. So he is one named config in
`_shared/characters.js`, used in both halves, with nothing changed between them: same coat, same boots,
same hair, same face. The son ages across the film and the father does not, and the only thing that says
so is that the audience can see it.

## What is in this folder

- `spec.txt` - the queue's spec, verbatim
- `narration.txt`, `narration_style.txt` - the read
- `beats.json` - 21 beats, 137.0 s
- `shots-from-queue.txt` - the shot list, 92 shots

## Not done yet

The page. It has to be built from the boat film's page, which owns the harbour, the mouth, the quay and
the house, with the boat's own subjects removed and the fog wall added. Then the cast config, the
`again:` support in buildcut, the cutmap, and the cut.
