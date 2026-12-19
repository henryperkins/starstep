# STARSTEP · Ember handoff

Open this folder in the destination IDE on `handoff/m3-ember`. The branch starts from `1dc4c08`, the merge of Pip’s wall climbing and ledge grabs. The current task covers local play, builds and publishing safeguards. No live release is part of this handoff.

## Pick up here

1. Read [the project instructions](AGENTS.md) and [the release notes for these commands](scripts/README.md#building-and-publishing-m3). Use Node 22 and npm 11 for the locked install. npm 10 rejected the existing lockfile here.
2. Install with `npm ci`. Open illustrated Ember with `npm run dev:m3`. Expect four areas, 15 crests, Save V2 and the practice block and trellis on Skykeep’s west lawn.
3. Use `npm run build:m3` and `npm run preview` for the built game. The offline publishing rehearsal is `npm run deploy:m3 -- --dry-run`. Omitting the dry-run option requests a **live release**.
4. For asset work, follow the [Blender 5.3 setup and Pip check](docs/preproduction/art-toolchain.md). Check the local Blender version and use a disposable copy for test renders. No art regeneration is needed to play Ember.

## Verification and next decision

The illustrated build, release rehearsal, 15-crest course check, signed M2 freeze and basic desktop and mobile checks passed locally. The release guard rejected M2, Ring and graybox builds. The first isolated verification run missed the portrait double-tap camera reset in the older M1 browser checks. Keep the original gesture timing and assertions when repeating it. The [earlier verification record](docs/verification/m2-gameplay-controls-2026-12-16.md#clean-baseline) describes the same symptom.

For the next release review, test a disposable Ring Save V2 record on the same origin through the Ember upgrade. Check crests, settings and reload, play the [ledge and climb route](docs/verification/m3-climb-ledge-grab.md), then reach Ember Stair in the built game. Confirm the live project and get release approval before publishing. Keep the [V2 writer](docs/verification/m2-rollback-procedure.md#m3-save-v2-addendum-december-16-2026) on every player origin that has V2 progress.

Plain `dev` and `build` still run the signed 11-crest M2 game for verification. The [campaign plan](docs/superpowers/plans/2026-12-15-m2-and-16-crest-m3.md) puts Crown of Skykeep at D15, victory and credits at D16, and the switch to the full campaign at D17.
