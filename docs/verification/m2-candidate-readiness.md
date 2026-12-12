# M2 candidate readiness

## Stage 6 final candidate — `61adf95`

**Candidate:** `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961` on Draft PR #1: the Stage 6 interface, the source-review remediation, and the playtest follow-up (`453b4e4`), merged with `main` at `e251e5d`. **Disposition:** the automated Stage 6 gate passed 15 of 15. On December 11, 2026 the owner signed the [graybox freeze](m2-graybox-freeze.md) on this SHA, waived the remaining human graybox rows and the owner's HUD confirmation, and authorized merging PR #1 into `main`. The waivers are not passes. The M2 vertical slice is not accepted, and this record authorizes no deployment or release.

`npm run verify:m2` ran unmodified on December 12, 2026, 05:13:04-05:26:37 UTC. It used the clean checkout at `C:\Users\htper\starstep-worktrees\m2-playtest-follow-up` on Windows x64 10.0.26320, Node 24.15.0, npm 11.13.0, cached Playwright Chromium, and software WebGL. The runner recorded `passed: true` and `checkoutUnchanged: true`. Its fixed `milestoneM2Stage6` text still reads "human graybox and owner review still required"; the owner's waiver is recorded in the freeze record, not by the runner. `npm ci` installed 428 packages and reported 3 audit findings (2 low, 1 critical). Logs and screenshots are local artifacts, not checked in, under `artifacts/game-qa/61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961-2026-12-12T05-13-04.078Z/` in that checkout.

| Check | Result |
| --- | --- |
| Install, typecheck, lint, production build | Passed. |
| `npm test` | 458 passed: 213 script, 59 library and 186 game tests. These include all 11 crests by input-only replay with reload; the eight-crest replay through the Ember gate; the 4,902 M1 camera play ticks; the committed freeze comparison; and the 20 freeze mutation tests. |
| `verify:game` | Passed. |
| Alpha browser smokes (dev and production) and the eight M1 browser scenarios | Passed. |
| `course:check` | Passed: 11 crests, all four courses reachable, no findings. |
| `freeze:graybox` (diff only) | Unchanged against the baseline. 4 courses, 14 legal replays. |
| `camera:m2` | 26 fixture cases for 13 sightlines with 0 near-plane violations. 64 real-HUD captures with no hidden target; live projections are within 0.006 px of the locked pixels. [Review](m2-camera-hud-review.md) |
| `ui:m2` dev | 21 of 21 scenarios. HUD area is 4.92% at 1280 × 800 and 5.46% at 1280 × 720. |
| `ui:m2` production | 19 of 19 scenarios; the touch locked-gate refusal and the locked-gate announcement scenarios are dev only. HUD area is 3.06% and 3.40%. |

Earlier runs on this stack, all on December 11:

- `31c085f`, the remediation tip, passed 15 of 15 with 456 tests.
- `b28c3ae` failed 13 of 15. The controller Continue scenario read `grounded` from one snapshot while Pip was still falling from the Skykeep spawn. `453b4e4` changes only that check: it now watches the whole fall and the first landing.
- The first run on `453b4e4` failed two QA-harness tests because port 8091 was held by another process. The rerun at 16:39-16:52 UTC passed 15 of 15 with 458 tests.

What changed after `eda59bf`:

- **Review remediation (`3196351`, `31c085f`).** A failed in-play `Retry save` returns keyboard control without turning the key into a jump. Focus returns to `Continue` after a successful retry on the title screen. The D-pad scrolls the Journal and Controls panels. Touch players can attempt a locked gate. The freeze covers camera, movement, contacts, hazards and per-course anchors, with 20 mutation tests. The camera check asserts the expected framing and adds 12 landing captures.
- **Playtest follow-up (`be7f371`, `b28c3ae`, `453b4e4`).** The game announces `Progress saved.` when pending progress becomes durable. The Timber Trail launch lesson is hidden while Pip is airborne. The controller Continue check observes the whole spawn fall.
- **Merge with `main` (`61adf95`).** The ART-01 Pip specimen files and the patched lock entries. No game, route or check file changes.

## Stage 6 source review follow-up

The source review at `a36eb82` identified defects in save-retry focus, controller navigation, touch gate refusal, and the automated freeze and camera checks. The remediation is `3196351` and `31c085f`. Its final gate is recorded above, on `61adf95`. The `eda59bf` run below is historical.

The [version 2 freeze](m2-graybox-freeze.json) preserves the version 1 values and adds coin and enemy anchors, hazard and mastery configuration, movement and chase-camera tuning, route landmarks, and replay starting conditions and expectations. Material and decorative changes remain available for the art pass. The camera report checks projected target points and landing and contact disc centers against HUD rectangles. Landing footprints still require visual review.

