# Pip and Meadow Rise

[Eight-page review book](Starstep.pdf) · [Capture report](report.json) · [Corrected specimen](../art-02/README.md) · [Production contract](../../STARSTEP-Art-Production-Contract-v0.4.md)

**Historical comparison.** The owner accepted the subsequent [Pip revision](../pip-craft/README.md) as the ART-01 reference on December 12, 2026. The [Meadow Rise study](../meadow-pass/README.md) uses that model and preserves this book’s materials as a control.

## What to review

| Pages | Study | Look for |
|---|---|---|
| 1–2 | ART/PIP-V01 | The same neutral body at 24 angles, 15° apart. The interactive copy lets you turn it. Four expressions and six bright/dark tests come from the existing corrected specimen. At 48 px the cuffs still separate the boots from the coat, while the soles lose contrast against dark ground. |
| 3–4 | ART/MR-V02, ART/MR-V03 and ART/SK-V04 | Read the pale sod edge against the soil and the flush timber pegs against the planks. The G1 study uses a solid leaf-and-terrace sign so the wall looks closed. Only the Meadow destination was studied. |
| 5–6 | ART/MR-V01 | Follow the coins to the first terrace. A nearby coin overlaps the pom. At 390 × 844 the first critter's center projects to x = 386.7, leaving part of it off screen. The portrait and landscape studies omit the HUD and controls. |
| 7–8 | ART/MR-V08 | Check the two-unit gap and the landing edge. The retained launch stripe at Z = 9.84 sits 0.06 units past the deck. The three poses are fixed. A player still needs to check whether the stripe suggests extra footing. |

## What the captures establish

- The [OBJ](../art-02/source/pip-specimen.obj) and [GLB](../art-02/export/pip-specimen.glb) match the previous handoff. Reimport checks cover 47 groups and 3,358 correctly oriented triangles across all expressions. The neutral view has 2,702 triangles. The proxy uses the [canonical palette](../../pip-v0.3/data/pip-palette.json) and has no rig, weights or clips.
- Seven 512 × 512 sRGB studies cover grass, sod, soil, planks, end grain, limestone and the sign. The fixture checks all four top corners and outer bounds on 20 Meadow grass and timber solids and on Skykeep K00. The sand shelf retains its game mesh. The playable game, simulation and archived evidence are unchanged.
- The 1920 × 1080 entry starts at (0, 0.58, 18), yaw 0, pitch 0.32 rad, vertical FOV 52° and distance 5.7. The camera remains unobstructed at (0, 2.793029, 23.410642). The capture compares entry and Timber Trail camera poses and buffer sizes against the earlier records.
- Eleven pairs use identical views, light, geometry and paint. Only Pip and the study surfaces switch between A (toon) and B (matte). Each entry treatment submits 166 draws and 14,686 triangles at desktop size. The renderer reports zero remaining geometries and textures after each fixture is disposed.

This visual study on `7e0440c` used separate study sources. The report pins the checkout, capture inputs, browser, renderer settings, camera poses and 57 PNG hashes. SwiftShader and emulated mobile viewports establish visual comparisons only. See the subsequent [signed freeze](../../../verification/m2-graybox-freeze.md), [conditional D8 reference](../../stage7/owner-decisions.md#conditional-d8-acceptance) and [ART-02 review order](../../stage7/owner-decisions.md#art-02-review-order).

## Rebuild the review

Run from the repository root with Node 22, dependencies installed via `npm ci`, and Playwright Chromium available. To use a system Chromium, set `STARSTEP_CHROMIUM` to its executable path. The capture starts and stops a local Vite server. Use a fresh output folder each time.

```sh
study=docs/preproduction/specimens/field-study
out="artifacts/game-qa/field-$(date -u +%Y%m%dT%H%M%SZ)"
node "$study/capture.mjs" "$out" && node "$study/book.mjs" "$out"
```

Open `Starstep.html` in a browser for the turntable and the toon, matte, edge and grayscale controls. The book works offline without WebGL. `Starstep.pdf` prints the default views. The output folder also contains 24 turnaround PNGs, 22 paired captures, four collision overlays, seven paint maps and `report.json`. The book builder verifies the PNG hashes before embedding selected views. Browser and font versions can affect the pixels of a fresh render.
