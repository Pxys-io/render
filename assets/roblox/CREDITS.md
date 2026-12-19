# Roblox catalog assets used by the avatar build

Every file in `assets/roblox/` was fetched from Roblox's public asset delivery endpoint by item ID.
Nothing here was downloaded from a third-party mirror. Each row records the item ID, the catalog name,
the creator Roblox reports for it, and the mesh/texture asset IDs the item points at, so any file can be
traced back to its source. Fetched 2026-12-19 by `tools/roblox_fetch.mjs`.

## Licence position (read this before publishing)

These are Roblox catalog assets, not open-licence art. Roblox's Terms of Use let you wear catalog items
inside Roblox; they do not grant a licence to redistribute the meshes or textures. This repository is
public, so vendoring these files publishes Roblox-owned and user-generated content. Treat `assets/roblox/`
as study material that must be removed (or the repo made private) before this is shared or shipped.
Items authored by "Roblox" are Roblox Corporation's; the rest are UGC by the named creator.

| item ID | type | name | creator | created | mesh asset | texture asset |
| --- | --- | --- | --- | --- | --- | --- |
| 18151826 | Face | :] | Roblox | 2009-11-16 |  | 18151722 |
| 7074786 | Face | Check It | Roblox | 2009-01-14 |  | 7074780 |
| 7074764 | Face | Chill | Roblox | 2009-01-14 |  | 7074749 |
| 20418658 | Face | Err... | Roblox | 2010-01-09 |  | 20418518 |
| 12145366 | Face | Freckles | Roblox | 2009-06-22 |  | 12145059 |
| 7074729 | Face | Glee | Roblox | 2009-01-14 |  | 7074712 |
| 7699174 | Face | Silly Fun | Roblox | 2009-02-06 |  | 7699086 |
| 144075659 | Face | Smile | Roblox | 2014-01-27 |  | 144080495 |
| 209994875 | Face | Smiling Girl | Roblox | 2015-01-30 |  | 209713952 |
| 25166274 | Face | Squiggle Mouth | Roblox | 2010-04-07 |  | 25165947 |
| 616380929 | Face | The Winning Smile | Roblox | 2017-01-17 |  | 616395480 |
| 16630147 | Hair | Beautiful Hair for Beautiful People | Roblox | 2009-10-06 | 16627529 | 16627494 |
| 2956239660 | Hair | Belle Of Belfast Long Red Hair | Roblox | 2019-03-13 | 2907183829 | 2907184367 |
| 376527350 | Hair | Black Ponytail | Roblox | 2016-03-02 | 319344974 | 376188601 |
| 376524487 | Hair | Blonde Spiked Hair | Roblox | 2016-03-02 | 319337852 | 376189070 |
| 376548738 | Hair | Brown Charmer Hair | Roblox | 2016-03-03 | 74878559 | 382682502 |
| 13745548 | Hair | Cinnamon Hair | Roblox | 2009-07-29 | 13070796 | 13694600 |
| 553722174 | Hair | Crimson Shaggy 2.0 | Roblox | 2016-11-22 | 417376490 | 553920683 |
| 417457461 | Hat | ROBLOX 'R' Baseball Cap | Roblox | 2016-05-21 | 417373422 | 417371021 |
| 607702162 | Hat | Roblox Baseball Cap | Roblox | 2017-01-10 | 71483350 | 607698990 |
| 376526888 | Hair | Straight Blonde Hair | Roblox | 2016-03-02 | 319354652 | 376186990 |
| 451221329 | Hair | True Blue Hair | Roblox | 2016-07-08 | 188004660 | 451217406 |
| 398634487 | Classic Pants | Beautiful You Jeans | Roblox | 2016-04-14 |  | 398634485 |
| 398633812 | Classic Pants | Black Jeans with White Shoes | Roblox | 2016-04-14 |  | 398633811 |
| 144076760 | Classic Pants | Dark Green Jeans | Roblox | 2014-01-27 |  | 144076759 |
| 398635338 | Classic Pants | Ripped Skater Pants | Roblox | 2016-04-14 |  | 398635336 |
| 398635081 | Classic Shirt | Blue Plaid Shirt  | Roblox | 2016-04-14 |  | 398635080 |
| 144076358 | Classic Shirt | Blue and Black Motorcycle Shirt | Roblox | 2014-01-27 |  | 144076357 |
| 398633584 | Classic Shirt | Denim Jacket with White Hoodie | Roblox | 2016-04-14 |  | 398633582 |
| 382538059 | Classic Shirt | Green Jersey | Roblox | 2016-03-15 |  | 382538058 |
| 144076436 | Classic Shirt | Grey Striped Shirt with Denim Jacket | Roblox | 2014-01-27 |  | 144076435 |
| 382538295 | Classic Shirt | Guitar Tee with Black Jacket | Roblox | 2016-03-15 |  | 382538294 |
| 398634295 | Classic Shirt | Pastel Starburst Top with Gray Jacket | Roblox | 2016-04-14 |  | 398634294 |
| 607785314 | Classic Shirt | ROBLOX Jacket | Roblox | 2017-01-10 |  | 607785311 |
| 382537702 | Classic Shirt | Teal Shirt | Roblox | 2016-03-15 |  | 382537700 |

## Pipeline

* `tools/roblox_fetch.mjs` - item ID -> model XML -> mesh asset + texture asset, cached by asset ID in
  `assets/roblox/cache/`, 220 ms between requests.
* `tools/roblox_mesh.mjs` - parses Roblox mesh v2.00 (binary) and v1.00 (text) and writes a GLB with the
  texture embedded.
* `tools/roblox_build_meshes.mjs` - converts every cached mesh and copies every texture into `assets/roblox/`.
* `roblox_avatar.js` - assembles an avatar: Classic Mannequin body, classic Shirt/Pants textures mapped
  through the 585x559 clothing template, a Face decal on the head front, and catalog hair welded at the
  head's hat attachment.
* `roblox_cast.js` - the twenty-avatar cast.

## Body

`assets/roblox/body/mannequin.glb` and `mannequin_cloth.glb` are built from Roblox's Classic Mannequin,
published for developers on Roblox's creator docs CDN. The second file has its UVs remapped into the
classic clothing template (torso faces split 96/32 between UpperTorso and LowerTorso, arm and leg faces
split 64/48/16 across upper limb, lower limb and hand/foot).
