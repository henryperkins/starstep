# M0 / M1 acceptance ledger — December 10, 2026

Baseline: main at `3509f50c7895104df0af33cb49b5bea67347446b`. Historical automated M0 pass: `bf9f7243f35cdf59c249561398bc8016befdaef8` (recorded in `9aca1a6`). Prior automated `verify:m1` pass: `939c03fcaa726da34de2800deb1b0ab2cfeaba51` (recorded in `f402edb`). Latest automated `verify:m1` pass (covering WP1–WP3): `a54a4891f6db9363b50e9fabc1e0ec59bbf8f1fc`. This branch is not merged. The historical M0 pass does not certify the newer candidate; the M1 run does not replace a physical-device sign-off.

## Execution constraint

GitHub Actions is excluded. No hosted runner is required. The default branch was not changed.

`npm run verify:alpha` on a clean checkout of `bf9f7243f35cdf59c249561398bc8016befdaef8` passed: install, typecheck, lint, the full test suite, the game gate, production build, and dev plus production browser smoke. Node v22.23.3, npm 10.9.9, Linux x64. The checkout was unchanged at the end. The first run, on `280491f`, failed because the runner forced `VITE_AUTH_ENABLED=false` into unit tests and a clean checkout did not contain the auth-off config or the platform docs those tests pin. That is fixed in `bf9f724`. The PWA fixture no longer inherits the live share card; the real project root still asserts `og:title` `STARSTEP`.

Browser smoke covered desktop, portrait, and landscape. Desktop pressed Start, moved with W, paused, and resumed. Touch viewports used the same buttons and did not drive the keyboard. Software WebGL only. No physical device was used.

## M1 progress after M0

All eight original crests now have a single recorded, keyboard-input-only campaign fixture from a new title/empty save. The complete fixture is 5,460 input ticks (91 seconds of fixed-step input; not measured human playtime). Two fresh source-adapted runs agreed in final state and all eight persisted crest IDs. The trace is retained in [alpha-replay-trace.json](alpha-replay-trace.json), and native regression assertions are wired into `npm run test:game`. No level geometry, crest IDs, gate thresholds, or movement tuning were changed in this pass.

The execution environment for this pass could not resolve github.com or registry.npmjs.org, and did not have a runnable dependency checkout. Authenticated GitHub repository reads/writes succeeded. The adapted harness executed the fetched simulation, input, save and level logic after stripping TypeScript annotations; storage, HUD and audio adapters were substituted. This is deterministic source-level evidence from the earlier adapted harness. The later clean `verify:m1` run on `939c03f` executed the native suite and the emulated browser checks. It is not a physical-device or GPU measurement.

| Package | Current evidence | Remaining acceptance |
|---|---|---|
| Z1/Z2 | `verify:m1` passed on `939c03f`, including the game gate and emulated browser checks. | Reference-device frame time and load metrics. |
| A1 | Aggregate input checks passed in that game gate, including 30/60/120/144 Hz tap delivery. | Physical mixed-input, stall and interruption cases. |
| A2 | Existing menu/pointer protections; emulated multitouch, held-controller menu, and pause/resume passed in the `939c03f` browser run. | Physical controller and touch acceptance. |
| A5 | Save repository regression plus browser denial, retry, reload, and future-version protection passed on `939c03f`. | Physical-device storage behavior. |
| A7 | Owned-resource checks, 20 transitions, 5 remounts, and graphics-loss recovery passed under software WebGL on `939c03f`. Resource counts plateaued. | 30-minute real-device soak, audio lifecycle, and hardware resource measurements. |
| A3 | Movement, recovery, threshold, and campaign replay checks passed in the `939c03f` game gate. WP2 classified all 13 recorded overlaps in simulation ([collision-report.md](collision-report.md)); WP3 rendered and visually inspected all 13 full-span plus neighbor sequences ([camera-report.md](camera-report.md)), confirming brief contacts with no center embedding, camera clip, or multi-frame popping. | Adversarial corner, overhang, and embedded-spawn cases beyond the focused fixtures (`COL-05`, `COL-06`, `COL-10` not claimed). |
| A4 | WP3 added swept near-plane clipping against `visualSolidBoxes` (bodies plus `1.012×`/`1.02×` caps), close-wall `< 0.55` hero hiding, collider-only airborne landing indicator reusing `this.blob`, expanded unit tests (`camera.test.ts`), and Playwright rendered obstacle + `4,902`-play-tick campaign audit (`0` violations); see [camera-report.md](camera-report.md). | Physical-device camera ergonomics and non-colliding decorative props (documented limitation). No universal camera pass claimed. |
| A6 | 8/8 acquired from an empty title in the native replay test on `939c03f`. | Human playthroughs on keyboard, controller, and touch. |

