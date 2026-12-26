# D13 · Ring Isles and Ember Stair

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

December 17, 2026 · Local study on `claude/m3-study-campaign`, starting from `60b1ed6633846e04d1e1c725dc227cadde7052ee` plus the working changes. [Implementation plan](../superpowers/plans/2026-12-15-integrated-campaign-history.md#campaign-and-saves) · [Campaign brief](../STARSTEP%20M3%20Complete%20Campaign.md) · [Signed M2 baseline](m2-graybox-freeze.md)

These are two partial reviews of the 16-crest campaign using study Pip (`craft`), the existing controls and the Smart camera. The D13 continuation covered Ring first, then Ember. Both grayboxes were exercised before D14 art. The plan's illustrated review for each course and the human course verdicts remain open. Ordinary entry still selects M2.

## Playing the routes

**Ring Isles.** Earn Top of the Rise and two more crests. Take the middle gate in Skykeep. Rehearse a long jump from the first blue stripe on the same island. Follow the gold coins across the narrowing steps. The first checkpoint sits immediately beyond the first gap. The second sits on the wide central island. Watch the shuttle move toward the middle, land on it, release forward to brake and let it carry Pip back toward the middle. It moves 3.9 units either side of centre over a five-second cycle. Jump to Last Isle, collect the crest and continue to the portal between the posts.

- The west steps lead up to Hidden Nimbus. Jump back down the same steps. Four red coins on each side of the central island lead back to its altar. Jump over the altar after collecting all eight.
- For Across the Wind, face north on the east runway. Perform two consecutive long jumps, from support 9 onto 10 and then onto 11. Brake and walk to the crest. The last platform also connects west to Last Isle. The portal requires Last Isle itself.
- A miss costs two health on the first hit and returns Pip to the latest checkpoint or the entrance. The tests miss the chain and the moving crossing separately, retry the shuttle and ride through both extremes. An ordinary takeoff or an intervening dive invalidates the chain. Reaching the deck alone gives retry guidance.

**Ember Stair.** Earn six crests including Last Isle. Take the right gate. The entrance has a continuous floor between the two practice walls. Jump toward the lower diamond, release jump, then press again at each wall. Its 3.4-unit opening matches the Vault shaft. Follow the dashed gold marks for three held jumps over lava. Stop at the second checkpoint, enter the shaft, and alternate kicks to climb 6.25 units. Either lip leads onto the Vault deck. Collect The Vault and use its portal.

- Go left from the first checkpoint for Cinder Alcove, behind the short brick wall. Follow the red trail around the gallery, then jump back to the altar left of the second checkpoint. The gallery also permits a direct return to the first stair.
- For The Twin Chimneys, head right from the second checkpoint. Long jump from 15 onto the catch floor at 16. Jump toward the left wall, kick from 17 then 18, and land on 17. Walk to the crest. Drop into the middle for the return crossing to the plaza. A reversed sequence, extra landing or ordinary first jump fails the sequence even if Pip climbs out.
- The first lava hit costs two health. Recovery places Pip at the last safe spawn without a second impact. The tests retain seven collected reds after a gallery miss and clear an incomplete chimney sequence after falling. A fresh attempt starts on the stripe.

Both routes separate qualifying from touching a crest. Restarting or leaving clears the attempt. Neither new course retains qualification through damage. Timber Trail keeps its original recovery policy. The revisit tests repeat each new mastery without a second award or save.

## Measured crossings

[The movement test](../../src/game/tests/simulation/crossing-envelope.test.ts) isolates two wide platforms with the game's physics and ledge assistance. After five idle ticks, run forward for 43 through 48 ticks, starting the jump 0.15–0.70 units inside the edge. Hold forward and jump throughout, adding crouch on the launch tick for a long jump. The reliable reach below is a conservative gap cleared at all six offsets. Adding 0.02 units causes at least one miss. The flat apex measured from the launch height is 0.626 units for the long jump and 1.770 for the held jump.

| Crossing | Surface gap | Rise | Reliable reach | Fraction |
| --- | ---: | ---: | ---: | ---: |
| Ring 0 → 1 | 3.10 | 0 | 5.51 | 56% |
| Ring 1 → 2 | 3.55 | 0.25 | 5.31 | 67% |
| Ring 2 → 3 | 4.00 | 0.25 | 5.31 | 75% |
| Ring 3 → shuttle | 3.40 | 0 | 5.51 | 62% |
| Ring shuttle → 5 | 3.50 | 0.25 | 5.31 | 66% |
| Ember 0 → 3 | 3.00 | 0.50 | 4.49 | 67% |
| Ember 3 → 4 | 3.30 | 0.60 | 4.38 | 75% |
| Ember 4 → 5 | 3.50 | 0.60 | 4.38 | 80% |

The shuttle figures describe the aligned gap. Its timing and lateral movement are tested in the real course. The 70% introductory and 85% mandatory design targets are initial sizing guides. P03 still needs to measure human success.

## Geometry and input record

Swept bounds include full mover travel. Y is the range of top faces. The geometry digest includes each ordered solid's minimum, maximum and movement. The [measurement script](../../scripts/d13-routes.mjs) computes the following rows directly from [Ring](../../src/game/content/ring.ts), [Ember](../../src/game/content/ember.ts) and the signed M2 levels.

| Course | Solids | X | Z | Surface Y | Checkpoints | Crests | Geometry |
| --- | ---: | --- | --- | --- | ---: | ---: | --- |
| Ring M2 | 8 | −7.6…5 | −49…5 | 0…2.4 | 1 | 2 | `7f472845` |
| Ring M3 | 12 | −22.1…16.1 | −59.35…8 | 0…4.1 | 2 | 4 | `703ed5ea` |
| Ember M2 | 11 | −6.1…6.1 | −40.5…4 | 2…11 | 1 | 2 | `d3f9de70` |
| Ember M3 | 19 | −20.8…20.55 | −53.8…10 | 2…9.95 | 2 | 4 | `8a8dab11` |

Each [independent input recording](../../src/game/m3-routes.ts) starts at the title on an empty origin, earns the gate prerequisites, collects one target and returns to Skykeep. The [runner](../../src/game/m3-route-runner.ts) uses the simulation at 60 Hz, waits for each V2 readback, then continues. The [test harness](../../src/game/tests/m3-play.ts) opens the saved record again. Course fixtures with synthetic positions are confined to separate focused checks.

| Target | Award tick | Total ticks | Input digest |
| --- | ---: | ---: | --- |
| `clouds-far` | 2,025 | 2,104 | `7b2f5bfa` |
| `clouds-secret` | 1,993 | 2,045 | `85839080` |
| `clouds-reds` | 2,708 | 2,743 | `c022bcc1` |
| `clouds-mastery` | 2,013 | 2,048 | `21716812` |
| `ember-vault` | 5,128 | 5,222 | `ddbf1fc9` |
| `ember-secret` | 4,928 | 4,976 | `8c8dc218` |
| `ember-reds` | 5,107 | 5,142 | `5b2f4e06` |
| `ember-mastery` | 5,209 | 5,251 | `f5b3c50a` |

| Section | Included areas | Durable crests | Ticks | Inputs | Content | Asset list |
| --- | --- | ---: | ---: | --- | --- | --- |
| `ring` | Keep, Meadow, Ring | 11 | 8,884 | `69051abf` | `0811c974` | `0a238e04` |
| `ember` | Keep, Meadow, Ring, Ember | 15 | 13,111 | `dd6b094c` | `00c9167e` | `8611b5bd` |

These short digests use the game's `replayDigest` for drift detection. The content digest covers tuning, gameplay geometry, prerequisites and mastery steps. The asset-list digest covers the ordered paths. The desktop probe also compares the SHA-256 of loaded study Pip and of each active, decoded music loop with the expected bytes. Pip's study SHA-256 is `86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81`.

## Verification and reproduction

Local Windows checks used Node 24.15.0 and the locked dependencies. The complete test suite also ran with Node 22.24.0. The signed route comparison is against `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`. The six signed input modules, the freeze manifest and historical pins were left intact. The successor playable-art inventory tracks the updated shared runtime files.

```sh
node --experimental-strip-types --import ./scripts/game-test-register.mjs scripts/d13-routes.mjs
node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/tests/simulation/ring.test.ts src/game/tests/simulation/ember.test.ts src/game/tests/simulation/crossing-envelope.test.ts src/game/tests/simulation/attempts.test.ts src/game/meadow-b1.test.ts src/game/tests/simulation/review-context.test.ts
node --test scripts/desktop-soak/checks.test.mjs
npm run course:check -- --review ring --art graybox
npm run course:check -- --review ember --art graybox
npm run course:check
npm run freeze:graybox
npm run asset:check
node scripts/stage7-assets/inventory.mjs --gate
npm run typecheck
npm test
```

For a local review, set both `VITE_STARSTEP_REVIEW_STAGE` (`ring` or `ember`) and `VITE_STARSTEP_REVIEW_ART=graybox` in the child environment before `npm run dev` or `npm run build`. Use a disposable browser profile for each stage. Omit both flags for M2. No review setting comes from the query string.

**Local builds.** The ordinary build, Ring review and Ember review passed the build and type checks. Development and built versions passed the desktop and 390 × 844 smoke checks with no page or console errors or horizontal overflow. Some initial screenshots still showed the opening status. Follow-up browser checks waited for Pip and exercised the loaded screens. The ordinary build had no review entry module, earned Top of the Rise, wrote V1 only and restored 1 of 11 on reload.

**Input and storage.** Separate Chrome runs drove the built reviews from the title using keyboard events and menu buttons on a controlled animation clock. Ring returned with 11 distinct crests and Ember with 15. Both ended in Skykeep at eight health. The durable IDs survived reload, V1 was absent and V2 completion remained false. On an emulated phone, a tap on Jump produced a hop. With forward movement from the keyboard, the five Dive-to-Jump pointer slides across Ring produced five long jumps and the combo feedback. Tapping the portal returned Pip to Skykeep. This mixed-input check does not establish physical touch completion.

**Desktop probe.** Chrome on the GTX 1070 with Direct3D 11 ran the section inputs against an isolated browser origin through the V2 adapter. Both profiles had empty pending writes. Mute and unmute preserved the awards. Both restored progress after reload and in-page remount. A simulated WebGL loss paused play until Resume, after which movement worked. The matched turret camera retained its 52° lens across both renderer lifetimes. Blocking the Meadow MP3 caused an explicit readiness failure while the game continued running. Restoring the request allowed Meadow and Skykeep to pass with their own decoded tracks.

For a future clean candidate the runner arguments are `--profile ring --hero study --art graybox` or `--profile ember --hero study --art graybox`, alongside the existing candidate and browser arguments. Crown and integrated selectors reject absent routes. An unbound illustrated course or unapproved production Pip also fails before measurement.

### Results and limits

- The suite passed 601 script, 59 library and 485 game tests on each runtime, with no skips. The focused compatibility set passed 67 tests. The freeze check reported four unchanged courses and 14 legal replays. Both static course reviews and both asset checks passed. Lint reported one existing unused `validateRecording` import in `campaign.test.ts`. Builds warned about chunk size and dependency module directives.
- The short probe made eight Ring-profile entries and twelve Ember-profile entries, always returning to Skykeep. A further nine Ember-profile entries followed a renderer remount. Each series warmed twice around the available courses. Later stationary camera pairs matched, with no increase in geometry or texture counts against their warmed baselines. The warmed counts below are specific to these graybox bindings.
- This is local development evidence on a modified worktree. The clean-candidate soak was not run. The short samples carry no frame-rate, memory-budget or hardware qualification claim. D14 illustration and audio, human keyboard, controller and touch playthroughs, sustained P04 measurement, production Pip and owner acceptance remain open.

| Review | Skykeep | Meadow | Ring | Ember |
| --- | --- | --- | --- | --- |
| Ring, geometries / textures | 41 / 19 | 75 / 17 | 29 / 17 | Unbound |
| Ember, geometries / textures | 45 / 21 | 75 / 18 | 29 / 18 | 38 / 18 |
