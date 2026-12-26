# ART-02 reconciliation — evidence record

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

**December 13, 2026 · Documentation and investigation only** · [Proposed v0.4.1](../preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) · [Audit](../preproduction/stage7/playable-art-audit.md) · [Trial packet](../preproduction/stage7/art-02-review.md) · [Camera and controls](../preproduction/stage7/camera-controls-review.md)

**ART-02 remains open.** The owner accepted the visuals of one local Skykeep build with provisional A. The approved four-proxy experiment still needs physical phone results and a profile selection. The full playable review, camera and controls, certification, assignments and general release remain separate. The A/B *gate names* are proposed. Either material treatment can be tested under ART-02A.

## Decision evidence

At intake, `codex/skykeep-visual-completion`, its tracking ref, remote branch and remote `main` resolved to `5b2bf93b17de505967c5326b1d22eee08937d4b9`. There were 58 modified and 19 untracked files with individual paths counted, none staged. Existing local work included newer art, documents and audio. Distinguish committed history, the independent local review snapshot and the changing working copy.

| Identity | Significance and boundary |
| --- | --- |
| `c06ff71c94387912557a25b7dfbd367e0e76e365` | [M1 accepted](m1-device-matrix.md) December 11 with recorded human, touch and audio limitations and waivers. Preserve their exact scope. |
| `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961` | [Signed Stage 6](m2-graybox-freeze.md) runtime. The remaining keyboard/mouse, controller, both mobile platforms, denied storage, uncoached measures and owner HUD confirmation were waived for that decision. No device passes carry forward. |
| `aa2a85dfc871e3716da096a3e449cba7a7ebbff2` | Smart Follow, held-direction controls and illustrated gameplay including Skykeep and Pip. A successor implementation. |
| `cf07bcbdbceced0de53e92c314bd1909b6129846` | Playable art required for each remaining phase. Identifiable local experiments can differ from the signed baseline. |
| `5b2bf93b17de505967c5326b1d22eee08937d4b9` | Committed touch redesign and Pip glyphs. 37 playable manifest entries. Called **head** below. |
| `8c795d6582bcc753e9276341ab59a59fb9be045e` | Local review snapshot, direct child of `5b2bf93` in a separate repository. 38 playable entries. Called **reviewed** below. This identity cannot be reconstructed from a branch name or current working files alone. |

The pre-existing **local** [owner record](../preproduction/stage7/owner-decisions.md) adds the ART-02 sequence, a December 13 authoring and integration exception for 24 K/KP requirements with provisional A, and a Skykeep visual decision. Shared work is covered only for its Skykeep use. The owner’s first response was “The visuals” and the separate decision was “Accept the Skykeep visuals for this build”. No specific unfinished location was named. Preserve these exact statements. Do not infer an additional reaction, selection, phase closure, rights confirmation, other production work or release. The historical review spans more of the hub than the proposed opening and does not itself qualify the selected-profile transition into Meadow.

Local evidence is stored separately from Git. The review root is `artifacts/game-qa/skykeep/review/skykeep-8c795d65/`. The accompanying local account is `docs/verification/skykeep-visual-review.md`. Recomputed raw SHA-256 values follow.

| Review file | SHA-256 |
| --- | --- |
| `owner-verdict.json` | `3995c0a3503c40de2535d1ee19ca727320e062db902c2fd2603eb000b9cf9854` |
| `STARSTEP-Skykeep.html`, file named in the decision | `32268cc2b66e17dc87c92d0152ccd77cf68a85be6771bd2afa37bcb07269b370` |
| `as-reviewed.html`, retained separately | `5b17ece5c02f8e308f92fa8a22f4321d251ad4ba469c1e859fefc23dace523da` |
| `kit/kit.json` | `a6999175c7ecb6093a89009c9939b80d25a17457d34cfae35e54e6ab9fc378c2` |
| `profile/profile.json` | `d56c9dd0cb13c466414bff02cc16507a3088e8d892088170f25a232cb899f320` |

