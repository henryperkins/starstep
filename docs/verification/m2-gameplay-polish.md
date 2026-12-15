# M2 gameplay polish

Local playtest on December 14, 2026, Central time (December 15 UTC). The working tree was based on `b551c0a34ceb8732307a355872927173e3744235`. The [signed graybox](m2-graybox-freeze.md) remains the reference for movement, course geometry and replay compatibility.

The local evidence directory is `artifacts/game-qa/m2-polish-20261215/`. It contains the playable `STARSTEP-M2-Polish.html`, a self-contained `STARSTEP-M2-Playtest.html` with 42 expandable captures and the records below. Those files are ignored by Git.

| Identity | SHA-256 |
| --- | --- |
| 22 changed game, test and preview index files, in sorted path order with LF endings, concatenated without separators as recorded in `candidate.json` | `e56a12d99117532c093ae7009f1f23025a546a2dcc1372ca8f17d9d89eb32bd9` |
| Single-file game | `24310a0c70b4bf925f75721b253be3b42d051f15febe2418ecff0509b2bbb6d8` |

## The first choice

The three journeys used disposable saves. The directions and errors below describe scripted play. Fresh-player comprehension is still open.

| Start | First action and observed result |
| --- | --- |
| Top of the Rise, Continue exploring | Waited at the summit. The ring explanation gave way to the downhill suggestion for Meadow Reds. Walking toward the entrance led past the altar to the left steps. Stepping onto the ring in a separate run offered Return to Skykeep. |
| One crest, back in Skykeep, reload and Continue | Went left around the fountain and re-entered Meadow. After the new suggestion expired, the Course Journal still marked Meadow Reds as Try next and named the left steps. |
| No crests, Lookout Lesson first | Went right toward the east stairs, overshot toward the wooden practice pads and returned to the first stone. Earning Lookout opened Ring Isles. Continuing preserved the introduction to the Meadow leaf gate. |

## Before and after

Four paired input sequences used Chromium at 1280 × 800 with keyboard controls, Smart Follow, regular motion and default volume. Position, support, health, coins, reds, checkpoint rank, qualification and crest state matched across 223 samples. The report includes separate touch and faster campaign captures. Durations below come from simulation events at 60 ticks per second, including scripted pauses in movement.

| Route and starting progress | Friction | Retest |
| --- | --- | --- |
| Meadow Reds, summit earned | A diagonal approach taught a long jump. At seven reds the journal gave a generic instruction. On a fast crossing a terrace lesson could cover the eighth pickup. | A regular jump lesson leads to the first red. Missing-red guidance follows the actual coin, including in reverse order. One fall took 0.85 s from stepping off to landing at checkpoint 2 with all 13 coins, including 7/8 reds. At 8/8, the cue and status announcement directed Pip to jump at the entrance altar. That jump earned one crest. |
| Timber Trail, summit and reds earned | A regular jump onto the deck repeated the launch lesson. An interrupted jump left Pip on grass with no route back. | The deck explains the required jump. The grass directs Pip around the side. A fresh run returned to the stripe in 5.73 s after an interruption and 5.57 s after walking off. The fourth attempt qualified off-center. Releasing movement stopped Pip. A fall kept qualification, and grounded collection on the marked deck earned the crest. |
| Behind the Hedge, three Meadow crests | From the lawn the branch blended into the grass. Walking straight back from the summit side with a turned camera crossed an edge. | The wildflowers connect both approaches without a pin. A diagonal correction and camera reset led back to the lawn. Both approaches rejoined the lawn at full health. Earning the fourth crest retired the final suggestion, including after reload. |
| Lookout Lesson, fresh and after Meadow | A miss could leave a gate instruction visible instead of a way back to the stairs. | Camera-relative stone-step instructions replaced the competing hint. One retry took 1.43 s from grass contact to landing on the first step in either mode. Browser touch also climbed all three steps without manual camera input. |

See [journey regressions](../../src/game/tests/simulation/meadow-journey.test.ts), [checkpoint and qualification tests](../../src/game/meadow-b1.test.ts), `comparison-summary.json` and `recovery-times.json`.

## Progress and accessibility

- Checkpoints activated once in rank order. Re-crossing the first left checkpoint 2 active. The repeated-fall sequence returned with health 6, 4, 2 and 8, retaining the coins. Stay preserved an unfinished run. Confirming restart or return cleared the run. Reloading directly at 7/8 or with Timber qualification restored only saved progress.
- Meadow, Ring Isles and Ember Stair opened at 0, 1 and 3 unique crests. A denied third write left three earned, two saved and Ember playable. A failed retry preserved the warning and another attempt. Separate reloads restored two with Ember locked before success and three with Ember available after success. Revisiting a reward did not duplicate it. See the 16 cases in `progress-summary.json`.
- The 52 runs in `verified-matrix.json` cover keyboard and mouse, simulated portrait and landscape touch, both cameras, mute, zero volume, reduced motion and combined settings. Mute, volume and in-game motion settings survived reload. The [manual camera choice](smart-follow.md) remained session-only. Lower pause actions require scrolling in short landscape views. In-game and emulated system motion reduction selected Free Camera and kept the reward static. In a separate simulation comparison, each setting suppressed shake that occurred in the control runs. See `motion-summary.json`.
- In 2,375 gameplay samples, 2,284 ground reference centers were visible and clear of the controls. In 49 airborne samples, low ground was offscreen. In 42 samples there was no ground reference. Repeating all 49 poses placed a target point on the intended higher platform in view and clear of the HUD. These are sampled point checks. See `target-summary.json` and the held camera captures.

## Combined verification

The game ran locally in development, production preview and the single-file build. Each earned and saved all 11 crests with both Smart Follow and Free Camera, including Ring Isles and Ember Stair. For each camera the three builds agreed on 1,456 sampled input segments over 6,508 ticks. The routes used game inputs on a controlled clock. Held camera fixtures were separate. See `campaign-comparison.json`.

- Linux with Node 22.23.2 passed typecheck, lint, build, the 874-test suite, course, asset and brand checks. One earlier run hit a port-cleanup failure. The isolated five port tests and the full suite passed on rerun. Desktop and mobile smoke checks passed in development and production. Loaded title screens, movement and touch were checked separately.
- The freeze comparison found four courses and 14 legal replays unchanged. Another 109 captured input recordings replayed over 197,713 simulation ticks with no mismatches. Four earlier recordings lack an embedded revision. The signed comparison is independent of those traces. See `replay-evidence.json`.
- Windows with Node 24.15.0 and Playwright 1.64.0 ran both M2 interface checks and the camera suite. The software and accelerated camera checks each passed 26 cases across 13 sightlines, 24 wall samples and four campaigns. All 64 held HUD captures per renderer were reviewed. The [existing portrait gate framing](m2-camera-hud-review.md) remains. Timber's catch grass is closely framed in portrait.
- The first SwiftShader runs timed out on four of 26 development scenarios and one of 23 production scenarios. The courtyard wait expired before the retry action in both builds. Three development checks timed out waiting for Start. With the other browser runs stopped, the same standard checks passed 26/26 and 23/23 without test or timeout changes. The cause of the first timeouts remains uncertain. The accelerated run also passed both sets. Its temporary runner changed only the browser launch line to use the project's GPU settings. See `browser-results.json`.

For repeat checks, use [the verification guide](README.md) and the [M2 interface](../../scripts/m2-ui-check.mjs) and [camera](../../scripts/m2-camera-check.mjs) scenarios. This record covers local software behavior. Physical iOS Safari, Android Chrome, a real controller, spoken screen-reader output and uncoached discovery remain unverified. Production art, release approval and deployment are separate.
