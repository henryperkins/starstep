# Meadow Rise • Surface and framing review

[Six-page book](Meadow.pdf) · [Measurements and file hashes](report.json) · [Accepted Pip](../pip-craft/README.md) · [Production contract](../../STARSTEP-Art-Production-Contract-v0.4.md)

**December 12, 2026 · Historical comparison.** The study used provisional toon A. Page 3 shows the played arrival and first critter. Page 4 compares coin treatments. The [subsequent owner decision](../../stage7/owner-decisions.md#meadow-rise-presentation) selects the 0.58-unit post and stamped ordinary gold. These captures used a detached scene.

## What changed

| Page | Study | Design and evidence |
|---|---|---|
| 1 | ART/MR-V01 | The accepted static Pip follows the game position and heading. The offline book can switch between toon, matte, HUD, the exact rest pose, the coin trial and grayscale. |
| 2 | ART/MR-V02, ART/MR-V03, ART/SK-V04 | The control uses the [earlier field study](../field-study/README.md) paint with the same accepted Pip. Wider patches, rotated UVs, irregular tuft spacing and gentle color variation break up the grass. Four flush boards on M07 have knots, recessed pins and end grain. Warm, flecked limestone surrounds G1’s closed Meadow sign. The leaf tablet, sod edge and soil keep their earlier paint. |
| 3 | ART/MR-V01 | Compare the fixed pose, the real input sequence with HUD and the moving patrol. The interactive page also steps through the first second after touchdown. |
| 4 | ART/MR-V01 | The marker cap overlaps the first pickup. The second image lowers the post from 0.96 to 0.58. The third also adds a rim and inset to the coin. The trial keeps the reward ring, post anchor, pickup size and placement. Both changes are restored before the next tick. |
| 5–6 | ART/MR-V08 | The approach, takeoff, flight, contact, braking and missed jump use recorded inputs. The touch view shows the actual overlay on the corresponding frame. The separate geometry case is GEOM/MR-V06. |

## Framing decision

- The fixed entry at (0, 0.58, 18) uses yaw 0, rest pitch 0.32 rad and vertical FOV 52°. The unobstructed camera sits at (0, 2.793029, 23.410642), distance 5.7. The initial enemy mesh reaches x = 409.4 on a 390 px wide view.
- The recorded gate crossing enters Meadow on tick 259 and lands on tick 275. At tick 305, eye height is 2.808785 as the camera settles. The critter spans x = 248.1–292.6 in portrait. The arrival banner covers part of the upper coin trail. The first terrace edge and crest are visible.
- The critter fits for 180 of the 375 stationary portrait samples from ticks 275–649. It first crosses the border at tick 352 and fits again at 547. It fits throughout in both wide views. Entry timing changes the result. Keep the camera and patrol unchanged and preserve both captures for review.
- In portrait, the gap between the coin and Pip’s projected bounds goes from +28.7 px at touchdown to −7.6 px after half a second. Their vertical ranges overlap on 357 samples. These bounds alone cannot measure how many pixels are hidden. The shorter post exposes the coin, and the rim separates it from the ring. Pip’s pom can still meet the coin. The forward input sequence collects the first two coins at ticks 319 and 347.

## Timber Trail

The [replay harness](trails.mjs) starts each route at the title with an empty disposable save and calls the repository’s input replay. No checkpoint injection. The static reference omits procedural pose deformation.

| Tick | Observation |
|---|---|
| 566, 585 | First MP03 contact and last grounded step. The launch stripe center at Z = 9.84 is 0.06 beyond support. Check for a false footing cue in human play. |
| 586, 596 | Long jump across the two-unit gap and airborne sightline. |
| 604, 606 | First MP04 contact at (16.001, 2.83, 7.147), then the Timber Trail crest. The replay retains `meadow-mastery` after Continue. |
| 629 | With movement released, Pip stops at Z = 5.0545. Clearance to the far edge is 5.0545 − 0.32 − 2.9 = **1.8345 units**. |
| 614 on the miss route | A normal jump tap at tick 586 drops Pip onto MP00 at Z = 8.221. He receives no crest. |

## Capture checks and limits

Study files are separate additions to game revision `7e0440cf85cf88cc1172bd267b23254614b42932`. The report records source hashes, the accepted GLB digest, Chromium 156.0.8078.79, Three r187, camera poses, replay traces, per-frame submission counts and hashes for 79 PNGs. The A/B views share the hero mesh, painted maps, geometry, lights and camera. Only the study materials and Pip switch to matte. The prior surface control is a separate comparison.

| Tick 305 | Drawing buffer | Shadow map | Calls per treatment | Triangles per treatment |
|---|---|---|---:|---:|
| Desktop 1920 × 1080 | 1920 × 1080 | 2048² | 98 | 30,162 |
| Portrait 390 × 844 | 526 × 1139 | 1024² | 68 | 28,214 |
| Landscape 844 × 390 | 1139 × 526 | 1024² | 104 | 30,264 |

All 11 matched pairs have equal calls and triangle counts. The revised desktop rest view adds 128 terrain triangles over the control. The harness checks support on 20 Meadow solids and Skykeep K00, sole position for each shot and near-plane clearance on 3,943 camera samples. All four renderers report zero geometries and textures after disposal. The separate repository camera check passed 26 cases across 13 sightlines.

**Evidence limits.** SwiftShader and emulated touch displays support visual and correctness checks only. The [Stage 6 freeze](../../../verification/m2-graybox-freeze.md) and [R2 capture](../../../../scripts/stage7-review/README.md#reproduce-the-reference) followed this study. Use the [ART-02 review order](../../stage7/owner-decisions.md#art-02-review-order) for physical trials, material selection and visual acceptance. The [D8 condition](../../stage7/owner-decisions.md#conditional-d8-acceptance) applies to the standalone R2 file. Production assets and import remain separate.

## Rebuild

From the repository root, use Node 22 with dependencies installed by `npm ci` and Playwright Chromium available. Optionally set `STARSTEP_CHROMIUM` to a system Chromium executable. Each capture uses a new output directory and stops its temporary Vite server on exit.

```sh
study=docs/preproduction/specimens/meadow-pass
out="artifacts/game-qa/meadow-$(date -u +%Y%m%dT%H%M%SZ)"
node "$study/capture.mjs" "$out" && node "$study/book.mjs" "$out"
```

Open `Meadow.html` offline without WebGL. The builder checks source and image hashes, interactive controls, responsive widths and print layout. The output also includes `Meadow.pdf`, 74 frames including 10 HUD views, five paint maps and `report.json`. Browser and font differences can change the pixels of a new run. Recheck observations whenever the camera, simulation, overlay or capture route changes.
