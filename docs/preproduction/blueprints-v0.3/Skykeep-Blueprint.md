# SK / Skykeep — The courtyard and training ground

**Revision 0.3 · December 10, 2026 · proposed M2 B1/B2 handoff**

**Source geometry pin:** [`e50d04c`](https://github.com/henryperkins/starstep/blob/e50d04c6688f9ff3266243e9a24cc8b002cf8a60/src/game/levels.ts). Last full automated pass: [`939c03f`](https://github.com/henryperkins/starstep/commit/939c03fcaa726da34de2800deb1b0ab2cfeaba51). The newer alpha branch adds verification work; its ledger says it has not rerun `verify:m1`. M1 remains unaccepted. This package does not authorize integration. It supersedes only the v0.2 Skykeep and Meadow blueprints; the visual bible and Pip v0.3 remain unchanged.

Coordinates are simulation **world units, not meters**: +Y up, −Z forward at yaw 0. Plan view uses X horizontal and Z vertical (negative Z at top). For solid center `(x, z)`, top `y`, width `sx`, depth `sz`, height `sy`, `min = [x−sx/2,y−sy,z−sz/2]`, `max = [x+sx/2,y,z+sz/2]`. Existing solid indices are pinned; candidate indices append. Drawing handles are not production content IDs. Marker Y is the actual center/anchor; it is not necessarily floor height. Use JSON coordinates as the authoritative proposal, not generated scenery or illustration pixels. No underlying `TUNE` change.


## 01 / Design intent and arrival

Skykeep is a welcoming home and orientation point, not a mandatory training gauntlet. An arriving player must recognize the fountain, open Meadow gate, safe western trail and optional east exercises. The original 48 × 42 courtyard footprint and source eight-solid geometry are retained. Ground at Y=0; kill Y=−8; no enemies or existing checkpoints. Spawn remains `(0,2.1,16)`, yaw 0. No new blocking walls on the central approach.

![SK–01 dimensioned plan](boards/skykeep-plan.svg)

The façade is a solid K01, not a set of open tunnels. The three arches are destination interaction markers in front of it. The generated Skykeep visual-bible keyframe is a material and composition target, not a layout or extra collision authority. Keep the fountain base K03, tower K02 and left roof stairs; paint stone and grass surfaces to match the actual tops. Foliage, signs, heraldry, seal tiles and decorative rails stay non-solid unless explicitly added and tested in B1.

## 02 / Coordinate schedule

| ID | State | Candidate index | Center X/Z | Top Y | W × D × H | Material |
| --- | --- | --- | --- | --- | --- | --- |
| K00 | existing | 0 | (0, 2) | 0 | 48 × 42 × 4 | grass |
| K01 | existing | 1 | (0, -16) | 8 | 26 × 8 × 8 | stone |
| K02 | existing | 2 | (16.2, -8) | 11 | 5.2 × 5.2 × 11 | stone |
| K03 | existing | 3 | (0, 10) | 1 | 3.4 × 3.4 × 1 | stone |
| K04 | existing | 4 | (-16, -5.5) | 1.1 | 1.4 × 1.4 × 1.1 | crate |
| K05 | existing | 5 | (-16, -6.4) | 2.2 | 1.4 × 1.4 × 1.1 | crate |
| K06 | existing | 6 | (-15.1, -7.5) | 3.3 | 1.4 × 1.4 × 1.1 | crate |
| K07 | existing | 7 | (-12.2, -11.05) | 4.15 | 4.4 × 2.9 × 0.7 | stone |
| KP01 | proposed | 8 | (14, 17) | 0.75 | 3 × 3 × 0.75 | stone |
| KP02 | proposed | 9 | (14, 13.8) | 1.5 | 3 × 3 × 1.5 | stone |
| KP03 | proposed | 10 | (14, 10.6) | 2.25 | 3 × 3 × 2.25 | stone |
| KP04 | proposed | 11 | (19.5, 17.5) | 0.75 | 3.2 × 3.2 × 0.75 | wood |
| KP05 | proposed | 12 | (19.5, 12.5) | 0.75 | 3.2 × 3.2 × 0.75 | wood |
| KP06 | proposed | 13 | (18, 1.5) | 2.4 | 0.8 × 4 × 2.4 | stone |
| KP07 | proposed | 14 | (21.6, 1.5) | 2.4 | 0.8 × 4 × 2.4 | stone |


All existing solids are unchanged from `levels.ts` at `e50d04c`; candidate KP01–KP07 append as indices 8–14. Compared with v0.2, only the two practice pad elevations and their solid depths change. Their new .75 tops are above nominal grounded step reach .55 and the observed ledge tolerance .55+.08, so a jump onto them is intended; native walk-on rejection must be tested. Existing K00 ground spans X −24…24, Z −19…23; K01's rear extends to Z −20. Do not silently “correct” this in an art pass.

| ID | Name | Position X/Y/Z | State / function |
| --- | --- | --- | --- |
| S | spawn | (0, 2.1, 16) | existing · source anchor |
| G1 | gate / Meadow (0) | (-8, 1, -9.2) | existing · source anchor |
| G2 | gate / Ring (1) | (0, 1, -9.2) | existing · source anchor |
| G3 | gate / Ember (3) | (8, 1, -9.2) | existing · source anchor |
| R | keep-roof | (-12.2, 5.7, -11) | existing · source anchor |
| C | keep-courtyard | (-9.5, 1.5, 14.5) | proposed · ordinary optional crest |
| L | keep-lookout | (14, 3.55, 10.6) | proposed · ordinary optional crest |
| J0 | long-jump start stripe | (19.5, 0.765, 17) | proposed · non-solid painted cue |
| J1 | long-jump takeoff stripe | (19.5, 0.765, 15.84) | proposed · non-solid painted cue |
| J2 | long-jump landing target | (19.5, 0.765, 12) | proposed · non-solid painted cue |
| W | wall practice entrance | (19.8, 0.02, 4.1) | proposed · non-solid cue |
| B | restoration beacon | (0, 6.3, -11.88) | proposed · non-solid facade anchor |
| N | Meadow direction cue | (0, 0.015, 13.6) | proposed · non-solid ground sign; arrow left to west approach |


![SK–02 actual axis sections](boards/skykeep-sections.svg)

The section panels cut actual AABBs at X or Z coordinates with equal axis scale in each panel. Non-solid props and collectible spheres are not represented as support. Full coordinates and bounds: [JSON](data/skykeep-blueprint.json), [CSV](data/skykeep-solids.csv), [markers](data/skykeep-markers.csv).

## 03 / Player paths and teaching

| Route | Proposed flow | Completion and recovery |
|---|---|---|
| SK-R01 / open Meadow | Spawn → directional cue N → west of fountain → G1 → fresh interact | No mandatory crest, tutorial or challenge; no altered spawn/gate geometry |
| SK-R02 / courtyard | Spawn → regular coin k1 → western C marker | `keep-courtyard` ordinary crest pickup, supported by K00; optional |
| SK-R03 / roof | K04 → K05 → K06 → K07 → R | `keep-roof`; existing legal route retained, safe floor beneath |
| SK-R04 / lookout | KP01 → KP02 → KP03 → L | `keep-lookout` ordinary pickup; any legal route; sequential jumps taught, not enforced |
| SK-R05 / long jump | KP04 start stripe → run north → jump with crouch → KP05 landing marker | Practice feedback only; falling/stepping down onto K00 safe; alternate walking allowed without success feedback |
| SK-R06 / wall lesson | W marker → enter parallel walls → real wall kick; try alternate contacts | Optional feedback; no crest or compulsory gate; safe ground and open end |

### First-time cue and camera correction

The static source-camera study SK-V01 puts the Meadow gate center at x≈−40 pixels in a 390×844 portrait view: outside frame, although the center ray is not blocked. On the west bypass at X=−5, Z=12.5, the same marker is within both tested viewports. This is a concrete onboarding risk, not a proven player failure. Place a non-solid in-world direction marker at `(0,.015,13.6)` and use a short device-aware hint: “Meadow Rise · follow the path left of the fountain.” The marker must not look like an extra button or collectible. Review the actual sign visibility and the path from the title with uncoached touch players; if it still fails, adjust only the sign placement, wording or approach composition before changing spawn or camera. Do not force a camera pan or a tutorial popover.

### Long-jump lesson: no false completion

![SK–03 long-jump clearance](boards/skykeep-long-jump.svg)

KP04 and KP05 share a .75 top; deck centers 5.0 apart, widths/depths 3.2, edge gap 1.8. Both pads sit over K00. Mark a start stripe at Z=17, takeoff stripe near Z=15.84 and landing target near Z=12. The focused source-adapted fixture starts grounded on KP04 at `(19.5,1.33,17)`, holds W for 14 ticks (6.5 u/s, Z=15.837), presses W+Shift+Space, then W+Space. It launches the actual `long` action, lands on KP05 on tick 19 at Z=11.974, then releases controls; after 60 neutral ticks it stops on K00 at Z=8.434, health 8. This is safe in that isolated fixture and **does not prove the complete practice route or every arrival speed**. Ground bypass is deliberately permitted. Completion requires a valid grounded launch from KP04 with action `long`, first grounded landing on KP05, and no intervening damage/respawn/other landing or dive/pound action override. Show a restrained practice success chime/visual only; no saved reward or unlock. Landing events need to be evaluated before `onLand` resets action. Do not inspect keycodes to qualify; consume simulation action so pad/touch work.

### Lookout and wall practice

KP01–KP03: rise .75 each, 3×3 footprints, .2 edge gaps; create safe wide steps. `keep-lookout` center `(14,3.55,10.6)` is .72 above standing body center on KP03, within current 1.12 pickup radius at the center. No hidden ordered-combo requirement; creative jumps welcome. Wall practice KP06/KP07: each wall .8 wide, 4 deep, top2.4, inner gap2.8; invite alternate contacts, not mashing the same wall. Use source contact identity/clearance; feedback follows actual `wall` action and distinct prior contact if awarding an alternate-kick cue. Both exercises optional. Validate frame-by-frame camera, movement in/out, side clearance and fall recovery. Move the existing tree at (20,12) to proposed (22.5,8) only after visual review; no collision change inferred from tree or crown.

## 04 / Gate and progression contract

| Gate | X/Y/Z | Current count | Player-facing rule |
|---|---|---:|---|
| G1 / Meadow Rise | (-8, 1, -9.2) | 0 | Open, enter explicitly |
| G2 / Ring Isles | (0, 1, -9.2) | 1 | 1 crest required |
| G3 / Ember Stair | (8, 1, -9.2) | 3 | 3 crests required |

Existing door proximity is <1.85 horizontal and `abs(player.y − (door.y+.4)) < 2.2`; actual interaction is an edge. Preserve the current input contract and gate conditions. New M2 crests increase known valid unique IDs to eleven in the complete development build (seven Skykeep/Meadow, four inherited Ring/Ember). **Important explicit consequence:** all three hub crests can open Ember before Meadow. Preserve this for the candidate because the roadmap reserves final gate graph for M3; obtain product sign-off before content lock. Do not silently add a Meadow prerequisite, introduce an inaccessible placeholder arch or change existing gate access.

## 05 / Restoration and save truth

![SK–04 restoration states](boards/skykeep-restoration.svg)

Use a non-solid mount on front face of K01 at Z=−11.88 (K01 front boundary −12): beacon center `(0,6.3,-11.88)`. Generate seal positions from manifest order, not an artist-authored number: for the proposed eleven-ID build, first six at Y=5, X=(i−2.5)×1.15, next five at Y=3.9, X=(i−2)×1.15; each .78×.78, facing +Z. Current eleven-item order is in the interaction JSON, including the original eight and three proposed new IDs. The exact layout must be approved at gameplay distance; individual seals may be too small from spawn, so use clear large beacon state and a journal to expose exact counts. Do not promise a new gate based on a lighting effect.

| Projection | Seal state | UI and behavior |
|---|---|---|
| Not in earned set | Inactive carved matte stone | No completion |
| In earned set, absent from confirmed read-back durable set | Amber outline / pending symbol | Persistent save warning; retry or return with warning; no “saved” claim |
| Confirmed by validated load or successful save/read-back | Lit brass insert | Durable progress reflected after reload |

Gameplay gate count still uses current known earned session IDs (existing policy); pending progress can open a gate, but warning remains. Derive seal state from a proposed explicit durable snapshot refreshed only on validated load/write success, separate from session `found`. Do not infer persistence from renderer timing, crest animation or UI count. First durable Meadow crest visibly changes the returned hub; any later durable crest updates corresponding seal. Final restoration/crown celebration belongs to M3. Test retry failure, successful retry, reload and no repeated effects from revisiting a found crest.

## 06 / Camera and art production views

![Skykeep chase-camera studies](boards/skykeep-sightlines.jpg)

These are static raycast grayboxes, not game screenshots. Source camera 52° vertical FOV, intended 5.7 follow distance, target +.42 Y above body center, pitch .32, near .12 and far240. Compute center ray occlusion only; no animated character, smoothing, shake, near-plane volume, foliage or HUD. The Pip marker approximates the v0.3 silhouette, not a rendered model. Existing geometry and proposed solids are shown with simple material colors and blue hatching. The analysis is intentionally conservative about acceptance. Test the actual renderer with the v0.3 style kit and final Pip rig; capture from all required views, including camera drag/recenter and mobile controls.

| Scene | Required capture / judgment |
|---|---|
| SK-V01, V01B | Spawn and west bypass; sign/gate readability portrait and landscape, first-time discovery |
| SK-V02, V03 | Roof stairs and target ledge, both feet, landing top, close-wall clipping and no false ornamental ledges |
| SK-V04 | Parallel walls, both contact normals, camera turn/reset and escape after clipping |
| SK-V05 | Run-up, stripe, true takeoff, touchdown and recovery; avoid misleading gap from art |
| SK-V06 | Same return pose with zero, one confirmed and pending crests; gate prompt and HUD clarity |

Asset bindings: `terrain.grass.crown` / `terrain.soil.skirt` K00; `prop.keep.wall` K01; `prop.keep.tower` K02; `prop.keep.fountain` K03; `prop.shared.crate` K04–K06; `terrain.stone.cap` / `terrain.stone.face` K07 and KP01–03/KP06–07; `terrain.wood.deck` KP04/05; `marker.practice` N and lesson markers; `marker.gate` and `prop.keep.arch` G1–G3; `prop.keep.beacon`, `prop.keep.seal.unlit` and `prop.keep.seal.lit` restoration. Use the existing visual bible asset order and budgets rather than adding new kit names unless approved.

## 07 / Existing coin schedule

| ID | Position X/Y/Z | Type |
| --- | --- | --- |
| k1 | (-4, 1, 12) | ordinary |
| k2 | (4, 1, 12) | ordinary |
| k3 | (0, 1.9, 10) | ordinary |
| k4 | (6, 1, 4) | ordinary |
| k5 | (-6, 1, 3) | ordinary |
| k6 | (-16, 2.5, -5.5) | ordinary |
| k7 | (-15.1, 4.1, -7.5) | ordinary |


## 08 / Graybox gate

See shared [implementation & acceptance](Implementation-and-Acceptance.md) for explicit test IDs, replay preservation and milestones. Candidate geometry-only result: all eight original campaign acquisitions match native baseline tick numbers in a source-adapted replay; focused KP04→05 crossing passes. The two new hub crests, training feedback, sign, restoration projection, gate UI and human routes remain unimplemented/unverified. Approve candidate geometry and interaction policy only after M1 acceptance; do not produce final art on the basis of this static study alone.
