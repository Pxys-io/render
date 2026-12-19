#!/usr/bin/env bash
# Concatenate the scene sources into scene.js, in load order.
# Run from anywhere: paths are resolved from this script's own location, so a clone on someone
# else's machine builds the same file.
set -euo pipefail
cd "$(dirname "$0")"
cat src_qh/01_core.js src_qh/02_world.js src_qh/02b_world2.js src_qh/03_interiors.js \
    src_qh/03b_sets.js src_qh/04_cast.js src_qh/04b_cast.js src_qh/05_shots_a.js \
    src_qh/06_shots_b.js src_qh/08_post.js src_qh/07_boot.js > scene.js
echo "scene.js built: $(wc -c < scene.js) bytes"
