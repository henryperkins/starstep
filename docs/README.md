# STARSTEP project guide

[Play STARSTEP](../README.md) · [Commands](../scripts/README.md) · [Verification](verification/README.md) · [Handoff](../HANDOFF.md)

Integrated M3 is the sole game in development, builds, previews, testing and production configuration. All use the same illustrated world, production Pip and Save V2. Preserve access carried by earlier player records through the [migration reader](../src/game/save-v2.ts). Test that reader with synthetic records only.

| Course | Crests |
| --- | ---: |
| [Skykeep](zones/Skykeep.md) | 3 |
| [Meadow Rise](zones/Meadow-Rise.md) | 4 |
| [Ring Isles](zones/Ring-Isles.md) | 4 |
| [Ember Stair](zones/Ember-Stair.md) | 4 |
| [Crown of Skykeep](zones/Crown-of-Skykeep.md) | 1 |

Check the [campaign definition](../src/game/content/campaign.ts) for identities and prerequisites. Reach Crown with 12 crests, interrupt the finale write, retry, verify the return at 13, then complete the three remaining objectives and confirm 16 after reopening.

## Production and acceptance

For Build 3 and later, use the [Art Production Contract v0.5](preproduction/STARSTEP-Art-Production-Contract-v0.5.md), [Priority 5 production criteria](verification/priority-5-production.md), [interaction and device standards](verification/priority-4-m3.md) and [zone records](zones/README.md). Preserve the [original contract](preproduction/STARSTEP-Art-Production-Contract-v0.4.md), [amendment](preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) and [owner decisions](preproduction/stage7/owner-decisions.md). Direction selection, playable-art acceptance and physical qualification each have their own scope.

## Historical sources

The original design and roadmap, Obsidian notes, dated specifications and plans, preproduction agreements, earlier snapshots and verification reports retain their original vocabulary, receipts and decisions. This includes old commands, milestones and links to files now available only through Git history. They are historical records. Use the [current command reference](../scripts/README.md) for all work. Earlier outputs and sign-offs cannot qualify a current build.