## Legal progression inventory

| Crest | Acquired at input tick | Red count at acquisition | Evidence |
|---|---:|---:|---|
| Meadow — Top of the Rise (`meadow-summit`) | 583 | 0 | Native replay test passed on `939c03f`; not a browser playthrough |
| Meadow — Behind the Hedge (`meadow-secret`) | 1463 | 0 | Native replay test passed on `939c03f`; not a browser playthrough |
| Skykeep — Over the Gate (`keep-roof`) | 1941 | 0 | Native replay test passed on `939c03f`; not a browser playthrough |
| Meadow — Meadow Reds (`meadow-reds`) | 2682 | 8 | Native replay test passed on `939c03f`; not a browser playthrough |
| Ring Isles — Last Isle (`clouds-far`) | 3809 | 8 | Native replay test passed on `939c03f`; not a browser playthrough |
| Ring Isles — Isle Reds (`clouds-reds`) | 4200 | 8 | Native replay test passed on `939c03f`; not a browser playthrough |
| Ember — The Vault (`ember-vault`) | 5077 | 8 | Native replay test passed on `939c03f`; not a browser playthrough |
| Ember — Ember Reds (`ember-reds`) | 5389 | 8 | Native replay test passed on `939c03f`; not a browser playthrough |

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

The campaign trace observed 13 episodes of body/solid intersection with minimum overlap depth greater than 0.05 world units while in play; longest episode was two simulation ticks (about 33 ms), largest observed minimum depth about 0.212. WP2 classified all 13 as harmless numerical contacts in simulation ([collision-report.md](collision-report.md)), and WP3 captured and visually inspected all 13 full-span plus neighbor sequences in software WebGL ([camera-report.md](camera-report.md)) with zero center embedding, zero camera clips across all 4,902 `play` ticks, and no multi-frame popping. Physics was not retuned. Same-wall repeated kicks in the recorded run had measured clearance of 1.651 and 2.759 world units respectively; the phase2 suite still proves same-wall refusal and alternating-wall climbing.

## Local procedure (no GitHub Actions)

1. Check out the review branch in an isolated clean working tree with Node 22/npm and Playwright Chromium dependencies. Do not use live environment files or production credentials.
2. Run `npm run verify:m1`. This runs the normal `verify:alpha` steps (including new native movement/replay tests) plus M1 browser checks. Check `artifacts/game-qa/<sha>-<timestamp>/summary.json`, native test/build logs, `m1-browser-summary.json`, `m1-resource-lifecycle.json` and screenshots. Treat any failure or missing evidence as blocked; do not weaken assertions just to pass.
3. Complete the physical-device/visual and performance record in [m1-device-matrix.md](m1-device-matrix.md). Resolve P0/P1 defects and rerun affected replays.
4. Review exact candidate evidence and accept M1 explicitly. Keep the prior M0 verified commit available. No merge, deployment, release, M2 art or campaign expansion without the appropriate gate/approval.

**Status: automated `verify:m1` passed on `a54a489` (Node v24.15.0, npm 11.13.0, win32 10.0.26320 x64, software WebGL), refreshing the prior `939c03f` Linux pass across WP1–WP3.** Install, typecheck, lint, full tests (including all Windows-qualified script tests, lib tests, and 81 game tests), the game gate, production build, dev and production smoke on dedicated ports `8090`/`8091` with per-run `/__starstep-qa-id` identity verification, and all 7 M1 browser checks passed (`passed: true`, `checkoutUnchanged: true`). The M1 browser evidence is emulated: storage denial, retry, reload, and a future-version payload were protected; portrait and landscape touch moved, jumped, cancelled, paused, and resumed; an emulated controller started, moved, suppressed a held activation, navigated the pause menu, and resumed; a lost graphics context paused and movement returned after an intentional resume; the rendered camera suite passed 14 obstacle scenarios (including the Ember `-0.065` portrait→landscape resize with `snapCam === false`, close-wall and post-shake `< 0.55` hero hiding, airborne collider-only landing indicators hidden over void/lava, and Ring Isles/Ember mobile views) plus `0` Three.js matrix near-plane violations across all `4,902` `play` ticks (`5,460` total) and visual inspection of all `13` WP2 overlap sequences (`40` frames, `53` total PNGs); 20 course transitions and 5 remounts kept geometry/texture counts on a plateau. Physical devices and the 30-minute soak remain open. **M1 is not accepted.** No new campaign content, art integration, engine migration, release, merge, or hosted CI.
