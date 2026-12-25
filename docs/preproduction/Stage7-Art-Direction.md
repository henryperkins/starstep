# STARSTEP · Stage 7 art direction at the chase camera

> **20 December 2026 · Toon A selected and D8 in effect.** This replaces the provisional and conditional statements below. The four standalone phone material trials are waived and [production is active](../verification/priority-5-production.md). External commissions, release and deployment are not authorized, and both ART-02 gates remain open. [Owner record](stage7/owner-decisions.md#priority-5-material-and-meadow-reference)

**Working guide · 13 December 2026.** Read the [current art index](README.md) and [owner decisions](stage7/owner-decisions.md) alongside the [v0.4 art contract](STARSTEP-Art-Production-Contract-v0.4.md). The contract sets the visual standards. The [Pip acceptance][accepted] and later decisions update the review status in the [original plan][plan] and contract. Reproduce signed comparisons on [`61adf95`](../verification/m2-graybox-freeze.md) with its camera, play space, state and timing.

**First impression.** A small woodland courier should see the way up through a hand-painted miniature kingdom. Read Pip and the next safe landing first, then edges and hazards, the route, rewards and finally atmosphere. Use warm carved surfaces, cool distant air and restrained movement in cloth and leaves. Reserve the four-point compass for a few meaningful marks. Keep fine seams, joints and paint strokes for close views.

**[Playable art acceptance](stage7/owner-decisions.md#playable-art-acceptance).** Open each remaining visual review with the fully illustrated game. Show what makes a player want to step into this world. Compare matched before and after views and show the original artwork in motion with the real HUD at normal play distance on desktop and in both phone orientations. Keep high-resolution sources and record the owner’s verdict against the build, asset versions and in-game locations.

**Playable candidate.** The [current renderer](../../src/game/render.ts) combines the accepted static Pip with [procedural motion](../../src/game/art/pip-motion.ts), illustrated course elements and a procedural sky. Use `?art=graybox` for a comparison within the same build. The switch keeps the current gameplay and camera. The [Skykeep horizon study](skykeep-opening/README.md#horizon-study) runs in a separate review copy.

**Old illustrated turnaround — inspiration only / rejected costume details.** Keep the fold and stitch studies. Reject the orange tail, mixed footwear, belt, pouch, straps, large pom and vinyl finish.

## Which source answers the question?

| Question                           | Start here                                                                                                                                                                                                  | How to use it                                                                                                                                                                                                               |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What should the player understand? | [GDD](../STARSTEP-GDD.md), [roadmap](../STARSTEP-Roadmap.md), [handoff](../superpowers/specs/2026-12-10-m2-stage1-handoff.md)                                                                               | Follow the intended route and feedback. Check placement against [levels](../../src/game/levels.ts), state against [simulation](../../src/game/sim.ts) and camera behavior against the [renderer](../../src/game/render.ts). |
| Who is Pip?                        | [Accepted sheets 1–2][sheets], [neutral model][model], [capture report][report], [Pip package](pip-v0.3/Pip-Character-Package.md)                                                                           | Use the same sculpt across views. The [palette](pip-v0.3/data/pip-palette.json), proportions, poses, rig targets and clip schedule take precedence over illustrations. Sheet 3 is a framing study.                          |
| How should it feel?                | [Visual Bible](visual-bible-v0.3/STARSTEP-Visual-Production-Bible.md), its 14 boards and [provenance](visual-bible-v0.3/data/visual-provenance.json)                                                        | Use material scale, construction, light and value grouping. The v0.4 corrections supersede §07 and older Pip descriptions. Keep concept pixels out of production maps.                                                      |
| Where does form meet play?         | [Meadow](blueprints-v0.3/Meadow-Rise-Blueprint.md), [Skykeep](blueprints-v0.3/Skykeep-Blueprint.md), [sightlines](blueprints-v0.3/data/camera-sightline-evidence.json)                                      | Plans, sections, route matrices and nine boards explain intent. Use the signed extents, action traces, indicator and actual clipped camera. MR-KF01’s 0.22 rad pitch is staging only.                                       |
| How should a piece be built?       | [Craft sheets](asset-craft-sheets/STARSTEP-Asset-Craft-Sheets.md), [approved register](stage7/asset-inventory.json), [glyphs](asset-craft-sheets/boards/gameplay-glyphs.proposed.svg) | Use the register for scope and bindings. The sketches, sample budgets and glyphs remain proposals. Check each piece against its anchor, material role and required views. |
| Which treatments have been tried?  | [Early ART-02](specimens/art-02/README.md), [field][field], [Meadow][meadow] and [Moss][moss] studies                                                                                                       | Use early frames to compare silhouettes and methods. Use the later studies for painted surfaces, actors, sky and optional variants. Recheck all timing on the signed build.                                                 |
| Which cues must survive?           | [HUD review](../verification/m2-camera-hud-review.md), [HUD](../../src/components/game/hud.tsx), [styles](../../src/styles.css), [audio](../../src/game/audio.ts)                                           | Preserve labels, safe areas and touch targets. Check muted, reduced-motion and grayscale views. Older design notes and promotional cards inform mood. The accepted courier supersedes the earlier mascot.                   |

## Meadow Rise

Use the [owner’s Meadow choices](stage7/owner-decisions.md#meadow-rise-presentation) and the [conditional D8 record](stage7/meadow-reference.json) for the current composition. The standalone R2 frame uses the signed procedural sky at 1920 × 1080 with no HUD. Pip is centered at (0, 0.58, 18). Yaw is 0, rest pitch 0.32 rad, vertical FOV 52° and actual distance 5.7. The [earlier arrival pair](../../scripts/stage7-arrival/README.md) uses a painted sky in `rest-A.png`. Keep that comparison, the HUD view and the tick 305 replay separate from R2.

- **Character.** Preserve cupped ears, a cream muzzle, a ribbed terracotta cap with a small ochre pom, a pale-edged ochre scarf, a teal coat, one compass clasp and matching dark matte boots with pale cuffs. Tail bands run teal, cream, teal, ochre from the pelvis. Check both soles at local Y = −0.58 against light and dark ground at 48, 72 and 96 px.
- **Route.** Preserve the low-contrast grass patches and continuous soil edge. The signed controls retain the 1.012× visual cap width and depth. Use `rest-fit` as a separate diagnostic. Fit final surfaces to the exact support edge, with bevels inside or below it.
- **Silhouette.** Keep bright eyes, a pale bib and feet on the critter. Give the shrubs and hedge uneven leafy lobes without faces. The [Moss study][moss] found the nearest patrol fully in frame in 179 of 375 portrait samples and all 375 samples per wide view. Preserve the route. Check exit and return with touch controls.
- **Coin and crest.** Use the 0.58-unit post at M00 and stamped gold with a distinct rim and center. Check the first coin against the pom and the crest against bright sky. Preserve red pickups, anchors, triggers and collection radii.
- **Placement.** Omit both unsupported trees west of M05. Keep the M03 summit trunk in place for its footing check. Leave the support and collision unchanged. Keep the quiet M06 sand shelf distinct from grass.

## Skykeep

Lead the eye left around the [inset spring](skykeep-opening/README.md) with copper and green leaf inlays. Keep the whole square K03 top walkable. Gate faces mark solid destinations. Pair distinct symbols with names and lock requirements. Keep distant air cool and quiet enough to read the route, Pip and the direction cue on a narrow phone.

Use one directional key, hemisphere fill and fog. The [environment binding](stage7/README.md#five-approved-bindings-outside-the-57) retains the procedural sky. Compare optional panoramas independently of the material trial. [Blender 5.3](art-toolchain.md) supplies authoring and offline renders. Judge the result under the game’s Three.js lighting.

## Next decision · ART-02

**Approved process · Both gates open.** Under [v0.4.1](STARSTEP-Art-Production-Amendment-v0.4.1.md), ART-02A qualifies one treatment on the four subjects. ART-02B qualifies the [playable Skykeep opening](stage7/art-02-review.md#art-02b). The [earlier visual verdict](../verification/art-02-reconciliation.md#decision-evidence) remains specific to its build. On the selected profile, start in the game, follow the west path through G1 and check the return with the real HUD. Use [accepted camera and controls](stage7/camera-controls-review.md) for the final evidence. Record each decision in the [phase ledger](stage7/phase-acceptance.json).

Follow the [approved order](stage7/owner-decisions.md#art-02-amendment-approval). First compare toon A with matte B on four subjects. Change only their material treatment. Match topology, maps, white tint on baked color, lights, fog, shadows, lens, input, save state and viewport. The [trial](../../scripts/stage7-materials/README.md) keeps the signed geometry and the study with flush caps and an opaque G1 face in separate pairs. Test optional sky, foliage and reward changes separately.

| Subject               | Acceptance question                                                                             |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| Accepted Pip          | Do the eyes, cuff, scarf and boots survive at chase distance and near a wall?                   |
| M00/M01 turf and soil | Is the crown flat, flush and clear at takeoff and touchdown, with any bevel below or inside it? |
| M07 timber            | Do four broad bands, recessed pegs and cut ends show a 2.4 × 2.4 footprint and 0.4 thickness? |
| Sealed G1 arch        | Do the opaque limestone face, name, symbol and lock read as a destination at a solid wall?      |

Check color, grayscale, collision overlays, airborne and grounded views, then repeat cold and warm runs on the reference desktop and the same phone in both orientations. Targets are desktop p95 ≤20 ms, mobile p95 ≤40 ms and sustained mobile ≥30 fps. The arrival used software rendering. A stays provisional until the owner selects a treatment after testing. Build the final texture library only after that choice and separate production authorization.

## Remaining evidence

- **Meadow.** Keep ART/MR-V01 and ART/MR-V07 arrival and touch views distinct from ART/MR-V04 hedge traversal and ART/MR-V08 Timber Trail. The MP03 stripe stays at Z = 9.84, true edge at 9.90. Check landing, braking and the catch apron after the two-unit gap.
- **Skykeep.** Preserve the square K03 top and west bypass. Use distinct leaf, island ring and stair proposals alongside names and 0/1/3 requirements. For ART/SK-V05 hold one return pose across empty, pending, durable and denied saves. Show brass only for durable IDs. Preserve the warning on denial and keep the beacon lit if any other crest is durable.
- **Proof map.** Use the [live crosswalk](STARSTEP-Art-Production-Contract-v0.4.md#live-shot-id-crosswalk-mirrored-in-the-preproduction-index). Separate 22 ART groups from 13 GEOM sightlines at two sizes. ART/SK-V07a covers the wall lane and ART/SK-V07b the timber pads. GEOM/MR-V06 maps to ART/MR-V08. GEOM/MR-V07 maps to ART/MR-V06.
- **Inventory.** Follow the [57 approved M2 dispositions and five bindings](stage7/owner-decisions.md#asset-scope). The 50 active orders include six audio orders. Six M2 props are deferred and the separate bridge trim was removed. The six M3 entries remain deferred separately.

**[D8 is conditional](stage7/owner-decisions.md#conditional-d8-acceptance).** If the owner selects toon A after testing, verify `ART-MR-V01-61adf95-rest-A-r2.png` against the recorded SHA-256 and record its effective date. A different treatment or file needs a new owner decision before final Meadow production. Assignments and release remain on hold. ART-02 stays open through the owner’s visual review of the fully illustrated playable build.

[plan]: https://github.com/henryperkins/starstep/blob/91dd8e99ec6832765ca0ca5a8c212f3934c07d7e/docs/superpowers/specs/2026-12-12-m2-stage7-preparation.md
[accepted]: specimens/pip-craft/README.md#accepted-reference-files
[sheets]: https://github.com/henryperkins/starstep/blob/91dd8e99ec6832765ca0ca5a8c212f3934c07d7e/docs/preproduction/specimens/pip-craft/Pip.pdf
[model]: https://github.com/henryperkins/starstep/blob/91dd8e99ec6832765ca0ca5a8c212f3934c07d7e/docs/preproduction/specimens/pip-craft/pip-craft.glb
[report]: https://github.com/henryperkins/starstep/blob/91dd8e99ec6832765ca0ca5a8c212f3934c07d7e/docs/preproduction/specimens/pip-craft/report.json
[field]: https://github.com/henryperkins/starstep/blob/91dd8e99ec6832765ca0ca5a8c212f3934c07d7e/docs/preproduction/specimens/field-study/README.md
[meadow]: https://github.com/henryperkins/starstep/blob/91dd8e99ec6832765ca0ca5a8c212f3934c07d7e/docs/preproduction/specimens/meadow-pass/README.md
[moss]: https://github.com/henryperkins/starstep/blob/91dd8e99ec6832765ca0ca5a8c212f3934c07d7e/docs/preproduction/specimens/moss-study/README.md
