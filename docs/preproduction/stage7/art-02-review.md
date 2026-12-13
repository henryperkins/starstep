# ART-02 review packet

**Review process approved December 13, 2026 · ART-02A and ART-02B open.** The [owner decision](owner-decisions.md#art-02-amendment-approval) adopts [v0.4.1](../STARSTEP-Art-Production-Amendment-v0.4.1.md) and the bounded Skykeep review. See the [earlier evidence](../../verification/art-02-reconciliation.md) and [phase ledger](phase-acceptance.json). Each qualification needs its own evidence and explicit acceptance. The checkboxes below describe review work.

## ART-02A

**Question for the owner.** Which treatment preserves Pip, ground contact and the route at play distance within the measured budget? Keep the other variables fixed. A is the working default.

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
| Desktop · signed | Retain `desktop-signed.json`. Confirm the documented device and conditions with the operator. |
| Desktop · fitted | Retain `desktop-fit-fresh.json`. Exclude cached `desktop-fit.json` from the qualifying set. |
| Phone · portrait · signed | Pending. Save one complete export. |
| Phone · portrait · fitted | Pending. Start fresh and save a separate export. |
| Phone · landscape · signed | Pending. Rotate between runs, reload and save the export. |
| Phone · landscape · fitted | Pending. Start fresh and save the export. |

- [ ] Use the same accelerated physical phone for all four rows. Record operator, date, model, OS, browser build, actual GPU or disclosure limit, WebGL acceleration, refresh, CSS and drawing-buffer dimensions, DPR/cap, shadows, battery or power mode, thermal state and competing load. Keep profiles comparable. Software and emulation are diagnostic only.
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
