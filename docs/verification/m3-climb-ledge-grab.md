# M3 · Pip wall climb and ledge grab

December 19, 2026 · PR #11 on `pip-wall-climb-ledge-grab`, based on `db63b5eaae6ccaae02101fc7df8285708ddb82c0`. [Approved design](../superpowers/specs/2026-12-19-pip-wall-climb-ledge-grab-design.md) · [Implementation plan](../superpowers/plans/2026-12-19-pip-wall-climb-ledge-grab.md) · [Signed M2 freeze](m2-graybox-freeze.md)

The M3 review context enables the two abilities. Skykeep's west lawn contains the catch block (solid 15, x −21.4 to −19.0, z 18.4 to 20.8, top 3.2) and the trellis (solid 16, x −22.5 to −19.5, z 2.6 to 5.0, top 6.4, climbable on its +z face). The 767-tick [practice route](../../src/game/m3-routes.ts) goes from the title through the catch, pull-up, climb, lowering and return to the lawn. It awards no crest and finishes at eight health.

## Final PR checks

After `a782e16`, the QA teardown and head-on squeeze regressions brought the suite to 1,234 passing tests. Three more tests cover the distance limit after release, long-jump launch supports and seams between climbable faces. **All 1,237 tests passed** on Node 22 (603 script, 59 library and 575 game).

- **QA teardown** now checks that the direct child exited before treating a missing process group as success. The [regression test](../../scripts/qa-port.test.mjs) uses a real listening socket and a non-detached child that ignores SIGTERM. The test has a 15-second timeout and cleans up on failure. With real timers, both detached and non-detached children stopped after the five-second grace period. In an isolated specimen run with a stubborn test server, SIGHUP, SIGINT and SIGTERM each released the server group and its port during startup and during browser capture.
- **Squeeze recovery** restores a clear pre-carry pose first. Otherwise Pip can move up to one body height (1.16 units) to the nearest clear face on his original side. If no exit qualifies, he returns to the checkpoint or course entrance with unchanged health. A [head-on carry](../../src/game/tests/simulation/ledge-grab.test.ts) moved Pip 0.821 units around a one-unit post and recovered him at the checkpoint against the 6- and 40-unit walls. The [post-release test](../../src/game/tests/simulation/climb-geometry.test.ts) accepts 1.16 and rejects 1.161 without a previous pose at x = 0, 10 and −10. A tolerance of 1e−9 keeps rounding at the limit from changing the result. No current course creates the head-on squeeze, so these checks use simulation fixtures.
- **Course validation** rejects climb markings on designated long-jump launch supports and side-by-side climb panels that form one flush wall. In a simulation with two three-unit panels, Pip stopped 0.32 units before the seam. With a single six-unit wall, the same input took him 2.1 units past the centre. Lowering and mastery behavior remain unchanged. On Ring Isles a grab and pull-up after qualifying preserved the crest attempt, while falling and respawning cleared it.

Typecheck and lint passed with the existing `validateRecording` warning. The ordinary catalog and both treatments of Ring and Ember had no findings. The signed freeze, 14 legal replays, 12 M3 baseline traces and three saved browser replays passed. The asset check and Stage 7 inventory gate passed with `climb.ts` added to the playable inventory and drift test. Signed pins remain unchanged.