Use the original [v0.4 contract](../preproduction/STARSTEP-Art-Production-Contract-v0.4.md), [index](../preproduction/README.md), [signed manifest](m2-graybox-freeze.json) and [catalog pins](../../scripts/stage7-assets/pins.json). The pinned contract SHA-256 with LF text is `3994a1781feaf0c10f2bc765337d99ab6e2ee4e7517ffba546b696ea1b92a9e6`. The freeze manifest SHA-256 on the same basis is `7e2a8e7300d42bd709ac1f6d880debfcf3a3b969608959cabf751ec378f61704`. Keep links in live entry points without editing those pinned bytes.

[Order approval](../preproduction/stage7/asset-inventory.json) and the [playable manifest](../../scripts/stage7-assets/playable-art.json) have different purposes. The latter identifies the candidate alongside the signed sources. SHA-256 below uses UTF-8 `JSON.stringify(parsedManifest)` in original key order. See the [per-file audit](../preproduction/stage7/playable-art-files.csv) for byte and text bases.

| Group | Entries | Manifest identity |
| --- | ---: | --- |
| head | 37 | `29014fcd3085a015a3aac2aea40fc4f902b0600d3888b5db2f0c7c8a620eeb04` |
| reviewed | 38 | `6d4e46152007980e5c43096b8bcf68a8bb1eaa7aef99423854b4c51340b202f1` |
| latest · 15:37 UTC | 46 | `43160f3158f914dfd92539e06cb1439777fbcb61bf7fa49a8eda2d01d44d3f8a` |
| sound · 15:56 UTC | 46 | `b751352b14de0e055e4a988369fa75d1e8c27d1b9926f7f60b4f0930f8a49133` |

## Checks run in this session

**Evidence root** — `artifacts/game-qa/art02-reconciliation-20261213T150933Z/`. Each command group has `<group>/summary.json` with UTC times, SHA, before/after status, commands, exit codes and log digests. The checks ran on Windows x64 in detached isolated clones with disposable home and temp directories, an environment allowlist and no project environment file, real credentials, database or personal saves. Node 22.17.0 and npm 11.13.0, Three 0.187.0, Lucide React 0.510.0, glTF Validator 2.0.0-dev.3.10. Separate kit rebuild version below.

- **head** and **reviewed** ran from clean clones. **local**, **latest** and **sound** identify three isolated copies of in-progress source, scripts and package changes over head at 15:21, 15:37 and 15:56 UTC. Their input manifest hashes identify snapshots only. None is an approved candidate or a commit. The last two manifests distinguish the identical LF content of the frozen JSON, inventory and lock from checkout line endings.
- `local-inputs.json` SHA-256 `5783c7a55989d4bd3a5cb9e00524b754742604f85b6a457ddd90cb7fa19d49fe`. `latest-inputs.json` SHA-256 `dbb6abdc6fc8306319e4529dcf32a0d3694bd489954b6c856c362b34d430adae`. `sound-inputs.json` SHA-256 `9a2cb1f7fbf3275931b5c1c95b4f6a8ef162272385fbe5d0600777056ba1f2ee`.
- Setup in each group ran `npm ci --offline --ignore-scripts --no-audit --no-fund` and `npm ci --prefix scripts/stage7-assets --offline --ignore-scripts --no-audit --no-fund`, both exit 0. See `<group>-setup`. The six commands below left Git status unchanged within each check group.

| Command | Log per group | head | reviewed | local | latest | sound |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `npm run freeze:graybox` | `freeze.log` | 0 | 0 | 0 | 0 | 0 |
| `npm run asset:check` | `assets.log` | 0 | 0 | **1** | 0 | 0 |
| `node scripts/stage7-assets/inventory.mjs --gate` | `gate.log` | 0 | 0 | **1** | 0 | 0 |
| `node scripts/skykeep/pack.mjs --check` | `basin.log` | 0 | 0 | 0 | 0 | 0 |
| `node --test scripts/skykeep/pack.test.mjs scripts/stage7-assets/catalog.test.mjs` | `focused.log` | 0 · 20/20 | 0 · 21/21 | **1 · 18/21** | 0 · 21/21 | 0 · 21/21 |
| `npm run test:game` | `game.log` | 0 · 230/230 | 0 · 238/238 | 0 · 244/244 | 0 · 245/245 | 0 · 247/247 |

