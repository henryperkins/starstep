# M2 Stage 6 graybox freeze and Stage 7 handoff

**Status: signed by the owner on December 11, 2026, on `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`.** The signature rests on the automated gate and an agent review of the HUD captures. The human graybox rows and the owner's own confirmation of the HUD frames were waived. They are recorded as waivers, not as passes.

## Sign-off

| Item | Record |
| --- | --- |
| Signed runtime SHA | `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`: the playtest follow-up tip `453b4e4`, merged with `main` at `e251e5d`. The merge adds the ART-01 Pip specimen files and the patched lock entries. It changes no file under `src/game`, the routes, or the Stage 6 check scripts. |
| Approver | The owner |
| Date | December 11, 2026, local time (December 12 UTC) |
| Recorded by | An agent, at the owner's direction |
| Automated gate | `npm run verify:m2` passed 15 of 15 on this SHA with `checkoutUnchanged: true`. [M2 candidate readiness](m2-candidate-readiness.md) |
| Freeze baseline | [`m2-graybox-freeze.json`](m2-graybox-freeze.json), version 2. After the sign-off, `npm run freeze:graybox -- --write` regenerated it from the live game and produced no change. The accepted freeze is the proposed baseline, byte for byte. |

## What the signature rests on

- **The automated gate** on the signed SHA: 458 tests, the M1 browser checks, `course:check`, the freeze comparison, `camera:m2`, and `ui:m2` in development and production.
- **An agent eye review of all 64 real-HUD captures.** No capture hides a mandatory landing. [Camera review](m2-camera-hud-review.md)
- **One partial keyboard-and-mouse session** on the earlier candidate `31c085f`: about 90 seconds of play in Skykeep and one crest. [Graybox matrix](m2-graybox-matrix.md)

## What the owner waived

The Stage 6 exit gate asked for complete human graybox rows and an owner review of the matrix, the HUD frames and the verify summary. The owner closed Stage 6 without them. None of the following is a pass.

- The rest of the keyboard-and-mouse checklist, and every other row: a physical controller, iOS Safari and Android Chrome in both orientations, and the denied-storage session.
- The three uncoached measures.
- The owner's confirmation of the HUD frames.

No session was recorded on the signed SHA. No recorded session used a physical controller or a phone on any Stage 6 candidate. The device harness recorded three iPhone Safari page opens on `31c085f`, each under four seconds and with no input.

These checks still need a person:

- Whether the gate-direction cue appears early enough for an uncoached player.
- Timber Trail braking after Continue, and recovery from a missed jump.
- HUD and touch-control visibility on real devices, including the items the [camera review](m2-camera-hud-review.md) marks as not confirmed on a device.
- Start-up and play on iOS Safari and Android Chrome.

## What is frozen

[`m2-graybox-freeze.json`](m2-graybox-freeze.json) is the accepted graybox. `src/game/graybox-freeze.test.ts` and `npm run freeze:graybox` fail on any difference between it and the live game. Material and decorative geometry changes stay outside it by design.

| Section | Frozen values |
| --- | --- |
| Courses, in `COURSE_ORDER` | `keep`: 15 solids, 3 crests, 3 doors, 7 coins, 5 markers, 3 cues. `meadow`: 21 solids, 4 crests, 2 checkpoints, the return portal, 19 coins, 4 enemies, 4 markers, 5 cues. `clouds`: 8 solids, 2 crests, 1 checkpoint, 14 coins, 2 enemies, 3 cues. `ember`: 11 solids, 2 crests, 1 checkpoint, 13 coins, 2 enemies, 1 cue, lava. Each course also fixes its spawn, kill height and landmarks, and its long-jump and wall-practice values where it has them. |
| Ordered extents | Every solid carries its index, minimum, maximum and movement, in collision order. |
| Camera | 22 values, listed below. |
| Movement | 25 tuning values and 22 rules. |
| Contacts and hazards | 16 ground-contact values, fall damage 2, lava contact at feet height 0.42 with damage 2, and a checkpoint feet tolerance of 0.08. |
| Restoration | Facade at Z −11.88, beacon at (0, 6.3, −11.88), seal rows at Y 5 and 3.9, spacing 1.15, tiles 0.78 × 0.78. |
| Crest manifest | 11 IDs: `keep-roof`, `keep-courtyard`, `keep-lookout`, `meadow-summit`, `meadow-secret`, `meadow-reds`, `meadow-mastery`, `clouds-far`, `clouds-reds`, `ember-vault`, `ember-reds`. |
| Legal replays | 14, listed below. |

