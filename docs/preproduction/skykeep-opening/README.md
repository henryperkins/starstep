# Skykeep opening study

**Playable candidate, December 12, 2026.** From the spawn, follow the copper and green leaf inlays left around the spring. Continue to Meadow Rise and use G or the touch prompt. Watch for the gate becoming visible during the turn. The first decision comes before its label is visible on a narrow phone.

The goal is a warm illustrated courtyard, with Pip silhouetted against nested shapes in stone, grass and water. Keep the entire K03 top traversable, including its visually inset pool. The signed light rig stays in place. The [Smart Follow trial](../../verification/smart-follow.md) changes the camera while leaving the signed baseline intact. The [keyframe](../visual-bible-v0.3/boards/skykeep-keyframe.jpg) sets the standard of craft. Its raised center fountain and open passages would conflict with gameplay here.

## Source and export

- [Greensward](greensward.png) and [stonework](stonework.png) are original 1,254 × 1,254 illustrations produced with the built-in image generator. [Prompts](prompts.json) record the requests. The ground combines repeated brushwork at 190 texels per unit with a separate world-space layer for wear, dappled light and plant contact. Cut stones sample individual blocks from the masonry. The WebP exports are 1,254 × 1,254 and 864 × 864.
- [Basin authoring](../../../scripts/skykeep/basin.py) builds three painted meshes in Blender. The stone coping, west-pointing gold sprig and enamel panels share one top-center datum at (0, 1, 10). In Three.js the inset water and reflected ripples move independently. Reduced motion freezes them. The [export check](../../../scripts/skykeep/pack.mjs) compares the original triangles and paint to the decoded Meshopt output. The Khronos validator alone cannot decode this extension.
- [Runtime files](../../../src/game/art/) keep the garden, gate artwork, terrain, water and loader separate from collision, unlocks, reward progression and saves. The existing courtyard support stays available during loading or a missing asset. The canvas reports its current Skykeep state as loading, illustrated or fallback.
- [Playable inventory](../../../scripts/stage7-assets/playable-art.json) records SHA-256 hashes for the working candidate. Review the affected entries after any change. Compute hashes over LF-normalized UTF-8 for text and exact bytes for WebP and GLB. Keep the historical renderer pins unchanged.

| File | Export bytes |
| --- | ---: |
| basin.glb | 192,528 |
| greensward.webp | 224,430 |
| stonework.webp | 74,116 |
| Total | 491,074 |

This total covers the three static opening assets only. JavaScript, GPU memory, fonts, Pip and shared assets have separate costs.

## Reproduce

Use Node 22 with the project, Chromium and [art tools](../art-toolchain.md) installed. Rebuild the mesh with Blender 5.3 (tested on 5.3.1) and glTF Transform CLI 4.5.1. Blender 4.5.17 LTS remains available to reproduce the older basin export. If the CLI is outside PATH, set GLTF_TRANSFORM_CLI to the absolute path of its package.json. Run from the repository root.

~~~sh
blender --background --factory-startup --python-exit-code 1 --python scripts/skykeep/basin.py
node scripts/skykeep/pack.mjs
node scripts/skykeep/textures.mjs
~~~

To verify existing exports, the following checks work without the authoring tools.

~~~sh
node scripts/skykeep/pack.mjs --check
node --test scripts/skykeep/pack.test.mjs scripts/stage7-assets/catalog.test.mjs
npm run test:game
npm run asset:check
node scripts/stage7-assets/inventory.mjs --gate
~~~

With the project development server running, capture the title, spawn and west route at ticks 55, 90 and 237 in four viewports. The JSON retains camera matrices and reference coordinates for the Blender layout. The browser test checks movement, animation, seal states, interruptions during download, a corrupt model and repeated course transitions.

~~~sh
node scripts/skykeep/views.mjs
node scripts/playable-art.e2e.mjs http://127.0.0.1:8080 artifacts/game-qa/skykeep/screenshots/fixture
~~~

Run a fresh local production build before generating the single-file review copy. This uses the same game route with in-memory navigation and embeds the models and artwork. The existing web fonts and platform branding use their normal web addresses. Saves belong to the browser and location where the game runs.

~~~sh
npm run typecheck
npm run build
node scripts/skykeep/portable.mjs
node scripts/skykeep/play.mjs
~~~

Local outputs go to **artifacts/game-qa/skykeep**. The play check uses normal key events and reads the player's position to follow the western route. The scripted checks leave the quality judgment, unprompted route discovery, sustained physical-device performance and final material selection open. This section does not close overall M2 acceptance.

## Horizon study

**Optional comparison · December 13, 2026.** The regular game keeps the [procedural sky, lighting and fog](../stage7/README.md#five-approved-bindings-outside-the-57). [Blender 5.3 EEVEE](../../../scripts/skykeep/horizon.py) renders an equirectangular panorama from an editable scene. The [review copy](../../../scripts/skykeep/horizon-review.mjs) places it on the Three.js sky dome in Skykeep. Keep this experiment separate from the Meadow reference and the controlled toon versus matte trial.

From the repository root, generate both skies and the single-file comparison. The full render writes `Skykeep.blend` and both WebPs in `artifacts/game-qa/skykeep/horizon/`. Save hand edits elsewhere before rebuilding.

~~~sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/skykeep/horizon.py
npm run build
node scripts/skykeep/portable.mjs --horizon
~~~

Open `artifacts/game-qa/skykeep/horizon/Skykeep-Horizon.html`, start playing in Skykeep and press **H** or tap the sky name to cycle through **Islands → Clouds → Original**. Compare the same view at spawn and on the west turn. Watch Pip’s outline, the leaf inlays and gate signs as the camera turns. Distant islands should read as scenery and leave the next landing unmistakable.

| Sky | Additional file | Opening assets with this choice | Against 500,000 bytes |
| --- | --- | ---: | ---: |
| Islands | `horizon.webp` · 4096 × 2048 · 134,912 bytes | 625,986 | 125,986 over |
| Clouds | `clouds.webp` · 1024 × 512 · 8,102 bytes | 499,176 | 824 left |
| Original | Procedural · no panorama | 491,074 | 8,926 left |

Each row adds one choice to the three opening files above. These file sums screen against the [provisional transfer allocation](../visual-bible-v0.3/data/transfer-budgets.proposed.json) for all unique Skykeep assets. The comparison HTML embeds both images. Measure actual first-load transfer, memory and device performance separately before considering a change to the [approved environment](../stage7/owner-decisions.md#asset-scope).
