# Skykeep Visual Completion Implementation Plan

> **For agentic workers** — After authorization, use `superpowers:executing-plans` or `superpowers:subagent-driven-development` to implement this plan task by task. Track steps with `- [ ]`. Run the shared renderer changes sequentially.

**Goal** — Finish M2-07 so a first-time player can follow the carved leaf path past the spring, recognize all three destinations, land confidently on the roof and see exactly what was saved on returning to Skykeep.

**Architecture** — Keep the signed simulation as the sole source of geometry, interaction and progress. Extend the illustrated Three.js scene, its painted surfaces and its existing asynchronous opening loader. Project live state into the signs, seals, post and React HUD, then review the result through the game's normal entry point.

**Tech stack** — TypeScript, Three.js, Canvas 2D, React, CSS, editable Blender sources where needed, packed GLB/WebP, Node tests and the existing browser QA fixtures.

**Spec** — [M2 scope and dependencies](../../STARSTEP%20%E2%80%94%20M2%20Vertical%20Slice.md) · [Owner review order](../../preproduction/stage7/owner-decisions.md#art-02-review-order) · [Production contract, sections 3–6 and 8](../../preproduction/STARSTEP-Art-Production-Contract-v0.4.md) · [Skykeep shot list](../../preproduction/stage7/skykeep/art-evidence.md#skykeep) · [Geometry freeze](../../verification/m2-graybox-freeze.md)

**Status on December 13, 2026** — Planned. The playable illustration at `cf07bcbdbceced0de53e92c314bd1909b6129846` is the comparison build. The working copy also contains later study tools and decision notes. The owner approved asset dispositions and five bindings. Material selection, production assignments, authoring, integration and visual acceptance remain separate decisions.

**Start here** — Pair the two verified desktop exports with the four remaining phone trials in Task 1. Preserve the comparison frames in Task 2 independently. The first visual change after authorization is the west turn around the spring.

**Baseline checked locally** — On December 13, the working copy passed 230 game tests and 21 packing and catalog tests. The freeze check reproduced 14 legal replays across four courses. The inventory gate and basin check passed. `productionCertified` remained `false`. These results describe the starting point.

## Global Constraints

- Preserve the [15 solids and placements](../../../src/game/levels.ts) from K00–K07 and KP01–KP07, three crests, seven gold coins, five markers, three cues and three doors. Preserve the spawn, camera, collision, timing, crest IDs, save schema and unlock rules. Match 52° vertical field of view, 5.7 intended chase distance and 0.32 rad rest pitch for the reference views. Record the actual clipped pose. Stop and use the signed change process for any proposed geometry change. Never refresh a freeze to make art pass.
- Use the [Skykeep keyframe](../../preproduction/visual-bible-v0.3/boards/skykeep-keyframe.jpg) for lighting and craftsmanship only. Match the existing spring's level of finish with warm limestone, recessed joints, terracotta, restrained brass, enamel and ivy. Use original editable artwork. Keep the strongest contrast on Pip, the way forward and real landing edges.
- Keep `?art=graybox` available. Keep M2-G02's procedural sky, directional and hemisphere lighting, PCF shadows and fog at 28–78. Preserve M2-G03's landing indicator independently of dust. No new lights, bloom, fake steps, open tunnels or collision-bearing decoration.
- Keep deferred `prop.keep.crenellation`, `prop.keep.window`, `prop.shared.rail` and `prop.shared.lantern` out. Exclude course interiors, Meadow production, red coins, checkpoints, the summit portal, new audio and the 18-clip Pip build. Recheck shared dependencies in the hub when their production versions arrive. Passing M2-07 alone cannot close M2.
- Preserve signed game `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`, reference art `91dd8e99ec6832765ca0ca5a8c212f3934c07d7e`, historical pins, source archives and prior evidence. Work on a reviewed copy. Keep unrelated edits, private device exports and credentials out of the change set.

## Review Focus

| Failure to catch                                                               | Where the plan tests it                                      |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| Portrait points at the locked center gate before the west hint appears.        | Task 3 · `west before hint`                                  |
| A pending crest opens a gate and accidentally lights the saved seal.           | Tasks 4–5 · `gate thresholds` and `denied with history`      |
| The crest celebration hides a body intersection or an unfinished roof landing. | Task 6 · `roof through touchdown`                            |
| A handsome trim or tree hides the real contact surface during practice.        | Task 7 · `two walls` and `two pads`                          |
| A cached fallback or a stale load looks like a successful art review.          | Tasks 2 and 8 · `candidate identity` and `leave during load` |

---

## Delivery order and file ownership

**First playable review** — Tasks 1–5 cover title → spring → west bypass → G1 → return, then the same facade under every gate and save state. **Full hub review** — Tasks 6–7 add the crate climb, roof, optional crests, practice yard and perimeter. **Candidate review** — Tasks 8–9 qualify the integrated build. Run the relevant short route after each change. Reserve the full verification run for a candidate decision.

The [approved inventory](../../preproduction/stage7/asset-inventory.json) has 24 active visual rows with a K or KP support. The table groups nine authored assets, ten reused assets and five procedural treatments by their main tasks. Paths under `art/` in this table are relative to `src/game/`.

| Task and main files                                                                           | Approved IDs                                                                                                             |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 3 · `art/skykeep-opening.ts`, `art/skykeep-paving.ts`, `art/skykeep-spring.ts`                | `terrain.grass.crown`, `terrain.soil.skirt`, `prop.keep.fountain`, `marker.practice`                                     |
| 4 · `art/skykeep.ts`, `art/skykeep-garden.ts`, `art/skykeep-paint.ts`                         | `prop.keep.arch`, `prop.keep.wall`, `prop.keep.tower`, `prop.keep.banner`, `prop.shared.stone.trim`, `marker.gate`       |
| 5 · `art/skykeep.ts`, `art/skykeep-paint.ts`, `src/components/game/hud.tsx`, `src/styles.css` | `prop.keep.beacon`, `prop.keep.seal.unlit`, `prop.keep.seal.lit`                                                         |
| 6 · `art/terrain.ts`, `art/terrain-paint.ts`, `art/skykeep.ts`, `render.ts`                   | `terrain.stone.cap`, `terrain.stone.face`, `prop.keep.stairs`, `prop.keep.roof`, `prop.shared.crate`, `prop.shared.post` |
| 7 · `art/terrain.ts`, `art/terrain-paint.ts`, `art/skykeep.ts`                                | `terrain.wood.deck`, `terrain.wood.support`, `prop.meadow.tree.01`, `prop.meadow.tree.02`, `prop.meadow.shrub`           |

Review the shared `hero.pip`, `pickup.coin`, `pickup.crest`, `fx.landing`, `fx.pickup`, `fx.crest`, `fx.hurt`, `ui.wordmark`, `ui.icons` and `ui.font` wherever they appear. Retain the shrub's `prop.meadow.hedge` source binding. A dependency that is still a study must be identified in the verdict.

### Task 1 · Resolve materials and define the authorized batch

**Files** — Read the [decision handoff](../../preproduction/stage7/handoff.md), [owner record](../../preproduction/stage7/owner-decisions.md) and [material protocol](../../../scripts/stage7-materials/decision.md). Record only actual decisions in `docs/preproduction/stage7/owner-decisions.md` and the corresponding authorized fields of `docs/preproduction/stage7/asset-inventory.json`.

**Interfaces** — Inputs are the matched signed and fitted ART-02 exports. Outputs are the selected treatment, material roles and profile values, evidence digests, approved IDs and separate permissions for authoring and integration.

- [ ] Reconcile the December 12 handoff with the later local desktop evidence. Under `artifacts/game-qa/art02-physical-20261213T050702Z` run `node Kit/Device/debrief.mjs Results/desktop-signed.json Results/desktop-fit-fresh.json`. Expect two verified GTX 1070 captures, 1,920 measured frames each, repeat p95 of 18.1–18.3 ms. Exclude the earlier cached fitted export. These are standalone specimen measurements without the game HUD.
- [ ] Complete the four outstanding trials on one accelerated phone. Run signed and fitted/sealed G1 separately in portrait and landscape. Hold Pip, M00/M01, M07, G1, maps, replay, light and camera constant within each toon A / matte B comparison. Retain cold and warm repeats, model, browser, GPU, DPR, refresh, quality, thermal conditions, failures and variance. Check desktop p95 ≤20 ms, phone p95 ≤40 ms and sustained ≥30 fps.
- [ ] Review the six exports together with matched contact, grayscale, silhouette, transfer and performance evidence. Record the owner's choice and rationale before final texture work. A remains provisional. If neither works, simplify and repeat. Apply the conditional D8 file decision to Meadow before final Meadow production.
- [ ] Obtain the actual batch assignments and authoring authorization. The proposed duplicate Pip export and three shared samples do not cover the Skykeep kit. Prepare editable, high-resolution originals and a source-to-runtime record for each authorized ID. Require separate integration authorization before installing the results for playable review.
- [ ] Run `node scripts/stage7-assets/inventory.mjs --gate` and `npm run asset:check`. Expect 57 dispositions and five bindings with no findings. A preparation result of `not_authored_yet` for the production hero leaves that dependency open. Save the decision and outstanding items alongside the batch.

### Task 2 · Preserve the comparison build and make capture failures visible

**Files** — Extend `scripts/skykeep/views.mjs`, `scripts/stage7-assets/catalog.test.mjs` and `scripts/skykeep/pack.test.mjs`. Add `scripts/skykeep/review.mjs` and `scripts/skykeep/review.test.mjs`. Use `scripts/stage7-assets/playable-art.json` for reviewed candidate hashes.

**Interfaces** — Reuse `mountCameraFixture(page, origin)` from `scripts/alpha-camera-check.mjs` for scene probes and the real HUD measurement pattern in `scripts/m2-camera-check.mjs`. Add `node scripts/skykeep/review.mjs --case <name>` for `west`, `gates`, `return`, `roof`, `practice` or `all`. This is a proposed dev-only command. Use its scene probes for diagnostics and review the actual build separately. Each run writes a new, non-overwriting directory under `artifacts/game-qa/skykeep/review/` with the case name, build and run ID.

- [ ] Capture the current illustrated baseline **before** changing the renderer. On a dedicated checkout with the dev build running via `npm run dev`, run `node scripts/skykeep/views.mjs`. Preserve `skykeep.json` and all 20 plates before another run. Add an optional `--out` directory for subsequent comparisons. Reject an occupied destination. Keep the existing default path for other callers.
- [ ] Add `candidate identity` tests using altered copies. Assert `assert.throws(() => verifyCapture(fallback))`, reject a stale digest and repeated output path, and require `assert.equal(uniqueBytes([basin, basin]), 192528)`. Discover Keep assets from the actual loader imports. A fourth unique asset of 8,927 bytes must put the current raw total over 500,000. Run `node --test scripts/skykeep/review.test.mjs scripts/skykeep/pack.test.mjs` and confirm the missing checks fail.
- [ ] Export `verifyCapture(record: CaptureRecord): void` and `uniqueBytes(files: readonly string[]): number` as JavaScript functions with JSDoc types from the new script without starting a browser on import. Define `CaptureRecord` with the metadata below, expected and observed hashes, canvas readiness values, frame paths and browser errors. Reject missing frames, repeated output paths, asset mismatch and unintended fallback. Current readiness values are `data-pip-model="craft"` and `data-skykeep="illustrated"`. Update the expected hero only against a verified successor. Count distinct runtime payloads once by digest, report duplicates sent over the network separately. Keep deliberate fault tests separate.
- [ ] Use a dev fixture for deterministic frames and the normal game with its real HUD for player evidence. Keep diagnostic hooks out of the production bundle. Record renderer, profile, asset versions, viewport, DPR, input, camera, pose, tick, support, found/durable IDs and issues. Save paired color and grayscale views and moving sequences. Keep `ART/` and `GEOM/` separate. Hold the same camera and inputs on both illustrated builds.
- [ ] Implement each named case in its owning task below. Fail unknown or missing cases. Run `node --test scripts/skykeep/review.test.mjs scripts/skykeep/pack.test.mjs scripts/stage7-assets/catalog.test.mjs`. Require zero failures and reproduced rejection of tampered samples.

**At each reviewed checkpoint** — Inspect the change list and update only reviewed successor entries in `scripts/stage7-assets/playable-art.json`. Hash UTF-8 text with LF endings and binary assets byte for byte. Include new art modules and changed HUD/CSS in the catalog tests and expected candidate list. Preserve `scripts/stage7-assets/pins.json` and require the signed verifier to report exactly the known differences. The renderer hash selects the complete candidate. Never bulk-accept drift. Rerun the catalog tests and inventory gate before taking matched plates. Keep checkpoints local unless a commit is requested.

### Task 3 · Make the west path readable from the first step

**Files** — Modify `src/game/art/skykeep-paving.ts`, `src/game/art/skykeep-spring.ts`, `src/game/art/skykeep-opening.ts`, `src/game/art/skykeep.ts` and `src/game/render.ts`. Check `src/game/art/skykeep-garden.ts` and `src/game/art/terrain.ts` for material compatibility. Test in `scripts/skykeep/review.mjs` and `scripts/skykeep/pack.test.mjs`.

**Interfaces** — Preserve `mountOpening(root: THREE.Group, ramp: THREE.Texture, canvas: HTMLCanvasElement)` returning `sync(time: number)` and `dispose()`. Consume the signed direction prop and `m2Entry` from `src/game/m2-routes.ts`. Produce the `west` case for SK-R01, ART/SK-V01 and ART/SK-V06.

- [ ] Add `west before hint`. At grounded arrival and tick 55, project the leaf path toward negative X, test that the first directional shape is in frame and clear of Pip, HUD and touch controls, and retain the original frames for visual review. Check `assert.equal(directionCount, 1)` and `assert.equal(entry.found.length, 0)`. Run `node scripts/skykeep/review.mjs --case west`. Document the original weak cue or occlusion before editing.
- [ ] Use the [arrival timing](../../preproduction/stage7/skykeep/arrival.md) to stage the fix. The signed west crossing spans ticks 62–111, the hint appears at 122, the prompt at 255 and entry at 259. Cut a broad, dark-edged enamel leaf into the first pale slabs. Align the copper stem with the existing marker at (0, 0.015, 13.6) and repeat the G1 sprig around the west rim. Leave the movement lesson and coin trail intact.
- [ ] In `World.load` transfer only the illustrated Keep direction marker from `addProp` to `addSkykeep`. Keep all original prop paths for graybox and other courses. Retain quiet grass around the slabs, a visible lip around K00's 48 × 42 edge and a darker soil face below it.
- [ ] Finish the spring with inset water, readable border stones, enamel sprigs and restrained ripples. Preserve the entire 3.4 × 3.4 K03 top at y=1, center (0, 10) in XZ, including the corners and k3. Walk and land on it. If the basin mesh changes, update the editable `scripts/skykeep/basin.py` source and repack following the [opening recipe](../../preproduction/skykeep-opening/README.md). Preserve `BasinStone`, `BasinMetal` and `BasinEnamel`.
- [ ] Apply Task 1's role mapping. Check `finishSurface`, the `addPaving` ground type, `addGateGarden` and the `addSkykeep` finish cache. If matte wins, replace toon-only guards for approved roles with explicit support for the selected material. Test `assert.ok(scene.getObjectByName("garden-coping"))` and `assert.equal(canvas.dataset.skykeep, "illustrated")`. Verify the selected materials on stone and lawn, including after a return. Key cached finishes by role, texture, tint, emission and profile.
- [ ] Run `node scripts/skykeep/pack.mjs --check` and repeat `west`. Require valid K03 bounds, no fallback and a grounded bypass to a fresh Enter prompt. Compare title, arrival, ticks 55, 90 and 237 in Smart Follow and Free using the corrected input tracks from `src/game/camera-campaign.ts`. In portrait G1 may start offscreen. During the existing first-time playtest, observe the first turn without coaching and record whether it precedes the text change.

### Task 4 · Finish the castle and all three destination signs

**Files** — Modify `src/game/art/skykeep.ts`, `src/game/art/skykeep-garden.ts` and `src/game/art/skykeep-paint.ts`. Check `src/game/render.ts` for cover registration. Test in `scripts/skykeep/review.mjs`. Consult the [architecture sheet](../../preproduction/asset-craft-sheets/boards/02-architecture-and-props.svg) and [glyph sheet](../../preproduction/asset-craft-sheets/boards/04-gameplay-glyphs.svg).

**Interfaces** — `addTablet` updates from `sim.found.size`. Preserve `tablet(c: Brush, door: DoorDef, open: boolean)` and the `gate-<course>` and `gate-backing-<course>` scene names. Produce `gates` for ART/SK-V04.

- [ ] Add `gate thresholds`. At totals 0, 1, 2 and 3 assert the open mask in G1/G2/G3 order is `["100", "110", "110", "111"]`. Capture all three front faces at each total. Include a pending crest, a reload and three Keep-only crests. Test a distinctive relief for each door and a solid back on every arch. Run `node scripts/skykeep/review.mjs --case gates`. Expect the original G2/G3 relief check to fail.
- [ ] Carry the existing spring's chisel cuts into K01's wall courses, mortar recesses, coping and arch joints. Keep seal sockets and the K07 edge clear. Give K02 a readable square 5.2 × 5.2 stone mass to y=11, layered terracotta bands inside its crown, a finished finial and a stitched pennant. Keep K07 flat and visually distinct from the tower roof.
- [ ] Extend `meadowHood` and `fittings` with a shared carved surround and three specific keystones. Retain G1's leaf and warm metal as the first destination. Give G2 a raised brass ring framing a floating island over cool slate. Give G3 a stepped copper silhouette cut into dark stone with an ascending chevron. Keep ivy outside signs and openings. Avoid reward-shaped stars on gates.
- [ ] Paint the 512 × 640 tablets from `door.label` and `door.need` with a high-contrast nameplate, padlock or check and the actual requirement. Verify Meadow Rise · 0 crests, Ring Isles · 1 crest and Ember Stair · 3 crests at approach distance in grayscale. A player must see a surface to interact with, even when unlocked.
- [ ] Repeat `gates` and `west`. Approach, enter, return and orbit behind each arch. Confirm refusal below the threshold, immediate availability at it, no apparent tunnel through K01 and no change to the legal early Ember route. Check camera fading on any new opaque parts through `World.load` in `src/game/render.ts`.

### Task 5 · Show what was saved and keep the facade visible

**Files** — Modify `src/game/art/skykeep.ts`, `src/game/art/skykeep-paint.ts`, `src/components/game/hud.tsx` and `src/styles.css`. Extend `scripts/skykeep/review.mjs` and `scripts/m2-ui-check.mjs`. Read [the portrait study](../../preproduction/stage7/skykeep/followup/README.md) and [its prototype CSS](../../../scripts/stage7-skykeep/followup/portrait.css).

**Interfaces** — Consume `projectRestoreSeals(M2_CREST_MANIFEST, sim.found, sim.durableFound)` from `src/game/course-rules.ts`. Keep `inlay(state: SealProjection["state"])`, `HudBar`, `CueLane` and their existing events. Produce `return` for ART/SK-V05 and the moving HUD checks for ART/SK-V06.

- [ ] Add `denied with history`. Capture the following **four distinct images at the same return pose** with Pip grounded at (0, 0.58, 16), yaw 0. Use the exact state keys from `scripts/stage7-assets/coverage.mjs`. Test `assert.equal(coveredFaces.length, 0)` including the beacon. Run `node scripts/skykeep/review.mjs --case return` and record the current portrait intersections.

| Evidence state   | Session / durable               | Facade and HUD expectation                                                                      |
| ---------------- | ------------------------------- | ----------------------------------------------------------------------------------------------- |
| `nothing earned` | None / none                     | Eleven cut stone sockets, dark compass, no warning                                              |
| `pending`        | Courtyard / none                | Open brass corners, dark center, pending outline, “Not saved yet”                               |
| `durable`        | Courtyard / Courtyard           | Filled brass insert, lit compass center, no pending label                                       |
| `denied save`    | Courtyard + Lookout / Courtyard | Courtyard stays lit, Lookout shows corners only, compass stays lit, full warning and Retry save |

- [ ] Keep the 6+5 layout on `RESTORE_FACADE` at z=−11.88 and the four-point beacon at (0, 6.3, −11.88). Cut recessed facets for inactive stone, discontinuous corners for pending, full reflective brass for durable. Use value and shape even without animation. Preserve ID-based refresh when two saves have equal totals. Check all eleven positions individually and together.
- [ ] Branch from the denied return. Reload without retry and confirm only the earlier durable crest survives. In a fresh denial, retry successfully, check the journal and reload with both inserts lit. Include a denied first save with no durable history. No scene effect may imply a successful write.
- [ ] Scope real HUD elements with `hud.courseId === "keep" && hud.mode === "play" && !hud.pendingConfirm` and a portrait media query. Put course, health and counts on the left, Pause and the warning on the right, each column ≤90 CSS px. At height ≤650 px wrap the hint beside Cam. Preserve the eight health segments, safe insets, Enter, “Not saved yet”, “Retry save”, focus order and announcements. Remove the treatment on rotation, dialogs and course changes.
- [ ] Repeat `return` and `west`. Test 320×568, 360×800, 375×667, 390×844, 393×852 with 47 px top inset, 430×932 with 59 px, plus 844×390 and desktop controls. Require clear tile rectangles, visible feet and cue, reachable nonoverlapping targets ≥44 × 44 CSS px, normal text contrast ≥4.5 to 1, large text and controls ≥3 to 1 and desktop HUD union ≤20%. Recheck in motion in Tasks 6–7. The earlier waiver covers the two studies only.
- [ ] **First playable review** — Start at the title with the real wordmark and HUD. Walk to G1 at zero crests. Return after earning a crest and find the changed insert without magnification. Save paired clips, failures and the owner's visual observations separately from the test log.

### Task 6 · Finish the crate climb and prove the roof landing

**Files** — Modify `src/game/art/terrain.ts`, `src/game/art/terrain-paint.ts`, `src/game/art/skykeep.ts` and `src/game/render.ts`. Extend `src/game/art/terrain-geometry.test.ts`, `src/game/camera-campaign.test.ts` and `scripts/skykeep/review.mjs`. Use `src/game/art/pip-rig.test.ts` as the posed-model reference.

**Interfaces** — Keep `terrainGeometry(course: Level["id"], solids: readonly Solid[], omitBasin = false)`. Add `paints.crateTop(): HTMLCanvasElement` and a Keep-only `addRoofPost(root: THREE.Group, prop: Extract<Prop, { k: "post" }>, finish: MaterialFactory): (state: Sim) => void` in `skykeep.ts`. Produce `roof` for SK-R03, ART/SK-V02 and ART/SK-V03.

- [ ] Test `crate tops` with `assert.equal(batches.get("crateTop")?.index?.count, 18)` for three two-triangle tops. Assert signed corners and no brace on any +Y face. Run `npm run test:game` and observe the missing role. Keep the existing tests for the shared Meadow batches.
- [ ] Paint K04–K06 as separate 1.4 × 1.4 tops at y=1.1, 2.2 and 3.3. Use directional board grain, inset pegs, end grain and wear at the corners, with cross braces confined to the sides. Select `crateTop` for Keep crate face 2 in `paintFor`. Keep cap highlights inside the exact 4.4 × 2.9 K07 ledge at y=4.15. Check the next landing from each approach with k6 and k7 present and collected.
- [ ] Add `roof through touchdown`. The existing campaign acquires `keep-roof` airborne at tick 1941 and returns before touchdown. In a **test-only** observer, stop `cameraCampaign` at the first roof pickup in each of `smart` and `free`. Resume that Sim with a fresh neutral Input through 2010, call `applyRecordedCommand(sim, "continue")` from `src/game/replay-recording.ts` before 2011 and step through 2115. Use `beginFrame()`, `sim.step(1 / 60, true, input)` and `clearEdges()` each tick. Omit the campaign's pause and return. Assert `assert.equal(firstSupport7, 2016)` and grounded support 7 for all 100 ticks from 2016 through 2115. Keep the original campaign unchanged.
- [ ] Run `node scripts/skykeep/review.mjs --case roof` before changing the post. Apply the actual `World.sync` yaw, pitch, scale and sole offset to posed Pip vertices. Compare them with the post's 0.55 × 0.08 × 0.55 cap and 0.9-high shaft through ticks 2013–2016. A CPU intersection was observed in this window. Confirm its visible extent with moving side and close-camera views. Record the untouched route and crest card separately.
- [ ] Proposed remedy, subject to visual review — retain the crafted timber post at (−12.2, 4.15, −11) before collection. When `state.found.has("keep-roof")` becomes true, replace the raised piece with a flush inlaid socket on the same sync. Avoid new solidity or save state. Skip the old `addProp` post only in illustrated Keep. Preserve Meadow's short post, graybox and post restoration on a new game.
- [ ] Rerun `npm run test:game` and `roof`. Require no visible body intersection before or after pickup, no raised remnant on pending or saved return, both soles readable on landing, correct landing disc and a clear wall-side turn. If the raised piece still intersects before acquisition, use the flush socket throughout and repeat the approach.

### Task 7 · Complete the optional routes, practice yard and perimeter

**Files** — Modify `src/game/art/terrain.ts`, `src/game/art/terrain-paint.ts`, `src/game/art/skykeep.ts` and `src/game/render.ts`. Check `src/game/art/collectibles.ts` and `src/game/camera-cover.ts`. Test in `src/game/art/terrain-geometry.test.ts`, `src/game/skykeep-b1.test.ts` and `scripts/skykeep/review.mjs`.

**Interfaces** — Consume `m2Courtyard`, `m2Lookout`, `m2WallPractice` and `m2LongPractice` from `src/game/m2-routes.ts`. Reuse `orchardAnchors(LEVELS.keep)` and `addTerrain`. Produce `practice` with separate wall and pad sequences plus two optional crest routes.

- [ ] Add `two walls` and `two pads`. Collect successive distinct wall kicks and unique grounded supports in order. Check `assert.deepEqual(contactSupports, [13, 14])` for the first alternating pair, `assert.deepEqual(groundSupports, [0, 11, 12])` for the legal jump from the courtyard and `assert.equal(miss.support, 0)` on recovery. Test three visible stripe inlays, one wall cue and one direction marker, each at its signed anchor. Run `node scripts/skykeep/review.mjs --case practice` and record the missing finishes and occlusions.
- [ ] **SK-R02 and SK-R04** — Frame k1 and `keep-courtyard` between the west plants. Carry limestone edging across KP01–KP03 at y=0.75, 1.5 and 2.25 toward `keep-lookout`. Check `assert.deepEqual(lookoutSupports, [0, 8, 9, 10])` on the recorded route. Collect both on independent fresh routes. Preserve alternate legal approaches. Check the gold stamp, four-point crest, collection effect, disappearance and return to the corresponding wall tile.
- [ ] **SK-R06 · ART/SK-V07a** — Give KP06/KP07 distinct broad contact faces, subtle vertical tooling and a flush wall-kick symbol. Leave the 2.8-unit corridor and both exits clear. Show contacts on both walls, same-wall rejection, alternate kicks, manual orbit, camera reset and escape. Verify no decorative wall reads as another kick surface.
- [ ] **SK-R05 · ART/SK-V07b** — Give KP04/KP05 parallel boards, end grain, recessed fixings and a darker underside. Keep both 3.2 × 3.2 tops at y=0.75 with a 1.8-unit gap. Inlay the three stripes at x=19.5 and z=17, 15.84 and 12. Transfer the remaining illustrated Keep markers out of `addProp` without duplicating them. Record launch, landing, braking and a miss onto K00. Grounded and coyote long jumps qualify. Walking, ordinary jumps, dives and pounds do not. No saved reward.
- [ ] Finish the four tree and three shrub silhouettes using approved shared shapes, variation in leaf layers, trunk contact and ground wear. Keep the existing anchors, including the tree by KP05. Check all sides of K00, the roof view, the camera between a canopy and Pip, and a fast turn at both pads. Use existing instancing and cover registration. Avoid changing Meadow placements or its atlas without shared approval.
- [ ] Rerun `npm run test:game` and `practice`. Require seven placements, distinct wall and pad evidence, a clear landing disc on support, no disc over a void, and readable feet with real touch controls. Check all seven gold coins and all three Keep crests during the full tour. Verify the quiet silhouettes, boot contact, coin stamps, crest points and pickup, landing and hurt effects at normal distance using existing feedback fixtures where needed. Run again with reduced motion and audio off.

### Task 8 · Qualify the renderer, loading and transfer costs

**Files** — Extend `scripts/playable-art.e2e.mjs` and `scripts/skykeep/pack.test.mjs`. Inspect `src/game/render.ts`, `src/game/art/skykeep-opening.ts` and `src/game/art/skykeep.ts`. Use the [horizon study](../../preproduction/skykeep-opening/README.md#horizon-study) and [transfer allocation](../../preproduction/visual-bible-v0.3/data/transfer-budgets.proposed.json).

**Interfaces** — `World.load(sim)` mounts the course. `World.sync(sim, dt)` updates it. `disposeLevel()` cancels outstanding loads and releases course resources. Retain the world-owned finish cache until `World.dispose()`. Produce per-build failure, resource, byte and device reports.

- [ ] Extend `leave during load`. Delay each new asset, leave Keep mid-request, finish the stale request during Meadow, then revisit. Assert `assert.equal(staleKeepRoots, 0)` away and `assert.equal(liveBasinCount, 1)` on return. Corrupt one payload at a time. Test context loss, recovery and reduced motion via both system and game preferences. Run `node scripts/playable-art.e2e.mjs http://127.0.0.1:8080 artifacts/game-qa/skykeep/review/lifecycle-01` with a fresh output suffix each time.
- [ ] Fix ownership or abort handling if a negative test fails. Rerun the command. A deliberate fault must leave a playable, identifiable fallback. Ordinary entry must show the intended hero and `data-skykeep="illustrated"`, with no stale art, console errors or leaked textures. Track geometry, texture and program counts through warmup, 20 transitions and five remounts. Require a stable warmed plateau.
- [ ] Reconcile raw inventory with actual cold requests. Current `basin.glb` 192,528 + `greensward.webp` 224,430 + `stonework.webp` 74,116 = **491,074 bytes**, leaving 8,926 against the 500,000-byte planning allocation. Reuse the stonework, instanced geometry and painted motifs first. Report the added JS, CSS, textures, decoded memory, draw calls and triangles. Charge cached shared assets only once. Include any delivery code in startup and any new file in the unique-art report.
- [ ] Compare Original, Clouds and Islands locally at spawn, west turn and the roof. Clouds adds 8,102 bytes for a raw total of 499,176. Islands adds 134,912 for 625,986. Check separation from Pip and landings, seams and turning motion. Record the recommended option. Keep Original in the candidate unless a change to M2-G02 and measured cost are approved. Distant scenery must never suggest a playable route.
- [ ] Measure the integrated build on reference hardware. At 10 Mbps and 100 ms, target compressed startup ≤3,000,000 bytes including 500,000 Keep, 450,000 shared and 350,000 hero, and ≤4,000,000 per uncached course. Target title/hub p75 ≤3/5 s and warm/cold transition p95 ≤2/5 s. Measure traversal against Task 1's desktop and phone frame targets. Retain p50/p95/p99 intervals, CPU submission, GPU measurements where available, and decode and upload costs. Report outliers, transfer and frame timing separately. Simplify optional detail before requesting any reallocation.

### Task 9 · Assemble evidence and present the playable build

**Files** — Use `scripts/alpha-verify.mjs`, `scripts/skykeep/views.mjs`, `scripts/skykeep/review.mjs` and `scripts/stage7-assets/decisions.mjs`. Prepare `docs/verification/skykeep-visual-review.md` for the exact candidate. Update approved evidence fields in `docs/preproduction/stage7/asset-inventory.json` only from verified records.

**Interfaces** — Deliver a playable build, versioned originals and runtime files, a route-to-shot index, the technical results and a separate owner verdict. Record results as passed, failed, skipped or inconclusive. Keep visual objections and technical defects separate.

- [ ] Run the focused checks below from the root. Install the isolated validator dependencies first with `npm ci --prefix scripts/stage7-assets --ignore-scripts` if absent. Expect zero failures, zero inventory findings, a valid basin and an unchanged freeze covering four courses and 14 legal replays.

```sh
npm run typecheck
npm run test:game
node --test scripts/skykeep/pack.test.mjs scripts/skykeep/review.test.mjs scripts/stage7-assets/catalog.test.mjs
node scripts/skykeep/pack.mjs --check
node scripts/stage7-assets/inventory.mjs --gate
npm run asset:check
npm run freeze:graybox
```

- [ ] With the candidate dev server running, run `node scripts/skykeep/views.mjs --out artifacts/game-qa/skykeep/review/candidate-01` and `node scripts/skykeep/review.mjs --case all`. Use a fresh suffix for each repeat. Require the same 15 solids, 20 camera plates at 1280×800, 1920×1080, 390×844 and 844×390, and lawn density ≥180 texels per unit. Canvas plates alone cannot establish HUD visibility.
- [ ] Compare illustrated, graybox and deliberate fallback gameplay traces on the same inputs. Require identical support, progress, gate, health and save outcomes. Run `npm run verify:m2` on a clean, isolated candidate SHA with Node 22 and no local environment files. This includes the build, typecheck, full test suite and M2 camera and UI checks. Inspect the actual development and production-preview screenshots and console results, UI checks, camera checks and legal eleven-crest replay through reload. Record failed, skipped or inconclusive checks separately.
- [ ] Check all eight ART cases below with the actual default and lowest supported profiles, grayscale and color, desktop and physical phone in both orientations. Include keyboard/mouse, controller and touch, motion and audio-off observations. Record actual settings. Emulation checks layout only. A fixed target projection cannot establish a successful jump.

| Required evidence | Where to look                                        | Reject if                                                     |
| ----------------- | ---------------------------------------------------- | ------------------------------------------------------------- |
| ART/SK-V01        | Task 3 · SK-R01, grounded arrival through Enter      | First turn relies on the late hint                            |
| ART/SK-V02        | Task 6 · SK-R03, three crate approaches              | A brace reads as support or the next top disappears           |
| ART/SK-V03        | Task 6 · SK-R03, pickup through K07 contact and turn | Clip, hidden feet, unsupported edge or missing touchdown      |
| ART/SK-V04        | Task 4 · G1/G2/G3, thresholds and return             | Hue alone carries identity, wrong cost or apparent tunnel     |
| ART/SK-V05        | Task 5 · four matching return poses and retry/reload | False durability, lost warning or missing previously lit tile |
| ART/SK-V06        | Tasks 3 and 5 · arrival with live HUD and controls   | Covered route, unreadable cue or unreachable action           |
| ART/SK-V07a       | Task 7 · SK-R06, wall contacts and exit              | False wall, trapped camera or missing contact                 |
| ART/SK-V07b       | Task 7 · SK-R05, launch, landing and miss            | False edge, hidden pad, tree obstruction or unsafe recovery   |

- [ ] Attach SK-R02 and SK-R04 clips to the restoration evidence. Keep GEOM/SK-V04 and GEOM/SK-V05 as wall and pad geometry checks and GEOM/SK-V06 as the written return follow-up. Preserve all original identifiers.
- [ ] For each delivered ID, reconcile source/runtime paths and hashes, provenance, license, credit, rights record, role, actual binding, raw and transferred bytes, transfer record, materials, triangles, signed geometry and hashed captures. Bind all four restoration images to distinct states. Keep shared rows open until their source and all required shots in other courses are evidenced. Rerun the inventory gate.
- [ ] **Owner review** — Open the fully illustrated build through normal entry before showing studies or explaining changes. Ask what makes the player want to pick up the controls. Then show matched before/after views, a moving HUD sequence and the originals. Record build SHA, asset versions, in-game locations, specific reaction, objections and verdict. For any failure, reopen the owning task and repeat affected evidence on the revised build.

**Completion rule** — Close M2-07 only when the approved kit is integrated and licensed, all eight cases and six routes have matching evidence, restoration is state-safe, the device and technical checks support the claim and the owner accepts the visuals in play. An unintended fallback, missing state, unresolved visual objection or unverified dependency keeps the affected work open. Record ART-02's playable verdict separately. This plan grants no production, publication or release authorization.
