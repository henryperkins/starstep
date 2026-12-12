# Skykeep arrival and gate study

December 12, 2026 · ART/SK-V01, V04 and V06 · Signed runtime `61adf95`

**The direction arrived 11 ticks after Pip passed the fountain.** In the signed `m2Entry` replay, the movement lesson occupied the HUD while Pip took the west path. A first-time player would have to choose that path before seeing the instruction on this route.

| Replay tick | Observation |
| --- | --- |
| 62–111 | Pip passed west of the K03 fountain, grounded on K00 throughout the overlap in Z. The minimum gap in X was 1.9704 world units between collision boxes. |
| 122 | “Meadow Rise · follow the path left of the fountain.” replaced the movement lesson. |
| 237 | The study captured the Meadow gate with and without temporary banner symbols at the same pose. |
| 255 | The prompt changed to “Enter Meadow Rise”. |
| 259 | Pip reached Meadow with zero crests. |

At 390 × 844 and 844 × 390, the harness sent the same normalized movement and interaction through the signed touch input bus. All 259 simulation snapshots in **each** orientation matched the keyboard replay. The HUD showed the stick and Enter control. These frozen software frames leave physical gestures, sustained performance and route discovery for device and player review.

## Gate symbols and a second save order

Three temporary 1.7 × 0.7 panels paired a leaf with Meadow Rise (0 crests), a ring with Ring Isles (1) and stairs with Ember Stair (3). The panels sat on the existing banners and added no collision. The study reviewer found the Meadow symbol clearer up close, but the lettering small at the return point and the duplicate labels distracting. The center and east gates still need close approaches and a three-crest unlock check.

The [seal study](README.md#what-the-player-sees) saved Courtyard first and then denied Lookout. This run saved **Lookout** first and denied **Courtyard**. At the matched return pose on tick 420 the beacon stayed lit. The journal marked Lookout saved and Courtyard pending, and the warning offered Retry save. Only Lookout survived reload. The [portrait HUD and brass waiver](followup/README.md) applies solely to those two proposals.

## Verify the archived run

Use the Stage 7 QA supplement for run `2026-12-12T11-25-44.749Z`. Its `manifest.json` has SHA-256 `71a9e29ccd620f03970044b746811776784e7f46de8af51b06ae6d0a827d8374`. The earlier exploratory run `2026-12-12T11-24-29.508Z` displayed keyboard hints at phone sizes.

1. Prepare clean Windows checkouts of `c65aa283998f443937c61a754c0e6b4c2b61e35b` and signed `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`. Use Git's Windows line endings (`core.autocrlf=true`) and run `npm ci` in each. The verifier hashes raw checkout bytes.
2. From the supplement’s `files/` directory copy `scripts/stage7/skykeep/`, `docs/verification/stage7/skykeep/` and the selected directory under `artifacts/game-qa/stage7/skykeep/` to the preparation checkout at the same relative paths. Preserve all bytes. The archived viewer is `docs/verification/stage7/skykeep/index.html`.
3. From the preparation checkout, set `$signed` to the signed checkout path and run the following command. Expect 49 verified images, four matched return poses and three pixel comparisons.

```powershell
$run = 'artifacts/game-qa/stage7/skykeep/2026-12-12T11-25-44.749Z'
node scripts/stage7/skykeep/check.mjs $run $signed
```

For a fresh run, use the locked Playwright Chromium build and run `node scripts/stage7/skykeep/capture.mjs $signed`. Pass its new timestamped directory to the verifier in place of `$run`. The original used Chromium 156.0.8078.4 with SwiftShader and Three r187.
