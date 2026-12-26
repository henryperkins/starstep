# Skykeep playtest · December 13, 2026

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

**Keep Smart Follow as the default and Free Camera as the manual option.** Smart turns toward the next stretch of the western path. Free keeps the courtyard wall and destinations in view while Pip moves sideways. Both made the Lookout climb without a forced change of heading. The change from this playtest is to release a camera drag on resize.

Codex tested the integrated branch at `a8977863847e56386356678441b636e6de7f1b22` and the fix at `4f8c2257f94015fb8b2d334b8d69737b1f270d49`. The build uses provisional toon A. These are scripted runs and visual inspection with disposable saves. Human comfort, physical touch reach, a physical gamepad and the [camera and control decisions](../preproduction/stage7/camera-controls-review.md) remain open.

## Rotation regression

Start in portrait at 390 × 844. Hold forward on the stick with one finger, put a second finger on the playfield, rotate to 844 × 390 and let Pip stop. Move the second finger from x = 220 to 620 without lifting it. Measure the projected x position of a point one world unit ahead along negative Z. Then lift and drag again.

- **Before** · The stick reset but the canvas still owned the old drag. The point moved **69.38 CSS px** in Chromium on Linux with software WebGL.
- **Fix** · [Game](../../src/game/game.ts) now cancels the drag, discards queued look deltas and releases canvas capture when the viewport changes. Keyboard and gamepad movement stay active. Movement tuning, the lens, course geometry and save format are unchanged.
- **After** · The [two-finger test](../../scripts/m2-ui-check.mjs) passed on Windows Chromium. The old drag moved the projection less than one pixel, the stick stayed released, and a fresh drag moved the projection more than five pixels. The production case checks capture, release, movement and pause/resume without exposing the development projection hook.

## Play and visibility

