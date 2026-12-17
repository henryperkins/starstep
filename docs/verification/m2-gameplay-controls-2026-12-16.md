# STARSTEP M2 gameplay and controls verification

December 16, 2026 · [D01–D03](../superpowers/plans/2026-12-15-m2-and-16-crest-m3.md) · Illustrated study with the craft Pip model

The clean baseline finished red. On the edited working tree all 986 automated tests, 16 journeys, eight M1 browser regressions and the 47 development and 40 production UI cases passed. Full lint retains one pre-existing error. Physical qualification and owner acceptance remain open.

## What changed

- Interrupting the summit reward with Escape used to leave the jump lesson on screen. Resume now gives the same ring explanation and subsequent objective as Continue exploring. The simulation prepares guidance while the crest ID is available and freezes the hint timer during pause.
- Disconnecting a controller releases its holds. A replacement must return to neutral before commanding gameplay or a menu, including a replacement in the same controller slot between polls. Keyboard input continues to work. Canceling a pointer discards only that drag’s unconsumed movement. Losing focus or changing modes still clears pending movement.
- Clicking panel text keeps the remembered action focused without scrolling the panel. If system motion settings disable the focused Smart Follow option, focus moves to Free Camera. Menu controls retain a visible 2 px outline when changing from pointer to D-pad on light and dark surfaces.
- Refreshed the four affected runtime hashes in `scripts/stage7-assets/playable-art.json` using LF text. The signed graybox, six authored route modules, historical pins, thresholds, camera parameters, movement constants and V1 format are unchanged.

## Comparison and provenance

The clean checkout and the edited checkout both started at `b32ca4bb0a87261c523cf351d43fd5cf6e213805`, tree `3b611ab6fa716d8658d9ca5072f08b7946d320e0`. The edits are local to `codex/m2-gameplay-controls`. The SHA alone identifies the base. Match the working changes with the patch and source digests below.

Windows x64, Node 22.24.0, npm 11.13.0 and Chromium. Two isolated worktrees kept existing private environment files and earlier evidence out of the runs. Auth was disabled for the game and no database URL was set. Accelerated WebGL reported an NVIDIA GeForce GTX 1070 via D3D11. Camera fixtures and the baseline M1 browser suite used software WebGL. Browser touch and controller fixtures simulate input.

Local evidence lives in `artifacts/game-qa/m2/20261216-1517-controls/` and is ignored by Git. All evidence names below are relative to that folder. The clean verification run was copied into `baseline-verify/`. All 488 file hashes matched the original. `baseline-verify.sha256` indexes the copy.

| Identity | SHA-256 |
| --- | --- |
| Clean source | `b10628fe7e4cad92a3a52b861428e484abd79adb4ec9ccc9fc04e6ee2df5af51` |
| Clean build | `f27b9769fd16c33c3f057b78ae9116c971516b62b9248f7b81b043364c2fe599` |
| Working source patch and isolated copy, `source-04.patch` and `qa-04.patch` | `f0749421bf2fda9e155d530010a53fe9498aa3a21c14984d1fb4c7487f47f08f` |
| Tested source, `review-04.json` | `3dd429ab67f4c97a15b58f4243c2e9ab675e8a2516532ad4c039b7497b588be3` |
| Fresh build, `pair-01/pair.json` | `ad1511b91b7eea5a5c39f0cc2bb9529be46a82c0d32d802ec25aacd720b6f319` |

The source patch covers `scripts/` and `src/`. The UI runner hashes its build inputs as bytes. The isolated copy used LF for the changed files. Comparison of the two Git diffs normalized Windows line endings. The final verification record sits outside the build inputs.

## Clean baseline

`npm run verify:m2 -- --accelerated-ui` finished **red** on the unmodified checkout with 13 passes, three failures and one blocked comparison. `baseline-verify/summary.json` records `checkoutUnchanged: true`. Course checks, freeze, typecheck, all 981 tests, separate game tests, build, both basic browser passes and camera checks passed. The independent `baseline-journeys/` run passed all 14 cases.

| Failure | Follow-up and evidence |
| --- | --- |
| Repository lint | The existing `no-unsafe-finally` error at `.agents/skills/web-game-playtest/scripts/playtest.mjs:265` recurred on the edited checkout. The installed helper and lint rules are unchanged. |
| M1 browser checks on the M2 baseline, 7/8 | Portrait double-tap reset missed its camera assertion. The original trace ends before the taps. A repeat on the unchanged source recorded two canvas taps 296.3 ms apart, one reset edge and a projected landmark shift from −49.09 to +148.36 px. See `baseline-repeat-01/portrait/`. A separate intermediate diagnostic measured 233.1 ms. Both are within the 320 ms limit. The cause of the first failure is inconclusive. |
| Development UI, 46/47 | Chromium reported `net::ERR_NO_BUFFER_SPACE` in `muted-reduced-motion`. That case passed alone on the same clean source in `baseline-repeat-01/ui/`. Production passed 40/40. The original comparison remained blocked. |

