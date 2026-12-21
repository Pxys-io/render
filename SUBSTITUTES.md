# Substitutes in the cast assembly

The cast is ten Roblox models in `assets/cast/*.glb`, loaded by `src_shared/cast.js`.
Between 19 and 21 Dec the assembly grew hand-built stand-ins in front of vendored
nodes that had never been rendered on their own. Three were found on 21 Dec, in one
evening, all by rendering the vendored node and looking at it:

| What | Introduced by | Reacting to | Verdict |
| --- | --- | --- | --- |
| `HairHood`, a lofted hood that replaced every vendored hair mesh | `d2a06bb` 19 Dec 23:22, "head: lofted skull and a continuous hair hood from crown to nape" | the 19 Dec rejection of the vendored hair, "hair is flying over their heads" | **not a fix.** The hood measured 0.25 wide against a 0.38-wide head and reached 0.47 below it; that column was the bare tan neck in every cast frame. Vendored hair restored under `asGiven`. |
| Built face: Brow, NoseBridge, Nose, Mouth, EyeSocket, Eye, Pupil, EyeLid, EyeHighlight, plus a single skin colour on the head | `ba8816b` 19 Dec, "cast: hands at the forearm ends, face built from geometry" | the vendored face reading as a flat decal at film scale | **open.** The exported head has no uv attribute at all (Head, 146 verts, uv=none) and the decal image is 512x512 eyes-and-smile on a skin background. UVs are now built under `asGiven`; no frame yet shows the vendored face failing after correct mapping, so the built face stays off. |
| Built tapered neck (`NeckMesh`) | `0fa267e` 19 Dec, "Neck, smooth cloth, cap proportions, closer boy face" | the vendored Neck node, which is a short stub | **a fix.** Rendered as it shipped, the vendored neck leaves a band of wall between the jaw and the collar and the head floats. Kept under `asGiven`, with the reason in the code. Frame: `cast_asgiven2_84.png`. |

Rule, from this: **a substitute is only a substitute if a frame shows the vendored node
doing the same job at least as well.** The frame comes first, and it goes to main, not
into the code.

Open: the hair mesh carries a pale inner shell with its own tiled 256x256 map, which
shows as a fine grey grid across the back of the skull. Hiding the hair removes the grid
entirely; forcing the head flat does not (`d12aa07`, frames `cast_flathead_84.png` and
`cast_nohair_84.png`). Either the shell is hidden or its mapping is fixed, judged against
the bob in the frame. Not done yet.

The cap gap with the hair hidden is not a fault: the cap is seated on the hair, so with
the hair off there is nothing under it. Do not "fix" it.

# THE QUIET HOUR was delivered with these substitutes

The delivered master was rendered from the assembly above, with the built hood, the built
face and the built neck on top of the cast.

- Tag: `delivered-the-quiet-hour-master` (annotated) -> commit `13328c0`
- Master: `qh_v6.mp4`, 91,903,609 bytes, 174.2 s measured (ffprobe 174.208), 1080x1920
- Delivered 21 Dec 2026. See `films/the-quiet-hour/DELIVERY.md`.

So when the cast reads properly, THE QUIET HOUR needs re-rendering from its tagged commit
with the corrected assembly: a second render of a 174-second film at this standard. That
is a known cost, written down here so it is not a surprise. **Not started.**
