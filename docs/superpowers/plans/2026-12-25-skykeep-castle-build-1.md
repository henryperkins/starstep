# Skykeep castle · Build 1

Henry authorized Build 1, the wider return walk and four extra units on wall 30 only for the south edge. Wall 94 remains a barrier. He must playtest on a computer and a phone and accept Build 1 before Build 2. The [design](../specs/2026-12-24-skykeep-castle-design.md#limits) governs layout and gameplay.

## Current development

Use [project instructions](../../../AGENTS.project.md) and the [command guide](../../../scripts/README.md) from the integrated worktree. Main’s `6b24909` and `f6fea39` supersede the former multi-build workflow.

- Run `npm run qa:quick` during edits. Add focused checks for the affected routes and systems. Reuse matching results after localized fixes.
- Run `npm run qa:standard` once at normal completion. It includes course checks, legal replays, saves, technical assets, renderer, build and paired desktop/mobile smoke. `verify:m3` selects the same technical plan. Inspect the paired screenshots and keep failures visible.
- Use only the integrated illustrated game, production Pip and Save V2. Keep one verified, isolated candidate for measurements. Use disposable profiles and synthetic progress. Retain hardware, diagnostic and owner observations separately.
- Only an explicit certification request authorizes `npm run verify:release`. Leave campaign freeze, O09, historical implementation hashes and formal artwork approvals to the [release process](../../verification/README.md#release-only). Preserve the records. Merging into main, pushing and deploying require separate authorization.

## Remaining Build 1 work

1. Check the unresolved south-wall cases with representative current inputs. Track the last takeoff, steering after landing and the first lost heart. In the earlier scratch trial, deepening 30 caught all 28 immediate slides and left 172 later losses in 14,976 departures from 31. Keep the approved geometry. Ask Henry before changing layout or shared movement.
2. Review sudden camera cuts near arch 33 and the gatehouse, the close portrait view beneath the belfry, and the west roof under the HUD. Retain full collision checks. Check Smart, Free, manual takeover and reduced motion before proposing camera changes.
3. Check affected illustrated transitions, grass joins, cover, haze, title, ending fallback, rotation and returns in the current game. Check gate access, progression and confirmed saves. Use Firefox and WebKit where the remaining visual checks require them.
4. Measure foreground play and first and warmed pause-menu and portal returns separately under the [design limits](../specs/2026-12-24-skykeep-castle-design.md#limits). Phone performance requires Henry’s phone.
5. Henry should turn inward at the gatehouse, dive off the belfry and east wall, walk home under 33, check both returns and watch the ending. Try both cameras and reduced motion, then check touch clearance and rotate on the phone.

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
- M2, Ring, Ember and Crown development comparisons in both art styles matched on arrival, away and return. One moving M2 graybox title camera sample differed. Repeat that shot at matched animation time. Chrome opening captures cover five sizes in Smart, Free and reduced motion. Recorded reduced-motion camera samples matched baseline.
- Both builds, typecheck, lint, game (1,115), library (59), course checks, pack check, graybox freeze and replay checks passed. Script suite had 657 passes, 19 skips and two failures in `scripts/desktop-soak/checks.test.mjs` at 49 and 89. Frozen content is `8e47ca4a` and live content is `86784d29`. The M3 freeze fails at line 16 here and already failed at line 3295 on the baseline from sim.ts byte drift. Historical integrated soak blocked. Asset check failed with the same 92 findings as baseline. Freeze records untouched.
- Other observations at that checkpoint included camera cuts of about 3.5 units by arch 33 and 2.2 at the gatehouse, and a large cut near (18, −4) also seen on the old comparison revision. The retired graybox title used court haze. Balanced 1280×800 arrival measured 140 draws and 188,672 triangles versus 128 and 171,750. This exceeded the +4 draw target and left 1,078 triangles under +18,000. Cover variants rose from 52 to 54. No final hardware verdict was recorded.
