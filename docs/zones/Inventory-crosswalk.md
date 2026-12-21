# STARSTEP · Production inventory crosswalk

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · [Meadow Rise](Meadow-Rise.md) · [Ring Isles](Ring-Isles.md) · [Ember Stair](Ember-Stair.md) · [Crown of Skykeep](Crown-of-Skykeep.md)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Earlier matched views](Comparisons.md) · [41 earlier art comparisons](Switches.md) · [Shared assets](Shared-assets.md) · [Qualification](Qualification.md)

**21 December 2026 · Integrated M3 · `9d41e95`.** The startup worker is part of the source. The isolated build produced 70 files. The 59 focused tests, type check and changed-file lint passed. Startup timing, hardware qualification and acceptance remain open. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Opening textures](Shared-assets.md#opening-worker).

**Illustrated comparisons · 084ea9b · 20 December 2026 Chicago · 21 December UTC**

The [illustrated 69-file output](Evidence/runs.md#r-049e8e63f45ab1) retains 23 byte-identical standalone resources from the 24-file source register. The historic Crown study remains separate. The notice differs in line endings only. The comparison loader, screen styles, scripts and server files have their own hashes. [Seven production changes](Refinements.md#what-changed) reference the same 180 asset IDs and 294 placements. The tables below retain the earlier signed orders, files and materials.

### Earlier production record · dd75404

[Production scope](../verification/priority-5-production.md) · [Prior decisions](../../docs/preproduction/stage7/owner-decisions.md) · [Owner record](Evidence/sources.md#r-e5b82e9d78bee3) · [Material decision](../../docs/preproduction/stage7/production-material.json) · [P4 carryover](Evidence/sources.md#r-4cf490fd799683) · [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json) · [Automated evidence](Checks.md) · [M3 switches](Treatments.md)

Source `dd75404e6adb2398380b380a6ca2991f466ea6bb` and browser output `d5d4474fa3970593c69db1fb26ca33a92da397ece1642f429d6543aa3212c162`. [Structured crosswalk](Records/dd75404-d5d4474f/Lineage.json) preserves the old and new classifications with both Pip exports. The current rows are part of the five-zone record, with shared ownership in [Shared assets](Shared-assets.md).

## What changed in the count

| Layer | Count | Reconciliation |
| --- | --- | --- |
| Approved Stage 7 dispositions | 57 | 50 active, six held and one removal. Preserve the author, shared binding and procedural decisions. |
| Gap bindings | 5 | Sand, environment, support disc, shared score motif and interface. Binding IDs carry no additional commission. |
| Ring and Ember | 6 | The earlier deferrals remain in the original register. The linked treatments are in M3. |
| External register | 5 | Two game fonts, Lucide, the procedural environment and the support disc. Three.js and Meshopt have separate production records. |
| Newly catalogued local IDs | 107 | Parts, variants, linked systems, effects and interface states already in source. Includes Crown, restoration, shared fallback and one archival model. |
| Current total | 180 | 172 implemented rows. Six prior deferrals and two retired rows. The five zones use 294 mapped level entries. |

The 180 records include 40 links to a parent or reused binding. The number describes tracked work, not the count of independent meshes. The file ledger in [Shared assets](Shared-assets.md) counts distinct content once. [Authoritative historical register](../../docs/preproduction/stage7/asset-inventory.json) · [Earlier illustrated study register](../../docs/preproduction/m3/asset-inventory.json).

<a name="pip"></a>
## Production Pip and the animation contract

| Actor | Bytes | Skins | Joints | Clips | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| [pip-craft.glb](../../docs/preproduction/specimens/pip-craft/pip-craft.glb) | 333,756 | 0 | 0 | 0 | `86d08a71090f9425` |
| [pip.glb](../../public/assets/hero/pip.glb) | 348,208 | 1 | 27 | 18 | `bd1ef4c809242db1` |

The production export has a body and expression surface, one atlas, 27 joints and all 18 [contracted names](../../docs/preproduction/pip-v0.3/data/pip-animation-contract.csv). It has 1,792 bytes of headroom under the raw 350,000-byte ceiling. [`courier`](Shared-assets.md#kit-courier) lists the sculpt, export and runtime source. The older craft GLB remains available in the M3 comparison. Its lack of embedded skin and clips applies to that file.

**Technically verified · [production import](Evidence/runs.md#r-3bba6cb395ab23) and [asset record](../../qa/pip-import.json).** The file passes the importer and glTF checks. It contains 7,560 triangles, 1 material, 2 instances, 4 expression targets and a 672 × 672 sRGB atlas. Of 27 transforms, 26 deform the mesh. The root is an unweighted joint. Vertices use at most 3 influences. The measured runtime export has 18 usable clips.

| Budget or observation | Bytes | Meaning |
| --- | --- | --- |
| Geometry, skin and container | 272,034 | 172,034 above the 100,000 planning share. |
| Embedded atlas | 65,142 | 140,000 planning share. |
| Animation data | 11,032 | 85,000 planning share. All 18 names retained. |
| Raw model | 348,208 | 1,792 under the full export ceiling. |
| [Earlier development response](../../qa/pip-transfer.json) | 348,508 | Chrome Resource Timing on a single local title visit. |
| [Current cold responses](Evidence/sources.md#r-f4356d9001ae26) | 348,441 | Wire bytes for this exact model in all 21 production launches. Includes response overhead. |

The share overrun is recorded in the [source notes](../../assets/source/hero/README.md). Keep the original budget split and the 350,000 overall cap. The two transfer readings come from different serving and measurement paths. Both identify the same model. The 12 December approval field is the order to author. Local use and review remain separate from certification or final character approval.

| Clip in the current export | Duration, seconds | Moving / total channels | Keys |
| --- | --- | --- | --- |
| `idle` | 2.4 | 10 / 11 | 121 |
| `walk` | 0.7 | 14 / 14 | 126 |
| `run` | 0.55 | 14 / 14 | 126 |
| `jump_takeoff` | 0.0667 | 11 / 15 | 37 |
| `jump_air` | 0.72 | 11 / 14 | 74 |
| `land` | 0.1 | 14 / 17 | 77 |
| `jump_chain_2` | 0.8333 | 11 / 14 | 74 |
| `jump_chain_3` | 1 | 12 / 15 | 93 |
| `jump_long` | 0.55 | 11 / 16 | 60 |
| `jump_backflip` | 0.9333 | 15 / 16 | 136 |
| `wall_kick` | 0.49 | 8 / 14 | 46 |
| `ground_pound` | 0.35 | 11 / 14 | 58 |
| `dive` | 0.42 | 13 / 16 | 68 |
| `slide` | 0.55 | 9 / 15 | 55 |
| `bonk` | 0.22 | 15 / 16 | 80 |
| `hurt` | 0.32 | 15 / 16 | 80 |
| `recover` | 0.1333 | 14 / 17 | 77 |
| `celebrate_crest` | 1.15 | 16 / 17 | 153 |

Cases [8](Checks.md#case-8), [9](Checks.md#case-9), [10](Checks.md#case-10), [11](Checks.md#case-11), [12](Checks.md#case-12) cover clip selection, contacts, grip, interruption, facial reaction and wave. The seven ART/PIP views still need real-input and chase-distance review. Physical play and acceptance remain Planned.

## Historical order to current identity

The fourth column reports the local disposition. Retain on a held asset means retain the deferral. A retired binding remains listed to prevent accidental re-creation. The link takes you to the owning row with implementation, verification, evidence and next action.

| Parent list | Current identifier | Inherited disposition | Local disposition | Implementation |
| --- | --- | --- | --- | --- |
| Original order | [`hero.pip`](Shared-assets.md#asset-hero-pip) | author | author | Implemented |
| Original order | [`terrain.grass.crown`](Shared-assets.md#asset-terrain-grass-crown) | procedural | refine | Implemented |
| Original order | [`terrain.soil.skirt`](Shared-assets.md#asset-terrain-soil-skirt) | procedural | refine | Implemented |
| Original order | [`terrain.stone.cap`](Skykeep.md#asset-terrain-stone-cap) | procedural | refine | Implemented |
| Original order | [`terrain.stone.face`](Skykeep.md#asset-terrain-stone-face) | procedural | refine | Implemented |
| Original order | [`terrain.wood.deck`](Shared-assets.md#asset-terrain-wood-deck) | author | refine | Implemented |
| Original order | [`terrain.wood.support`](Shared-assets.md#asset-terrain-wood-support) | shared_binding | refine | Implemented |
| Original order | [`prop.keep.wall`](Skykeep.md#asset-prop-keep-wall) | shared_binding | refine | Implemented |
| Original order | [`prop.keep.arch`](Skykeep.md#asset-prop-keep-arch) | author | retain | Implemented |
| Original order | [`prop.keep.tower`](Skykeep.md#asset-prop-keep-tower) | author | refine | Implemented |
| Original order | [`prop.keep.roof`](Skykeep.md#asset-prop-keep-roof) | shared_binding | refine | Implemented |
| Original order | [`prop.keep.stairs`](Skykeep.md#asset-prop-keep-stairs) | shared_binding | refine | Implemented |
| Original order | [`prop.keep.crenellation`](Skykeep.md#asset-prop-keep-crenellation) | defer | retain | Deferred |
| Original order | [`prop.keep.window`](Skykeep.md#asset-prop-keep-window) | defer | retain | Deferred |
| Original order | [`prop.keep.banner`](Skykeep.md#asset-prop-keep-banner) | shared_binding | refine | Implemented |
| Original order | [`prop.keep.fountain`](Skykeep.md#asset-prop-keep-fountain) | author | refine | Implemented |
| Original order | [`prop.keep.beacon`](Skykeep.md#asset-prop-keep-beacon) | author | retain | Implemented |
| Original order | [`prop.keep.seal.unlit`](Skykeep.md#asset-prop-keep-seal-unlit) | author | retain | Implemented |
| Original order | [`prop.keep.seal.lit`](Skykeep.md#asset-prop-keep-seal-lit) | shared_binding | retain | Implemented |
| Original order | [`prop.shared.crate`](Skykeep.md#asset-prop-shared-crate) | author | retain | Implemented |
| Original order | [`prop.shared.post`](Shared-assets.md#asset-prop-shared-post) | author | retain | Implemented |
| Original order | [`prop.shared.rail`](Shared-assets.md#asset-prop-shared-rail) | defer | retain | Deferred |
| Original order | [`prop.shared.lantern`](Shared-assets.md#asset-prop-shared-lantern) | defer | retain | Deferred |
| Original order | [`prop.shared.stone.trim`](Skykeep.md#asset-prop-shared-stone-trim) | shared_binding | refine | Implemented |
| Original order | [`prop.meadow.tree.01`](Shared-assets.md#asset-prop-meadow-tree-01) | author | refine | Implemented |
| Original order | [`prop.meadow.tree.02`](Shared-assets.md#asset-prop-meadow-tree-02) | shared_binding | refine | Implemented |
| Original order | [`prop.meadow.tree.03`](Shared-assets.md#asset-prop-meadow-tree-03) | shared_binding | refine | Implemented |
| Original order | [`prop.meadow.hedge`](Meadow-Rise.md#asset-prop-meadow-hedge) | author | refine | Implemented |
| Original order | [`prop.meadow.shrub`](Shared-assets.md#asset-prop-meadow-shrub) | shared_binding | refine | Implemented |
| Original order | [`prop.meadow.flower.clump`](Meadow-Rise.md#asset-prop-meadow-flower-clump) | defer | retain | Deferred |
| Original order | [`prop.meadow.rock`](Meadow-Rise.md#asset-prop-meadow-rock) | defer | retain | Deferred |
| Original order | [`prop.meadow.timber.frame`](Meadow-Rise.md#asset-prop-meadow-timber-frame) | shared_binding | refine | Implemented |
| Original order | [`prop.meadow.bridge.trim`](Meadow-Rise.md#asset-prop-meadow-bridge-trim) | remove | retire | Deferred |
| Original order | [`prop.meadow.orchard.marker`](Meadow-Rise.md#asset-prop-meadow-orchard-marker) | shared_binding | refine | Implemented |
| Original order | [`prop.meadow.summit.altar`](Meadow-Rise.md#asset-prop-meadow-summit-altar) | shared_binding | refine | Implemented |
| Original order | [`pickup.coin`](Shared-assets.md#asset-pickup-coin) | author | refine | Implemented |
| Original order | [`pickup.coin.red`](Shared-assets.md#asset-pickup-coin-red) | author | refine | Implemented |
| Original order | [`pickup.crest`](Shared-assets.md#asset-pickup-crest) | author | refine | Implemented |
| Original order | [`actor.moss-critter`](Meadow-Rise.md#asset-actor-moss-critter) | author | refine | Implemented |
| Original order | [`marker.checkpoint`](Shared-assets.md#asset-marker-checkpoint) | author | refine | Implemented |
| Original order | [`marker.return`](Shared-assets.md#asset-marker-return) | author | refine | Implemented |
| Original order | [`marker.gate`](Skykeep.md#asset-marker-gate) | shared_binding | retain | Implemented |
| Original order | [`marker.practice`](Shared-assets.md#asset-marker-practice) | procedural | refine | Implemented |
| Original order | [`fx.landing`](Shared-assets.md#asset-fx-landing) | procedural | refine | Implemented |
| Original order | [`fx.pickup`](Shared-assets.md#asset-fx-pickup) | procedural | refine | Implemented |
| Original order | [`fx.crest`](Shared-assets.md#asset-fx-crest) | procedural | refine | Implemented |
| Original order | [`fx.hurt`](Shared-assets.md#asset-fx-hurt) | procedural | refine | Implemented |
| Original order | [`fx.checkpoint`](Shared-assets.md#asset-fx-checkpoint) | procedural | refine | Implemented |
| Original order | [`ui.wordmark`](Skykeep.md#asset-ui-wordmark) | author | refine | Implemented |
| Original order | [`ui.icons`](Shared-assets.md#asset-ui-icons) | shared_binding | refine | Implemented |
| Original order | [`ui.font`](Shared-assets.md#asset-ui-font) | shared_binding | refine | Implemented |
| Original order | [`audio.move`](Shared-assets.md#asset-audio-move) | procedural | retain | Implemented |
| Original order | [`audio.interact`](Shared-assets.md#asset-audio-interact) | procedural | retain | Implemented |
| Original order | [`audio.pickup`](Shared-assets.md#asset-audio-pickup) | procedural | retain | Implemented |
| Original order | [`audio.recovery`](Shared-assets.md#asset-audio-recovery) | procedural | retain | Implemented |
| Original order | [`audio.keep.ambience`](Skykeep.md#asset-audio-keep-ambience) | author | retain | Implemented |
| Original order | [`audio.meadow.ambience`](Meadow-Rise.md#asset-audio-meadow-ambience) | author | retain | Implemented |
| Gap binding | [`M2-G01`](Meadow-Rise.md#asset-m2-g01) | bind | refine | Implemented |
| Gap binding | [`M2-G02`](Shared-assets.md#asset-m2-g02) | bind | refine | Implemented |
| Gap binding | [`M2-G03`](Shared-assets.md#asset-m2-g03) | bind | retain | Implemented |
| Gap binding | [`M2-G04`](Shared-assets.md#asset-m2-g04) | bind | retain | Implemented |
| Gap binding | [`M2-G05`](Shared-assets.md#asset-m2-g05) | bind | refine | Implemented |
| M3 extension | [`terrain.cloud.crown`](Ring-Isles.md#asset-terrain-cloud-crown) | deferred_M3 | refine | Implemented |
| M3 extension | [`prop.cloud.wisp`](Ring-Isles.md#asset-prop-cloud-wisp) | deferred_M3 | refine | Implemented |
| M3 extension | [`prop.cloud.mover.rim`](Ring-Isles.md#asset-prop-cloud-mover-rim) | deferred_M3 | refine | Implemented |
| M3 extension | [`terrain.ember.basalt`](Ember-Stair.md#asset-terrain-ember-basalt) | deferred_M3 | refine | Implemented |
| M3 extension | [`prop.ember.lava.surface`](Ember-Stair.md#asset-prop-ember-lava-surface) | deferred_M3 | refine | Implemented |
| M3 extension | [`prop.ember.wall.chevron`](Ember-Stair.md#asset-prop-ember-wall-chevron) | deferred_M3 | refine | Implemented |
| External | [`library.lucide`](Shared-assets.md#asset-library-lucide) | Existing reference | retain | Implemented |
| External | [`font.baloo2`](Shared-assets.md#asset-font-baloo2) | Existing reference | replace | Implemented |
| External | [`font.outfit`](Shared-assets.md#asset-font-outfit) | Existing reference | replace | Implemented |
| External | [`renderer.environment`](Shared-assets.md#asset-renderer-environment) | Existing reference | refine | Implemented |
| External | [`renderer.contact`](Shared-assets.md#asset-renderer-contact) | Existing reference | retain | Implemented |

<a name="gaps"></a>
## Verification still needed

Each active row now has a scoped technical assertion or a specifically reviewed frame. [Geometry](Checks.md#constructors) and [package and cue checks](Checks.md#support) close gaps in construction and wiring only. Listening, motion and landing quality, uncoached discovery, rights, physical input and owner acceptance remain open. See each asset’s action and each family’s review conditions.

## Study references and live replacements

The study register remains a provenance record. The historical productionCertified field is unchanged. The current course combines older art with integrated refinements. The archived clock export has no place in the downloadable campaign.

| Study pin | Retained source | Current relation | SHA-256 prefix |
| --- | --- | --- | --- |
| Ring painted study | [ring.ts](../../src/game/art/ring.ts) | Reused generator | `edb8371b18bde7` |
| Ember painted study | [ember.ts](../../src/game/art/ember.ts) | Reused generator | `18ef365851745e` |
| Crown builder | [crown.ts](../../src/game/art/crown.ts) | Reused generator | `4c3f1b4fb5ad51` |
| Crown charts | [crown-paint.ts](../../src/game/art/crown-paint.ts) | Reused generator | `ad85df9fa6b811` |
| Crown Sunwing | [crown-sunwing.glb](../../src/game/art/assets/crown-sunwing.glb) | Live file | `1d824aa560d9ba` |
| Crown first export | [crown.glb](../../src/game/art/assets/crown.glb) | Retired · archive only | `ec75be15d0aedc` |
| Restoration | [restored-sky.glb](../../src/game/art/assets/restored-sky.glb) | Live file | `d24c921f407ede` |
| Medal | [sunwing-medal.webp](../../src/game/art/assets/sunwing-medal.webp) | Live file | `a6a171bb8c847d` |
| Course Journal | [course-journal.webp](../../src/game/art/assets/course-journal.webp) | Live file | `40e3a369f0f16e` |

## How the two manifests combine

[Playable base](../../scripts/stage7-assets/playable-art.json) contains 100 paths. [Integrated layer](../../scripts/stage7-assets/integrated-art.json) pins 83. There are 23 overrides and 60 additions, giving 160 unique paths. 131 of these also appear in the 176-file production source list. The 29 below are supporting code or test paths. They stay in the build identity without being counted as exported art.

[src/components/game/recovery-tap.ts](../../src/components/game/recovery-tap.ts) · [src/game/bridge.ts](../../src/game/bridge.ts) · [src/game/camera-visibility.ts](../../src/game/camera-visibility.ts) · [src/game/campaign-tour.ts](../../src/game/campaign-tour.ts) · [src/game/catalog.ts](../../src/game/catalog.ts) · [src/game/climb.ts](../../src/game/climb.ts) · [src/game/comparison.ts](../../src/game/comparison.ts) · [src/game/contact.ts](../../src/game/contact.ts) · [src/game/content/campaign.ts](../../src/game/content/campaign.ts) · [src/game/content/m2-context.ts](../../src/game/content/m2-context.ts) · [src/game/content/review-context.ts](../../src/game/content/review-context.ts) · [src/game/course-framing.ts](../../src/game/course-framing.ts) · [src/game/course-validation.ts](../../src/game/course-validation.ts) · [src/game/diagnostics.ts](../../src/game/diagnostics.ts) · [src/game/game.ts](../../src/game/game.ts) · [src/game/graybox-freeze.ts](../../src/game/graybox-freeze.ts) · [src/game/lessons.ts](../../src/game/lessons.ts) · [src/game/levels.ts](../../src/game/levels.ts) · [src/game/m2-test-fixture.ts](../../src/game/m2-test-fixture.ts) · [src/game/m3-route-runner.ts](../../src/game/m3-route-runner.ts) · [src/game/m3-routes.ts](../../src/game/m3-routes.ts) · [src/game/objectives.ts](../../src/game/objectives.ts) · [src/game/photo-camera.ts](../../src/game/photo-camera.ts) · [src/game/replay-recording.ts](../../src/game/replay-recording.ts) · [src/game/review-boot.ts](../../src/game/review-boot.ts) · [src/game/sim.ts](../../src/game/sim.ts) · [src/game/store.ts](../../src/game/store.ts) · [src/game/view-director.ts](../../src/game/view-director.ts) · [src/game/viewing.ts](../../src/game/viewing.ts)

<a name="art-views"></a>
## Required views and outstanding evidence

The [art contract](../../docs/preproduction/STARSTEP-Art-Production-Contract-v0.4.md) names 36 separate checks across 35 groups. Wall practice and the long jump each need their own receipt. The 29 zone entries and seven actor entries below link to current samples. Each row is **In progress** for verification. Physical verification and owner acceptance are **Planned**. A title still, an award card or the right geometry alone cannot verify the preceding motion. The exact R2 material decision stays separate.

[View requirements and dependencies](Records/dd75404-d5d4474f/Required-views.json)

<a name="art-sk"></a>
### Skykeep

| View | Evidence for this part only | What remains | Source families |
| --- | --- | --- | --- |
| <a name="view-sk-v01"></a>`ART/SK-V01` · Arrival and west turn | [Running approach](Comparisons.md#smart-75) · [Wide phone layout](Comparisons.md#free-75) | Check the grounded spawn in portrait, the west cue even with the gate outside frame, the jump and the bypass without instruction. | [`light`](Shared-assets.md#kit-light) · [`distance`](Shared-assets.md#kit-distance) · [`brushes`](Shared-assets.md#kit-brushes) · [`keep`](Shared-assets.md#kit-keep) · [`doors`](Shared-assets.md#kit-doors) · [`spring`](Shared-assets.md#kit-spring) · [`grass`](Shared-assets.md#kit-grass) · [`music`](Shared-assets.md#kit-music) |
| <a name="view-sk-v02"></a>`ART/SK-V02` · Crate approach | [Step and roof view](Views/dd75404-d5d4474f/Skykeep-6530.webp) · [Courtyard finish](Switches.md#court) | Follow the whole crate ascent. Identify the next actual foothold and record any apparent false step. | [`keep`](Shared-assets.md#kit-keep) · [`carpentry`](Shared-assets.md#kit-carpentry) |
| <a name="view-sk-v03"></a>`ART/SK-V03` · Roof ledge | [Support 6](Views/dd75404-d5d4474f/Skykeep-6530.webp) · [Award](Comparisons.md#keep-roof) | Check wall clearance, boots, lip and final contact from each side. Include the descent. | [`keep`](Shared-assets.md#kit-keep) · [`carpentry`](Shared-assets.md#kit-carpentry) |
| <a name="view-sk-v04"></a>`ART/SK-V04` · Locked and available gates | [Four gates](Views/dd75404-d5d4474f/Skykeep-1.webp) · [Gate silk](Switches.md#banners) · [Objective list](Comparisons.md#journal) | Find each name, lock requirement and symbol without hue. Check the reverse view and the Crown approach without mistaking a solid wall for a door. | [`wind`](Shared-assets.md#kit-wind) · [`doors`](Shared-assets.md#kit-doors) · [`spring`](Shared-assets.md#kit-spring) |
| <a name="view-sk-v05"></a>`ART/SK-V05` · Same home pose and restoration | [Saved register](Switches.md#restoration) · [Home series](Save-recovery.md#same-pose) · [Same total](Save-recovery.md#identity) · [Pending finale](Save-recovery.md#denied) · [Collection](Views/dd75404-d5d4474f/restored.webp) | Compare equal-count confirmed sets and verify the mixed beacon and socket states with both cameras on phones on hardware. | [`restoration`](Shared-assets.md#kit-restoration) · [`book`](Shared-assets.md#kit-book) · [`reward`](Shared-assets.md#kit-reward) |
| <a name="view-sk-v06"></a>`ART/SK-V06` · HUD and touch at arrival | [Desktop](Comparisons.md#smart-75) · [Wide touch layout](Comparisons.md#free-75) · [Controls](Comparisons.md#controls) | Check portrait and landscape with actual thumbs. Preserve the fountain, exit clue and HUD when the first action starts. | [`quality`](Shared-assets.md#kit-quality) · [`keep`](Shared-assets.md#kit-keep) · [`doors`](Shared-assets.md#kit-doors) · [`spring`](Shared-assets.md#kit-spring) · [`interface`](Shared-assets.md#kit-interface) · [`type`](Shared-assets.md#kit-type) · [`controls`](Shared-assets.md#kit-controls) |
| <a name="view-sk-v07a"></a>`ART/SK-V07a` · Wall lane | [Practice context](Views/dd75404-d5d4474f/Skykeep-1295.webp) · [Practice markings](Skykeep.md#asset-skykeep-practice) | Capture both wall contacts, turn, recenter and escape without an apparent extra wall. A practice overview leaves the contact sequence open. | [`keep`](Shared-assets.md#kit-keep) · [`controls`](Shared-assets.md#kit-controls) |
| <a name="view-sk-v07b"></a>`ART/SK-V07b` · Long-jump practice | [Practice context](Views/dd75404-d5d4474f/Skykeep-1295.webp) · [Practice markings](Skykeep.md#asset-skykeep-practice) | Capture the optional launch, landing and recovery with KP05 tree clearance. The wall contact sequence cannot close this view. | [`keep`](Shared-assets.md#kit-keep) · [`spring`](Shared-assets.md#kit-spring) · [`controls`](Shared-assets.md#kit-controls) |

<a name="art-mr"></a>
### Meadow Rise

| View | Evidence for this part only | What remains | Source families |
| --- | --- | --- | --- |
| <a name="view-mr-v01"></a>`ART/MR-V01` · First terrace | [Entrance](Comparisons.md#smart-385) · [Enemy](Switches.md#critters) · [Ground](Switches.md#terraces) | Judge the first safe top, enemy and trail against the exact R2 reference on a moving approach. | [`light`](Shared-assets.md#kit-light) · [`brushes`](Shared-assets.md#kit-brushes) · [`wind`](Shared-assets.md#kit-wind) · [`grass`](Shared-assets.md#kit-grass) · [`orchard`](Shared-assets.md#kit-orchard) · [`prizes`](Shared-assets.md#kit-prizes) · [`creatures`](Shared-assets.md#kit-creatures) · [`music`](Shared-assets.md#kit-music) |
| <a name="view-mr-v02"></a>`ART/MR-V02` · Jump height and foot contact | [First top](Comparisons.md#smart-494) · [Impact](Switches.md#landing) | Record short and full jumps against the same edge. Check boots, shadow and landing marker through contact and braking. | [`contact`](Shared-assets.md#kit-contact) · [`grass`](Shared-assets.md#kit-grass) · [`creatures`](Shared-assets.md#kit-creatures) · [`feedback`](Shared-assets.md#kit-feedback) |
| <a name="view-mr-v03"></a>`ART/MR-V03` · Red branch | [Route](Comparisons.md#smart-8462) · [Airborne timber](Views/dd75404-d5d4474f/Meadow-Rise-7228.webp) | Track ordinary versus red shapes on the red route itself from an elevated grayscale view. Keep the other timber route separate. | [`distance`](Shared-assets.md#kit-distance) · [`wood`](Shared-assets.md#kit-wood) · [`orchard`](Shared-assets.md#kit-orchard) · [`prizes`](Shared-assets.md#kit-prizes) |
| <a name="view-mr-v04"></a>`ART/MR-V04` · Hedge shelf | [Award](Comparisons.md#meadow-secret) · [Vegetation](Switches.md#orchard) | Record discovery and the reverse path on M06. Check that the hedge, tree and omitted anchors imply no false support. | [`wind`](Shared-assets.md#kit-wind) · [`grass`](Shared-assets.md#kit-grass) · [`wood`](Shared-assets.md#kit-wood) · [`orchard`](Shared-assets.md#kit-orchard) |
| <a name="view-mr-v05"></a>`ART/MR-V05` · Top, portal and return | [Summit](Comparisons.md#smart-628) · [Top reward](Comparisons.md#top) · [Durability](Save-recovery.md) | Check both Continue and Return, the live portal, and the next objective with a pending and a confirmed crest. | [`grass`](Shared-assets.md#kit-grass) · [`markers`](Shared-assets.md#kit-markers) · [`prizes`](Shared-assets.md#kit-prizes) · [`feedback`](Shared-assets.md#kit-feedback) · [`book`](Shared-assets.md#kit-book) · [`reward`](Shared-assets.md#kit-reward) |
| <a name="view-mr-v06"></a>`ART/MR-V06` · Fall and checkpoints | [Checkpoint feedback](Switches.md#checkpoint) · [Impact](Switches.md#hit) | Miss after each checkpoint. Check rank, recovery, cue and camera settling. This is the recovery view, not the Timber geometry reference. | [`markers`](Shared-assets.md#kit-markers) · [`feedback`](Shared-assets.md#kit-feedback) |
| <a name="view-mr-v07"></a>`ART/MR-V07` · Two fingers and HUD | [Wide layout](Comparisons.md#free-385) · [Timber flight](Comparisons.md#free-7228) | Check both orientations with two actual fingers, default and Performance. Watch for a hidden landing or unreachable feedback. | [`quality`](Shared-assets.md#kit-quality) · [`interface`](Shared-assets.md#kit-interface) · [`type`](Shared-assets.md#kit-type) · [`controls`](Shared-assets.md#kit-controls) |
| <a name="view-mr-v08"></a>`ART/MR-V08` · Timber Trail | [Flight](Comparisons.md#smart-7228) · [Hardware](Switches.md#timber) · [Award](Comparisons.md#meadow-mastery) | Record run-up, final six airborne ticks, first ground contact and braking. Include a miss and the apron. The geometry reference for Timber is GEOM/MR-V06. | [`contact`](Shared-assets.md#kit-contact) · [`brushes`](Shared-assets.md#kit-brushes) · [`carpentry`](Shared-assets.md#kit-carpentry) · [`grass`](Shared-assets.md#kit-grass) · [`wood`](Shared-assets.md#kit-wood) · [`orchard`](Shared-assets.md#kit-orchard) · [`feedback`](Shared-assets.md#kit-feedback) · [`reward`](Shared-assets.md#kit-reward) |

<a name="art-ri"></a>
### Ring Isles

| View | Evidence for this part only | What remains | Source families |
| --- | --- | --- | --- |
| <a name="view-ri-v01"></a>`ART/RI-V01` · Entry and first island | [Later plaza](Views/dd75404-d5d4474f/Ring-Isles.webp) · [Stone](Switches.md#cloudstone) | Check the actual start island and next silhouette. The lead image shows the later plaza and cannot establish entry visibility. | [`distance`](Shared-assets.md#kit-distance) · [`isles`](Shared-assets.md#kit-isles) |
| <a name="view-ri-v02"></a>`ART/RI-V02` · Widest required crossing | [Flight](Comparisons.md#smart-2110) · [Wide flight](Comparisons.md#free-2110) · [Wisps](Switches.md#wisps) | Identify the limiting gap on the chosen path. Follow takeoff, support disc, nearest edge and miss without visual support from wisps. | [`distance`](Shared-assets.md#kit-distance) · [`contact`](Shared-assets.md#kit-contact) · [`feedback`](Shared-assets.md#kit-feedback) · [`isles`](Shared-assets.md#kit-isles) |
| <a name="view-ri-v03"></a>`ART/RI-V03` · Shuttle extrema | [Moving rim](Switches.md#shuttle) · [Boarding](Views/dd75404-d5d4474f/Ring-Isles-2110.webp) | Capture both reversals, the seam at cycle wrap, the catch and departure. Compare painted and actual support during motion. | [`isles`](Shared-assets.md#kit-isles) |
| <a name="view-ri-v04"></a>`ART/RI-V04` · Reds, secret and return | [Nimbus approach](Views/dd75404-d5d4474f/Ring-Isles-3315.webp) · [Reds](Comparisons.md#clouds-reds) · [Right branch](Comparisons.md#clouds-mastery) | Trace all eight pickups, the plaza, both side paths, a missed jump, checkpoint and return. Test the reverse angle from Nimbus. | [`markers`](Shared-assets.md#kit-markers) · [`prizes`](Shared-assets.md#kit-prizes) · [`isles`](Shared-assets.md#kit-isles) · [`sound`](Shared-assets.md#kit-sound) |
| <a name="view-ri-v05"></a>`ART/RI-V05` · Depth at reduced quality | [Far scenery](Switches.md#distance) · [Rim](Switches.md#brass) | Check approach, far island, brass and non-solid clouds with all optional effects off, Performance and grayscale. | [`light`](Shared-assets.md#kit-light) · [`distance`](Shared-assets.md#kit-distance) · [`quality`](Shared-assets.md#kit-quality) · [`isles`](Shared-assets.md#kit-isles) |

<a name="art-em"></a>
### Ember Stair

| View | Evidence for this part only | What remains | Source families |
| --- | --- | --- | --- |
| <a name="view-em-v01"></a>`ART/EM-V01` · Safe lava approach | [Approach](Comparisons.md#smart-9510) · [Pattern](Switches.md#lava) · [Wide crossing](Comparisons.md#free-9783) | Read the contrast beside the actual hazard in motion and grayscale. Call out the next safe tread before committing. | [`distance`](Shared-assets.md#kit-distance) · [`forge`](Shared-assets.md#kit-forge) · [`lava`](Shared-assets.md#kit-lava) |
| <a name="view-em-v02"></a>`ART/EM-V02` · Wall contacts | [Wall jump](Comparisons.md#smart-10030) · [Chevrons](Switches.md#kilns) | Check alternate walls, near plane, face and boots at each kick in the practice, main and mastery shafts. | [`forge`](Shared-assets.md#kit-forge) |
| <a name="view-em-v03"></a>`ART/EM-V03` · Vault landing | [Deck](Comparisons.md#smart-10201) · [Anvil and lip](Switches.md#vault) · [Reward](Comparisons.md#ember-vault) | Approach from both lips. Confirm the foot contact and return portal at support 9. | [`prizes`](Shared-assets.md#kit-prizes) · [`forge`](Shared-assets.md#kit-forge) |
| <a name="view-em-v04"></a>`ART/EM-V04` · Lava recovery | [Reds](Comparisons.md#ember-reds) · [Chimneys](Comparisons.md#ember-mastery) | Record the lava miss and return from each checkpoint. Check loss, retained reds, attempt reset, a wrong kick order and the next safe direction. | [`markers`](Shared-assets.md#kit-markers) · [`feedback`](Shared-assets.md#kit-feedback) · [`forge`](Shared-assets.md#kit-forge) · [`lava`](Shared-assets.md#kit-lava) · [`sound`](Shared-assets.md#kit-sound) |
| <a name="view-em-v05"></a>`ART/EM-V05` · Hazard at minimum quality | [Surface](Switches.md#lava) · [Airborne crossing](Comparisons.md#smart-9783) | Check the lowest preset with motion, heat and sound off. Distinguish the hazardous floor from nearby safe edges without relying on color. | [`light`](Shared-assets.md#kit-light) · [`quality`](Shared-assets.md#kit-quality) · [`forge`](Shared-assets.md#kit-forge) · [`lava`](Shared-assets.md#kit-lava) |

<a name="art-fn"></a>
### Crown of Skykeep

| View | Evidence for this part only | What remains | Source families |
| --- | --- | --- | --- |
| <a name="view-fn-v01"></a>`ART/FN-V01` · Crown ascent | [Entry](Comparisons.md#smart-13694) · [Decks](Switches.md#carriages) · [Shaft](Comparisons.md#smart-14450) · [Compass](Comparisons.md#smart-14775) | Follow the fourth arch, chain, both reversals, three contacts, summit boots and return ring through the entire ascent. | [`light`](Shared-assets.md#kit-light) · [`distance`](Shared-assets.md#kit-distance) · [`wind`](Shared-assets.md#kit-wind) · [`markers`](Shared-assets.md#kit-markers) · [`prizes`](Shared-assets.md#kit-prizes) · [`crown`](Shared-assets.md#kit-crown) |
| <a name="view-fn-v02"></a>`ART/FN-V02` · Pending and confirmed finale | [Denied finale](Save-recovery.md#denied) · [Mixed outcomes](Save-recovery.md#confirmation) · [Late and failed model](Save-recovery.md#late) · [Saved summit](Comparisons.md#smart-14835) · [Restored courtyard](Views/dd75404-d5d4474f/restored.webp) | Have players distinguish minimum victory from full collection. Check pending states, compass, medal and restoration at phone size. | [`restoration`](Shared-assets.md#kit-restoration) · [`markers`](Shared-assets.md#kit-markers) · [`feedback`](Shared-assets.md#kit-feedback) · [`crown`](Shared-assets.md#kit-crown) · [`book`](Shared-assets.md#kit-book) · [`reward`](Shared-assets.md#kit-reward) · [`ending`](Shared-assets.md#kit-ending) |
| <a name="view-fn-v03"></a>`ART/FN-V03` · Ending and further play | [Victory](Comparisons.md#victory) · [Credits](Comparisons.md#credits) · [Second page](Comparisons.md#next) · [All sixteen](Comparisons.md#collection) · [After victory](Save-recovery.md#journeys) | Check normal, reduced and skipped sequences, both credits pages, return to play, reload and 100% once. Verify the restored world on a subsequent visit. | [`quality`](Shared-assets.md#kit-quality) · [`restoration`](Shared-assets.md#kit-restoration) · [`crown`](Shared-assets.md#kit-crown) · [`interface`](Shared-assets.md#kit-interface) · [`type`](Shared-assets.md#kit-type) · [`book`](Shared-assets.md#kit-book) · [`ending`](Shared-assets.md#kit-ending) · [`sound`](Shared-assets.md#kit-sound) |

<a name="art-pip"></a>
### Pip · all areas

| View | Evidence for this part only | What remains | Source families |
| --- | --- | --- | --- |
| <a name="view-pip-v01"></a>`ART/PIP-V01` · Sculpt and materials | [Study and production](Switches.md#courier) · [Animated greeting](Switches.md#greeting) · [File checks](Inventory-crosswalk.md#pip) | Confirm the same sculpt at rest on every side, contact plane and canonical materials. A title pose is insufficient. | [`courier`](Shared-assets.md#kit-courier) · [`origin`](Shared-assets.md#kit-origin) |
| <a name="view-pip-v02"></a>`ART/PIP-V02` · Chase silhouette | [Skykeep](Comparisons.md#smart-75) · [Crown](Comparisons.md#free-14775) | Check near, normal and far at walls and tight corners with Smart Follow and Free. | [`courier`](Shared-assets.md#kit-courier) · [`origin`](Shared-assets.md#kit-origin) · [`garden`](Shared-assets.md#kit-garden) · [`front`](Shared-assets.md#kit-front) |
| <a name="view-pip-v03"></a>`ART/PIP-V03` · Action and interruption | [Stride](Switches.md#stride) · [Landing](Switches.md#landing) · [Reward](Switches.md#salute) · [18 clips](Inventory-crosswalk.md#pip) | Review each action as played. Interrupt before and after contact, including a bonk. Check the blend, feet and recovery. | [`courier`](Shared-assets.md#kit-courier) · [`feedback`](Shared-assets.md#kit-feedback) · [`sound`](Shared-assets.md#kit-sound) |
| <a name="view-pip-v04"></a>`ART/PIP-V04` · Clearance | [Roof](Views/dd75404-d5d4474f/Skykeep-6530.webp) · [Mover](Switches.md#shuttle) · [Shaft](Comparisons.md#smart-10030) | Check overhead, wall, moving support and edge clearance at full height and curled up. | [`courier`](Shared-assets.md#kit-courier) · [`contact`](Shared-assets.md#kit-contact) |
| <a name="view-pip-v05"></a>`ART/PIP-V05` · Damage, reward and denial | [Impact](Switches.md#hit) · [Reward](Switches.md#turn) · [Save denial](Save-recovery.md#denied) | Check invulnerability, recovery and interrupted celebrations. Confirm that gesture and card never imply an unconfirmed save. | [`courier`](Shared-assets.md#kit-courier) · [`creatures`](Shared-assets.md#kit-creatures) · [`feedback`](Shared-assets.md#kit-feedback) · [`interface`](Shared-assets.md#kit-interface) · [`book`](Shared-assets.md#kit-book) · [`reward`](Shared-assets.md#kit-reward) · [`sound`](Shared-assets.md#kit-sound) |
| <a name="view-pip-v06"></a>`ART/PIP-V06` · Normal play on devices | [Wide touch layout](Comparisons.md#free-385) · [Desktop](Comparisons.md#smart-385) | Review at real gameplay size with both phone orientations, touch overlays and a physical controller. | [`courier`](Shared-assets.md#kit-courier) · [`quality`](Shared-assets.md#kit-quality) · [`garden`](Shared-assets.md#kit-garden) · [`front`](Shared-assets.md#kit-front) · [`interface`](Shared-assets.md#kit-interface) · [`type`](Shared-assets.md#kit-type) · [`controls`](Shared-assets.md#kit-controls) |
| <a name="view-pip-v07"></a>`ART/PIP-V07` · Light, contrast and motion | [Dark forge](Switches.md#lighting) · [Grass](Comparisons.md#smart-385) · [Limestone](Comparisons.md#smart-75) · [Sky](Comparisons.md#smart-14775) | Check muted play, reduced motion, grayscale and the lowest preset across backgrounds. | [`courier`](Shared-assets.md#kit-courier) · [`light`](Shared-assets.md#kit-light) · [`quality`](Shared-assets.md#kit-quality) · [`brushes`](Shared-assets.md#kit-brushes) · [`garden`](Shared-assets.md#kit-garden) · [`front`](Shared-assets.md#kit-front) · [`music`](Shared-assets.md#kit-music) · [`sound`](Shared-assets.md#kit-sound) |

<a name="compiled-files"></a>
## Every file in the reviewed output

The 69 output files are partitioned below. The 31 URLs in the before-and-after server check include scripts, styles and notices. A served file is available to the game. It may load on demand or only during comparison. The three application images and eight installation files are outside that URL set. Static support files and generated server copies do not count as extra course models.

| Category | Packaged | In server check | Raw bytes |
| --- | --- | --- | --- |
| Gameplay and presentation | 19 | 19 | 2,318,636 |
| Historical comparison actor | 1 | 1 | 333,756 |
| Application images | 3 | 0 | 158,132 |
| Install artwork and stylesheet | 8 | 0 | 222,341 |
| Attribution text | 1 | 1 | 12,156 |
| Browser code and styles | 10 | 10 | 1,765,674 |
| Server and build support | 27 | 0 | 3,798,710 |

These are file sizes on disk. Use [measured transfers](Performance.md#entries) for network budgets. [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json) lists paths, hashes, source links, related IDs and the role of each compiled file. The touch icon belongs to the platform shell. The earlier Crown export is absent. The craft actor ships for comparison. The three code chunks for Ring, Ember and Crown are separate from the model files and the restored-sky loading code.

## File identity and rights

The two fonts, dependency licenses and original paints have separate provenance fields in [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json). The source record links 20 recovered files. The basin recipe and raw model survive. The original layered promotional art and full independent rights clearance are unresolved. Retain the archive without making an external-use claim.

## Source of the crosswalk

[Build inventory](Evidence/runs.md#r-69125c43bc9c89) · [Order mapping](Evidence/sources.md#r-86b0eab1d34f43) · [Source mapping](Evidence/sources.md#r-a724bf2a3604c6) · [Source ledger](Evidence/sources.md#r-6856aea1d012f0) · [Build identities](Records/dd75404-d5d4474f/Identity.json)
