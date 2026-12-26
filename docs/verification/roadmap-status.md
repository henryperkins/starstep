# M0 / M1 acceptance ledger — December 10, 2026

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

The merged WP3 candidate is `8cca79b118b1c0a1efdb1ca89b26e189375fa1ee`. At the start of verification on December 10, 2026, local `main`, `origin/main`, and GitHub `refs/heads/main` all resolved to that commit. The fast-forward was approved with M1 acceptance pending. The only change from the previous Windows pass on `a54a4891f6db9363b50e9fabc1e0ec59bbf8f1fc` was this ledger. The subsequent seven-note import advanced `main` to `4e0209b328648de6fe41c91117e45d04cbfbdd57`. The verification checkout stayed pinned to `8cca79b`.

The original main baseline was `3509f50c7895104df0af33cb49b5bea67347446b`. The historical M0 pass was `bf9f7243f35cdf59c249561398bc8016befdaef8` (recorded in `9aca1a6`). The earlier M1 Linux pass was `939c03fcaa726da34de2800deb1b0ab2cfeaba51` (recorded in `f402edb`).

## Execution constraint

GitHub Actions is excluded. No hosted runner is required. The default branch was not changed.

`npm run verify:alpha` on a clean checkout of `bf9f7243f35cdf59c249561398bc8016befdaef8` passed: install, typecheck, lint, the full test suite, the game gate, production build, and dev plus production browser smoke. Node v22.23.3, npm 10.9.9, Linux x64. The checkout was unchanged at the end. The first run, on `280491f`, failed because the runner forced `VITE_AUTH_ENABLED=false` into unit tests and a clean checkout did not contain the auth-off config or the platform docs those tests pin. That is fixed in `bf9f724`. The PWA fixture no longer inherits the live share card; the real project root still asserts `og:title` `STARSTEP`.

Browser smoke covered desktop, portrait, and landscape. Desktop pressed Start, moved with W, paused, and resumed. Touch viewports used the same buttons and did not drive the keyboard. Software WebGL only. No physical device was used.

## M1 progress after M0

All eight original crests now have a single recorded, keyboard-input-only campaign fixture from a new title/empty save. The complete fixture is 5,460 input ticks (91 seconds of fixed-step input; not measured human playtime). Two fresh source-adapted runs agreed in final state and all eight persisted crest IDs. The trace is retained in [alpha-replay-trace.json](alpha-replay-trace.json), and native regression assertions are wired into `npm run test:game`. No level geometry, crest IDs, gate thresholds, or movement tuning were changed in this pass.

The execution environment for this pass could not resolve github.com or registry.npmjs.org, and did not have a runnable dependency checkout. Authenticated GitHub repository reads/writes succeeded. The adapted harness executed the fetched simulation, input, save and level logic after stripping TypeScript annotations; storage, HUD and audio adapters were substituted. This is deterministic source-level evidence from the earlier adapted harness. The later clean `verify:m1` run on `939c03f` executed the native suite and the emulated browser checks. It is not a physical-device or GPU measurement.

## Merged candidate verification

`npm run verify:m1` exited 0 on a clean Windows checkout of the full candidate SHA in an isolated worktree. It ran December 10 from 22:23:25 to 22:28:26 UTC using Node v24.15.0, npm 11.13.0, and Windows 11 Pro Insider Preview x64 (10.0.26320). Playwright 1.64.0 used Chromium 156.0.8078.4 and SwiftShader. The runner verified server identity on dev and production preview and recorded `passed: true` and `checkoutUnchanged: true`. [Gate summary](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-2026-12-10T22-23-24.411Z/summary.json)

