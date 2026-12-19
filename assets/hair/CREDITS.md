# Hair assets

Every file in this directory is vendored from a pack whose own page states the licence
below. Nothing here requires attribution, but the authors are named anyway. Files were
converted to single-file GLB and their textures dropped (hair colour is set per character
in `hair.js`), so each mesh is a plain geometry GLB with one material slot.

Fit, orientation and colour are applied at runtime by `applyHair(head, styleId, seed)` in
`hair.js`; the mesh files themselves are untouched.

## Quaternius - Universal Base Characters (CC0 1.0)

Source: https://quaternius.com/packs/universalbasecharacters.html
Mirror: https://quaternius.itch.io/universal-base-characters (Standard, free build, 16 Dec 2025)
Licence text shipped with the pack: CC0 1.0 Universal, https://creativecommons.org/publicdomain/zero/1.0/
Author: Quaternius (@Quaternius)

| file | original | notes |
| --- | --- | --- |
| quaternius_buzzed.glb | Hair_Buzzed.gltf | short crop |
| quaternius_buzzed_female.glb | Hair_BuzzedFemale.gltf | short crop, longer nape |
| quaternius_buns.glb | Hair_Buns.gltf | double buns |
| quaternius_long.glb | Hair_Long.gltf | long, falls over the shoulders |
| quaternius_simple_parted.glb | Hair_SimpleParted.gltf | side part |
| quaternius_beard.glb | Hair_Beard.gltf | face piece, not a hairstyle |
| quaternius_eyebrows_regular.glb | Eyebrows_Regular.gltf | brows |
| quaternius_eyebrows_female.glb | Eyebrows_Female.gltf | brows, finer |

The free Standard build of this pack ships exactly these five hairstyles, one beard and two
sets of brows. The pack's 20-style library and its six base bodies are in the paid Source
build ($19.99 or more, same CC0 licence) and are not included here.

## Quaternius - Modular Character Outfits, Fantasy (CC0 1.0)

Source: https://quaternius.com/packs/modularcharacteroutfitsfantasy.html
Mirror: https://quaternius.itch.io/modular-character-outfits-fantasy
Licence: CC0 1.0 Universal, https://creativecommons.org/publicdomain/zero/1.0/
Author: Quaternius (@Quaternius)

| file | original | notes |
| --- | --- | --- |
| quaternius_ranger_hood.glb | Male_Ranger_Head_Hood.gltf | head covering; armature baked out so it is a static mesh |

## Micket - hair styles for male and female models (CC0 1.0)

Each file is its own OpenGameArt submission, licence CC0 shown on the submission page.
Author: Micket

| file | source | notes |
| --- | --- | --- |
| micket_ponytail.glb | https://opengameart.org/content/ponytail-hair-style-for-female-model | ponytail |
| micket_short_punk.glb | https://opengameart.org/content/short-punk-hair-style-for-female-model | short punk crop |
| micket_upcomb.glb | https://opengameart.org/content/upcomb-hair-style-for-male-model | combed up |
| micket_side_parting.glb | https://opengameart.org/content/side-parting-hairstyle-for-male-model | side parting |
| micket_long_flat.glb | https://opengameart.org/content/long-hairstyle-for-male-model | long and flat |

Originals are .blend; converted with Blender 4.2.9 (`glTF` export, no textures, flat hair material).

## tiko479 - Toon/Low Poly Dread Ponytail (CC0 1.0)

Source: https://opengameart.org/content/toonlow-poly-dread-ponytail
Author: tiko479
Licence: CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/

| file | original | notes |
| --- | --- | --- |
| tiko_dread_ponytail.glb | Toon Dread Ponytail.fbx | decimated to 6000 tris, textures dropped |

## Rejected, and why

- Poly Pizza (https://poly.pizza/search/hair): searching hair, hairstyle, haircut, bob,
  ponytail, braid, buns, afro, curly, fringe, wig and pigtails returned combs, hair dryers,
  bread buns and horses. No hairstyle meshes exist there.
- Poly Pizza "Hat Stylised" (CC0) and "Sombrero" (CC0): both are flat brim discs with no
  crown, not hats.
- Poly Pizza "Beanie" and "Aussie Style" (CC-BY 3.0, J-Toastie): geometry does not survive
  fitting to the head; the beanie renders as a flat band, the bush hat as loose sticks.
- Paid hair packs on itch.io (lunie3d, ahmadmerheb, akonyah, danilgoe, elkine15, limitation,
  akochan-lu, chunkerbuns): $2.50 to $999, so out of scope.
- OpenGameArt "Witchy Messh": CC-BY-SA, which is a share-alike obligation, not a free licence.
