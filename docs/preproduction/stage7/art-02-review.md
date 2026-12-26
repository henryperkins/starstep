# ART-02 review packet

> **Scope of this record.** Preserve the original art decisions, source names and review history. All game commands and previous campaign targets below are historical. Use the [current integrated workflow](../../../scripts/README.md) for new work.

> **O01 and D8 resolved on December 20, 2026.** Use [Toon A and the verified Meadow R2 reference](production-material.json). Earlier checklists and dated evidence below retain their original decisions. The separate ART-02 gate reviews continue.

> **20 December 2026 · Priority 5 production is active.** The owner lifted the production hold for the existing integrated 16-crest campaign. Priority 4 closed with outstanding validation carried forward. Prior decisions remain dated evidence. Independent visual acceptance and physical play remain open. Release and deployment are excluded. [Owner direction](owner-decisions.md#priority-5-production)

> **20 December 2026 · [Current owner direction](owner-decisions.md#priority-4-and-subsequent-development)** — Use integrated M3 for both sides of every playable comparison and for all gameplay, performance and acceptance. Keep M2 for historical regression only. The four detached P01 phone trials are waived. Physical M3 gameplay, accessibility and performance testing remain required. Keep dated results below with their original scope.

**Final visual acceptance is pending.** The [December 14 owner decision](owner-decisions.md#final-visual-acceptance) ties it to implementation of all planned M1–M3 software and gameplay features. This packet covers the materials and the illustrated opening. Continue recording those findings as the game develops.

**Review process approved December 13, 2026 · ART-02A and ART-02B open.** The [owner decision](owner-decisions.md#art-02-amendment-approval) adopts [v0.4.1](../STARSTEP-Art-Production-Amendment-v0.4.1.md) and the bounded Skykeep review. See the [earlier evidence](../../verification/art-02-reconciliation.md) and [phase ledger](phase-acceptance.json). Each qualification needs its own evidence and explicit acceptance. The checkboxes below describe review work.

## ART-02A

### December 13 comparison

**Keep toon A for the playable build.** The white trim, scarf and boots stay distinct against the grass lip and timber in the matched landing shots. Matte B gives the gate stronger edges. Both finishes pass desktop timing. The four phone observations were outstanding on December 13 and waived on December 20. The owner’s material choice is still open. D8 remains conditional.

Codex repeated the visual comparison on December 13, 2026 with the unchanged Device client. The 19 tool hashes matched its manifest. The [comparison runner](../../../scripts/stage7-materials/run.mjs) captured **36 signed pairs and nine fitted pairs** in Chromium 156.0.8078.4 with SwiftShader. Desktop was 1920 × 1080, emulated portrait 390 × 844 and emulated landscape 844 × 390. Local evidence is under `playtest-a897786-20261213-175112/materials/` in the screenshots directory. The SHA-256 of `manifest.json` is `b82444e9f57317947d9a6b1a08e9a6705d19f62b15fcbffe074ff763f449e5b0`.

| Check | Finding |
| --- | --- |
| Pair integrity | The [case checks](../../../scripts/stage7-materials/evidence.mjs) and [pixel checks](../../../scripts/stage7-materials/pixels.mjs) passed on all 45 pairs. All 297 PNGs matched their digests and dimensions. No background pixels outside the subject masks changed. The three teardown reports each returned to zero geometries and textures. This checks the new captures only. |
| Pip and contact | Mean grayscale intensity within Pip's mask was 19–39 levels higher with A across the 45 pairs. In portrait at M01, A keeps the cuffs and boots distinct above the dark edge. At the M07 slide the hat and torso cover much of the feet in both finishes. The disc and deck edge remain important. Brightness alone cannot establish contact or playability. |
| G1 and fit | In the signed landscape gate shot, mean luminance difference across the limestone boundary was 26.1 with A and 36.7 with B. B led in all nine sampled gate and approach pairs. The leaf and destination label remain legible with A. Keep the [M01 and M07 fit findings](handoff.md#first-batch-proposal--assignments-and-release-pending) open. The fitted variant changes geometry independently of finish. |
| Treatment | Use the [A profile](handoff.md#material-settings-under-review) with ramp 62, 62, 108, 148, 196, 228, 255, 255 and the recorded lighting. Keep the current geometry, supports and startup allocation. No new texture library or budget exception follows from this comparison. |

### Desktop timing

The kit reader accepted 1,920 frames from each [retained export](../../verification/art-02-reconciliation.md#material-records), including first frames. The recorded device was a GTX 1070, Windows 11 build 26320, Edge Beta 160.0.4443.13, 1920 × 1037 at DPR 1 and 60 Hz on Balanced power. These are rechecks of the earlier measurements. Operator confirmation of conditions remains open.

| Geometry | Finish | Cold p95 ms, both repeats | Warm p95 ms, both repeats | Slowest window, fps | Worst frame, ms |
| --- | --- | --- | --- | --- | --- |
| Signed | A | 18.2 / 18.2 | 18.1 / 18.3 | 52.34 | 105.9 |
| Signed | B | 18.2 / 18.1 | 18.1 / 18.1 | 50.55 | 149.5 |
| Fitted | A | 18.2 / 18.2 | 18.1 / 18.2 | 51.67 | 120.8 |
| Fitted | B | 18.1 / 18.1 | 18.2 / 18.1 | 51.70 | 127.6 |

All eight frames over 40 ms were the first cold frame at G1, tick 199. They ranged from 90.8 to 149.5 ms. The worst warm frame took 19.1 ms. Investigate first use separately on the illustrated build. These measurements do not identify the cause. Each qualifying export had 32 positive cold transfers and 32 zero-byte warm transfers. Each cold trial transferred 1,591,127 B for the eight inputs. The five-input budget issue below remains open.

### Reuse the signed comparison

- Keep the original **36 signed pairs** (12 poses × three profiles) separate from **nine fitted pairs** (three poses × three profiles). The signed cap scale is 1.012×. The additional study uses flush caps and a sealed G1 face. Do not adopt a geometry change by choosing a finish. Confirm fit and document remaining mismatches even when the timing passes.
- Use [the pinned protocol](../../../scripts/stage7-materials/protocol.mjs) for the accepted static Pip, M00/M01 crown, sod and soil, M07 boards and end grain, G1 limestone and tablet. Verify white tint, sRGB, identical meshes and maps, original sky, lights, fog, shadow settings, actual clipped camera, input, viewport and save fixtures. Hold the profile fixed within a pair. Keep foliage, alternate skies, touch UI and reward experiments separate.
- Use the [profile settings](handoff.md#material-settings-under-review) and retain the profile record with SHA-256 `3e407b8a515e30404e8f1c2c2c15338c6e15a9c93dce3a5421059dd180c1c3e6`. A uses the signed toon ramp. B uses matte standard materials with zero metalness and the eight prescribed roughness values. Test role-based cache keys, map retention through palette changes, resets and disposal. A new recipe requires a new comparison.
- Reuse the verified standalone **Device** directory under local evidence `artifacts/game-qa/art02-physical-20261213T050702Z/Kit/`. See [kit and export hashes](../../verification/art-02-reconciliation.md#material-records). Preserve the original exports and the cache diagnostic. Use a fresh, empty results directory for the six qualifying exports. The recovered standalone client does not include the separate Timber Trail touch study or the complete original proof archive.

**If reconstruction is needed**, follow [Reproduce from source](../../../scripts/stage7-materials/README.md#reproduce-from-source) in new, clean, full-history checkouts. On Windows check out with `core.autocrlf=false` from the start. The trial hashes raw bytes including the freeze and signed source text. Keep signed code and its **own lock** at `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`, art at `91dd8e99ec6832765ca0ca5a8c212f3934c07d7e`. Use tools matching the 19 hashes in the retained `Device/build.json`. Use `--maps` and `--fonts` against verified assets, including licenses. Prepare into a new directory and compare the resulting client, manifest, inputs and versions with the saved kit before pairing results. Investigate drift, retain both versions and rerun a matched set if comparability fails. Never change the pinned digests to admit new bytes.

The [complete proof verifier](../../../scripts/stage7-materials/verify.mjs) also needs the original sources, visual and timing evidence, controls and reports. A standalone rebuild or debrief cannot reconstruct that history by itself. The [separate touch study](../../../scripts/stage7-review/README.md#timber-trail-touch-and-device-checks) needs its own approved inputs. Keep any new captures outside the signed checkouts. No changes to the trial code or renderer pins are requested.

The [December 13 rebuild](../../verification/art-02-reconciliation.md#material-records) reproduced all 20 standalone files with Node 24.15.0. Use that version to reproduce this client. Keep the versions and evidence for the earlier full trial separate.

### Physical collection sheet

| Device and geometry | Status and evidence still needed |
| --- | --- |
| Desktop · signed | Verified `desktop-signed.json`. All four repeats met the desktop p95 limit on cold and warm passes. |
| Desktop · fitted | Verified `desktop-fit-fresh.json`. All repeats met the limit. The cached `desktop-fit.json` had zero bytes on all 32 cold requests and stays excluded. |
| Phone · portrait · signed | Waived 20 December 2026 for P01 only. Unmeasured. |
| Phone · portrait · fitted | Waived 20 December 2026 for P01 only. Unmeasured. |
| Phone · landscape · signed | Waived 20 December 2026 for P01 only. Unmeasured. |
| Phone · landscape · fitted | Waived 20 December 2026 for P01 only. Unmeasured. |

The private collector contained only its autosave service check at review time. No phone export qualified. The original phone collection procedure below applies only if the owner reopens those optional trials. Exclude the diagnostic and the emulated images above. Recheck the exact 1920 × 1080 D8 R2 file at the decision. Its 2,613,521 bytes matched the [conditional digest](meadow-reference.json) again on December 13.

- Optional detached trials only. If repeated, use the same accelerated physical phone for all four rows. Record operator, date, model, OS, browser build, actual GPU or disclosure limit, WebGL acceleration, refresh, CSS and drawing-buffer dimensions, DPR/cap, shadows, battery or power mode, thermal state and competing load. Keep profiles comparable. Software and emulation are diagnostic only.
- [ ] Use the [regular kit form](../../../scripts/stage7-materials/device.txt) on a fresh origin and disposable profile without a player save. Keep the tab foreground, keyboard dismissed, viewport stable and device awake. Reset cold cache between geometry exports using a fresh context. Preserve the warm repeat within each trial. Record and repeat interrupted or throttled runs without discarding originals.
- [ ] For each row run **A cold → A warm → B cold → B warm → B cold → B warm → A cold → A warm**. Each pass includes G1 (`m2SummitPortal` ticks 199–258), M00/M01 (297–416) and M07 (`meadowRoute` 2307–2366). Include first frames. Expect 240 frames per pass, 1,920 per export. Never pool devices, geometries or profiles.
- [ ] Hash the untouched JSON. From the verified Device directory run `node debrief.mjs <file.json>` for each. Check identities, repeats, replay endpoints, camera, lights, reset and disposal. Inspect cold versus warm transfers for all eight inputs on all four trials. Zero cold bytes need investigation even if the reader accepts the trace.
- [ ] Retain frame p50/p95/p99, each repeat, slowest window, FPS, variance, stalls, fetch, decode/upload, triangles, materials, draws, resource counts before and after warmup and teardown, CPU submission and available GPU timers. Report unavailable counters as unknown. Record sustained phone behavior separately when the short runs cannot establish stability.
- [ ] Compare desktop p95 **≤20 ms** and phone p95 **≤40 ms** with **≥30 fps sustained** in both orientations. Investigate outliers and disagreements. Repeat materially divergent pairs under recorded conditions. Report actual network transfer independently of raw size, GPU allocations and frame cost.
- [ ] Compare matched color, grayscale, HUD and collision views. Inspect feet at M01 touchdown and M07 slide, near walls, bright backgrounds, grass/skirt boundaries, deck edges and the G1 destination sign. Revisit the [recorded static penetrations and sole lift](handoff.md#first-batch-proposal--assignments-and-release-pending). Do not move a support to fix art.
- [ ] Separately collect uncoached [Timber Trail observations](handoff.md#reading-the-meadow-evidence) in both orientations. Can the player see the disc and feet before the catch? Retain the scripted miss and the actual tap separately, including ticks 596–614. When the separate Touch kit is available, use the [combined reader](../../../scripts/stage7-review/README.md#physical-runs) on a copy containing only the intended exports.
- [ ] Enter the technical result, visual comparison and owner decision independently. Record A, B or neither, exact role values and profile digest, budget allocation, measured limits, rationale, exceptions, reviewer and date. Neither qualifying means simplify, isolate the change and repeat. No final library follows an undecided profile.

### Budget and D8

The five grass and timber inputs alone transferred **1,082,738 B** per cold trial against **450,000 B** shared at startup, a **632,738 B excess** if all five ship there. The previous encoded body was 1,081,238 B. Compare smaller repeatable tiles, procedural color or reuse as new controlled variants before requesting more budget. Charge each shared asset once at first delivery. Do not retrofit smaller maps into the comparison archive.

After the recorded material choice apply the [D8 condition](meadow-reference.json). The R2 bytes [matched in this audit](../../verification/art-02-reconciliation.md#material-records). Recheck that exact file at the decision, attach its digest and record effectiveness only for tested toon A. Matte B, a changed file, the earlier painted sky, HUD companion and tick 305 fall outside this decision. Obtain a new named reference decision when needed.

## Selected-profile compatibility

This is a separate run on the illustrated successor. Its results describe that build only.

- [ ] Identify the candidate SHA, compiled and source hashes, chosen profile, [camera and control decisions](camera-controls-review.md), viewport, save fixture and inputs. Keep any trial with experimental controls labeled. Require a clean, identified configuration for a decision.
- [ ] Confirm every subject and added role in the [runtime audit](playable-art-audit.md), including Pip, paving, spring, vegetation, contact layer, gate faces and seals. Check tint, ramp or roughness, emitters, low-profile shadows, fog, texture repeat and material resets. The existing loader requires toon surfaces. Selecting matte B requires separately authorized conversion and fresh evidence. Even toon A needs comparison to the actual approved mappings.
- [ ] Exercise cold load, successful swaps, bad assets, interrupted installs, immediate course exit, remount, loss and restoration of context. Resolve and repeat the [partial-install failures](../../verification/art-02-reconciliation.md#installation-faults). Check for visible truthful fallback, no mixed surfaces, no stale callbacks, ownership of every detached resource and a warmed plateau. For integrated review retain 20 transitions and five remounts with counts and errors.
- [ ] Compare identical legal input and disposable storage on illustrated, intentional graybox and forced fallback paths. Verify world positions, timings, support, interactions, IDs, pending and durable rewards, course transitions, audio cues and reload. Intentional failure tests are separate from the successful illustrated review.
- [ ] At 10 Mbps and 100 ms check actual compressed startup **≤3,000 decimal kB** and each uncached course **≤4,000 kB**, including first-load dependencies. Keep raw bytes, encoded body, received bytes and GPU memory distinct. Require title/hub p75 **≤3/5 s**, warm/cold transitions p95 **≤2/5 s**, traversal frame targets above and actual sustained phone evidence. Preserve the [other M2 budgets](<../../STARSTEP — M2 Vertical Slice.md#performance-budgets>).

## ART-02B

### December 13 playable review

**Technical review in progress.** The [playtest record](../../verification/skykeep-playtest.md) identifies the exact build, controls, checks and limitations. The earlier [Skykeep-only decision](owner-decisions.md) applies to its original build. The owner's first impression and ART-02B verdict on this revision are still open.

| Passage | Observation on `4f8c225` with provisional toon A |
| --- | --- |
| Arrival and western bypass | At 390 × 844, G1 starts offscreen. The copper arrowhead and leaf inlays lead left around the spring. By tick 55 Smart Follow faces the bypass while Free keeps more of the gate wall visible. Both show the Meadow entry prompt at tick 255. Whether a new player chooses west without help is unmeasured. |
| Gates and Meadow | The gate checks covered all three signs, requirements and approach sides. A keyboard run entered Meadow, reached the grass and returned to Skykeep. The first terrace, critters, coins and Pip's disc were visible. The HUD checks also covered the Timber Trail brake and MP00B catch. |
| Restoration | Matched fixtures showed unearned stone, the pending outline, saved brass and the warning after a denied write. With one crest already saved, the beacon and first seal stayed lit. Reload kept one crest after denial and two after successful retry. A separate normal run preserved the courtyard crest through Continue. |

**Still required.** Collect the physical views and uncoached observations, confirm the chosen profile and the camera and control decisions, then repeat affected views on that build. Keep the matched before/after and continuous gameplay requirements below open. The scripted observations above cannot supply the owner's visual acceptance.

**Start with the game.** Give the owner the normal entry point and a fresh disposable save. Before providing hints or opening the comparison, record the first moment that invites play, where the owner would go and any confusing or unfinished area. Preserve “none” as a possible response. Only then walk through the checks below.

| Passage | What to look for in motion | Required review references |
| --- | --- | --- |
| Arrival | Pip and the path read against the court at normal chase distance. In portrait G1 may begin outside the frame. Can the player choose west before the cue explains it? | ART/SK-V01, V06 · ART/PIP-V02, V06, V07 · GEOM/SK-V01 |
| Western bypass | Follow leaf and copper inlays around the spring. Check depth, feet, paving, grass edge, wall clearance, square walkable K03 top and disc. Turn, jump and look back. | ART/SK-V01, V06 · ART/PIP-V04 · GEOM/SK-V01B |
| Gate discovery | Read leaf, ring and stair, names, interaction prompt and 0/1/3 requirements without relying on color. Compare locked and unlocked from both sides. No apparent tunnel through solid K01. | ART/SK-V04, V06 · M2-G05 |
| Entry and return | Enter Meadow through G1. Read the terrace, real critter, coins, feet and first safe landing. Check loading, HUD and both touch orientations. Exercise legal return and reload, including the affected crest or portal state. | ART/MR-V01, V02, V07 and V05 when using the summit portal · ART/PIP-V03, V05 · GEOM/MR-V01, V02 |
| Restoration | Hold the same return pose across the four cases below. Verify the warning, journal, beacon and signs in motion and after reload. | ART/SK-V05 · written GEOM/SK-V06 follow-up |

| Matched return | Expected visible state |
| --- | --- |
| Nothing earned | Carved stone, inactive beacon, Meadow available. |
| Earned, pending | Outline for the earned ID, pending feedback, no false saved brass. Session count still governs gates. |
| Durable | Brass on the matching ID, lit beacon, journal and Continue agree after reload. |
| Write denied | Retain session progress and retry warning. No new durable label or brass. Keep an earlier durable seal and beacon lit. Compare retry and reload. |

- [ ] Capture the same SHA, pose, camera matrices, clipped distance, input, tick, lighting, save, viewport, DPR, quality and HUD before and after the art change. Use `?art=graybox` for a same-build control only. Separately label any earlier illustrated comparison and document every uncontrolled difference.
- [ ] Supply a continuous live gameplay sequence with the real HUD, revised touch layout where applicable, keyboard/mouse and controller, desktop and physical portrait/landscape views. Include color, grayscale, actual lowest supported profile, reduced motion and muted checks. Distinguish normal boot placeholders from settled fallback. Require fully illustrated gameplay after load.
- [ ] Show the original high-resolution sources, authoring record, exported or procedural result, binding, digest and matching gameplay detail for each item. Verify the brushwork, scale, expression and surface edges survive play distance. Keep any close-ups supplemental.
- [ ] Record the technical result, owner visual verdict, unresolved findings and explicit decision against the exact section. Repeat affected shots after material, art, camera or input changes. Missing proof, a false state, unintended fallback or unresolved visual objection keeps ART-02B open.

This section samples later obligations. It does not retire the complete [ART and GEOM matrices](../README.md#live-shot-id-crosswalk), production hero import, full Skykeep and Meadow reviews or Stage 8.
