# STARSTEP M2 development record

**December 15 local work, continued December 16 UTC** · [Execution checklist](../superpowers/plans/2026-12-15-m2-and-16-crest-m3.md) · [Frozen comparison](m2-graybox-freeze.md) · [Prior graphics runs](graphics-followup.md)

This record covers local engineering and the illustrated study. M2 exit, production artwork, physical and player observations, the owner verdict and M3 remain open. No save, collision, course, camera, unlock or replay input changed in this work.

**Final local result** — `pair-07` passed 47/47 development cases and 40/40 production-preview cases, with separate outputs and matching source and build identities. `proof-index-03.log` checked the final pair, 978 automated tests, 14 browser journeys, four graphics cases, 47 held graphics views, 26 camera scenarios and 64 HUD captures against their respective records. All 746 source inputs matched the shared checkout after line ending normalization. The prior failures remain below.

## What to try

Start a fresh game. Take the west path past the spring, enter Meadow Rise and earn Top of the Rise. Continue exploring, collect seven reds, fall and check that Pip returns to checkpoint 2 with seven reds and six health. The eighth coin directs Pip back to the altar. Jump there, return and reload. The journal and wall should agree on the two saved crests.

On a short phone, open Settings from Pause. Camera sensitivity and the three sound sliders now share a line with their values. Test sound, Mute and the two-line volume hint fit onscreen at 320×568. Try a muted reload, a zero master volume and both sound channels at zero. Each state explains how to hear the test sound. Camera and sound focus order, gesture targets and the existing save keys are unchanged.

## Build and evidence boundaries

The isolated QA checkout started from `e174aaef3fa6c0a782cd5fc82c19c07c354b1042`, tree `1f99335b32da39e5d5c4680e7c4d8b6046db515c`. It includes local changes. The SHA alone does not identify this build. Node 22.24.0, locked dependencies, no local environment files, auth off in browser runs. Local evidence is under `artifacts/game-qa/m2/local-20261215-a/`. Run directories and private exports stay out of Git.

- `pair-03/pair.json` identifies the scoped source digest `0eca821b36eb1e95d3d53b4ff009d26777d8f3b95ab5b8b53b2e3a2b1b029a98` and fresh output `5bf8b42ae34c5ae76fbf2a368d1ffc0b4a03ad29d28f86c15213b8ef1b6f51b2`. The UI runner checks source and output stability, distinct server identities, both complete scenario lists and exclusive evidence paths. A reviewed change to `src/styles.css` is the only update to the scoped playable-art hash list. The signed pins stay fixed.
- The linked graphics work ran concurrently. `graphics-snapshot-01.json` identifies a separate comparison, digest `942a5bf14e1dec15e753bebd0a6bba084c0c7e0df5608ff4a27403c48abcf4bc`. It adds the then-current `graphics.tsx`, `game.ts`, `scenery.ts`, `render.ts` and `art/horizon.ts` edits. The scoped build retains the original all-off start. This second snapshot exercises the normal preset start and the explicit all-off comparison.
- The final compact settings layout is in `pair-04`, which passed 47 development and 40 production-preview cases on source `c1752f057d154600925b25abd055c76f6d8572794017a66894b894d90f202d52` with output `fab58c4751353d298c1b98184bc97f51e61c576201e3a9c9ac9621f179554c64`. Both builds used hardware WebGL. The two sums of scenario durations were 291 and 354 seconds under concurrent load. The updated CSS digest is `8403501029a06dfbeba4e93ecad688f420c7842d07c46eae9c0c2360f709dda4`.
- `linked-source-02` includes the linked graphics work as it stood at capture, digest `c66363a3d5237e3e3f4be6e71bfcae129f482095078f08a00515f287fe3018fb`. After the keyboard-retry test correction, `linked-source-03` and `pair-05` use source `efbc5999f7db4dd53261f5c067248b9b669ef4b586160e78c001d86ebc4a813e` and output `05310c22c8d14656fd818a9355f118cdb9f7a5e7aaf12f4120502ab2db71c2ca`. The two snapshots carry the same game files. The comparison in `proof-index-01` checked all 746 selected inputs against the shared working tree. All matched after line ending normalization, with 147 byte-level differences from line endings alone. The source identity recorded by the QA runner still uses raw bytes.
- `pair-06` repeated the same source, producing `58ef18cbf02d9195003b140fe31cdd7e59cc31f3cc1df8710080e470ff8b2bae`. `linked-source-04` then changed four verification files to check the artwork before title and HUD screenshots. No game files changed. `pair-07` identifies source `83e9b4fbda21b6756349b9c6e311dc385e455bbb290d617abcb321b04e988b92` and fresh output `ab63ee0876a027c5b0c2e2d1f4edab817ebb9486f399217a3ca1de1b3e59fd17`.
- The gameplay browser harness issues keyboard inputs from the normal title. It advances fixed ticks on a controlled animation clock and records positions, grounded supports, cues, progress and durable IDs. The recovery probe samples the fall with real frame intervals. These traces establish behavior only. The camera and scene fixtures also use held poses for diagnosis. Browser touch, synthetic controllers and inset emulation do not cover physical devices.

