# Ember Stair

<!-- M3 living production register -->

**Priority 5.2 and 5.3 · Integrated M3 · 21 December 2026 UTC**

The work continues from local merge b07941f with the tooling merged through 4189c24. Both sides keep all seven visibility and interaction repairs, the brush worker and its file fallback. The 16-crest route, Save V2 and both cameras stay in force. Qualification is paused. Owner review remains open.

[Outstanding production work](Outstanding-production.md) · Merged source at scope review c27e2f9e8c0a801104bf1007b8eb7d1e5bae50fb.

[Comparison evidence](World-views.md)

Isolated local comparison 74a1c21f5f977ab9cefce68ba08135800f055dc0 · Integrated browser output f38bd5cb1859306f4fb17283fe80ee8223def1d3e59a92b54c9f43a423e43f7d.

[Working production backlog](Full-course-production.md) · [Historical views](Refinements.md) · [Proposals](#production-proposals)

### Current production register

The dated entries below the register describe their own candidates. All original recommendations remain in [Proposed production work](#production-proposals).

The first column follows the proposal order. The source assessment describes the game at reconciliation. Each row has **owner acceptance open**. Physical and independent visual review remain outstanding. Earlier decisions retain their original scope. Repeated costs belong to a shared switch. A context view shows a retained item with its surroundings.

| Work item | Proposal · source assessment | Implementation or next action | Editable source · runtime | Comparison · progress | Verification · cost | Dependency · remaining work |
| --- | --- | --- | --- | --- | --- | --- |
| <a id="production-e01"></a>E01 · [Basalt and brick](#asset-terrain-ember-basalt) | Refine · Ready to refine | Soot frames the vents. Copper collars and metal returns sit below the safe ivory caps. | [forge-finish.ts](../../src/game/art/forge-finish.ts), [metalwork.ts](../../src/game/art/metalwork.ts), [ember.ts](../../src/game/art/ember.ts) · Alternate trim in the existing batch plus level-local brick color. | Furnace doors · Implemented | [Paired view](World-views.md#kilnwork) · 13 matched views at 1605fc5. The curated gallery contains 4 matched pairs across 4 scenes. · 0 draws, +4856 triangles.  | Inward faces on 1 and 2, 7 and 8, 17 and 18. · Review the kick sightlines in rapid wall play. Keep attention on the opposite mark and Pip in shadow. |
| <a id="production-e02"></a>E02 · [Safe treads](#asset-ember-treads) | Retain · Satisfied in source | The pale tops, notches and safe sides retain the authored extent. Hot ornament remains below the tread. | [forge-finish.ts](../../src/game/art/forge-finish.ts), [ember.ts](../../src/game/content/ember.ts) · Ivory stair caps | Furnace doors · Retained | [Context](World-views.md#kilnwork) · Tests 42, 376 and 379 cover tread fit and separation from hot details. Also reviewed in grayscale. · No added runtime work for the retained item. | Fixed steps and both Vault lips · Check the far lip under bright light. |
| <a id="production-e03"></a>E03 · [Repeated decorative emblems](#asset-ember-shafts) | Replace · Replacement art | Selected ornament gives way to hinged doors with barred fires. The double flues distinguish Twin Chimneys. | [forge-finish.ts](../../src/game/art/forge-finish.ts), [metalwork.ts](../../src/game/art/metalwork.ts), [ember.ts](../../src/game/art/ember.ts) · Alternate trim in the existing batch plus level-local brick color. | Furnace doors · Implemented | [Paired view](World-views.md#kilnwork) · 13 matched views at 1605fc5. The curated gallery contains 4 matched pairs across 4 scenes. · 0 draws, +4856 triangles.  | Inward faces on 1 and 2, 7 and 8, 17 and 18. · Review the kick sightlines in rapid wall play. Keep attention on the opposite mark and Pip in shadow. |
| <a id="production-e04"></a>E04 · [Kick plates and launch paint](#asset-prop-ember-wall-chevron) | Retain · Satisfied in source | The original engraved contacts, long stripes and dashed launch marks still identify the six faces. | [forge-finish.ts](../../src/game/art/forge-finish.ts), [ember.ts](../../src/game/content/ember.ts) · Walls 1/2, 7/8 and 17/18 | Furnace doors · Retained | [Context](World-views.md#kilnwork) · Opposite approaches, a late kick, both chimneys and recovery were matched against the input traces. · No added runtime work for the retained item. | Kick planes and original input windows · Check legibility at the instant of contact on hardware. |
| <a id="production-e05"></a>E05 · [Shaft surrounds](#asset-ember-shafts) | Refine · Ready to refine | Recessed metal piers frame the flue walls. The centre of each existing kick painting stays clear. | [forge-finish.ts](../../src/game/art/forge-finish.ts), [metalwork.ts](../../src/game/art/metalwork.ts), [ember.ts](../../src/game/art/ember.ts) · Alternate trim in the existing batch plus level-local brick color. | Furnace doors · Implemented | [Paired view](World-views.md#kilnwork) · 13 matched views at 1605fc5. The curated gallery contains 4 matched pairs across 4 scenes. · 0 draws, +4856 triangles.  | Inward faces on 1 and 2, 7 and 8, 17 and 18. · Review the kick sightlines in rapid wall play. Keep attention on the opposite mark and Pip in shadow. |
| <a id="production-e06"></a>E06 · [Lava and banks](#asset-prop-ember-lava-surface) | Refine · Ready to refine | A broad current moves between fixed banks of crust. Narrow fissures break up the channels without changing a hazard edge. | [molten-rock.ts](../../src/game/art/molten-rock.ts), [heat.ts](../../src/game/art/heat.ts), [metalwork.ts](../../src/game/art/metalwork.ts), [forge-finish.ts](../../src/game/art/forge-finish.ts), [render.ts](../../src/game/render.ts) · Existing 90-unit plane at Y 0.08 and optional high shimmer. The damage plane remains 0.42. | Molten rock · Implemented | [Paired view](World-views.md#magma) · 42 matched views at 1605fc5, bb2226f. The curated gallery contains 15 matched pairs across 4 scenes. · 0 draws, +984 triangles. Includes high and Performance grayscale captures. | No new texture or scene capture. · Review heat on a device. Two isolated regions changed by 322 to 426 pixels with movement and remained identical across nine reduced-motion intervals. |
| <a id="production-e07"></a>E07 · [Reflected heat](#asset-ember-glow) | Refine · Ready to refine | The low brick courses pick up the contact glow. Heat distortion retains the existing graphics limit. | [molten-rock.ts](../../src/game/art/molten-rock.ts), [heat.ts](../../src/game/art/heat.ts), [metalwork.ts](../../src/game/art/metalwork.ts), [forge-finish.ts](../../src/game/art/forge-finish.ts), [render.ts](../../src/game/render.ts) · Existing 90-unit plane at Y 0.08 and optional high shimmer. The damage plane remains 0.42. | Molten rock · Implemented | [Paired view](World-views.md#magma) · 42 matched views at 1605fc5, bb2226f. The curated gallery contains 15 matched pairs across 4 scenes. · 0 draws, +984 triangles. Includes high and Performance grayscale captures. | No new texture or scene capture. · Review heat on a device. Two isolated regions changed by 322 to 426 pixels with movement and remained identical across nine reduced-motion intervals. |
| <a id="production-e08"></a>E08 · [Vault and anvil](#asset-ember-anvil) | Refine · Ready to refine | A worn striking face, metal foot, fasteners and stamped plate anchor the Vault above its original safe landing. | [metalwork.ts](../../src/game/art/metalwork.ts), [forge-finish.ts](../../src/game/art/forge-finish.ts), [ember.ts](../../src/game/art/ember.ts) · Existing engraving and batch of metal details on support 9. Local vertex color on support 13. | The anvil · Implemented | [Paired view](World-views.md#hearth) · 24 matched views at 1605fc5, e143a24. The curated gallery contains 3 matched pairs across 3 scenes. · 0 draws, +152 to +716 triangles. Both press heads and the impression on the floor use the existing batch. | Original fork eligibility and both exits. · Review the gallery in bright light and inspect the exit signs in hand. |
| <a id="production-e09"></a>E09 · [Cinder Alcove](#asset-ember-cinder) | Refine · Ready to refine | A cooler violet reflection on the inner wall separates the Cinder Alcove from the main forge. | [metalwork.ts](../../src/game/art/metalwork.ts), [forge-finish.ts](../../src/game/art/forge-finish.ts), [ember.ts](../../src/game/art/ember.ts) · Existing engraving and batch of metal details on support 9. Local vertex color on support 13. | The anvil · Implemented | [Paired view](World-views.md#hearth) · 24 matched views at 1605fc5, e143a24. The curated gallery contains 3 matched pairs across 3 scenes. · 0 draws, +152 to +716 triangles. Both press heads and the impression on the floor use the existing batch. | Original fork eligibility and both exits. · Review the gallery in bright light and inspect the exit signs in hand. |
| <a id="production-e10"></a>E10 · [Reds reward](#asset-ember-altar) | Refine · Kit dependency | Hammer stamp and eight dark lugs frame the counted stones in the iron press. The eight triggers are unchanged. | [waymarks.ts](../../src/game/art/waymarks.ts), [render.ts](../../src/game/render.ts) · The original home, ranks and ruby instances drive the surround. The return ornament may rest. | Road to Skykeep · Implemented | [Paired view](World-views.md#wayposts) · 13 matched views at 439bdc9, e143a24. The curated gallery contains 3 matched pairs across 3 scenes. · +1 to +2 draws, +96 to +240 triangles. The stamp and lugs fit the same metal batch. Verified the empty altar and seven and eight occupied wells on both color and grayscale routes. | Live checkpoint rank and current count of red coins. · Compare the eight occupied iron wells at the Ember red altar on a physical phone. Keep the crest and hazard boundaries distinct. |
| <a id="production-e11"></a>E11 · [Caldera](#asset-ember-caldera) | Refine · Ready to refine | A layered apron of ash slopes and vents sits below the far ridges. Openings in the ridge preserve the sightline to the next tread. | [cinders.ts](../../src/game/art/cinders.ts), [skyline.ts](../../src/game/art/skyline.ts), [forge-finish.ts](../../src/game/art/forge-finish.ts), [forge-finish.test.ts](../../src/game/art/forge-finish.test.ts), [render.ts](../../src/game/render.ts) · One rock apron below the skyline. Hand-placed openings keep the kiln runs legible. The smaller mesh stays in use at Performance. | Broken basalt · Implemented | [Paired view](World-views.md#badlands) · 26 matched views at 81eeacb. The curated gallery contains 2 matched pairs across 2 scenes. · +1 draw, +3141 to +3225 triangles. The cut pass adds 1,152 triangles within the existing bank draw and none to Performance. The three scenery-off controls show zero changed pixels in the measurement region. | Optional horizon and the established lava perimeter. No rock enters the playable volumes. · Check contrast in hand during fast traversal. Hold heat at its original High setting pending hardware checks. |
| <a id="production-e12"></a>E12 · [Forge machinery](#asset-ember-vault) | Create · Original art | Four distant works share a pair of meshing wheels, articulated crank, bellows, overhead chain, stack and drifting exhaust. The pleats and shaft follow one drive. | [bellows.ts](../../src/game/art/bellows.ts), [forge-finish.test.ts](../../src/game/art/forge-finish.test.ts), [render.ts](../../src/game/render.ts) · One instanced machinery draw. The optional exhaust takes another. Both follow the existing horizon preference. | Forge machinery · Implemented | [Paired view](World-views.md#mill) · 54 matched views at bb2226f. The curated gallery contains 17 matched pairs across 2 scenes. · +1 to +2 draws, +4240 to +4564 triangles.  | Optional scenery and wind. A fixed open bellows survives reduced motion. · Review the subdued turning rate on an actual display. The sampled bellows moved by 1,891 to 3,956 pixels with motion enabled. |
| <a id="production-e13"></a>E13 · [Volcanic formations](#asset-ember-caldera) | Create · Original art | Fractured columns with inward seams rise out of the lava. Fine cooling channels disappear at Performance. | [cinders.ts](../../src/game/art/cinders.ts), [skyline.ts](../../src/game/art/skyline.ts), [forge-finish.ts](../../src/game/art/forge-finish.ts), [forge-finish.test.ts](../../src/game/art/forge-finish.test.ts), [render.ts](../../src/game/render.ts) · One rock apron below the skyline. Hand-placed openings keep the kiln runs legible. The smaller mesh stays in use at Performance. | Broken basalt · Implemented | [Paired view](World-views.md#badlands) · 26 matched views at 81eeacb. The curated gallery contains 2 matched pairs across 2 scenes. · +1 draw, +3141 to +3225 triangles. The cut pass adds 1,152 triangles within the existing bank draw and none to Performance. The three scenery-off controls show zero changed pixels in the measurement region. | Optional horizon and the established lava perimeter. No rock enters the playable volumes. · Check contrast in hand during fast traversal. Hold heat at its original High setting pending hardware checks. |

### Shared work in this area

[Shared implementation, costs and outstanding checks](Shared-assets.md#current-production-register) · [Light and footing](World-views.md#grounding) · [Cut coins and crests](World-views.md#minting) · [Pip’s hand stitching](World-views.md#courierDetail) · [Scarf and tail](World-views.md#courierMotion) · [Sparks at the boots](World-views.md#footwork) · [Marks on the road](World-views.md#signals) · [Paper streamers](World-views.md#confetti) · [Course miniatures](World-views.md#fieldGuide) · [Hearts and wayfinding](World-views.md#routeCard) · [Crest ribbons](World-views.md#prizes) · [Air and distance](World-views.md#quality)

### Register history

- 21 December 2026 UTC · Reviewed 13 entries against the merged implementation, including the worker. Original proposals, decisions and prior results remain below.
- 21 December 2026 UTC · Applied light, cut metal and socket surrounds to the merged game. Compared 13 frames across three controls and the integrated view on 439bdc9. Repeated the browser run after the prior closing identity check lost its connection.
- 21 December 2026 UTC · 1605fc5 · Replaced ornamental kiln fronts with fireboxes and paired flues. Reviewed the living lava, shaft and Vault in play. A Performance landscape grayscale capture keeps the cap and kick arrows distinct. Pip is dark in the shaft. The first stationary reduced-motion attempt selected a disabled camera and stopped before capture. Repeat in Free.
- 21 December 2026 UTC · bb2226f · Added basalt and a working forge drive. The first column clearance failed. The revised bank stands over 4.5 units behind the route. In nine fixed-camera intervals the bellows and molten rock moved every time. Neither region changed above the 12-level threshold with reduced motion. See kiln02 motion receipts. A separate summit scouting run used the wrong deck phase. It is excluded and a 159-frame wait now aligns the new Crown route.
- 21 December 2026 UTC · fb72b7c to 2ee8574 · Added surface strokes, wall impacts, pickup signals and split crest streamers. Replaced faint side-on kick marks, oversized red glints and a salute occluded by the distant hills. Replayed a stomp, damage and a real fall back to checkpoint 1. The stationary effects checks showed no new pixels above threshold in reduced motion. The earlier attempts remain in step01–03.
- 21 December 2026 UTC · cc684bc · Kept the 348,208-byte courier. Fine stitchwork and a quieter cheek pass replace the earlier bright welt. Compared the held title, run, slide, landing, wall kicks, damage, grip, fall and salute to the merged art. The first ledge replay revealed a fingertip gap and a hidden lip. Both are tracked separately.
- 21 December 2026 UTC · 3331e7a · Confirmed fingertip contact on both hands with the skinned export. The first catch exposed a camera cut through the wood. A second comparison exposed a steep orbit fade. The settled edge now stays under the paws on an overhead turn. Added five Blender landmarks, a compass, separate journal seals and an engraved life meter. Both browser touch layouts passed the 64 px thumb mask, tap, hold and combo checks. The controlled journal comparisons now match keyboard focus.
- 21 December 2026 UTC · 45ec154 · Set the receipt beside the summit, separated the waiting, warning and confirmed stamps, and illustrated both pages of credits. Tested all 16 earned ribbons in order, a failed readback and a throwing write, retry and fresh entry with 13 or 16 saved. A sideways scroll in portrait credits and an off-panel button on the 640 × 360 collection view led to two layout revisions. Initial resize-only images used stale capture dimensions and are excluded from visual judgement.
- 21 December 2026 UTC · 87846ac and 992f638 · Clipped off-camera sky strokes in their original drawing order and added wind-driven cirrus and reflected haze. A fresh thirteen-crest victory, reload, remaining three red routes, separate completion and second reload passed in Smart and Free. Reduced motion persisted in the latter run. Checked reward placement during a failed readback, recovery and all 16 earned crests on two phone layouts.
- 21 December 2026 UTC · 17354f9 · Set a four-part sky chart into the blue vaults and finished the ruined observatories. Replayed both returns to the plaza, then checked the cut coins on a fresh run to the summit. The earlier replay from a saved Vault reached a different carriage phase. That miss remains recorded separately. Checked a close sequence of Pip blinking and the four fountain arcs in normal and reduced motion.
- 21 December 2026 UTC · e143a24 · Reworked the two press heads and the iron socket plate. Compared the same empty plate and the transition from seven to eight reds, including a gray run at Performance. From the saved Vault, a replay waited 182 simulation steps on the first Crown floor to match the original carriage cycle. It reached the summit. The earlier failed replay remains on record. No change to the live course clock.
- 21 December 2026 UTC · 81eeacb · Added tapered fractures to the basalt alongside the Alcove. The folded perimeter remains identical. The new faces stay outside play and share the bank draw. Compared both cameras, grayscale, reduced motion and a clear horizon.
- 21 December 2026 UTC · 81eeacb · Replayed 25 alternative approaches in 36 sets and 425 matching pairs. Recovered an editable K03 scene from the original recipe. Blender 4.5.17 reproduced the exact raw bytes. Reopened the reconstruction and checked the runtime faces and paint. The 74a1c21 test copy includes the newer 4189c24 tooling with all 95 art paths preserved. Both camera tours and returns through 13 to 16 saved passed. The combined check flagged the canvas reset for clarification. Prior physical, timing and acceptance checks remain open.
- 21 December 2026 UTC · 74a1c21 · Completed ten matched survey groups and the two touch ledge approaches. Curated 791 matched pairs across all 50 comparison choices. Kept the recorded output intact. The branch canvases reset at their original sizes and the game check passed typechecking, lint and 779 tests. The exploratory enlarged-text pass identified clipping in the short pending-save journal and credits. The next presentation pass and all held qualification requirements stay open.
- 21 December 2026 UTC · c27e2f9 · Merged the illustrated production checkpoint into main and verified the remote ref. Scoped the outstanding production packages with the 88 reviewed rows and preserved their dispositions. Corrected A08 because both Crown carriages already use the shared timber joint. Identified the remaining presentation, pickup, motion, restoration evidence, zone review, provenance and held qualification work.

<!-- End M3 living production register -->

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · [Meadow Rise](Meadow-Rise.md) · [Ring Isles](Ring-Isles.md) · **Ember Stair** · [Crown of Skykeep](Crown-of-Skykeep.md)

[Proposed production work](#production-proposals) · [Shared art and effects](Shared-assets.md#production-proposals)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Earlier matched views](Comparisons.md) · [41 earlier art comparisons](Switches.md) · [Shared assets](Shared-assets.md) · [Qualification](Qualification.md)

**Let the heat fill the depths while the way up stays clear.**

STARSTEP · M3 · Priority 5 · Course art · Forge ascent · `ember` <br>
**Implemented · Source 9d41e95 · Views 084ea9b · Qualification deferred** · 20 December 2026 Chicago · 21 December UTC <br>
4 crests · 8 gold and 8 red coins · 2 checkpoints · 19 solids

## 1. Purpose and player experience

Teach the player to identify safe stone above a live hazard and choose the next kick while airborne. The optional alcove and twin shaft must remain discoverable in the same visual language.

> **Next playtest** — Can a player choose the next wall and see the safe lip while Pip is airborne above lava?

## 2. Visual identity and artistic direction

**A miniature forge built by hand.** Cool basalt and terracotta surround a golden furnace. Pale ivory treads cap the safe route. The wall markings look cut into the masonry. A small anvil mark gives the vault its own identity.

Put the hottest light below the player. Use a continuous painted lava field with a stable pattern, even with heat effects disabled. Keep the chevrons flush and the top edge quiet. Pip’s silhouette, paws and scarf must survive the warm background.

Use the [M3 sky and lighting recipes](../STARSTEP-Graphics-Update.md#phase-2-sky-distance-and-light). Balanced and High default to the graded sky and fog; the frozen course data supplies the base values with **Course colors** off. [Living scenery](../verification/m3-living-scenery.md) animates furnace fires, smoke and embers on the shared wind clock. The lava flow is separate, and **Heat shimmer** requires active High and motion enabled.

## 3. Current production screenshots

*The latest image here comes from the illustrated comparison at `084ea9b`. Section 4 distinguishes the newer worker build.*

![Pip at checkpoint one above orange lava. A red diamond marks the left route. Gold coins and pale treads continue toward the kick walls.](Views/084ea9b-e919bfa0/Ember-Stair.png)

*The first checkpoint from an eleven-crest save. Compare the pale edge and the red turn against the lava.* <br>
[Full size](Views/084ea9b-e919bfa0/Ember-Stair.png) · [Browser receipt](Evidence/runs.md#r-f64e70b43577a5) · [Three landing pairs](Evidence/runs.md#r-f64e70b43577a5) · [Pending Ember Reds at home](Illustrated-comparisons.md#optional) · [Shared gesture cue](Illustrated-comparisons.md#thumb)

**084ea9b · After** · Windows Chrome · Smart Follow · 1280 × 800 · DPR 1 · default graphics · production Pip · `at-9645-after` · 11 earned · 11 saved. [Capture identity and matching state](Records/084ea9b-e919bfa0/Refinements.json).

### Earlier illustrated reference · dd75404

![Pip crosses toward a pale tread above the forge. Dark kiln fronts, orange fire marks and lava frame the safe route.](Views/dd75404-d5d4474f/Ember-Stair.webp)

*Read the pale tread, the dark vertical face and the hot surface below in that order. Identify the next usable wall.* <br>
[Full size](Views/dd75404-d5d4474f/Ember-Stair.webp) · [Production capture](Evidence/runs.md#r-2a6f21951e7a06) · [Same route, both finishes](Comparisons.md#ember)

Windows Chrome 159 · desktop keyboard route · 1280 × 800 · DPR 1 · Smart Follow · Balanced · After · production Pip. Input `9783` · 11 earned · 11 saved. [Frame record](Records/dd75404-d5d4474f/Frames.json) contains the pose, clock, viewport, camera, inputs, file hashes and source receipt.

![Pip between the engraved wall faces of the forge. A coin and the next chevron sit beside the upward path.](Views/dd75404-d5d4474f/Ember-Stair-10030.webp)

*The contact paint sits inside the wall pair. Review this view in motion from both sides, especially when the nearer face crosses the camera.*

[Inside the kick shaft](Views/dd75404-d5d4474f/Ember-Stair-10030.webp) · [Vault and anvil](Views/dd75404-d5d4474f/Ember-Stair-10201.webp) · [Saved Vault and portal](Views/dd75404-d5d4474f/Pages/ember-vault-after.webp)

**Before and After** <br>
[Smart 9510](Comparisons.md#smart-9510) · [Smart 9783](Comparisons.md#smart-9783) · [Smart 10030](Comparisons.md#smart-10030) · [Smart 10201](Comparisons.md#smart-10201) · [Free 9783](Comparisons.md#free-9783) · [ember vault](Comparisons.md#ember-vault) · [ember secret](Comparisons.md#ember-secret) · [ember reds](Comparisons.md#ember-reds) · [ember mastery](Comparisons.md#ember-mastery)

## 4. Current build and evidence identity

**Source revision · 21 December 2026.** `9d41e95` includes the startup and terrain changes. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Shared texture preparation](Shared-assets.md#opening-worker). The latest illustrated comparisons below still use `084ea9b`. The new build has no new visual or performance verdict.

**Source push · 21 December 2026.** [Commit `186b5d1`](Records/084ea9b-e919bfa0/Source-publication.json) on `handoff/m3-ember` has the same source tree as `084ea9b`. The playable file, screenshots and earlier test results retain their original build IDs. Qualification remains paused.

**Illustrated comparison build.** `084ea9b2a35a66fe2834ea00081df62c72989af6` · [69-file browser output](Evidence/runs.md#r-049e8e63f45ab1) · SHA-256 `e919bfa01d565a38ae39f21c0dce5d6b4bacd4693b72e95276749ff8c85dd25e`. The [archived 084ea9b game](README.md#versions) is a separate local file with SHA-256 `295f502d7c9e3e02453086a15871237848d23e80e5b282142e64e71b078d4729`. [Portable check](Evidence/runs.md#r-dc4ef9a4bef112) · [Comparison shortcuts](Evidence/runs.md#r-131f711fd83342) · [Renderer](../../src/game/render.ts) · [Controls](../../src/game/production.ts) · [Working copies](Evidence/sources.md#r-87594c297a42f4).

**Earlier evidence.** The art inventory and complete campaign receipts below belong to `dd75404e6adb2398380b380a6ca2991f466ea6bb` · output `d5d4474fa3970593c69db1fb26ca33a92da397ece1642f429d6543aa3212c162`. [Earlier M3 · dd75404](README.md#versions) · [Build identities](Records/dd75404-d5d4474f/Identity.json) · [Earlier file check](Evidence/sources.md#r-8cd504f3d43737). [The six-change intermediate build](README.md#versions) and [Seven changes](Refinements.md) keep their own identities.

**Historical view** · [Original development frame](Views/Ember-Stair.png) · [vista01 / at-9783](Evidence/runs.md#r-0146e34547c202) · [Original text, preserved verbatim](Records/dd75404-d5d4474f/Originals/Ember-Stair.md.txt). The original image matches its development capture. That session did not record a production output hash.

[Production scope](../verification/priority-5-production.md) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [Course data](../../docs/verification/m3-campaign-freeze.json) · [Earlier renderer](../../src/game/render.ts) · [Earlier switch definitions](../../src/game/production.ts) · [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json)

## 5. Complete asset inventory

**084ea9b · Presentation changes.** [Landing camera](Illustrated-comparisons.md#impact) · [Gesture feedback](Illustrated-comparisons.md#thumb) · [Clear return path](Illustrated-comparisons.md#warning) · [Sunwing medal](Illustrated-comparisons.md#medal). [Shared control and asset mapping](Refinements.md#what-changed) records related IDs, editable sources, verification and dependencies once. The 23 separately packaged resources match the earlier inventory. The table keeps the evidence for each original asset. Some changes apply on the trip home or on collection.

15 entries are maintained here, with 52 other bindings referenced below. [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json) lists 61 individual level and presentation entries for this zone, including any omitted placements. The original order ID remains visible even for a retired part.

solids 19 · props 12 · coins 16 · stars 4 · checkpoints 2 · cues 7 · returnPortal 1.

A status covers only the adjacent evidence. **Technically verified** refers to the linked check. **Visually reviewed** means Codex inspected that frame. **Planned** in the verification column leaves the individual review open. Neither establishes physical play or Henry’s acceptance. Test numbers link to the exact assertion. Source families include editable inputs, runtime files, dependencies and follow-up work. A switch name links to its comparison record.

**Local comparison controls** · [Side by side](Switches.md) · [Crosswalk](Inventory-crosswalk.md) <br>
[`masonry`](Treatments.md#switch-masonry) · [`kilns`](Treatments.md#switch-kilns) · [`lava`](Treatments.md#switch-lava) · [`vault`](Treatments.md#switch-vault)

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-terrain-ember-basalt"></a>`terrain.ember.basalt` · Refine | Implemented | Technically verified · [16](Checks.md#case-16), [21](Checks.md#case-21) · [HUD and fallbacks](Interaction.md#hud) | Band the dark basalt, terrace edges and kiln fronts. [`masonry`](Treatments.md#switch-masonry) | [`forge`](Shared-assets.md#kit-forge) · [check](Shared-assets.md#kit-forge) |
| <a name="asset-prop-ember-lava-surface"></a>`prop.ember.lava.surface` · Refine | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Ember-Stair.webp) · [Held grayscale views](Interaction.md#color) | Fit the bright seams to the existing hazard. Still render retains the pattern. [`lava`](Treatments.md#switch-lava) | [`lava`](Shared-assets.md#kit-lava) · [check](Shared-assets.md#kit-lava) |
| <a name="asset-prop-ember-wall-chevron"></a>`prop.ember.wall.chevron` · Refine | Implemented | Technically verified · [17](Checks.md#case-17) · [Held grayscale views](Interaction.md#color) | Three pairs of engraved plates at the alternating wall faces. [`kilns`](Treatments.md#switch-kilns) | [`forge`](Shared-assets.md#kit-forge) · [check](Shared-assets.md#kit-forge) |
| <a name="asset-ember-vault"></a>`ember.vault` · Author | Implemented | Technically verified · [18](Checks.md#case-18) · [frame](Views/dd75404-d5d4474f/Ember-Stair-10201.webp) | Hearth stamp surrounding the existing anvil at the original Vault. [`vault`](Treatments.md#switch-vault) | [`forge`](Shared-assets.md#kit-forge) · [check](Shared-assets.md#kit-forge) |
| <a name="asset-ember-caldera"></a>`ember.caldera` · Author | Implemented | Technically verified · [19](Checks.md#case-19) | Distant volcanic rim behind existing terrain. [`distance`](Treatments.md#switch-distance) | [`forge`](Shared-assets.md#kit-forge) · [check](Shared-assets.md#kit-forge) |
| <a name="asset-ember-heat"></a>`ember.heat` · Refine | Implemented | Technically verified · [geometry](Checks.md#geometry-ember-heat) · All 46 shimmer origins clear the support rectangles by at least 0.99 units on one axis. The visibility switch and time uniform respond. Shader appearance is open. | Optional shimmer uses the High tier with heat enabled and motion allowed. [`lava`](Treatments.md#switch-lava) | [`lava`](Shared-assets.md#kit-lava) · [check](Shared-assets.md#kit-lava) |
| <a name="asset-ember-return"></a>`ember.return` · Refine | Implemented | Technically verified · [58](Checks.md#case-58) | Keep the real activation footprint beside the forge. [`markers`](Treatments.md#switch-markers) | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-audio-ember"></a>`audio.ember` · Retain | Implemented | Technically verified · [288](Checks.md#case-288), [323](Checks.md#case-323) · Forge gain, fade and voice count with a test audio context. | Existing forge ambience and heat accents. | [`sound`](Shared-assets.md#kit-sound) · [check](Shared-assets.md#kit-sound) |
| <a name="asset-ember-treads"></a>`ember.treads` · Refine | Implemented | Technically verified · [16](Checks.md#case-16), [21](Checks.md#case-21) | Pale caps and cut edge trim on sand and brick tops. Keep the risers dark at chase distance. [`masonry`](Treatments.md#switch-masonry) | [`forge`](Shared-assets.md#kit-forge) · [check](Shared-assets.md#kit-forge) |
| <a name="asset-ember-shafts"></a>`ember.shafts` · Author | Implemented | Technically verified · [16](Checks.md#case-16), [17](Checks.md#case-17) | Kiln relief on the practice 1/2, Vault 7/8 and mastery 17/18 wall pairs. [`masonry`](Treatments.md#switch-masonry) | [`forge`](Shared-assets.md#kit-forge) · [check](Shared-assets.md#kit-forge) |
| <a name="asset-ember-cinder"></a>`ember.cinder` · Refine | Implemented | Technically verified · [21](Checks.md#case-21) | Inset gallery on supports 10–14 including the Cinder Alcove branch. [`masonry`](Treatments.md#switch-masonry) | [`forge`](Shared-assets.md#kit-forge) Check the alcove entrance and safe reverse route with heat off. |
| <a name="asset-ember-launch"></a>`ember.launch` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Ember-Stair.webp) | Three dashed jump cues and a continuous mastery stripe follow the recorded launch positions. | [`forge`](Shared-assets.md#kit-forge) · [check](Shared-assets.md#kit-forge) |
| <a name="asset-ember-altar"></a>`ember.altar` · Refine | Implemented | Technically verified · [geometry](Checks.md#geometry-ember-altar) · Eight sockets on support 5 at (−4.65, −30.2). Check visibility beside the checkpoint at speed. | Mosaic and red sockets on support 5 at the second checkpoint. [`markers`](Treatments.md#switch-markers) | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-ember-anvil"></a>`ember.anvil` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Ember-Stair-10201.webp) · The anvil is a dark floor emblem inside the copper stamp. It adds no standing obstacle. | Retain the original anvil under the new hearth stamping at the Vault. | [`forge`](Shared-assets.md#kit-forge) · [check](Shared-assets.md#kit-forge) |
| <a name="asset-ember-glow"></a>`ember.glow` · Author | Implemented | Technically verified · [19](Checks.md#case-19) | Low brick courses pick up an orange wash. Both sides of the same masonry joint use matching coordinates. [`masonry`](Treatments.md#switch-masonry) | [`forge`](Shared-assets.md#kit-forge) · [check](Shared-assets.md#kit-forge) |

### Shared and cross-zone bindings

| Shared source | Bindings used by this zone |
| --- | --- |
| [`courier`](Shared-assets.md#kit-courier) | [`hero.pip`](Shared-assets.md#asset-hero-pip) · [`hero.expression`](Shared-assets.md#asset-hero-expression) · [`hero.salute`](Shared-assets.md#asset-hero-salute) · [`hero.contact`](Shared-assets.md#asset-hero-contact) · [`hero.motion`](Shared-assets.md#asset-hero-motion) |
| [`carpentry`](Shared-assets.md#kit-carpentry) | [`prop.shared.post`](Shared-assets.md#asset-prop-shared-post) |
| [`prizes`](Shared-assets.md#kit-prizes) | [`pickup.coin`](Shared-assets.md#asset-pickup-coin) · [`pickup.coin.red`](Shared-assets.md#asset-pickup-coin-red) · [`pickup.crest`](Shared-assets.md#asset-pickup-crest) |
| [`markers`](Shared-assets.md#kit-markers) | [`marker.checkpoint`](Shared-assets.md#asset-marker-checkpoint) · [`marker.return`](Shared-assets.md#asset-marker-return) · [`marker.halo`](Shared-assets.md#asset-marker-halo) · [`marker.stripe`](Shared-assets.md#asset-marker-stripe) · [`marker.red.altar`](Shared-assets.md#asset-marker-red-altar) |
| [`feedback`](Shared-assets.md#kit-feedback) | [`fx.landing`](Shared-assets.md#asset-fx-landing) · [`fx.pickup`](Shared-assets.md#asset-fx-pickup) · [`fx.crest`](Shared-assets.md#asset-fx-crest) · [`fx.hurt`](Shared-assets.md#asset-fx-hurt) · [`fx.checkpoint`](Shared-assets.md#asset-fx-checkpoint) · [`fx.stride`](Shared-assets.md#asset-fx-stride) · [`fx.world`](Shared-assets.md#asset-fx-world) |
| [`interface`](Shared-assets.md#kit-interface) | [`ui.icons`](Shared-assets.md#asset-ui-icons) · [`M2-G05`](Shared-assets.md#asset-m2-g05) · [`library.lucide`](Shared-assets.md#asset-library-lucide) · [`ui.panels`](Shared-assets.md#asset-ui-panels) · [`ui.tally`](Shared-assets.md#asset-ui-tally) · [`ui.subtitle`](Shared-assets.md#asset-ui-subtitle) |
| [`type`](Shared-assets.md#kit-type) | [`ui.font`](Shared-assets.md#asset-ui-font) · [`font.baloo2`](Shared-assets.md#asset-font-baloo2) · [`font.outfit`](Shared-assets.md#asset-font-outfit) |
| [`sound`](Shared-assets.md#kit-sound) | [`audio.move`](Shared-assets.md#asset-audio-move) · [`audio.interact`](Shared-assets.md#asset-audio-interact) · [`audio.pickup`](Shared-assets.md#asset-audio-pickup) · [`audio.recovery`](Shared-assets.md#asset-audio-recovery) |
| [`light`](Shared-assets.md#kit-light) | [`M2-G02`](Shared-assets.md#asset-m2-g02) · [`renderer.environment`](Shared-assets.md#asset-renderer-environment) · [`library.three`](Shared-assets.md#asset-library-three) · [`renderer.shadow`](Shared-assets.md#asset-renderer-shadow) · [`renderer.atmosphere`](Shared-assets.md#asset-renderer-atmosphere) |
| [`contact`](Shared-assets.md#kit-contact) | [`M2-G03`](Shared-assets.md#asset-m2-g03) · [`renderer.contact`](Shared-assets.md#asset-renderer-contact) · [`fx.support`](Shared-assets.md#asset-fx-support) |
| [`distance`](Shared-assets.md#kit-distance) | [`renderer.distance`](Shared-assets.md#asset-renderer-distance) |
| [`quality`](Shared-assets.md#kit-quality) | [`renderer.quality`](Shared-assets.md#asset-renderer-quality) · [`renderer.fallback`](Shared-assets.md#asset-renderer-fallback) |
| [`origin`](Shared-assets.md#kit-origin) | [`renderer.origin`](Shared-assets.md#asset-renderer-origin) |
| [`wind`](Shared-assets.md#kit-wind) | [`ambient.wind`](Shared-assets.md#asset-ambient-wind) |
| [`controls`](Shared-assets.md#kit-controls) | [`ui.controls`](Shared-assets.md#asset-ui-controls) |
| [`book`](Shared-assets.md#kit-book) | [`ui.book`](Shared-assets.md#asset-ui-book) · [`ui.journal.strip`](Shared-assets.md#asset-ui-journal-strip) |
| [`reward`](Shared-assets.md#kit-reward) | [`ui.prize`](Shared-assets.md#asset-ui-prize) · [`ui.warning`](Shared-assets.md#asset-ui-warning) |

## 6. Implemented work

**084ea9b · Implemented.** The shared landing camera holds the same impact on a repeated draw near the molten bank. The control response stays anchored to the pressed action. Back at home the Ember Reds warning sits below the Crown emblem and keeps the retry action visible.

- Basalt, clay and the pale cap charts now include kiln fronts, rivets, cut borders, a dark gallery to the left and reflected firelight on low bricks. The caldera forms the outer boundary of the illustration.
- Six engraved plates occupy three opposing pairs. Practice uses 1/2, the Vault shaft uses 7/8 and Twin Chimneys uses 17/18. Each preserves its original central cue. Three dashed jump cues and the continuous mastery stripe have different jobs.
- A connected 90 × 90 lava painting sits at Y 0.08. The gameplay hazard uses the unchanged feet threshold of 0.42. Stable banks and channels carry moving highlights. Optional refracted heat needs High, the heat setting and motion enabled.
- The Vault has a hearth stamp around the existing anvil. The red altar stays on 5, and the return emblem on 9. The alcove, two wall routes, two checkpoints, optional challenge and recovery remain in the integrated campaign.

**Renderer and editable source** <br>
[ember](../../src/game/art/ember.ts) · [quarry](../../src/game/art/quarry.ts) · [forge-finish](../../src/game/art/forge-finish.ts) · [heat](../../src/game/art/heat.ts) · [course-illustration](../../src/game/art/course-illustration.ts) · [waymarks](../../src/game/art/waymarks.ts) · [skyline](../../src/game/art/skyline.ts)

## 7. Remaining production work

**Deferred · qualification.** Keep the remaining artwork and play observations below open. Check the current examples before commissioning replacements. The proposals describe options against their stated earlier baseline.

- Judge the hazard boundary and the red pickups in grayscale with shimmer off and with High enabled. Record a wall miss, near-wall camera pass and recovery at checkpoint 2.
- Compare both Vault lips and the right-hand approach to the Twin Chimneys, including an invalid kick order. Check the alcove return with visibility reduced.
- Verify the shader on each phone GPU and capture sustained frame time after heating. Retain the low-quality static pattern as the comparison baseline.

**Required views · In progress**

ART/EM-V01 to V05. Keep both shafts, kick order, heat-off hazard, lava fall after checkpoint 2 and the red return in scope. This table links each requirement to a current example. Complete motion review and independent acceptance remain open. [Pip across all areas](Inventory-crosswalk.md#art-pip).

| View | Evidence for this part only | What remains |
| --- | --- | --- |
| [`ART/EM-V01`](Inventory-crosswalk.md#view-em-v01) · Safe lava approach | [Approach](Comparisons.md#smart-9510) · [Pattern](Switches.md#lava) · [Wide crossing](Comparisons.md#free-9783) | Read the contrast beside the actual hazard in motion and grayscale. Call out the next safe tread before committing. |
| [`ART/EM-V02`](Inventory-crosswalk.md#view-em-v02) · Wall contacts | [Wall jump](Comparisons.md#smart-10030) · [Chevrons](Switches.md#kilns) | Check alternate walls, near plane, face and boots at each kick in the practice, main and mastery shafts. |
| [`ART/EM-V03`](Inventory-crosswalk.md#view-em-v03) · Vault landing | [Deck](Comparisons.md#smart-10201) · [Anvil and lip](Switches.md#vault) · [Reward](Comparisons.md#ember-vault) | Approach from both lips. Confirm the foot contact and return portal at support 9. |
| [`ART/EM-V04`](Inventory-crosswalk.md#view-em-v04) · Lava recovery | [Reds](Comparisons.md#ember-reds) · [Chimneys](Comparisons.md#ember-mastery) | Record the lava miss and return from each checkpoint. Check loss, retained reds, attempt reset, a wrong kick order and the next safe direction. |
| [`ART/EM-V05`](Inventory-crosswalk.md#view-em-v05) · Hazard at minimum quality | [Surface](Switches.md#lava) · [Airborne crossing](Comparisons.md#smart-9783) | Check the lowest preset with motion, heat and sound off. Distinguish the hazardous floor from nearby safe edges without relying on color. |

- [ ] **ART/EM-V01–V02** — Approach the lava in color and grayscale. Record alternating wall contacts from both sides, including a missed kick, a camera turn and the near wall passing the lens.
- [ ] **ART/EM-V03** — Reach The Vault from each lip. Inspect the crest, boots, landing disc and edge. Repeat the right-hand approach and climb in The Twin Chimneys.
- [ ] **ART/EM-V04–V05** — Fall into lava after checkpoint 2, recover, revisit the alcove and finish the reds. Verify the return and saved crest after reload. Repeat with heat and optional effects removed.

An unchecked item calls for the full sequence and evidence under the requested conditions. Partial coverage is credited separately in sections 5, 10 and 11.

<a name="production-proposals"></a>
### Proposed production work

**Make the stair feel like a working forge.** Place the hottest light low in the scene. Read the ivory walkable edge first, the next wall contact second and the workings of the forge behind them. Give the Vault, Cinder Alcove and Twin Chimneys distinct silhouettes.

> **Recommendation only · High priority.** The baseline column describes M3 `dd75404` / `d5d4474fa397`. The proposed actions are options for a future comparison. Section 5 retains the actual dispositions and verification evidence. Section 13 retains Henry’s decisions. See the [shared definitions and review criteria](Shared-assets.md#production-proposals).

**Current views** · [Forge approach](Views/dd75404-d5d4474f/Ember-Stair.webp) · [Opposing walls](Views/dd75404-d5d4474f/Ember-Stair-10030.webp) · [Vault lip and reward](Views/dd75404-d5d4474f/Ember-Stair-10201.webp)

| Asset or effect | M3 baseline | Proposed action | Finish to compare |
| --- | --- | --- | --- |
| [Basalt and brick](#asset-terrain-ember-basalt) | Cool basalt, terracotta, kiln fronts and rivets surround the route. | **Refine** | Separate dressed blocks from fractured volcanic rock. Paint restrained soot, heat discoloration and mortar changes around vents. Inset metal reinforcement below the lip. |
| [Safe treads](#asset-ember-treads) | Pale caps and borders describe walkable stone. | **Retain** | Keep the ivory edge continuous through heat, shadow and grayscale. Keep all ornament off the sole contact line. |
| [Repeated decorative emblems](#asset-ember-shafts) | Decorative kiln motifs recur beside functional wall markings. | **Replace** | Vary selected noninteractive panels as recessed furnace doors, vent grilles and structural supports. Leave all six kick plates and their central marks intact. |
| [Kick plates and launch paint](#asset-prop-ember-wall-chevron) | Practice uses walls 1/2, Vault 7/8 and Chimneys 17/18. Dashed cues differ from the long stripe. | **Retain** | Keep contact faces flush, normals and timing unchanged. Preserve the line of sight to the opposite cue. |
| [Shaft surrounds](#asset-ember-shafts) | Opposing engraved faces sit inside masonry shafts. | **Refine** | Recess the metal borders visually and add warmer reflected light below each plate. Give Twin Chimneys a paired vertical rhythm without suggesting another contact face. |
| [Lava and banks](#asset-prop-ember-lava-surface) | One continuous 90 × 90 painting carries stable banks, channels and moving highlights. | **Refine** | Layer broad currents, darker crusts and brighter fissures. Paint a hotter contact band on the masonry to make danger readable at the actual boundary. Keep the still pattern legible without shimmer. |
| [Reflected heat](#asset-ember-glow) | Low bricks already pick up an orange wash. | **Refine** | Concentrate glow at the base and keep cooler shadow above. Preserve masonry joints. Separate red gems from the background by silhouette and value. |
| [Vault and anvil](#asset-ember-anvil) | The existing anvil and hearth stamp identify the Vault. | **Refine** | Strengthen the anvil profile, worn metal face and hearth surround. Keep both exits, the reward and the home emblem on support 9 visible. |
| [Cinder Alcove](#asset-ember-cinder) | The left gallery is inset and dark. | **Refine** | Try faint violet reflected sky deep in the recess. Reject it if it resembles a portal, reveals the secret at spawn or obscures the safe return. |
| [Reds reward](#asset-ember-altar) | The eight-socket altar remains on support 5. | **Refine** | Try a dark iron surround and clear empty socket shapes. Keep all eight states distinct from furnace lights. |
| [Caldera](#asset-ember-caldera) | The volcanic backdrop already frames the outer boundary. | **Refine** | Layer jagged silhouettes, muted vents and narrow distant channels. Keep the lightest line on the next safe cap. |
| [Forge machinery](#asset-ember-vault) | The route already has a forge and Vault identity. | **Create** | Prototype a background bellows, gear, chain and pipe assembly as one readable silhouette outside the travel path. Keep a convincing static pose. |
| [Volcanic formations](#asset-ember-caldera) | Painted peaks surround the masonry. | **Create** | Build a few reusable fractured rock shapes for distant banks and undersides. Keep projecting ledges out of the playable silhouette. |

**Light and motion.** Try deep violet shadows, sparse rising embers and soft distant vent smoke. Tie occasional sparks or steam to a visible machine and keep releases outside the jump corridor. Use the existing High-only heat option when motion is allowed. Do not distort Pip, HUD, wall marks or safe edges.

**First comparison.** Keep the painted plane at Y 0.08 and the existing damaging feet threshold at 0.42. Inspect the edge in still grayscale first, then compare heat off and on. Review all three wall pairs, a wrong kick, both Vault lips, the alcove return, the reds approach and a fall after checkpoint 2. Check shader behavior and sustained frame time on both phone families before expanding effects.

## 8. Known defects and unresolved observations

**084ea9b · Visually reviewed in the sampled views.** The checkpoint view checks the landing boundary and two paths. Moving wall-kick sightlines, heat effects across drivers and readability on physical phones remain open. The late-save check covers the visible warning after a dropped write.

### Prior observations and remaining questions · dd75404

- The pale rim and red pickup are distinguishable in the sampled desktop approach. A single image cannot establish timing or prove that the next wall remains visible on the narrowest view.
- The earlier heat shader warning has a source correction. A desktop run at another revision cannot establish the current High pass on other drivers. Check the exact shader and the still fallback separately.
- An earlier deferred label covered all three Ember orders. The lab artwork now supplies the base under active finish controls. The remaining risk is contact readability during play.

## 9. Creative ideas and future opportunities

**Deferred · original ideas retained for discussion.** No additional art is commissioned by these notes.

- **The smith’s hand** — Try a subtle hammered pattern on the vault’s vertical face. Keep it only if the pale rim still reads as one unbroken line.
- **Cool recesses** — Let the left alcove retain a little violet reflected sky. Drop the idea if it reads as a portal or gives away the secret from spawn.

## 10. Crest routes and gameplay requirements

**Route requirements are unchanged.** The two camera columns retain the linked dd75404 campaign results. The 084ea9b checks cover the named moments in section 11. Full campaign qualification is paused.

Enter from Skykeep at 6 crests including Last Isle. Checkpoints sit on supports 3 and 5. The Vault enables the return on support 9. [Crown of Skykeep](Crown-of-Skykeep.md) opens at 12 including Top of the Rise, Last Isle and The Vault.

Check the practice pair, the main shaft and the mastery pair separately. The Vault is required for Crown along with two other named crests and the total.

| Crest | Save ID | What the player needs to see | Smart Follow | Free |
| --- | --- | --- | --- | --- |
| The Vault | `ember-vault` | Alternate wall kicks to either lip. See the reward and the safe place to stand. | [Saved 12/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 12/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| Cinder Alcove | `ember-secret` | Explore the left recess and identify a safe return above the lava. | [Saved 13/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 13/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| Ember Reds | `ember-reds` | Collect eight red diamonds and return to the reward on support 5. | [Saved 15/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 15/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| The Twin Chimneys | `ember-mastery` | Use the striped long jump to the right, then alternate kicks to support 17. | [Saved 14/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 14/16](Evidence/runs.md#r-fcb83cdbb958fc) |

The last two columns show the earned order on the scripted keyboard route at Balanced. They link to separate production runs. A fraction gives the running save total at that award. Each row has its own ID. [All 16 crests](Qualification.md#routes) covers additional inputs and presets.

## 11. Technical and performance qualification

**084ea9b · Technically verified for the named cases.** [Three Smart Follow views](Evidence/runs.md#r-f64e70b43577a5) cover frames 9570, 9645 and 9728 from a recorded eleven-crest save. [The optional Ember Reds return](Evidence/runs.md#r-6f06d939a11aa5) preserves the fifteen confirmed IDs and a pending sixteenth. The stored finale remains active.

[Focused checks](Refinements.md#proof) cover the changes. Startup, live frame timing, memory, transfer, stability, recovery and postgame qualification on this revision are Deferred. The recorded performance limits below still apply.

### Earlier campaign and performance evidence · dd75404

**Automated play · Technically verified.** 8 Smart Follow and 8 Free production runs in closed batches include every crest in this zone. Each used the integrated campaign. 16 paired routes have separate Before and After receipts for the whole campaign. See [Qualification](Qualification.md) for the scope, failures and exact hardware limits.

**Technically verified · recovery.** The [denied finale](Save-recovery.md#denied) preserved 15 confirmed IDs until retry. A new session reopened 16 after retry or 15 after leaving it pending. The file review separately covers Top of the Rise. The [additional journeys](Save-recovery.md#journeys) cover three 13-crest wins, a direct 16 and quiet postgame returns. Physical interruption and player recognition remain open.

**Visually reviewed · sampled frames.** Codex inspected the desktop images above. The paired route index uses exact equality of the recorded perspective projection and view, probe state, save, viewport and time. The browser can reuse previously uploaded matrices. The panel pairs cover state and presentation. Neither is a human playthrough.

**Technically verified · [additional checks](Save-recovery.md#interruptions).** The mixed route won with just The Vault in Ember. It reopened with Cinder Alcove at 14, then collected The Twin Chimneys and Ember Reds. The journal at 13 identified all three.

**Technically verified · confirmation.** The [save and restoration tests](Save-recovery.md#confirmation) distinguish an unconfirmed finale from an unconfirmed Ember Reds after victory. [Delayed and failed loads](Save-recovery.md#late) cover the simple mark, the restored model and reopening.

**Technically verified · [screen geometry](Interaction.md#hud).** 10 position checks across portrait Smart Follow and landscape Free matched the illustrated and geometry-only M3 game state, camera, HUD and button bounds. 2 samples in this area included the expected loading warning with substitute artwork.

**Visually reviewed · [selected stills](Interaction.md#inspection).** The light lip and dark face are distinct at 9783. The portrait crop hides side channels that are visible in the desktop framing. Do not infer safe footing from this contrast.

**Performance preset · [held views](Interaction.md#color).** Forge jump · Portrait [color](Evidence/captures.md#r-44fda3f760a0c9) / [gray](Evidence/captures.md#r-1a063401ae70a4) · Landscape [color](Evidence/captures.md#r-6b227db87cd5ef) / [gray](Evidence/captures.md#r-d6c560cf218c57) · Desktop [color](Evidence/captures.md#r-049be3921e9c02) / [gray](Evidence/captures.md#r-8f3d5d11a69783). The two simulated phone layouts use Free with game or system motion reduction. Desktop uses Smart Follow with motion enabled. Compare the moving route on real screens.

[Gesture feedback](Interaction.md#gestures) · [Rotate and recenter](Interaction.md#rotation) · [Reduced motion and focus](Interaction.md#motion) · [Physical test record](Qualification.md#field)

**Technically verified · sampled production output.** [First entries](Performance.md#entries) peaked at 2,362 additional bytes in 4 samples. The short motion windows cover Meadow and Crown. The measurements use a GeForce GTX 1070. A separate [instrumented sample](Performance.md#meters) recorded a median of 46 draws and 77,471 submitted triangles across 60 callbacks, including shadows. [Development session](Performance.md#development) · 21,784 movement frames in this area. p95 18.1 ms, longest 23.3 ms. These numbers describe the diagnostic build.

**In progress · performance.** Title p75 ≤3 s, playable Skykeep p75 ≤5 s, desktop p95 ≤20 ms, mobile p95 ≤40 ms and ≥30 sustained fps. Initial transfer ≤3 MB, each uncached course ≤4 MB. Verify memory, disposal, thermals and 30 minutes of stability. The [current budget table](Qualification.md#budgets) distinguishes exact-output results, historical measurements and pending physical checks.

[Automated evidence](Checks.md) · [Frame record](Records/dd75404-d5d4474f/Frames.json) · [All 16 crests](Qualification.md#routes) · [Route data](Records/dd75404-d5d4474f/Campaign.json) · [Art requirements](../../docs/preproduction/STARSTEP-Art-Production-Contract-v0.4.md)

## 12. Physical testing and visual acceptance

**Deferred by Henry.** No new hardware result, independent observation or approval accompanies this update. Browser checks are recorded separately.

**Planned · physical.** A real standard controller, iPhone Safari and Android Chrome are still required in both camera modes. Test each phone in portrait and landscape at default and Performance, in grayscale, with sound off and both system and game motion reduction. Check the real HUD, control feedback, reach, recovery, focus and reload. Browser simulation supplies no physical credit.

**Planned · independent player.** Identify the hot plane and next wall with audio, shimmer and optional effects disabled. Miss once, recover and complete the other shaft. Record first attempts before giving hints. No new uncoached verdict is on file.

**Planned · owner review.** Camera, controls and the illustrated opening require independent decisions. The material waiver covers only four standalone phone material trials. The game, phones, controller and visual review remain in scope. [P4 carryover](Evidence/sources.md#r-4cf490fd799683) · [Owner record](Evidence/sources.md#r-e5b82e9d78bee3)

## 13. Owner decisions

**20 December 2026 Chicago · Henry.** Resolve confirmed visibility, camera and gesture issues. Pause qualification. Keep O02 camera, O02 controls and O03 illustrated opening as separate decisions. The material decision remains in force.

**20 December 2026 · Baseline** — The [three inherited orders](../../docs/preproduction/stage7/asset-inventory.json) cover basalt, lava and wall marks. Preserve existing wall normals, hazard bounds and timing.

The original deferrals for basalt, lava and wall engraving are superseded for this campaign. Preserve actual normals, hazard threshold, timings and checkpoint rules. No camera or artistic verdict is inferred.

On 20 December Henry closed Priority 4 with validation carried forward and lifted the production hold. He delegated the material choice. Toon A was selected, and he confirmed 20 December 2026 as the effective date of the exact Meadow R2 reference. M3 is the active 16-crest campaign. M2 remains a historical regression reference.

**Question for Henry after play** — Can players identify a safe tread, a usable wall and a hazard at a glance in the narrowest view?

[Prior decisions](../../docs/preproduction/stage7/owner-decisions.md) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [Production scope](../verification/priority-5-production.md) · [Historical M3 verification](Evidence/sources.md#r-2362176719213f)

### Earlier references

[Course integration](../../src/game/art/course-illustration.ts) · [Earlier campaign views](Evidence/sources.md#r-b81e7d93e32eca) · [Return destination](Skykeep.md)

[Ember artwork](../../src/game/art/ember.ts) · [Heat artwork](../../src/game/art/heat.ts) · [earlier study](../../docs/verification/m3-d14-ember-study.md)

## 14. Dated change history

- **2026-12-21 · Codex · 9d41e95** — Linked the integrated worker build and its focused checks. Retained the earlier captures and qualification limits.

- **2026-12-21 · Codex · 186b5d1** — Recorded the source push and confirmed the reviewed tree matches GitHub. No asset or acceptance change.

- **20 December 2026 Chicago · 21 December UTC · Codex · 084ea9b** — Added a checkpoint view and a matched 16 earned, 15 saved return. Linked shared camera and control changes without altering the forge or hazards. [Seven changes](Refinements.md) · [Evidence index](Records/084ea9b-e919bfa0/Refinements.json). The proposed production work and earlier captures are preserved.

- **2026-12-20** — Established this zone record from M3 campaign data, existing art and the vista01 capture. Production review remains open.
- **2026-12-20 Chicago / 2026-12-21 UTC · Codex · dd75404** — Separated basalt, tread, gallery, three engraved wall pairs, heated banks, caldera, Vault and rewards. Recorded the distinction between surface height and the actual hazard rule. Replaced the primary image using [Frame record](Records/dd75404-d5d4474f/Frames.json). Kept the original PNG, prior decisions and comparisons. The [Qualification](Qualification.md) record gives the latest test scope. Owner review is open.
- **2026-12-21 UTC · Codex · dd75404** — Matched startup and first-visit receipts to the reviewed bytes. Kept the separate rebuild and the first-movement risk in the [performance record](Performance.md). [Development stability](Performance.md#development) covered 39.5 minutes, 72 course entries, 5 remounts, 6 context recoveries and a final 16-crest reload. A 219 ms Ring interval needs follow-up.
- **2026-12-21 UTC · Codex · dd75404** — Added the [settled home views](Save-recovery.md#same-pose) and [confirmed restoration](Save-recovery.md#confirmation). Kept misses and excluded comparisons separately.
- **2026-12-21 UTC · Codex · dd75404** — Linked the [13 and 16 crest journeys](Save-recovery.md#journeys), twelve reopens and the [input and recovery checks](Save-recovery.md#interruptions).
- **2026-12-21 UTC · Codex · dd75404** — Linked additional scoped checks for the shared graphics, controls and environmental cues. Reconciled the [Pip export, planning split and transfer](Inventory-crosswalk.md#pip) with the same model used here. Added [M3 construction checks](Checks.md#constructors) for fallback Pip, supporting artwork and placement, plus [package and sound checks](Checks.md#support). Mapped the contracted views to samples and remaining checks. Located the flat anvil emblem inside the Vault stamp.

- **2026-12-21 UTC · Codex · dd75404** — Rechecked the HUD, camera and controlled load failures. Linked the [color and grayscale views](Interaction.md#color) and [simulated touch checks](Interaction.md#gestures) here. Physical review remains open.

- **2026-12-21 UTC · Codex · M3 `dd75404` / `d5d4474fa397`** — Recorded forge, lava, machinery and atmosphere proposals. Preserved the hazard rule, six wall plates and optional heat setting. See [proposed production work](#production-proposals) for affected assets. Implementation, verification and owner review are unchanged.

*Keep this page current at each asset, direction, build, test or decision change. Record the date, source, output, affected ID, reviewer, result, remaining evidence and reason for any rejection. Keep the prior images and approvals tied to their own versions.*
