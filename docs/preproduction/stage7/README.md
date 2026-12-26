# Stage 7 · Asset decisions

> **Scope of this record.** Preserve the original art decisions, source names and review history. All game commands and previous campaign targets below are historical. Use the [current integrated workflow](../../../scripts/README.md) for new work.

[Review register](asset-inventory.json) · [Import checks and fixtures](../../../scripts/stage7-assets/README.md) · [Blank hero receipt](hero-import.template.json) · [Conditional Meadow reference](meadow-reference.json) · [Capture checks](../../../scripts/stage7-review/README.md) · [Decision handoff](handoff.md)

**December 13 · v0.4.1 approved.** The [five decisions](owner-decisions.md#art-02-amendment-approval) put the [amendment](../STARSTEP-Art-Production-Amendment-v0.4.1.md) in force. Both [ART-02 qualifications](art-02-review.md) are open. The [camera and controls checklist](camera-controls-review.md) covers separate decisions. The [candidate crosswalk](playable-art-audit.md) remains a proposed mapping. Preserve the [Skykeep exception and limited verdict](../../verification/art-02-reconciliation.md#decision-evidence).

The [phase ledger](phase-acceptance.json) separates amendment approval from technical results, visual review and owner acceptance of each gate. A pending gate is open. Use repository-relative or evidence-root paths with SHA-256, the exact candidate and configuration, and the actual cases captured. Enter the reviewer, date, scope and record for any approval or waiver. A changed build needs its own evidence. Production deliveries belong in the order register.

This is the live review layer for M2-05. It keeps the original orders and craft sheets intact. On December 12, 2026 the [project owner approved all 57 dispositions and five gap bindings](owner-decisions.md). The first batch still needs a separate release. The six Ring Isles and Ember Stair orders stay deferred through the M3 scope decision. A recorded disposition describes how to fulfill an order. Commissioning, integration, import certification and M2 acceptance have separate gates.

## Read the register

From the repository root with the project dependencies installed, run these commands.

```sh
npm run asset:check
node scripts/stage7-assets/inventory.mjs --full
node scripts/stage7-assets/inventory.mjs --gate
```

The first two check preparation. The full JSON joins each row to the [craft register](../asset-craft-sheets/data/asset-craft-register.proposed.csv), [order](../visual-bible-v0.3/data/asset-order.csv), [gap list](../asset-craft-sheets/data/m2-inventory-gap-register.proposed.json), [signed freeze](../../verification/m2-graybox-freeze.md) and [art contract](../STARSTEP-Art-Production-Contract-v0.4.md). It includes placement, material roles, discipline, ownership, asset dependencies, code paths and hashes, rights fields, transfer groups, proof and source differences. The `--gate` command now passes with 57 approvals, seven holds among them, and five resolved gaps. That command cannot certify a production asset.

| Approved treatment | M2 orders | Review focus                                                                           |
| ------------------ | --------: | -------------------------------------------------------------------------------------- |
| Author             |        20 | Work to commission after release. Confirm source, runtime path, rights and allocation. |
| Reuse              |        16 | Review every named target and component, then charge a shared dependency once.         |
| Procedural         |        14 | Check the identified implementation and acceptance cases.                              |
| Defer              |         6 | Keep the unplaced props out of M2.                                                     |
| Remove             |         1 | Retire the separate bridge trim. The inset paint belongs with the deck.                |

The 57 include four sound-effect families and two ambience loops. The [JSON register](../asset-craft-sheets/data/asset-craft-register.proposed.json) adds one clarification absent in the CSV for `prop.keep.stairs`. Keep `ART/SK-V07b` with the timber long-jump pads. `ART/SK-V07a` covers wall contacts. The 22 ART groups therefore have 23 rows. The 13 historical GEOM scenarios and two viewports remain separate.

## Decisions with visual consequences

- **Pip.** Use the [accepted sculpt and sheets](https://github.com/henryperkins/starstep/blob/91dd8e99ec6832765ca0ca5a8c212f3934c07d7e/docs/preproduction/specimens/pip-craft/README.md) with the [v0.3 palette and rig targets](../pip-v0.3/Pip-Character-Package.md). Retain the clasp, four tail bands, equal boots and small pom. The old illustrated turnaround is inspiration only. Its costume details were rejected. Concept boards are unsuitable as runtime textures. The approved neutral model is a reference. Its 333,756 raw bytes leave 16,244 before skin and clips under the 350,000-byte ceiling.
- **Ground and contact.** All 15 Skykeep and 21 Meadow supports map to the signed boxes at `61adf95`. Preserve the M00 apron, M01 lip and M07 top. Keep the stripe at Z = 9.84 distinct from the launch edge at 9.90. Review both route directions. Omit the two trees at 1.50 and 1.30 units west of M05. The third trunk sits on the M03 edge. A matching center does not establish clearance. Keep the M03 trunk in place for the footing check. Use the 0.58 Meadow post and stamped gold.
- **Six deferrals.** The Keep crenellation and window lack sockets. The shared rail could imply fall protection and the lantern competes with the beacon. Meadow flowers compete with pickups and the rock could suggest a foothold.
- **One removal.** There is no bridge. Retire `prop.meadow.bridge.trim` as a separate order. Keep inset paint with the deck.
- **Charging.** The [allocation table](../visual-bible-v0.3/data/transfer-budgets.proposed.json) budgets 3,000 decimal kB at startup and 4,000 per uncached course. Each row names a group. Never sum the same group allowance across rows. Check foliage and Skykeep ambience against the first actual load. Confirm font and icon licenses for the exact delivered files. Toon A was selected and the [exact D8 reference](owner-decisions.md#priority-5-material-and-meadow-reference) took effect on December 20, 2026.

### Five approved bindings outside the 57

| Gap                  | Approved binding                                                                             | Outstanding proof                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| M2-G01 · Sand        | Reuse the crown and skirt generator with a separate sand role on M06.                        | Read the shelf from both directions and in grayscale.                                                                                |
| M2-G02 · Environment | Retain the signed two-stop sky, key, hemisphere fill and fog 28–78.                          | Recheck first-load allocation and profile resets before adopting a painted horizon.                                                  |
| M2-G03 · Landing     | Preserve the procedural support disc independently of transient landing dust.                | Check real height, misses, void, hazards and reduced motion.                                                                         |
| M2-G04 · Music       | Include an original shared motif in the two ambience masters.                                | Record score, stem and performance rights, credit, loop seams, mute and resume. Budget a separate track only after a scope decision. |
| M2-G05 · Interface   | Bind wordmark, font, icons and marker orders to actual gate, HUD, journal and reward states. | Check pending, durable and denied saves, keyboard focus, contrast and 44 px touch targets.                                           |

**Sky budget.** The signed gradient makes no panorama request. The [Skykeep horizon study](../skykeep-opening/README.md#horizon-study) compares two optional WebP files against the Skykeep allocation. The measurements below concern the earlier **Meadow** study only. Its 2048 × 1024 image (357,183 PNG bytes) produced two different size measurements.

| Method | Result |
| --- | --- |
| Offline Brotli estimate | Compressing the PNG in memory produced 266,639 bytes. This estimate excludes HTTP overhead. |
| [Local HTTP trial](../../../scripts/stage7-assets/sky.mjs) | The browser measured a 268,944-byte gzip body and 269,244 transfer bytes including overhead at all three viewport sizes. |

The five other study maps total 1,081,238 encoded bytes. Charging those maps and the gzip body to Meadow would exceed the 750,000-byte course texture allowance by **600,182 bytes**. The decoded panorama alone occupies 8 MiB of RGBA8 pixels before mipmaps. First-load attribution, cache reuse and the final asset set remain open.

## Review an amendment

Keep `proposal` and `ownership` aligned with the archive. Each `approval` starts with `status: pending_review` and null disposition, reviewer and date. Use `revise` with a note to return an item. For a real decision, set `status` to `approved`, add `by` and an ISO `at` date, and record the explicit disposition. The M2 values are `author`, `shared_binding`, `procedural`, `defer` and `remove`. The gap values are `bind`, `scope_change`, `defer` and `remove`. Give a reason for changes, deferrals and removals. Check dependencies and adjust the binding plan when a decision changes what is available. Only an authored delivery can fulfill `hero.pip`.

The archived, unfilled workbook and CSVs document the original proposals. Use the approved export for reconciliation. The workbook and CSV copies are review aids. In the workbook use the amber cells of **Assets** and **Gaps**. Enter a date as YYYY-MM-DD. For Pending and Revise leave the reviewer and date blank. Export those two sheets separately as comma-delimited UTF-8, or use the two supplied decision CSVs. The importer reads by ID and ignores formula results. It preserves M3 and rejects a changed proposal, missing row or overwrite of a prior approval.

```sh
node scripts/stage7-assets/review-csv.mjs --assets Assets.csv --gaps Gaps.csv
node scripts/stage7-assets/review-csv.mjs --assets Assets.csv --gaps Gaps.csv --out candidate.json
node scripts/stage7-assets/inventory.mjs --review candidate.json --gate
```

The first command is read-only. The second creates a new candidate and refuses to overwrite any file. Compare it with the register and the original owner record before adopting changes. An entry in a spreadsheet cannot establish authority. A change to an already approved row requires a separately reviewed register revision.

## Record evidence later

`evidenceDefaults` defines the blank fields for each asset. Put actual values in that row’s `evidence`. Unknown sizes stay null. Use repository-relative file paths and SHA-256 of the exact content. Keep proposed paths, code hashes and study timings separate from the production fields. For multiple hero sources use the complete import receipt as well.

- A `passed` evidence record needs an approved active disposition, source and runtime files, both hashes, raw bytes, measured cold transfer, signed geometry revision, license, provenance, credit, a rights record and a transfer record. Record each supporting file as `{path, sha256}`. The transfer JSON identifies `path`, `sha256` and `network_transfer_bytes` for the same runtime file. For reuse, name the source in `actual_binding` and verify its evidence first.
- Each `capture_refs` item names `shot`, `path`, `sha256`, `runtimeSha256` and `geometryRevision`. For `ART/SK-V05` identify distinct return frames with `state` set to `nothing earned`, `pending`, `durable` and `denied save`. The capture manifest must also retain render profile, viewport, DPR, input, save state, pose, camera, tick and issues for human review.
- This checker validates records and local files. It cannot judge the artwork, verify authorship or grant release. Keep full in-game import, hardware results, art-on and fallback replays and the M2 acceptance run at their integration gates.