## Development results

| Area | Outcome and retained evidence |
| --- | --- |
| D01 | Passed. `signed.log` records identical canonical freeze bytes for Keep, Meadow, Clouds and Ember and fresh executions of all 14 original inputs. The [route harness](../../scripts/m2-play-check.mjs) exercised Smart Follow and Free Camera through return, continue, denial and Lookout-first. `journeys-dev-03` passed all ten scenarios including the separate fall and the muted, reduced-motion eight-red route. On the preset comparisons, `preset-journeys-01` passed ten scenarios and `linked-journeys-02` passed all fourteen, with four additional muted, reduced-motion branches for return, continue, denial and Lookout-first. |
| D02 | Passed in the scoped local checks. The summit, red altar, Timber Trail, secret, Lookout, C1 → C2 → C1, health, retained run state, discard confirmations, 0/1/3 gates and pending-versus-durable projections are covered by native tests. The browser fall starts on support 13 at seven reds and eight health. Damage must precede the first grounded return on support 2 at (0, 2.73, −9), with rank 2, six health, and the same run and saved progress. The checkpoint spawn itself is higher at y=3.1. A mere crossing, no damage, a collapsed damage/landing sample and timeout all fail. |
| D03 | `pair-01` revealed a false contrast failure on the cream parent behind the green Meadow strip. The test now measures the label on the strip and both compass fills on the compass disk. `pair-02` reproduced the clipped audio controls at 320×568 in both builds. `compact-01` confirmed the focused repair. The later `sound-settings-03` failure exposed clipped help with both channels at zero, fixed in `sound-settings-04`. Pair 04 measured at most 5.94% desktop HUD coverage, with minimum sampled ratios 4.59∶1 for normal text and 3.58∶1 for controls. The full pair checks ten viewport sizes including 47 and 59 px top insets, keyboard, emulated touch and pad, target size and overlap, retry, persistence and camera preferences. |
| D04 | `studies-01` exercised the all-off build. `preset-studies-01` exercised the parallel preset snapshot. `linked-studies-03` repeated the comparison with the new graphics. Each passed all four cases, including photo rotation, export, preserved state, focus and resume. Each preset permits 13 switches, or 15 on High. The normal preset snapshot enables 4, 12 and 14 respectively. Reset restores those defaults and reload clears session overrides. The 90-tick skip comparisons, surface contacts, pause, lens clearance and restoration have native coverage. Both `camera-02` and `linked-camera-03` passed four campaigns, 23,564 playing frames, 26 cases, 13 sightlines and 64 held HUD views. There were zero violations. |
| D05 | `lifecycle-01/lifecycle.json` passed 20 transitions and five remounts. Delayed and corrupt basin, lawn and stone requests left zero stale roots in Meadow and one basin after return. An injected failure after attachment released all 20 monitored resources exactly once, kept the fallback visible and recovered the illustrated opening on revisit. Illustrated, graybox and deliberate fallback yielded the same trace digest on six routes including the complete eleven-crest campaign. |
| D06 | Empty-delivery tests use disposable roots with real archives, decisions and pending evidence. `hard-green.log` passed 68 focused tests. Production checks require a measured import, standards pass, matching receipt and observed response digest. A failed or superseded request cannot provide proof. Both soak profiles require the exact eleven IDs and V1. Production preflight failed as expected because the GLB and receipt are absent. |
| D07–D08 | Study regression only. `plates-01` contains 20 plates with 190 lawn texels per unit rounded. `all-e174aaef-2026-12-16T00-20-44.676Z/review.json` contains 370 color and grayscale pairs over 15 case/viewport runs, including all four return states and both practice sequences. The free-camera touchdown at 2016 shows both boots above the flush socket. The observed Ember tablet retains its name, lock and price in grayscale. The six unchanged Meadow study sequences in `timber-02` matched their endpoints. Timber and the miss matched through tick 585. The first landed on support 20 at 604 and earned mastery at 606. The miss landed on support 15 at 614 without a crest. Both stayed grounded through 629. The first diagnostic incorrectly included a Skykeep coin at 55 in Meadow’s count. Filtering by course confirmed pickups at 319 and 347. Production substitution and review remain open. |
| D09 | The [audio sources](../../scripts/audio/README.md) account for 97,676 bytes of Skykeep music, 22,124 bytes of foley and 88,076 bytes of Meadow music. Tests cover activation, suspension, late loads, looping, muting, settings and retry. The reduced-motion run stayed muted through checkpoint recovery, altar, return and reload. The three score tests passed. A browser analyser on the game's master output in `audio-levels-01` measured a peak near 0.29 for the test notes with both channels available or either one enabled. Mute, zero master, and two zero channels each yielded zero with a running audio context. The probe sampled game output only. The reload checks distinguished mute from zero master and both channels at zero. Audibility, mix quality and production rights still require their own evidence. |
| D10 | `isolated-*-03.log` records typecheck, lint, 586 script tests, 59 library tests, 328 game tests, course check and unchanged freeze. No tests skipped. The earlier test attempt inherited the browser extension override and failed four extension tests. Restoring the normal test environment cleared those failures. The same checks passed on `isolated-*-04.log`. The linked source passed the same commands in `linked-*-03.log` and `linked-*-04.log`, with 587 script, 59 library and 332 game tests for a total of 978. The shared checkout also contains an unrelated lint error in a local playtest skill. No change was made to that skill. |

