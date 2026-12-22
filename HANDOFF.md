# STARSTEP · Integrated M3 handoff

## Priority 5 · 20 December 2026

**20 December 2026 · Priority 5 production is active.** The owner lifted the production hold for the existing integrated 16-crest campaign. Priority 4 closed with outstanding validation carried forward. Prior decisions remain dated evidence. Independent visual acceptance and physical play remain open. Release and deployment are excluded. [Production scope](docs/verification/priority-5-production.md) · [Owner authorization](docs/preproduction/stage7/owner-decisions.md#priority-5-production)

For the current illustrated game, use the [M3 direction guide](docs/preproduction/Stage7-Art-Direction.md), [graphics and effects reference](docs/STARSTEP-Graphics-Update.md) and [production backlog](docs/zones/Outstanding-production.md). Use the [integrated entry](README.md#local-playtesting) for matched playthroughs.

## Priority 4 · 20 December 2026

[Continue with integrated M3](docs/verification/priority-4-m3.md) for all development, playable comparisons, gameplay tests, performance and acceptance. The [owner decision](docs/preproduction/stage7/owner-decisions.md#priority-4-and-subsequent-development) keeps M2 exclusively for historical regression. Preserve the full 16-crest campaign in both camera modes. The earlier handoffs below retain their original dates and scope.

## D17 · Local development at handoff

The working tree is based on `7130959` on `handoff/m3-ember`. **`npm run dev`**
now starts the complete illustrated campaign with Save V2. The explicit
`dev:m3` command selects the same game. The local M2 and Ember commands use
separate origins. The packaging and publishing pins have not advanced.

Start with the [D17 implementation and evidence](docs/verification/m3-campaign-integration.md).
All five areas, 16 crests, restoration, credits and postgame are connected.
The new illustrated Course Journal links Crown's route requirements to their
courses and lists unfinished objectives after a win. D18 campaign proof,
content lock and release decisions remain open. Keep the current work local.

## Local continuation · D15 and D16

The worktree based on `7130959` now has the five-area **Crown of Skykeep** review.
Use [the local selection and route notes](docs/verification/m3-skykeep-delta.md#local-review).
The G4 entrance, three challenge stages, summit award and return are playable.
Illustrated Crown now uses the [Sunwing Clock](docs/verification/m3-skykeep-delta.md#sunwing-clock).
Its Blender source and game model are separate from the original D15 exports.
The [D16 ending](docs/verification/m3-skykeep-delta.md#d16-restoration-and-postgame)
is available in that same local Crown review. A saved finale restores the
Sunwing beacon and constellations. Return to the courtyard to see the reveal,
view credits or keep exploring. Earn all sixteen crests for a separate reward.
These notes and the original Ember handoff below describe the earlier stages.
Use the D17 entry table for current local commands.

## Original Ember handoff

Open this folder in the destination IDE on `handoff/m3-ember`. The branch starts from `1dc4c08`, the merge of Pip’s wall climbing and ledge grabs. The current task covers local play, builds and publishing safeguards. No live release is part of this handoff.

## Pick up here

1. Read [the project instructions](AGENTS.md) and [the release notes for these commands](scripts/README.md#building-and-publishing-m3). Use Node 22 and npm 11 for the locked install. npm 10 rejected the existing lockfile here.
2. Install with `npm ci`. The illustrated Ember study is now available with `npm run dev:ember`. Expect four areas, 15 crests, Save V2 and the practice block and trellis on Skykeep’s west lawn.
3. Use `npm run build:m3` and `npm run preview` for the built game. The offline publishing rehearsal is `npm run deploy:m3 -- --dry-run`. Omitting the dry-run option requests a **live release**.
4. For asset work, follow the [Blender 5.3 setup and Pip check](docs/preproduction/art-toolchain.md). Check the local Blender version and use a disposable copy for test renders. No art regeneration is needed to play Ember.

## Verification and next decision

The illustrated build, release rehearsal, 15-crest course check, signed M2 freeze and basic desktop and mobile checks passed locally. The release guard rejected M2, Ring and graybox builds. The first isolated verification run missed the portrait double-tap camera reset in the older M1 browser checks. Keep the original gesture timing and assertions when repeating it. The [earlier verification record](docs/verification/m2-gameplay-controls-2026-12-16.md#clean-baseline) describes the same symptom.

For the next release review, test a disposable Ring Save V2 record on the same origin through the Ember upgrade. Check crests, settings and reload, play the [ledge and climb route](docs/verification/m3-climb-ledge-grab.md), then reach Ember Stair in the built game. Confirm the live project and get release approval before publishing. Keep the [V2 writer](docs/verification/m2-rollback-procedure.md#m3-save-v2-addendum-december-16-2026) on every player origin that has V2 progress.

At the Ember handoff, plain `dev` and `build` both selected M2. The [campaign plan](docs/superpowers/plans/2026-12-15-m2-and-16-crest-m3.md) places Crown at D15, victory and credits at D16, and local campaign integration at D17.