The owner signed the freeze on `61adf95` on December 11 with the human graybox rows waived. See the [freeze record](m2-graybox-freeze.md) and the [matrix](m2-graybox-matrix.md).

## Earlier Stage 6 candidate — `eda59bf` (historical)

**Candidate:** `eda59bf0fb8b2b41f54caaf6cf87fdb9a8c5d1ed`, the Stage 6 interface on Draft PR #1 (`8b0e977` plus `da95233`, `00ac40f` and `eda59bf`). **Disposition:** the automated Stage 6 gate passed 15 of 15. Human graybox testing, owner review, and the geometry freeze are **not done**. M1 was accepted on `c06ff71`. The M2 vertical slice is not accepted, and this record authorizes no merge, release, or Stage 7 work.

`npm run verify:m2` ran unmodified on December 11, 2026, 09:55:08-10:06:54 UTC. It used a fresh detached checkout at `C:\Users\htper\starstep-worktrees\m2-candidate-eda59bf` on Windows x64 10.0.26320, Node 24.15.0, npm 11.13.0, cached Playwright Chromium, and software WebGL. The runner recorded `passed: true`, `checkoutUnchanged: true`, and `milestoneM2Stage6: "automated Stage 6 checks passed; human graybox and owner review still required"`. Logs and screenshots are local artifacts, not checked in, under `artifacts/game-qa/eda59bf0fb8b2b41f54caaf6cf87fdb9a8c5d1ed-2026-12-11T09-55-08.212Z/` in that checkout.

| Check | Result |
| --- | --- |
| Install, typecheck, lint, production build | Passed. |
| `npm test` | 435 passed: 213 script, 59 library and 163 game tests. These include all 11 crests by input-only replay with reload; the 5,460-tick eight-crest replay with its acquisition ticks; the 4,902-tick M1 camera audit; the 13 contact episodes; and the freeze comparison. |
| `verify:game` | Passed. |
| Alpha browser smokes (dev and production) and the eight M1 browser scenarios | Passed. The M1 controller scenario now expects `Course Journal` after D-pad down from `Resume` (S6-2). |
| `course:check` | Passed: 11 crests, all four courses reachable, no findings. |
| `freeze:graybox` (diff only) | Unchanged against the proposed baseline. 4 courses, 14 legal replays. |
| `camera:m2` | 26 fixture cases for 13 sightlines with 0 near-plane violations. 52 real-HUD captures with no hidden target; live projections are within 0.0053 px of the locked pixels. [Review](m2-camera-hud-review.md) |
| `ui:m2` dev | 17 of 17 scenarios. HUD area is 4.92% at 1280 × 800 and 5.46% at 1280 × 720, measured with the save warning, reds tracker, `Not saved yet` and a lesson showing. |
| `ui:m2` production | 16 of 16 scenarios; the posed announcement scenario is dev only. HUD area is 3.06% and 3.40%. Dev-only `pose`/`project` hooks are absent. |

What changed after the first Stage 6 commit, `8b0e977`:

- The title button activates once per transition. The return confirmation says unsaved progress stays for the session.
- The first-checkpoint recovery lesson waits behind the Meadow first-terrace lesson instead of being overwritten. This is presentation-only and outside `replayState()`.
- New tests cover announcements, the merged-save gate count, replay-field exclusion, and the queued start.
- `ui:m2` now blocks both WebGL kinds, checks all 11 Journal rows, the muted/reduced-motion run, checkpoint and crest announcements, and a held Enter. It counts hub loads with a trace.
- The camera HUD checker follows the locked in-frame disposition. SK-V01 at 390 × 844 is locked outside the viewport.

**`docs/verification/m2-graybox-freeze.json` is a proposed baseline, not an accepted freeze.** It is regenerated and signed only after the [human graybox matrix](m2-graybox-matrix.md) and owner review. *Superseded on December 11: the owner signed the freeze on `61adf95` with the human rows waived. See the [freeze record](m2-graybox-freeze.md).*

### Still required before the freeze, as recorded on `eda59bf`

