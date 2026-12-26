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

This historical total covers the three December 12 opening assets. With the [approved yard](../skykeep-yard/README.md), the opening uses **499,286 bytes** of the **1,000,000 bytes** Henry authorized on December 26. Run `node scripts/skykeep/pack.mjs --check` for the current total. Register additional opening art in `src/game/art/skykeep-opening.ts` with `?url` or `?inline`. Both count toward this allowance. Measure [compressed startup](../../verification/README.md#physical-hardware-and-budgets) separately, including code, fonts, Pip and shared assets.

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

Use the [integrated command reference](../../../scripts/README.md) for production preview and browser checks. From an isolated candidate run `npm run build` followed by `npm run play:game`. This checks the loaded campaign and actor, a walk to the Meadow gate, jumping, touch controls and rotation. Review the resulting screenshots. Preserve separate evidence for discovery, physical performance and visual acceptance.

## Horizon study

The December 13 sky comparison recorded the following historical sizes. The [Blender panorama source](../../../scripts/skykeep/horizon.py) remains available for authoring. The portable game and its selector are retired. Use the illustrated campaign for all gameplay.

| Sky | Additional file | Opening assets with this choice | Against the original 500,000 bytes |
| --- | --- | ---: | ---: |
| Islands | `horizon.webp` · 4096 × 2048 · 134,912 bytes | 625,986 | 125,986 over |
| Clouds | `clouds.webp` · 1024 × 512 · 8,102 bytes | 499,176 | 824 left |
| Original | Procedural · no panorama | 491,074 | 8,926 left |

Each row adds one choice to the three opening files above. These file sums were compared against the [provisional transfer allocation](../visual-bible-v0.3/data/transfer-budgets.proposed.json) for all unique Skykeep assets. The comparison HTML embeds both images. Measure actual first-load transfer, memory and device performance separately before considering a change to the [approved environment](../stage7/owner-decisions.md#asset-scope).
