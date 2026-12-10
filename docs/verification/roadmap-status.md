# M0 / M1 acceptance ledger — December 10, 2026

Baseline: main at `3509f50c7895104df0af33cb49b5bea67347446b`. Historical automated M0 pass: `bf9f7243f35cdf59c249561398bc8016befdaef8` (recorded in `9aca1a6`). Current M1 implementation candidate through `e25ed02954bbdd3738b22e197ea16e5b65c1d421`. This branch is not merged. The historical pass does not certify the newer candidate.

## Execution constraint

GitHub Actions is excluded. No hosted runner is required. The default branch was not changed.

`npm run verify:alpha` on a clean checkout of `bf9f7243f35cdf59c249561398bc8016befdaef8` passed: install, typecheck, lint, the full test suite, the game gate, production build, and dev plus production browser smoke. Node v22.23.3, npm 10.9.9, Linux x64. The checkout was unchanged at the end. The first run, on `280491f`, failed because the runner forced `VITE_AUTH_ENABLED=false` into unit tests and a clean checkout did not contain the auth-off config or the platform docs those tests pin. That is fixed in `bf9f724`. The PWA fixture no longer inherits the live share card; the real project root still asserts `og:title` `STARSTEP`.

Browser smoke covered desktop, portrait, and landscape. Desktop pressed Start, moved with W, paused, and resumed. Touch viewports used the same buttons and did not drive the keyboard. Software WebGL only. No physical device was used.

## M1 progress after M0

All eight original crests now have a single recorded, keyboard-input-only campaign fixture from a new title/empty save. The complete fixture is 5,460 input ticks (91 seconds of fixed-step input; not measured human playtime). Two fresh source-adapted runs agreed in final state and all eight persisted crest IDs. The trace is retained in [alpha-replay-trace.json](alpha-replay-trace.json), and native regression assertions are wired into `npm run test:game`. No level geometry, crest IDs, gate thresholds, or movement tuning were changed in this pass.

The execution environment for this pass could not resolve github.com or registry.npmjs.org, and did not have a runnable dependency checkout. Authenticated GitHub repository reads/writes succeeded. The adapted harness executed the fetched simulation, input, save and level logic after stripping TypeScript annotations; storage, HUD and audio adapters were substituted. This is deterministic source-level evidence, not a native full-project, browser, controller, touch-device or GPU test. The native M1 browser checks were authored and parsed, not executed here.

| Package | Current evidence | Remaining acceptance |
|---|---|---|
| Z1/Z2 | Prior clean M0 gate passed at bf9f724. Added full campaign traces and local M1 runner. | Re-run at exact candidate, review all artifacts. Reference-device metrics. |
| A1 | Prior aggregate input checks passed on bf9f724 (including 30/60/120/144 Hz tap delivery). | Physical mixed-input, stall and interruption cases. |
| A2 | Existing menu/pointer protections; new emulated multitouch, held-controller/menu/browser tests authored. | Execute M1 browser suite; physical controller and touch acceptance. |
| A3 | 11 new adapted movement/recovery/threshold checks passed. Full/short, chain, long, back, dive/slide, pound, coyote/buffer, moving-platform rider and recovery measured. Actual vault crest obtained with a wall action. | Native suite, adversarial corner/overhang/embedded-spawn cases, rendered review of transient overlaps and real-device traversal. |
| A4 | Existing camera helper regressions at M0; complete campaign route collected. | Actual rendered camera and near-plane/landing screenshots in representative obstacles; no universal camera pass claimed. |
| A5 | Existing save repository regression; all-eight reload proven in adapted harness; browser quota denial/retry and future-version protection tests authored. | Native browser execution including persistence failures and physical-device behavior. |
| A6 | 8/8 acquired from empty title via real gates and legal input; three red objectives at 8 red coins; all IDs persist after return and reload. | Native execution of new replay/trace assertions; human playthroughs by required input modalities. |
| A7 | Existing owned-resource and cleanup implementation; new 20-transition resource fixture, 5 Game remounts, graphics loss/recovery browser checks authored. | Execute and review browser lifecycle checks; 30-minute real-device soak, audio lifecycle, actual hardware resource/latency measurements. |

## Legal progression inventory

