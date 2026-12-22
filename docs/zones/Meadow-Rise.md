# Meadow Rise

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
| <a id="production-m01"></a>M01 · [Toon A and terrace fit](Shared-assets.md#asset-terrain-grass-crown) | Retain · Satisfied in source | The original eight ink values, R2 top and corners remain in place. Changes to the grass sample and soil sit on the signed fit. | [course-light.ts](../../src/game/art/course-light.ts), [terraces.ts](../../src/game/art/terraces.ts), [terrain.ts](../../src/game/art/terrain.ts) · Toon A and fitted terrace charts | Meadow brushwork · Retained | [Context](World-views.md#sward) · Test 79 checks the light ramp. Tests 86 and 93 cover M03 and both M05 omissions. · No added runtime work for the retained item. | Toon A and Meadow R2 · Keep comparing at rest with the exact R2 image effective 20 December 2026. |
| <a id="production-m02"></a>M02 · [Turf and verge](#asset-meadow-verge) | Refine · Ready to refine | A single mip-biased grass sample broadens the hand-painted color under the existing daylight grade. Vertex washes and all lips are unchanged. | [grass-wash.ts](../../src/game/art/grass-wash.ts), [daylight.ts](../../src/game/art/daylight.ts), [render.ts](../../src/game/render.ts) · Daylight on visible surface | Meadow brushwork · Implemented | [Paired view](World-views.md#sward) · 7 matched views at 6a2a128. The curated gallery contains 3 matched pairs across 3 scenes. · 0 draws, 0 triangles. No new texture or sampler. | Greensward brush, Toon A, R2 · Compare R2 at rest on hardware. |
| <a id="production-m03"></a>M03 · [Earth faces](Shared-assets.md#asset-terrain-soil-skirt) | Refine · Ready to refine | A dark shelf beneath the skirt supports root fans, mineral inclusions and lenticular seams, clear of the five grass lips. | [cut-banks.ts](../../src/game/art/cut-banks.ts), [fields.ts](../../src/game/art/fields.ts), [terraces.ts](../../src/game/art/terraces.ts) · Upper banks in Meadow | Under the turf · Implemented | [Paired view](World-views.md#banks) · 5 matched views at 6a2a128. The curated gallery contains 2 matched pairs across 2 scenes. · +1 draw, +3177 triangles.  | Fitted terrain and course cover · Check tiny edges in motion. |
| <a id="production-m04"></a>M04 · [Supported trees](Shared-assets.md#asset-prop-meadow-tree-01) | Refine · Ready to refine | Reused the five supported trunk matrices. The M03 root remains inboard and the two M05 positions remain empty. | [fruitwood.ts](../../src/game/art/fruitwood.ts), [terraces.ts](../../src/game/art/terraces.ts), [fields.ts](../../src/game/art/fields.ts), [wind.ts](../../src/game/art/wind.ts), [terrain.ts](../../src/game/art/terrain.ts) · Meadow • instance copies and canopy chart, four branches per low tree or six at full detail. | The five fruit trees · Implemented | [Paired view](World-views.md#fruit) · 4 matched views at 3a7bd3a. The curated gallery contains 2 matched pairs across 2 scenes. · +3 draws, +3600 triangles. No additional texture. | Original orchard atlas, signed pivots and wind. · Check matte fruit against reds at phone viewing distance and the crown shade during an orbit. |
| <a id="production-m05"></a>M05 · [Orchard variations](Shared-assets.md#asset-prop-meadow-tree-02) | Create · Original art | Distinct crown cuts, forked branches and matte gold and russet bunches vary the five silhouettes. Fruit stays visually separate from faceted reds. | [fruitwood.ts](../../src/game/art/fruitwood.ts), [terraces.ts](../../src/game/art/terraces.ts), [fields.ts](../../src/game/art/fields.ts), [wind.ts](../../src/game/art/wind.ts), [terrain.ts](../../src/game/art/terrain.ts) · Meadow • instance copies and canopy chart, four branches per low tree or six at full detail. | The five fruit trees · Implemented | [Paired view](World-views.md#fruit) · 4 matched views at 3a7bd3a. The curated gallery contains 2 matched pairs across 2 scenes. · +3 draws, +3600 triangles. No additional texture. | Original orchard atlas, signed pivots and wind. · Check matte fruit against reds at phone viewing distance and the crown shade during an orbit. |
| <a id="production-m06"></a>M06 · [Hedge and shrubs](#asset-meadow-hedge-route) | Refine · Ready to refine | Three asymmetric lobes use the existing M04 root. A break in the shoulder gives a glimpse of the sand shelf on the walk back. | [fruitwood.ts](../../src/game/art/fruitwood.ts), [wildflowers.ts](../../src/game/art/wildflowers.ts), [terraces.ts](../../src/game/art/terraces.ts), [terrain.ts](../../src/game/art/terrain.ts), [fields.ts](../../src/game/art/fields.ts), [wind.ts](../../src/game/art/wind.ts) · Meadow • folded blades and a reversible flower matrix buffer. | Behind the hedge · Implemented | [Paired view](World-views.md#hedge) · 10 matched views at 3a7bd3a. The curated gallery contains 10 matched pairs across 2 scenes. · 0 draws, +504 to +1008 triangles.  | M04 to M06 path and original plant positions. · Review the two-way discovery cue on a physical phone. The standalone flower order stays deferred. |
| <a id="production-m07"></a>M07 · [Sand shelf](#asset-m2-g01) | Retain · Satisfied in source | The sand still starts at height 0.45. The planting stops short of the pale edge and the walk back. | [terrain.ts](../../src/game/art/terrain.ts), [terraces.ts](../../src/game/art/terraces.ts) · M06 shelf | Behind the hedge · Retained | [Context](World-views.md#hedge) · The reverse route looked back across the shelf. Test 374 checks the contact prints. · No added runtime work for the retained item. | M04 sightline and M06 contact · Check that the colour break leads both ways on a phone. |
| <a id="production-m08"></a>M08 · [Wildflowers](#asset-meadow-wildflowers) | Refine · Ready to refine | Regrouped the existing 36 flowers toward the edges on their own supports. The independent flower order remains deferred. | [fruitwood.ts](../../src/game/art/fruitwood.ts), [wildflowers.ts](../../src/game/art/wildflowers.ts), [terraces.ts](../../src/game/art/terraces.ts), [terrain.ts](../../src/game/art/terrain.ts), [fields.ts](../../src/game/art/fields.ts), [wind.ts](../../src/game/art/wind.ts) · Meadow • folded blades and a reversible flower matrix buffer. | Behind the hedge · Implemented | [Paired view](World-views.md#hedge) · 10 matched views at 3a7bd3a. The curated gallery contains 10 matched pairs across 2 scenes. · 0 draws, +504 to +1008 triangles.  | M04 to M06 path and original plant positions. · Review the two-way discovery cue on a physical phone. The standalone flower order stays deferred. |
| <a id="production-m09"></a>M09 · [Deck construction](#asset-prop-meadow-timber-frame) | Refine · Kit dependency | Recessed pegs and braces use the same binding draw and landing fade on all twelve decks. The cut stays below every top edge. The same recessed joint now fits below both Crown carriage arrows. | [timber-kit.ts](../../src/game/art/timber-kit.ts), [terraces.ts](../../src/game/art/terraces.ts), [relief.ts](../../src/game/art/relief.ts), [crown-finish.ts](../../src/game/art/crown-finish.ts), [arcade.test.ts](../../src/game/art/arcade.test.ts) · Timber index range Crown uses the fitted trim draw range at each live carriage support. | Pegged decks · Implemented | [Paired view](World-views.md#joinery) · 7 matched views at 6a2a128. The curated gallery contains 15 matched pairs across 3 scenes. C03 records the separate Crown cost and full-travel peg-fit check. · 0 draws, +2248 triangles.  | Signed takeoff, brake and catch marks · Review peg visibility on a phone. The same joint now fits both Crown decks. |
| <a id="production-m10"></a>M10 · [Takeoff and braking](#asset-meadow-catch) | Retain · Satisfied in source | The neutral braking band, approach paint and grips stay on their original charts. Pegs sit below the surface. | [timber-guide.ts](../../src/game/art/timber-guide.ts), [terraces.ts](../../src/game/art/terraces.ts) · Paint on supported decks | Pegged decks · Retained | [Context](World-views.md#joinery) · Test 123 covers both long jumps. The last six approach ticks and the first contact were matched in alternate route brake. · No added runtime work for the retained item. | 084ea9b impact view and fixed deck geometry · Verify braking distance and the catch with a controller. |
| <a id="production-m11"></a>M11 · [Moss critters](#asset-actor-moss-critter) | Refine · Ready to refine | The shared carving has brighter eye surrounds, a shaded bib and warmer soles. A glance leads the reversal, leaves trail the steps and the body flattens at the existing stomp. The integrated four patrols are all in Meadow. | [medallions.ts](../../src/game/art/medallions.ts), [render.ts](../../src/game/render.ts) · Sprigs on the existing patrol clock and two foot poses. Reduced motion rests the added tilt, turn and squash. | Moss runners · Implemented | [Paired view](World-views.md#moss) · 53 matched views at 3a7bd3a. The curated gallery contains 33 matched pairs across 3 scenes. · 0 to +1 draws, 0 to +864 triangles. Reuses one local vertex chart. | Current AI and hit events, unchanged. · Judge the warning interval in real play and with motion reduced. |
| <a id="production-m12"></a>M12 · [Summit and return](#asset-meadow-summit) | Retain · Satisfied in source | The summit engraving stays flush. The live reward and separate return marker keep their spacing. | [orchard.ts](../../src/game/art/orchard.ts), [terraces.ts](../../src/game/art/terraces.ts), [waymarks.ts](../../src/game/art/waymarks.ts) · Top terrace and home signal | Meadow brushwork · Retained | [Context](World-views.md#sward) · The 32-view campaign stops at the summit approach and continues through the first saved crest. · No added runtime work for the retained item. | M03 and existing home trigger · Confirm the return in a fast sweep on hardware. |
| <a id="production-m13"></a>M13 · [Reds reward](#asset-meadow-post) | Refine · Kit dependency | A timber surround marks the eight sockets at the orchard altar. The M00 height remains 0.58. | [waymarks.ts](../../src/game/art/waymarks.ts), [render.ts](../../src/game/render.ts) · The original home, ranks and ruby instances drive the surround. The return ornament may rest. | Road to Skykeep · Implemented | [Paired view](World-views.md#wayposts) · 13 matched views at 439bdc9, e143a24. The curated gallery contains 3 matched pairs across 3 scenes. · +1 to +2 draws, +96 to +240 triangles. The stamp and lugs fit the same metal batch. Verified the empty altar and seven and eight occupied wells on both color and grayscale routes. | Live checkpoint rank and current count of red coins. · Compare occupied wells in the orchard and at Nimbus on a phone. |
| <a id="production-m14"></a>M14 · [Distant orchard](Shared-assets.md#asset-renderer-distance) | Create · Original art | Contact shadows, uneven fruit canopies and glazed press roofs follow the contour. Linen sails turn at three speeds within the orchard layer. | [hilltown.ts](../../src/game/art/hilltown.ts), [windmill.ts](../../src/game/art/windmill.ts), [skyline.ts](../../src/game/art/skyline.ts), [horizon-batch.ts](../../src/game/art/horizon-batch.ts), [render.ts](../../src/game/render.ts) · Ambient wind turns only the sails. Performance and reduced motion leave the original stationary shape. The route keeps the original five trees. | Orchard country · Implemented | [Paired view](World-views.md#orchardRows) · 39 matched views at 4bb436a. The curated gallery contains 19 matched pairs across 3 scenes. · +1 draw, +3167 to +7443 triangles. The High view changed by 2,952 to 3,661 pixels in the 160 × 134 sail window per interval at threshold 12. None reached 12 with reduced motion. Three position ranges, no extra draw for motion. | Distant scenery, wind, quality and reduced motion. · Review wind speed and rim separation on a real phone. |

### Shared work in this area

[Shared implementation, costs and outstanding checks](Shared-assets.md#current-production-register) · [Light and footing](World-views.md#grounding) · [Cut coins and crests](World-views.md#minting) · [Pip’s hand stitching](World-views.md#courierDetail) · [Scarf and tail](World-views.md#courierMotion) · [A firm grip](World-views.md#palmRest) · [Sparks at the boots](World-views.md#footwork) · [Marks on the road](World-views.md#signals) · [Paper streamers](World-views.md#confetti) · [Course miniatures](World-views.md#fieldGuide) · [Hearts and wayfinding](World-views.md#routeCard) · [Crest ribbons](World-views.md#prizes) · [Air and distance](World-views.md#quality)

### Register history

- 21 December 2026 UTC · Reviewed 14 entries against the merged implementation, including the worker. Original proposals, decisions and prior results remain below.
- 21 December 2026 UTC · Applied light, cut metal and socket surrounds to the merged game. Compared 13 frames across three controls and the integrated view on 439bdc9. Repeated the browser run after the prior closing identity check lost its connection.
- 21 December 2026 UTC · Applied the corrected grade, sculpted earth, recessed braces and orchard belt at 6a2a128. The bright ungraded trial ba70356 was excluded from Meadow evidence. Compared 936,224 interior pixels at frame 422 against 439bdc9 with zero differences at channel threshold 12. Confirmed a fixed camera in both spring sequences. A private Chrome file session carried the summit crest through return and reload.
- 21 December 2026 UTC · 3a7bd3a · Five fruit trees, a leafy M04 hedge and the four Meadow patrols. The first pointed hedge was recut after viewing it in play. Orchard02 pairs include the walk back from M06, a bounce and a two-segment hit. Its first still run diverged on a camera mismatch before capture. Orchard03 replays the matching Free recording under reduced motion. Tests and type checking passed after correcting a read-only fixture in the earlier 494c0d3 run.
- 21 December 2026 UTC · fb72b7c to 2ee8574 · Added surface strokes, wall impacts, pickup signals and split crest streamers. Replaced faint side-on kick marks, oversized red glints and a salute occluded by the distant hills. Replayed a stomp, damage and a real fall back to checkpoint 1. The stationary effects checks showed no new pixels above threshold in reduced motion. The earlier attempts remain in step01–03.
- 21 December 2026 UTC · cc684bc · Kept the 348,208-byte courier. Fine stitchwork and a quieter cheek pass replace the earlier bright welt. Compared the held title, run, slide, landing, wall kicks, damage, grip, fall and salute to the merged art. The first ledge replay revealed a fingertip gap and a hidden lip. Both are tracked separately.
- 21 December 2026 UTC · 3331e7a · Confirmed fingertip contact on both hands with the skinned export. The first catch exposed a camera cut through the wood. A second comparison exposed a steep orbit fade. The settled edge now stays under the paws on an overhead turn. Added five Blender landmarks, a compass, separate journal seals and an engraved life meter. Both browser touch layouts passed the 64 px thumb mask, tap, hold and combo checks. The controlled journal comparisons now match keyboard focus.
- 21 December 2026 UTC · 45ec154 · Set the receipt beside the summit, separated the waiting, warning and confirmed stamps, and illustrated both pages of credits. Tested all 16 earned ribbons in order, a failed readback and a throwing write, retry and fresh entry with 13 or 16 saved. A sideways scroll in portrait credits and an off-panel button on the 640 × 360 collection view led to two layout revisions. Initial resize-only images used stale capture dimensions and are excluded from visual judgement.
- 21 December 2026 UTC · 87846ac and 992f638 · Clipped off-camera sky strokes in their original drawing order and added wind-driven cirrus and reflected haze. A fresh thirteen-crest victory, reload, remaining three red routes, separate completion and second reload passed in Smart and Free. Reduced motion persisted in the latter run. Checked reward placement during a failed readback, recovery and all 16 earned crests on two phone layouts.
- 21 December 2026 UTC · 4bb436a · Varied the shape and color of the distant roofs, settled the orchard rows into the slope and connected the three mills to wind. The mill sequence covers 14 moving intervals and a second sequence with reduced motion. With scenery off, one of four frames still had a 46-pixel difference inside the bottom text cue. No horizon difference or change in draw counts. Excluded these controls from art counts.
- 21 December 2026 UTC · 17354f9 · Set a four-part sky chart into the blue vaults and finished the ruined observatories. Replayed both returns to the plaza, then checked the cut coins on a fresh run to the summit. The earlier replay from a saved Vault reached a different carriage phase. That miss remains recorded separately. Checked a close sequence of Pip blinking and the four fountain arcs in normal and reduced motion.
- 21 December 2026 UTC · e143a24 · Reworked the two press heads and the iron socket plate. Compared the same empty plate and the transition from seven to eight reds, including a gray run at Performance. From the saved Vault, a replay waited 182 simulation steps on the first Crown floor to match the original carriage cycle. It reached the summit. The earlier failed replay remains on record. No change to the live course clock.
- 21 December 2026 UTC · 81eeacb · Replayed 25 alternative approaches in 36 sets and 425 matching pairs. Recovered an editable K03 scene from the original recipe. Blender 4.5.17 reproduced the exact raw bytes. Reopened the reconstruction and checked the runtime faces and paint. The 74a1c21 test copy includes the newer 4189c24 tooling with all 95 art paths preserved. Both camera tours and returns through 13 to 16 saved passed. The combined check flagged the canvas reset for clarification. Prior physical, timing and acceptance checks remain open.
- 21 December 2026 UTC · 74a1c21 · Completed ten matched survey groups and the two touch ledge approaches. Curated 791 matched pairs across all 50 comparison choices. Kept the recorded output intact. The branch canvases reset at their original sizes and the game check passed typechecking, lint and 779 tests. The exploratory enlarged-text pass identified clipping in the short pending-save journal and credits. The next presentation pass and all held qualification requirements stay open.
- 21 December 2026 UTC · c27e2f9 · Merged the illustrated production checkpoint into main and verified the remote ref. Scoped the outstanding production packages with the 88 reviewed rows and preserved their dispositions. Corrected A08 because both Crown carriages already use the shared timber joint. Identified the remaining presentation, pickup, motion, restoration evidence, zone review, provenance and held qualification work.

<!-- End M3 living production register -->

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · **Meadow Rise** · [Ring Isles](Ring-Isles.md) · [Ember Stair](Ember-Stair.md) · [Crown of Skykeep](Crown-of-Skykeep.md)

[Proposed production work](#production-proposals) · [Shared art and effects](Shared-assets.md#production-proposals)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Earlier matched views](Comparisons.md) · [41 earlier art comparisons](Switches.md) · [Shared assets](Shared-assets.md) · [Qualification](Qualification.md)

**Teach the shape of a safe landing on the first rise.**

STARSTEP · M3 · Priority 5 · Course art · First course · `meadow` <br>
**Implemented · Source 9d41e95 · Views 084ea9b · Qualification deferred** · 20 December 2026 Chicago · 21 December UTC <br>
4 crests · 11 gold and 8 red coins · 4 Moss critters · 2 checkpoints · 21 solids

## 1. Purpose and player experience

Set the pace for a first safe jump. Gold leads up, red diamonds tempt the player out over timber, and the hedge rewards a second look. The summit must communicate both an earned crest and a safe return.

> **Next playtest** — Can a newcomer read the terraces, recover from a fall and tell when Top of the Rise is safe to leave behind?

## 2. Visual identity and artistic direction

**A sunlit orchard in three steps.** Layer soft grass over continuous warm soil. Give the front lip a clear change in value. Group fruit and leaves into broad shapes above the route and let the quiet sand shelf mark the way back. Timber has a deliberately different grain and silhouette.

Use the [accepted Meadow R2 reference](Evidence/captures.md#r-ac2bfed614a6d0) for the finish. Compare the weight of the turf, the shadow under the lip and the separation between Pip and the first critter. The current gameplay capture below shows the integrated M3 implementation.

Use the [M3 sky and lighting recipes](../STARSTEP-Graphics-Update.md#phase-2-sky-distance-and-light). The frozen course data gives the base sky and fog used with **Course colors** off. Balanced and High default to the daylight grade. Keep the [exact Toon A R2 shot](../preproduction/stage7/production-material.json) as the signed rest reference and judge wind, contact and foliage on the live route.

## 3. Current production screenshots

*The latest image here comes from the illustrated comparison at `084ea9b`. Section 4 distinguishes the newer worker build.*

![In a portrait long jump between the Timber decks, the white contact disc is visible on the receiving boards to the left.](Views/084ea9b-e919bfa0/Meadow-Rise.png)

*Timber approach from the recorded eight-crest slot. This long jump is six input steps from reward contact.* <br>
[Full size](Views/084ea9b-e919bfa0/Meadow-Rise.png) · [Browser receipt](Evidence/runs.md#r-8c76039a833881) · [Timber before and after](Illustrated-comparisons.md#timber) · [Receiving deck at contact](Views/084ea9b-e919bfa0/timber-contact.webp) · [Dive cue](Illustrated-comparisons.md#thumb) · [Meadow gate at home](Illustrated-comparisons.md#gate)

**084ea9b · After** · Windows Chrome · Smart Follow · 390 × 844 · DPR 3 · default graphics · production Pip · `at-7261-after` · 8 earned · 8 saved. The phone viewport is simulated. [Capture identity and matching state](Records/084ea9b-e919bfa0/Refinements.json).

### Earlier illustrated reference · dd75404

![Pip follows a gold trail toward grass terraces and two nearby Moss critters. A red gem and timber deck mark the right branch.](Views/dd75404-d5d4474f/Meadow-Rise.webp)

*Compare the gold climb on the left and center with the red route on the right. Find the first safe top past the critter.* <br>
[Full size](Views/dd75404-d5d4474f/Meadow-Rise.webp) · [Production capture](Evidence/runs.md#r-2a6f21951e7a06) · [Same route, both finishes](Comparisons.md#meadow)

Windows Chrome 159 · desktop keyboard route · 1280 × 800 · DPR 1 · Smart Follow · Balanced · After · production Pip. Input `385` · 0 earned · 0 saved. [Frame record](Records/dd75404-d5d4474f/Frames.json) contains the pose, clock, viewport, camera, inputs, file hashes and source receipt.

![Pip crosses the wood above the catch with the projected contact ring below.](Views/dd75404-d5d4474f/Meadow-Rise-7228.webp)

*The projected ring belongs to the surface underneath Pip. Check the receiving lip and brake zone separately through touchdown.*

[Terrace and enemy](Views/dd75404-d5d4474f/Meadow-Rise-494.webp) · [Flat summit](Views/dd75404-d5d4474f/Meadow-Rise-614.webp) · [Timber and projected contact](Views/dd75404-d5d4474f/Meadow-Rise-7228.webp) · [Red branch](Views/dd75404-d5d4474f/Meadow-Rise-8462.webp) · [First crest and portal](Views/dd75404-d5d4474f/top-after.webp)

**Before and After** <br>
[Smart 385](Comparisons.md#smart-385) · [Smart 494](Comparisons.md#smart-494) · [Smart 628](Comparisons.md#smart-628) · [Smart 7228](Comparisons.md#smart-7228) · [Smart 8462](Comparisons.md#smart-8462) · [Free 385](Comparisons.md#free-385) · [Free 7228](Comparisons.md#free-7228) · [top](Comparisons.md#top)

## 4. Current build and evidence identity

**Source revision · 21 December 2026.** `9d41e95` includes the startup and terrain changes. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Shared texture preparation](Shared-assets.md#opening-worker). The latest illustrated comparisons below still use `084ea9b`. The new build has no new visual or performance verdict.

**Source push · 21 December 2026.** [Commit `186b5d1`](Records/084ea9b-e919bfa0/Source-publication.json) on `handoff/m3-ember` has the same source tree as `084ea9b`. The playable file, screenshots and earlier test results retain their original build IDs. Qualification remains paused.

**Illustrated comparison build.** `084ea9b2a35a66fe2834ea00081df62c72989af6` · [69-file browser output](Evidence/runs.md#r-049e8e63f45ab1) · SHA-256 `e919bfa01d565a38ae39f21c0dce5d6b4bacd4693b72e95276749ff8c85dd25e`. The [archived 084ea9b game](README.md#versions) is a separate local file with SHA-256 `295f502d7c9e3e02453086a15871237848d23e80e5b282142e64e71b078d4729`. [Portable check](Evidence/runs.md#r-dc4ef9a4bef112) · [Comparison shortcuts](Evidence/runs.md#r-131f711fd83342) · [Renderer](../../src/game/render.ts) · [Controls](../../src/game/production.ts) · [Working copies](Evidence/sources.md#r-87594c297a42f4).

**Earlier evidence.** The art inventory and complete campaign receipts below belong to `dd75404e6adb2398380b380a6ca2991f466ea6bb` · output `d5d4474fa3970593c69db1fb26ca33a92da397ece1642f429d6543aa3212c162`. [Earlier M3 · dd75404](README.md#versions) · [Build identities](Records/dd75404-d5d4474f/Identity.json) · [Earlier file check](Evidence/sources.md#r-8cd504f3d43737). [The six-change intermediate build](README.md#versions) and [Seven changes](Refinements.md) keep their own identities.

**Historical view** · [Original development frame](Views/Meadow-Rise.png) · [vista01 / at-385](Evidence/runs.md#r-0146e34547c202) · [Original text, preserved verbatim](Records/dd75404-d5d4474f/Originals/Meadow-Rise.md.txt). The original image matches its development capture. That session did not record a production output hash.

[Production scope](../verification/priority-5-production.md) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [Course data](../../docs/verification/m3-campaign-freeze.json) · [Earlier renderer](../../src/game/render.ts) · [Earlier switch definitions](../../src/game/production.ts) · [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json)

## 5. Complete asset inventory

**084ea9b · Presentation changes.** [Landing camera](Illustrated-comparisons.md#impact) · [Gesture feedback](Illustrated-comparisons.md#thumb) · [Sunwing medal](Illustrated-comparisons.md#medal). [Shared control and asset mapping](Refinements.md#what-changed) records related IDs, editable sources, verification and dependencies once. The 23 separately packaged resources match the earlier inventory. The table keeps the evidence for each original asset. Some changes apply on the trip home or on collection.

17 entries are maintained here, with 63 other bindings referenced below. [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json) lists 71 individual level and presentation entries for this zone, including any omitted placements. The original order ID remains visible even for a retired part.

solids 21 · props 15 · coins 19 · stars 4 · enemies 4 · checkpoints 2 · cues 5 · returnPortal 1.

A status covers only the adjacent evidence. **Technically verified** refers to the linked check. **Visually reviewed** means Codex inspected that frame. **Planned** in the verification column leaves the individual review open. Neither establishes physical play or Henry’s acceptance. Test numbers link to the exact assertion. Source families include editable inputs, runtime files, dependencies and follow-up work. A switch name links to its comparison record.

**Local comparison controls** · [Side by side](Switches.md) · [Crosswalk](Inventory-crosswalk.md) <br>
[`terraces`](Treatments.md#switch-terraces) · [`timber`](Treatments.md#switch-timber) · [`orchard`](Treatments.md#switch-orchard) · [`critters`](Treatments.md#switch-critters)

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-prop-meadow-hedge"></a>`prop.meadow.hedge` · Refine | Implemented | Technically verified · [49](Checks.md#case-49) | Hedge at x 8.5 and z −4 uses the dedicated carving. Keep the reverse path open. [`orchard`](Treatments.md#switch-orchard) | [`orchard`](Shared-assets.md#kit-orchard) · [check](Shared-assets.md#kit-orchard) |
| <a name="asset-prop-meadow-flower-clump"></a>`prop.meadow.flower.clump` · Preserve deferral | Deferred | Deferred | No standalone clump or new scatter anchors. Retain the existing procedural wildflowers separately. | [`absent`](Shared-assets.md#kit-absent) · [check](Shared-assets.md#kit-absent) |
| <a name="asset-prop-meadow-rock"></a>`prop.meadow.rock` · Preserve deferral | Deferred | Deferred | No loose cosmetic steps at the shelf. | [`absent`](Shared-assets.md#kit-absent) · [check](Shared-assets.md#kit-absent) |
| <a name="asset-prop-meadow-timber-frame"></a>`prop.meadow.timber.frame` · Refine | Implemented | Technically verified · [45](Checks.md#case-45) | The same deck frame continues below the lip without blocking the lower route. [`timber`](Treatments.md#switch-timber) | [`wood`](Shared-assets.md#kit-wood) · [check](Shared-assets.md#kit-wood) |
| <a name="asset-prop-meadow-bridge-trim"></a>`prop.meadow.bridge.trim` · Retire | Deferred | Deferred | No bridge in the selected campaign. Paint follows the actual decks. | [`absent`](Shared-assets.md#kit-absent) Keep the removed order in history. The existing deck paint is a separate binding. |
| <a name="asset-prop-meadow-orchard-marker"></a>`prop.meadow.orchard.marker` · Refine | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Meadow-Rise-7228.webp) | Keep the existing orchard takeoff stripes inside the edge. [`timber`](Treatments.md#switch-timber) | [`wood`](Shared-assets.md#kit-wood) · [check](Shared-assets.md#kit-wood) |
| <a name="asset-prop-meadow-summit-altar"></a>`prop.meadow.summit.altar` · Refine | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Meadow-Rise-614.webp) · The wheat circle lies flat under the summit reward. The eight-red altar is at the start. | Keep a flat summit at M03. The on-ground wheat motif surrounds the crest. The red altar stays on M00. [`terraces`](Treatments.md#switch-terraces) | [`grass`](Shared-assets.md#kit-grass) · [check](Shared-assets.md#kit-grass) |
| <a name="asset-actor-moss-critter"></a>`actor.moss-critter` · Refine | Implemented | Technically verified · [51](Checks.md#case-51), [59](Checks.md#case-59) | Move the sprig and painted moss body with the existing patrol, stomp and recovery. [`critters`](Treatments.md#switch-critters) | [`creatures`](Shared-assets.md#kit-creatures) Check enemy detection, stomp and recovery near the first terrace. |
| <a name="asset-audio-meadow-ambience"></a>`audio.meadow.ambience` · Retain | Implemented | Technically verified · [283](Checks.md#case-283), [285](Checks.md#case-285), [286](Checks.md#case-286) · Simulated course music switching, decoding and pause. Listen to the Meadow mix separately. | Meadow score carries the shared musical motif. | [`music`](Shared-assets.md#kit-music) · [check](Shared-assets.md#kit-music) |
| <a name="asset-m2-g01"></a>`M2-G01` · Refine | Implemented | Technically verified · [45](Checks.md#case-45) | M06 retains its sand cap and separate earth side. [`terraces`](Treatments.md#switch-terraces) | [`grass`](Shared-assets.md#kit-grass) Read the sand separately from grass on both sides of the hedge. |
| <a name="asset-meadow-wildflowers"></a>`meadow.wildflowers` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Meadow-Rise.webp) · White blooms flank the timber at right. Check the next jump when the foliage is in motion. | Existing low flowers on the approved terrain, no new standalone scatter prop. | [`orchard`](Shared-assets.md#kit-orchard) · [check](Shared-assets.md#kit-orchard) |
| <a name="asset-meadow-catch"></a>`meadow.catch` · Retain | Implemented | Technically verified · [466](Checks.md#case-466) · [Held grayscale views](Interaction.md#color) | Timber catch apron, brake stripes and landing guide use the existing support and lens. | [`contact`](Shared-assets.md#kit-contact) · [check](Shared-assets.md#kit-contact) |
| <a name="asset-meadow-summit"></a>`meadow.summit` · Author | Implemented | Technically verified · [40](Checks.md#case-40), [45](Checks.md#case-45) · [frame](Views/dd75404-d5d4474f/Meadow-Rise-614.webp) | Wheat and engraved rays on support 3 surround the crest. Portal remains off center. [`terraces`](Treatments.md#switch-terraces) | [`grass`](Shared-assets.md#kit-grass) · [check](Shared-assets.md#kit-grass) |
| <a name="asset-meadow-verge"></a>`meadow.verge` · Author | Implemented | Technically verified · [40](Checks.md#case-40), [41](Checks.md#case-41) | Clumped blades and the root seam stay at the terrace edge. Render density follows the graphics tier. [`terraces`](Treatments.md#switch-terraces) | [`grass`](Shared-assets.md#kit-grass) · [check](Shared-assets.md#kit-grass) |
| <a name="asset-meadow-timber-pins"></a>`meadow.timber.pins` · Author | Implemented | Technically verified · [40](Checks.md#case-40) · [frame](Views/dd75404-d5d4474f/Meadow-Rise-7228.webp) | Studs, end grain and flush edge bindings follow the timber rectangles. [`timber`](Treatments.md#switch-timber) | [`wood`](Shared-assets.md#kit-wood) · [check](Shared-assets.md#kit-wood) |
| <a name="asset-meadow-post"></a>`meadow.post` · Retain | Implemented | Technically verified · [geometry](Checks.md#geometry-meadow-post) · The cylinder and cap span 0.58 at (0, 16.2). The two parts also register for camera cover. | The 0.58-high M00 post sits at (0, 0, 16.2) below the reds reward. Its eight-socket decoration shares the altar system. | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-meadow-hedge-route"></a>`meadow.hedge.route` · Retain | Implemented | Technically verified · [49](Checks.md#case-49) | M04 hedge opens toward the M06 return shelf. Existing path and shrub anchors remain. | [`orchard`](Shared-assets.md#kit-orchard) · [check](Shared-assets.md#kit-orchard) |

### Shared and cross-zone bindings

| Shared source | Bindings used by this zone |
| --- | --- |
| [`courier`](Shared-assets.md#kit-courier) | [`hero.pip`](Shared-assets.md#asset-hero-pip) · [`hero.expression`](Shared-assets.md#asset-hero-expression) · [`hero.salute`](Shared-assets.md#asset-hero-salute) · [`hero.contact`](Shared-assets.md#asset-hero-contact) · [`hero.motion`](Shared-assets.md#asset-hero-motion) |
| [`grass`](Shared-assets.md#kit-grass) | [`terrain.grass.crown`](Shared-assets.md#asset-terrain-grass-crown) · [`terrain.soil.skirt`](Shared-assets.md#asset-terrain-soil-skirt) |
| [`wood`](Shared-assets.md#kit-wood) | [`terrain.wood.deck`](Shared-assets.md#asset-terrain-wood-deck) · [`terrain.wood.support`](Shared-assets.md#asset-terrain-wood-support) |
| [`carpentry`](Shared-assets.md#kit-carpentry) | [`prop.shared.post`](Shared-assets.md#asset-prop-shared-post) |
| [`absent`](Shared-assets.md#kit-absent) | [`prop.shared.rail`](Shared-assets.md#asset-prop-shared-rail) · [`prop.shared.lantern`](Shared-assets.md#asset-prop-shared-lantern) |
| [`orchard`](Shared-assets.md#kit-orchard) | [`prop.meadow.tree.01`](Shared-assets.md#asset-prop-meadow-tree-01) · [`prop.meadow.tree.02`](Shared-assets.md#asset-prop-meadow-tree-02) · [`prop.meadow.tree.03`](Shared-assets.md#asset-prop-meadow-tree-03) · [`prop.meadow.shrub`](Shared-assets.md#asset-prop-meadow-shrub) |
| [`prizes`](Shared-assets.md#kit-prizes) | [`pickup.coin`](Shared-assets.md#asset-pickup-coin) · [`pickup.coin.red`](Shared-assets.md#asset-pickup-coin-red) · [`pickup.crest`](Shared-assets.md#asset-pickup-crest) |
| [`markers`](Shared-assets.md#kit-markers) | [`marker.checkpoint`](Shared-assets.md#asset-marker-checkpoint) · [`marker.return`](Shared-assets.md#asset-marker-return) · [`marker.stripe`](Shared-assets.md#asset-marker-stripe) · [`marker.red.altar`](Shared-assets.md#asset-marker-red-altar) |
| [`keep`](Shared-assets.md#kit-keep) | [`marker.practice`](Shared-assets.md#asset-marker-practice) |
| [`feedback`](Shared-assets.md#kit-feedback) | [`fx.landing`](Shared-assets.md#asset-fx-landing) · [`fx.pickup`](Shared-assets.md#asset-fx-pickup) · [`fx.crest`](Shared-assets.md#asset-fx-crest) · [`fx.hurt`](Shared-assets.md#asset-fx-hurt) · [`fx.checkpoint`](Shared-assets.md#asset-fx-checkpoint) · [`fx.stride`](Shared-assets.md#asset-fx-stride) · [`fx.world`](Shared-assets.md#asset-fx-world) |
| [`interface`](Shared-assets.md#kit-interface) | [`ui.icons`](Shared-assets.md#asset-ui-icons) · [`M2-G05`](Shared-assets.md#asset-m2-g05) · [`library.lucide`](Shared-assets.md#asset-library-lucide) · [`ui.panels`](Shared-assets.md#asset-ui-panels) · [`ui.tally`](Shared-assets.md#asset-ui-tally) · [`ui.subtitle`](Shared-assets.md#asset-ui-subtitle) |
| [`type`](Shared-assets.md#kit-type) | [`ui.font`](Shared-assets.md#asset-ui-font) · [`font.baloo2`](Shared-assets.md#asset-font-baloo2) · [`font.outfit`](Shared-assets.md#asset-font-outfit) |
| [`sound`](Shared-assets.md#kit-sound) | [`audio.move`](Shared-assets.md#asset-audio-move) · [`audio.interact`](Shared-assets.md#asset-audio-interact) · [`audio.pickup`](Shared-assets.md#asset-audio-pickup) · [`audio.recovery`](Shared-assets.md#asset-audio-recovery) |
| [`light`](Shared-assets.md#kit-light) | [`M2-G02`](Shared-assets.md#asset-m2-g02) · [`renderer.environment`](Shared-assets.md#asset-renderer-environment) · [`library.three`](Shared-assets.md#asset-library-three) · [`renderer.shadow`](Shared-assets.md#asset-renderer-shadow) · [`renderer.atmosphere`](Shared-assets.md#asset-renderer-atmosphere) |
| [`contact`](Shared-assets.md#kit-contact) | [`M2-G03`](Shared-assets.md#asset-m2-g03) · [`renderer.contact`](Shared-assets.md#asset-renderer-contact) · [`fx.support`](Shared-assets.md#asset-fx-support) |
| [`music`](Shared-assets.md#kit-music) | [`M2-G04`](Shared-assets.md#asset-m2-g04) |
| [`distance`](Shared-assets.md#kit-distance) | [`renderer.distance`](Shared-assets.md#asset-renderer-distance) |
| [`brushes`](Shared-assets.md#kit-brushes) | [`renderer.brushes`](Shared-assets.md#asset-renderer-brushes) |
| [`quality`](Shared-assets.md#kit-quality) | [`renderer.quality`](Shared-assets.md#asset-renderer-quality) |
| [`origin`](Shared-assets.md#kit-origin) | [`renderer.origin`](Shared-assets.md#asset-renderer-origin) |
| [`wind`](Shared-assets.md#kit-wind) | [`ambient.wind`](Shared-assets.md#asset-ambient-wind) |
| [`controls`](Shared-assets.md#kit-controls) | [`ui.controls`](Shared-assets.md#asset-ui-controls) |
| [`book`](Shared-assets.md#kit-book) | [`ui.book`](Shared-assets.md#asset-ui-book) · [`ui.journal.strip`](Shared-assets.md#asset-ui-journal-strip) |
| [`reward`](Shared-assets.md#kit-reward) | [`ui.prize`](Shared-assets.md#asset-ui-prize) · [`ui.warning`](Shared-assets.md#asset-ui-warning) |

## 6. Implemented work

**084ea9b · Implemented.** The landing camera uses a single impact sample at each simulation instant. Drawing an unchanged Timber approach again no longer compounds the lateral correction. The control rim sits beyond the simulated thumb. A stationary Dive tap labels the control with Run first. The gate at home retains its leaf.

- Terrain charts reach the actual support corners. Grass receives a fitted light and shade pass, a cut edge with roots and small clumps at the verge. The earth faces, M06 sand at Y 0.45 and flat wheat engraving at the M03 summit are present.
- The orchard uses Tiered, Low and Narrow carvings with the hedge and shrub. Seven tree placements are authored in the level. Five draw in Meadow. The two off-support M05 anchors stay omitted. The Tiered trunk bends inward at the original M03 pivot (−6, 3.4, −19). A test checks its ground vertices on support.
- Twelve wood supports carry edge pins, end grain, inset binding and takeoff cues. The mastery target remains support 20. The brake guide, catch reveal and contact ring remain separate from the finish. Four Moss critters have animated sprigs and a still pose.
- Ordinary coins are stamped. Eight reds use cut gems and a counted altar at M00. The separate M03 summit is flat. A raised replacement altar is unnecessary.

**Renderer and editable source** <br>
[terraces](../../src/game/art/terraces.ts) · [orchard](../../src/game/art/orchard.ts) · [terrain](../../src/game/art/terrain.ts) · [terrain-paint](../../src/game/art/terrain-paint.ts) · [timber-guide](../../src/game/art/timber-guide.ts) · [wildlife](../../src/game/art/wildlife.ts) · [wildflowers](../../src/game/art/wildflowers.ts) · [wind](../../src/game/art/wind.ts) · [collectibles](../../src/game/art/collectibles.ts) · [waymarks](../../src/game/art/waymarks.ts)

## 7. Remaining production work

**Deferred · qualification.** Keep the remaining artwork and play observations below open. Check the current examples before commissioning replacements. The proposals describe options against their stated earlier baseline.

- Compare the fitted illustrated climb against the exact R2 reference at gameplay distance, including low-quality grayscale through the first enemy, edge and contact. Do not move M03 or restore the omitted M05 pair.
- Check the hedge from both sides, first-time discovery, checkpoint 2 recovery and the Timber miss, catch and brake. Compare real thumb occlusion in both orientations.
- Keep the individual flower clump and loose rock deferred. The removed bridge-trim order stays historical. Existing procedural wildflowers and deck bindings have separate records.

**Required views · In progress**

ART/MR-V01 to V08. Keep GEOM/MR-V06 separate from the ART/MR-V08 Timber sequence. Record the last six airborne ticks, contact and first brake on the same approach. This table links each requirement to a current example. Complete motion review and independent acceptance remain open. [Pip across all areas](Inventory-crosswalk.md#art-pip).

| View | Evidence for this part only | What remains |
| --- | --- | --- |
| [`ART/MR-V01`](Inventory-crosswalk.md#view-mr-v01) · First terrace | [Entrance](Comparisons.md#smart-385) · [Enemy](Switches.md#critters) · [Ground](Switches.md#terraces) | Judge the first safe top, enemy and trail against the exact R2 reference on a moving approach. |
| [`ART/MR-V02`](Inventory-crosswalk.md#view-mr-v02) · Jump height and foot contact | [First top](Comparisons.md#smart-494) · [Impact](Switches.md#landing) | Record short and full jumps against the same edge. Check boots, shadow and landing marker through contact and braking. |
| [`ART/MR-V03`](Inventory-crosswalk.md#view-mr-v03) · Red branch | [Route](Comparisons.md#smart-8462) · [Airborne timber](Views/dd75404-d5d4474f/Meadow-Rise-7228.webp) | Track ordinary versus red shapes on the red route itself from an elevated grayscale view. Keep the other timber route separate. |
| [`ART/MR-V04`](Inventory-crosswalk.md#view-mr-v04) · Hedge shelf | [Award](Comparisons.md#meadow-secret) · [Vegetation](Switches.md#orchard) | Record discovery and the reverse path on M06. Check that the hedge, tree and omitted anchors imply no false support. |
| [`ART/MR-V05`](Inventory-crosswalk.md#view-mr-v05) · Top, portal and return | [Summit](Comparisons.md#smart-628) · [Top reward](Comparisons.md#top) · [Durability](Save-recovery.md) | Check both Continue and Return, the live portal, and the next objective with a pending and a confirmed crest. |
| [`ART/MR-V06`](Inventory-crosswalk.md#view-mr-v06) · Fall and checkpoints | [Checkpoint feedback](Switches.md#checkpoint) · [Impact](Switches.md#hit) | Miss after each checkpoint. Check rank, recovery, cue and camera settling. This is the recovery view, not the Timber geometry reference. |
| [`ART/MR-V07`](Inventory-crosswalk.md#view-mr-v07) · Two fingers and HUD | [Wide layout](Comparisons.md#free-385) · [Timber flight](Comparisons.md#free-7228) | Check both orientations with two actual fingers, default and Performance. Watch for a hidden landing or unreachable feedback. |
| [`ART/MR-V08`](Inventory-crosswalk.md#view-mr-v08) · Timber Trail | [Flight](Comparisons.md#smart-7228) · [Hardware](Switches.md#timber) · [Award](Comparisons.md#meadow-mastery) | Record run-up, final six airborne ticks, first ground contact and braking. Include a miss and the apron. The geometry reference for Timber is GEOM/MR-V06. |

- [ ] **ART/MR-V01–V03** — Compare full and short jumps. Inspect the last six simulation ticks through contact for paw clipping or sliding. Read ordinary coins and red diamonds from the high approach in grayscale.
- [ ] **ART/MR-V04–V06** — Traverse the hedge both ways. Deliberately fall after checkpoint 2 and confirm the camera settles on the onward route. Test the summit choice, pending save, retry and return to [Skykeep](Skykeep.md).
- [ ] **ART/MR-V07–V08** — Use two fingers in both orientations. Capture the Timber run-up, first grounded frame, brake, miss and catch. The older geometry study uses GEOM/MR-V06 for this crossing.

An unchecked item calls for the full sequence and evidence under the requested conditions. Partial coverage is credited separately in sections 5, 10 and 11.

<a name="production-proposals"></a>
### Proposed production work

**Make the orchard recognizable from the first terrace.** Let the grass form broad, quiet masses beneath Pip. Put the strongest detail in the fruit crowns, the earth below each edge and the construction under the timber. Use the [approved Meadow R2 rest view](Evidence/captures.md#r-ac2bfed614a6d0) for finish and the moving M3 views for legibility.

> **Recommendation only · Very high priority.** The baseline column describes M3 `dd75404` / `d5d4474fa397`. The proposed actions are options for a future comparison. Section 5 retains the actual dispositions and verification evidence. Section 13 retains Henry’s decisions. See the [shared definitions and review criteria](Shared-assets.md#production-proposals).

**Current views** · [First terrace](Views/dd75404-d5d4474f/Meadow-Rise.webp) · [First enemy and lip](Views/dd75404-d5d4474f/Meadow-Rise-494.webp) · [Orchard branch](Views/dd75404-d5d4474f/Meadow-Rise-8462.webp) · [Timber landing](Views/dd75404-d5d4474f/Meadow-Rise-7228.webp)

| Asset or effect | M3 baseline | Proposed action | Finish to compare |
| --- | --- | --- | --- |
| [Toon A and terrace fit](Shared-assets.md#asset-terrain-grass-crown) | Fitted grass caps follow the actual supports. D8 fixes the R2 reference. | **Retain** | Protect the continuous lip and exact corners. Keep the same reference pose for material review and the same playable geometry across comparisons. |
| [Turf and verge](#asset-meadow-verge) | Detailed mottling, cut roots and small clumps frame the climb. | **Refine** | Quiet the texture around Pip, the first critter and the coin line. Group brushstrokes into sunlit patches. Keep tufts inside the edge and place hanging roots below it. |
| [Earth faces](Shared-assets.md#asset-terrain-soil-skirt) | Continuous warm soil separates terrace levels. | **Refine** | Use a soft dark band beneath the turf, occasional sediment seams, inlaid stones and root fans. Soften corners through paint or inward bevels only. |
| [Supported trees](Shared-assets.md#asset-prop-meadow-tree-01) | Tiered, Low and Narrow variants occupy five supported placements. | **Refine** | Show trunk taper and branches between layered crowns, with clustered fruit and soft shade below. Preserve the rooted M03 pivot and both omitted M05 placements. |
| [Orchard variations](Shared-assets.md#asset-prop-meadow-tree-02) | The existing trees share a canopy palette. | **Create** | Try alternate canopy silhouettes, red and golden fruit groupings and a little leaf litter at supported trunks. Use matte clustered fruit so it cannot be mistaken for a red pickup. |
| [Hedge and shrubs](#asset-meadow-hedge-route) | M04 screens the M06 return shelf. | **Refine** | Break up the top with uneven leafy lobes. Test a narrow glimpse of sand from an angle, keeping the entrance a discovery and the hedge visibly unsuited to landing. |
| [Sand shelf](#asset-m2-g01) | The quiet return shelf sits at Y 0.45. | **Retain** | Keep a distinct value change from grass, a safe edge in reverse and a visible route back. |
| [Wildflowers](#asset-meadow-wildflowers) | Procedural flowers already grow on approved terrain. | **Refine** | Cluster accents at the margins and vary them with the wind. Keep the separate flower clump, loose rock and old bridge trim out of this proposal. |
| [Deck construction](#asset-prop-meadow-timber-frame) | Twelve timber supports carry boards, bindings and grain. | **Refine** | Use the [shared timber proposal](Shared-assets.md#production-kits) for inset braces, beams and darker sides. Differentiate adjacent deck heights without widening them. |
| [Takeoff and braking](#asset-meadow-catch) | Pins, inset bindings, takeoff marks, catch apron, brake guide and contact ring have different functions. | **Retain** | Protect all marker positions. Keep deck tops quiet enough to judge the last gap, support 20 and the catch below it. |
| [Moss critters](#asset-actor-moss-critter) | Four moving enemies have sprigs and still poses. | **Refine** | Keep a pale bib, bright eyes and visible feet. Improve anticipation, turns, stomp response and sprig follow-through. Preserve the timing of patrol and contact. |
| [Summit and return](#asset-meadow-summit) | The flat wheat engraving and home ring are separate. | **Retain** | Protect the crest silhouette against sky and the visible gap to the return ring. Keep M03 flat. |
| [Reds reward](#asset-meadow-post) | The M00 post is 0.58 high with eight sockets. | **Refine** | Increase contrast between empty and filled sockets and check the reward against Pip’s pom from the return approach. Preserve height and trigger. |
| [Distant orchard](Shared-assets.md#asset-renderer-distance) | Hills and mountains back the climb. | **Create** | Paint receding rows of fruit trees and a small orchard structure into the middle distance. Keep the gold trail and the secret shelf readable with scenery off. |

**Light and motion.** Try golden daylight, soft green-blue canopy shade and restrained green-gold haze. Let broad grass groups move together, with slower branch movement and lighter tips. Test rare leaves away from landings, small grass flecks on turf and dry dust on wood. Keep the still contact disc and avoid suggesting that a fixed deck moves.

**First comparison.** Revisit the first enemy and terrace against R2, then follow Top, the hedge in both directions and all eight reds back to M00. For Timber Trail compare the last six airborne ticks, contact, braking, a miss and the catch. Check both thumbs in portrait and landscape before keeping denser planting.

## 8. Known defects and unresolved observations

**084ea9b · Visually reviewed in the sampled views.** The focused long jump reaches deck 20 and the prior short miss lands on support 15. Real players still need to predict both outcomes, find the recovery and identify the next target. No movement, ledge or timing change followed those observations.

### Prior observations and remaining questions · dd75404

- The earlier M03 overhang measured 0.112 units. Ground contact now has an automated check. Canopy clearance, running sightlines and the return portal still need a human view.
- The older M00 study found 19 rays hidden by the pom after shortening the post to 0.58. That figure belongs to the study actor. Repeat at normal distance with the production rig.
- The previous Meadow capture timeout is retained. The successful production frames supersede that capture gap only. A full run cannot tell us whether a new player predicts the Timber landing.

## 9. Creative ideas and future opportunities

**Deferred · original ideas retained for discussion.** No additional art is commissioned by these notes.

- **A brushed grass lip** — Comb the last few strokes of grass along the edge. Drop the effect if it makes the terrace appear wider in flight.
- **A glimpse through branches** — Let a patch of pale sand show through the hedge from one oblique angle. Keep it if curious players find the opening without mistaking the hedge for a platform.

## 10. Crest routes and gameplay requirements

**Route requirements are unchanged.** The two camera columns retain the linked dd75404 campaign results. The 084ea9b checks cover the named moments in section 11. Full campaign qualification is paused.

Enter freely through Skykeep’s west gate. Checkpoints sit on supports 0 and 2. Top of the Rise enables the summit return on support 3. Top plus two more crests opens [Ring Isles](Ring-Isles.md).

The portal checks the session summit flag. The seal uses durable progress. Check the M00 return after a failed save, including retry and a new session.

| Crest | Save ID | What the player needs to see | Smart Follow | Free |
| --- | --- | --- | --- | --- |
| Top of the Rise | `meadow-summit` | Follow the gold climb to the flat M03 summit. Distinguish the crest from the return portal. | [Saved 1/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 1/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| Behind the Hedge | `meadow-secret` | Discover the opening, see the sand shelf and find a safe way back. | [Saved 10/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 10/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| Meadow Reds | `meadow-reds` | Collect eight red diamonds and return to the reward post on M00. | [Saved 11/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 11/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| Timber Trail | `meadow-mastery` | Long-jump to support 20, brake on the deck or recover on the catch apron. | [Saved 9/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 9/16](Evidence/runs.md#r-fcb83cdbb958fc) |

The last two columns show the earned order on the scripted keyboard route at Balanced. They link to separate production runs. A fraction gives the running save total at that award. Each row has its own ID. [All 16 crests](Qualification.md#routes) covers additional inputs and presets.

## 11. Technical and performance qualification

**084ea9b · Technically verified for the named cases.** [Smart Follow](Evidence/runs.md#r-8c76039a833881) covers the approach, long jump and reward. [Free shortfall on e048822](Evidence/runs.md#r-0bfe508f62d3bf) and [last six steps on e048822](Evidence/runs.md#r-d1d0202c0d38c7) remain earlier evidence. The live control works across all zones. [Simulated touch](Evidence/runs.md#r-3fca37a74eceac) was exercised at home.

[Focused checks](Refinements.md#proof) cover the changes. Startup, live frame timing, memory, transfer, stability, recovery and postgame qualification on this revision are Deferred. The recorded performance limits below still apply.

### Earlier campaign and performance evidence · dd75404

**Automated play · Technically verified.** 8 Smart Follow and 8 Free production runs in closed batches include every crest in this zone. Each used the integrated campaign. 16 paired routes have separate Before and After receipts for the whole campaign. See [Qualification](Qualification.md) for the scope, failures and exact hardware limits.

**Technically verified · recovery.** The [denied finale](Save-recovery.md#denied) preserved 15 confirmed IDs until retry. A new session reopened 16 after retry or 15 after leaving it pending. The file review separately covers Top of the Rise. The [additional journeys](Save-recovery.md#journeys) cover three 13-crest wins, a direct 16 and quiet postgame returns. Physical interruption and player recognition remain open.

**Visually reviewed · sampled frames.** Codex inspected the desktop images above. The paired route index uses exact equality of the recorded perspective projection and view, probe state, save, viewport and time. The browser can reuse previously uploaded matrices. The panel pairs cover state and presentation. Neither is a human playthrough.

**Technically verified · [additional checks](Save-recovery.md#interruptions).** The routes that deferred all red sets and all mastery crests each acquired the missing Meadow crest after victory. Both closed and reopened with all 16.

**Technically verified · first return.** The [return comparisons](Save-recovery.md#same-pose) hold the recorded camera on both sides. With Lookout saved, closing after a denied Top reopened with Lookout. Retrying saved both. With one saved crest the lit [tile and feather](Save-recovery.md#identity) corresponded to its specific ID. See the [recovery and portal routes](Save-recovery.md#first-crest).

**Technically verified · [screen geometry](Interaction.md#hud).** 28 position checks across portrait Smart Follow and landscape Free matched the illustrated and geometry-only M3 game state, camera, HUD and button bounds. Meadow used the same course resources during the controlled loading faults.

**Visually reviewed · [selected stills](Interaction.md#inspection).** Pip is still in the air at input 7261. The marker is visible on the boards. The desktop view shows the gap from the side while the portrait view looks down the timber. Both camera and layout differ.

**Performance preset · [held views](Interaction.md#color).** Timber approach · Portrait [color](Evidence/captures.md#r-8849b22ce49327) / [gray](Evidence/captures.md#r-38c311479f196b) · Landscape [color](Evidence/captures.md#r-c8b1afd2115877) / [gray](Evidence/captures.md#r-adb6a56b7277ac) · Desktop [color](Evidence/captures.md#r-5c97ccb448a2b3) / [gray](Evidence/captures.md#r-279e42c0394df7). The two simulated phone layouts use Free with game or system motion reduction. Desktop uses Smart Follow with motion enabled. Compare the moving route on real screens.

[Gesture feedback](Interaction.md#gestures) · [Rotate and recenter](Interaction.md#rotation) · [Reduced motion and focus](Interaction.md#motion) · [Physical test record](Qualification.md#field)

**Technically verified · sampled production output.** [First entries](Performance.md#entries) peaked at 88,376 additional bytes in 12 samples. 6/6 short native-cadence desktop trials within 20 ms. Highest p95 18.4 ms. [Individual trials](Performance.md#frames). The measurements use a GeForce GTX 1070. A separate [instrumented sample](Performance.md#meters) recorded a median of 57 draws and 104,392 submitted triangles across 60 callbacks, including shadows. [Development session](Performance.md#development) · 21,716 movement frames in this area. p95 18.1 ms, longest 41.2 ms. These numbers describe the diagnostic build.

**In progress · performance.** Title p75 ≤3 s, playable Skykeep p75 ≤5 s, desktop p95 ≤20 ms, mobile p95 ≤40 ms and ≥30 sustained fps. Initial transfer ≤3 MB, each uncached course ≤4 MB. Verify memory, disposal, thermals and 30 minutes of stability. The [current budget table](Qualification.md#budgets) distinguishes exact-output results, historical measurements and pending physical checks.

[Automated evidence](Checks.md) · [Frame record](Records/dd75404-d5d4474f/Frames.json) · [All 16 crests](Qualification.md#routes) · [Route data](Records/dd75404-d5d4474f/Campaign.json) · [Art requirements](../../docs/preproduction/STARSTEP-Art-Production-Contract-v0.4.md)

## 12. Physical testing and visual acceptance

**Deferred by Henry.** No new hardware result, independent observation or approval accompanies this update. Browser checks are recorded separately.

**Planned · physical.** A real standard controller, iPhone Safari and Android Chrome are still required in both camera modes. Test each phone in portrait and landscape at default and Performance, in grayscale, with sound off and both system and game motion reduction. Check the real HUD, control feedback, reach, recovery, focus and reload. Browser simulation supplies no physical credit.

**Planned · independent player.** Call out the first safe edge, take two different jump lengths, discover the hedge and brake on the mastery deck. Confirm a save after a fall and retry. Record first attempts before giving hints. No new uncoached verdict is on file.

**Planned · owner review.** Camera, controls and the illustrated opening require independent decisions. The material waiver covers only four standalone phone material trials. The game, phones, controller and visual review remain in scope. [P4 carryover](Evidence/sources.md#r-4cf490fd799683) · [Owner record](Evidence/sources.md#r-e5b82e9d78bee3)

## 13. Owner decisions

**20 December 2026 Chicago · Henry.** Resolve confirmed visibility, camera and gesture issues. Pause qualification. Keep O02 camera, O02 controls and O03 illustrated opening as separate decisions. The material decision remains in force.

**20 December 2026 · Baseline** — [O01 and D8](../../docs/preproduction/stage7/owner-decisions.md) establish Toon A and the exact R2 reference. Preserve its [reference identity](../../docs/preproduction/stage7/meadow-reference.json) and the two tree omissions at M05.

Henry accepted the two M05 omissions, unchanged M03 pivot for a footing check, 0.58 M00 post and stamped gold. The exact R2 rest view is the dated D8 reference. Preserve its original camera and pose. Its acceptance does not cover the new moving view.

On 20 December Henry closed Priority 4 with validation carried forward and lifted the production hold. He delegated the material choice. Toon A was selected, and he confirmed 20 December 2026 as the effective date of the exact Meadow R2 reference. M3 is the active 16-crest campaign. M2 remains a historical regression reference.

**Question for Henry after play** — Does the playable orchard meet R2 at chase distance while keeping the first landing and Timber legible?

[Prior decisions](../../docs/preproduction/stage7/owner-decisions.md) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [Production scope](../verification/priority-5-production.md) · [Historical M3 verification](Evidence/sources.md#r-2362176719213f)

### Earlier references

[Terrain](../../src/game/art/terrain.ts) · [Paint](../../src/game/art/terrain-paint.ts) · [Timber](../../src/game/art/timber-guide.ts) · [Pickups](../../src/game/art/collectibles.ts) · [Material comparison](Evidence/captures.md#r-23cb6b30a69be1)

[Route notes](../../docs/preproduction/stage7/meadow-routes.md) · [Earlier portable receipt · hero5a](Evidence/sources.md#r-2651eef86e735a) · [earlier Meadow capture](Evidence/runs.md#r-484129f77f1642) · [field02 study](Evidence/runs.md#r-789918318507de) · [field03](Evidence/runs.md#r-d80fe921366faf)

## 14. Dated change history

- **2026-12-21 · Codex · 9d41e95** — Linked the integrated worker build and its focused checks. Retained the earlier captures and qualification limits.

- **2026-12-21 · Codex · 186b5d1** — Recorded the source push and confirmed the reviewed tree matches GitHub. No asset or acceptance change.

- **20 December 2026 Chicago · 21 December UTC · Codex · 084ea9b** — Connected the fixed landing redraw and tap cue to the Timber approach, retained the earlier shortfall and recorded contact on the receiving deck. [Seven changes](Refinements.md) · [Evidence index](Records/084ea9b-e919bfa0/Refinements.json). The proposed production work and earlier captures are preserved.

- **2026-12-20** — Established this zone record from M3 campaign data, existing art and the vista01 capture. Production review remains open.
- **2026-12-20 Chicago / 2026-12-21 UTC · Codex · dd75404** — Recorded fitted terraces, the tested summit root, five visible trees, separate M00 and M03 treatments, timber hardware and enemy motion. Preserved both unsupported tree exclusions, the earlier timeout and R2. Replaced the primary image using [Frame record](Records/dd75404-d5d4474f/Frames.json). Kept the original PNG, prior decisions and comparisons. The [Qualification](Qualification.md) record gives the latest test scope. Owner review is open.
- **2026-12-21 UTC · Codex · dd75404** — Matched startup and first-visit receipts to the reviewed bytes. Kept the separate rebuild and the first-movement risk in the [performance record](Performance.md). [Development stability](Performance.md#development) covered 39.5 minutes, 72 course entries, 5 remounts, 6 context recoveries and a final 16-crest reload. A 219 ms Ring interval needs follow-up.
- **2026-12-21 UTC · Codex · dd75404** — Added the [settled home views](Save-recovery.md#same-pose) and [confirmed restoration](Save-recovery.md#confirmation). Kept misses and excluded comparisons separately.
- **2026-12-21 UTC · Codex · dd75404** — Linked the [13 and 16 crest journeys](Save-recovery.md#journeys), twelve reopens and the [input and recovery checks](Save-recovery.md#interruptions).
- **2026-12-21 UTC · Codex · dd75404** — Linked additional scoped checks for the shared graphics, controls and environmental cues. Reconciled the [Pip export, planning split and transfer](Inventory-crosswalk.md#pip) with the same model used here. Added [M3 construction checks](Checks.md#constructors) for fallback Pip, supporting artwork and placement, plus [package and sound checks](Checks.md#support). Mapped the contracted views to samples and remaining checks. Confirmed the wheat circle at the summit and the low white blooms on the ascent.

- **2026-12-21 UTC · Codex · dd75404** — Rechecked the HUD, camera and controlled load failures. Linked the [color and grayscale views](Interaction.md#color) and [simulated touch checks](Interaction.md#gestures) here. Physical review remains open.

- **2026-12-21 UTC · Codex · M3 `dd75404` / `d5d4474fa397`** — Recorded orchard, turf, critter and timber proposals while preserving D8, M03, the M05 omissions and the M00 post. See [proposed production work](#production-proposals) for affected assets. Implementation, verification and owner review are unchanged.

*Keep this page current at each asset, direction, build, test or decision change. Record the date, source, output, affected ID, reviewer, result, remaining evidence and reason for any rejection. Keep the prior images and approvals tied to their own versions.*
