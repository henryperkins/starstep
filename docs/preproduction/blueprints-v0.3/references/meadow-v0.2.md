# 04 / Meadow Rise level blueprint

**Drawing MR–01 / MR–02 · Revision 0.2 · Proposed M2 graybox**  
Gameplay intent: a forgiving first course teaching orientation, basic jumps and chain timing, with a summit route, hedge secret, red collection loop, optional timber mastery and safe course return. Produce the first complete course lifecycle, not a new physics or save system.

![Meadow scaled plan](boards/meadow-plan.svg)

## Coordinate and evidence convention

X is horizontal in plan; Y is vertical; −Z is forward from yaw 0, shown up on plan. Units are simulation world units, **not meters**. Each solid is described by center X/Z, top Y and full width × depth × height; derive `min = [x−sx/2, top−sy, z−sz/2]`, `max = [x+sx/2, top, z+sz/2]`. Source solid array indices are preserved in the JSON; drawing labels are local review handles, not new stable gameplay IDs. A marker's Y is the world/simulation point from the source, not necessarily a floor height. Dashed blue solids/markers and proposed relocations are **new design candidates**, not part of `939c03f`. Plan arrows are schematic route intentions, not recorded playback. Sections unfold the route for readability; horizontal distances are defined by the schedule, not by section illustration spacing.

The verified native eight-crest route contains 5,460 input ticks at fixed 60 Hz. It proves the original objectives under the existing geometry, not any proposed layout below. M1 physical traversal and camera/collision review remain open. Reconfirm the accepted M1 SHA and actual current source before authoring B1. Do not modify baseline movement or level coordinates in a visual-only B2 change.


## 1. Existing geometry and anchors

The alpha ground is 24×26, top Y=0, X −12…12, Z −5…21. Three ascending terraces lie north toward the summit; three lower eastern shelves form the hedge route. Eight small elevated timber decks support the red-coin route. Fifteen source solids, eleven regular coins, eight red coins, three crests, four enemies, one checkpoint and no physical return portal. Kill Y=−10; no lava. The physical return portal proposed here is new interaction behavior; the existing pause-menu hub action remains available.

| Drawing ID | Status | Center X/Z | Top Y | Full width × depth × height | Material |
|---|---|---:|---:|---:|---|
| M00 | existing | (0, 8) | 0 | 24 × 26 × 4 | grass |
| M01 | existing | (0, -2) | 1.05 | 12 × 8 × 2.2 | grass |
| M02 | existing | (0, -9) | 2.15 | 10 × 8 × 2.6 | grass |
| M03 | existing | (0, -16.6) | 3.4 | 12 × 8 × 2.8 | grass |
| M04 | existing | (10.2, -1.5) | 0.15 | 6 × 11 × 1.4 | grass |
| M05 | existing | (11.2, -11) | 0.15 | 5 × 10 × 1.4 | grass |
| M06 | existing | (11.2, -18.4) | 0.45 | 5.2 × 5.2 × 1.5 | sand |
| M07 | existing | (-8, 14) | 1.5 | 2.4 × 2.4 × 0.4 | wood |
| M08 | existing | (-9.3, 11.3) | 2.4 | 2.3 × 2.3 × 0.4 | wood |
| M09 | existing | (-8.5, 8.5) | 3.2 | 2.3 × 2.3 × 0.4 | wood |
| M10 | existing | (-6.4, 5.8) | 3.9 | 2.2 × 2.2 × 0.4 | wood |
| M11 | existing | (-4, 3.2) | 4.55 | 2.2 × 2.2 × 0.4 | wood |
| M12 | existing | (-1.5, 0.6) | 5.05 | 2.2 × 2.2 × 0.4 | wood |
| M13 | existing | (1.5, -2.2) | 4.3 | 2.3 × 2.3 × 0.4 | wood |
| M14 | existing | (4.6, 8) | 2.2 | 2.4 × 2.4 × 0.4 | wood |
| MP01 | proposed | (8, 18) | 0.75 | 3 × 3 × 0.35 | wood |
| MP02 | proposed | (8, 14.7) | 1.5 | 3 × 3 × 0.35 | wood |
| MP03 | proposed | (8, 11.4) | 2.25 | 3 × 3 × 0.35 | wood |
| MP04 | proposed | (8, 6.4) | 2.25 | 3 × 3 × 0.35 | wood |

