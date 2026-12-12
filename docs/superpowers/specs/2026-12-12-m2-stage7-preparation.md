# M2 Stage 7 preparation

**Proposed scope · December 12, 2026**

## 1. Start with the signed game

Start with the same Meadow Rise arrival in two views, one using the signed game and one using the accepted Pip and toon materials. The owner can then judge the composition, compare rendering costs and decide which assets to authorize first.

| Decision | Where it stands |
|---|---|
| M1 and Stage 6 | Closed with recorded waivers. The owner signed the [graybox freeze](https://github.com/henryperkins/starstep/blob/c65aa283998f443937c61a754c0e6b4c2b61e35b/docs/verification/m2-graybox-freeze.md#stage-7-handoff) on `61adf95`. PR #1 merged at `c65aa28`. The remaining human sessions and owner HUD confirmation were waived. |
| Pip · ART-01 | The owner subsequently accepted the [revised Pip reference](../../preproduction/specimens/pip-craft/README.md#accepted-reference-files). Preserve the approved model and sheets. Production sculpt, rig, skin and clips remain separate. |
| Materials · ART-02 | Keep A, the current toon treatment, as the default. The paired physical-device comparison and material decision remain open. |
| Meadow Rise · D8 | Open. The [Meadow](../../preproduction/specimens/meadow-pass/README.md) and [moss critter](../../preproduction/specimens/moss-study/README.md) studies used `7e0440c`. Their renderer, simulation, levels, diagnostics, HUD, styles and lockfile differ from the signed revision. Retain them for comparison. |
| Production · ART-05 | No batch has been released. Follow the [art contract’s release order](../../preproduction/STARSTEP-Art-Production-Contract-v0.4.md#release-order). M2 acceptance and the M3 campaign decision remain open. |

### First delivery · Two views of the same arrival

1. Base the preparation tools on merged main at `c65aa28`. Keep a separate clean checkout for captures at `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`. Load the study harness and model as separately hashed inputs. Preserve the existing art directories, reports and archived packages.
2. Confirm `npm run freeze:graybox` reports unchanged. Compare a baseline game frame and a toon specimen frame with the same pose, lighting, camera and viewport. Include companion views with the signed HUD and touch controls. Check that the capture adapters still read the signed renderer and simulation correctly.
3. Hand off the pair, a capture manifest and a list of differences. Reject a mismatched revision, changed support, hidden landing or altered replay outcome. Investigate differences before continuing. Run `npm run camera:m2` to regenerate the underlying sightlines. Reopen a frozen value only through the signed change procedure.

**Checks completed.** An isolated checkout of `61adf95` matched four courses and 14 legal replays. The course and asset checks reported no findings. All 29 focused freeze and M2 replay tests passed, including the 11-crest reload. The production hero remains `not_authored_yet`. The merge differs from the signed revision only in verification documents.

## 2. Prepare the visual decisions

### Paired rendering trial · M2-05

Use the accepted Pip, M00/M01 grass and soil, M07 timber deck and sealed G1 destination arch. Compare toon A and matte B with identical meshes, painted maps, lights, camera, shadows, input and save state. Change only the four proxies’ materials. Test the optional foliage, sky and pickup variants separately.

- **Art and engineering** capture color, grayscale, collision overlay, wall contact, bright ground, airborne and grounded views. Check the soles, crown edges, deck footprint and sealed arch. Test role-based texture selection, cache reuse, profile reset and disposal across course transitions.
- **Device testing** repeats cold and warm trials on reference desktop and mobile hardware in both phone orientations. Check desktop p95 ≤20 ms, mobile p95 ≤40 ms and sustained ≥30 fps, with compressed transfer targets of 3,000 kB at startup and 4,000 kB per uncached course. Record device, browser, GPU, DPR, quality, runs and variance. Compare transfer, decode/upload, calls, triangles, memory, frame intervals at p50/p95/p99, CPU submission and available GPU measurements. Label software results as visual checks.
- **Owner review** records the chosen treatment, rationale, material roles, settings, measurements and exceptions against [contract §3](../../preproduction/STARSTEP-Art-Production-Contract-v0.4.md#3-specimen-and-rendering-decision-art-02). Keep toon unless the evidence supports a change. If both miss the targets, simplify the specimen and repeat.

### Meadow Rise approval packet · M2-08

Prepare early comparisons alongside the trial. Produce the final candidate with the selected treatment on the signed runtime. The following filenames and views are proposed.

| Evidence | Review criteria |
|---|---|
| `ART-MR-V01-61adf95-rest-A.png` | Standalone 1920 × 1080 frame without HUD. Grounded center (0, 0.58, 18), yaw 0, rest pitch 0.32 rad, 52° vertical FOV and intended distance 5.7. Record the actual clipped camera. Replace A in the filename if B wins. |
| ART/MR-V01 and ART/MR-V07 | Match the desktop view with HUD. Replay entry through Skykeep at 390 × 844 and 844 × 390. Show touchdown, camera settling and patrol exit. Check the first terrace, critter, coin trail, crest and touch controls. Separate the post and coin-rim trial from the control. |
| ART/MR-V04 and ART/MR-V08 | Show both hedge directions with the two unsupported trees present and omitted. Check the summit trunk at the edge. Replay the Timber Trail approach, two-unit gap, contact, braking and missed-jump catch. Preserve the stripe at Z = 9.84 and launch edge at 9.90. |

For every capture record runtime and harness revisions, asset hashes, profile, viewport, input, tick, save state, pose, camera and known issues. **D8 closes only when the owner accepts the exact reference by filename.** Record the decision, file digest, revision and date. A requested revision stays open.

## 3. Prepare the production handoff

The following work can proceed alongside the captures. Keep it isolated from the playable game.

### Asset decisions and tooling · M2-05

- **Inventory.** Reconcile all 57 M2 IDs against the [craft register](../../preproduction/asset-craft-sheets/data/asset-craft-register.proposed.csv), including six audio and ambience rows. The proposed split is 20 authored, 16 shared bindings, 14 procedural and seven deferrals or removals. Record approval per row, reuse target, ownership, rights, source and runtime paths, budget, placement and proof. Keep the six M3 rows deferred.
- **Coverage.** Review the [five inventory gaps](../../preproduction/asset-craft-sheets/data/m2-inventory-gap-register.proposed.json) for sand, sky and lights, landing feedback, music and gate/HUD graphics. Map each to an existing binding or document a proposed scope change. Check the painted sky against the procedural profile and transfer budget.
- **Import tests.** Extend the validator independently using known-good and malformed fixtures. Cover both legal forms of the fixed unweighted root, 26 deform targets, ancestry, inverse binds, weights, bounds, textures, provenance, 18 usable clips and root motion. Prove load failure, fallback and disposal in isolation. Full certification belongs at production import.

### Skykeep and proof planning · M2-07

Prepare a bounded study of the fountain bypass, gate symbols, facade and beacon. For ART/SK-V05 capture the same return pose with nothing earned, pending progress, durable progress and a denied save. Check the warning, journal and beacon against actual save state. Keep the earlier multi-pose evidence for context.

Map all 22 production art groups to future evidence, including ART/SK-V07a and ART/SK-V07b. Keep the 13 GEOM sightlines at two viewport sizes separate from the ART shots. The Stage 6 waivers do not supply physical art or performance results.

### Owner decisions before production

1. Record the paired specimen result and approved material profile. Review the proposed tree omissions and coin treatment separately. Hold the two trees west of M05 out of the candidate pending review. Their centers are 1.50 and 1.30 units beyond the shelf.
2. Record D8 by filename before final Meadow work. Review the 57 dispositions and any proposed additions, removals or deferrals.
3. Present a small first batch for separate authorization. Start with Pip import readiness (M2-06) and shared surfaces, with named owners, budgets, proof and unresolved risks. Keep final meshes, the production rig and animation set, live integration, Stage 8 recruitment, M3 scope, deployment and release outside this preparation scope.

**Handoff rule.** List each outstanding device trial or owner decision with its evidence and next action. Only the owner can release a production batch. Keep the full `verify:m2` run, art-on and fallback replay comparison and physical acceptance in the later integration plan.
