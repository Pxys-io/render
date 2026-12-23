# the queue: what each film needs from the set

Eight films, three lighting states (dusk, dark, day) and one dressing. No new location family in any of
them: the set is the only thing between the boat film and a queue that could run for a week.

Kept here because downloads are temporary and the queue is not. Specs are the .txt files beside this.
Nothing here moves ahead of the-seventh-boat.

| film | locations | set items it needs | state |
|---|---|---|---|
| THE CURTAIN | the house room, the harbour through it, the quay outside, the outside face of the glass | glass pane as a **per-shot flag** (the boat film looks through a hole); salt film + an authored palm-print texture and alpha, clean flat palm, four fingers together, thumb closed, haze undisturbed; the room's outside face (frame, sill, pane) so two prints can be compared square on from both sides at the same height | not started; print texture not to be authored until it is the film being built |
| THE NAME ON THE STERN | harbour, quay, boats, stern and transom close, the boat hauled up on the hard | daylight state (new); a two-layer transom texture: old name cut into the wood, new paint sunk into the cuts, old letters ghosting at the top and bottom of every new stroke, readable inside the new name before anything is scraped | not started |
| THE OARS AT NIGHT | harbour at night, the boat with one lamp, the quay head, the house at night | the same dark state as THE CURTAIN, built so that every berth in frame has something that could be making an oar sound and nothing that is: a halyard against a mast, a fender between hulls, water under a pontoon | not started |
| THE WATER IN THE BOOTS | the house and the quay only | a wet-floor and salt-bloom pass on the kitchen, priced with the house and not as its own thing: water as a skin on boards, a joint, a bloom on plaster, always shot low and close, no flood | not started |
| THE FIRST FISH | the harbour and the quay | the day state only | not started |
| THE TOW | harbour, mouth, water, two boats alongside, the quay, the point outside the mouth | nothing new: shoots in the dusk and day states that exist. It is the film that could go straight after the boat film with nothing built. | not started |
| THE LOAF | the house, the kitchen, the quay, the harbour | one dressing, not a family: the watch hut on the quay - a stove, a table, a window on the harbour | not started |
| THE FOG | the harbour, the harbour mouth, the water, the boat in fog, the house and kitchen | fog as a **fixed edge, drift off**: a clean straight edge at the harbour mouth that can be placed and held and is the same at the start and the end, camera never inside it; and a **named cast config** for the father so the same man reads as the same man across a fifty year gap (same coat, boots, age) without a line pointing at it | not started |

## The two that are cast-module work, not set work

- A named, reusable character config, so "the same man" is one entry in `films/_shared/characters.js`
  and not a set of values retyped per film. Every story with a return in it needs this.
- The fog state is an edge parameter, not a volume that drifts.

## A requirement on the beat sheet format, from THE TOW

Shot 063 is written as shot 025 recomposed: same height, same lens, same half-turned back, same coiled
rope, with the two men swapped. The audience is meant to recognise the second silence as the first one.
So the beat sheet has to be able to say **"this shot is that shot again"** and the builder has to honour
it, or the film loses the thing its ending depends on. That is a template requirement, not a note on one
film: a beat entry needs an optional `again: <shot number>` that copies the rig, the lens and the subject
placement from the named shot and changes only what the beat names.