| Drawing marker | Feature | X, Y, Z | Status |
|---|---|---|---|
| S | spawn | (0, 2.2, 18) | existing |
| C2 | checkpoint | (0, 3.1, -9) | existing |
| A | meadow-summit | (0, 5.1, -17.2) | existing |
| B | meadow-secret | (11.2, 1.9, -19) | existing |
| D | meadow-reds / 8 | (0, 2.3, 16.2) | existing |
| C1 | early checkpoint | (0, 0.95, 6.8) | proposed |
| P | return portal | (3.5, 4.35, -17) | proposed |
| M | meadow-mastery | (8, 3.55, 6.4) | proposed |

## 2. Main route: teach → practice → test → reward

| Sequence | Geometry / marker | Intended lesson and failure policy |
|---|---|---|
| Arrival | S (0,2.2,18), yaw 0, M00 | Safe movement; show summit landmark north, readable coin trail. Keep early mastery/red options secondary. |
| Warm-up | M00, regular coins m1–m5 | Teach move/camera and simple jump; no compulsory advanced action. Keep enemy patrols readable and test damage/recovery. |
| Early checkpoint | C1 proposed (0,0.95,6.8), r=2.0, yaw 0 | Before first raised terrace; clear activation cue, unobstructed body and camera spawn. Avoid accidental reactivation after returning from a higher checkpoint. Define checkpoint selection explicitly. |
| First step | M01 top 1.05, Z center −2 | Existing `meadow-hop` cue near (0,5.5) teaches jump. Approach clear and visible. |
| Chain step | M02 top 2.15, Z center −9 | Existing `meadow-chain` cue near (0,−4.2); short rise and wide landing. Preserve C2 at (0,3.1,−9) r=3.2. |
| Summit | M03 top 3.4, route crest (0,5.1,−17.2) | Third rise 1.25, visible safe top. Actual crest acquisition persists. Brief skippable celebration; continue exploring or return. |
| Course return | P proposed (3.5,4.35,−17), same terrace | Clearly marked contextual return after route crest, no auto-exit. Keep pause-menu return available before/after. |

Measured source-adapted normal jump apex is 1.771 u; 70% = 1.240 and 85% = 1.505. Existing rises 1.05, 1.10 and 1.25 (approximately 59%, 62%, 71% of that single reference apex) are initial design checks only. They do not establish repeatable horizontal reach, landing clearance or human usability. The existing sequence is replay-proven; retain it initially, then adjust narrowly if M1/M2 physical playtest demonstrates a problem. Existing M00→M01 footprint overlaps by 7 u along Z (M00 starts at −5, M01 extends to +2), M01→M02 overlap 1 u and M02→M03 overlap 0.4 u. Upper/lower solid overlap and collision behavior require actual tests; do not infer traversability from plan alone.

## 3. Exploration path — Behind the Hedge

The existing east shelves M04, M05 and M06 sit at tops 0.15, 0.15 and 0.45. M04 is centered (10.2,−1.5) with depth 11; M05 centered (11.2,−11) depth 10; M06 at (11.2,−18.4) depth 5.2. This provides a readable lower route separate from the summit. Preserve `meadow-secret` at (11.2,1.9,−19). Existing coins m10 and m11 point toward it. Use selective hedge silhouette/coin breadcrumbs, not an opaque barrier that hides the only safe landing. Existing props are not collision walls; a proposed solid hedge would need its own B1 approval. Prove legal outbound and return from the branch, no forced death, no confusing invisible wall, and camera visibility from portrait and landscape.

## 4. Collection loop — Meadow Reds