The 14 legal input lengths in ticks were `alphaRoute` 1,534, `roofRoute` 2,012, `meadowRoute` 2,753, `ringRoute` 4,271, `emberRoute` 5,460, `m2Campaign` 6,508, `m2Courtyard` 142, `m2Entry` 259, `m2LegacyCampaign` 5,460, `m2LongPractice` 383, `m2Lookout` 299, `m2SummitPortal` 646, `m2TimberTrail` 608 and `m2WallPractice` 385. All passed. `contact-proof-01` additionally checked one gold coin at six, seven and eight health and hashed every replay state including the camera. Zero, 20 and 128 particle slots, including 2,280 extra-load burst calls in the last run, yielded identical hashes over 6,508 ticks.

## Interface and camera follow-up

`pair-05` passed 40/40 preview cases. Development passed 46/47, so the pair failed. During concurrent camera work, the second portrait tap reached the restored Return button 563 ms after the context-restored event. This missed the intended 500 ms repeat window and returned to Skykeep. The landscape repeat arrived at 329 ms and preserved the paused seven-red run. The [guard](../../src/components/game/recovery-tap.ts) uses the actual pointer timestamp and restored prompt. The test measures time from the browser restoration event, a different clock origin for this interval. Keep the failed evidence. No timing, guard or gameplay rule was changed.

`pair-06` reran the same code after the other browser checks finished. All 47 development and 40 preview scenarios passed. The portrait and landscape taps arrived at 187.5 and 225.7 ms. Both preserved the original pending token and all seven red coins. These were browser-generated taps. The physical repeat tests remain open.

Despite that technical pass, visual inspection showed early preview layout shots with no Pip on the title and a procedural model at spawn. The harness had checked the correct model only at the end of those scenarios. Keep those screenshots as loading evidence. `pair-07` requires the expected model and the illustrated Keep before taking the title and hub HUD views. The two development desktop warning views require Meadow instead. Altered records with a wrong hero, fallback, absent readiness or wrong profile now fail.

The final pair passed with the study model `craft`. All ten viewport sizes in both runs recorded the expected scene and model for title and HUD. Visual inspection of `production-{1280x800,390x844}-{title,hud}.png` confirmed the loaded Pip and courtyard. The two development repeat taps arrived at 189.6 and 212.9 ms and retained all seven reds. Development and preview scenario durations summed to 235 and 250 seconds respectively. The separate opening check still exercises disabled Start before the game is ready.

The generic smoke script rejected its own Linux-only output path on Windows. The local run mapped its screenshot directory to the Windows workspace and retained its URL and baseline checks. Both sizes had content, no horizontal overflow, no page or console errors, and no reported baseline divergence. The one-second preview samples showed loading. Use the settled screenshots from the updated harness for visual inspection. The generic brand scan also looked in the Linux directory. `node scripts/brand-check.mjs --game --root .` passed against the tested checkout with zero warnings.

