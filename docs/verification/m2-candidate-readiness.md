# M2 candidate readiness

**Candidate:** `9a9eed9a183f24498cb8530301c28de699fded09` (Stages 2-5). **Disposition:** gameplay foundation verified by replay; full local gate blocked. Neither M1 nor the M2 vertical slice is accepted.

## Clean local gate

`npm run verify:m1` ran on December 11, 2026, 04:49-04:54 UTC, in an isolated clean Windows x64 checkout (10.0.26320, Node 24.15.0, npm 11.13.0). The runner recorded `checkoutUnchanged: true`, `passed: false`, and exit code `1`. Nine of ten steps passed. [Run summary and logs](../../artifacts/game-qa/9a9eed9a183f24498cb8530301c28de699fded09-2026-12-11T04-49-53.319Z/summary.json) are local artifacts, not checked in.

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

The clean rerun on `5e9c5d9bf28ea73d67823889c915a85d86d2464b` still passed nine of ten steps (`checkoutUnchanged: true`). Only the two linked-entry tests failed; all eight browser lifecycle scenarios, including the new synthetic hide/suspend/resume regression, passed. The original candidate and both remote refs were left unchanged. [Follow-up summary and logs](../../artifacts/game-qa/5e9c5d9bf28ea73d67823889c915a85d86d2464b-2026-12-11T05-10-57.048Z/summary.json).

## Supplemental M2 evidence

- `npm run camera:m2` passed 26 rendered cases for 13 locked sightlines, the wall-lane sweep, MP04 and MP00B airborne landing checks, restoration disposal, and the crest/save-warning flow. [Camera and crest evidence](../../artifacts/game-qa/m2-camera-9a9eed9/). The rendered camera fixtures do not review the future Stage 6 HUD or prove physical traversal.
- The combined Skykeep/Meadow `course:check` found no static issues and matched the original 5,460-tick replay's acquisition ticks, terminal state, and restored crest set. The camera and combined course checks were run with only documentation/concept changes in the worktree; the full gate above was clean.
- The asset-contract check passed. The editable [1920 × 1080 Meadow keyframe](../preproduction/meadow-rise-keyframe.svg) rendered at native and narrow sizes without console errors. It is an art-direction proposal, not approval, physical geometry evidence, or a runtime asset.

## Decisions still open

- [M1 acceptance](m1-device-matrix.md) needs a reviewed candidate, complete corrected reference-device soak, human playthroughs and real background audio validation, and budget ratification. The M1-only backport passed the synthetic lifecycle checks; it did not measure audible output.
- [Stage 6 interface and graybox spec](../superpowers/specs/2026-12-10-m2-stage6-interface-graybox.md) is ready for review. Implementation remains gated by M1 acceptance and the clean local gate. Geometry freeze and Meadow concept approval are separate Stage 7 entry conditions.