Eight existing elevated timber solids M07–M14 correspond to red coins mr1–mr8. Existing red altar is (0,2.3,16.2), gated at exactly eight red coins. Preserve the altar and positions during the initial art pass. The sequence shown on the plan is a teaching/order suggestion, not an enforced one-way route. Ensure missed red coins can be revisited safely. After the eighth coin, expose the actual altar and tracker; avoid needless backtracking where a safe downhill path is available. Test red progress through checkpoint recovery, then reset only on explicit restart/leave according to the B1 run-state policy.

| ID | Position X, Y, Z |
|---|---|
| `mr1` | (-8, 2.15, 14) |
| `mr2` | (-9.3, 3.05, 11.3) |
| `mr3` | (-8.5, 3.85, 8.5) |
| `mr4` | (-6.4, 4.55, 5.8) |
| `mr5` | (-4, 5.2, 3.2) |
| `mr6` | (-1.5, 5.7, 0.6) |
| `mr7` | (1.5, 5, -2.2) |
| `mr8` | (4.6, 2.9, 8) |

## 5. Optional mastery — Timber Trail

New `meadow-mastery` objective proposed at (8,3.55,6.4), above MP04. Use MP01→MP02→MP03 rising by 0.75 each and MP03→MP04 at equal top Y=2.25. Deck widths/depths 3.0×3.0; centers 3.3 apart along Z for initial sequence (0.3 nominal edge gap), then 5.0 apart (2.0 edge gap). A long jump is the intended final skill, but the objective may be reached through a creative legal alternate movement route; do not force a hidden action sequence or timer. Underlying safe base ground covers the proposed route, so a missed jump is recoverable. Deck solids are 0.35 thick, with decorative posts declared non-solid unless separately modeled and tested. The source-adapted long-jump travel of 3.863 u is not an edge-to-edge safe clearance guarantee. Validate run-up length, effective landing width after body margins, braking, physical touch/controller reliability and camera sightlines before locking any dimension.

Move the existing tree marker at (9,15) X/Z to proposed (10.8,19.8) only after reviewing crown clearance at the base edge. MP04 is near mr8 and the approach to the hedge; verify alternate routes are still legal and red collection is not obstructed. No new enemies or combat mechanics. If this route harms the original campaign replay, isolate the cause and revise proposed geometry rather than globally retuning physics.

![Meadow route sections](boards/meadow-sections.svg)

## 6. Course-run, persistence and recovery contract

- Course entry resets health/run counters/enemy state; checkpoint activation is explicit and tied to safe spawn. C1 and C2 proposed behavior: retain the most recently valid checkpoint; do not silently overwrite a later checkpoint by passing beneath it or by imprecise X/Z-only detection. Test vertical tolerance, overlap order, activation feedback, spawn clearance and camera yaw. Exact policy is a B1 decision, not implemented by this blueprint.
- Ordinary falls and health recovery retain earned durable crest IDs, red progress, regular run coins and defeated enemies. GDD proposes no coin-halving on death; this is a B1 behavior change and must be independently verified. Health recovery and invulnerability stay deterministic. Explicit restart/leave resets course-run state with confirmation where destructive; no durable crest loss.
- Summit acquisition commits the crest using existing V1 storage semantics. The proposed success choices keep gameplay frozen during presentation; continuation resumes and return uses real guarded action. No hidden auto-return or duplicate acquisition. Red/mastery/secret can occur in any legal order. If saving fails, preserve in-memory result, show clear persistent warning, retry when available and never falsely indicate durable success.
- Preserve the three original Meadow crest IDs and all eight alpha IDs; M2 adds `meadow-mastery` plus two hub IDs. Keep `starstep-save-v1` progression; document rollback risk if an old build filters newly earned IDs. Separate preferences record is a proposal. No V2 migration or final unlock graph until M3.

## 7. Existing actors and cues

| Enemy | Center X/Z, support top | Patrol / range / speed |
|---|---|---|
| `me1` | (3.2, 9), Y 0 | x / 2.4 / 1.05 |
| `me2` | (-4, 4), Y 0 | x / 2.1 / 0.9 |
| `me3` | (1.5, -1.2), Y 1.05 | x / 2 / 1.15 |
| `me4` | (-6, 14), Y 0 | z / 1.8 / 1.25 |

