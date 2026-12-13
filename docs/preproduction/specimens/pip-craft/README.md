# Pip, the woodland courier

[Review sheets](Pip.pdf) · [Static GLB](pip-craft.glb) · [Capture report](report.json) · [glTF validation](gltf-validation.json)

**ART-01 reference accepted by the owner on December 12, 2026.** The decision covers the revised sculpt in [Pip.pdf, pages 1–2](Pip.pdf), including its proportions, silhouette, costume, colors, four expression studies and tail attachment. The [previous corrected model](../art-02/README.md) remains comparison evidence. Both GLBs were loaded back into the same detached game renderer and captured at the same scale, pose and lighting. The old illustrated turnaround is **inspiration only / rejected costume details**.

![The previous specimen and revised sculpt at 45 degrees](Pip-comparison.png)

## Accepted reference files

| File | SHA-256 at acceptance |
|---|---|
| [Neutral reference model](pip-craft.glb) | `86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81` |
| [Review sheets](Pip.pdf) | `8b295508748fbe71baa3d1c8993086e6e903c072e8da7c6dd7bc2c07a9d72a1d` |
| [Source and capture record](report.json) | `d8763b2a25070abd71461d53d1e7ff60c402034d7d095733f184a1439929cebc` |

The review labels in the original sheets describe their status at capture. Page 3 remains a framing study. The owner decision establishes the visual reference only. Production sculpt, rig, skin, 18 clips and in-game import have separate gates.

## How the references shaped the model

| Project reference | Applied to this study |
|---|---|
| [Pip character package §01–03](../../pip-v0.3/Pip-Character-Package.md) and [expression board](../../pip-v0.3/boards/pip-expression-reference.jpg) | The cream muzzle grows out of the skull. Swept cheeks, cupped ears, curved eye inlays, brows and a small smile replace the earlier dot eyes and separate muzzle. The expression studies vary the face on the same body. |
| [Cloth detail](../../visual-bible-v0.3/boards/cloth-detail.jpg) and [character turnaround](../../pip-v0.3/boards/pip-concept-turnaround.jpg) | A raised ribbed brim, folded scarf with two short ends, stitched flared coat, shaped thumbs and separate boot soles give the costume a sense of construction. No pixels were lifted from the boards. |
| [Art production contract v0.4](../../STARSTEP-Art-Production-Contract-v0.4.md) and [palette](../../pip-v0.3/data/pip-palette.json) | Small ochre pom, one four-point compass, matching matte boots, no belt or bag. The tapered tail grows from the pelvis in teal, cream, teal and ochre. All paint starts from the specified sRGB swatches. |
| [Proportions](../../pip-v0.3/data/pip-proportion-targets.csv) and [craft sheets](../../asset-craft-sheets/STARSTEP-Asset-Craft-Sheets.md) | One mesh, one material and a shared atlas. Both soles contact Y = −0.58. The neutral bounds run from (−0.370, −0.580, −0.551) to (+0.370, +0.799, +0.357). The simulation box and camera are unchanged. |

## Reading the review sheets

1. Turn both models through the same 24 angles in the offline book. Compare the ear openings, cheek shape and the separation of scarf and tail from behind.
2. Check the neutral, focused, hurt and celebration faces on page 2. The GLB contains the neutral pose. The other expressions use the same generator and are separate studies.
3. On page 3, look for the ears and pale cuffs at 48, 72 and 96 px. The dark soles lose contrast on the dark field. A nearby coin overlaps the pom at the Meadow entrance. The capture used the study’s rest camera and an isolated scene.

The GLB contains 10,376 triangles, above the 8,000 target and below the 12,000 ceiling. It uses 333,756 bytes before skinning or animation. The 350,000-byte production limit leaves just 16,244 bytes. Retopology and compression need budgeting before rigging and the 18 clips. The [Khronos validator report](gltf-validation.json) records zero errors and warnings, with an informational note about the 896 × 896 JPEG embedded from the 1024 × 1024 source atlas. The game study uses the imported map with a white tint and the game's toon ramp. The GLB itself has a matte material.

The [playable candidate](../../../../src/game/art/pip.ts) now uses this static model with procedural motion. Keep the accepted original intact. Use the same reference for the paired hardware trial and follow the [ART-02 review order](../../stage7/owner-decisions.md#art-02-review-order). The [conditional Meadow R2 decision](../../stage7/owner-decisions.md#conditional-d8-acceptance) applies to a separate signed capture.

## Rebuild from the repository root

Use Node 22 with the locked dependencies installed and Playwright Chromium available. Set `STARSTEP_CHROMIUM` to use a system Chromium. The capture runs its own temporary Vite server and requires a fresh output directory.

```sh
study=docs/preproduction/specimens/pip-craft
out="artifacts/game-qa/courier-$(date -u +%Y%m%dT%H%M%SZ)"
node "$study/capture.mjs" "$out" && node "$study/book.mjs" "$out"
```

The capture verifies buffer equality after glTF reimport, triangle area, decorative clearance, sole contact, projected scale, entry camera and renderer disposal. It records hashes for the sources and 60 outputs. The book builder checks the hashes and exercises all 24 positions, four view buttons and responsive layouts before printing. Open `Pip.html` offline without WebGL.

For a separate studio portrait, use [Blender 5.3](../../art-toolchain.md#check-the-installation-with-pip) to light the same GLB with softboxes. The portrait uses a different camera and light setup from the game evidence.

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P "$study/portrait.py" -- "$out"
```