The ordinary, Ring graybox and Ring illustrated production builds passed desktop and portrait smoke checks with clean consoles and no overflow. The graybox comparison used the original graybox dev baseline. The illustrated comparison used a fresh dev run. In the illustrated build, keyboard input caught the stone block, the hang held through a resize to 390 × 844, and releasing returned Pip to the lawn at eight health. The [committed touch journeys](#reviewable-browser-evidence) remain the touch evidence. This pass did not repeat multitouch input or test physical devices.

## Code and compatibility checks

The tables below record the initial implementation and earlier review passes.

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed with the existing unused-import warning for `validateRecording` in `campaign.test.ts` |
| `npm run test` | Passed. 602 script tests, 59 library tests and 558 game tests (502 original plus 56 new). |
| `npm run build` with Ring graybox flags | Passed |
| `npm run build` with Ring illustrated flags | Passed |
| `npm run build` with ordinary settings | Passed |
| `git diff --exit-code 61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961 -- src/game/{alpha-route,roof-route,meadow-route,ring-route,ember-route,m2-routes}.ts` | Passed. All signed route sources match. |
| `npm run course:check` | Passed. No findings. |
| `npm run freeze:graybox` | Passed. Four courses, 14 legal replays, unchanged freeze and routes. |
| `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/graybox-freeze.test.ts src/game/m2-replay.test.ts src/game/camera-campaign.test.ts src/game/tests/runtime/replay.test.ts src/game/tests/runtime/replay-recording.test.ts` | 67 passed, including the pinned capture digest. |
| `git status --short docs/verification/m2-graybox-freeze.json` | Empty |
| `validateCatalog(buildReviewContext(stage, "graybox"))` for Ring and Ember | No findings for either stage |

The first full script-suite run detected drift in the current reviewed-playable inventory. A detached checkout of `db63b5e` passed 602/602 script tests. The renderer selects the complete playable candidate by its hash, so changing the renderer and related inputs requires updating `scripts/stage7-assets/playable-art.json` as described in `scripts/audio/README.md`. The changed current file hashes and the new lattice module were reconciled. Historical signed pins and the graybox freeze retain their original values. The full script suite then passed.

The only two pre-existing game test expectations edited are the lesson count (10 to 13) and the M3 Skykeep solids assertion (17 solids, with M2's original 15 in order). The M2 game expectations and signed artifacts all pass.

| Content fingerprint | Before | Verified |
| --- | --- | --- |
| M2 legacy camera | `2d720900` | `2d720900` |
| M2 held-direction camera | `8b36028d` | `8b36028d` |
| Ring graybox | `0811c974` | `33837602` |
| Ember graybox | `00c9167e` | `0efe757d` |

All twelve [baseline M3 routes](../../src/game/tests/simulation/m3-baseline.test.ts) retain their exact total ticks, last award ticks and position/action digests. The wall-kick comparisons cover the signed Skykeep drill and early, on-time and late timings at Skykeep, Ember's practice pair and the Twin Chimneys. A practice-corner recording verifies with all four attached actions. Altering its climb tuning invalidates the recording. Both a Timber Trail grab and a Ring mastery landing grab leave mastery locked.

Additional regression probes cover an explicit crouched Jump taking precedence over lowering, a narrow marked face, a partial shelf blocking a descent, immediate grip removal on damage, HUD visibility and suppression after the third catch, and Pip's hand reach and standing rig reset. A complete practice route driven through the standard gamepad's polled axes and button bindings also passes.

## Final movement tuning

`CLIMB_TUNE` is separate from the signed movement and contact tuning. Values are in world units and seconds.

| Name | Value | Name | Value |
| --- | ---: | --- | ---: |
| grabMaxRise | 1.65 | hangFeet | 1.4 |
| grabMinDrop | 0.6 | hangHoldSeconds | 0.18 |
| mantleSeconds | 0.24 | mantleRise | 0.6 |
| standInset | 0.05 | regripSeconds | 0.22 |
| climbUp | 3 | climbDown | 3.6 |
| climbSide | 2.4 | pushThreshold | 0.6 |
| axisDeadband | 0.35 | lowerReach | 0.6 |
| minClimbHeight | 2.4 | minClimbDepth | 0.7 |

The illustration uses a golden procedural lattice, ordinary Skykeep stone and painted wood. Climb steps use actual movement and the wall material. The craft rig extends its reach and lifts the sculpt through the lip pose so the hands meet the visible ledge. The fixed-step collider continues to use the approved hang height.

## Browser evidence

The full capture directories `screenshots/pip-climb/`, `screenshots/pip-climb-review/` and `screenshots/pip-climb-review-2/` are retained locally under the repository's screenshot ignore rule. Reviewers can inspect a [tracked set of current screenshots and journey records](#reviewable-browser-evidence) directly from this pull request.

Both Ring review treatments rendered and completed the practice corner from the title using ordinary inputs at 1280 × 800 and 390 × 844. Desktop runs used key presses and the chase camera. With a forward approach, A steered left and D steered right. Portrait runs used an emulated iPhone 12 (390 × 844 CSS pixels, DPR 3), with simultaneous stick and action-button touch contacts.

Each journey caught the stone lip, pulled onto the block, took the trellis, pulled onto its top, lowered off the south edge, climbed down and returned to the lawn. All ended at eight health with zero crests. The landing indicator remained on the surface below Pip during the hang. The illustrated stone and wood match Skykeep's materials, the golden lattice is visible from the chase camera, and no scenery intersects either practice piece in the captured views. All three lessons fit within the portrait viewport. The hang buttons showed `letGo` and `pullUp`, and the climb buttons showed `letGo` and `kick`. The browser error lists were empty and Web Audio was running.

| Treatment and viewport | Catch and pull-up | Trellis climb and return | Journey record |
| --- | --- | --- | --- |
| Graybox desktop | [Approach](../../screenshots/pip-climb/graybox-desktop-approach.png) · [Hang](../../screenshots/pip-climb/graybox-desktop-hang.png) · [Pull-up](../../screenshots/pip-climb/graybox-desktop-block-mantle.png) · [Block top](../../screenshots/pip-climb/graybox-desktop-block-top.png) | [Climb](../../screenshots/pip-climb/graybox-desktop-climb.png) · [Trellis pull-up](../../screenshots/pip-climb/graybox-desktop-trellis-mantle.png) · [Top](../../screenshots/pip-climb/graybox-desktop-trellis-top.png) · [Lower](../../screenshots/pip-climb/graybox-desktop-lower.png) · [Descent](../../screenshots/pip-climb/graybox-desktop-descent.png) · [Lawn](../../screenshots/pip-climb/graybox-desktop-ground.png) | [JSON](../../screenshots/pip-climb/graybox-desktop-journey.json) |
| Graybox touch | [Approach](../../screenshots/pip-climb/graybox-touch-approach.png) · [Hang](../../screenshots/pip-climb/graybox-touch-hang.png) · [Pull-up](../../screenshots/pip-climb/graybox-touch-block-mantle.png) · [Block top](../../screenshots/pip-climb/graybox-touch-block-top.png) | [Climb](../../screenshots/pip-climb/graybox-touch-climb.png) · [Trellis pull-up](../../screenshots/pip-climb/graybox-touch-trellis-mantle.png) · [Top](../../screenshots/pip-climb/graybox-touch-trellis-top.png) · [Lower](../../screenshots/pip-climb/graybox-touch-lower.png) · [Descent](../../screenshots/pip-climb/graybox-touch-descent.png) · [Lawn](../../screenshots/pip-climb/graybox-touch-ground.png) | [JSON](../../screenshots/pip-climb/graybox-touch-journey.json) |
| Illustrated desktop | [Approach](../../screenshots/pip-climb/illustrated-desktop-approach.png) · [Hang](../../screenshots/pip-climb/illustrated-desktop-hang.png) · [Pull-up](../../screenshots/pip-climb/illustrated-desktop-block-mantle.png) · [Block top](../../screenshots/pip-climb/illustrated-desktop-block-top.png) | [Climb](../../screenshots/pip-climb/illustrated-desktop-climb.png) · [Trellis pull-up](../../screenshots/pip-climb/illustrated-desktop-trellis-mantle.png) · [Top](../../screenshots/pip-climb/illustrated-desktop-trellis-top.png) · [Lower](../../screenshots/pip-climb/illustrated-desktop-lower.png) · [Descent](../../screenshots/pip-climb/illustrated-desktop-descent.png) · [Lawn](../../screenshots/pip-climb/illustrated-desktop-ground.png) | [JSON](../../screenshots/pip-climb/illustrated-desktop-journey.json) |
| Illustrated touch | [Approach](../../screenshots/pip-climb/illustrated-touch-approach.png) · [Hang](../../screenshots/pip-climb/illustrated-touch-hang.png) · [Pull-up](../../screenshots/pip-climb/illustrated-touch-block-mantle.png) · [Block top](../../screenshots/pip-climb/illustrated-touch-block-top.png) | [Climb](../../screenshots/pip-climb/illustrated-touch-climb.png) · [Trellis pull-up](../../screenshots/pip-climb/illustrated-touch-trellis-mantle.png) · [Top](../../screenshots/pip-climb/illustrated-touch-trellis-top.png) · [Lower](../../screenshots/pip-climb/illustrated-touch-lower.png) · [Descent](../../screenshots/pip-climb/illustrated-touch-descent.png) · [Lawn](../../screenshots/pip-climb/illustrated-touch-ground.png) | [JSON](../../screenshots/pip-climb/illustrated-touch-journey.json) |

### Build smoke and playable output

For each review treatment, the dev server, build and built-output preview used `VITE_STARSTEP_REVIEW_STAGE=ring` and `VITE_STARSTEP_REVIEW_ART=graybox` or `illustrated`. The dev smoke ran against the live review server. After `npm run build` and `npm run preview:restart`, `node scripts/browser-smoke.mjs` ran against the built output with the corresponding dev JSON passed as `--baseline`. The ordinary build and preview ran with both review variables unset, followed by the standalone smoke. Each smoke ran both viewport sizes. All five pass with HTTP 200, visible title content, a canvas, no horizontal overflow, no browser errors and empty brand and auth warning lists. Both review comparisons report `divergesFromBaseline: false`.

| Build | Desktop smoke | Mobile smoke | Verdict |
| --- | --- | --- | --- |
| Ring graybox dev | [Image](../../screenshots/pip-climb/graybox-dev.png) | [Image](../../screenshots/pip-climb/graybox-dev-mobile.png) | [JSON](../../screenshots/pip-climb/graybox-dev.json) |
| Ring graybox built | [Image](../../screenshots/pip-climb/graybox-built.png) | [Image](../../screenshots/pip-climb/graybox-built-mobile.png) | [JSON](../../screenshots/pip-climb/graybox-built.json) |
| Ring illustrated dev | [Image](../../screenshots/pip-climb/illustrated-dev.png) | [Image](../../screenshots/pip-climb/illustrated-dev-mobile.png) | [JSON](../../screenshots/pip-climb/illustrated-dev.json) |
| Ring illustrated built | [Image](../../screenshots/pip-climb/illustrated-built.png) | [Image](../../screenshots/pip-climb/illustrated-built-mobile.png) | [JSON](../../screenshots/pip-climb/illustrated-built.json) |
| Ordinary M2 built | [Image](../../screenshots/pip-climb/m2-built.png) | [Image](../../screenshots/pip-climb/m2-built-mobile.png) | [JSON](../../screenshots/pip-climb/m2-built.json) |

Some of the fixed-time smoke captures show the title during asset loading. The interactive journeys waited for the craft model and active controls. The built reviews were additionally played from the title with read-only production probes, keyboard movement, a change to portrait layout and a touch Jump to pull up. Both reached the lawn again after the trellis descent with clean browser errors. An illustrated browser automation wait timed out during the climb while two software-rendered sessions were active. The same game state was resumed with short polling after closing the other session, completing the descent successfully.

| Built review | Loaded title | Hang and glyphs | Climb, top and return | Journey record |
| --- | --- | --- | --- | --- |
| Graybox | [Ready](../../screenshots/pip-climb/graybox-built-ready.png) | [Desktop](../../screenshots/pip-climb/graybox-built-hang.png) · [Portrait](../../screenshots/pip-climb/graybox-built-hang-touch.png) | [Climb](../../screenshots/pip-climb/graybox-built-climb-touch.png) · [Top](../../screenshots/pip-climb/graybox-built-trellis-top-touch.png) · [Lawn](../../screenshots/pip-climb/graybox-built-ground-touch.png) | [JSON](../../screenshots/pip-climb/graybox-built-journey.json) |
| Illustrated | [Ready](../../screenshots/pip-climb/illustrated-built-ready.png) | [Desktop](../../screenshots/pip-climb/illustrated-built-hang.png) · [Portrait](../../screenshots/pip-climb/illustrated-built-hang-touch.png) | [Climb](../../screenshots/pip-climb/illustrated-built-climb-touch.png) · [Top](../../screenshots/pip-climb/illustrated-built-trellis-top-touch.png) · [Lawn](../../screenshots/pip-climb/illustrated-built-ground-touch.png) | [JSON](../../screenshots/pip-climb/illustrated-built-journey.json) |

The ordinary built game reached the same west lawn through the Start button and movement keys. Its canvas carried no M3 review metadata. The practice pieces are absent from the ordinary context, and jumping across the catch block's location produced only `idle`, `jump` and `run` actions. Pip stayed at eight health. At 390 × 844 the buttons retained `attack` and `jump`, with no climb lesson or new glyph. [Loaded title](../../screenshots/pip-climb/m2-built-ready.png) · [West lawn](../../screenshots/pip-climb/m2-built-west-lawn.png) · [After jump](../../screenshots/pip-climb/m2-built-west-jump.png) · [Portrait](../../screenshots/pip-climb/m2-built-west-touch.png) · [Journey record](../../screenshots/pip-climb/m2-built-journey.json).

The physical-device and physical-controller passes, listening to the sound mix on speakers, and manually replaying every scenario in the design's “Try it as Pip” checklist were not run. Automated fixed-step tests exercise those mechanics, including the standard gamepad polling path. Browser coverage here is the Ring practice-corner journey in both treatments and ordinary M2 entry.

## Known consequences

The following consequences were accepted in the [approved design](../superpowers/specs/2026-12-19-pip-wall-climb-ledge-grab-design.md#known-consequences). The reach figures below are the design's measurements and estimates. The full enlarged jump envelope was not remeasured for this task.

- Within 0.6 units of a marked top edge, Crouch and outward movement start lowering unless Jump is already buffered or pressed on the same tick. Keep long-jump launches off these supports until the lowering gesture is revisited.
- Kicking off a climbable wall and taking hold of it again is faster than climbing. Accepted for this version.
- On an ordinary ledge, a late kick changes. Once Pip has caught the edge, Jump pulls him up, where today the same press kicks him away from it. An early press, or pushing away with Jump, still kicks. Wall-kick chains and practice walls are not affected.
- A near miss after a wall kick is not caught. In Ember's north shaft about 30 of 370 failing kick timings would have been caught at the top. Pip can still kick again, as today.
- A running jump from the ground now catches Skykeep's top crate, skipping the two lower ones.
- The content fingerprint and replay state shape of every M3 review context change. Records that quote the old M3 fingerprints describe the earlier content.
- With the grab, measured reach grows: a level long jump from 5.52 to about 5.92, a level held jump from 4.71 to about 4.93, and the highest ledge from a running jump from 2.92 to about 3.42. The other jumps gain the same 0.5 of height: a double jump reaches about 4.32 above its takeoff, a backflip 5.02 and a triple jump 5.46. Any M3 gap meant to need a long jump should be checked against the larger numbers.

## PR #11 review follow-up

December 19, 2026 · Verified the two review corrections on the working tree based on `987dc9f25a263c67215b55ab1a4ebe952b263a78`.

- Grounded climb attachment now separates a shallow overlap with Pip's existing support using `CONTACT_TUNE.separation`. The attached pose itself clears the floor on the following tick. The grip remains within the face bounds, and the ordinary fit test still checks every collider. The added regression covers the Meadow heights 1.05 and 3.9 and the Ember height 7.8, including resting, climbing and descending to the raised slab.
- An unconsumed Jump now defers both attachments to the existing wall-kick path. The regression compares action, position, velocity and grip on every tick through the kick for presses zero to five ticks before contact. A separate test confirms that an expired press still allows a climb. The original takeoff and post-contact Jump cases continue to pass.

The three supplied review probes were run before and after the fixes. The 51 sampled floor-height cases and all 37 distinct static top heights in the current Ring and Ember review catalogs now attach successfully. Before the fix, 21 of the sampled cases and three catalog heights failed. The buffered-kick probe now matches the unmarked wall for each of its early press timings. The late presses retain the climb followed by a wall kick.

| Follow-up command | Result |
| --- | --- |
| `npm run test` | Passed. 602 script, 59 library and 561 game tests. All 558 tests from the original PR pass, along with three new regression tests. |
| `npm run typecheck` and `npm run lint` | Passed. One existing unused-import lint warning. |
| `npm run course:check`, with ordinary settings and both graybox review stages | Passed. No findings. |
| `npm run freeze:graybox` | Passed. Four courses and 14 legal replays, unchanged freeze and route sources. |
| `npm run asset:check` and `node scripts/stage7-assets/inventory.mjs --gate` | Passed. The current playable-art hash for `sim.ts` was refreshed. |

All four content fingerprints above match their values in the initial PR. The twelve M3 baseline route traces and signed M2 replay and capture gates pass. The full script suite passed on this run, including the intermittent process-tree test reported in review.

All three production builds passed again. The [illustrated dev smoke](../../screenshots/pip-climb-review/illustrated-dev.json) and [illustrated built smoke](../../screenshots/pip-climb-review/illustrated-built.json) passed at 1280 × 800 and 390 × 844. The [graybox built smoke](../../screenshots/pip-climb-review/graybox-built.json) matched the initial PR's graybox dev baseline, and the [ordinary built smoke](../../screenshots/pip-climb-review/m2-built.json) passed independently. All have clean consoles and no horizontal overflow.

The illustrated production game was played from the title through the catch block and trellis with keyboard inputs, portrait emulation and a touch Jump to pull up. After standing on the block, Pip ran toward the trellis, jumped, released Jump and pressed it again in the air at z 5.726, about 0.405 ahead of the wall's standing contact position. The read-only trace observed `jump` followed directly by `wall` on solid 16, with outward velocity, within six simulation ticks of the press. Pip landed, returned to the trellis, climbed, pulled up, lowered and descended to the lawn at eight health with zero crests. The browser error list was empty, and the portrait glyphs and lessons were visible.

[Desktop hang](../../screenshots/pip-climb-review/illustrated-built-hang.png) · [Portrait hang](../../screenshots/pip-climb-review/illustrated-built-hang-touch.png) · [Climb](../../screenshots/pip-climb-review/illustrated-built-climb-touch.png) · [Top](../../screenshots/pip-climb-review/illustrated-built-trellis-top-touch.png) · [Lawn](../../screenshots/pip-climb-review/illustrated-built-ground-touch.png) · [Journey record, including the early press and kick snapshots](../../screenshots/pip-climb-review/illustrated-built-journey.json).

The raised-floor correction was exercised with fixed-step fixtures because the current practice trellis stands at height zero. The follow-up repeats the illustrated interactive journey and the three built-output smoke checks. The original graybox and ordinary interactive journeys remain recorded above. Physical hardware and listening checks remain open.

## Second PR #11 review follow-up

December 19, 2026 · Local verification on the review-fix working tree based on `05f558c68b0e1ae533477cee32d0f5b63e7f76dd`.

- **Squeeze recovery.** A carried grip restores the previous clear pose when possible. Otherwise the geometry helper finds the nearest clear separation along an axis, respecting the original side of each obstruction where known. Pull-up and lowering steps verify each proposed pose before applying it. When a moving obstacle continues to squeeze Pip following release, ordinary movement starts from a clear pose and the regrip window restarts. A fully trapped pose uses existing checkpoint recovery. The regressions cover the original six-second carrier, the three-second carrier that previously snapped through a pillar, a moving obstacle entering the pull-up, continued motion, and a squeeze that reaches a raised floor at 1.05. The latter caught a shallow support-rounding overlap during verification, so recovery now shares the grounded support separation used by attachment.
- **Contact lifetime and cooldown.** A non-kick grip exit clears the wall contact and buffered press. Normal standing arrivals rearm the ordinary grounded wall rules. A second Jump immediately after a pull-up or climb landing stays an ordinary airborne jump, and Jump just after letting go needs a fresh wall contact. All M3 wall kicks now start the existing 0.22 s regrip timer. The fixture with opposing unmarked and marked walls proves contact occurs during cooldown and attachment only becomes legal after it expires. M2 never enters these movement branches.
- **Ordered input and landing.** Attached kicks run the shared press/release handler. A same-tick tap cuts the kick's rising speed as an ordinary tap does. Gravity and movement still resume on the following tick, as planned for attached kicks. On the final pull-up tick, the standing centre identifies the highest actual supporting collider, including an adjacent one. If that support has moved away, Pip releases without a standing arrival.
- **Validation and damage coverage.** Minimum exposed height and thickness use the existing `close()` numeric tolerance. Exact decimal-coordinate minima pass and surfaces 0.001 below each minimum fail. The damage test now establishes a real hang with lava disabled, enables lava and checks immediate release, health and the cleared wall window.
- **QA process-tree teardown.** `stopProcessTree` now waits for the whole process group to exit after signaling, closing the race where a parent exited before its child released the QA port. The intermittent process-tree test passed 20 consecutive runs.

The reviewed failures reproduced before the corrections. All focused checks then passed, including the opposing-blocker geometry case and the raised-floor continued-squeeze regression. The [climb geometry](../../src/game/tests/simulation/climb-geometry.test.ts), [ledge grab](../../src/game/tests/simulation/ledge-grab.test.ts), [pull-up](../../src/game/tests/simulation/ledge-pull-up.test.ts), [wall climb](../../src/game/tests/simulation/wall-climb.test.ts) and [validation](../../src/game/tests/simulation/course-validation.test.ts) tests retain the review regressions.

| Follow-up command | Result |
| --- | --- |
| `npm run test` | Passed. 602 script, 59 library and 571 game tests (1,232 total). The earlier script-suite inventory path mismatch was resolved by retaining its existing reviewed runtime set and refreshing the changed `sim.ts` and `course-validation.ts` hashes. |
| `npm run typecheck` and `npm run lint` | Passed. One existing unused-import lint warning. |
| `npm run course:check`, including Ring and Ember graybox review contexts | Passed. No findings. |
| `npm run freeze:graybox` | Passed. Four courses, 14 legal replays, unchanged freeze and signed route sources. |
| `npm run asset:check` and `node scripts/stage7-assets/inventory.mjs --gate` | Passed. |
| `npm run build` with Ring graybox and Ring illustrated flags | Passed. |
| `node --test scripts/qa-port.test.mjs` | Passed 20 consecutive runs after the teardown race was fixed. |

The Ring illustrated review passed dev and built-output smoke at 1280 × 800 and 390 × 844, with clean consoles, no horizontal overflow and no divergence from the dev baseline. The built illustrated game was played from the title through the catch, pull-up, an early buffered wall kick at the trellis, the climb, top, lowering and return on desktop and touch. The dev illustrated touch journey repeated the full practice corner at 390 × 844. Every journey finished at eight health with zero crests and empty browser error lists.

[Illustrated dev smoke](../../screenshots/pip-climb-review-2/illustrated-dev.json) · [Illustrated built smoke](../../screenshots/pip-climb-review-2/illustrated-built.json) · [Ready](../../screenshots/pip-climb-review-2/illustrated-built-ready.jpg) · [Desktop hang](../../screenshots/pip-climb-review-2/illustrated-built-hang.jpg) · [Portrait hang](../../screenshots/pip-climb-review-2/illustrated-built-hang-touch.jpg) · [Early kick](../../screenshots/pip-climb-review-2/illustrated-built-trellis-kick-touch.jpg) · [Desktop climb and return](../../screenshots/pip-climb-review-2/illustrated-built-climb-desktop.jpg) · [Climb](../../screenshots/pip-climb-review-2/illustrated-built-climb-touch.jpg) · [Trellis top](../../screenshots/pip-climb-review-2/illustrated-built-trellis-top-touch.jpg) · [Lawn](../../screenshots/pip-climb-review-2/illustrated-built-ground-touch.jpg) · [Built journey record](../../screenshots/pip-climb-review-2/illustrated-built-journey.json) · [Portrait touch journey record](../../screenshots/pip-climb-review-2/illustrated-touch-journey.json).

All original and first-review tests pass. All twelve existing M3 position/action traces retain their baseline ticks and digests, and the practice corner continues to pass with ordinary keyboard and standard gamepad inputs. The signed M2 content fingerprints and pinned capture digest remain unchanged.

### Reviewable browser evidence

The selected screenshots and journey JSON files are committed under [evidence/m3-climb-ledge-grab](evidence/m3-climb-ledge-grab/). The illustrated captures use the second-review runtime committed in `3365311`. The graybox and ordinary builds were repeated on `0c027db`. The journey records retain the original capture paths, and the selected images below are exact copies from those captures.

| Treatment | Desktop hang and climb | Portrait hang and climb | Journey record |
| --- | --- | --- | --- |
| Ring illustrated | [Hang](evidence/m3-climb-ledge-grab/illustrated-built-hang.jpg) · [Climb](evidence/m3-climb-ledge-grab/illustrated-built-climb-desktop.jpg) | [Hang](evidence/m3-climb-ledge-grab/illustrated-touch-hang.jpg) · [Climb](evidence/m3-climb-ledge-grab/illustrated-touch-climb.jpg) | [Built keyboard/touch journey](evidence/m3-climb-ledge-grab/illustrated-built-journey.json) · [Multitouch journey](evidence/m3-climb-ledge-grab/illustrated-touch-journey.json) |
| Ring graybox | [Hang](evidence/m3-climb-ledge-grab/graybox-built-hang.jpg) · [Climb](evidence/m3-climb-ledge-grab/graybox-built-climb-desktop.jpg) | [Hang](evidence/m3-climb-ledge-grab/graybox-built-hang-touch.jpg) · [Climb](evidence/m3-climb-ledge-grab/graybox-built-climb-touch.jpg) | [Built keyboard/touch journey](evidence/m3-climb-ledge-grab/graybox-built-journey.json) |

The illustrated touch journey shows the [trellis top and lowering lesson](evidence/m3-climb-ledge-grab/illustrated-touch-trellis-top.jpg), [simultaneous Dive and stick inputs during lowering](evidence/m3-climb-ledge-grab/illustrated-touch-lower.jpg), [descent](evidence/m3-climb-ledge-grab/illustrated-touch-descent.jpg) and [return to the lawn](evidence/m3-climb-ledge-grab/illustrated-touch-ground.jpg). The built journey captures the [early wall kick](evidence/m3-climb-ledge-grab/illustrated-built-trellis-kick-touch.jpg) and records the airborne press and resulting `wall` action in its JSON.

The graybox portrait run used keyboard movement and a touch Jump to pull up, so its hang lesson reflects the last-used keyboard. The [trellis top](evidence/m3-climb-ledge-grab/graybox-built-trellis-top-touch.jpg) and [return to the lawn](evidence/m3-climb-ledge-grab/graybox-built-ground-touch.jpg) are recorded in the same journey. Both built journeys also returned to the desktop layout and climbed back down to the lawn with ordinary keyboard controls.

The ordinary production journey reached the [empty west lawn](evidence/m3-climb-ledge-grab/m2-built-west-lawn.jpg), jumped across the [practice block's location](evidence/m3-climb-ledge-grab/m2-built-west-jump.jpg), and showed the original [portrait glyphs](evidence/m3-climb-ledge-grab/m2-built-west-touch.jpg). Its [journey JSON](evidence/m3-climb-ledge-grab/m2-built-journey.json) records no review metadata, eight health and an empty browser error list. The ordinary build retains the signed course layout and movement.

| Build | Desktop and portrait smoke verdict |
| --- | --- |
| Illustrated dev | [JSON](evidence/m3-climb-ledge-grab/illustrated-dev.json) |
| Illustrated built | [JSON](evidence/m3-climb-ledge-grab/illustrated-built.json) |
| Graybox built | [JSON](evidence/m3-climb-ledge-grab/graybox-built.json) |
| Ordinary M2 built | [JSON](evidence/m3-climb-ledge-grab/m2-built.json) |

The smoke verdicts record successful renders at 1280 × 800 and 390 × 844, empty browser error lists and no horizontal overflow. Both review comparisons passed. The current head's full test suite also passed again on an isolated rerun. Its first concurrent invocation hit a timeout in the existing desktop-soak music-readiness test.
