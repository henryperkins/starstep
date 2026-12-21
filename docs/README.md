# STARSTEP project guide

[Game and source map](../README.md) · [Tools and tests](../scripts/README.md) · [Verification records](verification/README.md) · [Zone production records](zones/README.md)

## Design and milestones

The [game design document](STARSTEP-GDD.md) describes how STARSTEP plays. The [roadmap](STARSTEP-Roadmap.md) sets the milestone order and dependencies. Use the dated records below to check what the owner accepted.

> **[Priority 5 · active production](verification/priority-5-production.md)** — Use integrated M3 for every improvement, playable comparison, test, performance check and acceptance review. Preserve the full inherited game. Test all 16 crests in Smart Follow and Free. Use M2 exclusively for historical regression. The production hold has been lifted. Carry forward [Priority 4 validation](verification/priority-4-m3.md).
>
> **Campaign context**
>
> The [selected campaign](STARSTEP-GDD.md#65-scope-fallback) has five areas and 16 crests. Open Crown of Skykeep with 12 crests including Top of the Rise, Last Isle and The Vault. Saving the summit crest wins the game and restores Skykeep. You can win with 13 and keep exploring for all 16.
>
> **December 20, 2026 UTC.** On [`main` at `1dc4c08`](https://github.com/henryperkins/starstep/commit/1dc4c08678d89ff18cd052a32bbf8e4ab35388ec), ordinary play is M2 (11 crests, Save V1). The [V2 studies](verification/m3-d14-ember-study.md) reach Ring or Ember, up to 15 crests.
>
> **Local development.** Uncommitted D15–D17 changes based on [`handoff/m3-ember` at `7130959`](https://github.com/henryperkins/starstep/commit/7130959aff5cce6d3caff2212d0718426533bfb0) connect all 16 crests, restoration, credits and postgame in Save V2. On that branch the ordinary build still selects M2 and the named M3 build selects Ember. D18 still needs end-to-end evidence on an integrated revision.
>
> The [Stage 6 signature](verification/m2-graybox-freeze.md) protects M2 gameplay. M2 production, [formal campaign ratification at M2 exit](superpowers/plans/2026-12-15-m2-and-16-crest-m3.md#o07--freeze-the-16-crest-campaign-at-m2-exit) and [final visual acceptance](preproduction/stage7/owner-decisions.md#final-visual-acceptance) remain open.
>
> **Next playable check** — Start fresh, reach Crown with 12 and deny the finale save. Switch tabs and back. Confirm that **Retry save** is available, save crest 13 and return to Skykeep. View credits, reload without forced credits, then earn an optional crest and reopen at 14. Follow the [active plan](superpowers/plans/2026-12-15-m2-and-16-crest-m3.md#how-to-use-this-plan) for D12 save recovery and D15–D18 verification. The four standalone phone material trials are waived. Keep physical M3 testing in [P02–P04](verification/priority-4-m3.md#physical-evidence).

| Milestone | Scope | Decision record |
| --- | --- | --- |
| M1 · Core alpha | Original eight crests | [Acceptance ledger](verification/roadmap-status.md) and [device results and waivers](verification/m1-device-matrix.md) |
| M2 · Vertical slice | [Skykeep and Meadow Rise](<STARSTEP — M2 Vertical Slice.md>) | [Signed Stage 6 gameplay](verification/m2-graybox-freeze.md) and [Stage 7 art decisions](preproduction/stage7/owner-decisions.md) |
| M3 · Campaign | [Original campaign proposal](<STARSTEP M3 Complete Campaign.md>) | [Formal scope ratification at M2 exit](STARSTEP-Roadmap.md#2-milestones-and-dependency-graph) |

## Final visual acceptance

**Pending under the [December 14 owner decision](preproduction/stage7/owner-decisions.md#final-visual-acceptance).** Final visual acceptance turns green when all planned software and gameplay features across M1–M3 are fully implemented. Use the milestone plans above for the full requirements.

**Historical snapshot · December 13–14, 2026.** The [playable catalog](../src/game/levels.ts) held 11 crests at [`f004166`](https://github.com/henryperkins/starstep/commit/f004166c60c1e2d96082c0dc1fb6950ff8ba7988). The [Skykeep playtest](verification/skykeep-playtest.md) identifies the revisions tested. The checklist below predates the December 16 selection of the 16-crest campaign.

| Milestone | Implementation to check | Evidence and gaps at the time |
| --- | --- | --- |
| M1 · A1–A7 | Input and menus, movement, camera, recovery, saves, all eight original objectives and resource handling | M1 was accepted on `c06ff71`. The current [catalog](../src/game/catalog.ts) retains all eight original IDs. Keep their routes playable through migration. |
| M2 · B1–B3 | Skykeep and Meadow Rise, onboarding, checkpoints, return choices, restoration, production character and environments, sound, HUD, journal, settings and accessibility | Three hub and four Meadow crests are playable. The current [Pip model](../src/game/art/pip.ts) uses the reference rig. The production rig and 18 clips, complete environment kits and integrated slice review remain open. |
| M3 · C1–C3 | Campaign manifest, route prerequisites, legacy access, V2 migration and four objectives each in Ring Isles and Ember Stair | Current gates use crest counts. [Progress](../src/game/save.ts) and [preferences](../src/game/prefs.ts) still use separate V1 records. Both courses have two crests each. Hidden Nimbus, Across the Wind, Cinder Alcove and The Twin Chimneys remain to be added. |
| M3 · C4–C5 | Tideglass Harbor and Moonwood Grove, four objectives each | Required only for the 24-crest campaign. The 16-crest alternative omits both. The scope decision remains open. |
| M3 · C6 | Crown of Skykeep, victory, skippable restoration, credits, persistent completion and postgame | Both options still need the finale crest. Verify that a completed save reopens without forcing credits, optional objectives remain playable, and replaying the finale cannot duplicate rewards. |

The selected plan adds five crests to those eleven. The earlier 24-crest option would have added thirteen. Reaching the target count alone leaves the software and end-to-end play requirements unproven.

## Working on M2

- **Graphics.** The “five remaining phases” described the December 15, 2026 plan after Phase 1. See the [graphics update scope](STARSTEP-Graphics-Update.md) for the three presets and the [follow-up checks](verification/graphics-followup.md) for what was tested.
- **Gameplay.** The [graybox freeze](verification/m2-graybox-freeze.md#what-is-frozen) describes the accepted movement, camera, geometry and routes. For a local experiment, follow the [playtesting workflow](../README.md#local-playtesting).
- **Art.** Start with the [direction guide](preproduction/Stage7-Art-Direction.md) and [production index](preproduction/README.md). The [approved amendment](preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) defines the reviews. Check the [phase ledger](preproduction/stage7/phase-acceptance.json) for each outcome.
- **Skykeep.** Read the [opening study](preproduction/skykeep-opening/README.md), [playable review](verification/skykeep-visual-review.md) and [owner’s decision](preproduction/stage7/owner-decisions.md#playable-art-acceptance) together. The verdict applies to one courtyard build. Material and playable-art qualification remain open.
- **Meadow Rise.** Use the [route studies](preproduction/stage7/meadow-routes.md) and [conditional reference](preproduction/stage7/owner-decisions.md#conditional-d8-acceptance). The [earlier keyframe](preproduction/meadow-rise-keyframe.svg) is a staging study.
- **Camera and controls.** Compare the [Smart Follow results](verification/smart-follow.md) with the [separate camera and controls review](preproduction/stage7/camera-controls-review.md).

## Earlier work

- [Specifications](superpowers/specs/) and [implementation plans](superpowers/plans/) describe work at the time it was proposed. Earlier plans use the original test paths. The [test group map](../scripts/README.md#tests) gives their current locations.
- [M1 preproduction proposal](<Maximize M1's Final Acceptance to Advance STARSTEP Preproduction.md>) and [Obsidian notes](obsidian/) preserve planning material and alternate versions of milestone documents.
- [Preproduction packages](preproduction/README.md#integrity-notes) retain the original source archives, extracted files and checksums. Keep those packages intact when updating production guidance.
