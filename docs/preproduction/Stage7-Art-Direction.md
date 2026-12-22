# STARSTEP · M3 art direction at the chase camera

**Integrated M3 · five areas, 16 crests and Save V2.** A small woodland courier should see the way up through a hand-painted storybook miniature. Read Pip and the next safe landing first, then edges and hazards, route cues, rewards, landmarks and atmosphere.

Give platforms broad, flat crowns with carved mass beneath. Keep bevels, seams and decoration inside or below the real support edge. Use broad strokes, matte painted surfaces, warm light and cooler distance. Let fine joints and stitches reward a closer look. Reserve the four-point compass for meaningful crests, waymarks and restoration. Keep cloth attached and plants rooted; let movement in the distance leave the route easy to read.

See [M3 graphics and effects](../STARSTEP-Graphics-Update.md) for the implemented palettes, light recipes, scenery settings and event timings. The [zone records](../zones/README.md) and [matched gallery](../zones/World-views.md) show the art at actual play distance.

## Which source answers the question?

| Question | Source |
| --- | --- |
| What is approved? | The [v0.4 art contract](STARSTEP-Art-Production-Contract-v0.4.md), [v0.4.1 amendment](STARSTEP-Art-Production-Amendment-v0.4.1.md) and [dated owner decisions](stage7/owner-decisions.md). Priority 5 supersedes earlier production holds within the selected scope. |
| What is in the game? | The [M3 campaign definition](../../src/game/content/campaign.ts), [graphics and effects reference](../STARSTEP-Graphics-Update.md), [shared asset register](../zones/Shared-assets.md) and five [zone records](../zones/README.md). |
| What is still open? | The [production backlog](../zones/Outstanding-production.md) and [phase ledger](stage7/phase-acceptance.json). Implementation, software verification, physical play and owner acceptance each need their own record. |
| How should a piece be made? | Use the [toolchain](art-toolchain.md), current runtime bindings and [inventory crosswalk](../zones/Inventory-crosswalk.md). The [Visual Bible and craft sheets](README.md) preserve construction studies and original proposals. Their color, lighting and budget seeds are historical. Keep concept image pixels out of production textures. |

## Pip and the interface

