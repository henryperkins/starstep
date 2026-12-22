# Verification records

[Project guide](../README.md) · [Local playtesting](../../README.md#local-playtesting) · [Focused checks](../../scripts/README.md)

## Finding the evidence

| Question | Records |
| --- | --- |
| What does the local M3 entry include? | [D17 campaign integration](m3-campaign-integration.md) and [D15–D16 Crown, Sunwing and restoration](m3-skykeep-delta.md) |
| Which alpha did the owner accept? | [M0 and M1 ledger](roadmap-status.md), [device matrix](m1-device-matrix.md) and [human test kit](m1-human-test-kit.md) |
| What changed in the M2 graybox? | [Candidate history](m2-candidate-readiness.md), [signed freeze and waivers](m2-graybox-freeze.md), [frozen values](m2-graybox-freeze.json) and [interface proposal](../superpowers/specs/2026-12-10-m2-stage6-interface-graybox.md) |
| What happens after a crest or a miss? | [M2 route playtests, accessibility and save recovery](m2-gameplay-polish.md) |
| How do I repeat a test or go back to an earlier build? | [Graybox test kit](m2-graybox-test-kit.md), [results matrix](m2-graybox-matrix.md) and [rollback procedure](m2-rollback-procedure.md) |
| What did the camera and collision tests cover? | [Collision report](collision-report.md), [camera report](camera-report.md), [M2 HUD review](m2-camera-hud-review.md) and [Smart Follow](smart-follow.md) |
| Where are the current M3 presets, palettes and effect rules? | [M3 graphics and effects](../STARSTEP-Graphics-Update.md); earlier measurements are in [Phase 1](graphics-phase1.md) and its [follow-up](graphics-followup.md) |
| What did the Skykeep review cover? | [Visual verdict](skykeep-visual-review.md), [ART-02 evidence](art-02-reconciliation.md) and [phase ledger](../preproduction/stage7/phase-acceptance.json) |
| What has been verified in the M3 course studies? | [D13 grayboxes](m3-d13-grayboxes.md), [D14 Ring & Ember inventory](../preproduction/m3/asset-inventory.json) and [D14 Ember illustration](m3-d14-ember-study.md) |
| What happens to the cards at enlarged text? | [M3 enlarged text](m3-enlarged-text.md) |
| What changed in the illustrated effects? | [Crest celebration](m3-crest-celebration.md), [One breeze](m3-environmental-motion.md) and [Living scenery](m3-living-scenery.md) |
| How can I reproduce a run? | [Recording and inspection guide](replay-diagnostics.md), [tooling results](replay-tooling-status.md) and [original alpha trace](alpha-replay-trace.json) |

The [early baseline](baseline.md), [frame sample](frame-sample.json), [steady sample](frame-sample-steady.json) and [production probe](production-probe.json) describe their original runs. For a later candidate, check its commit, environment and coverage in the corresponding record.

## Checking a candidate

Use a separate, clean checkout of the exact candidate with Node 22 and npm. Keep live `.env` files out of that checkout. Install Chromium system dependencies if needed. These local commands share the [verification runner](../../scripts/alpha-verify.mjs). Choose the command for the intended scope.

| Command | Coverage |
| --- | --- |
| `npm run verify:alpha` | Locked install, typecheck, lint, tests, game and library checks, isolated production build, and desktop, portrait and landscape interaction in development and production preview |
| `npm run verify:m1` | Alpha checks including the eight-crest replay, plus browser checks for storage denial and retry, emulated touch and controller, graphics recovery, background audio, course transitions and remounts |
| `npm run verify:m2` | M1 checks plus the course catalog, signed freeze comparison, M2 camera and HUD checks, and development and production interface checks |

A nonzero exit means a check failed or was blocked. Keep `summary.json`, logs, screenshots and the matching commit together under `artifacts/game-qa/<sha>-<timestamp>/`. For M1, retain `m1-browser-summary.json` and `m1-resource-lifecycle.json` too. Links into that ignored directory in earlier reports require the original local evidence.

The shared runner performs a fresh `npm ci --prefer-offline` using the lockfile and npm's package cache. After installation it starts typechecking, linting, the three test suites and Playwright's Chromium installer together. Playwright checks its own browser cache. The build waits for those jobs to finish.

Each suite runs once, even when a different suite fails. `test.log` contains the script, library and game suites. `game.log` contains the environment and revision, typecheck, library and game results. Their `inputs` entries in `summary.json` point to the individual logs from that run. A library or game failure fails both checks. A script failure still blocks release. If the npm wrappers change or acquire lifecycle hooks, the runner executes the full commands separately. Standalone `npm test` and `npm run verify:game` keep their original behavior.

With at least 16 CPUs available, the development and preview smoke tests run together on their separate QA ports after a successful build. A shared `STARSTEP_QA_PORT` forces sequential runs. The additional M1 and M2 browser checks remain sequential. Parallel stages overlap, so use `startedAt` and `finishedAt` for total elapsed time.

The two M2 interface stages each have 30 minutes for the full software-rendered suite. Other stages retain the 20-minute limit. Each stage records its elapsed time and limit in milliseconds. In `m2-ui-dev/` and `m2-ui-production/`, `m2-ui-summary.json` records the current scenario and completed results as the suite runs. A partial report has `complete: false` and cannot pass. Check both reports and the overall exit code.

The keyboard check after **Retry save** waits for Pip to stop before pressing W. Smart Follow can turn west on the approach, so the check requires a grounded run of more than 0.35 horizontal units in the same course within four seconds.

Record physical controls, human traversal and device performance separately. Check the [roadmap](../STARSTEP-Roadmap.md) and the relevant owner record for acceptance criteria and waivers. A local verification run does not publish or deploy the game.