## Retry, rollback and build measurements

A separate software-rendered production-preview check timed out after Retry save. Its screenshot and summary are in `software-preview-retry-01`. On the next run, the old test needed W to move more than 0.35 along negative Z. The trace instead showed an 8.1-unit run west with only about 0.36 units of Z movement after Smart Follow turned. That condition could miss a real response. The earlier 20-minute wrapper timeout had no per-scenario summary, so its specific cause remains inconclusive.

The corrected check waits for a stationary grounded player, then requires a fresh run exceeding 0.35 units in the horizontal plane within the original four seconds. Coasting, jumping and changing area cannot qualify. The independent Retry click, Space, jump, failed storage and confirmed-save assertions remain. `software-preview-retry-03` passed this case on the same preview with the corrected harness. The software run covers this scenario only.

[The rollback check](../../scripts/m2-rollback.mjs) tested the actual save modules from M1 `8cca79b118b1c0a1efdb1ca89b26e189375fa1ee` and the scoped M2 source. The four contexts use different intercepted origins. Each began empty. `rollback-02/rollback.json` records the 8 → 11 upgrade, an independent eight-ID restore and an eleven-ID restore. The latter matched the on-disk backup byte for byte, retained its separate preferences on reload and rejected broken, future and unknown-ID backups. The old writer never received the M2 backup. Only generated records were used. This is a writer-level drill. Repeat the [full rollback procedure](m2-rollback-procedure.md) on the accepted candidate.

One local `profile-1797381587435` diagnostic matched the output of pair 03, at simulated 10 Mbps and 100 ms latency. It recorded 1,157,079 startup bytes including headers, no duplicate payloads reported, title at 2.13 s, illustrated art at 2.81 s and hub at 3.23 s. Its three Keep payloads used 393,762 transfer bytes against 491,074 raw. A separate `profile-1797383858774` run verified the pair 06 output and recorded 1,159,146 bytes on both starts with no browser errors or duplicate payloads reported. The two hub observations were 2.84 s and 2.02 s. These local samples cannot establish hardware performance, sustained frame rate or percentile compliance.

The final `profile-1797384506862/profile.json` matched the source and output of pair 07. Two local starts each transferred **1,159,150 bytes** with no duplicate payloads reported and no browser errors. The observed title times were 1.78 and 1.40 seconds. The corresponding hub times were 2.68 and 2.16 seconds. The first Meadow entry and return were 697 and 647 ms. P04 still owns reference-device timing.

| Startup item | Observed transfer bytes |
| --- | ---: |
| JavaScript | 365,114 |
| CSS | 8,774 |
| Basin, lawn and stonework | 393,762 |
| Study Pip | 206,282 |
| Hub music and foley | 115,889 |
| Font requests | 66,673 |
| Document and icon | 2,656 |

## Graphics and orders

The table compares all effects off with every available switch on at the same grounded spawn in `linked-studies-03`. The camera and ordinary progress were also compared at the west turn and gate. The comparison measures draw work in this view. It cannot establish frame time, phone support, or the cost of unseen effects such as Ember heat.

| Requested preset | Enabled at startup | Off → all available draw calls | Off → all available triangles |
| --- | ---: | ---: | ---: |
| Performance | 4 | 89 → 94 | 108,255 → 115,473 |
| Balanced | 12 | 86 → 91 | 108,111 → 116,945 |
| High | 14 | 86 → 94 | 108,111 → 121,439 |

At the same High spawn, the individual changes from the all-off view on the same build were as follows. A zero in this view says nothing about GPU time, audio or work specific to another location.

| Switch | Added calls | Added triangles | Follow-up |
| --- | ---: | ---: | --- |
| Horizon | 1 | 8,248 | Compare edge contrast from the roof and pads |
| Cloud shadow, haze, palette | 0 each | 0 each | Review the three shader changes individually |
| Shafts | 3 | 6 | Keep the comparison on High |
| Halos | 1 | 2 | Check the coin outline against the signs |
| Wind | 2 | 5,008 | Recheck with moving foliage and scarf |
| Wildlife | 0 | 0 | Check populated beds with several saved crests |
| Spring, reflections | 1 each | 64 each | Verify the dry corners in motion |
| Terrain | 1 | 4,960 | Check prints and edges in Meadow |
| Heat | 0 | 0 | Reassess over Ember lava on High |
| Glints, soundscape, introductions | 0 each | 0 each | Check each during pickups and course changes |