Use the [accepted ART-01 reference and sheets 1–2](specimens/pip-craft/README.md#accepted-reference-files) for Pip’s silhouette, and the [production export](../../assets/source/hero/README.md) in integrated M3 After for in-play review. It is a 348,208-byte skinned GLB with one atlas, 27 joints including the fixed root, and 18 authored clips. Keep the cupped ears, cream muzzle, ribbed terracotta cap and small pom, pale-edged ochre scarf, teal coat, one compass clasp, and matching dark matte boots with pale cuffs. The [canonical palette](pip-v0.3/data/pip-palette.json) gives the base colors; the tail runs teal, cream, teal, ochre from the pelvis.

Blend clips and contact poses from the actual action. M3’s approved wall climb and ledge grab use the existing rig and clips with contact posing; the archived Pip package predates these actions. Judge soles, paws, expression and silhouette at 48, 72 and 96 px of character height. Keep the neutral craft model and procedural fallback available as controls for asset reviews.

Use the [live UI tokens](../../src/styles.css): ink `#1a2744`, paper `#f4efe4`, gold `#e2a31b`, teal `#176a63` and deep coral `#a93a2a` for strong warnings. Individual surfaces have their own contrast adjustments. The [bundled type](../../src/components/game/typography.css) uses Baloo 2 for display and Outfit for body text. Keep the center of play clear; show health with full and empty heart sockets, checkpoint rank with a pennant, and earned, pending and saved status with distinct stamps and words. The [enlarged-text implementation](../verification/m3-enlarged-text.md) prioritizes readable text and reachable controls; decorative art may shrink or drop out of crowded cards. Check focus, safe areas, enlarged text and thumb coverage in both phone orientations.

## Five areas

| Area | Visual identity | Readability check |
| --- | --- | --- |
| [Skykeep](../zones/Skykeep.md) | Carved parchment limestone, teal and brass accents, terracotta roofs, a planted courtyard and spring. The seal wall and banners reflect saved progress. | Read all four gates by symbol, name and requirement. See the dry west bypass, the full square K03 support and the next roof step. |
| [Meadow Rise](../zones/Meadow-Rise.md) | Grass crowns over cut soil, honey-timber decks with recessed joinery, clustered orchard fruit and a quiet sand shelf behind the hedge. | Keep the first grass lip, the M06 shelf and both Timber Trail outcomes readable. Fruit must look different from cut red pickups. |
| [Ring Isles](../zones/Ring-Isles.md) | Pale cloudstone above cool slate and thin brass rims, turquoise shuttle marks, observatory silhouettes and layered blue cloud banks. | Read the moving rim and opposed arrows at both turnarounds. Vapor is visibly separate from the next solid top, including on the longest crossing. |
| [Ember Stair](../zones/Ember-Stair.md) | Terracotta fireboxes and cracked basalt, warm molten channels, pale ivory treads and engraved kick faces. | Safe treads and hazard differ in shape, pattern and value. Check Pip’s boots and each wall contact in the shaft, including in grayscale. |
| [Crown of Skykeep](../zones/Crown-of-Skykeep.md) | Blue slate, timber carriages, cyan edge marks, stained glass, belfries and the gold Sunwing against a violet sky and warm cloud banks. | Keep the rich color behind the shaft and around the ceremony. Read the cyan arrows, pale tops and landing ring separately from glass, pennants and the cloud sea. |

## Meadow Rise

Use `ART-MR-V01-61adf95-rest-A-r2.png`, the [exact Meadow R2 reference](stage7/production-material.json) effective December 20. It is the standalone 1920 × 1080 shot on the signed procedural sky, with no HUD, Pip at (0, 0.58, 18), yaw 0, rest pitch 0.32 rad, vertical FOV 52° and distance 5.7. The painted-sky shot, the HUD view, the fitted geometry study and the tick 305 replay have their own identities. Use the reference for composition and finish, then compare in motion in M3.

Keep the reviewed route details: M00’s 0.58-unit post, the live pickup centers and triggers, the M05 tree omissions, the M03 trunk in place for its footing check, and the quiet M06 sand shelf. Keep the stripe at Z = 9.84 distinct from the actual Timber Trail launch edge at 9.90. Separate the critter’s face and feet from the hedge silhouette.

## Skykeep

Lead the eye left around the [inset spring](skykeep-opening/README.md) with copper and green leaf inlays. Keep the whole square K03 top walkable; only its visible inset circle makes water contact. Gates are destination markers; preserve solid faces and readable lock requirements. At one matched return pose, compare empty, pending, durable and denied saves. Outlined pending seals stay distinct from fully stamped brass, and a denied save leaves the previous restoration intact.

## Next decision · ART-02

**Toon A and D8 were settled December 20.** Use the [selected material record](stage7/production-material.json) and preserve the [signed material comparison](stage7/art-02-review.md#art-02a) at its own settings and geometry. The waiver covers four detached P01 phone material trials only; physical M3 play and performance are still required.

Both gates remain open: ART-02A is material qualification, ART-02B is the [playable Skykeep opening](stage7/art-02-review.md#art-02b). Review the west path, G1, Meadow entry and returns with the real HUD on the selected profile. Camera and controls each have a [separate review](stage7/camera-controls-review.md). The [earlier Skykeep verdict](../verification/art-02-reconciliation.md#decision-evidence) applies to its identified build. Record any new verdict against its exact candidate in the [phase ledger](stage7/phase-acceptance.json).

## Remaining evidence

- Review fully illustrated M3 first, at chase distance and normal speed with the real HUD. Then [compare one change](../STARSTEP-Graphics-Update.md#try-this-candidate) at matching camera, pose, platform phase, time, viewport, quality and save state. Include approach, contact, miss and recovery. Keep editable sources and record each review against the exact build.
- On Performance and with optional effects off, keep the next landing and hazards readable. Repeat in grayscale, with sound off and with reduced motion. Keep the independent landing disc, engraved cues and saved/pending labels readable when cosmetic motion is removed.
- Use the [shot crosswalk](README.md#live-shot-id-crosswalk) to keep ART images distinct from GEOM sightlines. Signed M2 material and geometry evidence stays attached to `61adf95`; use both [M3 camera modes and physical-device checks](../zones/Qualification.md) for the integrated candidate. [Outstanding production work](../zones/Outstanding-production.md) tracks the remaining finish, evidence and provenance work.
