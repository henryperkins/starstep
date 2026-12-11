# STARSTEP Preproduction Index — archived v0.3 and live v0.4

Unpacked M2 preproduction reference packages indexed for Stage 0 validation and Stage 1 design lock. All packages are **proposals (`proposal_not_runtime` / `proposed_not_authored`)**; none modify M1 runtime behavior or constitute M1/M2 acceptance.

Machine-readable index: [index.json](index.json).

## Controlling art-production contract (approved direction)

[STARSTEP Art Production Contract v0.4](STARSTEP-Art-Production-Contract-v0.4.md) is the approved live supplement for ART-01–ART-06 (Henry Perkins, 2026-12-11). It supersedes conflicting art requirements in the milestone scopes and older visual references; it does not approve a finished sculpt, Meadow composition, shader choice, asset import, hardware result, milestone, or commission. Runtime collision, camera, Stage 1 D1–D8 and the eventual accepted Stage 6 freeze remain authoritative for gameplay. D7 gives the Pip v0.3 technical schedules precedence over generated images; `pip-palette.json`, not `buildHero()` colors, is the controlling palette. Visual Bible §07 and the archived `hero.pip` order row refer to an older unchanged Pip package; their live override is [Pip v0.3](pip-v0.3/Pip-Character-Package.md) plus v0.4. The v0.3 archives, unpacked contents, hashes and original index package records remain immutable. Use the 57 M2 asset-order IDs as dispositions, not a count of independent files; the six M3 orders remain deferred. The next art deliverable is the paired in-engine four-proxy specimen; production-hero rig/weight/18-clip certification applies at import, not specimen approval.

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

## Meadow Rise gameplay-scale keyframe — staging only

[MR-KF01: The first terrace](meadow-rise-keyframe.svg) is an original, editable 1920 × 1080 vector staging concept, separate from the archived v0.3 packages. Candidate `9a9eed9`, grounded arrival, yaw 0, 52° vertical FOV, intended chase distance 5.7, **non-rest pitch 0.22 rad**. The runtime rest pitch is 0.32 rad (approximately 0.55 world units higher at that distance before clipping). Its cream/ochre tail and coat gradient are non-canonical. Do not use this image as the composition, costume, material, or geometry authority. D8 remains an open Stage 7 prerequisite: reproject/redraw at rest pitch 0.32 using the canonical single-model Pip proxy and actual clipped camera, then explicitly approve the reference. A file existing is not D8 acceptance. Do not use the archived waterfall crop for production.

Review the true annex run-up, 2-unit gap, braking deck and catch apron under `GEOM/MR-V06` for camera/geometry and `ART/MR-V08` for production appearance, not from this staging image.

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
