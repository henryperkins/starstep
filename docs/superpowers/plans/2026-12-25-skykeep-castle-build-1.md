# Skykeep castle · Build 1

**Accepted by Henry on 26 December 2026.** The accepted local revision is `a3b084a394fcc1ec3c6becd752747534c81545fa`, tagged `skykeep-build-1-accepted-20261226` on `skykeep-castle`. It includes the work from `art-workflow`, the approved wider return walk and four extra units on wall 30 at the south edge. Wall 94 remains a barrier. Both hall closures remain in the 79 pieces. The [design](../specs/2026-12-24-skykeep-castle-design.md#limits) governs layout and gameplay.

## Accepted checkpoint · 26 December 2026

Henry authorized Courier School starting with visual preproduction only. [His decision](../../preproduction/stage7/owner-decisions.md#skykeep-castle-and-courier-school) requires explicit approval of the complete visual package before Build 2B. His computer and phone playtests govern acceptance of the finished Build 2. The [Build 2A review](2026-12-26-skykeep-courier-school-preproduction.md) records the first proposals and the [nine Garden Post selections](../specs/2026-12-24-skykeep-castle/courier-school/garden-post/README.md). Henry subsequently approved the complete package and authorized Build 2B.

The earlier integration and polish results below belong to their recorded revisions. The later local report `Skykeep-Star-Chart-2026-12-26/Return-check-a3b084a/Returns.md` records the optimized revision on the GTX 1070. The first and warmed pause returns took 100.026 and 83.336 ms. The first and warmed portal returns took 116.653 and 83.304 ms. Keep the four displayed gaps separate, each under 150 ms.

Carry the first-descent hitch (about 583 ms), south-edge follow-on losses, cuts at arch 33 and the gatehouse, close framing beneath the belfry, narrow HUD and reduced-motion sky observations into route testing. Owner acceptance supplies no new physical phone measurement or release certification.

## Current development

Use [project instructions](../../../AGENTS.project.md) and the [command guide](../../../scripts/README.md) from the integrated worktree. Main’s `6b24909` and `f6fea39` supersede the former multi-build workflow.

- Henry’s December 26 update permits additional artwork downloads within Skykeep’s 1,000,000-byte opening allowance. Check unique bytes with `node scripts/skykeep/pack.mjs --check`. Keep the [whole startup, course and hardware limits](../../verification/README.md#physical-hardware-and-budgets), including returns under 150 ms.
- Run `npm run qa:quick` during edits. Add focused checks for the affected routes and systems. Reuse matching results after localized fixes.
- Run `npm run qa:standard` once at normal completion. It includes course checks, legal replays, saves, technical assets, renderer, build and paired desktop/mobile smoke. `verify:m3` selects the same technical plan. Inspect the paired screenshots and keep failures visible.
- Use only the integrated illustrated game, production Pip and Save V2. Keep one verified, isolated candidate for measurements. Use disposable profiles and synthetic progress. Retain hardware, diagnostic and owner observations separately.
- Only an explicit certification request authorizes `npm run verify:release`. Leave campaign freeze, O09, historical implementation hashes and formal artwork approvals to the [release process](../../verification/README.md#release-only). Preserve the records. Merging into main, pushing and deploying require separate authorization.

## Build 1 visual pass

After the [first visual pass](2026-12-26-skykeep-visual-pass.md), Henry authorized the [final artistic polish](2026-12-26-skykeep-artistic-polish.md). That record covers the current framing, both timing runs and his decision to revert skyline reuse. The checkpoints below preserve earlier results and the decisions still open at each date.

Henry chose [B · Star chart and yard version 3](../../preproduction/skykeep-opening/star-chart.md) on `art-workflow`. Both are in the accepted checkpoint. These surface treatments leave the approved pieces and return lanes in place.

## Integrated checkpoint · 2026-12-26 UTC

Tested local merge `df1873c1eb55b6c9ff475ba72d00a2ee9c2b8b0a`. The recovery branch `checkpoint/skykeep-before-m3-dac8587` points to its first parent. The second parent is main at `f6fea39`. Only the Keep binding adds the castle. Its 79 pieces include the original 17 in order and two closures. The approved walk, deeper wall 30, wall 94 barrier and three layout checks below remain intact.

### Return-time limit

**Stopped and notified Henry.** All four displayed returns exceeded the [under-150 ms limit](../specs/2026-12-24-skykeep-castle-design.md#limits). This was the stopping point before the visual pass.

| Meadow to Skykeep | Between render submissions | Gap between displayed frames, at least |
| --- | ---: | ---: |
| Pause menu, first | 176.6 ms | 266.6 ms |
| Pause menu, warmed | 131.2 ms | 199.9 ms |
| Portal, first | 174.9 ms | 233.3 ms |
| Portal, warmed | 139.8 ms | 216.6 ms |

Foreground Chrome 159.0.8154.113, Windows, GTX 1070, 1280×800 at DPR 1, Balanced, Smart Follow, normal motion and illustrated defaults. A clean, remote-free build had output digest `54e77a71fe725a9adeb8242e298d4b1deb822e36d88b114918a16e5231e22002`. Loaded entries, stamp, five courses, 16 IDs, Pip bytes and Save V2 matched. Each route used its own fresh profile with only `meadow-summit` saved. Second visits used the same session. Real inputs reached the Meadow gate and the summit portal.

Native Chrome `Display::FrameDisplayed` events around the first rendered `keep:play` frame agreed with the compositor’s presentation records. They bound the visible stall. Tracing may affect timing and cannot identify individual pixels or establish the cause. Adjacent animation timestamps missed the stall. Outside the traces, all four courtyard walks and two east-yard runs had 16.8 ms p95 against 20 ms. The two first walks still had individual intervals of 366.6 and 333.3 ms. Physical phone p95 against 40 ms is open.

### Technical and gameplay evidence

- Quick exposed three tests assuming empty space where the yard and south strip now stand. Moved edge assertions to real edges and added continuous lawn-to-jetty coverage. The four focused cases passed. Standard passed once on the clean merge, including typecheck, lint, 1,010 game, 59 library, 474 script and three asset tests, Pip and 12 other models, build and paired smoke. Inspected desktop and phone captures. The 14,868-tick clear, four journeys and save readback remain covered. No release certification ran.
- Real keyboard input verified forward left and right and manual look. Gate travel, pause return, earning and reloading the courtyard crest, touch jump and rotation passed. Touch and narrow screens were simulated.
- **South edge.** In the prior 14,976 departures from 31, deeper wall 30 caught all 28 immediate slides and left 172 later losses. In selected trials from valid starts, the first landing was safe. A further jump from 30, 36 or 88 can still overshoot. Running off 36 or 90 and diving can also lose two hearts even when releasing forward on touchdown. Two slides on 30 landed at z 33.00 and 33.41, one on 94 at z 30.05. First damage occurred at ticks 126, 129 and 142 in Smart, Free and reduced motion. The selected trials cannot estimate the overall loss rate.
- **Camera.** Across 25,731 targeted simulation frames, full collision checks found no hidden Pip, near-plane clip or damage. Returning under 33 after a northwest long jump and dive gave a 3.53-unit portrait cut as Pip moved 0.108. Eight of nine straight intermediate views intersected the arch. Gatehouse cuts reached 1.64 in this sample. The portrait belfry view closed to 1.76. Keep the west-roof HUD overlap and the flag under the 320-pixel counter for review.
- **Illustration.** Seven matching ground views covered delayed art, handoff and return. The finished lawn and turf shared a map. All six roofs faded separately. Standard preserved the original tuft transforms. A Balanced south view drew turf in one call with 1,752 triangles, castle decoration in one with 9,892 plus a 582-triangle shadow pass, and 454 grass instances in one with 3,632. These component counts leave the historical draw-budget concern open. All three presets passed haze switching and returns with both motion settings.
- **Ending.** The development position hook placed Pip on the summit with 14 synthetic crests. The game awarded and saved the finale. Chrome, Firefox and WebKit covered normal play, rotation, reduced motion and a deliberately failed model request across the cases. The decoded and fallback meshes plus thread cleared the solid boxes and viewport in all 650 reveal samples (65 × five sizes × two paths). The last picture showed all 16 stars. After continuing in reduced-motion portrait, the unchanged 52° gameplay lens cropped the sky above the screen. A scratch assertion expecting 60° in ordinary portrait was corrected against the recorded 68° view without rerunning the capture.

### Decisions at integration

These were the requests at the earlier merge. The [accepted checkpoint](#accepted-checkpoint--26-december-2026) records the subsequent timing result and owner decision.

1. Obtain Henry’s direction on the return-time miss. Separate work before submission from the following display delay. Retain the same timing boundaries and test each affected return after a fix.
2. Keep the approved geometry, movement and camera checks. Review south-edge safety, camera cuts, HUD and star visibility with Henry before changing behavior or layout.
3. On computer and phone, turn inward at the gatehouse, dive off the belfry and east wall, walk home under 33, try both returns and watch the ending. Try both cameras and reduced motion, then check touch clearance and rotate on the phone. Build 2 requires explicit acceptance.

## Historical checkpoint before integration

The following evidence belongs to the earlier revision. It does not prescribe current checks.

Tested game revision `353a0e43c43a1a0bebda391aad10d4971a5742d4` against `15ca0d6d1c37fdc30066a9004c0fc2e155e2b399`.

### What changed

- Integrated 16-crest Skykeep has 79 pieces including the original 17 in order and both closed doors. The yard stays plain and the belfry has no bell or pennants.
- At a wall junction, collision resolution can prefer a newly crossed castle face over an already overlapping solid. This avoids snapping across the lower wall. The fallback order, ordinary movement and full camera collision checks remain in place.
- The north and east return walk now reaches z −42.8 and x 76. The three slabs total 2,936.96 square units, up from 1,341.28. The illustrated village sits beyond the expanded walk. Wall 30 now spans z 27.4–34.4 at height 3.2. Wall 94 remains a barrier. Tests retain the original `b9ac8138` layout check and verify the approved dimension changes separately through `7c67a999` and `e54d5e45`.

### Completed checks

- Validated north-wall starts against every solid. No large moves in 49,200 corner attempts or 27,000 targeted turns. Both entrances stayed sealed. No losses in 33,792 targeted roof-82 departures. The separate wall and belfry-floor count was 67,584.
- The 14,868-tick clear and four journeys matched gameplay and save bytes after excluding only appended solid rows. Both revisions accepted their own recordings and rejected stale cross-revision recordings. **Two exceptions** in old M2 practice inputs played in integrated mode first diverged at action 326 for wall and 308 for long. Support 21 caught Pip where he previously fell.
- Isolated integrated production bundles matched the served revisions. Verified all 16 IDs, 17 versus 79 pieces, closures, Balanced and active courtyardView, breeze, living and story. Development, integrated and ordinary 11-crest production smoke passed. Inspected desktop and emulated phone captures. W+A moved left and W+D right while moving forward.
- M2, Ring, Ember and Crown development comparisons in both art styles matched on arrival, away and return. One moving M2 graybox title camera sample differed and remained inconclusive when that workflow retired. Chrome opening captures cover five sizes in Smart, Free and reduced motion. Recorded reduced-motion camera samples matched baseline.
- Both builds, typecheck, lint, game (1,115), library (59), course checks, pack check, graybox freeze and replay checks passed. Script suite had 657 passes, 19 skips and two failures in `scripts/desktop-soak/checks.test.mjs` at 49 and 89. Frozen content is `8e47ca4a` and live content is `86784d29`. The M3 freeze fails at line 16 here and already failed at line 3295 on the baseline from sim.ts byte drift. Historical integrated soak blocked. Asset check failed with the same 92 findings as baseline. Freeze records untouched.
- Other observations at that checkpoint included camera cuts of about 3.5 units by arch 33 and 2.2 at the gatehouse, and a large cut near (18, −4) also seen on the old comparison revision. The retired graybox title used court haze. Balanced 1280×800 arrival measured 140 draws and 188,672 triangles versus 128 and 171,750. This exceeded the +4 draw target and left 1,078 triangles under +18,000. Cover variants rose from 52 to 54. No final hardware verdict was recorded.
