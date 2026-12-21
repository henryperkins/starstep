# Crown of Skykeep

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · [Meadow Rise](Meadow-Rise.md) · [Ring Isles](Ring-Isles.md) · [Ember Stair](Ember-Stair.md) · **Crown of Skykeep**

[Proposed production work](#production-proposals) · [Shared art and effects](Shared-assets.md#production-proposals)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Earlier matched views](Comparisons.md) · [41 earlier art comparisons](Switches.md) · [Shared assets](Shared-assets.md) · [Qualification](Qualification.md)

**Bring the colors of home to the highest point in the sky.**

STARSTEP · M3 · Priority 5 · Course art · Final ascent and restoration · `crown` <br>
**Implemented · Source 9d41e95 · Views 084ea9b · Qualification deferred** · 20 December 2026 Chicago · 21 December UTC <br>
1 crest · 9 gold coins · 3 checkpoints · 11 solids including 2 moving decks

## 1. Purpose and player experience

Bring together the chain, the crossing and the climb. Let players see their achievement on the summit, watch it reach the courtyard and understand the difference between a saved ending and all sixteen crests.

> **Next playtest** — Can players read the three-part ascent and recognize exactly when their victory has survived a reload?

## 2. Visual identity and artistic direction

**Skykeep at its most ceremonial.** Reuse the courtyard’s limestone and blue arcades against violet sky and peach clouds. Cyan edges trace the moving timber. Stained glass and alternating wall inlays give the shaft a vertical rhythm. The summit compass and Sunwing are the visual payoff.

Keep the route closer in value and detail to the player than the skyline. The restored world should feel like a place the player already knows. Carry the summit motif back to the courtyard only once victory is confirmed.

Base environment from the [M3 course data](../../docs/verification/m3-campaign-freeze.json) — upper sky `#69459c` · horizon `#ffda94` · fog `#fdd4bf`. Use [Toon A](../../docs/preproduction/stage7/production-material.json) for the finish.

## 3. Current production screenshots

*The latest image here comes from the illustrated comparison at `084ea9b`. Section 4 distinguishes the newer worker build.*

![Pip stands at The Crossing in front of the brass and teal suspended carriages, with ivory towers and a marked route beyond.](Views/084ea9b-e919bfa0/Crown-of-Skykeep.png)

*The Crossing at checkpoint one from a fifteen-crest save. The capture ends before boarding the carriages.* <br>
[Full size](Views/084ea9b-e919bfa0/Crown-of-Skykeep.png) · [Browser receipt](Evidence/runs.md#r-213087f99d5d4b) · [Checkpoint pair](Evidence/runs.md#r-213087f99d5d4b) · [Restored skyline](Illustrated-comparisons.md#home) · [Restored with one pending](Illustrated-comparisons.md#optional) · [Medal while loading](Illustrated-comparisons.md#medal) · [Decoded Sunwing](Views/084ea9b-e919bfa0/settled.webp)

**084ea9b · After** · Windows Chrome · Smart Follow · 1280 × 800 · DPR 1 · default graphics · production Pip · `at-13930-after` · 15 earned · 15 saved. [Capture identity and matching state](Records/084ea9b-e919bfa0/Refinements.json).

### Earlier illustrated reference · dd75404

![Pip faces three gold-cut risers between belfries above a violet cloud sea. Dashed gold marks show the first takeoff.](Views/dd75404-d5d4474f/Crown-of-Skykeep.webp)

*Use the three steps and the distant towers to judge the next landing. Keep each leading edge distinct.* <br>
[Full size](Views/dd75404-d5d4474f/Crown-of-Skykeep.webp) · [Production capture](Evidence/runs.md#r-2a6f21951e7a06) · [Same route, both finishes](Comparisons.md#crown)

Windows Chrome 159 · desktop keyboard route · 1280 × 800 · DPR 1 · Smart Follow · Balanced · After · production Pip. Input `13677` · 15 earned · 15 saved. [Frame record](Records/dd75404-d5d4474f/Frames.json) contains the pose, clock, viewport, camera, inputs, file hashes and source receipt.

![The Sunwing clock rises behind the compass and the final crest, with the return anchor beyond the platform center.](Views/dd75404-d5d4474f/Crown-of-Skykeep-14775.webp)

*The beacon is part of Crown before the award. Confirmation brightens the chapter marks. The separate returned diadem and constellation belong to the courtyard.*

[Moving deck and landing](Views/dd75404-d5d4474f/Crown-of-Skykeep-14150.webp) · [Shaft entrance](Views/dd75404-d5d4474f/Crown-of-Skykeep-14450.webp) · [Summit with crest](Views/dd75404-d5d4474f/Crown-of-Skykeep-14775.webp) · [Summit after saving](Views/dd75404-d5d4474f/Crown-of-Skykeep-14835.webp) · [Victory](Views/dd75404-d5d4474f/victory-after.webp) · [Complete collection](Views/dd75404-d5d4474f/collection-settled-after.webp)

**Before and After** <br>
[Smart 13694](Comparisons.md#smart-13694) · [Smart 14150](Comparisons.md#smart-14150) · [Smart 14450](Comparisons.md#smart-14450) · [Smart 14775](Comparisons.md#smart-14775) · [Smart 14835](Comparisons.md#smart-14835) · [Free 14775](Comparisons.md#free-14775) · [crown finale](Comparisons.md#crown-finale) · [victory](Comparisons.md#victory) · [credits](Comparisons.md#credits) · [next](Comparisons.md#next) · [collection](Comparisons.md#collection) · [finished](Comparisons.md#finished)

## 4. Current build and evidence identity

**Source revision · 21 December 2026.** `9d41e95` includes the startup and terrain changes. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Shared texture preparation](Shared-assets.md#opening-worker). The latest illustrated comparisons below still use `084ea9b`. The new build has no new visual or performance verdict.

**Source push · 21 December 2026.** [Commit `186b5d1`](Records/084ea9b-e919bfa0/Source-publication.json) on `handoff/m3-ember` has the same source tree as `084ea9b`. The playable file, screenshots and earlier test results retain their original build IDs. Qualification remains paused.

**Illustrated comparison build.** `084ea9b2a35a66fe2834ea00081df62c72989af6` · [69-file browser output](Evidence/runs.md#r-049e8e63f45ab1) · SHA-256 `e919bfa01d565a38ae39f21c0dce5d6b4bacd4693b72e95276749ff8c85dd25e`. The [archived 084ea9b game](README.md#versions) is a separate local file with SHA-256 `295f502d7c9e3e02453086a15871237848d23e80e5b282142e64e71b078d4729`. [Portable check](Evidence/runs.md#r-dc4ef9a4bef112) · [Comparison shortcuts](Evidence/runs.md#r-131f711fd83342) · [Renderer](../../src/game/render.ts) · [Controls](../../src/game/production.ts) · [Working copies](Evidence/sources.md#r-87594c297a42f4).

**Earlier evidence.** The art inventory and complete campaign receipts below belong to `dd75404e6adb2398380b380a6ca2991f466ea6bb` · output `d5d4474fa3970593c69db1fb26ca33a92da397ece1642f429d6543aa3212c162`. [Earlier M3 · dd75404](README.md#versions) · [Build identities](Records/dd75404-d5d4474f/Identity.json) · [Earlier file check](Evidence/sources.md#r-8cd504f3d43737). [The six-change intermediate build](README.md#versions) and [Seven changes](Refinements.md) keep their own identities.

**Historical view** · [Original development frame](Views/Crown-of-Skykeep.png) · [vista01 / at-13677](Evidence/runs.md#r-0146e34547c202) · [Original text, preserved verbatim](Records/dd75404-d5d4474f/Originals/Crown-of-Skykeep.md.txt). The original image matches its development capture. That session did not record a production output hash.

[Production scope](../verification/priority-5-production.md) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [Course data](../../docs/verification/m3-campaign-freeze.json) · [Earlier renderer](../../src/game/render.ts) · [Earlier switch definitions](../../src/game/production.ts) · [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json)

## 5. Complete asset inventory

**084ea9b · Presentation changes.** [Landing camera](Illustrated-comparisons.md#impact) · [Gesture feedback](Illustrated-comparisons.md#thumb) · [Sunwing medal](Illustrated-comparisons.md#medal) · [Courtyard sightlines](Illustrated-comparisons.md#home) · [Clear return path](Illustrated-comparisons.md#warning). [Shared control and asset mapping](Refinements.md#what-changed) records related IDs, editable sources, verification and dependencies once. The 23 separately packaged resources match the earlier inventory. The table keeps the evidence for each original asset. Some changes apply on the trip home or on collection.

27 entries are maintained here, with 55 other bindings referenced below. [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json) lists 37 individual level and presentation entries for this zone, including any omitted placements. The original order ID remains visible even for a retired part.

solids 11 · props 6 · coins 9 · stars 1 · checkpoints 3 · cues 6 · returnPortal 1.

A status covers only the adjacent evidence. **Technically verified** refers to the linked check. **Visually reviewed** means Codex inspected that frame. **Planned** in the verification column leaves the individual review open. Neither establishes physical play or Henry’s acceptance. Test numbers link to the exact assertion. Source families include editable inputs, runtime files, dependencies and follow-up work. A switch name links to its comparison record.

**Local comparison controls** · [Side by side](Switches.md) · [Crosswalk](Inventory-crosswalk.md) <br>
[`royal`](Treatments.md#switch-royal) · [`carriages`](Treatments.md#switch-carriages) · [`sunwing`](Treatments.md#switch-sunwing) · [`pennants`](Treatments.md#switch-pennants) · [`ending`](Treatments.md#switch-ending) · [`credits`](Treatments.md#switch-credits)

### Crown

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-crown-stairs"></a>`crown.stairs` · Refine | Implemented | Technically verified · [13](Checks.md#case-13) | Scalloped and chased profiles inset on the three real ascent stages. [`royal`](Treatments.md#switch-royal) | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-carriages"></a>`crown.carriages` · Author | Implemented | Technically verified · [15](Checks.md#case-15) · [Held grayscale views](Interaction.md#color) | Twin rails follow both moving finale decks. [`carriages`](Treatments.md#switch-carriages) | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-skyline"></a>`crown.skyline` · Retain | Implemented | Technically verified · [frame](Views/dd75404-d5d4474f/Crown-of-Skykeep-14150.webp) · [Interruptions](Save-recovery.md#interruptions) · [HUD and fallbacks](Interaction.md#hud) · Two aborted skyline requests were completed after departure. The hub stayed active. A third visit loaded the illustration. | The Sunwing clock and twelve belfries use the second Crown export. | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-sunwing"></a>`crown.sunwing` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Crown-of-Skykeep-14775.webp) · [Interruptions](Save-recovery.md#interruptions) | The current beacon is the winged CrownBeacon in crown-sunwing.glb. The added clock strokes have their own control. | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-flags"></a>`crown.flags` · Author | Implemented | Technically verified · [15](Checks.md#case-15) | Keep the seams fixed. The new wind pass identifies the red fabric on the clock and belfries. [`pennants`](Treatments.md#switch-pennants) | [`crown`](Shared-assets.md#kit-crown) Check anchored seams, stillness and the far belfry silhouettes at Performance. |
| <a name="asset-crown-arcades"></a>`crown.arcades` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Crown-of-Skykeep.webp) | Stone and violet arcade charts wrap the fixed supports without an overhanging cornice. | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-arrows"></a>`crown.arrows` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Crown-of-Skykeep.webp) | Four dashed jump cues guide the takeoffs. Cyan and brass directional paint travels with the timber decks. | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-timber"></a>`crown.timber` · Retain | Implemented | Technically verified · [570](Checks.md#case-570) | Two moving timber decks on 4 and 5 keep their own end grain, arrows and corner pieces. | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-glass"></a>`crown.glass` · Retain | Implemented | Technically verified · [13](Checks.md#case-13) | One stained glass lancet occupies the opening above catch 7, between the two shaft walls. | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-contacts"></a>`crown.contacts` · Retain | Implemented | Technically verified · [13](Checks.md#case-13) | Alternating inlaid contacts on the inside faces of walls 8 and 9 mark both exits. | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-compass"></a>`crown.compass` · Retain | Implemented | Technically verified · [573](Checks.md#case-573) · [Held grayscale views](Interaction.md#color) | Flat summit chart on 10 under the single halo. Reward and portal use separate anchors. | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-clouds"></a>`crown.clouds` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Crown-of-Skykeep.webp) | Round cloud banks sit below the central fall plane or outside the main course. | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-belfries"></a>`crown.belfries` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Crown-of-Skykeep.webp) | Twelve instanced belfries share vertex paint and material with the beacon. Only cloth takes the extra wind treatment. | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-laurel"></a>`crown.laurel` · Author | Implemented | Technically verified · [13](Checks.md#case-13) | Inset corner laurels preserve jump bands, wall art and compass visibility. [`royal`](Treatments.md#switch-royal) | [`crown`](Shared-assets.md#kit-crown) · [check](Shared-assets.md#kit-crown) |
| <a name="asset-crown-clock"></a>`crown.clock` · Author | Implemented | Technically verified · [14](Checks.md#case-14), [15](Checks.md#case-15) | Twelve strokes change color with the confirmed finale. They fit the cobalt ring of the summit beacon. [`sunwing`](Treatments.md#switch-sunwing) | [`crown`](Shared-assets.md#kit-crown) Check the dim face with a denied finale and its lit state after durable readback. |

### Crown archive · Victory and credits · Sound · Markers · Restored world

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-crown-original"></a>`crown.original` · Retire | Deferred | Deferred | Superseded skyline retained on disk as source evidence. The live import uses crown-sunwing.glb. | [`oldCrown`](Shared-assets.md#kit-oldcrown) Keep as historical source. Exclude from transfer and production comparisons. |
| <a name="asset-ui-ending"></a>`ui.ending` · Refine | Implemented | Technically verified · [679](Checks.md#case-679), [680](Checks.md#case-680), [681](Checks.md#case-681) · [Victory paths](Save-recovery.md#journeys) · [Confirmation](Save-recovery.md#confirmation) · [Held grayscale views](Interaction.md#color) | Distinguish saved victory, full collection, pending status and postgame. [`ending`](Treatments.md#switch-ending) | [`ending`](Shared-assets.md#kit-ending) · [check](Shared-assets.md#kit-ending) |
| <a name="asset-ui-credits"></a>`ui.credits` · Refine | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/credits-after.webp) · [Victory paths](Save-recovery.md#journeys) | Keep both pages and the exit to continued play. [`credits`](Treatments.md#switch-credits) | [`ending`](Shared-assets.md#kit-ending) · [check](Shared-assets.md#kit-ending) |
| <a name="asset-ui-medal"></a>`ui.medal` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/collection-settled-after.webp) · [Victory paths](Save-recovery.md#journeys) · [Held grayscale views](Interaction.md#color) | Use the locally sculpted transparent Sunwing in the ending artwork. | [`ending`](Shared-assets.md#kit-ending) · [check](Shared-assets.md#kit-ending) |
| <a name="asset-restoration-collection"></a>`restoration.collection` · Retain | Implemented | Technically verified · [679](Checks.md#case-679), [680](Checks.md#case-680) · [Victory paths](Save-recovery.md#journeys) · [Confirmation](Save-recovery.md#confirmation) | Saved finale controls victory. A complete saved set controls the full collection recognition and journal. | [`ending`](Shared-assets.md#kit-ending) · [check](Shared-assets.md#kit-ending) |
| <a name="asset-ui-credits-pages"></a>`ui.credits.pages` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Pages/next-after.webp) · [Victory paths](Save-recovery.md#journeys) | Keep both pages, skip and completion navigation. Resolve credit provenance separately. | [`ending`](Shared-assets.md#kit-ending) · [check](Shared-assets.md#kit-ending) |
| <a name="asset-audio-crown"></a>`audio.crown` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-audio-crown) · Five wind samples used the shared recipe and a single looping voice. The simulated fade scheduled its stop after 120 ms. | Shared wind and event cues continue through the finale. No separate Crown music file. | [`sound`](Shared-assets.md#kit-sound) · [check](Shared-assets.md#kit-sound) |
| <a name="asset-crown-return"></a>`crown.return` · Refine | Implemented | Technically verified · [573](Checks.md#case-573) | The Skykeep home mark sits on the summit, behind the crest. The portal follows session eligibility. [`markers`](Treatments.md#switch-markers) | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-restoration-diadem"></a>`restoration.diadem` · Retain | Implemented | Technically verified · [frame](Views/dd75404-d5d4474f/victory-after.webp) · [Delayed model](Save-recovery.md#late) · The loaded hash, 18,300-index draw and held image agree after the confirmed finale. The top edge at spawn needs a framing review. | SunwingDiadem fits the existing beacon on confirmed victory. Its two-part source also includes the stars. | [`restoration`](Shared-assets.md#kit-restoration) · [check](Shared-assets.md#kit-restoration) |
| <a name="asset-restoration-stars"></a>`restoration.stars` · Retain | Implemented | Technically verified · [frame](Views/dd75404-d5d4474f/victory-after.webp) · [Delayed model](Save-recovery.md#late) · The same verified file produced a 2,856-index draw. The starting view cannot establish visibility or star placement across the sky. | SunwingStars projects the constellation beyond the north wall. Its reveal follows the restoration camera. | [`restoration`](Shared-assets.md#kit-restoration) · [check](Shared-assets.md#kit-restoration) |
| <a name="asset-restoration-outline"></a>`restoration.outline` · Retain | Implemented | Technically verified · [geometry](Checks.md#geometry-restoration-outline) · [Delayed model](Save-recovery.md#late) · One substitute crown badge and sixteen star points in mirrored pairs before camera clipping. See the held fallback check. Verify the silhouette from more than one approach. | Simple badge and sixteen star points cover a pending model fetch or failed model load after a confirmed finale. | [`restoration`](Shared-assets.md#kit-restoration) · [check](Shared-assets.md#kit-restoration) |
| <a name="asset-restoration-camera"></a>`restoration.camera` · Retain | Implemented | Technically verified · [682](Checks.md#case-682) · [Victory paths](Save-recovery.md#journeys) | The restoration sequence uses the existing facade and camera framing. Check the reduced and skip paths. | [`restoration`](Shared-assets.md#kit-restoration) · [check](Shared-assets.md#kit-restoration) |

### Shared and cross-zone bindings

| Shared source | Bindings used by this zone |
| --- | --- |
| [`courier`](Shared-assets.md#kit-courier) | [`hero.pip`](Shared-assets.md#asset-hero-pip) · [`hero.expression`](Shared-assets.md#asset-hero-expression) · [`hero.salute`](Shared-assets.md#asset-hero-salute) · [`hero.contact`](Shared-assets.md#asset-hero-contact) · [`hero.motion`](Shared-assets.md#asset-hero-motion) |
| [`prizes`](Shared-assets.md#kit-prizes) | [`pickup.coin`](Shared-assets.md#asset-pickup-coin) · [`pickup.crest`](Shared-assets.md#asset-pickup-crest) |
| [`markers`](Shared-assets.md#kit-markers) | [`marker.checkpoint`](Shared-assets.md#asset-marker-checkpoint) · [`marker.return`](Shared-assets.md#asset-marker-return) · [`marker.halo`](Shared-assets.md#asset-marker-halo) · [`marker.stripe`](Shared-assets.md#asset-marker-stripe) |
| [`feedback`](Shared-assets.md#kit-feedback) | [`fx.landing`](Shared-assets.md#asset-fx-landing) · [`fx.pickup`](Shared-assets.md#asset-fx-pickup) · [`fx.crest`](Shared-assets.md#asset-fx-crest) · [`fx.hurt`](Shared-assets.md#asset-fx-hurt) · [`fx.checkpoint`](Shared-assets.md#asset-fx-checkpoint) · [`fx.stride`](Shared-assets.md#asset-fx-stride) · [`fx.world`](Shared-assets.md#asset-fx-world) |
| [`interface`](Shared-assets.md#kit-interface) | [`ui.icons`](Shared-assets.md#asset-ui-icons) · [`M2-G05`](Shared-assets.md#asset-m2-g05) · [`library.lucide`](Shared-assets.md#asset-library-lucide) · [`ui.panels`](Shared-assets.md#asset-ui-panels) · [`ui.tally`](Shared-assets.md#asset-ui-tally) · [`ui.subtitle`](Shared-assets.md#asset-ui-subtitle) |
| [`type`](Shared-assets.md#kit-type) | [`ui.font`](Shared-assets.md#asset-ui-font) · [`font.baloo2`](Shared-assets.md#asset-font-baloo2) · [`font.outfit`](Shared-assets.md#asset-font-outfit) |
| [`sound`](Shared-assets.md#kit-sound) | [`audio.move`](Shared-assets.md#asset-audio-move) · [`audio.interact`](Shared-assets.md#asset-audio-interact) · [`audio.pickup`](Shared-assets.md#asset-audio-pickup) · [`audio.recovery`](Shared-assets.md#asset-audio-recovery) |
| [`light`](Shared-assets.md#kit-light) | [`M2-G02`](Shared-assets.md#asset-m2-g02) · [`renderer.environment`](Shared-assets.md#asset-renderer-environment) · [`library.three`](Shared-assets.md#asset-library-three) · [`renderer.shadow`](Shared-assets.md#asset-renderer-shadow) · [`renderer.atmosphere`](Shared-assets.md#asset-renderer-atmosphere) |
| [`contact`](Shared-assets.md#kit-contact) | [`M2-G03`](Shared-assets.md#asset-m2-g03) · [`renderer.contact`](Shared-assets.md#asset-renderer-contact) · [`fx.support`](Shared-assets.md#asset-fx-support) |
| [`distance`](Shared-assets.md#kit-distance) | [`renderer.distance`](Shared-assets.md#asset-renderer-distance) |
| [`quality`](Shared-assets.md#kit-quality) | [`renderer.quality`](Shared-assets.md#asset-renderer-quality) · [`renderer.fallback`](Shared-assets.md#asset-renderer-fallback) |
| [`origin`](Shared-assets.md#kit-origin) | [`renderer.origin`](Shared-assets.md#asset-renderer-origin) |
| [`restoration`](Shared-assets.md#kit-restoration) | [`skykeep.restored`](Skykeep.md#asset-skykeep-restored) · [`skykeep.feathers`](Skykeep.md#asset-skykeep-feathers) · [`skykeep.seal.pending`](Skykeep.md#asset-skykeep-seal-pending) · [`skykeep.bloom`](Skykeep.md#asset-skykeep-bloom) · [`skykeep.trim`](Skykeep.md#asset-skykeep-trim) |
| [`wind`](Shared-assets.md#kit-wind) | [`ambient.wind`](Shared-assets.md#asset-ambient-wind) |
| [`controls`](Shared-assets.md#kit-controls) | [`ui.controls`](Shared-assets.md#asset-ui-controls) |
| [`book`](Shared-assets.md#kit-book) | [`ui.book`](Shared-assets.md#asset-ui-book) · [`ui.journal.strip`](Shared-assets.md#asset-ui-journal-strip) |
| [`reward`](Shared-assets.md#kit-reward) | [`ui.prize`](Shared-assets.md#asset-ui-prize) · [`ui.warning`](Shared-assets.md#asset-ui-warning) |
| [`spring`](Shared-assets.md#kit-spring) | [`library.meshopt`](Shared-assets.md#asset-library-meshopt) |

## 6. Implemented work

**084ea9b · Implemented.** The shared camera holds on repeated checkpoint views. At home the restored diadem has room above the sockets. During a delayed completion image, the existing winged crest occupies the reserved space until the Sunwing artwork appears. The continue button keeps its position and focus.

- The painted arcades and paving fit eleven solids. Three scalloped fronts count the climb. Four dashed cues, fitted laurels, two timber decks, cyan directional paint, a single pane of glass and alternating shaft markers stay inside the existing architecture.
- Carriage trim follows each of supports 4 and 5 independently. Both travel ±2.45 along X over 6.4 seconds, half a cycle apart. Support 7 is the shaft catch, 8 and 9 the kick walls and 10 the summit.
- The current Crown model includes one winged beacon and twelve belfries. The new cloth pass moves red pennants only. Twelve minute marks brighten on a confirmed finale. The older plain clock export remains archived.
- The final crest is a normal four-point award on a flat summit compass. The card can call it Crown of Skykeep while the saved journal entry is Skykeep Restored. The shared journal strip, Sunwing medal, victory panels, two credits pages, separate collection screen and postgame prompts already exist.
- The saved finale enables the restored diadem and constellation in Skykeep. A simple outline covers late or failed artwork. The two seal rows, flowers, gem count and cloth belong to the same durable projection. Complete collection is a separate event.

**Renderer and editable source** <br>
[crown](../../src/game/art/crown.ts) · [crown-paint](../../src/game/art/crown-paint.ts) · [crown-finish](../../src/game/art/crown-finish.ts) · [course-illustration](../../src/game/art/course-illustration.ts) · [court-trim](../../src/game/art/court-trim.ts) · [restored-sky](../../src/game/art/restored-sky.ts) · [skykeep](../../src/game/art/skykeep.ts) · [courtyard-blooms](../../src/game/art/courtyard-blooms.ts)

## 7. Remaining production work

**Deferred · qualification.** Keep the remaining artwork and play observations below open. Check the current examples before commissioning replacements. The proposals describe options against their stated earlier baseline.

- Capture crossing failures at each stop, both reversals, the cycle boundary, both exits, the regained checkpoint and the summit choice. Inspect the separate clock and restored constellation at chase distance.
- On a physical controller and both phones, replay the pending finale at 13 earned with 12 saved and 16 earned with 15 saved. Check interruption during the reveal. When a saved 13 later becomes 16, confirm that the player recognizes the separate collection event.
- Review all outcomes with motion reduced and with a controller. Check that postgame exploration preserves remaining destinations and never repeats a confirmed victory.

**Required views · In progress**

ART/FN-V01 to V03. Inspect the full reveal sequence, reduced motion, manual skip, credits, minimum victory, full completion and continuing exploration separately. This table links each requirement to a current example. Complete motion review and independent acceptance remain open. [Pip across all areas](Inventory-crosswalk.md#art-pip).

| View | Evidence for this part only | What remains |
| --- | --- | --- |
| [`ART/FN-V01`](Inventory-crosswalk.md#view-fn-v01) · Crown ascent | [Entry](Comparisons.md#smart-13694) · [Decks](Switches.md#carriages) · [Shaft](Comparisons.md#smart-14450) · [Compass](Comparisons.md#smart-14775) | Follow the fourth arch, chain, both reversals, three contacts, summit boots and return ring through the entire ascent. |
| [`ART/FN-V02`](Inventory-crosswalk.md#view-fn-v02) · Pending and confirmed finale | [Denied finale](Save-recovery.md#denied) · [Mixed outcomes](Save-recovery.md#confirmation) · [Late and failed model](Save-recovery.md#late) · [Saved summit](Comparisons.md#smart-14835) · [Restored courtyard](Views/dd75404-d5d4474f/restored.webp) | Have players distinguish minimum victory from full collection. Check pending states, compass, medal and restoration at phone size. |
| [`ART/FN-V03`](Inventory-crosswalk.md#view-fn-v03) · Ending and further play | [Victory](Comparisons.md#victory) · [Credits](Comparisons.md#credits) · [Second page](Comparisons.md#next) · [All sixteen](Comparisons.md#collection) · [After victory](Save-recovery.md#journeys) | Check normal, reduced and skipped sequences, both credits pages, return to play, reload and 100% once. Verify the restored world on a subsequent visit. |

- [ ] **ART/FN-V01** — Play all three stages, both deck reversals, the cycle boundary and both shaft exits. Miss once at each checkpoint. Inspect feet, contact disc, camera and target on recovery.
- [ ] **ART/FN-V02** — Compare minimum victory at 13 and full completion at 16. Force 13 earned with 12 saved and 16 earned with 15 saved. For each pending finale, preserve the warning and withhold restoration until confirmed. Retry and reopen.
- [ ] **ART/FN-V03** — Test ordinary and reduced motion, skip, credits, Continue and reload. Return after a saved 13, earn the remaining three and check 100% recognition without replaying victory.

An unchecked item calls for the full sequence and evidence under the requested conditions. Partial coverage is credited separately in sections 5, 10 and 11.

<a name="production-proposals"></a>
### Proposed production work

**Make the ascent lead visibly to Sunwing and the trip home.** Repeat Skykeep’s stone, roofs and emblems at a ceremonial scale. Let the architecture become more ornate as Pip climbs. Reserve the strongest gold and the clearest sky silhouette for the summit.

> **Recommendation only · High priority.** The baseline column describes M3 `dd75404` / `d5d4474fa397`. The proposed actions are options for a future comparison. Section 5 retains the actual dispositions and verification evidence. Section 13 retains Henry’s decisions. See the [shared definitions and review criteria](Shared-assets.md#production-proposals).

**Current views** · [Three-step climb](Views/dd75404-d5d4474f/Crown-of-Skykeep.webp) · [Moving carriage](Views/dd75404-d5d4474f/Crown-of-Skykeep-14150.webp) · [Shaft entrance](Views/dd75404-d5d4474f/Crown-of-Skykeep-14450.webp) · [Summit approach](Views/dd75404-d5d4474f/Crown-of-Skykeep-14775.webp) · [Saved summit](Views/dd75404-d5d4474f/Crown-of-Skykeep-14835.webp) · [Victory](Views/dd75404-d5d4474f/victory-after.webp) · [Collection](Views/dd75404-d5d4474f/collection-settled-after.webp)

| Asset or effect | M3 baseline | Proposed action | Finish to compare |
| --- | --- | --- | --- |
| [First three steps](#asset-crown-stairs) | Three scalloped fronts establish the opening rhythm. | **Retain** | Keep the cadence, contact surfaces and dash marks unchanged. Read the next step against the distance from the first landing. |
| [Arcades and laurels](#asset-crown-arcades) | Limestone paving, blue arcades, gold bands and fitted laurels frame the route. | **Refine** | Create depth with recessed arches and layered masonry. Subdue structural gold so the compass, rewards and Sunwing lead the eye. |
| [Moving decks](#asset-crown-carriages) | Two carriages have separate live offsets, timber tops and attached trim. | **Refine** | Fit [shared timber undersides](Shared-assets.md#production-kits) to the carriage profiles. Differentiate them from fixed stone at either reversal without extending the top. |
| [Cyan edges and arrows](#asset-crown-arrows) | The moving edges carry directional paint. | **Retain** | Keep the paired shapes legible when cyan is lost in grayscale. Protect the landing disc and both true edges. |
| [Stained glass](#asset-crown-glass) | One pane anchors the shaft. | **Refine** | Study a broad Sunwing silhouette surrounded by five simple area emblems. Paint a faint color spill onto adjacent stone, keeping the contact arrows brighter and distinct. |
| [Vertical contacts](#asset-crown-contacts) | Alternating markers on 8 and 9 lead from the catch on 7 toward the summit. | **Refine** | Quiet adjacent trim, frame the two exits and preserve each cue from the opposite wall. |
| [Belfries and pennants](#asset-crown-belfries) | Twelve belfries carry the existing red pennants. | **Refine** | Vary opening depth, roof shade and spacing of painted accents. Improve flag taper and contrast at chase distance while keeping the attached seam fixed. |
| [Summit compass](#asset-crown-compass) | A flat compass under the standard four-point award marks the final step. | **Refine** | Try a restrained courtyard leaf engraving in the outer band. Keep the center, crest and separate home ring unambiguous. |
| [Sunwing silhouette](#asset-crown-sunwing) | The winged clock is the summit landmark. | **Retain** | Keep the current model, feather forms and crown. Leave the original plain clock archived. |
| [Sunwing activation](#asset-crown-clock) | Twelve minute marks brighten after the finale is confirmed. | **Refine** | Compare a dark enamel face before confirmation with a brighter central light and illuminated feather cuts afterward. Ensure the change survives a still image at play distance. |
| [Diadem and constellation](#asset-restoration-diadem) | A saved finale brings the diadem and constellation home. A simple outline covers unavailable art. | **Refine** | Frame the whole ornament, make stars readable against the sky and keep the fallback recognizable. Show the change before the end panel covers the courtyard. |
| [Ceremonial skyline](#asset-crown-clouds) | Cloud banks and the existing belfries already frame the ascent. | **Create** | Add distant spire silhouettes between peach and violet cloud layers. Reduce their contrast behind the moving timber and clock. |
| [Summit-to-home reveal](#asset-restoration-camera) | The victory return, skip path, credits and separate collection panel already exist. | **Create** | Try a brief outward light response from Sunwing echoed on the home diadem. Use an immediate still equivalent when skipped or motion is reduced. Give complete collection a distinct finishing motif. |

**Light and motion.** Try golden rim light, violet-blue shadows and broad, softly shaded clouds. Keep flags legible at rest. Limit motes and soft rays to the summit so they cannot read as pickups. Reserve beacon light for confirmed restoration.

**Save states to compare.** Keep Sunwing dormant when the finale is pending, including 13 earned with 12 saved and 16 earned with 15 saved. A confirmed finale can restore the world with 13. If an optional crest is pending after victory, keep restoration visible and withhold the complete frame. Only 16 confirmed crests earn the collection treatment. Compare [confirmed and denied outcomes](Save-recovery.md#confirmation) with [home at player height](Skykeep.md#production-proposals).

**First comparison.** Check both carriages through the 6.4-second cycle, ±2.45 travel, opposite phase, reversals and wrap. Follow a miss through recovery, both shaft exits and the compass. Compare direct completion with a 13-crest victory followed by postgame collection. Include skip, reduced motion, retry and reopening without replaying victory.

## 8. Known defects and unresolved observations

**084ea9b · Visually reviewed in the sampled views.** The earlier crop and empty medal slot have fixes in the sampled views. [An earlier resumed crossing](Evidence/runs.md#r-7062f65f151aea) recorded 6 health where the comparison expected 8. Its cause is unresolved. The current checkpoint view stops short of that traversal. Keep the crossing, final approach, save gates and ending sequence on the deferred list.

### Prior observations and remaining questions · dd75404

- Both victory routes have separate browser evidence. The full crown is partly above the frame at the home spawn. A draw call for the stars does not demonstrate visibility from the approach.
- A player can reach 16 earned with 15 saved in two materially different ways. A denied finale must withhold restoration. An already saved finale with a pending optional crest must keep the restored world and withhold 100%.
- The original Crown model, the live clock, the return relief and the medal are distinct resources. Reusing the first study filename or treating an end card as proof of restoration would give a false result.

## 9. Creative ideas and future opportunities

**Deferred · original ideas retained for discussion.** No additional art is commissioned by these notes.

- **A familiar compass** — Echo the courtyard leaf engraving inside the summit compass. Keep it if the center still reads as the place to stand.
- **A reflection at home** — After a confirmed victory, try a faint Sunwing reflection in the fountain. Reject it if players mistake it for a collectible or lose sight of the homeward route.

## 10. Crest routes and gameplay requirements

**Route requirements are unchanged.** The two camera columns retain the linked dd75404 campaign results. The 084ea9b checks cover the named moments in section 11. Full campaign qualification is paused.

Enter through the east tower at 12 other crests including Top of the Rise, Last Isle and The Vault. Chain the opening jumps to **The Crossing** on support 3, ride both opposed decks to **The Crown** on 6 and climb the shaft to **Summit** on 10. Both rims lead to the compass. The final crest enables the return on 10.

This record owns the victory transition, Sunwing, credits and restoration handoff. [Skykeep](Skykeep.md) owns the returned player’s view, seals, remaining objectives and postgame navigation.

The 12 prerequisites allow victory at 13. The other three may be collected after returning. Check both the direct 16th finale and the later optional 16th crest.

| Crest | Save ID | What the player needs to see | Smart Follow | Free |
| --- | --- | --- | --- | --- |
| Skykeep Restored | `crown-finale` | Stand on the summit compass. Check the earned state, confirmed victory, trip home and later completion of all 16. | [Saved 16/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 16/16](Evidence/runs.md#r-fcb83cdbb958fc) |

The last two columns show the earned order on the scripted keyboard route at Balanced. They link to separate production runs. A fraction gives the running save total at that award. Each row has its own ID. [All 16 crests](Qualification.md#routes) covers additional inputs and presets.

## 11. Technical and performance qualification

**084ea9b · Technically verified for the named cases.** [The Crossing](Evidence/runs.md#r-213087f99d5d4b) covers the approach only. [Desktop](Evidence/runs.md#r-b82f13fda09da2) and [portrait Free](Evidence/runs.md#r-3bc624a977b37b) delayed the illustration on a final Lookout award in a prepared slot. Those checks exercise the collection card. The supported victory paths retain their earlier evidence below.

[Focused checks](Refinements.md#proof) cover the changes. Startup, live frame timing, memory, transfer, stability, recovery and postgame qualification on this revision are Deferred. The recorded performance limits below still apply.

### Earlier campaign and performance evidence · dd75404

**Automated play · Technically verified.** 8 Smart Follow and 8 Free production runs in closed batches include every crest in this zone. Each used the integrated campaign. 16 paired routes have separate Before and After receipts for the whole campaign. See [Qualification](Qualification.md) for the scope, failures and exact hardware limits.

**Technically verified · recovery.** The [denied finale](Save-recovery.md#denied) preserved 15 confirmed IDs until retry. A new session reopened 16 after retry or 15 after leaving it pending. The file review separately covers Top of the Rise. The [additional journeys](Save-recovery.md#journeys) cover three 13-crest wins, a direct 16 and quiet postgame returns. Physical interruption and player recognition remain open.

**Visually reviewed · sampled frames.** Codex inspected the desktop images above. The paired route index uses exact equality of the recorded perspective projection and view, probe state, save, viewport and time. The browser can reuse previously uploaded matrices. The panel pairs cover state and presentation. Neither is a human playthrough.

**Technically verified · [additional checks](Save-recovery.md#interruptions).** Two late Sunwing body reads ended after departure without replacing Skykeep. Graphics recovery at checkpoint 1 and mid-jump remained paused until Resume.

**Technically verified · confirmation.** The [save and restoration tests](Save-recovery.md#confirmation) distinguish an unconfirmed finale from an unconfirmed Ember Reds after victory. [Delayed and failed loads](Save-recovery.md#late) cover the simple mark, the restored model and reopening.

**Technically verified · [screen geometry](Interaction.md#hud).** 4 position checks across portrait Smart Follow and landscape Free matched the illustrated and geometry-only M3 game state, camera, HUD and button bounds. 2 samples in this area included the expected loading warning with substitute artwork.

**Visually reviewed · [selected stills](Interaction.md#inspection).** The narrow view shows the moving deck and upward chevrons at 14150. The right side of the Sunwing extends out of frame as Pip reaches the compass at 14775.

**Performance preset · [held views](Interaction.md#color).** Final ascent · Portrait [color](Evidence/captures.md#r-3d27b3fabd3039) / [gray](Evidence/captures.md#r-6de6f815000320) · Landscape [color](Evidence/captures.md#r-80469795a70948) / [gray](Evidence/captures.md#r-652c88c7f81507) · Desktop [color](Evidence/captures.md#r-3322dbdf92a0aa) / [gray](Evidence/captures.md#r-0e225bd4382b5b). The two simulated phone layouts use Free with game or system motion reduction. Desktop uses Smart Follow with motion enabled. Compare the moving route on real screens.

[Gesture feedback](Interaction.md#gestures) · [Rotate and recenter](Interaction.md#rotation) · [Reduced motion and focus](Interaction.md#motion) · [Physical test record](Qualification.md#field)

**Technically verified · sampled production output.** [First entries](Performance.md#entries) peaked at 157,369 additional bytes in 4 samples. 3/3 short native-cadence desktop trials within 20 ms. Highest p95 18.1 ms. [Individual trials](Performance.md#frames). The measurements use a GeForce GTX 1070. A separate [instrumented sample](Performance.md#meters) recorded a median of 33 draws and 76,170 submitted triangles across 60 callbacks, including shadows. [Development session](Performance.md#development) · 21,771 movement frames in this area. p95 18.1 ms, longest 33.3 ms. These numbers describe the diagnostic build.

**In progress · performance.** Title p75 ≤3 s, playable Skykeep p75 ≤5 s, desktop p95 ≤20 ms, mobile p95 ≤40 ms and ≥30 sustained fps. Initial transfer ≤3 MB, each uncached course ≤4 MB. Verify memory, disposal, thermals and 30 minutes of stability. The [current budget table](Qualification.md#budgets) distinguishes exact-output results, historical measurements and pending physical checks.

[Automated evidence](Checks.md) · [Frame record](Records/dd75404-d5d4474f/Frames.json) · [All 16 crests](Qualification.md#routes) · [Route data](Records/dd75404-d5d4474f/Campaign.json) · [Art requirements](../../docs/preproduction/STARSTEP-Art-Production-Contract-v0.4.md)

## 12. Physical testing and visual acceptance

**Deferred by Henry.** No new hardware result, independent observation or approval accompanies this update. Browser checks are recorded separately.

**Planned · physical.** A real standard controller, iPhone Safari and Android Chrome are still required in both camera modes. Test each phone in portrait and landscape at default and Performance, in grayscale, with sound off and both system and game motion reduction. Check the real HUD, control feedback, reach, recovery, focus and reload. Browser simulation supplies no physical credit.

**Planned · independent player.** Take both deck reversals, miss a kick, then point out the saved finale, the pending alternative and the later 100% state without being prompted. Record first attempts before giving hints. No new uncoached verdict is on file.

**Planned · owner review.** Camera, controls and the illustrated opening require independent decisions. The material waiver covers only four standalone phone material trials. The game, phones, controller and visual review remain in scope. [P4 carryover](Evidence/sources.md#r-4cf490fd799683) · [Owner record](Evidence/sources.md#r-e5b82e9d78bee3)

## 13. Owner decisions

**20 December 2026 Chicago · Henry.** Resolve confirmed visibility, camera and gesture issues. Pause qualification. Keep O02 camera, O02 controls and O03 illustrated opening as separate decisions. The material decision remains in force.

**20 December 2026 · Baseline** — The [M3 register](../../docs/preproduction/m3/asset-inventory.json) documents Crown and restoration studies. The six inherited Ring and Ember orders omit both. The current inventory covers both here.

Priority 5 covers the existing Crown and restoration work even though the six Stage 7 extension IDs omit them. A saved finale is sufficient for the restored world. A confirmed 16 is required for complete collection. No creative or release verdict follows.

On 20 December Henry closed Priority 4 with validation carried forward and lifted the production hold. He delegated the material choice. Toon A was selected, and he confirmed 20 December 2026 as the effective date of the exact Meadow R2 reference. M3 is the active 16-crest campaign. M2 remains a historical regression reference.

**Question for Henry after play** — Does the transition feel like coming home, and can a player distinguish saved victory at 13 from completion at 16?

[Prior decisions](../../docs/preproduction/stage7/owner-decisions.md) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [Production scope](../verification/priority-5-production.md) · [Historical M3 verification](Evidence/sources.md#r-2362176719213f)

### Earlier references

[Hub restoration](../../docs/verification/m3-skykeep-delta.md) · [Earlier campaign views](Evidence/sources.md#r-b81e7d93e32eca) · [Progression](../../src/game/content/campaign.ts)

[Crown architecture](../../src/game/art/crown.ts) · [paint](../../src/game/art/crown-paint.ts) · [restored sky](../../src/game/art/restored-sky.ts) · [campaign review](../../docs/verification/m3-campaign-review.md)

## 14. Dated change history

- **2026-12-21 · Codex · 9d41e95** — Linked the integrated worker build and its focused checks. Retained the earlier captures and qualification limits.

- **2026-12-21 · Codex · 186b5d1** — Recorded the source push and confirmed the reviewed tree matches GitHub. No asset or acceptance change.

- **20 December 2026 Chicago · 21 December UTC · Codex · 084ea9b** — Linked the current checkpoint, restored homecoming, optional pending crest and held Sunwing image. Kept the unresolved crossing separate from the successful checkpoint. [Seven changes](Refinements.md) · [Evidence index](Records/084ea9b-e919bfa0/Refinements.json). The proposed production work and earlier captures are preserved.

- **2026-12-20** — Established this zone record from M3 campaign data, existing art and the vista01 capture. Production review remains open.
- **2026-12-20 Chicago / 2026-12-21 UTC · Codex · dd75404** — Filled the missing Crown and restoration inventory. Linked the live beacon, original study, belfries, shaft, movable rails, diadem, stars, medal, journal and ending. Separated pending finale from pending optional progress. Replaced the primary image using [Frame record](Records/dd75404-d5d4474f/Frames.json). Kept the original PNG, prior decisions and comparisons. The [Qualification](Qualification.md) record gives the latest test scope. Owner review is open.
- **2026-12-21 UTC · Codex · dd75404** — Matched startup and first-visit receipts to the reviewed bytes. Kept the separate rebuild and the first-movement risk in the [performance record](Performance.md). [Development stability](Performance.md#development) covered 39.5 minutes, 72 course entries, 5 remounts, 6 context recoveries and a final 16-crest reload. A 219 ms Ring interval needs follow-up.
- **2026-12-21 UTC · Codex · dd75404** — Added the [settled home views](Save-recovery.md#same-pose) and [confirmed restoration](Save-recovery.md#confirmation). Kept misses and excluded comparisons separately.
- **2026-12-21 UTC · Codex · dd75404** — Linked the [13 and 16 crest journeys](Save-recovery.md#journeys), twelve reopens and the [input and recovery checks](Save-recovery.md#interruptions).
- **2026-12-21 UTC · Codex · dd75404** — Linked additional scoped checks for the shared graphics, controls and environmental cues. Reconciled the [Pip export, planning split and transfer](Inventory-crosswalk.md#pip) with the same model used here. Added [M3 construction checks](Checks.md#constructors) for fallback Pip, supporting artwork and placement, plus [package and sound checks](Checks.md#support). Mapped the contracted views to samples and remaining checks.

- **2026-12-21 UTC · Codex · dd75404** — Rechecked the HUD, camera and controlled load failures. Linked the [color and grayscale views](Interaction.md#color) and [simulated touch checks](Interaction.md#gestures) here. Physical review remains open.

- **2026-12-21 UTC · Codex · M3 `dd75404` / `d5d4474fa397`** — Added proposed ceremonial details, Sunwing treatment and reveal. Kept confirmed victory and 16-crest collection distinct. See [proposed production work](#production-proposals) for affected assets. Implementation, verification and owner review are unchanged.

*Keep this page current at each asset, direction, build, test or decision change. Record the date, source, output, affected ID, reviewer, result, remaining evidence and reason for any rejection. Keep the prior images and approvals tied to their own versions.*
