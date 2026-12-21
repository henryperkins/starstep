# Skykeep

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

**Skykeep** · [Meadow Rise](Meadow-Rise.md) · [Ring Isles](Ring-Isles.md) · [Ember Stair](Ember-Stair.md) · [Crown of Skykeep](Crown-of-Skykeep.md)

[Proposed production work](#production-proposals) · [Shared art and effects](Shared-assets.md#production-proposals)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Earlier matched views](Comparisons.md) · [41 earlier art comparisons](Switches.md) · [Shared assets](Shared-assets.md) · [Qualification](Qualification.md)

**Make home easy to recognize from either side of the fountain.**

STARSTEP · M3 · Priority 5 · Course art · Home hub · `keep` <br>
**Implemented · Source 9d41e95 · Views 084ea9b · Qualification deferred** · 20 December 2026 Chicago · 21 December UTC <br>
3 crests · 7 gold coins · 4 gates · 17 solid structures

## 1. Purpose and player experience

Introduce the west route without coaching, teach the fountain jump and its bypass, and make each trip home tell the player what they can try next. The courtyard owns the four destination faces, sixteen sockets and the restored view at player height.

> **Next playtest** — Can a first-time player pick the west gate, clear the fountain and find the next attainable crest after returning?

## 2. Visual identity and artistic direction

**A courtyard that remembers you.** Warm limestone holds the scene together. Ivy softens the upper walls. Blue roofs in the distance and the high tower identify home. In the current courtyard, the hip tiles and the playable roof are warm terracotta. At walking height, the leaf inlay turns west, a square spring anchors the turn and a dark opening frames the name of the first course.

Keep three things distinct at phone size. The inlay gives direction, the gate tells you where it leads, and the seals show which achievements will survive a reload. Reserve the restored skyline for confirmed victory.

Base environment from the [M3 course data](../../docs/verification/m3-campaign-freeze.json) — upper sky `#6eb6ef` · horizon `#e5f4c4` · fog `#d3ebbc`. Use [Toon A](../../docs/preproduction/stage7/production-material.json) for the finish.

## 3. Current production screenshots

*The latest image here comes from the illustrated comparison at `084ea9b`. Section 4 distinguishes the newer worker build.*

![Pip faces the fountain. Above Ring Isles the restored gold crown and both rows of seals sit below the skyline.](Views/084ea9b-e919bfa0/Skykeep.png)

*Return home from a recorded 16-crest save. Compare the coin with the Ring tablet and look over the top of the restored wall.* <br>
[Full size](Views/084ea9b-e919bfa0/Skykeep.png) · [Browser receipt](Evidence/runs.md#r-a8c8436b608e23) · [Home before and after](Illustrated-comparisons.md#home) · [West arch](Illustrated-comparisons.md#gate) · [First pending crest](Illustrated-comparisons.md#warning) · [Ember Reds pending](Illustrated-comparisons.md#optional) · [West turn](Views/084ea9b-e919bfa0/west.webp) · [Dive cue](Illustrated-comparisons.md#thumb)

**084ea9b · After** · Windows Chrome · Smart Follow · 1280 × 800 · DPR 1 · default graphics · production Pip · `restored-after` · 16 earned · 16 saved. [Capture identity and matching state](Records/084ea9b-e919bfa0/Refinements.json).

### Earlier illustrated reference · dd75404

![On the west path, green leaf inlays lead around the blue spring toward Meadow Rise. The crate climb remains to the left of the arch.](Views/dd75404-d5d4474f/Skykeep.webp)

*Follow the inlay to the west arch. Check that it leads past the fountain.* <br>
[Full size](Views/dd75404-d5d4474f/Skykeep.webp) · [Production capture](Evidence/runs.md#r-2a6f21951e7a06) · [Same route, both finishes](Comparisons.md#keep)

Windows Chrome 159 · desktop keyboard route · 1280 × 800 · DPR 1 · Smart Follow · Balanced · After · production Pip. Input `75` · 0 earned · 0 saved. [Frame record](Records/dd75404-d5d4474f/Frames.json) contains the pose, clock, viewport, camera, inputs, file hashes and source receipt.

![Pip back at the fountain with a restored wall, four gates, planted beds and all 16 seals.](Views/dd75404-d5d4474f/restored.webp)

*The return view uses the same campaign after a confirmed final crest. The earlier west-path view begins with no crests. Use the linked finish comparison to hold progression constant.*

[Pip’s greeting](Views/dd75404-d5d4474f/title-settled-after.webp) · [Four gates and the two seal rows](Views/dd75404-d5d4474f/Skykeep-1.webp) · [Approach to the arch](Views/dd75404-d5d4474f/Skykeep-140.webp) · [Inside the entrance](Views/dd75404-d5d4474f/Skykeep-291.webp) · [Steps and practice deck](Views/dd75404-d5d4474f/Skykeep-1295.webp) · [Crates and roof](Views/dd75404-d5d4474f/Skykeep-6530.webp) · [Sixteen saved, returned home](Views/dd75404-d5d4474f/restored.webp)

**Before and After** <br>
[Smart 37](Comparisons.md#smart-37) · [Smart 75](Comparisons.md#smart-75) · [Smart 140](Comparisons.md#smart-140) · [Free 75](Comparisons.md#free-75) · [victory](Comparisons.md#victory) · [collection](Comparisons.md#collection)

## 4. Current build and evidence identity

**Source revision · 21 December 2026.** `9d41e95` includes the startup and terrain changes. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Shared texture preparation](Shared-assets.md#opening-worker). The latest illustrated comparisons below still use `084ea9b`. The new build has no new visual or performance verdict.

**Source push · 21 December 2026.** [Commit `186b5d1`](Records/084ea9b-e919bfa0/Source-publication.json) on `handoff/m3-ember` has the same source tree as `084ea9b`. The playable file, screenshots and earlier test results retain their original build IDs. Qualification remains paused.

**Illustrated comparison build.** `084ea9b2a35a66fe2834ea00081df62c72989af6` · [69-file browser output](Evidence/runs.md#r-049e8e63f45ab1) · SHA-256 `e919bfa01d565a38ae39f21c0dce5d6b4bacd4693b72e95276749ff8c85dd25e`. The [archived 084ea9b game](README.md#versions) is a separate local file with SHA-256 `295f502d7c9e3e02453086a15871237848d23e80e5b282142e64e71b078d4729`. [Portable check](Evidence/runs.md#r-dc4ef9a4bef112) · [Comparison shortcuts](Evidence/runs.md#r-131f711fd83342) · [Renderer](../../src/game/render.ts) · [Controls](../../src/game/production.ts) · [Working copies](Evidence/sources.md#r-87594c297a42f4).

**Earlier evidence.** The art inventory and complete campaign receipts below belong to `dd75404e6adb2398380b380a6ca2991f466ea6bb` · output `d5d4474fa3970593c69db1fb26ca33a92da397ece1642f429d6543aa3212c162`. [Earlier M3 · dd75404](README.md#versions) · [Build identities](Records/dd75404-d5d4474f/Identity.json) · [Earlier file check](Evidence/sources.md#r-8cd504f3d43737). [The six-change intermediate build](README.md#versions) and [Seven changes](Refinements.md) keep their own identities.

**Historical view** · [Original development frame](Views/Skykeep.png) · [vista01 / at-75](Evidence/runs.md#r-0146e34547c202) · [Original text, preserved verbatim](Records/dd75404-d5d4474f/Originals/Skykeep.md.txt). The original image matches its development capture. That session did not record a production output hash.

[Production scope](../verification/priority-5-production.md) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [Course data](../../docs/verification/m3-campaign-freeze.json) · [Earlier renderer](../../src/game/render.ts) · [Earlier switch definitions](../../src/game/production.ts) · [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json)

## 5. Complete asset inventory

**084ea9b · Presentation changes.** [Courtyard sightlines](Illustrated-comparisons.md#home) · [Gate approach](Illustrated-comparisons.md#gate) · [Clear return path](Illustrated-comparisons.md#warning) · [Landing camera](Illustrated-comparisons.md#impact) · [Gesture feedback](Illustrated-comparisons.md#thumb) · [Sunwing medal](Illustrated-comparisons.md#medal). [Shared control and asset mapping](Refinements.md#what-changed) records related IDs, editable sources, verification and dependencies once. The 23 separately packaged resources match the earlier inventory. The table keeps the evidence for each original asset. Some changes apply on the trip home or on collection.

41 entries are maintained here, with 69 other bindings referenced below. [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json) lists 70 individual level and presentation entries for this zone, including any omitted placements. The original order ID remains visible even for a retired part.

solids 17 · props 20 · coins 7 · stars 3 · doors 4 · cues 3 · seals 16.

A status covers only the adjacent evidence. **Technically verified** refers to the linked check. **Visually reviewed** means Codex inspected that frame. **Planned** in the verification column leaves the individual review open. Neither establishes physical play or Henry’s acceptance. Test numbers link to the exact assertion. Source families include editable inputs, runtime files, dependencies and follow-up work. A switch name links to its comparison record.

**Local comparison controls** · [Side by side](Switches.md) · [Crosswalk](Inventory-crosswalk.md) <br>
[`court`](Treatments.md#switch-court) · [`banners`](Treatments.md#switch-banners) · [`fountain`](Treatments.md#switch-fountain) · [`restoration`](Treatments.md#switch-restoration) · [`garden`](Treatments.md#switch-garden) · [`front`](Treatments.md#switch-front) · [`greeting`](Treatments.md#switch-greeting)

### Courtyard construction

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-terrain-stone-cap"></a>`terrain.stone.cap` · Refine | Implemented | Technically verified · [44](Checks.md#case-44) | Stone coping, front edge and treads follow original top planes. [`court`](Treatments.md#switch-court) | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-terrain-stone-face"></a>`terrain.stone.face` · Refine | Implemented | Technically verified · [44](Checks.md#case-44) | Staggered wall courses share the stonework painting and limestone. [`court`](Treatments.md#switch-court) | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-prop-keep-wall"></a>`prop.keep.wall` · Refine | Implemented | Technically verified · [44](Checks.md#case-44) | K01 stone face with a band of inset teal and gold wings. [`court`](Treatments.md#switch-court) | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-prop-keep-tower"></a>`prop.keep.tower` · Refine | Implemented | Technically verified · [46](Checks.md#case-46) | Wrap both tower belts around K02. Keep the gate wall and the roof ledge clear. [`court`](Treatments.md#switch-court) | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-prop-keep-roof"></a>`prop.keep.roof` · Refine | Implemented | Technically verified · [44](Checks.md#case-44) · [frame](Views/dd75404-d5d4474f/Skykeep-6530.webp) | Red tile field on the original K07 footprint. Trim remains below the roof crest. [`court`](Treatments.md#switch-court) | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-prop-keep-stairs"></a>`prop.keep.stairs` · Refine | Implemented | Technically verified · [44](Checks.md#case-44) | Stone and wood share edge paint. Keep the three practice risers distinct. [`court`](Treatments.md#switch-court) | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-prop-shared-stone-trim"></a>`prop.shared.stone.trim` · Refine | Implemented | Technically verified · [geometry](Checks.md#geometry-prop-shared-stone-trim) · The court-enamel batch produced 4,058 vertices with the support data unchanged. Check individual edges in motion. | A shallow framing strip on existing stone. Keep contact surfaces clear. [`court`](Treatments.md#switch-court) | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-skykeep-trellis"></a>`skykeep.trellis` · Refine | Implemented | Technically verified · [7](Checks.md#case-7) | Inset trim around the existing lattice. Keep the actual climb faces clear. [`court`](Treatments.md#switch-court) | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-skykeep-direction"></a>`skykeep.direction` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Skykeep.webp) · [Held grayscale views](Interaction.md#color) | Use the existing leaf invitation, west sprig and bypass marks until the objective changes. | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-skykeep-paving"></a>`skykeep.paving` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Skykeep.webp) | Contact wash, stone path and repeated sprig plates on K00. The west invitation responds to the current objective. | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-skykeep-practice"></a>`skykeep.practice` · Retain | Implemented | Technically verified · [48](Checks.md#case-48), [52](Checks.md#case-52) | Two pads 11–12, contact faces 13–14 and catch 15 retain their actual painted limits. Raised lattice 16 is a separate climb. | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-skykeep-roof-socket"></a>`skykeep.roof.socket` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Skykeep-6530.webp) | After Over the Gate is earned the roof post folds away to a flush socket. This checks the session, independently of the saved seal. | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |
| <a name="asset-skykeep-turret"></a>`skykeep.turret` · Retain | Implemented | Technically verified · [46](Checks.md#case-46) | Terracotta hip tiles, finial, staff and pennant above the square tower. Blue roofs appear in distant scenery. | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |

### Gate faces · Deferred and removed orders · Fountain

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-prop-keep-arch"></a>`prop.keep.arch` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Skykeep-1.webp) | Three stone tablet surrounds and the fourth tower relief carry course names and lock text. | [`doors`](Shared-assets.md#kit-doors) · [check](Shared-assets.md#kit-doors) |
| <a name="asset-prop-keep-banner"></a>`prop.keep.banner` · Refine | Implemented | Technically verified · [36](Checks.md#case-36) | Four pairs of embroidered gate panels. The tower pennant and progress flags have separate sockets. [`banners`](Treatments.md#switch-banners) | [`doors`](Shared-assets.md#kit-doors) · [check](Shared-assets.md#kit-doors) |
| <a name="asset-marker-gate"></a>`marker.gate` · Retain | Implemented | Technically verified · [frame](Views/dd75404-d5d4474f/Skykeep-1.webp) · [Interruptions](Save-recovery.md#interruptions) · In the locked Crown approach, the game named twelve crests and the three required routes. Check the physical face and reverse view separately. | The live course face has a destination emblem, lock and requirement. Extra embroidery has its own control. | [`doors`](Shared-assets.md#kit-doors) · [check](Shared-assets.md#kit-doors) |
| <a name="asset-skykeep-gate-crown"></a>`skykeep.gate.crown` · Refine | Implemented | Technically verified · [495](Checks.md#case-495), [501](Checks.md#case-501) · [Interruptions](Save-recovery.md#interruptions) | Keep the finale gate and its prerequisite text at the original fourth opening. [`banners`](Treatments.md#switch-banners) | [`doors`](Shared-assets.md#kit-doors) · [check](Shared-assets.md#kit-doors) |
| <a name="asset-skykeep-gate-face"></a>`skykeep.gate.face` · Retain | Implemented | Technically verified · [43](Checks.md#case-43) · [First return](Save-recovery.md#first-crest) | The live sign on each arch repaints only when its label or eligibility changes. The fourth gate is a tower relief. | [`doors`](Shared-assets.md#kit-doors) · [check](Shared-assets.md#kit-doors) |
| <a name="asset-prop-keep-crenellation"></a>`prop.keep.crenellation` · Preserve deferral | Deferred | Deferred | No playable roof teeth. The distant title battlement belongs to the portrait only. | [`absent`](Shared-assets.md#kit-absent) · [check](Shared-assets.md#kit-absent) |
| <a name="asset-prop-keep-window"></a>`prop.keep.window` · Preserve deferral | Deferred | Deferred | No separate playable facade openings. Windows on the distant title spires have no world anchor. | [`absent`](Shared-assets.md#kit-absent) · [check](Shared-assets.md#kit-absent) |
| <a name="asset-prop-keep-fountain"></a>`prop.keep.fountain` · Refine | Implemented | Technically verified · [37](Checks.md#case-37) | K03 basin with an inset pool, west sprig and four low moving jets. [`fountain`](Treatments.md#switch-fountain) | [`spring`](Shared-assets.md#kit-spring) · [check](Shared-assets.md#kit-spring) |
| <a name="asset-skykeep-foliage"></a>`skykeep.foliage` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Skykeep-1.webp) | Ivy, palms and ground rosettes around the courtyard. Trees and shrubs reuse the foliage kit. | [`spring`](Shared-assets.md#kit-spring) · [check](Shared-assets.md#kit-spring) |
| <a name="asset-ambient-water"></a>`ambient.water` · Refine | Implemented | Technically verified · [37](Checks.md#case-37) · Jet vertices, coin clearance and spray visibility only. Check the moving surface separately. | Keep ripples, moving bands and four jets separate from the walkable surface. Motion follows the spring and motion options. [`fountain`](Treatments.md#switch-fountain) | [`spring`](Shared-assets.md#kit-spring) · [check](Shared-assets.md#kit-spring) |
| <a name="asset-skykeep-fallback"></a>`skykeep.fallback` · Retain | Implemented | Technically verified · [30](Checks.md#case-30), [31](Checks.md#case-31), [32](Checks.md#case-32), [33](Checks.md#case-33) · [HUD and fallbacks](Interaction.md#hud) | Simpler basin, inlay and ripples remain through a late, interrupted or failed basin installation. | [`spring`](Shared-assets.md#kit-spring) · [check](Shared-assets.md#kit-spring) |

### Restored world · Posts and crates · Title · Score · Ground · Pip

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-prop-keep-beacon"></a>`prop.keep.beacon` · Retain | Implemented | Technically verified · [frame](Views/dd75404-d5d4474f/victory-after.webp) · [Two saved sets](Save-recovery.md#identity) · [Home states](Save-recovery.md#same-pose) · The sampled center stayed lit when Top was pending over saved Lookout. Compare the one-crest sets at the same camera. | The large dial shows unearned, pending or saved. One saved ID keeps it lit during any other failure. | [`restoration`](Shared-assets.md#kit-restoration) Judge lit and pending marks without hue, especially with portrait overlays and one hand on the stick. |
| <a name="asset-prop-keep-seal-unlit"></a>`prop.keep.seal.unlit` · Retain | Implemented | Technically verified · [676](Checks.md#case-676) · [Two saved sets](Save-recovery.md#identity) · [Home states](Save-recovery.md#same-pose) | Unowned is matte stone. An earned session-only crest receives a pending treatment. | [`restoration`](Shared-assets.md#kit-restoration) · [check](Shared-assets.md#kit-restoration) |
| <a name="asset-prop-keep-seal-lit"></a>`prop.keep.seal.lit` · Retain | Implemented | Technically verified · [676](Checks.md#case-676) · [Two saved sets](Save-recovery.md#identity) · [Home states](Save-recovery.md#same-pose) | The brass face marks a confirmed crest. The feather overlay has a separate comparison. | [`restoration`](Shared-assets.md#kit-restoration) · [check](Shared-assets.md#kit-restoration) |
| <a name="asset-skykeep-restored"></a>`skykeep.restored` · Retain | Implemented | Technically verified · [677](Checks.md#case-677), [678](Checks.md#case-678), [681](Checks.md#case-681) · [Confirmation](Save-recovery.md#confirmation) · [Delayed model](Save-recovery.md#late) | Show the original restored diadem and sky after a saved finale. The seal rows remain. | [`restoration`](Shared-assets.md#kit-restoration) Verify the fallback handoff on both phones. Check the upper edge and the sky overhead. |
| <a name="asset-skykeep-feathers"></a>`skykeep.feathers` · Author | Implemented | Technically verified · [34](Checks.md#case-34), [35](Checks.md#case-35) · [Two saved sets](Save-recovery.md#identity) · [Home states](Save-recovery.md#same-pose) · The lit feather followed the specific saved ID and stayed on for Lookout while Top was pending. Verify more combinations and phone readability. | One manifest slot per crest. The feather layer is visible before a saved finale, when facing the wall from the courtyard side. [`restoration`](Treatments.md#switch-restoration) | [`restoration`](Shared-assets.md#kit-restoration) Inspect out-of-order saves and the handoff to the diadem after a saved finale. |
| <a name="asset-skykeep-seal-pending"></a>`skykeep.seal.pending` · Retain | Implemented | Technically verified · [676](Checks.md#case-676) · [Two saved sets](Save-recovery.md#identity) · [Home states](Save-recovery.md#same-pose) · [Confirmation](Save-recovery.md#confirmation) | Corner overlay on the unfired seal when earned but unconfirmed. Keep the warning through the return. | [`restoration`](Shared-assets.md#kit-restoration) · [check](Shared-assets.md#kit-restoration) |
| <a name="asset-skykeep-bloom"></a>`skykeep.bloom` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/restored.webp) | Eight flower beds follow the confirmed count. The first appears at one saved crest. Subsequent beds start at 4, 6, 8, 10, 12, 14 and 16. | [`restoration`](Shared-assets.md#kit-restoration) Check confirmation thresholds and whether retries grow the right beds once. |
| <a name="asset-skykeep-trim"></a>`skykeep.trim` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/victory-after.webp) | Dial gems from two confirmed, three cloth pennants from 6, 11 and 16. The frame needs all 16. | [`restoration`](Shared-assets.md#kit-restoration) Compare the 6, 11 and 16 saved thresholds and complete frame. |
| <a name="asset-prop-shared-crate"></a>`prop.shared.crate` · Retain | Implemented | Technically verified · [47](Checks.md#case-47) | K04–06 use the existing plank faces and lid. The exposed tops are flat. | [`carpentry`](Shared-assets.md#kit-carpentry) · [check](Shared-assets.md#kit-carpentry) |
| <a name="asset-ui-wordmark"></a>`ui.wordmark` · Refine | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/title-settled-after.webp) | Dimensional lettering, four-point star and winged compass. [`front`](Treatments.md#switch-front) | [`front`](Shared-assets.md#kit-front) Review the title with a new player, portrait and landscape, and record the first action. |
| <a name="asset-audio-keep-ambience"></a>`audio.keep.ambience` · Retain | Implemented | Technically verified · [289](Checks.md#case-289) · Fountain selection, near and far gain, late loading and stopping on departure with a test audio context. | Skykeep score and fountain ambience remain under the existing mix. | [`music`](Shared-assets.md#kit-music) · [check](Shared-assets.md#kit-music) |
| <a name="asset-renderer-lawn"></a>`renderer.lawn` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Skykeep.webp) | K00 uses the illustrated greensward and contact shade with a procedural fallback. | [`grass`](Shared-assets.md#kit-grass) · [check](Shared-assets.md#kit-grass) |
| <a name="asset-hero-greeting"></a>`hero.greeting` · Author | Implemented | Technically verified · [12](Checks.md#case-12) | Turn, wave, then point to Start. Open both paws in tall layouts. Keep a still pose with reduced motion. [`greeting`](Treatments.md#switch-greeting) | [`courier`](Shared-assets.md#kit-courier) · [check](Shared-assets.md#kit-courier) |

### Title garden · Application art

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-skykeep-garden"></a>`skykeep.garden` · Author | Implemented | Technically verified · [53](Checks.md#case-53), [54](Checks.md#case-54) · [frame](Views/dd75404-d5d4474f/title-settled-after.webp) | Title-only spires, meadow, pennants, foothills, flowers and cloud layers. Release them when play begins. [`garden`](Treatments.md#switch-garden) | [`garden`](Shared-assets.md#kit-garden) Check title timing, first impression, portrait and motion reduction. |
| <a name="asset-app-icon"></a>`app.icon` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-app-icon) · The 32-unit favicon matches after normalizing six line endings (368 vs 374 bytes). The 180-pixel touch icon matches exactly. No installation test. | Existing favicon and title metadata. | [`shell`](Shared-assets.md#kit-shell) · [check](Shared-assets.md#kit-shell) |
| <a name="asset-app-cover"></a>`app.cover` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-app-cover) · Checked both inherited JPEG dimensions and source-to-output identity. Layered originals and publication provenance remain open. | Existing share artwork and banner, kept outside the game scene. | [`shell`](Shared-assets.md#kit-shell) · [check](Shared-assets.md#kit-shell) |
| <a name="asset-ui-logo-notice"></a>`ui.logo.notice` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-ui-logo-notice) · Confirmed custom STARSTEP metadata, credits and type, icon and renderer notices in the package. Rights review stays separate. | Keep the platform metadata and existing local credit notices separate from in-world assets. | [`shell`](Shared-assets.md#kit-shell) Keep licenses and installed branding separate from visual sign-off. |

### Shared and cross-zone bindings

| Shared source | Bindings used by this zone |
| --- | --- |
| [`courier`](Shared-assets.md#kit-courier) | [`hero.pip`](Shared-assets.md#asset-hero-pip) · [`hero.expression`](Shared-assets.md#asset-hero-expression) · [`hero.salute`](Shared-assets.md#asset-hero-salute) · [`hero.contact`](Shared-assets.md#asset-hero-contact) · [`hero.motion`](Shared-assets.md#asset-hero-motion) |
| [`grass`](Shared-assets.md#kit-grass) | [`terrain.grass.crown`](Shared-assets.md#asset-terrain-grass-crown) · [`terrain.soil.skirt`](Shared-assets.md#asset-terrain-soil-skirt) |
| [`wood`](Shared-assets.md#kit-wood) | [`terrain.wood.deck`](Shared-assets.md#asset-terrain-wood-deck) · [`terrain.wood.support`](Shared-assets.md#asset-terrain-wood-support) |
| [`carpentry`](Shared-assets.md#kit-carpentry) | [`prop.shared.post`](Shared-assets.md#asset-prop-shared-post) |
| [`absent`](Shared-assets.md#kit-absent) | [`prop.shared.rail`](Shared-assets.md#asset-prop-shared-rail) · [`prop.shared.lantern`](Shared-assets.md#asset-prop-shared-lantern) |
| [`orchard`](Shared-assets.md#kit-orchard) | [`prop.meadow.tree.01`](Shared-assets.md#asset-prop-meadow-tree-01) · [`prop.meadow.tree.02`](Shared-assets.md#asset-prop-meadow-tree-02) · [`prop.meadow.tree.03`](Shared-assets.md#asset-prop-meadow-tree-03) · [`prop.meadow.shrub`](Shared-assets.md#asset-prop-meadow-shrub) |
| [`prizes`](Shared-assets.md#kit-prizes) | [`pickup.coin`](Shared-assets.md#asset-pickup-coin) · [`pickup.crest`](Shared-assets.md#asset-pickup-crest) |
| [`keep`](Shared-assets.md#kit-keep) | [`marker.practice`](Shared-assets.md#asset-marker-practice) |
| [`feedback`](Shared-assets.md#kit-feedback) | [`fx.landing`](Shared-assets.md#asset-fx-landing) · [`fx.pickup`](Shared-assets.md#asset-fx-pickup) · [`fx.crest`](Shared-assets.md#asset-fx-crest) · [`fx.hurt`](Shared-assets.md#asset-fx-hurt) · [`fx.stride`](Shared-assets.md#asset-fx-stride) · [`fx.world`](Shared-assets.md#asset-fx-world) |
| [`interface`](Shared-assets.md#kit-interface) | [`ui.icons`](Shared-assets.md#asset-ui-icons) · [`M2-G05`](Shared-assets.md#asset-m2-g05) · [`library.lucide`](Shared-assets.md#asset-library-lucide) · [`ui.panels`](Shared-assets.md#asset-ui-panels) · [`ui.tally`](Shared-assets.md#asset-ui-tally) · [`ui.subtitle`](Shared-assets.md#asset-ui-subtitle) |
| [`type`](Shared-assets.md#kit-type) | [`ui.font`](Shared-assets.md#asset-ui-font) · [`font.baloo2`](Shared-assets.md#asset-font-baloo2) · [`font.outfit`](Shared-assets.md#asset-font-outfit) |
| [`sound`](Shared-assets.md#kit-sound) | [`audio.move`](Shared-assets.md#asset-audio-move) · [`audio.interact`](Shared-assets.md#asset-audio-interact) · [`audio.pickup`](Shared-assets.md#asset-audio-pickup) · [`audio.recovery`](Shared-assets.md#asset-audio-recovery) |
| [`light`](Shared-assets.md#kit-light) | [`M2-G02`](Shared-assets.md#asset-m2-g02) · [`renderer.environment`](Shared-assets.md#asset-renderer-environment) · [`library.three`](Shared-assets.md#asset-library-three) · [`renderer.shadow`](Shared-assets.md#asset-renderer-shadow) · [`renderer.atmosphere`](Shared-assets.md#asset-renderer-atmosphere) |
| [`contact`](Shared-assets.md#kit-contact) | [`M2-G03`](Shared-assets.md#asset-m2-g03) · [`renderer.contact`](Shared-assets.md#asset-renderer-contact) · [`fx.support`](Shared-assets.md#asset-fx-support) |
| [`music`](Shared-assets.md#kit-music) | [`M2-G04`](Shared-assets.md#asset-m2-g04) |
| [`distance`](Shared-assets.md#kit-distance) | [`renderer.distance`](Shared-assets.md#asset-renderer-distance) |
| [`brushes`](Shared-assets.md#kit-brushes) | [`renderer.brushes`](Shared-assets.md#asset-renderer-brushes) |
| [`quality`](Shared-assets.md#kit-quality) | [`renderer.quality`](Shared-assets.md#asset-renderer-quality) · [`renderer.fallback`](Shared-assets.md#asset-renderer-fallback) |
| [`origin`](Shared-assets.md#kit-origin) | [`renderer.origin`](Shared-assets.md#asset-renderer-origin) |
| [`wind`](Shared-assets.md#kit-wind) | [`ambient.wind`](Shared-assets.md#asset-ambient-wind) |
| [`controls`](Shared-assets.md#kit-controls) | [`ui.controls`](Shared-assets.md#asset-ui-controls) |
| [`book`](Shared-assets.md#kit-book) | [`ui.book`](Shared-assets.md#asset-ui-book) · [`ui.journal.strip`](Shared-assets.md#asset-ui-journal-strip) |
| [`reward`](Shared-assets.md#kit-reward) | [`ui.prize`](Shared-assets.md#asset-ui-prize) · [`ui.warning`](Shared-assets.md#asset-ui-warning) |
| [`ending`](Shared-assets.md#kit-ending) | [`ui.ending`](Crown-of-Skykeep.md#asset-ui-ending) · [`ui.credits`](Crown-of-Skykeep.md#asset-ui-credits) · [`ui.medal`](Crown-of-Skykeep.md#asset-ui-medal) · [`restoration.collection`](Crown-of-Skykeep.md#asset-restoration-collection) · [`ui.credits.pages`](Crown-of-Skykeep.md#asset-ui-credits-pages) |
| [`spring`](Shared-assets.md#kit-spring) | [`library.meshopt`](Shared-assets.md#asset-library-meshopt) |
| [`restoration`](Shared-assets.md#kit-restoration) | [`restoration.diadem`](Crown-of-Skykeep.md#asset-restoration-diadem) · [`restoration.stars`](Crown-of-Skykeep.md#asset-restoration-stars) · [`restoration.outline`](Crown-of-Skykeep.md#asset-restoration-outline) · [`restoration.camera`](Crown-of-Skykeep.md#asset-restoration-camera) |
| [`markers`](Shared-assets.md#kit-markers) | [`marker.stripe`](Shared-assets.md#asset-marker-stripe) |

## 6. Implemented work

**084ea9b · Implemented.** The camera pulls back on the approach, then releases for the west turn. The nearest coin clears the Ring tablet. All sixteen sockets and the restored crown fit at the recorded spawn. The portrait score shares the top row with Pause. The Meadow leaf remains above Pip while the lower sign fades. The warning moves to the right of the route, below the Crown gate.

- Four door faces, live name and lock text, embroidered hems and the fourth tower relief are in play. Enamel wraps the wall cornice and tower. The roof tiles and turret are terracotta at close range. The blue-roof motif belongs to the broader skyline.
- The illustrated lawn and stone paintings, spring basin, shallow water, contact shading, four low jets, leaf paving, ivy, rosettes, practice steps, wall lane and lattice already share the existing collision. Keep the full 3.4 × 3.4 fountain top at height 1.
- Blank, pending and durable seals are different treatments. A pending corner overlay leaves the face stone. Any saved crest keeps the beacon lit. Before a saved finale, feathers follow the specific saved IDs, even when the total stays the same. The restored diadem takes over after confirmation.
- Return progression uses two rows of eight. Flower beds appear at 1, 4, 6, 8, 10, 12, 14 and 16 confirmed crests. Glow begins at two. The three restoration pennants arrive at 6, 11 and 16. A complete frame requires all 16. The cloth above each gate is a separate design.

**Renderer and editable source** <br>
[skykeep-finish](../../src/game/art/skykeep-finish.ts) · [court-banner](../../src/game/art/court-banner.ts) · [spring-fans](../../src/game/art/spring-fans.ts) · [skykeep-opening](../../src/game/art/skykeep-opening.ts) · [skykeep-paving](../../src/game/art/skykeep-paving.ts) · [skykeep-spring](../../src/game/art/skykeep-spring.ts) · [skykeep-garden](../../src/game/art/skykeep-garden.ts) · [skykeep](../../src/game/art/skykeep.ts) · [court-trim](../../src/game/art/court-trim.ts) · [courtyard-blooms](../../src/game/art/courtyard-blooms.ts) · [restored-sky](../../src/game/art/restored-sky.ts) · [climb-lattice](../../src/game/art/climb-lattice.ts)

## 7. Remaining production work

**Deferred · qualification.** Keep the remaining artwork and play observations below open. Check the current examples before commissioning replacements. The proposals describe options against their stated earlier baseline.

- Refine only if observed in play. Read the names, locked states, leaf turn, practice faces and true roof lip in portrait, reverse view and grayscale. Compare the shortest bypass and the full jump without training the player.
- Repeat the confirmed Lookout and pending Top return on phones. Have a player identify the beacon and next objective before opening the journal. Confirm that the shift from the simple mark to the restored model reads at chase distance.
- Keep isolated window, crenellation, rail and lantern orders deferred. Keep the title garden separate from playable architecture.

**Required views · In progress**

ART/SK-V01 to V07, with V07a and V07b independent. A first-frame screenshot cannot establish fountain clearance or a successful practice jump. This table links each requirement to a current example. Complete motion review and independent acceptance remain open. [Pip across all areas](Inventory-crosswalk.md#art-pip).

| View | Evidence for this part only | What remains |
| --- | --- | --- |
| [`ART/SK-V01`](Inventory-crosswalk.md#view-sk-v01) · Arrival and west turn | [Running approach](Comparisons.md#smart-75) · [Wide phone layout](Comparisons.md#free-75) | Check the grounded spawn in portrait, the west cue even with the gate outside frame, the jump and the bypass without instruction. |
| [`ART/SK-V02`](Inventory-crosswalk.md#view-sk-v02) · Crate approach | [Step and roof view](Views/dd75404-d5d4474f/Skykeep-6530.webp) · [Courtyard finish](Switches.md#court) | Follow the whole crate ascent. Identify the next actual foothold and record any apparent false step. |
| [`ART/SK-V03`](Inventory-crosswalk.md#view-sk-v03) · Roof ledge | [Support 6](Views/dd75404-d5d4474f/Skykeep-6530.webp) · [Award](Comparisons.md#keep-roof) | Check wall clearance, boots, lip and final contact from each side. Include the descent. |
| [`ART/SK-V04`](Inventory-crosswalk.md#view-sk-v04) · Locked and available gates | [Four gates](Views/dd75404-d5d4474f/Skykeep-1.webp) · [Gate silk](Switches.md#banners) · [Objective list](Comparisons.md#journal) | Find each name, lock requirement and symbol without hue. Check the reverse view and the Crown approach without mistaking a solid wall for a door. |
| [`ART/SK-V05`](Inventory-crosswalk.md#view-sk-v05) · Same home pose and restoration | [Saved register](Switches.md#restoration) · [Home series](Save-recovery.md#same-pose) · [Same total](Save-recovery.md#identity) · [Pending finale](Save-recovery.md#denied) · [Collection](Views/dd75404-d5d4474f/restored.webp) | Compare equal-count confirmed sets and verify the mixed beacon and socket states with both cameras on phones on hardware. |
| [`ART/SK-V06`](Inventory-crosswalk.md#view-sk-v06) · HUD and touch at arrival | [Desktop](Comparisons.md#smart-75) · [Wide touch layout](Comparisons.md#free-75) · [Controls](Comparisons.md#controls) | Check portrait and landscape with actual thumbs. Preserve the fountain, exit clue and HUD when the first action starts. |
| [`ART/SK-V07a`](Inventory-crosswalk.md#view-sk-v07a) · Wall lane | [Practice context](Views/dd75404-d5d4474f/Skykeep-1295.webp) · [Practice markings](Skykeep.md#asset-skykeep-practice) | Capture both wall contacts, turn, recenter and escape without an apparent extra wall. A practice overview leaves the contact sequence open. |
| [`ART/SK-V07b`](Inventory-crosswalk.md#view-sk-v07b) · Long-jump practice | [Practice context](Views/dd75404-d5d4474f/Skykeep-1295.webp) · [Practice markings](Skykeep.md#asset-skykeep-practice) | Capture the optional launch, landing and recovery with KP05 tree clearance. The wall contact sequence cannot close this view. |

- [ ] **ART/SK-V01–V03 and V06** — Approach from spawn, turn west and compare both fountain paths with the HUD and thumbs visible. Keep the entire 3.4 × 3.4 fountain top playable at height 1. Check foot contact on the crates and roof.
- [ ] **ART/SK-V04–V05** — Read open and locked gate states in grayscale. Meadow stays open. Match the return pose with nothing earned, Top pending, Top saved, and Lookout saved with Top denied. In the last case, keep the beacon and Lookout lit, warn about Top and verify the actual reload.
- [ ] **ART/SK-V07a and V07b** — Inspect both wall contacts and camera reset. Separately play the practice long jump to KP05, including a miss and recovery.

An unchecked item calls for the full sequence and evidence under the requested conditions. Partial coverage is credited separately in sections 5, 10 and 11.

<a name="production-proposals"></a>
### Proposed production work

**Make Skykeep feel like a settlement that comes back to life.** At walking speed, the leaf path should lead to a named gate. At roof height, the keep should belong to a larger village. On returning home, a player should see what changed and where to go next.

> **Recommendation only · Very high priority.** The baseline column describes M3 `dd75404` / `d5d4474fa397`. The proposed actions are options for a future comparison. Section 5 retains the actual dispositions and verification evidence. Section 13 retains Henry’s decisions. See the [shared definitions and review criteria](Shared-assets.md#production-proposals).

**Current views** · [Opening turn](Views/dd75404-d5d4474f/Skykeep.webp) · [Meadow arch up close](Views/dd75404-d5d4474f/Skykeep-291.webp) · [Roof approach](Views/dd75404-d5d4474f/Skykeep-6530.webp) · [Full collection at home](Views/dd75404-d5d4474f/restored.webp)

| Asset or effect | M3 baseline | Proposed action | Finish to compare |
| --- | --- | --- | --- |
| [Keep, walls and tower](#asset-prop-keep-wall) | Warm blockwork, enamel cornice and tower relief. | **Refine** | Break up repeated blocks with larger corner stones, recessed mortar, stepped setbacks and wear near feet. Keep practice faces and the route to the roof clear. |
| [Playable roof](#asset-prop-keep-roof) | Terracotta hip tiles and a defined roof lip. | **Retain** | Protect the warm silhouette and true walkable edge. Keep the blue roofs in the distance. |
| [Eaves and supports](#asset-skykeep-turret) | Tiled turret and close roof trim. | **Refine** | Paint overlapping courses, ridge caps and timber supports beneath the eaves. Avoid projecting a false foothold. |
| [Four gate surrounds](#asset-prop-keep-arch) | Carved arches, banners and course emblems. | **Refine** | Give leaf, ring, forge and Crown destinations different relief shapes readable from an oblique approach. Use the same emblem in the journal. |
| [Close gate face](#asset-skykeep-gate-face) | The name tablet can fade to reveal a continuous wall at the Meadow threshold. | **Replace** | Replace only the disappearing face treatment. Recess the panel visually, keep the name and emblem on the surround and distinguish locked, available and completed by shape and text. Preserve the prompt, entry trigger and camera clearance. |
| [Spring basin](#asset-prop-keep-fountain) | Inset square basin with four low jets and a walkable top. | **Retain** | Keep the full 3.4 × 3.4 top at height 1, both jump approaches, the dry bypass and the simple loading fallback. |
| [Water and rim](#asset-ambient-water) | Bands, ripples and jets have motion controls. | **Refine** | Paint mineral traces and damp contact at the inner rim. Vary the streams slightly, with small splashes and a restrained reflection. Keep the still waterline clear. |
| [West turn and lawn](#asset-skykeep-direction) | Copper and green leaves mark the bypass across the painted lawn. | **Refine** | Use broad grass patches, a worn path and brighter wear on the turning leaves. Separate route marks from the circular basin surround. Reject any treatment that draws players into the water unintentionally. |
| [Crates and roof step](#asset-prop-shared-crate) | Stacked crate steps lead to Over the Gate. | **Refine** | Add grain, protected corners, recessed fasteners and a simple courier stamp on the sides. Keep the top edge plain and show the true last gap. |
| [Practice and lookout](#asset-skykeep-practice) | Pads, wall faces, catch and a separate climbing lattice. | **Refine** | Frame the training area with the courtyard stone and inset lattice attachments. Keep the contact paint, grip faces and safe ledge visible from below. |
| [Garden and cloth](#asset-skykeep-foliage) | Ivy, rosettes, shrubs and embroidered gate cloth. | **Refine** | Group planting at wall bases. Keep a clear strip behind destinations. Vary the stiffness of low grass, ivy and anchored banner hems. |
| [Beyond the courtyard](Shared-assets.md#asset-renderer-distance) | The playable court has a mountain backdrop. The title garden is a separate scene. | **Create** | Try a lightweight painted settlement of cool roofs and tower groups behind the court. Keep the skyline lower in contrast than the four gates. Do not introduce apparent routes or copy the title scene into play. |
| [Status wall](#asset-skykeep-seal-pending) | Two rows of eight stone sockets distinguish blank, pending and confirmed. | **Refine** | Make an empty recess, a partial impression and a filled seal legible in still grayscale. Place the retry message clear of the next gate and frame the restored ornament in the home view. |
| [Restoration accents](#asset-skykeep-bloom) | Flowers, glow, individual feathers, pennants and a restored skyline already reflect saved progress. | **Create** | Try a few additional planting and architectural light variations tied to the existing states below. Give full collection its own restrained border flourish. |

**Restoration order.** Start with dormant sockets. Preserve the first flower bed at one confirmed crest, glow at two, the remaining beds at 4, 6, 8, 10, 12, 14 and 16, and pennants at 6, 11 and 16. Before victory, match feathers to individual confirmed IDs. Use [Crown’s finale rules](Crown-of-Skykeep.md#production-proposals) for the diadem and sky. A pending award may mark its socket, but cannot advance the garden.

**Art direction.** Use warm morning light, cool stone shadows and slow cloud layers. Keep wildlife outside the westward sightline. Recesses, brackets and fittings can be studied as integrated paint. The separate window, crenellation, rail and lantern orders remain deferred.

**First comparison.** Follow the west route by jumping and bypassing the fountain. Approach the gate until the name would fade. Return with Top pending and then saved, inspect the Ring label behind the coin and the Crown emblem behind the warning, then check the restored view from player height. Include the Courtyard Trail, roof descent and lookout catch. See [matched home states](Save-recovery.md#same-pose).

## 8. Known defects and unresolved observations

**084ea9b · Visually reviewed in the sampled views.** The earlier obstruction reports below have fixes in the linked views. The Top return shows 1 earned and 0 saved before retry. The separate Ember Reds return keeps its saved victory with 16 earned and 15 saved. Check longer warnings, safe areas, manual turns and uncoached gate discovery in hand.

### Prior observations and remaining questions · dd75404

- In the settled portrait view at home, the floating coin covers part of the Ring lock text. The bottom hint stays visible. In the desktop Smart Follow view, a warning for unconfirmed Top hides the Crown name. With 15 saved and Ember Reds pending on desktop, the retry notice covers part of the Crown emblem. The name is still visible. The upper edge also trims the restored ornament at spawn.
- At the approach the destination tablet can fade between Pip and the camera. At frame 291 the stone wall is visible inside the arch with the entry prompt below. This shows the cover behavior. It leaves open whether a first player understands the interaction.
- The first launch still has a response-time risk. The early painting experiment is outside this capture. Check the first controllable frame as well as the first displayed art.
- The historical portrait HUD discrepancy did not recur at the sampled positions in section 11. Review the west turn, thumb reach and whether the objective after Top is clear to a new player. Confirm the roof post disappears on earning, independently of save confirmation.

[Portrait return](Save-recovery.md#same-pose) · [Pending Top on desktop](Save-recovery.md#notice) · [Ember Reds notice](Save-recovery.md#confirmation) · [Ornament at spawn](Save-recovery.md#late)

## 9. Creative ideas and future opportunities

**Deferred · original ideas retained for discussion.** No additional art is commissioned by these notes.

- **A well-worn turn** — Paint a brighter worn edge on the copper leaves where feet turn west. Drop it if players follow the paving into the basin.
- **A seal cut in stone** — Use the same engraved shape for a blank recess, a partial impression and a filled seal. Keep it only if players identify the saved one without color or motion.

## 10. Crest routes and gameplay requirements

**Route requirements are unchanged.** The two camera columns retain the linked dd75404 campaign results. The 084ea9b checks cover the named moments in section 11. Full campaign qualification is paused.

Start here or return through a course portal. **Meadow Rise** opens immediately. **Ring Isles** requires 3 crests including Top of the Rise. **Ember Stair** requires 6 including Last Isle. **Crown of Skykeep** requires 12 other crests including Top of the Rise, Last Isle and The Vault. An inherited Ring or Ember pass never grants Crown access. Test the count and the named requirements separately.

After Top of the Rise alone, Ring is still locked. A player should be able to name two more crests they can pursue. This record owns the courtyard side of every gate and the appearance of home after [the finale](Crown-of-Skykeep.md).

Every main gate has a distinct readiness condition and an entry action. The raised roof socket follows the earned state. The return seal and restoration follow saved IDs.

| Crest | Save ID | What the player needs to see | Smart Follow | Free |
| --- | --- | --- | --- | --- |
| Over the Gate | `keep-roof` | Read the crate steps, roof lip and crest in sequence. | [Saved 8/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 8/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| The Courtyard Trail | `keep-courtyard` | Follow the courtyard route without mistaking gate guidance for the prize. | [Saved 2/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 2/16](Evidence/runs.md#r-fcb83cdbb958fc) |
| Lookout Lesson | `keep-lookout` | Spot the climb and the safe ledge from below. | [Saved 3/16](Evidence/runs.md#r-e6b0a97c199544) | [Saved 3/16](Evidence/runs.md#r-fcb83cdbb958fc) |

The last two columns show the earned order on the scripted keyboard route at Balanced. They link to separate production runs. A fraction gives the running save total at that award. Each row has its own ID. [All 16 crests](Qualification.md#routes) covers additional inputs and presets.

## 11. Technical and performance qualification

**084ea9b · Technically verified for the named cases.** On the west approach and in the two return states, the new framing keeps key landmarks visible. The focused retry reached 1 of 1 saved on desktop, portrait and short landscape. [Desktop](Evidence/runs.md#r-a8c8436b608e23) · [Portrait](Evidence/runs.md#r-13247c20a2ab1f) · [Short landscape](Evidence/runs.md#r-ad072b71ddaa16) · [West](Evidence/runs.md#r-9efbebc5946c17) · [Ember Reds](Evidence/runs.md#r-6f06d939a11aa5).

[Focused checks](Refinements.md#proof) cover the changes. Startup, live frame timing, memory, transfer, stability, recovery and postgame qualification on this revision are Deferred. The recorded performance limits below still apply.

### Earlier campaign and performance evidence · dd75404

**Automated play · Technically verified.** 8 Smart Follow and 8 Free production runs in closed batches include every crest in this zone. Each used the integrated campaign. 16 paired routes have separate Before and After receipts for the whole campaign. See [Qualification](Qualification.md) for the scope, failures and exact hardware limits.

**Technically verified · recovery.** The [denied finale](Save-recovery.md#denied) preserved 15 confirmed IDs until retry. A new session reopened 16 after retry or 15 after leaving it pending. The file review separately covers Top of the Rise. The [additional journeys](Save-recovery.md#journeys) cover three 13-crest wins, a direct 16 and quiet postgame returns. Physical interruption and player recognition remain open.

**Visually reviewed · sampled frames.** Codex inspected the desktop images above. The paired route index uses exact equality of the recorded perspective projection and view, probe state, save, viewport and time. The browser can reuse previously uploaded matrices. The panel pairs cover state and presentation. Neither is a human playthrough.

**Technically verified · [additional checks](Save-recovery.md#interruptions).** At zero, Crown named twelve missing crests and three required objectives. R and the simulated double tap restored forward travel. A keyboard check and simulated pad recovered focus.

**Technically verified · first return.** The [return comparisons](Save-recovery.md#same-pose) hold the recorded camera on both sides. With Lookout saved, closing after a denied Top reopened with Lookout. Retrying saved both. With one saved crest the lit [tile and feather](Save-recovery.md#identity) corresponded to its specific ID. See the [recovery and portal routes](Save-recovery.md#first-crest).

**Technically verified · confirmation.** The [save and restoration tests](Save-recovery.md#confirmation) distinguish an unconfirmed finale from an unconfirmed Ember Reds after victory. [Delayed and failed loads](Save-recovery.md#late) cover the simple mark, the restored model and reopening.

**Technically verified · [screen geometry](Interaction.md#hud).** 16 position checks across portrait Smart Follow and landscape Free matched the illustrated and geometry-only M3 game state, camera, HUD and button bounds. Forcing invalid basin data selected the Skykeep substitute.

**Visually reviewed · [selected stills](Interaction.md#inspection).** The west gate retained its leaf and Open label in a grayscale view. The approach was scripted. Discovery is untested.

**Performance preset · [held views](Interaction.md#color).** West turn · Portrait [color](Evidence/captures.md#r-ee27a1d406d14b) / [gray](Evidence/captures.md#r-bcabd1b2516963) · Landscape [color](Evidence/captures.md#r-00e1b588e330c0) / [gray](Evidence/captures.md#r-bfd11abd2aafe2) · Desktop [color](Evidence/captures.md#r-4def02b16952f7) / [gray](Evidence/captures.md#r-91345e8e3d8d4f). The two simulated phone layouts use Free with game or system motion reduction. Desktop uses Smart Follow with motion enabled. Compare the moving route on real screens.

[Gesture feedback](Interaction.md#gestures) · [Rotate and recenter](Interaction.md#rotation) · [Reduced motion and focus](Interaction.md#motion) · [Physical test record](Qualification.md#field)

**Technically verified · sampled production output.** [Cold launches](Performance.md#startup) met the standard p75 limits in three desktop-based profiles. Across these profiles title p75 reached 2.519 s and playable p75 reached 3.902 s. Peak initial transfer was 2,299,456 bytes. An earlier immediate-input phone simulation still took over five seconds to actual movement. The measurements use a GeForce GTX 1070. A separate [instrumented sample](Performance.md#meters) recorded a median of 91 draws and 126,323 submitted triangles across 60 callbacks, including shadows. [Development session](Performance.md#development) · 4,890 movement frames in this area. p95 18.1 ms, longest 29.2 ms. These numbers describe the diagnostic build.

In Smart Follow, closing with an unconfirmed Last Isle restored four IDs after a successful write or three after a dropped one. [Readback evidence and excluded Free attempts](Save-recovery.md#early-exit).

**In progress · performance.** Title p75 ≤3 s, playable Skykeep p75 ≤5 s, desktop p95 ≤20 ms, mobile p95 ≤40 ms and ≥30 sustained fps. Initial transfer ≤3 MB, each uncached course ≤4 MB. Verify memory, disposal, thermals and 30 minutes of stability. The [current budget table](Qualification.md#budgets) distinguishes exact-output results, historical measurements and pending physical checks.

[Automated evidence](Checks.md) · [Frame record](Records/dd75404-d5d4474f/Frames.json) · [All 16 crests](Qualification.md#routes) · [Route data](Records/dd75404-d5d4474f/Campaign.json) · [Art requirements](../../docs/preproduction/STARSTEP-Art-Production-Contract-v0.4.md)

## 12. Physical testing and visual acceptance

**Deferred by Henry.** No new hardware result, independent observation or approval accompanies this update. Browser checks are recorded separately.

**Planned · physical.** A real standard controller, iPhone Safari and Android Chrome are still required in both camera modes. Test each phone in portrait and landscape at default and Performance, in grayscale, with sound off and both system and game motion reduction. Check the real HUD, control feedback, reach, recovery, focus and reload. Browser simulation supplies no physical credit.

**Planned · independent player.** Confirm the leaf turn and the bypass with both thumbs present. Read all four locks without hue. Find the next attainable crest at zero, one saved, and mixed pending progress. Record first attempts before giving hints. No new uncoached verdict is on file.

**Planned · owner review.** Camera, controls and the illustrated opening require independent decisions. The material waiver covers only four standalone phone material trials. The game, phones, controller and visual review remain in scope. [P4 carryover](Evidence/sources.md#r-4cf490fd799683) · [Owner record](Evidence/sources.md#r-e5b82e9d78bee3)

## 13. Owner decisions

**20 December 2026 Chicago · Henry.** Resolve confirmed visibility, camera and gesture issues. Pause qualification. Keep O02 camera, O02 controls and O03 illustrated opening as separate decisions. The material decision remains in force.

**20 December 2026 · Baseline** — The four M3 gates and per-crest save states govern the hub. [Campaign rules](../../src/game/content/campaign.ts) supersede earlier gate counts.

The 13 December visual verdict applied only to the earlier three-gate snapshot 8c795d65. The current fourth gate and M3 thresholds supersede those route assumptions. Henry’s first impression, “An animated Pip”, describes the invitation he wanted. It does not establish an uncoached playthrough or acceptance.

On 20 December Henry closed Priority 4 with validation carried forward and lifted the production hold. He delegated the material choice. Toon A was selected, and he confirmed 20 December 2026 as the effective date of the exact Meadow R2 reference. M3 is the active 16-crest campaign. M2 remains a historical regression reference.

**Question for Henry after play** — Which presentation makes the west gate and the next attainable objective clearest from normal chase distance?

[Prior decisions](../../docs/preproduction/stage7/owner-decisions.md) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [Production scope](../verification/priority-5-production.md) · [Historical M3 verification](Evidence/sources.md#r-2362176719213f)

### Earlier references

[Opening](../../src/game/art/skykeep-opening.ts) · [Paving](../../src/game/art/skykeep-paving.ts) · [Spring](../../src/game/art/skykeep-spring.ts) · [Lattice](../../src/game/art/climb-lattice.ts) · [Gate review](../../docs/verification/skykeep-gate-readability-2026-12-16.md)

[Earlier art review](../../docs/preproduction/stage7/skykeep/art-evidence.md) · [hub changes](../../docs/verification/m3-skykeep-delta.md) · [Earlier portable receipt · hero5a](Evidence/sources.md#r-2651eef86e735a) · [field03](Evidence/runs.md#r-d80fe921366faf)

## 14. Dated change history

- **2026-12-21 · Codex · 9d41e95** — Linked the integrated worker build and its focused checks. Retained the earlier captures and qualification limits.

- **2026-12-21 · Codex · 186b5d1** — Recorded the source push and confirmed the reviewed tree matches GitHub. No asset or acceptance change.

- **20 December 2026 Chicago · 21 December UTC · Codex · 084ea9b** — Reframed the courtyard and the restored wall, retained the leaf during the cover fade and moved the tally and retry notice. Linked the touch and landing changes. [Seven changes](Refinements.md) · [Evidence index](Records/084ea9b-e919bfa0/Refinements.json). The proposed production work and earlier captures are preserved.

- **2026-12-20** — Established this zone record from M3 campaign data, existing art and the vista01 capture. Production review remains open.
- **2026-12-20 Chicago / 2026-12-21 UTC · Codex · dd75404** — Replaced the arch, banners, fountain, tower and seal backlog with current implementations. Split early homecoming, pending state, restored finale and full collection. Kept the original three-gate verdict scoped to its build. Replaced the primary image using [Frame record](Records/dd75404-d5d4474f/Frames.json). Kept the original PNG, prior decisions and comparisons. The [Qualification](Qualification.md) record gives the latest test scope. Owner review is open.
- **2026-12-21 UTC · Codex · dd75404** — Matched startup and first-visit receipts to the reviewed bytes. Kept the separate rebuild and the first-movement risk in the [performance record](Performance.md). [Development stability](Performance.md#development) covered 39.5 minutes, 72 course entries, 5 remounts, 6 context recoveries and a final 16-crest reload. A 219 ms Ring interval needs follow-up.
- **2026-12-21 UTC · Codex · dd75404** — Added the [settled home views](Save-recovery.md#same-pose) and [confirmed restoration](Save-recovery.md#confirmation). Kept misses and excluded comparisons separately.
- **2026-12-21 UTC · Codex · dd75404** — Linked the [13 and 16 crest journeys](Save-recovery.md#journeys), twelve reopens and the [input and recovery checks](Save-recovery.md#interruptions).
- **2026-12-21 UTC · Codex · dd75404** — Linked additional scoped checks for the shared graphics, controls and environmental cues. Reconciled the [Pip export, planning split and transfer](Inventory-crosswalk.md#pip) with the same model used here. Added [M3 construction checks](Checks.md#constructors) for fallback Pip, supporting artwork and placement, plus [package and sound checks](Checks.md#support). Mapped the contracted views to samples and remaining checks.

- **2026-12-21 UTC · Codex · dd75404** — Rechecked the HUD, camera and controlled load failures. Linked the [color and grayscale views](Interaction.md#color) and [simulated touch checks](Interaction.md#gestures) here. Physical review remains open.

- **2026-12-21 UTC · Codex · M3 `dd75404` / `d5d4474fa397`** — Documented proposals for persistent gate faces, courtyard detail and restoration without changing the four gates or save thresholds. See [proposed production work](#production-proposals) for affected assets. Implementation, verification and owner review are unchanged.

*Keep this page current at each asset, direction, build, test or decision change. Record the date, source, output, affected ID, reviewer, result, remaining evidence and reason for any rejection. Keep the prior images and approvals tied to their own versions.*
