# STARSTEP project guide

[Game and source map](../README.md) · [Tools and tests](../scripts/README.md) · [Verification records](verification/README.md)

## Design and milestones

The [game design document](STARSTEP-GDD.md) describes how STARSTEP plays. The [roadmap](STARSTEP-Roadmap.md) sets the milestone order and dependencies. Use the dated records below to check what the owner accepted.

| Milestone | Scope | Decision record |
| --- | --- | --- |
| M1 · Core alpha | Original eight crests | [Acceptance ledger](verification/roadmap-status.md) and [device results and waivers](verification/m1-device-matrix.md) |
| M2 · Vertical slice | [Skykeep and Meadow Rise](<STARSTEP — M2 Vertical Slice.md>) | [Signed Stage 6 gameplay](verification/m2-graybox-freeze.md) and [Stage 7 art decisions](preproduction/stage7/owner-decisions.md) |
| M3 · Campaign | [Campaign proposal](<STARSTEP M3 Complete Campaign.md>) | [Scope decision after M2](STARSTEP-Roadmap.md#2-milestones-and-dependency-graph) |

## Working on M2

- **Gameplay.** The [graybox freeze](verification/m2-graybox-freeze.md#what-is-frozen) describes the accepted movement, camera, geometry and routes. For a local experiment, follow the [playtesting workflow](../README.md#local-playtesting).
- **Art.** Start with the [direction guide](preproduction/Stage7-Art-Direction.md) and [production index](preproduction/README.md). The [approved amendment](preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) defines the reviews. Check the [phase ledger](preproduction/stage7/phase-acceptance.json) for each outcome.
- **Skykeep.** Read the [opening study](preproduction/skykeep-opening/README.md), [playable review](verification/skykeep-visual-review.md) and [owner’s decision](preproduction/stage7/owner-decisions.md#playable-art-acceptance) together. The verdict applies to one courtyard build. Material and playable-art qualification remain open.
- **Meadow Rise.** Use the [route studies](preproduction/stage7/meadow-routes.md) and [conditional reference](preproduction/stage7/owner-decisions.md#conditional-d8-acceptance). The [earlier keyframe](preproduction/meadow-rise-keyframe.svg) is a staging study.
- **Camera and controls.** Compare the [Smart Follow results](verification/smart-follow.md) with the [separate camera and controls review](preproduction/stage7/camera-controls-review.md).

## Earlier work

- [Specifications](superpowers/specs/) and [implementation plans](superpowers/plans/) describe work at the time it was proposed. Earlier plans use the original test paths. The [test group map](../scripts/README.md#tests) gives their current locations.
- [M1 preproduction proposal](<Maximize M1's Final Acceptance to Advance STARSTEP Preproduction.md>) and [Obsidian notes](obsidian/) preserve planning material and alternate versions of milestone documents.
- [Preproduction packages](preproduction/README.md#integrity-notes) retain the original source archives, extracted files and checksums. Keep those packages intact when updating production guidance.
