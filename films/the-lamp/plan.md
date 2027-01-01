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

## 01 Jan 06:51 the lamp has one owner, and the room still does not go out
- Refactor done: LAMP_STATE is now the single owner. The room sets a base (LAMP_BASE, from
  ROOM_LAMP_INTENSITY or the curtain's dark state) and the shot sets a factor; LAMP_APPLY is the only
  place that writes LAMP_LIGHT.intensity. The two old assignment sites now call LAMP_BASE. Probed on the
  page, base and state in six combinations: 14/lit -> 14.0, 14/out -> 0.0, 14/low -> 5.5, 3.4/lit ->
  3.4, 3.4/out -> 0.0, 2.5/sooted -> 1.25. A state change no longer gets overwritten by the room pass.
- Added ?lamp=<state> so a still can name the state. Rendered the same dark-state shot twice, lit and out:
  the frames differ (1,621,234 of 2,073,600 pixels change, max difference 95 levels, mean 112.5 lit
  against 106.6 out) and I looked at both. THE ROOM DOES NOT READ AS OUT. It is six levels dimmer and
  nothing else: the wall behind the figure still has its warm pool, the curtain is still lit.
- Why: the lamp is not the room's light in this page. The bounce off the floor, the window fill, the
  character fill and the glass fill all carry the room and none of them is tied to the lamp state. That is
  the same shape of fault as the three owners of the intensity, one level up: the state exists, and the
  picture is made by something else.
- Next step, and it is a design decision not a number: at night the lamp is the room's light, so the warm
  fills have to be driven by the lamp state too - each with one owner - and the cold harbour light left to
  carry the window. Then lit / low / out / sooted / clean get a still each in the same shot, and the still
  is what decides whether the state exists.
