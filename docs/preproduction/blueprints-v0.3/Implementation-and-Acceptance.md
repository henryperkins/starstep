# Integration & acceptance contract

**Revision 0.3 · December 10, 2026 · proposed M2 B1/B2 handoff**

**Source geometry pin:** [`e50d04c`](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/src/game/levels.ts). Last full automated pass: [`939c03f`](https://github.com/henryperkins/starstep/commit/939c03fcaa726da34de2800deb1b0ab2cfeaba51). The newer alpha branch adds verification work; its ledger says it has not rerun `verify:m1`. M1 remains unaccepted. This package does not authorize integration. It supersedes only the v0.2 Skykeep and Meadow blueprints; the visual bible and Pip v0.3 remain unchanged.

Coordinates are simulation **world units, not meters**: +Y up, −Z forward at yaw 0. Plan view uses X horizontal and Z vertical (negative Z at top). For solid center `(x, z)`, top `y`, width `sx`, depth `sz`, height `sy`, `min = [x−sx/2,y−sy,z−sz/2]`, `max = [x+sx/2,y,z+sz/2]`. Existing solid indices are pinned; candidate indices append. Drawing handles are not production content IDs. Marker Y is the actual center/anchor; it is not necessarily floor height. Use JSON coordinates as the authoritative proposal, not generated scenery or illustration pixels. No underlying `TUNE` change.


## 01 / Requirements that remain unchanged

- Imperative Three.js, TypeScript simulation, React overlay and fixed 60 Hz. Pip's AABB half extents (.32,.58,.32) and v0.3 model/rig contract remain independent of visuals. All 23 original solids and all eight alpha crest IDs preserved; no move of original spawn, coin, gate or crest anchor.
- Preserve gate thresholds 0/1/3 during M2. The proposed catalog is eleven IDs: seven in the polished slice, four in inherited areas; no final 16/24 decision. No new M3 area, finale, V2 migration, remapping overhaul, engine rewrite or hosted CI.
- M1 must be formally accepted before integrating M2; `939c03f` automated pass remains historical, later branch `e50d04c` has not run `verify:m1` per ledger. This revision is isolated planning plus source-adapted evidence, not repo changes. Before coding, rebase review against the accepted candidate and regenerate evidence if source changed.

## 02 / Implementation sequence (reviewable change packages)

| Order | Package | Concrete work | Exit evidence |
|---:|---|---|---|
| 1 | Design lock | Approve annex and deck footprint, training/challenge qualification, checkpoint rank, gate implication, restoration and save rollback policy | Reviewed v0.3 data; exact M1 recovery point retained |
| 2 | Geometry only | Append candidate solids in listed order; no new crest or portal code; add tests for AABB bounds/seams, safe spawns and clearance | Old 5,460-tick native replay, 8 acquisitions; focused crossing+brake fixtures; candidate camera screenshots |
| 3 | Skykeep B1 | Add two stable crest IDs, sign and action-owned training feedback; maintain gate counts | Legal new routes, no false practice success, human entry cue |
| 4 | Meadow B1 | Add per-run mastery attempt, explicit checkpoint progression, return/celebration priority and run-state recovery | Native tests for all state transitions and actual new crest acquisition |
| 5 | Persistence and compatibility | Known ID catalog, durable read-back projection, warning/retry, backup/downgrade tests, no V2 | All eleven IDs round-trip; supported legacy and denied-save cases |
| 6 | UI and graybox review | Device-aware cues, checkpoint and return, journal/restoration, reduce-motion-safe feedback | All seven polished objectives and original eight reachable; physical tests and actual camera captures |
| 7 | B2 production | Bind approved art, Pip, materials and asset ownership to validated solids; align exact top/pivot, no collision inference | Asset validator, camera/route regression, native and reference-device performance evidence |
| 8 | B3/exit | Full onboarding, UI/feedback, formative study and M2 scope decision | Exact candidate local verification, no P0/P1, accepted slice, freeze 16/24 manifest |

Suggested `src/game/levels.ts`, `sim.ts`, `store.ts`, `bridge.ts`, `game-overlay.tsx` responsibilities follow roadmap B1; add narrow helper/test modules only when needed. Do not make art authoring or asset loader own gameplay flags. Use `src/game/diagnostics.ts` read-only traces and actual browser input or focused fixtures; separate debug scene from legal progression.

## 03 / Shared per-tick behavior contracts

Introduce explicit simulation events or narrowly scoped hooks when needed: launch accepted, support contact, checkpoint activated, crest earned/save result, portal requested and mode transition. Treat these as proposed event names, not implemented API. Authoritative step resolves movement/support; capture action at launch and contact before the existing `onLand()` resets it. Clear attempt on invalidations, qualify then evaluate pickup. A crest collection and its save attempt take precedence over a return/gate request in the same tick. Finish/skip celebration intentionally; no stale physical edge from previous mode. For course return, confirm destructive run reset where necessary; return to keep through normal lifecycle and `Input.cancelAll`. Retain previously confirmed durable data. Do not suspend input waiting for animation completion beyond explicit game mode. Cosmetic cues derived from state, never authoritative.

### Persistence and rollback decision

The old V1 writer filters IDs against its own known set. Simply adding new known IDs in M2 creates a downgrade risk: an old build on the same origin can drop the new IDs on write. Before adding any new crest, approve an operational rollback policy: preserve exact raw pre-M2 V1 and current M2 V1 backup on user-controlled/test export; validate JSON and restore in isolated test origin; never point an old writer at an M2 save on the same live origin. If reverting gameplay, keep the forward-compatible known-ID save implementation or require explicit safe restore of the pre-M2 snapshot while retaining M2 backup for later recovery. Do not overwrite unknown/future-version or corrupt data. Do not claim seamless old-client write compatibility. V2 migration belongs to M3, and any separate preferences record for M2 must have a defined backup/precedence policy. Test real save failures, read-back, retry, reload and exact original payload on quota/corrupt/future cases. Never operate on personal production saves in QA.

## 04 / Evidence and test matrix

| Test | Scenario | Required pass evidence |
|---|---|---|
| BASE-01 | Original geometry compare, append indices | Existing 8+15 solids unchanged; no positive-volume intersections involving new solids |
| BASE-02 | Full original legal campaign from fresh title | 8/8 IDs, actual gates/red counts, return/reload. Geometry-only candidate should retain exact prior ticks; approved gameplay changes may require new recorded legal inputs with explanation |
| GEO-01 | MP00/M00 seam and MP00B joins | Walk/stop/diagonal/jump both directions, no stuck/unsafe support or new one-way edge |
| GEO-02 | Ground approaches, deck undersides, corners, camera, falling | New solid clearance, no unintended auto-step through underside; full AABB and expected support |
| SK-01 | First-time portrait arrival and gate cue | Real uncoached player sees cue, bypasses fountain, enters open Meadow without hub requirement |
| SK-02 | New courtyard and lookout | Fresh save, actual acquisition and reload of both IDs; no invisible barriers or required sequence |
| SK-03 | Practice success/refusal | Actual long from KP04→KP05 qualifies; walking around, normal jump, wrong support, fall, repeated or stale input do not; cue non-durable |
| SK-04 | Wall lesson | Same-wall refusal, alternate-wall contact and safe retry; readable camera |
| SK-05 | Gate graph and expanded counts | 0/1/3 thresholds, lock prompt accurate, hub-only Ember possibility explicitly approved, no regressions for old saves |
| SK-06 | Restoration | Identical return view before/after first crest; earned-but-not-durable pending, failed and successful retry, reload; no false success |
| MR-01 | Original summit, secret and red | Original locations, true collection, reverse hedge path, multiple pickup orders and missed-coin revisits verified, safe altar and recovery |
| MR-02 | Complete mastery route | Legal fresh entry, seam, MP01→MP03, actual long to MP04, first qualified landing, ordinary pickup once, return/reload. No debug injection |
| MR-03 | Shortcut attempts | M14 direct, ground bypass, wrong support, normal jump or dive, interrupted flight, stale flag do not qualify; valid retry works |
| MR-04 | Speed/landing/retry matrix | Varied full/partial input and early/late takeoff, braking, edge, safe catch ground and checkpoint; no guaranteed reach claims from single fixture |
| MR-05 | Checkpoint support/rank | C1→C2; C2→C1 remains C2; fly/below/near with wrong support doesn't activate; exact safe spawn and one cue; phase/patrol tests |
| MR-06 | Run state | Damage/fall/zero-health preserve red set, regular coins, defeated enemies and durable crests; no halving; restart/leave reset run only |
| MR-07 | Return and success choice | Same-tick crest wins, held/cancelled input rejected, Continue stays, explicit Return to S, lock and pause-hub behavior, save denial warning/retry/return |
| SAVE-01 | Expanded V1 catalog | Old 8 and new 3 known IDs round-trip unique; old save preserved, unknown-version protected, backup/restore proof, no downgrade data loss |
| CAM-01 | 13 static scenarios reproduced in engine | Landscape/portrait, real mesh/props, look/reset/shake, near plane, safe landings, HUD and input ownership; all visual issues resolved |
| DEVICE-01 | Human legal all-seven slice and baseline regression | Physical keyboard/mouse, pad, iOS and Android touch; viewport, device, SHA, route evidence; no debug injection |
| PERF-01 | Reference-device measurement and lifecycle | M1/M2 ratified targets, actual frame/load/transfer, warmed resource plateau and no crash; retain logs |

The isolated source-adapted evidence covers BASE-01 (static only), BASE-02 (geometry-only adapted), part of SK-03/MR-04 (focused crossing, not interaction), and static spawn checks within MR-05. All other tests are proposed. The full new native/browser/device suite must run after approval; none of these test names implies implementation. Add test data to existing local runner; proposed `verify:m2` can wrap `verify:m1` and new B1/B2/B3 tests, never weaken previous gates.

## 05 / Camera study outcomes

The perspective studies produce an actual AABB raycast at known coordinates; for each scenario the *target center* is projected using the current vertical FOV and tested for line of sight. They model the source desired camera with first-hit margin for an outside-origin target; all sampled desired camera rays were unobstructed, so no inside-origin recovery needed in these specific views. They do not model props, full near-plane volume, smoothing, shake, movement basis, animation or UI. Use [camera-sightline-evidence.json](data/camera-sightline-evidence.json) to reproduce poses. A review of source-aligned poses cannot replace physical player testing from unaligned angles or the open M1 rendered-camera review.

| Scene | Target | Landscape | Portrait | Disposition |
| --- | --- | --- | --- | --- |
| SK-V01 | Meadow gate center | center ray clear | outside viewport | Review sign & west bypass |
| SK-V01B | Meadow gate center | center ray clear | center ray clear | Review real renderer |
| SK-V02 | K05 top center | center ray clear | center ray clear | Review real renderer |
| SK-V03 | K07 landing center | center ray clear | center ray clear | Review real renderer |
| SK-V04 | wall-lane floor | center ray clear | center ray clear | Review real renderer |
| SK-V05 | KP05 landing | center ray clear | center ray clear | Review real renderer |
| MR-V01 | first terrace top | center ray clear | center ray clear | Review real renderer |
| MR-V02 | first safe landing | center ray clear | center ray clear | Review real renderer |
| MR-V03 | M08 landing | center ray clear | center ray clear | Review real renderer |
| MR-V04 | M06 safe shelf | center ray clear | center ray clear | Review real renderer |
| MR-V05 | return interaction | center ray clear | center ray clear | Review real renderer |
| MR-V06 | MP04 landing center | center ray clear | center ray clear | Review real renderer |
| MR-V07 | summit terrace | center ray clear | center ray clear | Review real renderer |

Capture actual view per scene and extra failure/recovery states with exact SHA, input modality, physical device and browser, viewport/DPR, quality, yaw/pitch/position, active IDs, camera collision trace, screenshot/video and observed issue. For mobile test control overlays and both orientations while fingers are held. Graybox overlays must never be treated as rendered production proof. The v0.3 visual bible's Meadow full-resolution standalone gameplay concept remains outstanding; this revision supplies geometry/camera studies, not new photoreal or final game artwork.

## 06 / Production and performance boundaries

Use the visual bible v0.3 asset orders and budgets (reference copies in `references/`) and the Pip v0.3 rig/palette contracts. Build actual terrain crowns to exact solid extents; supports and art skirts below the collision tops, no ornamental overhang presented as footing. Annex must use the shared grass/soil/timber kits, not a new unique texture family; profile the extra area and deck geometry. Use non-solid signals and marker materials in the existing asset manifest. Do not allocate a new performance budget for the annex until measured. Ratify or revise the GDD's proposed desktop p95 ≤20ms/mobile ≤40ms, title/hub p75 ≤3/5s, warm/cold transitions p95 ≤2/5s, initial compressed ≤3MB, per-course assets ≤4MB and median recovery under3s on reference hardware. Software WebGL or static raycast doesn't satisfy hardware targets. Compare old/new candidate on equivalent quality and area states. Use local verification only, no GitHub Actions.

## 07 / Decisions for review

| Decision | Recommended disposition |
|---|---|
| Skykeep training pad .75 height | Approve for graybox, not final art |
| Meadow annex + catch apron | Approve geometry candidate; verify seam, art massing and hardware |
| Mastery qualification | Approve one explicit actual long-jump crossing; no secret order or timer |
| Checkpoint rank | Approve monotonic within current run, reset on restart/leave |
| Portal / crest priority | Approve safe explicit return and persistence warning flow |
| Hub gate implication | Accept original count thresholds temporarily; M3 handles route-gated graph |
| V1 rollback | Approve backup/isolated-origin policy before ID additions |
| M2/M3 status | Still blocked by M1 acceptance; no integration now |

Sources: [levels.ts](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/src/game/levels.ts), [sim.ts](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/src/game/sim.ts), [render.ts](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/src/game/render.ts), [view-clip.ts](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/src/game/view-clip.ts), [save.ts](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/src/game/save.ts), [roadmap](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/docs/STARSTEP-Roadmap.md), [GDD](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/docs/STARSTEP-GDD.md), [ledger](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/docs/verification/roadmap-status.md), [collision report](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/docs/verification/collision-report.md). Prior exact blueprints retained in `references/`. No repo write, production asset authoring, native M2 execution, merge or deployment occurred in this pass.
