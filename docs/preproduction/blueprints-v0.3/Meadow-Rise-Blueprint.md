# MR / Meadow Rise — The first production course

**Revision 0.3 · December 10, 2026 · proposed M2 B1/B2 handoff**

**Source geometry pin:** [`e50d04c`](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/src/game/levels.ts). Last full automated pass: [`939c03f`](https://github.com/henryperkins/starstep/commit/939c03fcaa726da34de2800deb1b0ab2cfeaba51). The newer alpha branch adds verification work; its ledger says it has not rerun `verify:m1`. M1 remains unaccepted. This package does not authorize integration. It supersedes only the v0.2 Skykeep and Meadow blueprints; the visual bible and Pip v0.3 remain unchanged.

Coordinates are simulation **world units, not meters**: +Y up, −Z forward at yaw 0. Plan view uses X horizontal and Z vertical (negative Z at top). For solid center `(x, z)`, top `y`, width `sx`, depth `sz`, height `sy`, `min = [x−sx/2,y−sy,z−sz/2]`, `max = [x+sx/2,y,z+sz/2]`. Existing solid indices are pinned; candidate indices append. Drawing handles are not production content IDs. Marker Y is the actual center/anchor; it is not necessarily floor height. Use JSON coordinates as the authoritative proposal, not generated scenery or illustration pixels. No underlying `TUNE` change.


## 01 / Course intent

A first course with a legible summit ascent, optional hedge discovery, eight red coins, a separate skill-focused Timber Trail and a safe return. Main route is understandable without completion of optional objectives; no new movement mechanic or mandatory timer. Preserve all original fifteen solids, nineteen coins (eleven ordinary/eight red), four enemy patrols, three crest positions and the existing checkpoint position. Source M00 spans X −12…12, Z −5…21 at top0; kill Y=−10; no lava. New east annex and its catch apron enlarge the optional training footprint only; no original solid is shifted or replaced.

![MR–01 dimensioned plan](boards/meadow-plan.svg)

The approved visual language is grass crown and soil skirt, honey timber, warm stone, readable edges and calm decoration. The smaller v0.3 Meadow reference remains a style study; neither a decorative bridge nor a waterfall may change physics. Actual camera/geometry and a later full-resolution art keyframe still need approval.

## 02 / Dimensioned solid and anchor schedule

| ID | State | Candidate index | Center X/Z | Top Y | W × D × H | Material |
| --- | --- | --- | --- | --- | --- | --- |
| M00 | existing | 0 | (0, 8) | 0 | 24 × 26 × 4 | grass |
| M01 | existing | 1 | (0, -2) | 1.05 | 12 × 8 × 2.2 | grass |
| M02 | existing | 2 | (0, -9) | 2.15 | 10 × 8 × 2.6 | grass |
| M03 | existing | 3 | (0, -16.6) | 3.4 | 12 × 8 × 2.8 | grass |
| M04 | existing | 4 | (10.2, -1.5) | 0.15 | 6 × 11 × 1.4 | grass |
| M05 | existing | 5 | (11.2, -11) | 0.15 | 5 × 10 × 1.4 | grass |
| M06 | existing | 6 | (11.2, -18.4) | 0.45 | 5.2 × 5.2 × 1.5 | sand |
| M07 | existing | 7 | (-8, 14) | 1.5 | 2.4 × 2.4 × 0.4 | wood |
| M08 | existing | 8 | (-9.3, 11.3) | 2.4 | 2.3 × 2.3 × 0.4 | wood |
| M09 | existing | 9 | (-8.5, 8.5) | 3.2 | 2.3 × 2.3 × 0.4 | wood |
| M10 | existing | 10 | (-6.4, 5.8) | 3.9 | 2.2 × 2.2 × 0.4 | wood |
| M11 | existing | 11 | (-4, 3.2) | 4.55 | 2.2 × 2.2 × 0.4 | wood |
| M12 | existing | 12 | (-1.5, 0.6) | 5.05 | 2.2 × 2.2 × 0.4 | wood |
| M13 | existing | 13 | (1.5, -2.2) | 4.3 | 2.3 × 2.3 × 0.4 | wood |
| M14 | existing | 14 | (4.6, 8) | 2.2 | 2.4 × 2.4 × 0.4 | wood |
| MP00 | proposed | 15 | (14.75, 12.5) | 0 | 5.5 × 17 × 4 | grass |
| MP00B | proposed | 16 | (15.35, 2) | 0 | 4.3 × 4 × 4 | grass |
| MP01 | proposed | 17 | (15.3, 18) | 0.75 | 3 × 3 × 0.35 | wood |
| MP02 | proposed | 18 | (15.3, 14.7) | 1.5 | 3 × 3 × 0.35 | wood |
| MP03 | proposed | 19 | (15.3, 11.4) | 2.25 | 3 × 3 × 0.35 | wood |
| MP04 | proposed | 20 | (15.3, 5.4) | 2.25 | 3 × 5 × 0.35 | wood |


Candidate solids append MP00, MP00B, MP01–MP04 at indices 15–20. MP00 bounds X 12…17.5, Z 4…21; MP00B bounds X 13.2…17.5, Z 0…4. Both top0 and thickness4. MP00 joins M00 at X=12 for Z 4…21. MP00B joins MP00 at Z=4; it touches M04's east edge X=13.2 without positive-volume overlap. The annex keeps a full grounded catch area under all mastery decks; the terminal apron supports overshoot without forcing a cliff drop. Native seam/support/camera and visual clearance are still required. Decks center X=15.3; no old east-shelf geometry is replaced. Existing tree at (9,15) no longer sits within the relocated lane; retain source props initially and review crowns in renderer. Do not infer collision for vegetation or timber supports.

| ID | Name | Position X/Y/Z | State / function |
| --- | --- | --- | --- |
| S | spawn | (0, 2.2, 18) | existing · source anchor |
| C2 | checkpoint | (0, 3.1, -9) | existing · source anchor |
| A | meadow-summit | (0, 5.1, -17.2) | existing · source anchor |
| B | meadow-secret | (11.2, 1.9, -19) | existing · source anchor |
| D | meadow-reds / 8 | (0, 2.3, 16.2) | existing · source anchor |
| C1 | early checkpoint | (0, 0.95, 6.8) | proposed · center spawn |
| P | return portal | (3.5, 4.35, -17) | proposed · interaction anchor |
| M | meadow-mastery | (15.3, 3.55, 6.4) | proposed · skill-gated optional crest |
| J0 | mastery start stripe | (15.3, 2.265, 11) | proposed · non-solid cue |
| J1 | mastery takeoff stripe | (15.3, 2.265, 9.84) | proposed · non-solid cue |
| J2 | mastery landing target | (15.3, 2.265, 5.97) | proposed · non-solid cue |
| J3 | brake zone end | (15.3, 2.265, 3.6) | proposed · non-solid cue |


![MR–02 true-axis sections](boards/meadow-sections.svg)

Actual cuts through main ascent (X=0), hedge shelf (X=11.2), mastery (X=15.3) and annex seam (Z=11.4). They are plotted with equal horizontal and vertical scale within each panel. Exact extents and marker Y values: [JSON](data/meadow-blueprint.json), [CSV](data/meadow-solids.csv), [marker CSV](data/meadow-markers.csv).

## 03 / Main route — arrival to summit

| Stage | Anchor / geometry | Lesson and acceptance |
|---|---|---|
| Entry | S (0,2.2,18), yaw0; M00 | Begin moving, read summit and next safe terrace. Optional red/mastery routes remain visually secondary. |
| Warm-up | M00, m1–m5 | Move and camera, safe short/full jumps, readable enemy behavior |
| Early recovery | C1 (0,.95,6.8), radius2 | Optional new checkpoint before raised terrace; only grounded on M00 can activate |
| First step | M01 top1.05 | Basic jump: wide safe landing and original cue `meadow-hop` near (0,5.5) |
| Chain lesson | M02 top2.15; C2 (0,3.1,-9) radius3.2 | Chain rhythm at original cue; later checkpoint only grounded on M02 |
| Route reward | M03 top3.4; A (0,5.1,-17.2) | Actual `meadow-summit` pickup (existing radius1.12); save attempt, visible status and explicit choice |
| Return | P (3.5,4.35,-17) | Safe approach on M03; fresh interact or success menu returns to keep |

Main rises 1.05, 1.10, 1.25 u; against the single measured full normal jump apex1.771 u these are about 59%,62%,71%. The GDD's 70% introductory /85% harder mandatory starting guidance applies to *reliably repeatable* envelopes, not just these isolated maxima. Preserve existing route and re-measure actual reach, margins, device timing and landing depth. M00/M01 footprint overlap along Z=7 u, M01/M02=1 u, M02/M03=.4 u. These are source relationships, not new errors or a guarantee of vertical collision resolution. Prior native campaign acquired A at tick583; geometry-only adapted candidate matches. Do not change the old step heights without evidence and updated replays.

## 04 / Optional exploration and collection

**Behind the Hedge:** M04 (top.15, center10.2,-1.5) → M05 (.15,11.2,-11) → M06 (.45,11.2,-18.4), crest B `(11.2,1.9,-19)`. Retain m10/m11 breadcrumbs; low greenery masks the *view* of the secret but must not masquerade as a collision barrier or hide a required landing. Test both outbound and reverse routes, safe landing and retry. The annex is outside the original route and doesn't force the player into mastery. Prior native and adapted candidate both acquire the original secret at tick1463; this is one input route, not proof of every approach.

**Meadow Reds:** M07–M14 retain the eight `mr` coins and D at `(0,2.3,16.2)` gated on eight. A red coin must be distinct by shape and color; show `n/8` once relevant. The plan's route arrows are suggested exploration, not an imposed collection order. Let missed red coins be revisited; do not force leaving the course to return. The proposed annex adds no red coins. Prior native and candidate adapted replay both acquire D at tick2682. Verify red progress and all run coins persist through ordinary recovery; leaving/restart reset the run, but earned crest IDs stay durable. Existing collision contacts and visual platforms must be reviewed after asset integration.

## 05 / Timber Trail — revised mastery proposal

The previous MP04 at (8,2.25,6.4) was .7 u horizontally from M14 and only .05 u higher, making an unintended shortcut plausible. Simply shifting the lane within the existing east courtyard was also not safe: four variants (X=9.6,9.8,10.0,10.3) lost four original crests in adapted replay. The revised design **rejects those layouts**, introduces a separate outboard terrace and makes the mastery challenge explicit. All original eight replays remain intact under the new geometry-only candidate.

| Element | Candidate dimensions / rule |
|---|---|
| MP00 / annex | 5.5 × 17 × 4, top0; flush seam with M00 |
| MP00B / catch apron | 4.3 × 4 × 4, top0; safe terminal buffer |
| MP01 | 3 × 3 × .35, top .75, Z18 |
| MP02 | 3 × 3 × .35, top1.5, Z14.7 |
| MP03 / launch | 3 × 3 × .35, top2.25, Z11.4 |
| MP04 / landing | 3 × **5** × .35, top2.25, Z5.4; Z bounds 2.9…7.9 |
| M / crest | `meadow-mastery` at `(15.3,3.55,6.4)`, revealed only after valid crossing |

All four decks center X15.3. MP01→02→03 centers 3.3 apart, .3 gaps and .75 rises. Final gap2.0 (MP03 leading edge Z9.9, MP04 receiving edge Z7.9), equal-height tops. M14→MP04 X edge gap is 8.0 u, with Z footprint overlap1.1. This removes the old adjacency, not every creative shortcut. MP04 includes extra braking length and the catch apron. A missed jump lands on safe ground in the lane interior; an intentional run beyond the annex perimeter can still fall and must recover correctly. Keep approach via M00 seam visible and free of decorative rails. The extension is an explicit proposed B1 geometry addition and needs approval.

![MR–03 measured-event clearance and stopping](boards/meadow-long-jump.svg)

### What was actually tested

A controlled source-adapted fixture placed Pip grounded on MP03 at `(15.3,2.83,11)`. W for14 ticks reached6.5 u/s at Z9.837; W+Shift+Space launched `long`; W+Space held to first grounded landing on MP04 on tick19 at Z5.974, with vz−12.2. After60 neutral ticks Pip stopped at Z3.594, still supported by MP04, speed0, health8. Braking travel from landing =2.380 u; remaining center clearance to north edge =.694 u, conservative body-edge clearance =.374 u. These are exact observations from one fixture, not a distribution or universal safety guarantee. The initial 2.0 gap plus two .32 body-edge margins is 2.64 u, about 68% of the observed 3.863 u flat long-jump travel; use it only as a preliminary check. Test varied run-up, analog magnitude, early/late takeoff and release, both touch orientations and controller before geometry lock. Capture missed jumps and ground seam crossings. A 5-u target makes braking safer without arbitrary global retuning.

### Qualification contract (proposed, not implemented)

A mastery crest is not merely an inaccessible collectible. An explicit visible marker reads “Long jump from the launch stripe to the marked deck.” Alternative routes remain explorable; they do not count as this technique. Use a simulation-owned per-run challenge state, not a visual trigger or button sequence. This is a new B1 design decision and needs approval.

| State | Entry / transition |
|---|---|
| Ready | Marker exists, crest hidden; eligible launch support MP03 |
| Attempt | Actual `long` action begins from grounded MP03; capture source support before jump changes it |
| Cancel | First landing is elsewhere, damage, respawn, restart/leave, or action overridden by dive/pound; clear attempt, allow safe retry |
| Qualified | First grounded landing on MP04 from valid attempt; evaluate before/alongside `onLand` action reset; no timer |
| Collected | `meadow-mastery` revealed; ordinary pickup radius1.12 and grounded MP04 required; acquire once, persist via existing repository |

A valid landing in the fixture is within pickup range: center Y2.83 vs crest3.55, Z5.974 vs6.4, distance≈.84. If the qualification occurs and pickup condition is already satisfied in the same tick, grant one crest event; otherwise keep the revealed target for the current run. Once qualified, ordinary recovery retains qualification; restart/leave reset it, but a collected crest persists. Wrong-side jumping from M14, walking over ground, landing on MP04 from other actions, and respawn must not qualify. No mandated timing or hidden input chord. Gate on actual movement action, not input modality. Full acquisition from empty save remains to be implemented and replay-proven.

## 06 / Checkpoint, return and persistence

### Checkpoint policy

| Marker | Rank | Support | Spawn center | Trigger radius |
|---|---:|---|---|---:|
| S / entry | 0 | M00 | (0,2.2,18) | entry only |
| C1 | 1 | M00 | (0,.95,6.8) | 2.0 |
| C2 | 2 | M02 | (0,3.1,-9) | 3.2 |

Current source checkpoint selection uses X/Z proximity plus broad vertical tolerance. Replace ambiguous activation with explicit proposal: play mode, grounded, expected support ID, feet within .08 u of support top, center inside radius, higher rank than active. Activation monotonic for this run; revisit early checkpoint cannot replace C2. No activation beneath elevated platform or while airborne merely inside radius. Emit one checkpoint cue after validating full AABB clearance and safe support; do not emit durable save confirmation (checkpoint is run-only). Static spawn positions for S/C1/C2 have no positive overlap with candidate solids; patrol phases, camera recovery, hazard/ledge and actual ground settle require native tests. If a candidate spawn is invalid at runtime, retain last valid safe checkpoint; use entry only if valid, otherwise actionable recovery error. Reset rank on explicit restart/leave and course entry. Ordinary fall/death preserve run coins, red set, defeated enemies and earned crests; health/velocity reset per GDD; remove old fatal-damage coin halving in a separate B1 behavior change. Keep actual `respawn`, invulnerability and camera reset rules unless evidence warrants a targeted fix.

### Return portal and command priority

P anchor `(3.5,4.35,-17)`, visual base `(3.5,3.4,-17)` on M03. Keep route crest at A and portal distinct. Proposed portal enabled once `meadow-summit` earned in session, only `play`, grounded on M03, horizontal distance <1.85, `abs(centerY−4.35)<.75`, fresh interact edge. Visual marker is non-solid, no magic hole in terrain. Reject stale held button, inactive/far/off-platform interactions, or input during crest/recovery. A crest event wins if it and a door/return request are observed on the same tick: finish reward/save attempt, clear old input, then offer `Continue exploring` or `Return to Skykeep`. Optional crest celebrations do not force course exit. Pause `Return to Skykeep` remains available even before summit; explicit restart/return confirms discarded course-run state when relevant.

On return, load keep at original S `(0,2.1,16)`, yaw0, reset only run state. Confirmed earned IDs persist; unsaved earned IDs remain session progress with warning. If persistence is denied: **Stay / Retry save / Return with warning**; no implied successful save, no forced abandonment or silently lost session progress. A failed retry retains warning and previous raw payload. If user chooses return with warning, keep unsaved IDs in memory and retry affordance in hub; explicitly warn reload/closing may lose them. Never erase V1 progress or reset the repository on level load. See shared acceptance and proposed interaction JSON. No V2 migration in M2.

## 07 / Camera and art handoff

![Meadow chase-camera sightline studies](boards/meadow-sightlines.jpg)

Static perspective raycast of collision geometry, using source FOV52°, distance5.7 u, target+.42 Y, pitch.32 rad, near.12. Target centers clear at the sampled aligned poses in both aspect ratios; that is a limited center-ray result, not visibility of complete landing footprint, texture/vegetation, HUD, motion, near-plane clipping or a validated renderer. Actual captures must include unaligned approach and user-controlled camera, and the portrait view's narrow horizontal field. Blue hatching marks proposed solids, and the schematic Pip is not the v0.3 rig.

| Scene | Rendered acceptance shot |
|---|---|
| MR-V01 | Grounded entry, next terrace and enemy/coin breadcrumbs; optional annex visually secondary |
| MR-V02 | First terrace approach, takeoff, landing and shadow on real support |
| MR-V03 | Red platform sequence, midair, alternate pickup order and return |
| MR-V04 | Lower hedge route and return; true safe surface and no leaf/solid ambiguity |
| MR-V05 | Summit reward and portal prompt; no overlapping UI, stale interaction or false save status |
| MR-V06 | MP03 run-up, actual touchdown, terminal brake margin, missed landing and catch apron |
| MR-V07 | Early and late checkpoint, fall/respawn, no clipping or backward checkpoint overwrite |

Use `terrain.grass.crown`/`terrain.soil.skirt` for existing M00–M05 and annex/apron, `terrain.stone.cap` or approved grass/sand treatment for M06, `terrain.wood.deck` / `terrain.wood.support` for M07–M14 and MP01–MP04; actual deck top extents determine safe footing. Use `prop.meadow.hedge`, `prop.meadow.tree.01–03`, `prop.meadow.timber.frame`, `prop.meadow.orchard.marker`, `prop.meadow.summit.altar`, `marker.checkpoint`, `marker.return`, `marker.practice` from the bible's existing asset order; no new compulsory art family, physics or encounter. Reuse Pip v0.3 and the visual bible's approved-looking materials. Do not enlarge collectible radius or hide collision behind trim. Candidate geometry only is under review, not art approval.

## 08 / Collectible and enemy schedules

| ID | Position X/Y/Z | Type |
| --- | --- | --- |
| m1 | (0, 1, 16) | ordinary |
| m2 | (0, 1, 13) | ordinary |
| m3 | (1.5, 1, 10) | ordinary |
| m4 | (-1.5, 1, 7) | ordinary |
| m5 | (0, 1, 4) | ordinary |
| m6 | (0, 1.9, -1) | ordinary |
| m7 | (0, 3, -8) | ordinary |
| m8 | (0, 4.3, -15) | ordinary |
| m9 | (6, 1, 12) | ordinary |
| m10 | (10, 1, -6) | ordinary |
| m11 | (11, 1.4, -17) | ordinary |
| mr1 | (-8, 2.15, 14) | red |
| mr2 | (-9.3, 3.05, 11.3) | red |
| mr3 | (-8.5, 3.85, 8.5) | red |
| mr4 | (-6.4, 4.55, 5.8) | red |
| mr5 | (-4, 5.2, 3.2) | red |
| mr6 | (-1.5, 5.7, 0.6) | red |
| mr7 | (1.5, 5, -2.2) | red |
| mr8 | (4.6, 2.9, 8) | red |


| Enemy | X/Z | Top Y | Axis | Range | Speed |
|---|---|---:|---|---:|---:|
| me1 | (3.2, 9) | 0 | x | 2.4 | 1.05 |
| me2 | (-4, 4) | 0 | x | 2.1 | 0.9 |
| me3 | (1.5, -1.2) | 1.05 | x | 2 | 1.15 |
| me4 | (-6, 14) | 0 | z | 1.8 | 1.25 |

No enemy is added or moved in this candidate. Preserve patrol timing and test full phase ranges at checkpoint/arrival, not just static spawn overlap. Ordinary death retains run collectibles/defeated enemies as proposed GDD rule. Terrain, enemy, collectible and red-route changes are separately reviewable; new skill/policy tests cannot substitute for the original all-eight replays.

## 09 / Graybox gate

Original campaign geometry-only regression in adapted execution matches all eight original acquisition ticks and final snapshot. No proposed crest acquisition, skill-state gating, checkpoint rank, portal or persistence behavior was implemented or tested. Native candidate verification, camera in the actual renderer, human controller/touch routes, seam/landing recovery and performance remain pending. Approve the annex, skill qualification and explicit run-state policies before B1 implementation. See [shared implementation and acceptance](Implementation-and-Acceptance.md).
