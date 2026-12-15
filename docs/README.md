# STARSTEP project guide

[Game and source map](../README.md) · [Tools and tests](../scripts/README.md) · [Verification records](verification/README.md)

## Design and milestones

The [game design document](STARSTEP-GDD.md) describes how STARSTEP plays. The [roadmap](STARSTEP-Roadmap.md) sets the milestone order and dependencies. Use the dated records below to check what the owner accepted.

| Milestone | Scope | Decision record |
| --- | --- | --- |
| M1 · Core alpha | Original eight crests | [Acceptance ledger](verification/roadmap-status.md) and [device results and waivers](verification/m1-device-matrix.md) |
| M2 · Vertical slice | [Skykeep and Meadow Rise](<STARSTEP — M2 Vertical Slice.md>) | [Signed Stage 6 gameplay](verification/m2-graybox-freeze.md) and [Stage 7 art decisions](preproduction/stage7/owner-decisions.md) |
| M3 · Campaign | [Campaign proposal](<STARSTEP M3 Complete Campaign.md>) | [Scope decision after M2](STARSTEP-Roadmap.md#2-milestones-and-dependency-graph) |

## Final visual acceptance

**Pending under the [December 14 owner decision](preproduction/stage7/owner-decisions.md#final-visual-acceptance).** Final visual acceptance turns green when all planned software and gameplay features across M1–M3 are fully implemented. Use the milestone plans above for the full requirements.

At `f004166`, the [playable catalog](../src/game/levels.ts) contains 11 crests. The [playtest](verification/skykeep-playtest.md) covers that build's gameplay. The checklist below highlights what the final game must support.

| Milestone | Implementation to check | Current evidence and gaps |
| --- | --- | --- |
| M1 · A1–A7 | Input and menus, movement, camera, recovery, saves, all eight original objectives and resource handling | M1 was accepted on `c06ff71`. The current [catalog](../src/game/catalog.ts) retains all eight original IDs. Keep their routes playable through migration. |
| M2 · B1–B3 | Skykeep and Meadow Rise, onboarding, checkpoints, return choices, restoration, production character and environments, sound, HUD, journal, settings and accessibility | Three hub and four Meadow crests are playable. The current [Pip model](../src/game/art/pip.ts) uses the reference rig. The production rig and 18 clips, complete environment kits and integrated slice review remain open. |
| M3 · C1–C3 | Campaign manifest, route prerequisites, legacy access, V2 migration and four objectives each in Ring Isles and Ember Stair | Current gates use crest counts. [Progress](../src/game/save.ts) and [preferences](../src/game/prefs.ts) still use separate V1 records. Both courses have two crests each. Hidden Nimbus, Across the Wind, Cinder Alcove and The Twin Chimneys remain to be added. |
| M3 · C4–C5 | Tideglass Harbor and Moonwood Grove, four objectives each | Required only for the 24-crest campaign. The 16-crest alternative omits both. The scope decision remains open. |
| M3 · C6 | Crown of Skykeep, victory, skippable restoration, credits, persistent completion and postgame | Both options still need the finale crest. Verify that a completed save reopens without forcing credits, optional objectives remain playable, and replaying the finale cannot duplicate rewards. |

Both options require a complete campaign. The reduced plan adds five crests to the current eleven. The full plan adds thirteen. Reaching the target count alone leaves the software and end-to-end play requirements unproven.

## Working on M2

- **Graphics.** The [graphics update scope](STARSTEP-Graphics-Update.md) covers the three playable presets, device checks and the five remaining phases of environment and presentation work.
- **Gameplay.** The [graybox freeze](verification/m2-graybox-freeze.md#what-is-frozen) describes the accepted movement, camera, geometry and routes. For a local experiment, follow the [playtesting workflow](../README.md#local-playtesting).
- **Art.** Start with the [direction guide](preproduction/Stage7-Art-Direction.md) and [production index](preproduction/README.md). The [approved amendment](preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) defines the reviews. Check the [phase ledger](preproduction/stage7/phase-acceptance.json) for each outcome.
- **Skykeep.** Read the [opening study](preproduction/skykeep-opening/README.md), [playable review](verification/skykeep-visual-review.md) and [owner’s decision](preproduction/stage7/owner-decisions.md#playable-art-acceptance) together. The verdict applies to one courtyard build. Material and playable-art qualification remain open.
- **Meadow Rise.** Use the [route studies](preproduction/stage7/meadow-routes.md) and [conditional reference](preproduction/stage7/owner-decisions.md#conditional-d8-acceptance). The [earlier keyframe](preproduction/meadow-rise-keyframe.svg) is a staging study.
- **Camera and controls.** Compare the [Smart Follow results](verification/smart-follow.md) with the [separate camera and controls review](preproduction/stage7/camera-controls-review.md).

## Earlier work

- [Specifications](superpowers/specs/) and [implementation plans](superpowers/plans/) describe work at the time it was proposed. Earlier plans use the original test paths. The [test group map](../scripts/README.md#tests) gives their current locations.
- [M1 preproduction proposal](<Maximize M1's Final Acceptance to Advance STARSTEP Preproduction.md>) and [Obsidian notes](obsidian/) preserve planning material and alternate versions of milestone documents.
- [Preproduction packages](preproduction/README.md#integrity-notes) retain the original source archives, extracted files and checksums. Keep those packages intact when updating production guidance.