The second linked build’s `linked-views-01` holds five 640×360 cameras at spawn, west, Lookout, roof and a diagonal across the courtyard. Each has the all-off frame, six individual distance choices and their combination. The fixture forces flags even where a menu normally limits them. All five retained the same camera, visible Pip and the same simulation snapshot across toggles. The held roof view shows the wall fading close to Pip’s left side and a visible roof edge. Keep the moving approach in the acceptance review. The seven return projections used reduced motion. One pending crest yielded zero flowers. One saved crest yielded nine, and eleven yielded 72 flowers, ten inlays, three pennants and the frame. Switching back to one removed the frame and extra decoration. No M3 crown or constellations appeared.

Per-switch counts, individual enabled sets and matched images are in `linked-studies-03`. The earlier `preset-studies-01` recorded 119,055 → 132,035 triangles on High. The later combined view submitted 10,596 fewer triangles at that spawn. Keep the full off comparison and optional introductions. Evaluate distance detail, wind, water and footprints on the physical routes before selecting a final mix. Keep sunbeams and heat confined to High in the comparison. Leave optional postprocessing out. The recommendation is provisional.

[Order preparation](../../scripts/stage7-assets/runtime.mjs) generated `orders-04.json` with 20 authored, 16 reused and 14 procedural active orders. All 50 lack complete delivery evidence. The six holds and one removal stay out. The five bindings cover M06 sand from crown and skirt, the environment, the contact disc and landing effect, the shared musical motif, and wordmark, icons, fonts and markers. The shrub keeps its hedge source. The [runtime lookup](../../src/game/assets.ts) validates schema, approved IDs, dependencies, file types, size and digest. A bundled path needs an adapter. A load fault either fails or returns an explicit fallback. The module remains outside normal play until integration is authorized.

`fixtures-c.log` records 11 passing specimens and 95 required rejections. Of the negative cases 41 would pass a standards-only check. `inventory-d.log`, `asset-d.log` and `pack-d.log` cover the decisions, preparation and signed opening. A missing delivery is an expected negative test and leaves production open. The actual candidate must pass the production command below with verified orders, the production GLB and its receipt.

## Repeat locally

Use Node 22 and an isolated checkout without local environment files. Run the browser commands sequentially on a host with hardware WebGL for `--accelerated`. Omit that option for the separate software run. The runner refuses an occupied UI destination. The paired command builds fresh and selects distinct ports. Preserve the resulting pair record to identify the output for profiling.

```sh
npm ci
npm ci --prefix scripts/stage7-assets --ignore-scripts
npm run typecheck
npm run lint
npm test
npm run course:check
npm run freeze:graybox
npm run journeys:m2 -- --accelerated
npm run studies:m2 -- --accelerated
npm run camera:m2
npm run ui:m2 -- --accelerated
node --experimental-strip-types scripts/stage7-assets/runtime.mjs
node --experimental-strip-types scripts/m2-rollback.mjs
```

For a local reproduction, start from the recorded base in a separate checkout and copy only the files named in the desired snapshot’s `source-files.json`. Match each raw hash and both lockfiles. Run the checks there with a fresh evidence location. Keep original captures and disposable backups private. The rollback check requires the recorded M1 object in the local Git history. To reproduce a short transfer check after a successful pair, set `STARSTEP_QA_BUILD_RECORD` to its `pair.json` path and run `node scripts/skykeep/profile.mjs 2` against the same checkout and output.

After the verified orders arrive, generate an unused destination with `node --experimental-strip-types scripts/stage7-assets/runtime.mjs --out assets/manifest.json`. The command refuses outstanding evidence. Keep the production hero out of the empty fixture's renderer pins and verify the delivered GLB independently against its receipt. Run `npm run verify:m2:candidate -- --accelerated-ui` on the clean SHA. The older `npm run verify:m2` remains the study and Stage 6 check.

Physical work remains in P01–P06. The first owner decisions are the material and camera/control choices. O03–O05 cover illustrated review, new orders, integration and visual selection. O06–O07 cover M2 exit and formal M3 scope ratification. At the time of this run, D11–D18 were behind O07. The [December 16 override](../superpowers/plans/2026-12-15-m2-and-16-crest-m3.md#m3-development-o07-gate-overridden) permits study-Pip development before M2 exit; see the [later D13 study](m3-d13-grayboxes.md) for results. No release or deployment is authorized.