The two focused repeats used the original checks with case selection. The portrait diagnostic added passive pointer timestamps, positions, targets, camera offsets and replay retention. It kept the gesture and assertion intact. No gesture threshold, timeout or pass condition changed.

## Signed gameplay

The four courses remain Skykeep, Meadow Rise, Ring Isles and Ember Stair in that order, with gates at 0, 1 and 3. The live [freeze](m2-graybox-freeze.json) matched the signed manifest at `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`. Every route below passed on each checkout. Across 30,720 ticks the per-route hashes of simulation replay state and the recorded V1 outputs matched. This compares the two December 16 runs. The older revision supplied the signed definitions.

`baseline-signed.log` and `after04-signed.log` both have SHA-256 `b94d7d514f78589a9b619c6de9a23c12bd98b3cfc5f8516a99b135d86460b944`. The adjacent scripts record how the comparisons were produced. The campaign tests acquired all 11 crests through real gates and reloaded them. The eight original objectives, V1 compatibility and both camera modes also have dedicated regression tests.

| Signed route | Ticks | Definition | Signed route | Ticks | Definition |
| --- | ---: | --- | --- | ---: | --- |
| alphaRoute | 1,534 | `83bd6ec6` | m2Entry | 259 | `5262815b` |
| roofRoute | 2,012 | `7a729468` | m2LegacyCampaign | 5,460 | `8f24f9a9` |
| meadowRoute | 2,753 | `490f15d1` | m2LongPractice | 383 | `10464b32` |
| ringRoute | 4,271 | `6223c021` | m2Lookout | 299 | `e98d7476` |
| emberRoute | 5,460 | `481ef38f` | m2SummitPortal | 646 | `caf52f4e` |
| m2Campaign | 6,508 | `32f1765d` | m2TimberTrail | 608 | `c26955d5` |
| m2Courtyard | 142 | `17b331db` | m2WallPractice | 385 | `eb8eb6a8` |

## Updated working tree

| Check | Result | Local evidence |
| --- | --- | --- |
| Full tests | 986 passed, zero skipped. 590 script, 59 library and 337 game tests. | `after-tests-05.log` |
| Course, freeze and types | Passed. The freeze reports four courses and 14 legal replays. | `after-course-05.log`, `after-freeze-05.log`, `after-typecheck-04.log` |
| Lint | Changed TypeScript and JavaScript passed. Repository lint still fails on the existing helper. | `after-changed-lint-04.log`, `after-lint-04.log` |
| Inventory and asset contracts | Both roots passed. 150 source files, 57 approved dispositions, five additional bindings and zero production deliveries verified. | `primary-04-*`, `qa-04-*` |
| M1 regression on edited M2 | All eight accelerated browser cases passed, including portrait and landscape reset, controller, storage, graphics loss, background audio, camera and resources. | `after-m1-02/m1-browser-summary.json` |
| First visit and recovery | 16/16 accelerated journeys. Two interrupted reward branches extend the 14 browser cases. The signed route count remains 14. | `after-journeys/m2-ui-summary.json`, input logs and captures |
| Camera | Passed 26 cases across 13 sightlines, four campaigns covering 23,564 play frames, both Lookout touch replays and 64 HUD captures. | `after-camera/` |
| Fresh UI comparison | 47/47 development and 40/40 built preview cases passed on one fresh build. The source and output digests remained stable. | `pair-01/pair.json`, `ui-dev/` and `ui-production/` beneath it |
| Render and interaction | Desktop and mobile passed in development and preview with no reported console or page errors or horizontal overflow. The one-second mobile preview sample showed loading. The settled captures show Pip, the title actions and the playable HUD. | `smoke-*.log`, `smoke/` |

### What the checks establish

