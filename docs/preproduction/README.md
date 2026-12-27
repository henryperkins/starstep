# STARSTEP preproduction and art

**Build 3 onward · [Art Production Contract v0.5](STARSTEP-Art-Production-Contract-v0.5.md).** Follow the current creative authority, export and transfer limits, effective preset targets and review guidance. Earlier contracts, the Stage 7 guide and signed studies remain design references where consistent with v0.5.

> **Scope of this record.** Preserve the original art decisions, source names and review history. All game commands and previous campaign targets below are historical. Use the [current integrated workflow](../../scripts/README.md) for new work.

**20 December 2026 · Priority 5 production is active.** The owner lifted the production hold for the existing integrated 16-crest campaign. Priority 4 closed with outstanding validation carried forward. Prior decisions remain dated evidence. Independent visual acceptance and physical play remain open. Release and deployment are excluded. [Scope and sequencing](../verification/priority-5-production.md)

**20 December 2026 · Toon A selected and D8 in effect.** The four standalone phone material trials are waived. This replaces the provisional and conditional statements below. Both ART-02 gates remain open. [Owner record](stage7/owner-decisions.md#priority-5-material-and-meadow-reference)

The archived v0.3 packages preserve the proposals used for Stage 0 validation and Stage 1 design lock. The [v0.4 contract](STARSTEP-Art-Production-Contract-v0.4.md), its [approved v0.4.1 amendment](STARSTEP-Art-Production-Amendment-v0.4.1.md) and dated owner decisions govern Stage 7.

Machine-readable index: [index.json](index.json).

**December 13, 2026 · All five decisions approved.** The [owner record](stage7/owner-decisions.md#art-02-amendment-approval) establishes the review process. **ART-02 remains open.** Both [ART-02A material qualification](stage7/art-02-review.md#art-02a) and [ART-02B playable Skykeep qualification](stage7/art-02-review.md#art-02b) require their own evidence and approval. See the [phase ledger](stage7/phase-acceptance.json), [limited Skykeep verdict](../verification/art-02-reconciliation.md#decision-evidence) and [order crosswalk](stage7/playable-art-audit.md).

## M2 Stage 7 · December 13, 2026

**Start with the [art direction guide](Stage7-Art-Direction.md)** for the intended look, then use the [owner decisions](stage7/owner-decisions.md) and [decision handoff](stage7/handoff.md) for what has been accepted and what is still open. The [art software guide](art-toolchain.md) covers Blender 5.3. The [Skykeep opening](skykeep-opening/README.md) documents the playable candidate and its separate [horizon comparison](skykeep-opening/README.md#horizon-study).

- **Scope.** The [asset inventory](stage7/asset-inventory.json) records 57 approved M2 dispositions and five bindings. Of those orders, 50 are active, six deferred and one removed. The six M3 rows remain deferred separately. Assignments and production release are pending.
- **Visual acceptance.** Complete the paired trial, record the material choice, resolve D8 and review the illustrated opening with accepted camera and controls. Obtain separate authorization for any work outside existing scope. Every subsequent art phase requires its own illustrated playable review.

The [Skykeep seal study](stage7/skykeep/README.md) compares four return states. The [review waiver](stage7/skykeep/followup/README.md) covers only the proposed portrait HUD and revised saved brass insert. The [M2 evidence map](stage7/skykeep/art-evidence.md) preserves the five questions as originally posed. Use the [approved bindings](stage7/README.md#five-approved-bindings-outside-the-57) for current decisions and outstanding proof.

The [signed Stage 6 handoff](https://github.com/henryperkins/starstep/blob/c65aa283998f443937c61a754c0e6b4c2b61e35b/docs/verification/m2-graybox-freeze.md#stage-7-handoff) records the freeze at `61adf95` and its waivers. The [preparation scope](../superpowers/specs/2026-12-12-m2-stage7-preparation.md) and [PDF brief](Stage7-Preparation.pdf) describe the original proposal.

## Controlling art-production contract (approved direction)

[Art Production Contract v0.4](STARSTEP-Art-Production-Contract-v0.4.md) sets the standards for ART-01–ART-06. Read its status statements as of December 11 and apply [v0.4.1](STARSTEP-Art-Production-Amendment-v0.4.1.md) to §§3, 5 and 8. The [Stage 6 freeze](../verification/m2-graybox-freeze.md) records the signed gameplay baseline and waivers. Its art handoff predates the [Pip acceptance](specimens/pip-craft/README.md#accepted-reference-files) and [conditional Meadow decision](stage7/owner-decisions.md#conditional-d8-acceptance). Preserve the contract, signed evidence and hashed source packages when later decisions change their status.

| Earlier guidance | What to use now |
| --- | --- |
| Visual Bible §07, generated turnarounds, procedural hero colors and the archived `hero.pip` order | Use the accepted Pip model and sheets 1–2 with the [v0.3 palette](pip-v0.3/data/pip-palette.json), proportions, rig and clip schedules. The species and proportions are settled. Production skin, clips and rendered colors still need verification. |
| Blueprint illustrations and unqualified shot IDs | Use the signed supports, camera and gameplay rules. Use the [shot crosswalk](#live-shot-id-crosswalk) to separate geometry checks from visual review. |
| Early costume, sky, lighting and surface studies | Use them for craft and comparison. Keep concept pixels out of production textures. Match the signed lighting and geometry within each material pair. |

| Package | Revision | Archive SHA-256 | Bytes | Files | Pinned Source Revision | Unpacked Directory |
|---|---:|---|---:|---:|---|---|
| Visual Production Bible | 0.3 | `49c4f8e547dec397b227fa6051bf8d18209a723dd40829abfc894ff6db984c1a` | 3,703,772 | 22 | `f402edb65b494533f80edca6b19a6d811c4b10f7` | [visual-bible-v0.3/](visual-bible-v0.3/README.md) |
| Pip Character Package | 0.3 | `4690bf8c0e58a16c4c8e505113ca763c23ff625356f647972ef772b83a35ba72` | 1,073,512 | 23 | `f402edb65b494533f80edca6b19a6d811c4b10f7` | [pip-v0.3/](pip-v0.3/README.md) |
| Skykeep & Meadow Rise Blueprints | 0.3 | `977bbdc2b5c558a948cff233a2e21d519cea6d91159a75aa54c976a3ad86d7d3` | 1,930,044 | 31 | `e50d04c6688f9ff3266243e9a24cc8b002cf8a60` *(baseline `939c03f`)* | [blueprints-v0.3/](blueprints-v0.3/README.md) |

## Integrity notes

- All 30 content files in `blueprints-v0.3/package-index.json` matched their recorded SHA-256 digests and byte lengths upon extraction (excluding `package-index.json`'s self-entry).
- All 14 visual boards in `visual-bible-v0.3/data/visual-provenance.json` matched their recorded SHA-256 digests.
- Reference copies `blueprints-v0.3/references/visual-bible-asset-order-v0.3.csv` and `visual-bible-transfer-budgets-v0.3.json` are byte-for-byte identical to `visual-bible-v0.3/data/`.
- `pip-v0.3/data/visual-provenance.json` records hashes of upstream source PNGs prior to JPEG export/cropping; generated boards are non-authoritative relative to the CSV/JSON technical contracts.

## Proposed asset craft sheets

[Asset Craft Sheets, issue 0.1](asset-craft-sheets/STARSTEP-Asset-Craft-Sheets.md) is a proposed per-asset production handbook under the approved v0.4 contract. It is not an approved commission, not a geometry freeze, and not part of the hashed v0.3 archives. The source zip is [STARSTEP-Asset-Craft-Sheets-source.zip](STARSTEP-Asset-Craft-Sheets-source.zip) (`9301f9f763244ccfd664eefbc87c9229a7fc73b58e93292ca0e0ffa6a3e966ef`, 219,505 bytes). Unpacked files and their digests are in [asset-craft-sheets/package-index.json](asset-craft-sheets/package-index.json). `data/source-order-v0.3.csv` matches the archived asset order (`14be4a23dedcc2ac1f143c42c5f6f950d5ed444d83b22eeea44d02ec0b24ca92`). The [owner record](stage7/owner-decisions.md#asset-scope) resolves the seven proposed holds as six deferrals and one removal. The illustrated book is [asset-craft-sheets/STARSTEP-Asset-Craft-Sheets.html](asset-craft-sheets/STARSTEP-Asset-Craft-Sheets.html).

## Meadow Rise gameplay-scale keyframe — staging only

[MR-KF01: The first terrace](meadow-rise-keyframe.svg) is an original, editable 1920 × 1080 vector staging concept, separate from the archived v0.3 packages. Candidate `9a9eed9`, grounded arrival, yaw 0, 52° vertical FOV, intended chase distance 5.7, **non-rest pitch 0.22 rad**. The runtime rest pitch is 0.32 rad (approximately 0.55 world units higher at that distance before clipping). Its cream/ochre tail and coat gradient are non-canonical. Do not use this image as the composition, costume, material, or geometry authority. The [conditional D8 decision](stage7/owner-decisions.md#conditional-d8-acceptance) concerns the signed rest-frame reference. Keep the archived waterfall crop out of production.

Review the true annex run-up, 2-unit gap, braking deck and catch apron under `GEOM/MR-V06` for camera/geometry and `ART/MR-V08` for production appearance, not from this staging image.

## ART-01 · Pip reference accepted December 12, 2026

**The owner accepted the revised [Pip character reference](specimens/pip-craft/README.md#accepted-reference-files).** Use [pip-craft.glb](specimens/pip-craft/pip-craft.glb) and [review sheets 1–2](specimens/pip-craft/Pip.pdf) for ART-01. The previous ART-02 evidence and field study use the earlier model. Production sculpting, rigging, clips and import remain separate decisions.

**Keep treatment A (toon) provisional.** The [early specimen](specimens/art-02/README.md) records the decorative limits, launch stripe and five original frames accepted only for provisional framing. Use the [current trial](../../scripts/stage7-materials/README.md) for the paired reference desktop and phone tests. [D8 is conditional](stage7/owner-decisions.md#conditional-d8-acceptance) on selecting toon A after testing and matching the approved R2 image digest. Record the effective date. A different treatment or file requires a new owner decision.

## Meadow Rise · Environment and framing review

The [six-page review](specimens/meadow-pass/Meadow.pdf) uses the accepted Pip and shows revised grass, timber and limestone, the portrait patrol, two pickup treatments and a Timber Trail crossing and miss. The [capture guide and measurements](specimens/meadow-pass/README.md) separate the fixed rest camera from the input replay. The [earlier field study](specimens/field-study/README.md) provides the surface comparison. Use the [later choices](stage7/owner-decisions.md#meadow-rise-presentation) for the 0.58-unit post, stamped gold, trees and procedural sky.

### Moss critter and foliage

The [field guide](specimens/moss-study/Moss.pdf) compares the original and revised actor, three orchard trees, the shrub and hedge, terrace edges and distant scenery. The [study record](specimens/moss-study/README.md) links the GLBs, input replays and measurements. Page 4 shows the placement issue at two unsupported tree anchors beside M05. The [Meadow decision](stage7/owner-decisions.md#meadow-rise-presentation) omits both trees and retains the M03 trunk for a footing check.

## Live shot-ID crosswalk

The 13 captured geometry scenarios × two viewports remain unchanged. `GEOM/SK-V06` is a written return-pose restoration follow-up outside that original audit. The 22 art-shot groups are separately required by v0.4 (including distinct wall-lane `ART/SK-V07a` and practice-pad `ART/SK-V07b` subcases). Use namespaces in every new ticket, manifest and evidence filename; these are related obligations, not pass substitutions.

| Historical geometry ID (use namespace) | Geometry scene | Related art ID(s) | Art obligation / collision warning |
|---|---|---|---|
| `GEOM/SK-V01` | Arrival; Meadow gate center (portrait intentionally out of frame) | ART/SK-V01; ART/SK-V06 | Arrival cue/route; arrival HUD and controls |
| `GEOM/SK-V01B` | West fountain bypass; Meadow gate center | ART/SK-V01; ART/SK-V06 | Bypass and arrival controls |
| `GEOM/SK-V02` | Crate approach; K05 top | ART/SK-V02 | Crate steps and next landing |
| `GEOM/SK-V03` | Roof approach; K07 landing | ART/SK-V03 | Roof ledge and feet |
| `GEOM/SK-V04` | Wall lane; both contact normals | ART/SK-V07a | Wall-lane art; ART/SK-V04 instead means locked/unlocked gates |
| `GEOM/SK-V05` | Practice long jump; KP05 landing | ART/SK-V07b | Pad launch/landing/recovery and tree clearance; ART/SK-V05 instead means restoration |
| `GEOM/SK-V06` | Written return-pose restoration follow-up (not in original 26 viewport cases) | ART/SK-V05 | Four restoration captures; ART/SK-V06 instead means arrival HUD/touch |
| `GEOM/MR-V01` | Arrival; first terrace top | ART/MR-V01 | Entry, enemy and coin trail |
| `GEOM/MR-V02` | First terrace; first safe landing | ART/MR-V02 | Short/full jump and contact |
| `GEOM/MR-V03` | Red ascent; M08 landing | ART/MR-V03 | Red branch, color/grayscale |
| `GEOM/MR-V04` | Hedge branch; M06 safe shelf | ART/MR-V04 | Hedge route and safe return |
| `GEOM/MR-V05` | Summit return; interaction target | ART/MR-V05 | Summit reward, portal and save state |
| `GEOM/MR-V06` | Timber Trail launch; MP04 landing/brake/miss/catch apron | ART/MR-V08 | Mastery crossing; ART/MR-V06 instead means recovery/checkpoint |
| `GEOM/MR-V07` | Recovery checkpoint; summit terrace, fall/respawn | ART/MR-V06 | Recovery/checkpoint; ART/MR-V07 instead means portrait/landscape controls |

## Validation commands

- Asset-contract validator (Stage 0): `npm run asset:check` (`node scripts/asset-contract-check.mjs`)
- Combined blueprint geometry screening: `npm run course:check -- keep docs/preproduction/blueprints-v0.3/data/skykeep-blueprint.json meadow docs/preproduction/blueprints-v0.3/data/meadow-blueprint.json` (on `tooling/replay-diagnostics`)
