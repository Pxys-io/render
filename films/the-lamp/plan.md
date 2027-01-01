# THE LAMP - build log

## 01 Jan 06:48 the page exists and loads
- films/the-lamp/index.html is THE CURTAIN's page with the film's own paths. It renders the same room: a
  still at 62 s measured mean 71.6, sd 65.7, identical to THE CURTAIN's frame, so the set, the cast and
  the lighting all came across intact. timeline.json and cloth.json are THE CURTAIN's for now, as a
  stand-in so the page has something to load; they are not this film's cut.
- Added window.LAMP_STATE with five states - lit, low, out, sooted, clean - and window.LAMP_STATES as
  their table. Probed on the page: lit 14.0 with the glow at 1.0, low 5.5 at 0.62, out 0.0 with the glow
  hidden, sooted 7.0 at 0.55, clean 14.0 at 1.0. The values are set and measured; the picture has not
  been judged state by state yet.

## The fault this will hit, named in advance
- LAMP_LIGHT.intensity already has three owners in this page: window.ROOM_LAMP_INTENSITY (a function of
  the room state), applyCurtainDark (sets 3.4 and moves the light), and the per-frame state pass. That is
  the fault that cost THE CURTAIN two rebuilds - a value set in two places silently overwrites itself and
  the measurement comes back unchanged. Before any shot carries a lamp state, LAMP_STATE has to be the
  single owner and the other two have to go through it. Then each of the five states gets a still, and the
  still is what says whether the state exists.

## Order of work
1. Make LAMP_STATE the one owner of the lamp's intensity and glow; route ROOM_LAMP_INTENSITY and
   applyCurtainDark through it.
2. Judge the five states with a still each from the film's own renderer, in the same shot, so the only
   thing that changes is the state.
3. Narration audio for the 30 lines in narration.txt, then words.json and line_starts.json, then the cut.
4. Cut to the picture plan in script.md: one picture per line, none used twice, no head close-ups.