- Both cameras cover a fresh west approach, the zero-crest Meadow gate, recovery, summit, return and reload. The journey set includes denied storage, Lookout Lesson first, quiet return choices and the muted summit → Reds → return route. The edited Smart Follow and Free Camera interruption captures show the ring cue and reload into Skykeep with one saved crest.
- The C2 trace shows health falling from eight to six before grounded play resumed on support 2. Seven reds, checkpoint rank 2 and the summit crest persisted. Damage and landing sample indices were 140 and 144 in development, 140 and 144 in the built preview. The negative controls in `scripts/m2-journey.test.mjs` reject crossing the support without damage and stopping before recovery. The simulation suite covers clue progression, the hedge route, Lookout, both Timber retry surfaces, interrupted attempts, checkpoint rank and confirmation choices.
- `controls-probe-01.json` exercises same-slot replacement, a disconnected pad still present in the array, a different slot and an unrelated disconnect. It also checks reset boundaries at 320 and 320.1 ms between taps and 240 and 240.1 ms per tap. It supplies deterministic input directly to the game and cannot establish how the original browser taps arrived.
- Both UI runs covered 1280×800, 1280×720, 320×568, 360×800, 375×667, 390×844, 393×852 with a 47 px top inset, 430×932 with a 59 px inset, 844×390 and 640×360. Each measured 216 touch targets and 408 HUD color samples across those layouts. The target checks passed for 44×44 CSS px, overlap and reachability. Minimum sampled ratios were 4.594∶1 against 4.5∶1 and 3.581∶1 against 3∶1. Desktop HUD coverage was 5.343% and 5.936% in the development warning scenes and 3.472% and 3.858% in the built Skykeep scenes. The limit is 20%.
- I inspected all 64 HUD captures at 640×360 and 390×844. The portrait SK-V01 start leaves the Meadow gate center outside the frame. A left arrow is visible and the gate appears on the west approach. The Timber Trail jump, retry and braked landing show different outcomes. The MP00B grass catch is framed tightly. Part of the MR-V06 landing ring reaches the touch button area in portrait, and peripheral enemies or markers can sit behind controls. The checked landing centers and primary actions stayed visible. Keep these views in the physical review.
- Camera geometry and campaign summary files matched the baseline byte for byte. The HUD captures are timed poses and differ between runs, including sampling ticks and projected coordinates. Some use keyboard input with touch controls displayed or carry cues between poses. Use the actual route and UI runs for input-specific language. See `camera-compare.json` and `after-camera/m2-camera-hud.json`.

### Failed attempts and recovery

`red-input*`, `red-reward.log`, `red-browser/` and `red-browser-02/` retain the failing regressions. An independent review of the intermediate patch identified the same-slot menu activation, missing mixed-input focus ring, pending drag loss and checkout-specific hashes. These cases were reproduced and rechecked with `green-input-02.log`, `green-browser-02/`, the final suite and both inventory runs. Earlier inventory results in `after-inventory.json` and `verified-inventory.json` describe intermediate states.

The first accelerated M1 attempt stopped at a development server lock. After that temporary server stopped, the repeat used a fresh directory. Two server tests in `after-tests-04.log` overlapped the baseline production preview on their fixed test port. The final suite ran after that port was free. The original failures remain available.

The baseline and edited development servers both reported an aborted request and a Pip texture warning. In the four-case repeat, the warning in `dev-05.log` coincided with the setup reload in `graphics-loss-discard` before Pip had finished loading. The next page and the page after graphics recovery both reached `craft`. All four final `pagehide` observations have one canvas with `craft`. See `graphics-trace-01/*/timeline.jsonl`. This timing suggests a load interrupted by navigation. It does not establish the underlying cause of each server message.

### Reproducing the checks

Use a clean isolated checkout for `npm run verify:m2 -- --accelerated-ui`. For the working copy, keep the source patch and use separate empty evidence directories for the accelerated M1 browser check, `npm run journeys:m2 -- --accelerated`, `npm run camera:m2` and `npm run ui:m2 -- --accelerated`. Run the full `npm test` separately from the baseline preview. `audit-02.mjs` reads the results in the local evidence directory and generated `verification.json`. The smoke check used a Windows path mapping for imports, screenshot output and brand detection. The adapted scripts are saved beside their logs.

### Scope and preservation

The locked M1 checkout, branch `alpha/m1-acceptance-candidate` and tag `m1-candidate-c06ff71` still point to `c06ff71c94387912557a25b7dfbd367e0e76e365`. The unique `codex/iphone-high-default` branch remains at `afb9fbea1d5ebc1bef083626ea620b23dc832568`. The two isolated worktrees and their evidence were retained. Main still points to the original base.

These results cover local gameplay, controls and accessibility checks. Physical phones, a physical controller, screen-reader speech, thermal or performance qualification, uncoached player discovery and owner decisions remain open. No production candidate run, rollback qualification, milestone acceptance, publication or M3 work was performed. The earlier [camera review](m2-camera-hud-review.md) and [production ledger](../preproduction/stage7/phase-acceptance.json) keep their original scope.
