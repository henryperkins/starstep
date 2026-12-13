# STARSTEP — Art Production Amendment v0.4.1

**Approved by the project owner · December 13, 2026 · Effective for Stage 7**

This amendment clarifies [Art Production Contract v0.4](STARSTEP-Art-Production-Contract-v0.4.md) §§3, 5 and 8. All other contract terms and [dated decisions](stage7/owner-decisions.md) retain their original scope. The [signed Stage 6 baseline](../verification/m2-graybox-freeze.md) is `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`.

<a id="1-decision-requested"></a>

## 1. Approved decisions

**Keep ART-02 open until both the material experiment and a playable illustration pass.** The experiment compares cost and readability under controlled conditions. The playable review asks whether the resulting artwork makes someone want to play and helps them find the way. The December 12 [playable review requirement](stage7/owner-decisions.md#playable-art-acceptance) already applies to every remaining art phase. This amendment defines the two qualifications and the scope of the first playable review.

The [owner approved all five decisions as proposed](stage7/owner-decisions.md#art-02-amendment-approval). **ART-02A and ART-02B remain open pending their required evidence.** Neither has a technical verdict, visual verdict or owner acceptance.

| Approved decision | Scope |
| --- | --- |
| Adopt ART-02A and ART-02B | Keep one parent ID. ART-02A supplies the specimen evidence for ART-05. Require both qualifications and explicit owner decisions before **general** production release. |
| Bound the first playable review | Use Skykeep arrival, the west bypass, gate discovery, Meadow entry and the affected return states. Reuse the existing artwork. List any additional authoring or integration separately for authorization. |
| Review camera and controls separately | Keep Smart Follow, revised Free Camera behavior and touch changes identifiable as candidates. Require an accepted configuration in final art evidence. |
| Retain the hero contract | Keep the authored export, rig and 18 usable clips. Keep the playable reference available for experiments. Any alternative needs an explicit successor decision to ART-01 and §5. |
| Preserve the current production boundary | Honor the narrow December 13 Skykeep exception and build-specific verdict. Hold other production work, named assignments, commissions, allocations and release for separate decisions. |

Approval establishes the review sequence and scope. It grants no profile choice, asset acceptance, further work order, waiver, camera or control change, publication, deployment or milestone approval.

## 2. ART-02A — Material qualification

Retain the [detached experiment](../../scripts/stage7-materials/README.md) and [physical trial checklist](stage7/art-02-review.md#art-02a). Compare toon A and matte B on the **same** accepted Pip proxy, M00/M01 grass crown and soil skirt, M07 timber deck and G1 destination arch. Keep the signed geometry, camera, lighting, role inputs, maps, action traces, save state and renderer conditions matched. Report the flush-cap and sealed-G1 study separately. A fit correction or new map needs its own matched comparison.

Select one treatment. Both qualifications apply whichever treatment wins. Keep the simplest treatment that meets readability and performance, with toon A as the default unless measured evidence justifies matte B.

Use repeated A–B–B–A cold and warm measurements on the reference desktop and an accelerated physical phone in portrait and landscape. Retain raw frames, variance, failure cases, contact and clearance checks, readability, transfer, resource and disposal results. Preserve §3 thresholds, the current allocations and the distinction between application performance and the short trial.

**Exit** requires the technical review, a recorded visual comparison and the owner's explicit selection of a reproducible material profile with role mappings, quality settings, measured budgets, rationale and exceptions. A remains provisional. If neither qualifies, simplify the treatment and retest. The final texture library waits for selection. The production hero, full library and finished course are outside this experiment.

## 3. References and existing authority

Preserve M1 acceptance and the Stage 6 signature with their [M1](../verification/m1-device-matrix.md) and [Stage 6](../verification/m2-graybox-freeze.md#what-the-owner-waived) waivers. The [Skykeep study waiver](stage7/skykeep/followup/README.md#owner-waiver--december-12-2026) covers only the proposed portrait HUD and saved brass insert. None supplies a physical pass here.

- **Pip.** Preserve the [December 12 ART-01 sculpt and sheets 1–2](specimens/pip-craft/README.md#accepted-reference-files), D7 and the v0.3 technical schedules. Page 3 is a framing study. Production skin, animation, palette in play and import approval remain open.
- **Meadow.** Apply the [dated D8 condition](stage7/meadow-reference.json) after testing. If the owner selects A, verify the exact signed-runtime file `ART-MR-V01-61adf95-rest-A-r2.png` against SHA-256 `8717400bec81439d276dbbc67c23d234c9fcdea1b8cd7c255c249f357d87432a` and record the effective date with the material decision. B or a different file requires a new named owner decision. D8 must be effective before final Meadow production.
- **Skykeep.** The December 13 local record allows provisional-A authoring and integration for 24 hub requirements and accepts the visuals on `8c795d6582bcc753e9276341ab59a59fb9be045e` only. Preserve the [exact evidence and limits](../verification/art-02-reconciliation.md#decision-evidence). Carry it into review as prior work. The selected profile, camera, controls, affected finishes and the full playable section still require qualification.
- **Inventory.** Preserve the [57 dispositions and five bindings](stage7/asset-inventory.json). Reconcile actual sources, rights, budgets, bindings, receipts and captures per order before recording fulfillment. The [playable hashes](../../scripts/stage7-assets/playable-art.json) identify inputs. The [audit](stage7/playable-art-audit.md) proposes mappings only. A delivery outside an approved disposition goes back to the owner.

## 4. ART-02B — Playable-art qualification

Demonstrate the selected profile in a **fully illustrated, playable section of the actual game**. Qualify the section in §1 without requiring every M2 asset in advance. Existing experiments can be played, compared and refined locally within their scope. Before adding qualification assets or integrating work beyond existing authority, record the exact IDs, limits and separate owner authorization. Neither experimentation nor this amendment expands the Skykeep exception.

Open the game first. At normal play distance, let the owner encounter the route before showing a sheet, close-up or explanation. Record a specific moment that makes the owner want to play and any objections. Then review [matched views and motion](stage7/art-02-review.md#art-02b) with the real HUD, controls, desktop and both phone orientations. Follow distinctive details from high-resolution originals through runtime files and hashes to the visible result. Check Pip, footing, cues, gate states, rewards and truthful restoration.

**Exit** requires a selected-profile compatibility check, accepted camera and controls, applicable ART captures and provenance, a separate technical verdict, visual verdict and explicit owner acceptance of the identified build and scope. Missing states, unintended fallback or unresolved visual objections keep ART-02B open. Both ART-02A and ART-02B must pass to close ART-02. The illustrated section establishes the quality target for production. Hero import, full M2-07 and milestone acceptance remain separate.

## 5. Camera and gameplay authority

Apply the [camera and controls review](stage7/camera-controls-review.md) in parallel with ART-02A, D8 and ART-02B preparation. Experimental captures must name the revision, camera mode, steering rules, touch layout and motion settings. For final review, use the accepted configuration and repeat affected evidence if it changes. Free Camera shares successor steering and obstruction handling. Neither mode nor a green freeze comparison replaces the signed behavior.

Follow the [reopening procedure](../verification/m2-graybox-freeze.md#reopening-rule) for any proposed baseline replacement. Art has no authority to change ordered collision or support extents, anchors, camera or movement tuning, gate conditions, reward triggers, replay rules or save semantics. Keep the signed record and historical renderer pins intact.

## 6. Production sequence

| Step | Deliverable and exit |
| ---: | --- |
| 1 | **Complete.** The owner approved v0.4.1 on December 13, 2026. Prior decisions retain their recorded limits. |
| 2 | Complete ART-02A and record the chosen profile. Keep the M2-05 manifest, loader and independent validator work visible. |
| 3 | Record D8 effectiveness for A or obtain approval of a replacement. Keep review preparation separate from final Meadow production. |
| 4 | Complete ART-02B with accepted camera and controls. Record both ART-02 decisions. |
| 5 | Apply ART-05. Obtain explicit batch authority for IDs, authoring, integration, assignments, commissioning and allocations. Check approved references, dependencies and validator readiness. No automatic release. |
| 6 | **M2-06** — Import and certify `public/assets/hero/pip.glb` and reusable kits in reviewable batches. Verify fixed unweighted root plus 26 deform targets, ancestry, inverse binds, normalized weights, bounds, palette, atlas, 18 usable authored clips without root motion, interruptions, budget and ART/PIP-V01–07 in play. |
| 7 | **M2-07** — Complete the active Skykeep orders and shared dependencies. Accept all ART/SK groups, separate V07a/V07b, gates and the four V05 returns. |
| 8 | **M2-08** — Accept D8-aligned Meadow, ART/MR-V01–08, traversal, contact and recovery. Preserve M03 footing review and omit the two unsupported M05 trees. |
| 9 | **M2-09** — Accept licensed audio and effects in play, with meaningful cues when muted or motion is reduced. |
| 10 | **Integrated M2** — Require §5, actual production imports, rights, full local verification, legal eleven-crest reload, art-on/off/fallback parity, budgets, warm lifecycle, physical checks and no known P0/P1. |
| 11 | **Stage 8** — Review the [uncoached player study](<../STARSTEP — M2 Vertical Slice.md#first-time-player-study>) with at least five newcomers per input modality. |
| 12 | Record explicit M2 acceptance. Select the 16- or 24-crest M3 scope separately before campaign production. Apply §7 to every included course and the finale. |

## 7. Evidence required at every phase

Use the [phase ledger](stage7/phase-acceptance.json) alongside the order register. Record scope, exact build, baseline, profile, camera and controls, orders and bindings, source and runtime digests, capture and device references, findings, waivers, independent technical and visual verdicts, reviewer, date and owner decision. An absent decision stays pending. Each later art phase must earn its own illustrated playable verdict for its declared scope.

Retain all **22 ART groups / 23 cases**, including separate ART/SK-V07a and V07b, and all **13 GEOM scenarios × two viewports** plus the written GEOM/SK-V06 follow-up. Keep the [shot crosswalk](README.md#live-shot-id-crosswalk), human checks, physical hardware evidence and production certification obligations. An isolated render, hash match, disposition, automated result or earlier phase verdict cannot close a later phase.

**Current state** — Amendment approved. ART-02 remains open. General production release still requires separate authorization.