Current cue anchors: `meadow-hop` (0,5.5) r3.2; `meadow-chain` (0,−4.2) r3; `meadow-long` (−6.2,14.2) r2.6; `meadow-back` (3.4,10.4) r1.6. Convert hardcoded keyboard wording into device-aware short lessons, preserve cue intent, and avoid false instruction during pause/crest/recovery. If a cue moves to a new station, verify its range and priority with actual physical play. Keep existing patrol behavior and regular coins initially.

| ID | Position X, Y, Z |
|---|---|
| `m1` | (0, 1, 16) |
| `m2` | (0, 1, 13) |
| `m3` | (1.5, 1, 10) |
| `m4` | (-1.5, 1, 7) |
| `m5` | (0, 1, 4) |
| `m6` | (0, 1.9, -1) |
| `m7` | (0, 3, -8) |
| `m8` | (0, 4.3, -15) |
| `m9` | (6, 1, 12) |
| `m10` | (10, 1, -6) |
| `m11` | (11, 1.4, -17) |

## 8. Meadow asset handoff

| Kit | Binding / visual purpose |
|---|---|
| Grass crown and soil skirt | M00–M05 exact solid bounds; layered earth shapes below support only |
| Summit marker | M03 top/crest location, landmark readable from arrival, safe altar silhouette |
| Sand / hedge | M06 and east shelf transitions; hedge vegetation stays non-solid and away from safe edges |
| Red timber | M07–M14 shared deck kit exact tops; independent shape/engraving for mr1–mr8 |
| Mastery timber | MP01–04 approved geometry before asset authoring; supports visual-only unless tested |
| Return/checkpoint signs | C1/C2/P explicit simulation interaction and state; accessible labels/symbols |
| Moss critter | Existing enemy body and patrol positions, distinguish from bushes; simple animation no AI change |
| Foliage | Reusable tree/hedge/shrub variants; clear jump/land approach cones and no camera obstruction |
| Lighting/audio | Meadow art profile, subtle orchard ambience and readable movement/reward/recovery cues |

## 9. Acceptance matrix

| ID | Scenario | Required proof |
|---|---|---|
| MR-01 | Fresh entry, fundamentals | Find gate and complete route without coaching; device-specific prompts readable |
| MR-02 | Main terrace route | Legal `meadow-summit`; human completion across keyboard/controller/physical touch; falls recover |
| MR-03 | Hedge route | Legal `meadow-secret`, return without forced death, landings/camera legible |
| MR-04 | Eight-red collection | All mr1–mr8 collected via inputs, tracker 8/8, `meadow-reds` actual altar acquisition, recover and revisit missing coins |
| MR-05 | Mastery route | Legal `meadow-mastery` from empty/valid course state, repeatable optional skill route, safe retry |
| MR-06 | C1/C2 and hazards | Checkpoint activation, valid recovery pose, invulnerability, no coin-halving, no unsafe/embedded spawn |
| MR-07 | Course success / return | Actual summit crest, continue or use P, normal pause return, hub restoration and reload |
| MR-08 | Persistence faults | V1 known IDs, unsupported version preserved, denial/retry, no duplicate/new-ID loss |
| MR-09 | Original regression | Original eight-crest replay/gate tests pass against accepted M2 geometry (rerecord legal input only if necessary); new seven-slice objectives proven |
| MR-10 | Device performance / visual | Actual screenshots at entry, steps, narrow/red, mastery, hedge, summit and recovery; hardware timing and asset/resource budgets accepted |

First-time study target in GDD: at least five new players per modality, ≥80% first-route completion within fifteen minutes (report counts and caveats). Observe without coaching. Record cold start, time to movement, gate discovery, failures, recovery, camera/control complaints and visible restoration. Do not claim that the 5,460-tick native replay equals a human session length.

**Decision before implementation:** accept or revise MP01–04, C1 and return portal geometry/activation. New coordinates are a candidate, not verified. Source-derived extents are in `data/meadow-blueprint.json` and CSV schedule. Keep initial art pass geometry unchanged; finish B1 graybox and legal traversal before producing final meshes.
