# What to check first

Three times in one day, the answer to a fault was a value that was silently doing nothing. That is not
a coincidence, it is a property of this renderer, so it goes first.

1. **A parameter that never mattered.** The water's painted strip was rescaled to the strip it was drawn
   for: 19,089 pixels changed, all inside a thirty-pixel band at the waterline, frame visually identical.
   The value was correct in the code and had no effect in the picture.
2. **A fast shadow map that changed nothing.** A cheaper shadow map was set and measured: no change to
   the frame at all, because the setting did not reach the map that was in use.
3. **A shading term that returns zero.** The ledge's end face reads 34.0 against 137.1 for its own front
   face. An unlit flat material over the whole ledge puts the same face at 98.8 against 104.9, so the
   surface, its colour and its map are all correct and only the lit shading is zero.

4. **A value that is right and not connected.** The bounce light was created with the right colour, the
   right intensity and the right position, and never added to the scene: `new THREE.PointLight(...)` with
   no `scene.add`. Every number about it was identical to the run without it. The question is not only
   "is the value right" but "is the value in the scene".

5. **A change that landed on the wrong object.** A regex meant to swap the silt's material matched an
   earlier material in the same file first, so a 763,245-pixel magenta frame was the wall's weather
   overlay and every conclusion drawn from it was about the wrong surface. Assert on the object, not on
   the pattern: name the mesh, then read it back out of the scene before believing the frame.

6. **A number that is real and irrelevant.** The high-pass standard deviation on the ledge's faces barely
   moved when the speckle was removed, because a handful of one-pixel specks hardly changes a standard
   deviation while it dominates what the eye reads as texture. The number was measuring what it was built
   to measure rather than what is on screen. The same day, twice: a row mean over a seam that is one pixel
   tall measured the wall behind it, and a run-length script that counted runs of "same as previous"
   returned identical lists for both sides. Ask what the statistic would do if the thing you can see were
   gone - if the answer is "hardly move", it is the wrong statistic.

## The order to check in

- **Before believing any value: measure what it does to the frame.** A number in the code is a claim, not
  a fact. Change it, render, measure the thing it was supposed to move, and revert if it does not move.
- **Separate "not there" from "not lit" with an unlit material.** MeshBasicMaterial ignores lighting and
  normals. If the region is still black it is a gap or an occluder; if it is flat-coloured the surface is
  real and the fault is in the shading.
- **A lift that does nothing means the light does not reach.** A hemisphere light cannot give zero to a
  face of any orientation: sideways gets half sky and half ground. If doubling the ground colour and
  raising the intensity moves the face by 1.3 of 255, the light is not arriving, and the next question is
  why rather than how bright it should be.
- **Then read the shader.** There is exactly one `onBeforeCompile` in this repo (the paint's lime edge) and
  no `aoMap` and no second UV set anywhere, so an ambient multiplied by a shadow term or an occlusion map
  sampled with no UVs has no home here. If a face is black with plain PBR, the cause is in the lights or
  the normals, not in a patch.

## And the rule that catches the class

A guard that throws beats a guard that logs. A shader that fails to compile and an `Object3D.add` that is
handed the wrong type both used to remove an object from the frame and say nothing; both now fail the
render. Any new silent-failure path gets the same treatment, not a comment.
