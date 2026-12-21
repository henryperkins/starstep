# Ring Isles

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · [Meadow Rise](Meadow-Rise.md) · **Ring Isles** · [Ember Stair](Ember-Stair.md) · [Crown of Skykeep](Crown-of-Skykeep.md)

[Proposed production work](#production-proposals) · [Shared art and effects](Shared-assets.md#production-proposals)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Earlier matched views](Comparisons.md) · [41 earlier art comparisons](Switches.md) · [Shared assets](Shared-assets.md) · [Qualification](Qualification.md)

**Make the gap feel thrilling and the landing look certain.**

STARSTEP · M3 · Priority 5 · Course art · Moving islands · `clouds` <br>
**Implemented · Source 9d41e95 · Views 084ea9b · Qualification deferred** · 20 December 2026 Chicago · 21 December UTC <br>
4 crests · 6 gold and 8 red coins · 2 checkpoints · 12 solids including 1 shuttle

## 1. Purpose and player experience

Let the player judge distance before committing to a jump. Fixed slabs, a single moving island and the optional branches should look related while remaining easy to distinguish in motion.

> **Next playtest** — Can players tell where the moving island will be when Pip lands, even with reduced graphics and no color?

## 2. Visual identity and artistic direction

**A chain of stone instruments suspended in clean air.** Pale, matte cloudstone catches the sky. Layered slate sides give each island weight. Restrained brass bands pick out real edges, with clear air beneath them. Keep cloud wisps soft and broken, especially below a jump.

The wide view should feel quieter than [Meadow Rise](Meadow-Rise.md). Use the circular plaza as a landmark for returning players. Reserve the strongest moving outline for the actual shuttle.

Base environment from the [M3 course data](../../docs/verification/m3-campaign-freeze.json) — upper sky `#4e97dc` · horizon `#d7ecff` · fog `#b9d7f2`. Use [Toon A](../../docs/preproduction/stage7/production-material.json) for the finish.

## 3. Current production screenshots

*The latest image here comes from the illustrated comparison at `084ea9b`. Section 4 distinguishes the newer worker build.*

![Pip stands on the moving cloudstone shuttle with the brass front chevrons above the touch lesson and the next island visible.](Views/084ea9b-e919bfa0/Ring-Isles.png)

*Boarding the moving platform on support 4 with three saved. Compare the distance above the lesson at the edge closest to Pip.* <br>
[Full size](Views/084ea9b-e919bfa0/Ring-Isles.png) · [Browser receipt](Evidence/runs.md#r-dbc1de44551f7d) · [Takeoff](Illustrated-comparisons.md#approach) · [Shuttle before and after](Illustrated-comparisons.md#board) · [Repeated landing view](Illustrated-comparisons.md#impact) · [Touch cue](Illustrated-comparisons.md#thumb)

**084ea9b · After** · Windows Chrome · Smart Follow · 390 × 844 · DPR 3 · default graphics · production Pip · `at-2116-after` · 3 earned · 3 saved. The phone viewport is simulated. [Capture identity and matching state](Records/084ea9b-e919bfa0/Refinements.json).

### Earlier illustrated reference · dd75404

![The second checkpoint looks over a fixed cloudstone plaza toward the moving island. Two red diamonds flank the center line.](Views/dd75404-d5d4474f/Ring-Isles.webp)

*Follow the brass edge across the air. Keep the soft cloud clearly separate from the pale walking surface.* <br>
[Full size](Views/dd75404-d5d4474f/Ring-Isles.webp) · [Production capture](Evidence/runs.md#r-2a6f21951e7a06) · [Same route, both finishes](Comparisons.md#clouds)

Windows Chrome 159 · desktop keyboard route · 1280 × 800 · DPR 1 · Smart Follow · Balanced · After · production Pip. Input `1907` · 3 earned · 3 saved. [Frame record](Records/dd75404-d5d4474f/Frames.json) contains the pose, clock, viewport, camera, inputs, file hashes and source receipt.

![Pip approaches a shuttle with paired chevrons, brass edging and a contact ring.](Views/dd75404-d5d4474f/Ring-Isles-2110.webp)

*The chevrons move with the platform. This frame captures an approach. A complete test still has to cover boarding from both sides and the cycle boundary.*

[Boarding the moving island](Views/dd75404-d5d4474f/Ring-Isles-2110.webp) · [Hidden Nimbus approach](Views/dd75404-d5d4474f/Ring-Isles-3315.webp)

**Before and After** <br>
[Smart 1930](Comparisons.md#smart-1930) · [Smart 2110](Comparisons.md#smart-2110) · [Free 1930](Comparisons.md#free-1930) · [Free 2110](Comparisons.md#free-2110) · [clouds far](Comparisons.md#clouds-far) · [clouds secret](Comparisons.md#clouds-secret) · [clouds reds](Comparisons.md#clouds-reds) · [clouds mastery](Comparisons.md#clouds-mastery)

## 4. Current build and evidence identity

**Source revision · 21 December 2026.** `9d41e95` includes the startup and terrain changes. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Shared texture preparation](Shared-assets.md#opening-worker). The latest illustrated comparisons below still use `084ea9b`. The new build has no new visual or performance verdict.

**Source push · 21 December 2026.** [Commit `186b5d1`](Records/084ea9b-e919bfa0/Source-publication.json) on `handoff/m3-ember` has the same source tree as `084ea9b`. The playable file, screenshots and earlier test results retain their original build IDs. Qualification remains paused.

**Illustrated comparison build.** `084ea9b2a35a66fe2834ea00081df62c72989af6` · [69-file browser output](Evidence/runs.md#r-049e8e63f45ab1) · SHA-256 `e919bfa01d565a38ae39f21c0dce5d6b4bacd4693b72e95276749ff8c85dd25e`. The [archived 084ea9b game](README.md#versions) is a separate local file with SHA-256 `295f502d7c9e3e02453086a15871237848d23e80e5b282142e64e71b078d4729`. [Portable check](Evidence/runs.md#r-dc4ef9a4bef112) · [Comparison shortcuts](Evidence/runs.md#r-131f711fd83342) · [Renderer](../../src/game/render.ts) · [Controls](../../src/game/production.ts) · [Working copies](Evidence/sources.md#r-87594c297a42f4).

**Earlier evidence.** The art inventory and complete campaign receipts below belong to `dd75404e6adb2398380b380a6ca2991f466ea6bb` · output `d5d4474fa3970593c69db1fb26ca33a92da397ece1642f429d6543aa3212c162`. [Earlier M3 · dd75404](README.md#versions) · [Build identities](Records/dd75404-d5d4474f/Identity.json) · [Earlier file check](Evidence/sources.md#r-8cd504f3d43737). [The six-change intermediate build](README.md#versions) and [Seven changes](Refinements.md) keep their own identities.

**Historical view** · [Original development frame](Views/Ring-Isles.png) · [vista01 / at-1907](Evidence/runs.md#r-0146e34547c202) · [Original text, preserved verbatim](Records/dd75404-d5d4474f/Originals/Ring-Isles.md.txt). The original image matches its development capture. That session did not record a production output hash.

[Production scope](../verification/priority-5-production.md) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [Course data](../../docs/verification/m3-campaign-freeze.json) · [Earlier renderer](../../src/game/render.ts) · [Earlier switch definitions](../../src/game/production.ts) · [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json)

## 5. Complete asset inventory

**084ea9b · Presentation changes.** [Shuttle approach](Illustrated-comparisons.md#approach) · [Landing camera](Illustrated-comparisons.md#impact) · [Gesture feedback](Illustrated-comparisons.md#thumb) · [Sunwing medal](Illustrated-comparisons.md#medal). [Shared control and asset mapping](Refinements.md#what-changed) records related IDs, editable sources, verification and dependencies once. The 23 separately packaged resources match the earlier inventory. The table keeps the evidence for each original asset. Some changes apply on the trip home or on collection.

14 entries are maintained here, with 52 other bindings referenced below. [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json) lists 55 individual level and presentation entries for this zone, including any omitted placements. The original order ID remains visible even for a retired part.

solids 12 · props 15 · coins 14 · stars 4 · checkpoints 2 · cues 7 · returnPortal 1.

A status covers only the adjacent evidence. **Technically verified** refers to the linked check. **Visually reviewed** means Codex inspected that frame. **Planned** in the verification column leaves the individual review open. Neither establishes physical play or Henry’s acceptance. Test numbers link to the exact assertion. Source families include editable inputs, runtime files, dependencies and follow-up work. A switch name links to its comparison record.

**Local comparison controls** · [Side by side](Switches.md) · [Crosswalk](Inventory-crosswalk.md) <br>
[`cloudstone`](Treatments.md#switch-cloudstone) · [`brass`](Treatments.md#switch-brass) · [`shuttle`](Treatments.md#switch-shuttle) · [`wisps`](Treatments.md#switch-wisps)

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-terrain-cloud-crown"></a>`terrain.cloud.crown` · Refine | Implemented | Technically verified · [20](Checks.md#case-20) · [HUD and fallbacks](Interaction.md#hud) | Cloudstone seams match each existing tread and the cool slate underside. [`cloudstone`](Treatments.md#switch-cloudstone) | [`isles`](Shared-assets.md#kit-isles) · [check](Shared-assets.md#kit-isles) |
| <a name="asset-prop-cloud-wisp"></a>`prop.cloud.wisp` · Refine | Implemented | Technically verified · [22](Checks.md#case-22) | Curved vapor below the fall boundary, with no landing surface. [`wisps`](Treatments.md#switch-wisps) | [`isles`](Shared-assets.md#kit-isles) · [check](Shared-assets.md#kit-isles) |
| <a name="asset-prop-cloud-mover-rim"></a>`prop.cloud.mover.rim` · Refine | Implemented | Technically verified · [23](Checks.md#case-23) · [Held grayscale views](Interaction.md#color) | Chevrons and brass follow the live shuttle transform at both travel limits. [`shuttle`](Treatments.md#switch-shuttle) | [`isles`](Shared-assets.md#kit-isles) · [check](Shared-assets.md#kit-isles) |
| <a name="asset-ring-slate"></a>`ring.slate` · Refine | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Ring-Isles-3315.webp) · A dark band and brass detail separate the side from its pale top. The approach samples a single camera. | Layer slate and brass on the outer face, maintaining the genuine top plane. [`brass`](Treatments.md#switch-brass) | [`isles`](Shared-assets.md#kit-isles) · [check](Shared-assets.md#kit-isles) |
| <a name="asset-ring-altar"></a>`ring.altar` · Refine | Implemented | Technically verified · [geometry](Checks.md#geometry-ring-altar) · Eight sockets on support 3 at (0, −30.8), below the reward. Check the checkpoint separation during the approach. | Use the shared red mosaic at support 3. Keep the plaza and the checkpoint distinct. [`markers`](Treatments.md#switch-markers) | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-ring-moving-island"></a>`ring.moving.island` · Refine | Implemented | Technically verified · [23](Checks.md#case-23) · [Held grayscale views](Interaction.md#color) | Preserve the existing moving support, offsets, extrema and top. [`shuttle`](Treatments.md#switch-shuttle) | [`isles`](Shared-assets.md#kit-isles) · [check](Shared-assets.md#kit-isles) |
| <a name="asset-ring-return"></a>`ring.return` · Refine | Implemented | Technically verified · [58](Checks.md#case-58) | Match the existing Ring return and activation rule. [`markers`](Treatments.md#switch-markers) | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-audio-ring"></a>`audio.ring` · Retain | Implemented | Technically verified · [323](Checks.md#case-323) · Increased wind gain on the cloud route. No listening verdict. | Existing Ring wind and reward treatment. | [`sound`](Shared-assets.md#kit-sound) · [check](Shared-assets.md#kit-sound) |
| <a name="asset-ring-wayfinders"></a>`ring.wayfinders` · Author | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Ring-Isles-2110.webp) | Compass faces at the two low posts near Last Isle. [`brass`](Treatments.md#switch-brass) | [`isles`](Shared-assets.md#kit-isles) · [check](Shared-assets.md#kit-isles) |
| <a name="asset-ring-corner"></a>`ring.corner` · Author | Implemented | Technically verified · [22](Checks.md#case-22) | Corner fans, engraved tide line and brass return on the eleven fixed slabs. [`brass`](Treatments.md#switch-brass) | [`isles`](Shared-assets.md#kit-isles) · [check](Shared-assets.md#kit-isles) |
| <a name="asset-ring-stripes"></a>`ring.stripes` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Ring-Isles-2110.webp) | Seven blue and mint takeoff bars stay on the supplied markers. Keep both Across the Wind jumps distinct. | [`isles`](Shared-assets.md#kit-isles) · [check](Shared-assets.md#kit-isles) |
| <a name="asset-ring-plaza"></a>`ring.plaza` · Refine | Implemented | Technically verified · [20](Checks.md#case-20) · [frame](Views/dd75404-d5d4474f/Ring-Isles.webp) | Cloudstone plaza on support 3, between the second checkpoint and the eight-red reward. [`cloudstone`](Treatments.md#switch-cloudstone) | [`isles`](Shared-assets.md#kit-isles) Keep the checkpoint distinct from the red return post at player height. |
| <a name="asset-ring-nimbus"></a>`ring.nimbus` · Refine | Implemented | Technically verified · [frame](Views/dd75404-d5d4474f/Ring-Isles-3315.webp) · [geometry](Checks.md#geometry-ring-nimbus) · Supports 6–8 have matched visual bounds. The linked frame is 28 scheduled steps before the reward. Check the reverse view. | Side steps 6–8 retain the path to Hidden Nimbus and its reverse view. [`brass`](Treatments.md#switch-brass) | [`isles`](Shared-assets.md#kit-isles) Check discovery from the left, return direction and depth in grayscale. |
| <a name="asset-ring-wind"></a>`ring.wind` · Refine | Implemented | Technically verified · [geometry](Checks.md#geometry-ring-wind) · Edge paint meets the six limits of each right-side support 9–11 within 0.00001 units. Check the jumps in motion. | Steps 9–11 carry the right-hand long jumps and their return. [`brass`](Treatments.md#switch-brass) | [`isles`](Shared-assets.md#kit-isles) Check two jumps and braking on 11. Keep the apparent lip inside the landing surface. |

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

**084ea9b · Implemented.** The narrow-screen view opens around the fixed lane instead of following the shuttle sideways. The near lip, direction marks and far platform stay visible together on boarding. Repeated draws of the same impact reuse the first shake offset. Free look can release the extra framing.

- Existing carved cloudstone, tiled seams and slate faces now have additional painted grain. Fixed islands carry corner fans, brass returns and a tide line. The circular second-checkpoint plaza and two compass posts are in the current route.
- Support 4 has its own moving brass and paired chevrons. Its underlying geometry and the trim use the live offset, with a horizontal amplitude of 3.9 units and a five-second cycle. Automated geometry covers both extremes and the runtime offset.
- Soft lobes and additional vapor strokes stay below the fall plane at Y −9. Wind can stop while the shuttle continues. Seven launch bars, six halos, eight red diamonds, ranked checkpoints and the return emblem share the existing route.
- The left island chain leads to Nimbus on support 8. The two-jump right branch ends on 11. These are implemented objectives with separate receipts for the route, the view and the assisted or unassisted input used.

**Renderer and editable source** <br>
[ring](../../src/game/art/ring.ts) · [quarry](../../src/game/art/quarry.ts) · [isle-finish](../../src/game/art/isle-finish.ts) · [course-illustration](../../src/game/art/course-illustration.ts) · [waymarks](../../src/game/art/waymarks.ts) · [wind](../../src/game/art/wind.ts) · [skyline](../../src/game/art/skyline.ts)

## 7. Remaining production work

**Deferred · qualification.** Keep the remaining artwork and play observations below open. Check the current examples before commissioning replacements. The proposals describe options against their stated earlier baseline.

- Check full-cycle boarding from both edges at center and both reversals, including the wrap and a deliberately short crossing. Compare the projection to the actual first supported frame.
- Review the plaza, the two side routes, distant clouds and brass in grayscale with wind and scenery reduced. Judge the return direction from Nimbus and the second mastery jump.
- Repeat the fourth-crest readback, retry and reopen with physical controls and real device suspension. Keep the controlled M3 traces separate from the historical save exercise.

**Required views · In progress**

ART/RI-V01 to V05. Record the camera, platform phase, takeoff, nearest edge, contact and miss. The position test alone cannot tell whether the jump reads. This table links each requirement to a current example. Complete motion review and independent acceptance remain open. [Pip across all areas](Inventory-crosswalk.md#art-pip).

| View | Evidence for this part only | What remains |
| --- | --- | --- |
| [`ART/RI-V01`](Inventory-crosswalk.md#view-ri-v01) · Entry and first island | [Later plaza](Views/dd75404-d5d4474f/Ring-Isles.webp) · [Stone](Switches.md#cloudstone) | Check the actual start island and next silhouette. The lead image shows the later plaza and cannot establish entry visibility. |
| [`ART/RI-V02`](Inventory-crosswalk.md#view-ri-v02) · Widest required crossing | [Flight](Comparisons.md#smart-2110) · [Wide flight](Comparisons.md#free-2110) · [Wisps](Switches.md#wisps) | Identify the limiting gap on the chosen path. Follow takeoff, support disc, nearest edge and miss without visual support from wisps. |
| [`ART/RI-V03`](Inventory-crosswalk.md#view-ri-v03) · Shuttle extrema | [Moving rim](Switches.md#shuttle) · [Boarding](Views/dd75404-d5d4474f/Ring-Isles-2110.webp) | Capture both reversals, the seam at cycle wrap, the catch and departure. Compare painted and actual support during motion. |
| [`ART/RI-V04`](Inventory-crosswalk.md#view-ri-v04) · Reds, secret and return | [Nimbus approach](Views/dd75404-d5d4474f/Ring-Isles-3315.webp) · [Reds](Comparisons.md#clouds-reds) · [Right branch](Comparisons.md#clouds-mastery) | Trace all eight pickups, the plaza, both side paths, a missed jump, checkpoint and return. Test the reverse angle from Nimbus. |
| [`ART/RI-V05`](Inventory-crosswalk.md#view-ri-v05) · Depth at reduced quality | [Far scenery](Switches.md#distance) · [Rim](Switches.md#brass) | Check approach, far island, brass and non-solid clouds with all optional effects off, Performance and grayscale. |

- [ ] **ART/RI-V01–V02** — Start at the entry and repeat the widest crossing. Keep the target, Pip’s boots and the support disc visible from takeoff through contact. Include a deliberate shortfall.
- [ ] **ART/RI-V03** — Board from both sides near each extreme and at center. Ride across the cycle boundary, step off and inspect the rim for drift.
- [ ] **ART/RI-V04–V05** — Find Nimbus, complete the reds and both mastery jumps, recover at checkpoint 2 and return home. Compare depth in grayscale. Check a failed readback, retry and actual reload.

An unchecked item calls for the full sequence and evidence under the requested conditions. Partial coverage is credited separately in sections 5, 10 and 11.

<a name="production-proposals"></a>
### Proposed production work

**Give the floating islands weight and the shuttle a distinct silhouette.** Treat the islands as parts of a celestial observatory. The stone tops should look calm and solid, with most of the craftsmanship beneath them. Use the plaza as the landmark for finding the way back.

> **Recommendation only · High priority.** The baseline column describes M3 `dd75404` / `d5d4474fa397`. The proposed actions are options for a future comparison. Section 5 retains the actual dispositions and verification evidence. Section 13 retains Henry’s decisions. See the [shared definitions and review criteria](Shared-assets.md#production-proposals).

**Current views** · [Checkpoint plaza](Views/dd75404-d5d4474f/Ring-Isles.webp) · [Shuttle approach](Views/dd75404-d5d4474f/Ring-Isles-2110.webp) · [Side island and halo](Views/dd75404-d5d4474f/Ring-Isles-3315.webp)

| Asset or effect | M3 baseline | Proposed action | Finish to compare |
| --- | --- | --- | --- |
| [Cloudstone tops](#asset-terrain-cloud-crown) | Matte pale stone, seams and grain separate the route from open air. | **Retain** | Keep the true, square support outline. Preserve clear takeoff bars and a quiet area around the predicted contact. |
| [Stone courses](#asset-ring-slate) | Layered slate faces carry a tide line and brass returns. | **Refine** | Vary tile tone across broad groups, recess selected courses and use a restrained engraved panel below each edge. Avoid secondary horizontal lines that resemble ledges. |
| [Island undersides](#asset-ring-corner) | Repeated straight-sided foundations share corner fans and brass trim. | **Replace** | Replace only the repeated lower silhouette with inward-tapered carved cloudstone. Keep the top, fixed rim, clearance, collision and fall boundary. Reject any shape that appears to bridge a gap. |
| [Celestial construction pieces](#asset-ring-slate) | Fixed islands already have carved stone and decorative bands. | **Create** | Prototype a small reusable set of underside ribs, keystones and incomplete engraved rings. Keep these darker than the playable rim and fully inside its footprint. |
| [Fixed brass trim](#asset-ring-corner) | Corner fans and narrow brass edges identify fixed tops. | **Retain** | Preserve their single readable edge. Limit glints so they never resemble coins. |
| [Checkpoint plaza](#asset-ring-plaza) | A circular compass identifies the second checkpoint. | **Refine** | Make the compass recognizable on the return from both branches. Use bolder cardinal shapes and keep the active checkpoint rank clear of the ornament. |
| [Moving shuttle](#asset-ring-moving-island) | Support 4 carries live brass trim and paired chevrons. | **Refine** | Give the lower carriage a distinct profile and paired engraving that reads even when stationary. Test a faint energy response underneath only if it preserves clear air at both ends. |
| [Moving rim and launch paint](#asset-prop-cloud-mover-rim) | The rim follows the moving support. Seven bars and six halos serve separate route cues. | **Retain** | Keep the paired arrows, actual offsets and existing markings. Reserve directional pairs for the mover. The two Across the Wind jumps must read separately. |
| [Wayfinders and home](#asset-ring-wayfinders) | Two compass posts flank Last Isle and the return has a home emblem. | **Refine** | Give the posts small astronomical faces. Frame the home symbol in local brass without changing its shared silhouette. |
| [Nimbus and reds](#asset-ring-nimbus) | The left chain leads to Hidden Nimbus. The reds reward sits on support 3. | **Refine** | Use a distinctive low-relief pattern at Nimbus and a celestial dial behind the eight sockets at the altar. Keep a visible bearing back to the plaza. |
| [Wisps](#asset-prop-cloud-wisp) | Soft lobes and vapor strokes sit below Y −9. | **Refine** | Break vapor into curved, unequal shapes. Keep the gap open beneath any jump and avoid flat cloud shelves. |
| [Distant isles and cloud sea](Shared-assets.md#asset-renderer-distance) | Cloud banks, peaks and distant floating forms already give depth. | **Create** | Extend the [shared cloud layers](Shared-assets.md#production-kits) with low-contrast observatory ruins and distant islands. Use slow parallax and avoid silhouettes that suggest reachable platforms. |

**Light and motion.** Compare cool daylight, blue-lavender side shade and warm brass. Let distant vapor suggest wind, with the highest contrast on the shuttle. With scenery, wind and optional motion off, the carriage must remain recognizable and travel normally.

**First comparison.** Record the actual entry island separately from the plaza. Board support 4 from each edge at center, both reversals and cycle wrap. Preserve the five-second cycle and 3.9-unit amplitude. Inspect the nearest lip, landing cue, shortfall and recovery. Follow Last Isle, the Nimbus return, Isle Reds and both right-hand jumps through the stop on support 11. Keep the [recorded frame delay](Performance.md#development) separate from the readability review.

## 8. Known defects and unresolved observations

**084ea9b · Visually reviewed in the sampled views.** The held-view displacement has a bounded repair. A narrow Smart Follow boarding sample shows the full chevrons. The result does not settle motion comfort, jump timing or a missed boarding with real controls. The earlier 219 ms development interval remains open.

### Prior observations and remaining questions · dd75404

- The first exact-view audit caught camera displacement immediately after reaching the plaza. The replacement uses a later held frame. The original is retained as a movement observation.
- The camera can leave little margin for Pip, the disc and the next lip in a narrow view. The paired approach does not settle jump prediction or recovery after a shortfall.
- The old register still calls all three material orders deferred. Both the retained base carving and the newer finish render in M3. The older deferral belongs to the study period.

**In progress · frame delay.** One 219 ms interval was recorded during Ring traversal on the development server. The [sample log](Performance.md#development) preserves the gap. Its cause and reproducibility remain open.

## 9. Creative ideas and future opportunities

**Deferred · original ideas retained for discussion.** No additional art is commissioned by these notes.

- **A windward edge** — Brush a faint weathering pattern along the vertical slate face. Keep it if players judge height better without seeing a second ledge.
- **Brass with a rhythm** — Try paired engraved ticks on the moving rim and a plain fixed rim. Reject them if they resemble jump commands or imply a longer deck.

## 10. Crest routes and gameplay requirements

**Route requirements are unchanged.** The two camera columns retain the linked dd75404 campaign results. The 084ea9b checks cover the named moments in section 11. Full campaign qualification is paused.

Enter from Skykeep at 3 crests including Top of the Rise. Checkpoints occupy supports 1 and 3. Last Isle enables the return on support 5. At 6 crests including Last Isle, [Ember Stair](Ember-Stair.md) opens.

The shuttle is support 4. Its position changes continuously, even with optional breeze stopped. The checkpoint rank is independent of eight-red progress.

| Crest | Save ID | What the player needs to see | Smart Follow | Free |
| --- | --- | --- | --- | --- |
| Last Isle | `clouds-far` | Read the main crossing, moving shuttle and far crest as one route. | [Saved 4/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 4/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| Hidden Nimbus | `clouds-secret` | Look left for the side island. Check the view back to the plaza. | [Saved 5/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 5/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| Isle Reds | `clouds-reds` | Collect eight red diamonds and return to the reward on support 3. | [Saved 7/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 7/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| Across the Wind | `clouds-mastery` | Read two striped long jumps in sequence and brake on support 11. | [Saved 6/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 6/16](Evidence/runs.md#r-fcb83cdbb958fc) |

The last two columns show the earned order on the scripted keyboard route at Balanced. They link to separate production runs. A fraction gives the running save total at that award. Each row has its own ID. [All 16 crests](Qualification.md#routes) covers additional inputs and presets.

## 11. Technical and performance qualification

**084ea9b · Technically verified for the named cases.** [Smart Follow takeoff and boarding](Evidence/runs.md#r-dbc1de44551f7d) and [Free landing comparison](Evidence/runs.md#r-431ec455452558) use the current build. All five Free impact samples changed on a second draw Before and held After. [Isolated Free lane on e048822](Evidence/runs.md#r-6b6ac963846812) is an earlier source-equivalent camera example.

[Focused checks](Refinements.md#proof) cover the changes. Startup, live frame timing, memory, transfer, stability, recovery and postgame qualification on this revision are Deferred. The recorded performance limits below still apply.

### Earlier campaign and performance evidence · dd75404

**Automated play · Technically verified.** 8 Smart Follow and 8 Free production runs in closed batches include every crest in this zone. Each used the integrated campaign. 16 paired routes have separate Before and After receipts for the whole campaign. See [Qualification](Qualification.md) for the scope, failures and exact hardware limits.

**Technically verified · recovery.** The [denied finale](Save-recovery.md#denied) preserved 15 confirmed IDs until retry. A new session reopened 16 after retry or 15 after leaving it pending. The file review separately covers Top of the Rise. The [additional journeys](Save-recovery.md#journeys) cover three 13-crest wins, a direct 16 and quiet postgame returns. Physical interruption and player recognition remain open.

**Visually reviewed · sampled frames.** Codex inspected the desktop images above. The paired route index uses exact equality of the recorded perspective projection and view, probe state, save, viewport and time. The browser can reuse previously uploaded matrices. The panel pairs cover state and presentation. Neither is a human playthrough.

**Technically verified · [additional checks](Save-recovery.md#interruptions).** Last Isle persisted through a verified retry during graphics loss. Separate readback checks covered a successful write, an ignored write and an intervening rollback. Closing after a rejected write reopened the prior three. A failed readback can leave four on disk before the game confirms the fourth.

**Technically verified · [screen geometry](Interaction.md#hud).** 16 position checks across portrait Smart Follow and landscape Free matched the illustrated and geometry-only M3 game state, camera, HUD and button bounds. 8 samples in this area included the expected loading warning with substitute artwork.

**Visually reviewed · [selected stills](Interaction.md#inspection).** At input 2117 the portrait instruction crosses the outer arrows on the moving island. The two arrows on the deck stay visible. Judge timing during motion.

**Performance preset · [held views](Interaction.md#color).** Shuttle contact · Portrait [color](Evidence/captures.md#r-0eae14fe3d6957) / [gray](Evidence/captures.md#r-b1a6aec73d5390) · Landscape [color](Evidence/captures.md#r-89fe3aba17e5ca) / [gray](Evidence/captures.md#r-3dce41e122dd37) · Desktop [color](Evidence/captures.md#r-7a2ca3a862663d) / [gray](Evidence/captures.md#r-95c5fc125902a7). The two simulated phone layouts use Free with game or system motion reduction. Desktop uses Smart Follow with motion enabled. Compare the moving route on real screens.

[Gesture feedback](Interaction.md#gestures) · [Rotate and recenter](Interaction.md#rotation) · [Reduced motion and focus](Interaction.md#motion) · [Physical test record](Qualification.md#field)

**Technically verified · sampled production output.** [First entries](Performance.md#entries) peaked at 2,070 additional bytes in 4 samples. The short motion windows cover Meadow and Crown. The measurements use a GeForce GTX 1070. A separate [instrumented sample](Performance.md#meters) recorded a median of 38 draws and 59,122 submitted triangles across 60 callbacks, including shadows. [Development session](Performance.md#development) · 21,763 movement frames in this area. p95 18.1 ms, longest 219.0 ms. These numbers describe the diagnostic build.

In Smart Follow, closing with an unconfirmed Last Isle restored four IDs after a successful write or three after a dropped one. [Readback evidence and excluded Free attempts](Save-recovery.md#early-exit).

**In progress · performance.** Title p75 ≤3 s, playable Skykeep p75 ≤5 s, desktop p95 ≤20 ms, mobile p95 ≤40 ms and ≥30 sustained fps. Initial transfer ≤3 MB, each uncached course ≤4 MB. Verify memory, disposal, thermals and 30 minutes of stability. The [current budget table](Qualification.md#budgets) distinguishes exact-output results, historical measurements and pending physical checks.

[Automated evidence](Checks.md) · [Frame record](Records/dd75404-d5d4474f/Frames.json) · [All 16 crests](Qualification.md#routes) · [Route data](Records/dd75404-d5d4474f/Campaign.json) · [Art requirements](../../docs/preproduction/STARSTEP-Art-Production-Contract-v0.4.md)

## 12. Physical testing and visual acceptance

**Deferred by Henry.** No new hardware result, independent observation or approval accompanies this update. Browser checks are recorded separately.

**Planned · physical.** A real standard controller, iPhone Safari and Android Chrome are still required in both camera modes. Test each phone in portrait and landscape at default and Performance, in grayscale, with sound off and both system and game motion reduction. Check the real HUD, control feedback, reach, recovery, focus and reload. Browser simulation supplies no physical credit.

**Planned · independent player.** Name the moving deck before takeoff. Board from both directions, judge depth in grayscale, fall short and locate the onward path after recovery. Record first attempts before giving hints. No new uncoached verdict is on file.

**Planned · owner review.** Camera, controls and the illustrated opening require independent decisions. The material waiver covers only four standalone phone material trials. The game, phones, controller and visual review remain in scope. [P4 carryover](Evidence/sources.md#r-4cf490fd799683) · [Owner record](Evidence/sources.md#r-e5b82e9d78bee3)

## 13. Owner decisions

**20 December 2026 Chicago · Henry.** Resolve confirmed visibility, camera and gesture issues. Pause qualification. Keep O02 camera, O02 controls and O03 illustrated opening as separate decisions. The material decision remains in force.

**20 December 2026 · Baseline** — [Three inherited orders](../../docs/preproduction/stage7/asset-inventory.json) identify the stone, wisp and moving rim. Their deferred status records earlier scope. Priority 5 covers the full course and all branches.

Priority 5 supersedes the earlier production deferral for the three Ring orders. Keep the original travel, support and branch placements. No new rim or fog verdict is recorded.

On 20 December Henry closed Priority 4 with validation carried forward and lifted the production hold. He delegated the material choice. Toon A was selected, and he confirmed 20 December 2026 as the effective date of the exact Meadow R2 reference. M3 is the active 16-crest campaign. M2 remains a historical regression reference.

**Question for Henry after play** — Which rim and fog combination makes the moving target easiest to predict throughout a full cycle?

[Prior decisions](../../docs/preproduction/stage7/owner-decisions.md) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [Production scope](../verification/priority-5-production.md) · [Historical M3 verification](Evidence/sources.md#r-2362176719213f)

### Earlier references

[Course integration](../../src/game/art/course-illustration.ts) · [Campaign review](../../docs/verification/m3-campaign-review.md) · [Earlier landing views](Evidence/sources.md#r-4d6a1ecc5db617)

[Ring artwork](../../src/game/art/ring.ts) · [Wind artwork](../../src/game/art/wind.ts) · [M3 study register](../../docs/preproduction/m3/asset-inventory.json) · [field03](Evidence/runs.md#r-d80fe921366faf) · [earlier save exercise](Evidence/sources.md#r-95b1a7e162ef57)

## 14. Dated change history

- **2026-12-21 · Codex · 9d41e95** — Linked the integrated worker build and its focused checks. Retained the earlier captures and qualification limits.

- **2026-12-21 · Codex · 186b5d1** — Recorded the source push and confirmed the reviewed tree matches GitHub. No asset or acceptance change.

- **20 December 2026 Chicago · 21 December UTC · Codex · 084ea9b** — Opened the portrait shuttle view, recorded takeoff and boarding and separated camera stability from the outstanding timing observation. [Seven changes](Refinements.md) · [Evidence index](Records/084ea9b-e919bfa0/Refinements.json). The proposed production work and earlier captures are preserved.

- **2026-12-20** — Established this zone record from M3 campaign data, existing art and the vista01 capture. Production review remains open.
- **2026-12-20 Chicago / 2026-12-21 UTC · Codex · dd75404** — Recovered the fixed and moving variants, cloudstone chart, paired chevrons, wisps, posts, altar and both branches. Separated transform tests from crossing readability. Replaced the primary image using [Frame record](Records/dd75404-d5d4474f/Frames.json). Kept the original PNG, prior decisions and comparisons. The [Qualification](Qualification.md) record gives the latest test scope. Owner review is open.
- **2026-12-21 UTC · Codex · dd75404** — Matched startup and first-visit receipts to the reviewed bytes. Kept the separate rebuild and the first-movement risk in the [performance record](Performance.md). [Development stability](Performance.md#development) covered 39.5 minutes, 72 course entries, 5 remounts, 6 context recoveries and a final 16-crest reload. A 219 ms Ring interval needs follow-up.
- **2026-12-21 UTC · Codex · dd75404** — Added the [settled home views](Save-recovery.md#same-pose) and [confirmed restoration](Save-recovery.md#confirmation). Kept misses and excluded comparisons separately.
- **2026-12-21 UTC · Codex · dd75404** — Linked the [13 and 16 crest journeys](Save-recovery.md#journeys), twelve reopens and the [input and recovery checks](Save-recovery.md#interruptions).
- **2026-12-21 UTC · Codex · dd75404** — Linked additional scoped checks for the shared graphics, controls and environmental cues. Reconciled the [Pip export, planning split and transfer](Inventory-crosswalk.md#pip) with the same model used here. Added [M3 construction checks](Checks.md#constructors) for fallback Pip, supporting artwork and placement, plus [package and sound checks](Checks.md#support). Mapped the contracted views to samples and remaining checks. Linked the dark slate face and Hidden Nimbus approach to a reviewed frame.

- **2026-12-21 UTC · Codex · dd75404** — Rechecked the HUD, camera and controlled load failures. Linked the [color and grayscale views](Interaction.md#color) and [simulated touch checks](Interaction.md#gestures) here. Physical review remains open.

- **2026-12-21 UTC · Codex · M3 `dd75404` / `d5d4474fa397`** — Added proposals for underside silhouettes, shuttle recognition and atmospheric depth while retaining the live offset and route markers. See [proposed production work](#production-proposals) for affected assets. Implementation, verification and owner review are unchanged.

*Keep this page current at each asset, direction, build, test or decision change. Record the date, source, output, affected ID, reviewer, result, remaining evidence and reason for any rejection. Keep the prior images and approvals tied to their own versions.*