1. Owner confirmation of the 52 HUD frames. The agent has reviewed every frame; see the [camera review](m2-camera-hud-review.md). No HUD-hidden landing. The notes to confirm are the portrait arrival arrow under Pip until he steps, the grounded MR-V02 pose with no airborne disc, and the MR-V04 hedge sitting outside the locked frame. **Outcome:** waived by the owner on December 11. An agent reviewed all 64 captures of the final candidate.
2. Human graybox sessions on this SHA: keyboard and mouse, a physical controller, and iOS Safari and Android Chrome in both orientations, with no open P0/P1. Use the [kit](m2-graybox-test-kit.md) and [matrix](m2-graybox-matrix.md). **Outcome:** waived by the owner on December 11. One partial keyboard-and-mouse session ran on `31c085f`. None ran on this SHA or on `61adf95`.
3. **qlty triage (done, decision open).** The hosted report needs a signed-in account, so it was reproduced locally with qlty CLI 0.680.0 (`qlty init -y`, then `qlty check`; the temporary `.qlty/` config was removed). Every finding on the changed files is `prettier:fmt`. With `--no-formatters`, qlty reports **no issues**, and `npm run lint` and GitGuardian are clean. The repo is not Prettier-formatted: **181 of 251** tracked files differ from the project's own `.prettierrc` on an LF checkout, including files untouched by Stage 6. This predates Stage 6 and is a project-wide style decision, not a Stage 6 defect. The owner should either run `npm run format` as its own commit before merge (a new SHA and a full `verify:m2` rerun) or disable the formatter plugin in the qlty project settings. Do not reformat inside the Stage 6 candidate. **Outcome:** still open. Nothing was reformatted, and the triage was not repeated for the commits after `eda59bf`.
4. Owner sign-off of the freeze SHA, then `npm run freeze:graybox -- --write` and `m2-graybox-freeze.md`. Any defect fix produces a new SHA and requires the affected checks again. **Outcome:** done on `61adf95` on December 11. `--write` produced no change. [Freeze record](m2-graybox-freeze.md)

## Previous candidate — `397e2d2`

**Candidate:** `397e2d28dd23b2fdb40f33bd332549712b45886a` (Stages 2-5 from `9a9eed9`, the background-audio follow-up `5e9c5d9`, and evidence records). **Disposition:** the unmodified clean local gate passed 10 of 10 on December 11. Neither M1 nor the M2 vertical slice is accepted.

**Candidate:** `397e2d28dd23b2fdb40f33bd332549712b45886a` (Stages 2-5 from `9a9eed9`, the background-audio follow-up `5e9c5d9`, and evidence records). **Disposition:** the unmodified clean local gate passed 10 of 10 on December 11, and the lost evidence was restored by a green rerun the same day (below). M1 was explicitly accepted by the owner on December 11 (see the [device matrix](m1-device-matrix.md)); the M2 vertical slice is not accepted.

## Clean local gate

`npm run verify:m1` ran on December 11, 2026, 04:49-04:54 UTC, in an isolated clean Windows x64 checkout (10.0.26320, Node 24.15.0, npm 11.13.0). The runner recorded `checkoutUnchanged: true`, `passed: false`, and exit code `1`. Nine of ten steps passed. The run summary and logs (`artifacts/game-qa/9a9eed9a183f24498cb8530301c28de699fded09-2026-12-11T04-49-53.319Z/`) were local artifacts, not checked in, and were deleted in the December 11 worktree cleanup.

| Check | Result |
| --- | --- |
| Install, typecheck, lint, production build | Passed. |
| `npm test` | 209 of 211 script tests passed. The two linked-CLI cases failed before the command under test ran. The npm chain stopped at the script tests. |
| `verify:game` | 59 library and 139 game tests passed, including input-only acquisition and durable reload of all eleven crests and the historical eight-crest replay. |
| Browser | Cached Playwright Chromium `156.0.8078.4` used. Development and production smokes passed at desktop, portrait, and landscape sizes. All seven M1 browser checks passed on this **M2** checkout, including controller/touch emulation, 20 post-warm-up renderer transitions, and five remounts. Software WebGL is not physical-device or timed-soak evidence. |

### Why the Windows gate is blocked

Both `scripts/with-app-env.test.mjs` and `scripts/check-auth-invariant.test.mjs` are unchanged from `origin/main` as of this run. They call real Node entry points through a linked `scripts` directory. In this verification environment the link is created, but Windows refuses to traverse it. The wrapper test exits with `MODULE_NOT_FOUND`; the auth test sees exit `1` from Node instead of exit `2` from its own unavailable-server diagnostic.

Explicit directory symlinks and NTFS junctions failed the same way from both workspace command runners. A minimal junction and its target in the **same temporary directory**, read without using Node or either CLI, produced OS error `448` (`ERROR_UNTRUSTED_MOUNT_POINT`). This identifies the constraint in this environment, not a demonstrated regression in the wrapper or a generic Windows failure. No link assertions, fixtures, or host protections were changed. Repeat both tests and the unmodified clean gate in an approved Windows verification environment that supports directory-link traversal before declaring the gate green.

### Audio lifecycle follow-up