| Test | Result |
| --- | --- |
| Follow and Free | Four [browser campaigns](../../scripts/smart-follow-check.mjs) at 1280 × 800 and 390 × 844 covered 5,891 playing frames each. Each collected all 11 crests across four courses. All 71 sampled silhouettes exceeded 90% visibility. The minimum was 93.1%. The two modes sampled different frames. |
| Jumping and landings | The [flight tests](../../src/game/camera-campaign.test.ts) checked 50 changes of support on the stick path and 51 on the keyboard path per mode and viewport. The last six ticks require the touchdown point in frame. The [portrait midair drag exception](smart-follow.md) allows a nearby visible patch earlier in flight. It remains a case for human review. |
| Touch | Both portrait Lookout runs used the onscreen controls, earned the saved crest and passed replay checks. The portable run jumped, landed and rotated in both directions. The original integrated build also passed all eight M1 checks, including two-finger movement, jumping, touch cancellation, orbit, simulated controller, context restoration and background audio. |
| Sightlines and HUD | All 26 cases across 13 sightlines passed. The 64 captures had no reported HUD issues. In the sampled Timber Trail approach the disc and boots cleared the controls. The close MP00B view shows less of the boots. The Meadow destination starts outside the portrait view, with the west arrowhead visible. |
| Skykeep | The [review scenes](../../scripts/skykeep/review-scenes.mjs) covered five areas at 1280 × 800, 390 × 844 and 844 × 390. All 370 color/grayscale pairs matched their recorded hashes. The return fixtures covered empty, pending, durable, denied, retry and reload states. These held views supplement the normal route below. |
| Normal route | The [portable run](../../scripts/skykeep/play.mjs) used keyboard events to pass the spring, enter Meadow, return, collect the courtyard crest and reload through Continue. Only `keep-courtyard` was present in the durable list. |
| Loading and recovery | The [opening tests](../../scripts/skykeep/opening.test.mjs) exercised the integrated loader under missing surfaces, unavailable canvas contexts, attachment failures and late completion. The [browser lifecycle check](../../scripts/playable-art.e2e.mjs) passed 20 transitions, five remounts and interruption and fallback checks for the basin, greensward and stonework. Each tested recovery had one live basin and zero stale roots. The [earlier failures](art-02-reconciliation.md#installation-faults) describe the earlier revision. |

## Verification and limits

- An isolated Linux checkout of `4f8c225` with Node 22.23.2 passed the build, typecheck, lint, course and asset checks and 851 tests (545 script, 59 library, 247 game). The graybox comparison found four unchanged courses and 14 unchanged legal replay records. The 71 focused camera and controls tests are part of the game suite.
- On Windows, Node 24.15.0 and Playwright 1.64.0 ran the development UI, camera and lifecycle suites with the project's [Chromium GPU options](../../scripts/skykeep/review.mjs). The Skykeep review reported Chromium 156.0.8078.4 and a GTX 1070 through ANGLE D3D11. All 46 files served for that review matched the [playable inventory](../../scripts/stage7-assets/playable-art.json). Its ordered entry digest was `1f9c59d03de211f88b6ead6a8dce0fec91dfcb6dbc306d22d1060eeb3684907c`.
- The first Linux camera HUD run timed out on Continue after completing the route checks. A focused retest of rotation timed out on Start. Neither timeout is counted as a pass. The complete Windows camera rerun passed. The first successful Windows UI run omitted the SHA. The rerun on `4f8c225` passed 23 development scenarios. All 21 Linux production-preview scenarios passed on that revision, including rotation.
- The standard desktop and mobile smoke checks on development and local production preview reported no console errors, page errors, horizontal overflow, branding warnings or baseline divergence. Some one-second captures still showed the opening screen. A second pass waited for the illustrated courtyard and Pip model. Both were visible at both sizes on each server, with no baseline divergence.
- [ART-02](../preproduction/stage7/art-02-review.md) records the material comparison separately. The portable copy is a local review build. Its inline assets and timing cannot establish production transfer or phone performance.

## Local evidence

The run folder is `playtest-a897786-20261213-175112`. Browser evidence is under the local screenshots directory. The portable file and logs are under `artifacts/game-qa/` in the run folder. Open `Review.html` in the screenshots folder for the paired views. These files stay local.

| File | SHA-256 |
| --- | --- |
| `STARSTEP-Skykeep.html` | `0213cda007c98b36cd4361fd91bd9d10795c5dc468bc92c6d7d3da77f3d76e3e` |
| `skykeep/review.json` | `76c8443b8f156b0714d8602c2d672e64454d091234a6c9a22de9606ae9061f4b` |
| `camera-final/smart-follow.json` | `b8247fada6bbd07c8f16ca6d577a4e174b98e9d4861f6fe8ac328163737f426f` |
| `camera-final/summary.json` | `73b827f8f0e6360681f27e3cd583385eafaaf2992bbab163a75f4f9d5a45e350` |
| `camera-final/m2-camera-hud.json` | `88c16d062dcbe3fd17cbaac5f35916b71511b9a67519cda3cf81318805f70177` |
| `lifecycle/lifecycle.json` | `d69d014a310808668e3e572885cd1681a4c085f69830a65b97a62fb8eed1eaa1` |
| `m1/m1-browser-summary.json` | `759621771b269d91aa9db08a91d300be6d6246996a4fe4b140311700b1f2a11b` |
| `rotation-before/m2-ui-summary.json` | `ada301dca5d11eb666e9fa6b69e6be32f7c97c43ef227f575900b73bb8ccc336` |
| `ui-final/m2-ui-summary.json` | `1ac66289ece2ed7e38a4cf019b4522a4e825549b069041dc0c8da3f19a6a4765` |
| `ui-built/m2-ui-summary.json` | `bbee06339d6f62837b4861a605467672712661c5183539930182648aa905093a` |
| `render/settled-dev.json` | `b7193a139e7b17e9d65b0659aabc78bfa4163dec3b4e8b9e118aa00714b41ca8` |
| `render/settled-built.json` | `fdd1fd07ebf3bfabc384ba3ed2127d104b0f26a46dff7608a7e8fc9029fb304f` |
| `Review.html` | `c7a41c7d7ff563f11ba85c8a167780a0497d807760ecd6c7c6f350a28bfa7e67` |
