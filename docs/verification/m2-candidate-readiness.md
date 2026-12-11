# M2 candidate readiness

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