The clean rerun on `5e9c5d9bf28ea73d67823889c915a85d86d2464b` still passed nine of ten steps (`checkoutUnchanged: true`). Only the two linked-entry tests failed; all eight browser lifecycle scenarios, including the new synthetic hide/suspend/resume regression, passed. The original candidate and both remote refs were left unchanged. The follow-up summary and logs (`artifacts/game-qa/5e9c5d9bf28ea73d67823889c915a85d86d2464b-2026-12-11T05-10-57.048Z/`) were deleted in the December 11 worktree cleanup.

### Green rerun where links can be traversed

The unmodified `npm run verify:m1` passed on `397e2d2` on December 11, 2026, 05:42:00-05:46:10 UTC, in a fresh detached clean checkout on the same Windows workstation (10.0.26320, Node 24.15.0, npm 11.13.0). It ran from a different local command runner, where a minimal NTFS junction was readable from PowerShell, Node and `cmd`. The runner recorded `passed: true` and `checkoutUnchanged: true`.

- All 211 script tests passed, including both linked-entry tests. 59 library and 139 game tests passed.
- All eight M1 browser scenarios passed, including the synthetic background-audio check. The rendered camera passed 14 obstacle cases with zero near-plane violations across 4,902 of 5,460 campaign play ticks. The resource fixture completed 20 transitions and five remounts under software WebGL.
- No test, fixture, or host protection was changed. Error 448 belongs to the earlier command runners, not the candidate. The run summary and logs (`artifacts/game-qa/397e2d28dd23b2fdb40f33bd332549712b45886a-2026-12-11T05-42-00.000Z/`) were deleted in the December 11 worktree cleanup. **Evidence restored:** the unchanged `npm run verify:m1` reran on `397e2d2` on December 11, 08:59–09:04 UTC, again passing 10 of 10 (211 script, 59 library, 139 game tests; all eight browser scenarios) with `checkoutUnchanged: true`, in a fresh detached clean checkout that was removed afterwards. [Restored gate summary](../../artifacts/game-qa/397e2d28dd23b2fdb40f33bd332549712b45886a-2026-12-11T08-59-29.278Z/summary.json)

An earlier attempt at 05:40 UTC ran inside a worktree whose `node_modules` was held open by a running preview server. It stopped at `npm ci` with `EPERM`, produced no test results, and is superseded. Its summary was deleted in the December 11 worktree cleanup.

## Supplemental M2 evidence

- `npm run camera:m2` passed 26 rendered cases for 13 locked sightlines, the wall-lane sweep, MP04 and MP00B airborne landing checks, restoration disposal, and the crest/save-warning flow. The camera and crest evidence (`artifacts/game-qa/m2-camera-9a9eed9/`) was deleted in the December 11 worktree cleanup. The rendered camera fixtures do not review the future Stage 6 HUD or prove physical traversal.
- The combined Skykeep/Meadow `course:check` found no static issues and matched the original 5,460-tick replay's acquisition ticks, terminal state, and restored crest set. The camera and combined course checks were run with only documentation/concept changes in the worktree; the full gate above was clean.
- The asset-contract check passed. The editable [1920 × 1080 Meadow frame](../preproduction/meadow-rise-keyframe.svg) rendered at native and narrow sizes without console errors. That render check is not physical geometry evidence or a runtime asset. The live label is staging only: non-rest pitch 0.22 rad against rest pitch 0.32 rad, and a non-canonical costume. It is not an approvable composition and it does not satisfy D8.

## Decisions recorded December 11

- **M1 accepted.** [M1 acceptance](m1-device-matrix.md) on candidate `c06ff71` (`8cca79b` plus the audio backport) was recorded explicitly by the owner on December 11, after the designated independent evidence review, the HUD/CPU review, and ratification of the §11 budgets with their recorded limitations. Touch, keyboard/mouse, controller, Android, and the audible background-audio check are covered by owner waivers recorded as waivers, not passes. Synthetic lifecycle checks do not measure audible output.
- **Stage 6 authorized.** Following the recorded M1 acceptance and the restored green gate on `397e2d2`, the owner authorized the [Stage 6 interface and graybox spec](../superpowers/specs/2026-12-10-m2-stage6-interface-graybox.md) for implementation. Geometry freeze and a corrected rest-pitch Meadow reference are separate Stage 7 entry conditions. D8 remains open. MR-KF01 is not that reference. Main merge, cleanup, deployment, and release remain separate decisions.
- **Stage 6 closed.** Late on December 11 (local time; December 12 UTC) the owner directed that the remaining human sessions and the owner's HUD review be skipped and that Stage 6 be closed: rerun the gate, record the results, sign the freeze on the gated SHA, mark Draft PR #1 ready, merge it into `main`, and hand off to Stage 7. The skipped human graybox rows and the owner's HUD confirmation are recorded as waivers, not passes. D8 remains open. Deployment and release remain separate decisions. [Freeze record](m2-graybox-freeze.md)