## Camera settings and known limits

| Keys in `camera` | Values |
| --- | --- |
| `fov`, `near`, `far` | 52, 0.12, 240 |
| `distance`, `targetOffsetY`, `followResponse` | 5.7, 0.42, 8 |
| `restPitch`, `minPitch`, `maxPitch` | 0.32, −0.15, 1.05 |
| `nearPlanePad`, `clipSnapDistanceSquared` | 0.03, 0.04 |
| `movingSpeedThreshold`, `idleYawSpeed`, `idlePitchSpeed` | 0.9, 1.2, 0.45 |
| `mouseYawScale`, `mousePitchScale`, `mouseHoldSeconds` | 0.0042, 0.003, 0.85 |
| `keyYawSpeed`, `keyHoldSeconds` | 1.55, 0.5 |
| `stickYawSpeed`, `stickPitchSpeed`, `stickHoldSeconds` | 1.8, 1.1, 0.4 |

Known limits:

- Decorative props have no colliders, so the camera clip model does not account for them. This limit carries over from M1.
- `camera:m2` projects the locked target points and the centers of landing and contact discs against the HUD rectangles. It does not test landing footprints. Those rest on the eye review.
- Every Stage 6 camera and HUD result comes from software WebGL in Playwright Chromium. There is no physical-device framing evidence.
- At 390 × 844 the MP00B catch landing pulls the camera in close to Pip. The camera review records it. It has not been checked on a device.

## Legal replays

Each digest is `replayDigest(route.tickInputs)`. Every replay starts from an empty save with no seed.

| Replay | Ticks | Digest | Manifest version | Expected end state |
| --- | ---: | --- | ---: | --- |
| `alphaRoute` | 1,534 | `83bd6ec6` | 1 | 2 crests, in `keep` |
| `roofRoute` | 2,012 | `7a729468` | 1 | 3 crests, in `keep` |
| `meadowRoute` | 2,753 | `490f15d1` | 1 | 4 crests, in `keep` |
| `ringRoute` | 4,271 | `6223c021` | 1 | 6 crests, in `keep` |
| `emberRoute` | 5,460 | `481ef38f` | 1 | 8 crests, in `keep` |
| `m2Campaign` | 6,508 | `32f1765d` | 2 | 11 crests, in `keep` |
| `m2Courtyard` | 142 | `17b331db` | 2 | 1 crest, in `keep`, mode `crest` |
| `m2Entry` | 259 | `5262815b` | 2 | no crest, in `meadow` |
| `m2LegacyCampaign` | 5,460 | `8f24f9a9` | 2 | 8 crests, in `keep` |
| `m2LongPractice` | 383 | `10464b32` | 2 | no crest, in `keep`, health 8 |
| `m2Lookout` | 299 | `e98d7476` | 2 | 1 crest, in `keep`, mode `crest` |
| `m2SummitPortal` | 646 | `caf52f4e` | 2 | 1 crest, in `keep`, checkpoint rank 0 |
| `m2TimberTrail` | 608 | `c26955d5` | 2 | 1 crest, in `meadow`, mode `crest`, mastery qualified |
| `m2WallPractice` | 385 | `eb8eb6a8` | 2 | no crest, in `keep`, action `wall` |

## Skykeep seal states

The plan called for four matched return-pose captures (ART/SK-V05 cases 1 to 4). The Stage 6 gate does not produce that matched set, and none was made for this record. The signed SHA has this instead:

- **Automated states.** `camera:m2` poses Pip at the Skykeep return point (0, 0.58, 16) for three cycles. Each cycle asserts that an unearned seal is inactive, that an earned but unsaved crest shows the pending seal without the durable finish, and that a saved crest shows the durable finish with no pending outline. All three cycles passed.
- **Captures from the same gate run,** taken from three different poses:

| State | Capture | What it shows |
| --- | --- | --- |
| 1. Nothing earned | `dev-desktop-play.png` | `0/11`, eleven inactive seals. |
| 2. Earned, not saved | `m2-camera/crest-paused.png` | The crest card reads `1 of 11 crests · Not saved yet`. One seal is outlined. |
| 3. Saved | `m2-camera/SK-V01-640x360-hud-still.png` | `1/11`, one lit seal. |
| 4. Return with a denied save | `m2-camera/crest-return-warning.png` | `Stay`, `Retry save` and `Return with warning`. The HUD reads `Not saved yet`, and the seal stays outlined. |