| Crest | Acquired at input tick | Red count at acquisition | Evidence |
|---|---:|---:|---|
| Meadow — Top of the Rise (`meadow-summit`) | 583 | 0 | Adapted legal replay; candidate native run pending |
| Meadow — Behind the Hedge (`meadow-secret`) | 1463 | 0 | Adapted legal replay; candidate native run pending |
| Skykeep — Over the Gate (`keep-roof`) | 1941 | 0 | Adapted legal replay; candidate native run pending |
| Meadow — Meadow Reds (`meadow-reds`) | 2682 | 8 | Adapted legal replay; candidate native run pending |
| Ring Isles — Last Isle (`clouds-far`) | 3809 | 8 | Adapted legal replay; candidate native run pending |
| Ring Isles — Isle Reds (`clouds-reds`) | 4200 | 8 | Adapted legal replay; candidate native run pending |
| Ember — The Vault (`ember-vault`) | 5077 | 8 | Adapted legal replay; candidate native run pending |
| Ember — Ember Reds (`ember-reds`) | 5389 | 8 | Adapted legal replay; candidate native run pending |

The recorded route enters Meadow at 0, Ring Isles at 4, and Ember at 6 acquired crests (thresholds 0/1/3 preserved). The new focused gate test verifies refusal below each locked threshold and admission at the threshold. All courses return through normal pause-menu actions. Final state: Skykeep/play, eight unique IDs, health 8, no save warning. No teleportation, position, coin count or crest-set injection occurs in the committed campaign replay. Search explored candidate input sequences; only the recorded physical-key states and legitimate menu actions are used during the final replay. Separate focused movement fixtures do use controlled state for isolation and are not legal progression evidence.

## Movement baseline (fixed 60 Hz, source-adapted, world units)

| Action | Apex above start | Duration in ticks | Horizontal displacement |
|---|---:|---:|---:|
| Full normal | 1.771 | 40 | 0 (stationary) |
| Short normal (released after first tick) | 0.412 | 13 | 0 (stationary) |
| Second chain | 2.669 | 50 | 0 (stationary) |
| Third chain | 3.808 | 60 | 2.600 |
| Long | 0.627 | 19 | 3.863 |
| Backflip | 3.371 | 56 | 3.920 |

Recorded actual timer semantics: coyote succeeds on the sixth airborne input tick and rejects the seventh; chain expires between the sixteenth and seventeenth post-landing input ticks; buffered jump succeeds for the earlier landing fixture and expires for the later one. These are baseline measurements, not tuning changes. Dive/slide, pound endlag, platform carrying through pause/resume, fall reset and gate refusal also passed in the adapted harness.

### Collision observations

The campaign trace observed 13 episodes of body/solid intersection with minimum overlap depth greater than 0.05 world units while in play; longest episode was two simulation ticks (about 33 ms), largest observed minimum depth about 0.212. Every episode cleared on the recorded route; no persistent embedding or softlock observed in that route. This is not proof of arbitrary collision correctness. Keep as an open A3/A4 review item; inspect rendered transitions and adversarial fixtures before acceptance. Same-wall repeated kicks in the recorded run had measured clearance of 1.651 and 2.759 world units respectively; this does not replace targeted alternating-wall and narrow/corner testing.

## Local procedure (no GitHub Actions)

1. Check out the review branch in an isolated clean working tree with Node 22/npm and Playwright Chromium dependencies. Do not use live environment files or production credentials.
2. Run `npm run verify:m1`. This runs the normal `verify:alpha` steps (including new native movement/replay tests) plus M1 browser checks. Check `artifacts/game-qa/<sha>-<timestamp>/summary.json`, native test/build logs, `m1-browser-summary.json`, `m1-resource-lifecycle.json` and screenshots. Treat any failure or missing evidence as blocked; do not weaken assertions just to pass.
3. Complete the physical-device/visual and performance record in [m1-device-matrix.md](m1-device-matrix.md). Resolve P0/P1 defects and rerun affected replays.
4. Review exact candidate evidence and accept M1 explicitly. Keep the prior M0 verified commit available. No merge, deployment, release, M2 art or campaign expansion without the appropriate gate/approval.

**Status: historical M0 automated pass preserved. M1 legal progression is 8/8 in adapted deterministic execution, and additional automated QA is implemented; candidate native/browser checks and human/device acceptance remain pending. M1 is not accepted.** No new campaign content, art integration, engine migration, release, merge, or hosted CI.
