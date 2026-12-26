# Skykeep castle · Build 1 checkpoint

Henry authorized Build 1 and the size increases, then chose four extra units on wall 30 alone for the south edge. Work paused at Henry’s request. Computer and physical phone acceptance remain open. [Design and checks](../specs/2026-12-24-skykeep-castle-design.md#limits) still govern. Build 2, O09, merge, push and deployment remain separate.

Tested game revision `353a0e43c43a1a0bebda391aad10d4971a5742d4` against `15ca0d6d1c37fdc30066a9004c0fc2e155e2b399`. The checkpoint commit adds this record only.

## What changed

- Integrated 16-crest Skykeep has 79 pieces including the original 17 in order and both closed doors. The yard stays plain and the belfry has no bell or pennants.
- At a wall junction, collision resolution can prefer a newly crossed castle face over an already overlapping solid. This avoids snapping across the lower wall. The fallback order, ordinary movement and full camera collision checks remain in place.
- The north and east return walk now reaches z −42.8 and x 76. The three slabs total 2,936.96 square units, up from 1,341.28. The illustrated village sits beyond the expanded walk. Wall 30 now spans z 27.4–34.4 at height 3.2. Wall 94 remains a barrier. Tests retain the original `b9ac8138` layout check and verify the approved dimension changes separately through `7c67a999` and `e54d5e45`.

## Completed checks

- Validated north-wall starts against every solid. No large moves in 49,200 corner attempts or 27,000 targeted turns. Both entrances stayed sealed. No losses in 33,792 targeted roof-82 departures. The separate wall and belfry-floor count was 67,584.
- The 14,868-tick clear and four journeys matched gameplay and save bytes after excluding only appended solid rows. Both revisions accepted their own recordings and rejected stale cross-revision recordings. **Two exceptions** in old M2 practice inputs played in integrated mode first diverged at action 326 for wall and 308 for long. Support 21 caught Pip where he previously fell.
- Isolated integrated production bundles matched the served revisions. Verified all 16 IDs, 17 versus 79 pieces, closures, Balanced and active courtyardView, breeze, living and story. Development, integrated and ordinary 11-crest production smoke passed. Inspected desktop and emulated phone captures. W+A moved left and W+D right while moving forward.
- M2, Ring, Ember and Crown development comparisons in both art styles matched on arrival, away and return. One moving M2 graybox title camera sample differed. Repeat that shot at matched animation time. Chrome opening captures cover five sizes in Smart, Free and reduced motion. Recorded reduced-motion camera samples matched baseline.
- Both builds, typecheck, lint, game (1,115), library (59), course checks, pack check, graybox freeze and replay checks passed. Script suite had 657 passes, 19 skips and two failures in `scripts/desktop-soak/checks.test.mjs` at 49 and 89. Frozen content is `8e47ca4a` and live content is `86784d29`. The M3 freeze fails at line 16 here and already failed at line 3295 on the baseline from sim.ts byte drift. Historical integrated soak blocked. Asset check failed with the same 92 findings as baseline. Freeze records untouched.

## Resume here

1. Finish the interrupted departure and camera sweeps. In the scratch trial, deepening 30 caught all 28 immediate slides but left 172 later losses in 14,976 departures from 31. Review the arch 33 and gatehouse cuts (about 3.5 and 2.2 units), portrait belfry close-up, west roof under the HUD and graybox title haze. The large cut near (18, −4) also occurs on the baseline. Seek approval before changing camera behavior or layout.
2. Finish final-revision Firefox and WebKit framing, controls, lawn handoff, cover, haze and ending captures including rotation and failed art. Earlier checks predate the last dimension change. Balanced 1280×800 development arrival measured 140 draws and 188,672 triangles versus 128 and 171,750. The increase of 12 draws exceeds the +4 target and leaves 1,078 triangles under the +18,000 target. Cover variants rose from 52 to 54.
3. Repeat isolated integrated production runs on an idle GTX 1070 in foreground Chrome and on Henry’s phone. Pair footage, camera traces and times. Desktop p95 must be at most 20 ms and phone p95 at most 40 ms without a repeatable phone slowdown. Measure pause and portal separately, first and warmed, from last displayed frame through first playable rendered frame. Each must be under 150 ms. No final hardware verdict yet.
4. Henry should try both camera modes and reduced motion, turn inward at the gatehouse, dive off the belfry and east wall, walk home via 33, then check both returns and the ending. On phone, check touch clearance and rotation. Record both playtest decisions before Build 2.
