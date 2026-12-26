# Phase 1 graphics

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

Local verification on December 14–15, 2026, Central time. The original Phase 1 checks cover changes on top of `16db9b3b4e851f33ba0cd5485855831254ae93d4`, which includes the touch control update. The [December 15 follow-up](#december-15-review-follow-up) covers the three corrections made after review of `f746392`. The [signed graybox](m2-graybox-freeze.md) is still the movement and replay reference.

Phase 1 adds higher rendering resolution and sharper textures, stabilized shadows and revised lighting, surface contact shading, and Performance, Balanced and High presets. Balanced preserves the original limits and lighting for existing callers.

## Presets and defaults

- The regular game defaults to Balanced. `VITE_STARSTEP_GRAPHICS_DEFAULT=high` or `node scripts/skykeep/portable.mjs --graphics` makes High the default for the standalone preview build (`artifacts/game-qa/graphics-phase1/STARSTEP-Graphics.html`, ignored by Git).
- The saved preference uses the `starstep-graphics-v1` key with `{"v":1,"preset":"performance" | "balanced" | "high"}`. A damaged value requests the build default. A newer version is left untouched. Unavailable storage locks the choices and explains why. Selections apply on the next launch.
- A failed High boot can retry in Balanced for that session (`safeBoot`) without overwriting the saved choice. Limited devices report the fallback instead of promising “Next launch · High” forever.

## Rendering behavior

- High uses a soft 3840 × 2160 desktop budget, enables desktop antialiasing and requests up to 8× anisotropic filtering. The [resolver](../../src/game/graphics.ts) preserves Balanced detail where supported. At 2560 × 1440 CSS pixels and DPR 2 the unit test verifies a 4352 × 2448 buffer. Performance reduces pixels, shadow size and filtering.
- High snaps the shadow camera target to the light-space texel grid, adds a Meadow contact AO map through `uv1` channel 1, and deepens carved surface shading without extra draw calls. Resizing changes only the drawing-buffer ratio and limit reporting. The chosen materials and context stay for the run.
- Storage, fallback copy, resize reporting and the AO chart layout have unit coverage in `src/game/tests/runtime/graphics.test.ts`. The Graphics panel, persistence, denied storage and limited-device fallback have browser scenarios in `scripts/m2-ui-check.mjs`.

### Lighting reference

Record the [High recipe](../../src/game/render.ts) as a separate candidate. These values describe the current renderer. The [signed ART-02 comparison](../preproduction/stage7/art-02-review.md) and [approved M2-G02 binding](../preproduction/stage7/README.md#five-approved-bindings-outside-the-57) retain their original evidence and scope.

| Renderer setting | Performance and Balanced | High |
| --- | --- | --- |
| Sun color and intensity | `#fff6e4` at 2.35 | `#fff1d1` at 3.04 |
| Hemisphere sky and ground colors, intensity | `#d7f0ff` and `#8d6a42` at 1.15 | `#b3d7ff` and `#ad8691` at 0.86 |
| Toon gradient, nearest sampling | 8 levels, `originalRamp` | 16 levels, `detailedRamp` |
| Shadow stabilization and extra contact shading | Off | On |

## Original verification

- `npm test`: 896 passed (545 script, 59 library, 292 game tests).
- `npm run typecheck`, `npm run build`: passed.
- `npm run freeze:graybox`: unchanged; 4 courses and 14 legal replays. `npm run course:check`: passed.
- `npm run ui:m2`: development and production interface scenarios passed, including the Graphics preset, denied-storage and limited-device fallback cases.
- `node scripts/skykeep/portable.mjs --graphics`: rebuilt the standalone High preview.

The local evidence directory `artifacts/game-qa/graphics-phase1/` is ignored by Git. The full-run hashes in `verified-phase1.json` describe the initial Phase 1 candidate.

## December 15 review follow-up

Base `f7463928a2404a007ce16aaa46fb8b9bbf749231` plus the recovery, graphics display and gate material changes. The [playable-art manifest](../../scripts/stage7-assets/playable-art.json) changed for eight source inputs. The ordered digest of all 59 verified entries is `ac7b7c63a5c028391de9f4e799766212427a18fb767af721e26a87207f55f9ea`. This identifies the playable inputs separately from the historical art trials.

| Reproduction | Result with the correction |
| --- | --- |
| Deny a courtyard crest write and force a real WebGL context loss | The warning and unsaved count stay visible. Retry can fail and succeed while graphics are down. A successful retry persists across reload. Graphics restoration returns to Pause. |
| Interrupt a pending return or choose reload with an unsaved crest | Cancel keeps progress and the pending prompt. A successful retry clears the save warning without executing the return. Discard needs a second choice, with **Keep waiting** focused first. The portrait discard case preserved the prior roof crest byte for byte. |
| Retry a damaged or newer save during an interruption | Both protected values survived unchanged. The warning remained visible after the failed retry and restoration. |
| Damage the preference on a High-default build and cap the drawing buffer, or retry a failed boot | With a simulated 1200-pixel limit, the standalone build showed Balanced as active and selected. The damaged value stayed untouched until an explicit Performance choice, which applied after reload. The prior crest stayed saved. A valid stored High choice also survived the separate Balanced boot retry. |
| Earn the courtyard crest and compare the locked and newly opened gate textures | The actual map ID changed. Ring Isles retained 2× on Performance and 4× on Balanced. Ember Stair retained 8× on High. A simulated 1× device limit also held on High. The uncorrected gate reverted to 4×. |

### Timber Trail marker visibility

The [original study](../preproduction/stage7/meadow-routes.md#2-timber-trail) measured the successful jump and the miss with an earlier camera and artwork. The following intervals count consecutive ticks at 60 Hz with **zero changed marker pixels outside the HUD**. The current rows agreed across Performance, Balanced and High at desktop 1920 × 1080 (DPR 1) and emulated touch layouts 390 × 844 and 844 × 390 (DPR 3).

| Input and camera | Successful long jump | Short jump and miss |
| --- | --- | --- |
| Original study, historical evidence | 591–600, 167 ms | 596–612, 283 ms |
| Current illustrated game, original keyboard inputs | 591–600, 167 ms | 596–606, 183 ms |
| Current Free Camera, simulated gamepad or touch | 591–600, 167 ms | 596–606, 183 ms |
| Current Smart Follow, simulated gamepad or touch | No zero-pixel ticks | No zero-pixel ticks |

On the miss, the first returning Free Camera sample at 607 had as few as **13 pixels** outside the HUD. Smart Follow fell to **36 pixels** on the jump at 591 and **75** on the miss at 596. These minima occurred in landscape on Performance. The zero-pixel intervals also held before masking the HUD. In these runs the projected foot center stayed in frame and the eye-to-look distance stayed at 5.7 units, including 609–614. Projection and a few colored pixels cannot establish readability at play speed.

**Method.** Chromium 156 ran the illustrated world on a GTX 1070 using ANGLE D3D11, the craft model and the real HUD. The renderer's random function returned 0.5 as in the original study. The [original route](../../scripts/stage7-meadow/routes.mjs) branches after the first 585 inputs. The two current modes used the [camera campaign](../../src/game/camera-campaign.ts) approach with its prior crests. Subtracting 5899 from the campaign ticks aligns the long jump and short tap with the original timeline. A second simulation checked the original inputs through 629 and the campaign branches through 608. Both branches continued in Meadow to the stop at 629. Each success landed on MP04 at 604 and earned mastery. Each miss reached MP00 at 614 with full health and no mastery.

Across 54 runs, the [disc measurement](../../scripts/stage7-meadow/sightlines.mjs) sampled every tick from 585 through first contact. The test hid only the disc, then redrew it and checked for exact RGB restoration in the sampled rectangle. Each tick required two matching pixel counts and mask hashes. Of 2,710 comparisons, 10 failed exact restoration and were repeated on the frozen tick. All 1,350 samples produced two matching results. These are diagnostic renders with held frames. Keep them separate from the legal replay checks and physical playtests.

### Other checks on this candidate

- `npm test` passed all 897 tests (545 script, 59 library, 293 game). The build, lint, typecheck and development and production smoke checks passed on Windows. The smoke runner used native paths and waited for the illustrated scene on desktop and mobile. The bundler still warns about chunks over 500 kB.
- The [interface checks](../../scripts/m2-ui-check.mjs) passed all 36 development and 33 production-preview scenarios in accelerated Chromium. These include a queued Escape during interruption, the gamepad retry, touch confirmation, protected saves and a successful read after reload. The original runtime failed all three loss scenarios. The damaged High-default unit reproduction also failed before the change.
- The [illustrated asset check](../../scripts/playable-art.e2e.mjs) passed under software WebGL with 20 transitions, five remounts, an interrupted load, fallback Pip and separate failures of the basin, grass and stone assets. These are short lifecycle checks.
- The graybox freeze matched four courses and 14 legal replays. The course and asset contract checks passed. The M2 camera run covered four Smart Follow campaigns, 26 camera cases, 13 sightlines with zero violations and 64 HUD captures.
- All eight standard M1 browser checks passed under SwiftShader, including touch in both orientations and paused graphics recovery. Separate development and production-preview runs passed on desktop, portrait and landscape. The desktop runs checked movement. The M1 touch checks covered movement in the emulated phone layouts.

**Intermittent M1 touch check on accelerated Chromium.** With the [Skykeep D3D11 options](../../scripts/skykeep/review.mjs), the follow assertion failed on both the original `f746392` runtime and the corrected runtime. The [test](../../scripts/alpha-m1-checks.mjs) takes a screenshot while forward input is held and then starts its leftward run wherever Pip stops. From Z ≈ 11.046 the projected landmark moved only 1–3 CSS pixels against a threshold of more than 5. From Z ≈ 12.021 it moved over 21 pixels. A separate fixed-step probe from those positions matched on both revisions. Leaving the fountain interrupted grounded running for ten ticks, which resets [Smart Follow](../../src/game/camera-control.ts). The lawn run stayed grounded. Record the starting support when repeating this test. The camera, movement rules, geometry and assertion are unchanged.

The ignored local evidence directory `artifacts/game-qa/starstep-graphics-f746392-20261215-021403/` contains the run logs, the standalone High-default game, a per-tick `Timber-Trail.csv` and an interactive `Timber-Trail.html` comparison.

## Remaining limits

High has no adaptive frame-time step-down. Sustained performance and memory use on lower-end integrated GPUs, physical iOS Safari and Android Chrome remain open. Review both jumps in motion on those devices. The [graphics plan](../STARSTEP-Graphics-Update.md#boundaries-and-decisions) keeps ART-02A, ART-02B, D8, camera, geometry, visual acceptance and release decisions separate.