The matched set from one return pose stays open as the ART/SK-V05 proof in the [art contract](../preproduction/STARSTEP-Art-Production-Contract-v0.4.md).

## Rollback recovery point

- **Code.** `main` at `e251e5d` is the last commit before Stage 6 lands. It already writes eleven crest IDs, from M2 Stages 2 to 5. The last eight-ID writer is the M1 candidate, tag `m1-candidate-c06ff71`.
- **Saves.** Stage 6 adds no storage key and no version. `starstep-save-v1`, `starstep-prefs-v1` and `starstep-replay-v2` are the only keys before and after it. The [rollback procedure](m2-rollback-procedure.md) applies unchanged: never run a pre-M2 build on an origin that has received an M2 save.
- **Not covered.** This record covers no deployment. Capture the backups in step 1 of the procedure before an M2 build is served on an origin that holds player saves.

## Stage 7 handoff

Stage 6 is closed. Stage 7 may start under the [release order](../preproduction/STARSTEP-Art-Production-Contract-v0.4.md#release-order) in the art contract. Under that order, final meshes and runtime integration still wait for their own authorization.

Stage 7 receives:

1. **The accepted graybox and its ordered extents:** `m2-graybox-freeze.json` at the signed SHA.
2. **D8, still open.** No approved rest-pitch 0.32 Meadow reference with the canonical Pip exists. MR-KF01 is staging only, and the MR-KF02 package is proposed and unaccepted. The [specimen handoff](../preproduction/specimens/art-02/README.md) asks for a Meadow recapture on the exact frozen SHA, which is now `61adf95`, and for the owner to accept that reference by filename. D8 must close before final Meadow production.
3. **The controlling art standard:** the [Art Production Contract v0.4](../preproduction/STARSTEP-Art-Production-Contract-v0.4.md), with the v0.3 technical schedules in the [Visual Production Bible](../preproduction/visual-bible-v0.3/README.md), the [Pip Character Package](../preproduction/pip-v0.3/README.md) and the [Skykeep and Meadow Rise Blueprints](../preproduction/blueprints-v0.3/README.md).
4. **Target budgets:** the GDD §11 budgets as ratified for M1 in the [device matrix](m1-device-matrix.md), and the proposed transfer budgets in [`transfer-budgets.proposed.json`](../preproduction/visual-bible-v0.3/data/transfer-budgets.proposed.json).
5. **Representative screenshots with and without the HUD:** the `camera:m2` captures for the 13 sightlines at 640 × 360 and 390 × 844. `<shot>-<size>.png` has no HUD. `<shot>-<size>-hud-still.png` and `<shot>-<size>-hud-moving.png` have the real HUD and touch controls. Twelve landing captures cover MP04, MP00B and the Timber Trail crossing. They are local, git-ignored artifacts under `artifacts/game-qa/61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961-2026-12-12T05-13-04.078Z/m2-camera/` in `C:\Users\htper\starstep-worktrees\m2-playtest-follow-up`. `npm run camera:m2` on the signed SHA regenerates them. The 26 no-HUD frames are byte-identical across the `eda59bf`, `453b4e4` and `61adf95` runs. The HUD frames vary between runs with animation and walk timing.
6. **Separate reviews.** The paired four-proxy specimen is reviewed separately from production hero and asset import certification. This freeze covers neither. ART-01 is pending owner review.

## Reopening rule

**Local development.** The freeze records what was accepted on the signed revision. Developers can [playtest changes](../../README.md#local-playtesting) to camera, movement or geometry without reopening the record for each experiment. If `graybox-freeze.test.ts` reports a difference, keep the result visible and leave the signed baseline intact while tuning.

**Replacing the accepted baseline.** Reopen the affected row with a justified diff, rerun the relevant fixtures and human rows, and regenerate the baseline with `--write`. Never edit the JSON by hand to make a gate pass. A concept composition is not permission to move a collider, extend a landing, retune movement or expose an unreleased objective.

## Outside this record

This record authorizes no deployment and no release. The M2 vertical slice is not accepted. The qlty formatting decision in the [readiness record](m2-candidate-readiness.md) is still open.