- **Passed** — four courses and 14 replay identities unchanged. Basin packed bytes, bounds, named parts and Three/Meshopt decode passed. Preserve the validator’s informational unsupported-extension and unused-object messages. No skipped game tests. Passing inventories verified 111, 112, 119 and 119 files respectively. All return `readyForProduction: false` with 57 approved orders, five bindings, seven holds, zero submitted receipts, measured production transfers or certified deliveries.
- **Failed on the earlier local snapshot** — six candidate digests differed (`game-overlay.tsx`, `game-menu.tsx`, `panels.tsx`, `game.ts`, `sim.ts`, `styles.css`) and `src/game/audio.ts` differed from its then-applicable signed pin. Seven drift findings, 25 dependent implementation findings and three failed catalog tests. The later externally changing working copy included an expanded manifest and sound files. The separate recheck passed. No pins or runtime files were changed by this review.
- **Additional checks** — `npm run freeze:graybox` and `npm run course:check` on the signed checkout exited 0 (`signed/`). `node scripts/stage7-assets/inventory.mjs --full` at head exited 0 (`records/inventory.log`). `node <review-root>/verify-record.cjs` exited 0 for 1,539 retained hashes (`records/snapshot.log`). Rechecked 23 source records and eight compiled files against the retained build, and parsed the reference GLB. See the [measurements and gaps](../preproduction/stage7/playable-art-audit.md).
- **Sound follow-up** — the later audio changes affected the loop loader, its hash, an audio test and the draft source account. `node --test scripts/audio/score.test.mjs` exited 0 with 3/3 file and loop checks in `sound/sound.log`. No audible session or commercial-rights determination was performed. See [source and authorization gaps](../preproduction/stage7/playable-art-audit.md#sound-snapshot).
- **Skipped** — ordinary build with its migration step, full milestone suite, browser and physical play, hosted systems, production import and deployment. No new hardware timing, owner verdict, private save or credential was used. The diagnostic checks below used synthetic data and isolated scripts outside the source tree.

## Documentation checks

- The scoped diff `STARSTEP-ART-02-v0.4.1.patch` uses the ten working documents as found, preserving pre-existing edits. Seven files are new. `patch-proof.json` records the LF-normalized originals, the applied result and patch digest. A fresh temporary index passed `git diff --check`, `git apply --check --index` and reapplication with all 17 files compared to the intended content. This is a review diff against the working documents.
- In a separate isolated copy of `5b2bf93` with those 17 documents, the six checks above exited 0 with 20 focused and 230 game tests passing. The seven Stage 7 asset test files plus `scripts/stage7-materials/checks.test.mjs` ran together via `node --test` and passed 245/245. That set overlaps the focused catalog checks. See `documentation/summary.json`, `documentation/inputs.json` and `documentation/stage7.log`.
- A one-off documentation audit checked links, matching milestone additions, 57 dispositions, five bindings, 23 ART cases, 24 measured hub rows, source hashes, independent pending fields and eight negative controls. It rejected an implied approval, missing verdict, borrowed waiver, premature material, missing control review, single-gate closure, removed order and release. See `documentation-audit.json`. These checks validate this proposed file, without installing an approval mechanism.
- Independent read-only review confirmed the scope of the existing Skykeep decision, legacy playback and tagged-reader boundary, and the controlled installation findings. It supplied no owner, hardware or certification verdict.

## Installation faults

**Reproduced on head and reviewed.** `node --experimental-strip-types ../probe.mjs` exited **1** on each. See `probe.mjs`, `probe-head/installation.log` and `probe-reviewed/installation.log`. The first harness attempt lacked a DOMMatrix shim and was inconclusive. Its separate `*-missing-shim` logs do not count as a game failure.

The probe used the actual [terrain](../../src/game/art/terrain.ts), [mountOpening](../../src/game/art/skykeep-opening.ts) and [World disposal](../../src/game/render.ts) logic, Three and the local Meshopt GLB. It simulated fetch, image decoding, browser canvas APIs and exceptions. It compared both initial texture objects, lawn geometry, fallback visibility, attachment and readiness, then observed basin geometry disposal events after handle and root cleanup.

| Controlled case | Observed result |
| --- | --- |
| Success | Illustrated group attached, fallback hidden, all three basin geometries signaled disposal at teardown. |
| Basin HTTP 503 or a rejected image | Original surfaces retained. Basin fallback visible. A failed fetch produced no parsed basin. |
| Exit during image or basin parse | No late attachment. The successor readiness marker survived. |
| Missing second surface | The first lawn map had already been replaced and its original disposed. The wall and lawn geometry retained their identities. |
| No paving or spring 2D context | Both maps and lawn geometry replaced, originals disposed. State reported fallback with the original basin visible. |
| Forced final group attachment error | Maps and lawn geometry replaced, original basin already hidden, illustrated basin unattached. State still reported fallback. |

In all detached cases with a parsed basin, **zero of three** tracked geometry disposal events fired. This shows a gap in explicit cleanup in the exercised paths. It does not measure a persistent GPU leak, incidence or what a particular device will display. The final attachment exception is synthetic. The mixed state also occurred earlier in the normal installation sequence under missing-resource conditions.

**Before qualification**, obtain separate implementation authority. Prepare replacements off the live tree, preserve previous maps, geometry, material properties and visibility until commit, roll back any partial change, and dispose every unowned result on abort or failure while preserving shared resources. Repeat the fault matrix in a browser with decode failures, quick exits, context loss and repeated transitions. Treat an intentional fallback exercise separately from an illustrated acceptance run.

## Replay compatibility

From the signed, head and reviewed directories, `node --experimental-strip-types --import ./scripts/game-test-register.mjs ../replay-audit.mjs` and a second pass with the three resulting `routes.log.json` paths all exited 0. See `replay-{signed,head,reviewed}/routes.log`, `readers-{signed,head,reviewed}/cross.log` and `replay-comparison.json`. Each route used fresh in-memory storage. Input digest, expected endpoints, per-tick snapshot and replay-state sequence, final state and storage digests matched for all **14 authored routes / 30,720 ticks per revision**. The test compares the serialized state covered by those APIs. It does not compare rendered pixels or prove camera comfort.

Both successor versions of [the authored route runner](../../src/game/diagnostics.ts) explicitly construct `new Sim(undefined, "legacy")`. The matching trajectories establish legacy playback. Live Smart Follow and Free Camera steering need separate testing.

A 165-tick synthetic recording exercised movement, manual look, reset, jump and pause/resume, with a mode switch on successors. The signed writer supplied one untagged V2. Each successor supplied a Smart-start and Free-start V2. Both successor readers accepted all five. The signed reader accepted its own and refused the four tagged files with `unexpected or missing field`. This is a **one-way compatibility limit**. Preserve the old recordings, identify the appropriate reader and obtain the separate behavior decision. This experiment did not replay a full archive or operate a physical controller.

## Material records

Local root `artifacts/game-qa/art02-physical-20261213T050702Z/`. See `kit.json`, `pinned-inputs.json`, `reassembly.json`, `reassembly.log`, `records/desktop.log` and `desktop-recount.json` under the session evidence root. Preserve the signed and fitted conditions independently.

- Rechecked 42 signed inputs and the freeze at `61adf95`, 13 art inputs at `91dd8e99ec6832765ca0ca5a8c212f3934c07d7e`, 19 trial tools and 20 standalone files. Use the signed lock and full-history checkouts with LF bytes. Standalone reconstruction used its recorded Node **24.15.0**, Vite 8.3.4, Three 0.187.0, React 19.3.0 and Playwright 1.64.0.
- `node scripts/stage7-materials/prepare.mjs --game <signed> --art <studies> --out <empty-output>/Device --maps <kit>/Device/assets --fonts <kit>/Device/assets` exited 0. Added the matching `debrief.mjs`, `protocol.mjs` and `device.txt` as `README.txt` to the **new** client. All 20 hashes matched the retained standalone distribution. `lab.js` SHA-256 `0833d024940d06fe6220d46d12ce0a9299853b4de0ca9cb1ec87c041cf552691` and `build.json` `0902a963e1ff336614e15a493ed89b370d890b1997e4f619e72c93da74b24f22`. This does not reconstruct the original combined Device and Touch package, full trial evidence or its historical machine.
- `node Kit/Device/debrief.mjs Results/desktop-signed.json Results/desktop-fit-fresh.json` exited 0. Existing exports identify Edge Beta 160.0.4443.13, GTX 1070 through ANGLE/D3D11, 1920 × 1037 at DPR 1. Each reports A–B–B–A, 1,920 frames, 32 positive cold requests, zero warm transfer and zero geometry and texture counters after each disposal. Confirm operator and conditions independently. These are retained measurements, not new hardware observations.

| Existing export | SHA-256 | Per-pass p95 and use |
| --- | --- | --- |
| `desktop-signed.json` | `d365388b08abaea77a17933274fb105a4724bd600bf4ce1a155ed9121e0d287e` | 18.1–18.3 ms, signed |
| `desktop-fit-fresh.json` | `f4378ff47130e88f93435a63e658e6901e31f066c377ef3d249891aa853d82f5` | 18.1–18.2 ms, fitted only |
| `desktop-fit.json` | `b68537ce057b250f17dec68e5f1c166638357d81e84a5a62526715fa02c0fbc9` | Exclude from cold comparison. All 32 cold transfers were zero. |

The existing `Desktop-session.md` records a visible tab, Balanced power, a 60 Hz display and an open Windows Security alert. Keep those conditions in the comparison record. Each retained cold trial received 1,591,127 B for eight inputs. The five shared grass and timber maps account for 1,082,738 B received versus 1,081,238 B encoded. Review the 632,738 B excess against the shared allowance before reuse. These trial numbers alone cannot establish a whole-game overrun. No phone export was present in `Phone-results` at inspection. Collect signed and fitted runs in both orientations and complete the [physical review](../preproduction/stage7/art-02-review.md#art-02a).

**D8** — A local `ART-MR-V01-61adf95-rest-A-r2.png` measured 1,920 × 1,080 and 2,613,521 B. `Get-FileHash -Algorithm SHA256` and a PNG header check matched `8717400bec81439d276dbbc67c23d234c9fcdea1b8cd7c255c249f357d87432a` (`d8-bytes.json`). The [dated decision](../preproduction/stage7/meadow-reference.json) remains conditional. Recheck at selection. Tested A can activate the existing decision with the effective date recorded. Any other file or treatment requires a new decision.

## Earlier reports only

- [Smart Follow verification](smart-follow.md) records 809 local tests, six eleven-crest campaigns with simulated controller and touch paths, 70,692 framing samples and 71 rendered comparisons per renderer. These results predate the touch redesign. The GTX 1070 rendering check is separate from the paired trial.
- The local Skykeep record reports 822 tests and eight desktop web samples under 10 Mbps and 100 ms. Maximum received startup 1,021,550 B, title/hub p75 1.529/2.379 s, first Meadow entry/return p95 0.597/0.577 s, warm 0.368/0.586 s and traversal p95 18.1 ms. The account also records a 106.8 ms outlier and a brief title gap before Pip appeared. Inspect cold entry separately from settled gameplay. These figures do not qualify another configuration, the standalone file or phones.

Continue with [proposed decisions](../preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md#1-decision-requested). No new approvals are recorded here.