- **Passed, 10 of 10 checks.** Dependency and browser installs, typecheck, lint, 345 tests (205 scripts, 59 library, 81 game), the game gate, production build, and dev, production and M1 browser checks. Dev and production title, play and pause renders were visually checked in desktop, portrait and landscape. [Evidence folder with logs and screenshots](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-2026-12-10T22-23-24.411Z/)
- **Passed, 7 of 7 M1 browser scenarios.** Storage denial/retry and future-version preservation, touch cancellation in both orientations, controller and pause-menu recovery, context-loss recovery, rendered camera and resource lifecycle. The rendered camera passed 14 obstacle cases and found zero near-plane violations across 4,902 play ticks out of 5,460. Visual inspection of all 40 frames across 13 overlap sequences agreed with the WP3 visual review. The resource fixture recorded 20 course transitions and five remounts. [Browser summary](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-2026-12-10T22-23-24.411Z/m1-browser-summary.json) · [Camera summary](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-2026-12-10T22-23-24.411Z/m1-camera-summary.json)
- **Desktop soak recorded.** Headless Chrome on the GTX 1070 ran 31 minutes 3.55 seconds and finished 26 course entries, 26 hub returns, and five remounts. Tab and WebGL recovery passed, and all eight saved crests survived reload. The original resource assertion flagged the difference between first visits and repeat visits. Equivalent warmed samples held steady for the last 9 minutes 24 seconds. Background audio handling and human progression remain open. [Soak evidence](m1-device-matrix.md#december-10-windows-desktop-soak) · [Raw run](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/desktop-soak-summary.json)
- **Open follow-ups.** `src/game/movement.test.ts` still has a trailing blank line. GitHub reported 14 default-branch dependency alerts, including two critical, on the note push. This run's `npm ci` reported 13 npm audit findings, including two critical. [Install log](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-2026-12-10T22-23-24.411Z/install.log)

| Package | Current evidence | Remaining acceptance |
|---|---|---|
| Z1/Z2 | `verify:m1` passed on `8cca79b`, including the game gate and emulated browser checks. | Reference-device measurements and performance budget ratification. |
| A1 | Aggregate input checks passed in that game gate, including 30/60/120/144 Hz tap delivery. | Physical mixed-input, stall and interruption cases. |
| A2 | Emulated multitouch, held-controller menu, and pause/resume passed on `8cca79b`. | Physical controller and touch acceptance. |
| A5 | The save repository and browser denial, retry, reload, and future-version protection passed on `8cca79b`. | Physical-device storage behavior. |
| A7 | Owned-resource checks, 20 fixture transitions, five fixture remounts, and graphics-loss recovery passed under software WebGL on `8cca79b`. | See the measured session and remaining lifecycle checks in the [device matrix](m1-device-matrix.md). |
| A3 | Movement, recovery, threshold, and campaign replay checks passed on `8cca79b`. WP2 classified all 13 recorded overlaps in simulation ([collision-report.md](collision-report.md)), and WP3 rendered and reviewed all 13 full-span plus neighbor sequences ([camera-report.md](camera-report.md)). | Adversarial overlapping-solid traversal, moving platforms beside walls, and embedded checkpoints (`COL-05`, `COL-06`, `COL-10`). |
| A4 | WP3 added swept near-plane clipping against `visualSolidBoxes` (bodies plus `1.012×`/`1.02×` caps), close-wall hero hiding under `0.55` world units, and a collider-only airborne landing indicator reusing `this.blob`. Camera unit and rendered checks passed on `8cca79b`. [Camera report](camera-report.md) | Physical-device camera ergonomics. Decorative props without colliders remain a documented camera limitation. |
| A6 | The native replay acquired and reloaded all eight crests from an empty save on `8cca79b`. | Human playthroughs on keyboard, controller, and touch. |

## M1 candidate update — December 11

The M1 candidate is now `c06ff71c94387912557a25b7dfbd367e0e76e365` on `alpha/m1-acceptance-candidate`. It adds one commit to `8cca79b`: the background-audio suspension backport and its browser check, with no movement, geometry, replay, persistence, or documentation changes. `8cca79b` is unchanged, and the records above are prior-candidate evidence.

- **Passed, 10 of 10 checks** on a fresh clean checkout, December 11, 05:46:25-05:50:15 UTC: 345 tests (205 scripts, 59 library, 81 game), the game gate, production build, and dev, production and M1 browser checks, with `checkoutUnchanged: true`. [Gate summary](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-2026-12-11T05-46-25.004Z/summary.json)
- **Passed, 8 of 8 M1 browser scenarios**: the seven above plus synthetic background audio. Camera and resource results matched the December 10 run: 14 obstacle cases, zero near-plane violations across 4,902 of 5,460 play ticks, 20 transitions and five remounts. [Browser summary](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-2026-12-11T05-46-25.004Z/m1-browser-summary.json)
- **Corrected desktop soak passed** on the GTX 1070, 06:13:05-06:43:07 UTC, with runner `089f8f7`: 62 course entries, 62 hub returns, five remounts, six renderer lifetimes each warmed with two full tours, no warmed resource growth, no page errors, and all eight crests intact after every remount and a full reload. Frame p95 was 16.8 ms on every course. Nineteen of the 28 intervals over 20 ms coincided with an unrelated application starting on the host. [Soak record](m1-device-matrix.md#december-11-corrected-desktop-soak-on-c06ff71) · [Soak summary](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-desktop-soak-2026-12-11T06-12-39.472Z/desktop-soak-summary.json)
- **Production budget inputs measured** with `npm run budget:measure`: the first playable hub at p75 took 974 ms on desktop and 2.12 s on an emulated midrange-mobile proxy at 10 Mbps / 100 ms with 4× CPU slowdown. The initial compressed transfer was 326.6 KB, including 66.7 KB of Google Fonts, with no deferred course assets. The HUD/CPU review is still open. [Budget record](m1-device-matrix.md#december-11-production-cold-load-and-transfer-on-c06ff71)
- **Touch covered by owner waiver.** A 67-second iPhone Safari session on the production build (start, Meadow Rise entry, pause-menu return, no crests, portrait) was accepted on December 11 as the M1 touch evidence. That waives the eight-crest touch run. Android Chrome is waived for M1 and moves to the M4 device matrix. The owner chose the iPhone for real-device frame times (p95 19.3-20.3 ms in two scenes) and the emulated midrange proxy for cold load. [iPhone session](m1-device-matrix.md#december-11-iphone-session-on-c06ff71)
- **Candidate ref restored after cleanup.** Around 07:25 UTC a repository cleanup fast-forwarded `main` to `9f1528e`, deleted the branch worktrees, and deleted `origin/alpha/m1-acceptance-candidate`, which is not in `main`. The branch was re-pushed at `c06ff71`, and the annotated tag `m1-candidate-c06ff71` was added so the candidate does not depend on a branch. The `c06ff71` gate, soak, budget and iPhone evidence was kept in the main checkout. Evidence held only in the deleted worktrees is gone: the `8cca79b` audio probe and the M2 gate and camera runs. The affected links are annotated.
- **Independent review, HUD/CPU review, ratification, and acceptance (December 11).** The owner designated an agent audit of the retained gate, soak, budget, iPhone session, and screenshots as the independent evidence review; it found no P0/P1 and matched the records. The HUD/CPU review found event-driven (not per-tick) React renders in code and in the traversal traces, within the §11 target. The owner ratified the §11 budgets as measured with their recorded limitations, waived the remaining physical keyboard/mouse run, physical controller run, and audible background-audio check for M1, and **explicitly accepted M1 on candidate `c06ff71`**. Main merge, cleanup, deployment, and release remain separate decisions; the candidate branch, tag, and worktree remain protected. See the [device matrix](m1-device-matrix.md#december-11-owner-decisions-independent-review-and-hudcpu-review) and the [human test kit](m1-human-test-kit.md).
- **M2 gate evidence restored.** `npm run verify:m1` reran green (10 of 10) on unchanged `397e2d2` on December 11, 08:59–09:04 UTC, replacing the evidence lost in the worktree cleanup. [Gate summary](../../artifacts/game-qa/397e2d28dd23b2fdb40f33bd332549712b45886a-2026-12-11T08-59-29.278Z/summary.json) Following the recorded M1 acceptance, the owner authorized the [Stage 6 interface and graybox spec](../superpowers/specs/2026-12-10-m2-stage6-interface-graybox.md) for implementation.

The M2 candidate `397e2d2` passed the same unmodified gate 10 of 10 that day. See [M2 candidate readiness](m2-candidate-readiness.md).

## M2 Stage 6 update — December 11

- **Automated Stage 6 gate passed, 15 of 15**, on `eda59bf0fb8b2b41f54caaf6cf87fdb9a8c5d1ed` in a fresh clean checkout (`checkoutUnchanged: true`). The gate covered 435 tests, the M1 browser checks, `course:check`, the freeze diff, `camera:m2` (26 cases, 52 HUD captures), and `ui:m2` in dev and production. See [M2 candidate readiness](m2-candidate-readiness.md).
- **S6-2 controller expectation changed deliberately.** Pause now follows the spec order: Resume, Course Journal, Settings, Controls, Restart course, Return to Skykeep (outside the hub), Sound. The M1 controller scenario's "D-pad down from Resume" target is therefore `Course Journal`, not `Restart course`. This is a UI order change, not a weakened assertion.
- **Stage 6 source-review follow-up.** The remediated candidate uses the expanded freeze proposal and requires its own clean gate and physical sessions. The geometry freeze requires owner review of the HUD frames and the completed human graybox matrix. [M2 candidate readiness](m2-candidate-readiness.md) · [Human graybox matrix](m2-graybox-matrix.md)
- **Final Stage 6 gate passed, 15 of 15**, on `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961` (`453b4e4` merged with `main` at `e251e5d`) on December 12, 05:13–05:26 UTC, with `checkoutUnchanged: true`. The gate covered 458 tests, the M1 browser checks, `course:check`, the freeze diff, `camera:m2` (26 cases, 64 HUD captures), and `ui:m2` (21 scenarios in dev, 19 in production). See [M2 candidate readiness](m2-candidate-readiness.md).
- **Graybox freeze signed by the owner on December 11**, on that SHA. The remaining human graybox rows, the uncoached measures and the owner's HUD confirmation were waived. They are recorded as waivers, not passes. One partial keyboard-and-mouse session ran, on `31c085f`. An agent reviewed all 64 HUD captures. [Freeze record](m2-graybox-freeze.md) · [Human graybox matrix](m2-graybox-matrix.md) · [Camera review](m2-camera-hud-review.md)
- **Stage 6 closed and handed off to Stage 7.** The owner authorized merging Draft PR #1 into `main`. Stage 7 may start under the art contract's release order. Final meshes and runtime integration still wait for their own authorization, and D8 remains open. The M2 vertical slice is not accepted. Deployment and release remain separate decisions.

## Legal progression inventory

The native empty-save replay passed on `8cca79b`. It asserts the acquisition ticks, eight coins per red-coin objective, all course transitions, and the durable crest set. [Native test log](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-2026-12-10T22-23-24.411Z/test.log)

| Crest | Acquired at input tick | Red count at acquisition |
|---|---:|---:|
| Meadow — Top of the Rise (`meadow-summit`) | 583 | 0 |
| Meadow — Behind the Hedge (`meadow-secret`) | 1463 | 0 |
| Skykeep — Over the Gate (`keep-roof`) | 1941 | 0 |
| Meadow — Meadow Reds (`meadow-reds`) | 2682 | 8 |
| Ring Isles — Last Isle (`clouds-far`) | 3809 | 8 |
| Ring Isles — Isle Reds (`clouds-reds`) | 4200 | 8 |
| Ember — The Vault (`ember-vault`) | 5077 | 8 |
| Ember — Ember Reds (`ember-reds`) | 5389 | 8 |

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

1. Check out the exact candidate in an isolated clean working tree and record Node, npm, OS and the resolved browser versions. Use a local configuration with no production credentials.
2. Run `npm run verify:m1`. This runs the normal `verify:alpha` steps (including new native movement/replay tests) plus M1 browser checks. Check `artifacts/game-qa/<sha>-<timestamp>/summary.json`, native test/build logs, `m1-browser-summary.json`, `m1-resource-lifecycle.json` and screenshots. Treat any failure or missing evidence as blocked; do not weaken assertions just to pass.
3. Complete the physical-device/visual and performance record in [m1-device-matrix.md](m1-device-matrix.md). Resolve P0/P1 defects and rerun affected replays.
4. Independently review the exact candidate evidence before asking for explicit M1 acceptance. Keep the prior M0 verified commit available. Deployment and release require separate approval. M2 depends on explicit M1 acceptance.

**M1 was explicitly accepted by the owner on December 11, 2026, on candidate `c06ff71`**, with the touch, keyboard/mouse, controller, Android, and audible-check waivers recorded in the [device matrix](m1-device-matrix.md). The [M2 implementation plan](../superpowers/plans/2026-12-10-m2-stage2-5-implementation-plan.md) records the earlier exception to the default M2 entry gate for Stages 2–5. Main merge and release remain separate decisions.
