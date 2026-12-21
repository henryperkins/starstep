# STARSTEP · Shared assets and sources

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · [Meadow Rise](Meadow-Rise.md) · [Ring Isles](Ring-Isles.md) · [Ember Stair](Ember-Stair.md) · [Crown of Skykeep](Crown-of-Skykeep.md)

[Proposed shared production work](#production-proposals) · [Reusable materials and scenery](#production-kits)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Earlier matched views](Comparisons.md) · [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json) · [Order crosswalk](Inventory-crosswalk.md) · [M3 switches](Treatments.md) · [Qualification](Qualification.md)

**21 December 2026 · Integrated M3 · `9d41e95`.** The startup worker is part of the source. The isolated build produced 70 files. The 59 focused tests, type check and changed-file lint passed. Startup timing, hardware qualification and acceptance remain open. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Opening textures](Shared-assets.md#opening-worker).

**Illustrated comparisons · 084ea9b · 20 December 2026 Chicago · 21 December UTC**

The [seven controls](Refinements.md#what-changed) map to existing assets. All 23 separately packaged resources match this inventory. The control rim and Run first cue belong to `ui.controls`. The side notice uses `ui.warning`. The existing crest fills `ui.medal` while the image loads. These changes do not require duplicate asset orders.

### Earlier production record · dd75404

Source `dd75404` · browser output `d5d4474fa397` · M3 integrated · Chicago, 20 December 2026 / 21 December UTC

The five zone records own course production. This index defines shared parts once and maps each family to its editable files, runtime output and remaining check. The same asset may be used on several supports. A source file, a reused placement and a visual treatment are different counts.

### Opening textures

<a name="opening-worker"></a>

**`renderer.brushes` · Implemented · `9d41e95`.** When the illustrated garden opens, the [loader](../../src/game/art/brushes.ts) starts a [worker](../../src/game/art/brush-worker.ts) where supported. The worker prepares 15 seeded painting roles. The [queue](../../src/game/art/brush-queue.ts) checks sizes and ignores late or duplicate results. The [terrain renderer](../../src/game/art/terrain.ts) consumes each sheet once. The [world](../../src/game/render.ts) releases the queue on disposal. File playback and unsupported browsers can use the existing six images. The editable painting recipes remain available for missing sheets.

**Technically verified for compilation and the focused checks.** The [Build record](Records/9d41e95-cc9a37cf/Integration.json) identifies the worker chunk and all 70 output files. The earlier six-image description below belongs to the illustrated comparison. Inspect the initial Skykeep frame and Meadow handoff under slow and unavailable worker conditions when qualification resumes. Performance and physical acceptance remain Deferred.

## Reading the evidence

A status covers only the adjacent evidence. **Technically verified** refers to the linked check. **Visually reviewed** means Codex inspected that frame. **Planned** in the verification column leaves the individual review open. Neither establishes physical play or Henry’s acceptance. **Implemented** means present in the named build. **In progress** marks unfinished work. **Deferred** preserves a hold or retired asset. **Physically verified** requires a real-device receipt. **Accepted** requires a scoped owner decision. No current physical or owner verdict is implied by this table.

The disposition describes what happened in production. Author, refine, replace, retain and retire are separate from verification. “Preserve deferral” retains an approved hold. A link in the last column gives the source family, dependencies and next action. The inventory retains the prior disposition, including the five binding handles and the six historical M3 deferrals.

## Shared inventory

### Pip · Ground · Timber · Posts and crates · Deferred and removed orders

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-hero-pip"></a>`hero.pip` · Author | Implemented | Technically verified · [8](Checks.md#case-8), [9](Checks.md#case-9), [10](Checks.md#case-10) | Single fixed root at the body centre. Two skinned surfaces share one atlas and 18 clips. Keep the movement capsule and all hit logic. [`courier`](Treatments.md#switch-courier) | [`courier`](Shared-assets.md#kit-courier) · [check](Shared-assets.md#kit-courier) |
| <a name="asset-hero-expression"></a>`hero.expression` · Author | Implemented | Technically verified · [12](Checks.md#case-12) | Weighted expression mesh shares the original courier skeleton and atlas. Blink, focus, hurt and celebrate shapes follow the pose. [`courier`](Treatments.md#switch-courier) | [`courier`](Shared-assets.md#kit-courier) · [check](Shared-assets.md#kit-courier) |
| <a name="asset-hero-salute"></a>`hero.salute` · Author | Implemented | Technically verified · [11](Checks.md#case-11) | Face the lens during the earned salute and return to the route without changing yaw in simulation. [`turn`](Treatments.md#switch-turn) | [`courier`](Shared-assets.md#kit-courier) · [check](Shared-assets.md#kit-courier) |
| <a name="asset-hero-contact"></a>`hero.contact` · Author | Implemented | Technically verified · [9](Checks.md#case-9), [10](Checks.md#case-10) | The same rig adjusts paw and boot contact through supported poses, grip and mantle. [`courier`](Treatments.md#switch-courier) | [`courier`](Shared-assets.md#kit-courier) · [check](Shared-assets.md#kit-courier) |
| <a name="asset-hero-motion"></a>`hero.motion` · Author | Implemented | Technically verified · [8](Checks.md#case-8), [11](Checks.md#case-11) | Embedded clips play against simulation action time and interruption state without root motion. [`courier`](Treatments.md#switch-courier) | [`courier`](Shared-assets.md#kit-courier) · [check](Shared-assets.md#kit-courier) |
| <a name="asset-terrain-grass-crown"></a>`terrain.grass.crown` · Refine | Implemented | Technically verified · [40](Checks.md#case-40), [41](Checks.md#case-41) | Fit the cut turf to the actual support, with the final greensward reused when available. [`terraces`](Treatments.md#switch-terraces) | [`grass`](Shared-assets.md#kit-grass) · [check](Shared-assets.md#kit-grass) |
| <a name="asset-terrain-soil-skirt"></a>`terrain.soil.skirt` · Refine | Implemented | Technically verified · [40](Checks.md#case-40), [45](Checks.md#case-45) | Earth seams and cut roots below the exact terrace edge. [`terraces`](Treatments.md#switch-terraces) | [`grass`](Shared-assets.md#kit-grass) · [check](Shared-assets.md#kit-grass) |
| <a name="asset-terrain-wood-deck"></a>`terrain.wood.deck` · Refine | Implemented | Technically verified · [40](Checks.md#case-40), [45](Checks.md#case-45) · [frame](Views/dd75404-d5d4474f/Meadow-Rise-7228.webp) | Seams and pins on the timber decks. Keep M07 at its existing size. [`timber`](Treatments.md#switch-timber) | [`wood`](Shared-assets.md#kit-wood) · [check](Shared-assets.md#kit-wood) |
| <a name="asset-terrain-wood-support"></a>`terrain.wood.support` · Refine | Implemented | Technically verified · [40](Checks.md#case-40), [45](Checks.md#case-45) | Timber end grain and side braces inside the existing deck envelope. [`timber`](Treatments.md#switch-timber) | [`wood`](Shared-assets.md#kit-wood) · [check](Shared-assets.md#kit-wood) |
| <a name="asset-prop-shared-post"></a>`prop.shared.post` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Skykeep-6530.webp) | The original roof, red, Ring and Ember posts retain their pivots. Roof has its own raised and flush treatment. | [`carpentry`](Shared-assets.md#kit-carpentry) · [check](Shared-assets.md#kit-carpentry) |
| <a name="asset-prop-shared-rail"></a>`prop.shared.rail` · Preserve deferral | Deferred | Deferred | No new side barrier on open ledges. | [`absent`](Shared-assets.md#kit-absent) · [check](Shared-assets.md#kit-absent) |
| <a name="asset-prop-shared-lantern"></a>`prop.shared.lantern` · Preserve deferral | Deferred | Deferred | No additional lantern sockets or lights. | [`absent`](Shared-assets.md#kit-absent) · [check](Shared-assets.md#kit-absent) |

### Orchard · Collectibles · Markers · Courtyard construction

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-prop-meadow-tree-01"></a>`prop.meadow.tree.01` · Refine | Implemented | Technically verified · [42](Checks.md#case-42), [49](Checks.md#case-49) | Tiered crown and rooted trunk. Keep both off-support M05 instances omitted. M03 retains its original pivot. [`orchard`](Treatments.md#switch-orchard) | [`orchard`](Shared-assets.md#kit-orchard) The supported M03 base passes geometry. Review the canopy and moving approach. |
| <a name="asset-prop-meadow-tree-02"></a>`prop.meadow.tree.02` · Refine | Implemented | Technically verified · [49](Checks.md#case-49) | Narrow variant. Retain its supported orchard anchor. [`orchard`](Treatments.md#switch-orchard) | [`orchard`](Shared-assets.md#kit-orchard) · [check](Shared-assets.md#kit-orchard) |
| <a name="asset-prop-meadow-tree-03"></a>`prop.meadow.tree.03` · Refine | Implemented | Technically verified · [49](Checks.md#case-49) | Low variant. Retain the supported orchard anchor under the same canopy palette. [`orchard`](Treatments.md#switch-orchard) | [`orchard`](Shared-assets.md#kit-orchard) · [check](Shared-assets.md#kit-orchard) |
| <a name="asset-prop-meadow-shrub"></a>`prop.meadow.shrub` · Refine | Implemented | Technically verified · [50](Checks.md#case-50), [51](Checks.md#case-51) | Low ground shrubs share the painted leaf sheet and the original shrub pivots. [`orchard`](Treatments.md#switch-orchard) | [`orchard`](Shared-assets.md#kit-orchard) · [check](Shared-assets.md#kit-orchard) |
| <a name="asset-pickup-coin"></a>`pickup.coin` · Refine | Implemented | Technically verified · [56](Checks.md#case-56) | Stamped gold coin on the live pickup centre. [`rewards`](Treatments.md#switch-rewards) | [`prizes`](Shared-assets.md#kit-prizes) · [check](Shared-assets.md#kit-prizes) |
| <a name="asset-pickup-coin-red"></a>`pickup.coin.red` · Refine | Implemented | Technically verified · [56](Checks.md#case-56) | Cut red coin with an independent silhouette and centre marking. [`rewards`](Treatments.md#switch-rewards) | [`prizes`](Shared-assets.md#kit-prizes) · [check](Shared-assets.md#kit-prizes) |
| <a name="asset-pickup-crest"></a>`pickup.crest` · Refine | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Crown-of-Skykeep-14775.webp) | Four-point crest and setting. The same award ID and trigger drive the card. [`rewards`](Treatments.md#switch-rewards) | [`prizes`](Shared-assets.md#kit-prizes) · [check](Shared-assets.md#kit-prizes) |
| <a name="asset-marker-checkpoint"></a>`marker.checkpoint` · Refine | Implemented | Technically verified · [57](Checks.md#case-57), [58](Checks.md#case-58) · [First return](Save-recovery.md#first-crest) | Ranked plates retain their original centres, reset conditions and supported height. [`markers`](Treatments.md#switch-markers) | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-marker-return"></a>`marker.return` · Refine | Implemented | Technically verified · [58](Checks.md#case-58) · [First return](Save-recovery.md#first-crest) | Compass and home emblem around the original portal. Availability still follows the route rule. [`markers`](Treatments.md#switch-markers) | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-marker-halo"></a>`marker.halo` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Ring-Isles.webp) | Support halos on Ring, Ember and Crown retain the original marker radii. Keep them distinct from a landing prediction. | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-marker-stripe"></a>`marker.stripe` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Crown-of-Skykeep.webp) | Single marks for long jumps, dashes for a held jump, diamond and wall targets for alternating kicks. | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-marker-red-altar"></a>`marker.red.altar` · Refine | Implemented | Technically verified · [geometry](Checks.md#geometry-marker-red-altar) · Three octagons, eight equal sockets each. Counts followed 0–8, reset and completion with the mosaic on and off. | One red mosaic behind the original eight sockets in each reds challenge. [`markers`](Treatments.md#switch-markers) | [`markers`](Shared-assets.md#kit-markers) · [check](Shared-assets.md#kit-markers) |
| <a name="asset-marker-practice"></a>`marker.practice` · Refine | Implemented | Technically verified · [48](Checks.md#case-48) | Retain pad, wall and prompt anchors. The new trim clears the contact paint. [`court`](Treatments.md#switch-court) | [`keep`](Shared-assets.md#kit-keep) · [check](Shared-assets.md#kit-keep) |

### Effects · HUD and menus

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-fx-landing"></a>`fx.landing` · Refine | Implemented | Technically verified · [1](Checks.md#case-1), [2](Checks.md#case-2), [3](Checks.md#case-3) | Land on the real support, with contact shadow independent of the short surface accents. [`landing`](Treatments.md#switch-landing) | [`feedback`](Shared-assets.md#kit-feedback) · [check](Shared-assets.md#kit-feedback) |
| <a name="asset-fx-pickup"></a>`fx.pickup` · Refine | Implemented | Technically verified · [4](Checks.md#case-4) | One bounded burst on pickup. [`pickup`](Treatments.md#switch-pickup) | [`feedback`](Shared-assets.md#kit-feedback) · [check](Shared-assets.md#kit-feedback) |
| <a name="asset-fx-crest"></a>`fx.crest` · Refine | Implemented | Technically verified · [5](Checks.md#case-5) | Raised paws and crest streamers. The earned card remains readable when still. [`salute`](Treatments.md#switch-salute) | [`feedback`](Shared-assets.md#kit-feedback) · [check](Shared-assets.md#kit-feedback) |
| <a name="asset-fx-hurt"></a>`fx.hurt` · Refine | Implemented | Technically verified · [4](Checks.md#case-4) | Damage and clean stomp accents remain separate from the invulnerability clock. [`hit`](Treatments.md#switch-hit) | [`feedback`](Shared-assets.md#kit-feedback) · [check](Shared-assets.md#kit-feedback) |
| <a name="asset-fx-checkpoint"></a>`fx.checkpoint` · Refine | Implemented | Technically verified · [4](Checks.md#case-4) · [First return](Save-recovery.md#first-crest) | Brief ring at activation. The rank persists on the plate. [`checkpoint`](Treatments.md#switch-checkpoint) | [`feedback`](Shared-assets.md#kit-feedback) · [check](Shared-assets.md#kit-feedback) |
| <a name="asset-fx-stride"></a>`fx.stride` · Author | Implemented | Technically verified · [4](Checks.md#case-4) | Bounded strokes trail the feet in motion and at takeoff. [`stride`](Treatments.md#switch-stride) | [`feedback`](Shared-assets.md#kit-feedback) · [check](Shared-assets.md#kit-feedback) |
| <a name="asset-fx-world"></a>`fx.world` · Retain | Implemented | Technically verified · [317](Checks.md#case-317), [318](Checks.md#case-318), [320](Checks.md#case-320) · Surface response, live-slot limits, splash bounds and pickup trails. Inspect the individual damage and recovery bursts separately. | Inherited dust, glints, recovery and impact particles use existing event timing and reduced-motion rules. | [`feedback`](Shared-assets.md#kit-feedback) · [check](Shared-assets.md#kit-feedback) |
| <a name="asset-ui-icons"></a>`ui.icons` · Refine | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Skykeep.webp) | Bespoke SVG crests and life segments alongside the inherited Lucide symbols. [`tally`](Treatments.md#switch-tally) | [`interface`](Shared-assets.md#kit-interface) · [check](Shared-assets.md#kit-interface) |
| <a name="asset-m2-g05"></a>`M2-G05` · Refine | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Skykeep.webp) | Keep type, symbols and focus controls consistent in the game menus. [`panels`](Treatments.md#switch-panels) | [`interface`](Shared-assets.md#kit-interface) · [check](Shared-assets.md#kit-interface) |
| <a name="asset-library-lucide"></a>`library.lucide` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-library-lucide) · Rendered SVG for the four HUD symbols with the installed Lucide React 0.510.0. Check at game scale. | Inherited vector glyphs. Preserve both upstream notices. | [`interface`](Shared-assets.md#kit-interface) · [check](Shared-assets.md#kit-interface) |
| <a name="asset-ui-panels"></a>`ui.panels` · Refine | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Pages/pause-after.webp) · [HUD and fallbacks](Interaction.md#hud) · [Preferences](Interaction.md#motion) | Pause, settings and comparison panels retain focus behavior and accessible actions. [`panels`](Treatments.md#switch-panels) | [`interface`](Shared-assets.md#kit-interface) · [check](Shared-assets.md#kit-interface) |
| <a name="asset-ui-tally"></a>`ui.tally` · Refine | Implemented | Technically verified · [frame](Views/dd75404-d5d4474f/Meadow-Rise.webp) · [First return](Save-recovery.md#first-crest) · [Confirmation](Save-recovery.md#confirmation) · [HUD and fallbacks](Interaction.md#hud) · [Held grayscale views](Interaction.md#color) · Count and pending text were checked against the confirmed and session sets. Inspect on narrow screens with real thumbs. | Read the active objective, life marks, gold and durability separately. [`tally`](Treatments.md#switch-tally) | [`interface`](Shared-assets.md#kit-interface) · [check](Shared-assets.md#kit-interface) |
| <a name="asset-ui-subtitle"></a>`ui.subtitle` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Meadow-Rise.webp) | Existing objective and control prompts follow camera, course and input. | [`interface`](Shared-assets.md#kit-interface) · [check](Shared-assets.md#kit-interface) |

### Typography · Sound · Light and shade

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-ui-font"></a>`ui.font` · Refine | Implemented | Technically verified · [detail](Checks.md#detail-ui-font) · [HUD and fallbacks](Interaction.md#hud) · Checked the integrated font branch, compiled style rules, local paths and swap settings. Reflow remains a separate check. | Local Baloo 2 for display and Outfit for body with the existing system fallbacks. | [`type`](Shared-assets.md#kit-type) · [check](Shared-assets.md#kit-type) |
| <a name="asset-font-baloo2"></a>`font.baloo2` · Replace | Implemented | Technically verified · [detail](Checks.md#detail-font-baloo2) · Local Baloo 2 WOFF2 header, length, served digest and the 600–700 weight rule agree. | Bundle the display face used by the title, progress and controls. | [`type`](Shared-assets.md#kit-type) · [check](Shared-assets.md#kit-type) |
| <a name="asset-font-outfit"></a>`font.outfit` · Replace | Implemented | Technically verified · [detail](Checks.md#detail-font-outfit) · Local Outfit WOFF2 header, length, served digest and the 400–700 weight rule agree. | Bundle the body face for legends, labels and menu copy. | [`type`](Shared-assets.md#kit-type) · [check](Shared-assets.md#kit-type) |
| <a name="asset-audio-move"></a>`audio.move` · Retain | Implemented | Technically verified · [290](Checks.md#case-290) · Catch and pull-up handlers return safely when no audio output is available. Footsteps and mix still need listening. | Original step bank and synthesized movement cues. | [`sound`](Shared-assets.md#kit-sound) · [check](Shared-assets.md#kit-sound) |
| <a name="asset-audio-interact"></a>`audio.interact` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-audio-interact) · The menu, ready and denial cues scheduled one, four and two tones on the effects bus in a test context. | Original interaction events and menu feedback. | [`sound`](Shared-assets.md#kit-sound) · [check](Shared-assets.md#kit-sound) |
| <a name="asset-audio-pickup"></a>`audio.pickup` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-audio-pickup) · The gold, red and crest cues scheduled two, four and eight tones. Repeating a coin instantly did not double the cue. | Original synthesized reward cues and mix. | [`sound`](Shared-assets.md#kit-sound) · [check](Shared-assets.md#kit-sound) |
| <a name="asset-audio-recovery"></a>`audio.recovery` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-audio-recovery) · Hurt and recovery scheduled distinct two- and four-tone phrases. Check audible separation during falls. | Damage and recovery cues use the existing event stream. | [`sound`](Shared-assets.md#kit-sound) · [check](Shared-assets.md#kit-sound) |
| <a name="asset-m2-g02"></a>`M2-G02` · Refine | Implemented | Technically verified · [38](Checks.md#case-38) | Reuse the directional key and hemisphere fill. Course skies, fog and shadows follow the selected profile. [`lighting`](Treatments.md#switch-lighting) | [`light`](Shared-assets.md#kit-light) · [check](Shared-assets.md#kit-light) |
| <a name="asset-renderer-environment"></a>`renderer.environment` · Refine | Implemented | Technically verified · [38](Checks.md#case-38) | One hemisphere fill and one directional light with a shared Toon A ramp. [`lighting`](Treatments.md#switch-lighting) | [`light`](Shared-assets.md#kit-light) · [check](Shared-assets.md#kit-light) |
| <a name="asset-library-three"></a>`library.three` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-library-three) · Resolved Three.js 0.187.0, revision 187. Parsed real mesh data with the installed loader. | The installed renderer and imported geometry helpers use the existing WebGL2 context. Preserve the MIT attribution. | [`light`](Shared-assets.md#kit-light) · [check](Shared-assets.md#kit-light) |
| <a name="asset-renderer-shadow"></a>`renderer.shadow` · Refine | Implemented | Technically verified · [337](Checks.md#case-337) · Projected position under three shadow map sizes. Actual shimmer needs moving views. | Snap the key shadow to its mapped texels. Respect effective map size, level and camera. [`lighting`](Treatments.md#switch-lighting) | [`light`](Shared-assets.md#kit-light) · [check](Shared-assets.md#kit-light) |
| <a name="asset-renderer-atmosphere"></a>`renderer.atmosphere` · Refine | Implemented | Technically verified · [38](Checks.md#case-38), [39](Checks.md#case-39) · Course light and ramp changes, horizon bounds and cloud drift. Fog perception remains open. | Per-zone fill and directional grade with the course sky and fog colors. [`lighting`](Treatments.md#switch-lighting) | [`light`](Shared-assets.md#kit-light) · [check](Shared-assets.md#kit-light) |

### Contact · Score · Horizon · Paint inputs · Graphics settings · Study and fallback · Environmental motion · Controls · Journal

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-m2-g03"></a>`M2-G03` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Ring-Isles-2110.webp) | The disc and airborne ring use the original projected support point. | [`contact`](Shared-assets.md#kit-contact) · [check](Shared-assets.md#kit-contact) |
| <a name="asset-renderer-contact"></a>`renderer.contact` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Meadow-Rise-7228.webp) | Original disc and airborne guide track the support beneath Pip, including moving decks. | [`contact`](Shared-assets.md#kit-contact) · [check](Shared-assets.md#kit-contact) |
| <a name="asset-fx-support"></a>`fx.support` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/Meadow-Rise-7228.webp) | The projected landing surface and contact shadow remain independent of optional landing rays. | [`contact`](Shared-assets.md#kit-contact) · [check](Shared-assets.md#kit-contact) |
| <a name="asset-m2-g04"></a>`M2-G04` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-m2-g04) · Both M3 score recipes begin with the same four notes. Checked both encoded sizes and gapless metadata. Listen for the shared motif during play. | Share one score motif between the two original masters. | [`music`](Shared-assets.md#kit-music) · [check](Shared-assets.md#kit-music) |
| <a name="asset-renderer-distance"></a>`renderer.distance` · Author | Implemented | Technically verified · [39](Checks.md#case-39) | Painted skyline, clouds, moving haze and depth cues by area. [`distance`](Treatments.md#switch-distance) | [`distance`](Shared-assets.md#kit-distance) Check the horizon at movement speed with scenery reduced and the camera facing back. |
| <a name="asset-renderer-brushes"></a>`renderer.brushes` · Replace | Implemented | Technically verified · [6](Checks.md#case-6) | Precompute six seeded painting inputs. A missing or late sheet uses the editable paint function. The garden controls prefetch timing only. | [`brushes`](Shared-assets.md#kit-brushes) Check cold first input, late decoding and scene switches on the same hardware. |
| <a name="asset-renderer-quality"></a>`renderer.quality` · Retain | Implemented | Technically verified · [330](Checks.md#case-330), [331](Checks.md#case-331), [332](Checks.md#case-332), [333](Checks.md#case-333), [342](Checks.md#case-342) · [Rotation](Interaction.md#rotation) · [Preferences](Interaction.md#motion) · [Held grayscale views](Interaction.md#color) · Requested versus effective resolution, device limits, resize and fallback display. | Use the existing Performance, Balanced and High controls and effective device limits. | [`quality`](Shared-assets.md#kit-quality) · [check](Shared-assets.md#kit-quality) |
| <a name="asset-renderer-fallback"></a>`renderer.fallback` · Retain | Implemented | Technically verified · [315](Checks.md#case-315), [316](Checks.md#case-316), [326](Checks.md#case-326), [327](Checks.md#case-327) · [Interruptions](Save-recovery.md#interruptions) · [Delayed model](Save-recovery.md#late) · [HUD and fallbacks](Interaction.md#hud) · Course art rejection, cleanup and re-entry in Crown and Ember. Additional browser evidence covers late Crown arrivals. | The initial platforms stay until each course illustration installs. An unsuccessful load must keep the matching geometry. | [`quality`](Shared-assets.md#kit-quality) · [check](Shared-assets.md#kit-quality) |
| <a name="asset-renderer-origin"></a>`renderer.origin` · Retain | Implemented | Technically verified · [geometry](Checks.md#geometry-renderer-origin) · The procedural stand-in builds 48 meshes with paired eyes, arms and legs, two scarf parts and tail. Check the handoff to the GLB separately. | Study actor and fallback. Craft remains a live Before choice. The temporary procedural actor covers unavailable or late model data. [`courier`](Treatments.md#switch-courier) | [`origin`](Shared-assets.md#kit-origin) Keep the comparison study. Validate error and loading states separately. |
| <a name="asset-ambient-wind"></a>`ambient.wind` · Refine | Implemented | Technically verified · [15](Checks.md#case-15), [39](Checks.md#case-39) · [Held grayscale views](Interaction.md#color) · Crown cloth weights and painted cloud drift. Cross-zone wind cadence remains open. | Clocked movement for plants and cloth follows the wind and motion choices across scenes. | [`wind`](Shared-assets.md#kit-wind) Confirm a quiet still pose with wind off and motion reduced. |
| <a name="asset-ui-controls"></a>`ui.controls` · Retain | Implemented | Technically verified · [219](Checks.md#case-219), [220](Checks.md#case-220), [221](Checks.md#case-221), [222](Checks.md#case-222), [223](Checks.md#case-223), [224](Checks.md#case-224), [225](Checks.md#case-225), [226](Checks.md#case-226), [227](Checks.md#case-227) · [First return](Save-recovery.md#first-crest) · [Interruptions](Save-recovery.md#interruptions) · [HUD and fallbacks](Interaction.md#hud) · [Press and slide](Interaction.md#gestures) · [Rotation](Interaction.md#rotation) · [Preferences](Interaction.md#motion) · Gesture state and feedback, including simultaneous fingers and cancellation. Physical reach is separate. | Keep feedback at the thumb, existing accessibility switches and input maps. | [`controls`](Shared-assets.md#kit-controls) Verify two thumbs, simultaneous camera actions, reach, focus and controller prompts on real hardware. |
| <a name="asset-ui-book"></a>`ui.book` · Refine | Implemented | Technically verified · [frame](Views/dd75404-d5d4474f/finished-after.webp) · [First return](Save-recovery.md#first-crest) · [Victory paths](Save-recovery.md#journeys) · [Confirmation](Save-recovery.md#confirmation) · The journal listed the exact three remaining IDs on each minimum route, then showed a complete collection. Check focus and legibility separately. | Five miniature scenes with course goals, stamps and confirmed progress. [`book`](Treatments.md#switch-book) | [`book`](Shared-assets.md#kit-book) · [check](Shared-assets.md#kit-book) |
| <a name="asset-ui-journal-strip"></a>`ui.journal.strip` · Retain | Implemented | Visually reviewed · [frame](Views/dd75404-d5d4474f/finished-after.webp) · [Victory paths](Save-recovery.md#journeys) | The single transparent five-scene strip is the source for all five journal tiles. | [`book`](Shared-assets.md#kit-book) · [check](Shared-assets.md#kit-book) |

### Crest card · Fountain

| Asset and disposition | Implementation | Verification and evidence | Current use | Source and next check |
| --- | --- | --- | --- | --- |
| <a name="asset-ui-prize"></a>`ui.prize` · Refine | Implemented | Technically verified · [frame](Views/dd75404-d5d4474f/top-after.webp) · [First return](Save-recovery.md#first-crest) · [Confirmation](Save-recovery.md#confirmation) · [Held grayscale views](Interaction.md#color) · Crown and Ember reward cards were checked against pending, saved and unconfirmed data. Motion and reactions remain open. | Keep the landing visible through earned, retry and departure states. [`prize`](Treatments.md#switch-prize) | [`reward`](Shared-assets.md#kit-reward) · [check](Shared-assets.md#kit-reward) |
| <a name="asset-ui-warning"></a>`ui.warning` · Retain | Implemented | Technically verified · [305](Checks.md#case-305), [311](Checks.md#case-311), [313](Checks.md#case-313), [683](Checks.md#case-683) · [First return](Save-recovery.md#first-crest) · [Interruptions](Save-recovery.md#interruptions) · [Confirmation](Save-recovery.md#confirmation) · [HUD and fallbacks](Interaction.md#hud) | Session-only, retry, departure and reload warnings are driven by the per-crest save state. | [`reward`](Shared-assets.md#kit-reward) · [check](Shared-assets.md#kit-reward) |
| <a name="asset-library-meshopt"></a>`library.meshopt` · Retain | Implemented | Technically verified · [detail](Checks.md#detail-library-meshopt) · Decoded the exact basin, Crown and restored-sky meshes. Checked named parts and finite positions. | Keep the bundled mesh decoder for the basin, Crown and restored architecture. | [`spring`](Shared-assets.md#kit-spring) · [check](Shared-assets.md#kit-spring) |

## Files in the build

There are 24 distinct source files with a file disposition. Twenty gameplay or comparison files appeared in the full browser presentation run. Three app resources ship outside the in-game asset path. The original Crown export stays out of the build. The favicon differs only in line endings. Byte sizes here are file sizes. Use the network trace to evaluate transfer.

| File | Local action | Use | Bytes in output | SHA-256 prefix | Source family |
| --- | --- | --- | --- | --- | --- |
| [pip-craft.glb](../../docs/preproduction/specimens/pip-craft/pip-craft.glb) | retain | M3 comparison · seen | 333,756 | `86d08a71090f` | [`origin`](Shared-assets.md#kit-origin) |
| [pip.glb](../../public/assets/hero/pip.glb) | author | M3 · seen | 348,208 | `bd1ef4c80924` | [`courier`](Shared-assets.md#kit-courier) |
| [favicon.svg](../../public/favicon.svg) | retain | app shell | 374 | `9ae5f872ba35` | [`shell`](Shared-assets.md#kit-shell) |
| [og.jpg](../../public/og.jpg) | retain | app shell | 109,879 | `2aa24b601f24` | [`shell`](Shared-assets.md#kit-shell) |
| [x-banner.jpg](../../public/x-banner.jpg) | retain | app shell | 47,879 | `b11263211195` | [`shell`](Shared-assets.md#kit-shell) |
| [baloo-2-latin-wght-normal.woff2](../../src/components/game/type/baloo-2-latin-wght-normal.woff2) | replace | M3 · seen | 33,188 | `26fb4610d4bc` | [`type`](Shared-assets.md#kit-type) |
| [outfit-latin-wght-normal.woff2](../../src/components/game/type/outfit-latin-wght-normal.woff2) | replace | M3 · seen | 32,292 | `6c18d579fd87` | [`type`](Shared-assets.md#kit-type) |
| [basin.glb](../../src/game/art/assets/basin.glb) | retain | M3 · seen | 192,528 | `8bf8f57e7664` | [`spring`](Shared-assets.md#kit-spring) |
| [brush-bank.webp](../../src/game/art/assets/brush-bank.webp) | author | M3 · seen | 167,950 | `1fe0e8f76f13` | [`brushes`](Shared-assets.md#kit-brushes) [`grass`](Shared-assets.md#kit-grass) |
| [brush-grain.webp](../../src/game/art/assets/brush-grain.webp) | author | M3 · seen | 47,524 | `f65edc530d9c` | [`brushes`](Shared-assets.md#kit-brushes) [`carpentry`](Shared-assets.md#kit-carpentry) [`wood`](Shared-assets.md#kit-wood) |
| [brush-limestone.webp](../../src/game/art/assets/brush-limestone.webp) | author | M3 · seen | 129,062 | `0519991d6f95` | [`brushes`](Shared-assets.md#kit-brushes) [`keep`](Shared-assets.md#kit-keep) |
| [brush-orchard.webp](../../src/game/art/assets/brush-orchard.webp) | author | M3 · seen | 234,026 | `772a422cb2b8` | [`brushes`](Shared-assets.md#kit-brushes) [`orchard`](Shared-assets.md#kit-orchard) |
| [brush-sod.webp](../../src/game/art/assets/brush-sod.webp) | author | M3 · seen | 135,738 | `a071f7449d0c` | [`brushes`](Shared-assets.md#kit-brushes) [`grass`](Shared-assets.md#kit-grass) |
| [brush-timber.webp](../../src/game/art/assets/brush-timber.webp) | author | M3 · seen | 111,400 | `0a18ec30081c` | [`brushes`](Shared-assets.md#kit-brushes) [`carpentry`](Shared-assets.md#kit-carpentry) [`wood`](Shared-assets.md#kit-wood) |
| [course-journal.webp](../../src/game/art/assets/course-journal.webp) | retain | M3 · seen | 78,716 | `40e3a369f0f1` | [`book`](Shared-assets.md#kit-book) |
| [crown-sunwing.glb](../../src/game/art/assets/crown-sunwing.glb) | retain | M3 · seen | 152,476 | `1d824aa560d9` | [`crown`](Shared-assets.md#kit-crown) |
| [crown.glb](../../src/game/art/assets/crown.glb) | retire | archive | Excluded | `ec75be15d0ae` | [`oldCrown`](Shared-assets.md#kit-oldcrown) |
| [greensward.webp](../../src/game/art/assets/greensward.webp) | retain | M3 · seen | 224,430 | `ab41693fe436` | [`keep`](Shared-assets.md#kit-keep) [`grass`](Shared-assets.md#kit-grass) |
| [restored-sky.glb](../../src/game/art/assets/restored-sky.glb) | retain | M3 · seen | 83,960 | `d24c921f407e` | [`restoration`](Shared-assets.md#kit-restoration) |
| [stonework.webp](../../src/game/art/assets/stonework.webp) | retain | M3 · seen | 74,116 | `1ac0dfd2a61b` | [`keep`](Shared-assets.md#kit-keep) |
| [sunwing-medal.webp](../../src/game/art/assets/sunwing-medal.webp) | retain | M3 · seen | 65,146 | `a6a171bb8c84` | [`ending`](Shared-assets.md#kit-ending) |
| [foley.mp3](../../src/game/music/foley.mp3) | retain | M3 · seen | 22,124 | `225b922bcfc6` | [`sound`](Shared-assets.md#kit-sound) |
| [meadow.mp3](../../src/game/music/meadow.mp3) | retain | M3 · seen | 88,076 | `f9ebf751fb75` | [`music`](Shared-assets.md#kit-music) |
| [skykeep.mp3](../../src/game/music/skykeep.mp3) | retain | M3 · seen | 97,676 | `97a0e729d12e` | [`music`](Shared-assets.md#kit-music) |

### What is shared

The two manifests describe 160 effective paths. Of the baseline 100, 77 remain and 23 have newer pins. Another 60 are new. The 83 integrated entries include code for comparisons, navigation, saves and test support as well as art. [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json) records all 160 hashes. Its placement table covers the five courses and two seal rows.

The original 57 orders, five gap bindings, six extensions and five external inputs remain traceable. The added local IDs identify existing work, subparts or views. They grant no new production order. There are zero duplicate content hashes among the 24 files.

| Binding or subpart | Shared source or parent |
| --- | --- |
| [`M2-G01`](Meadow-Rise.md#asset-m2-g01) | [`terrain.grass.crown`](Shared-assets.md#asset-terrain-grass-crown) |
| [`M2-G02`](Shared-assets.md#asset-m2-g02) | [`renderer.environment`](Shared-assets.md#asset-renderer-environment) |
| [`M2-G03`](Shared-assets.md#asset-m2-g03) | [`renderer.contact`](Shared-assets.md#asset-renderer-contact) |
| [`M2-G04`](Shared-assets.md#asset-m2-g04) | [`audio.keep.ambience`](Skykeep.md#asset-audio-keep-ambience) |
| [`M2-G05`](Shared-assets.md#asset-m2-g05) | [`ui.icons`](Shared-assets.md#asset-ui-icons) |
| [`prop.keep.wall`](Skykeep.md#asset-prop-keep-wall) | [`terrain.stone.face`](Skykeep.md#asset-terrain-stone-face) |
| [`prop.keep.roof`](Skykeep.md#asset-prop-keep-roof) | [`terrain.stone.cap`](Skykeep.md#asset-terrain-stone-cap) |
| [`prop.keep.stairs`](Skykeep.md#asset-prop-keep-stairs) | [`terrain.stone.cap`](Skykeep.md#asset-terrain-stone-cap) |
| [`prop.shared.stone.trim`](Skykeep.md#asset-prop-shared-stone-trim) | [`terrain.stone.face`](Skykeep.md#asset-terrain-stone-face) |
| [`prop.meadow.timber.frame`](Meadow-Rise.md#asset-prop-meadow-timber-frame) | [`terrain.wood.support`](Shared-assets.md#asset-terrain-wood-support) |
| [`prop.meadow.orchard.marker`](Meadow-Rise.md#asset-prop-meadow-orchard-marker) | [`marker.practice`](Shared-assets.md#asset-marker-practice) |
| [`skykeep.practice`](Skykeep.md#asset-skykeep-practice) | [`marker.practice`](Shared-assets.md#asset-marker-practice) |
| [`prop.meadow.summit.altar`](Meadow-Rise.md#asset-prop-meadow-summit-altar) | [`meadow.summit`](Meadow-Rise.md#asset-meadow-summit) |
| [`prop.keep.seal.unlit`](Skykeep.md#asset-prop-keep-seal-unlit) | [`prop.keep.beacon`](Skykeep.md#asset-prop-keep-beacon) |
| [`prop.keep.seal.lit`](Skykeep.md#asset-prop-keep-seal-lit) | [`prop.keep.beacon`](Skykeep.md#asset-prop-keep-beacon) |
| [`skykeep.seal.pending`](Skykeep.md#asset-skykeep-seal-pending) | [`prop.keep.beacon`](Skykeep.md#asset-prop-keep-beacon) |
| [`skykeep.gate.face`](Skykeep.md#asset-skykeep-gate-face) | [`marker.gate`](Skykeep.md#asset-marker-gate) |
| [`skykeep.gate.crown`](Skykeep.md#asset-skykeep-gate-crown) | [`marker.gate`](Skykeep.md#asset-marker-gate) |
| [`skykeep.roof.socket`](Skykeep.md#asset-skykeep-roof-socket) | [`prop.shared.post`](Shared-assets.md#asset-prop-shared-post) |
| [`meadow.post`](Meadow-Rise.md#asset-meadow-post) | [`prop.shared.post`](Shared-assets.md#asset-prop-shared-post) |
| [`ring.altar`](Ring-Isles.md#asset-ring-altar) | [`marker.red.altar`](Shared-assets.md#asset-marker-red-altar) |
| [`ember.altar`](Ember-Stair.md#asset-ember-altar) | [`marker.red.altar`](Shared-assets.md#asset-marker-red-altar) |
| [`ring.return`](Ring-Isles.md#asset-ring-return) | [`marker.return`](Shared-assets.md#asset-marker-return) |
| [`ember.return`](Ember-Stair.md#asset-ember-return) | [`marker.return`](Shared-assets.md#asset-marker-return) |
| [`crown.return`](Crown-of-Skykeep.md#asset-crown-return) | [`marker.return`](Shared-assets.md#asset-marker-return) |
| [`ring.moving.island`](Ring-Isles.md#asset-ring-moving-island) | [`prop.cloud.mover.rim`](Ring-Isles.md#asset-prop-cloud-mover-rim) |
| [`fx.support`](Shared-assets.md#asset-fx-support) | [`renderer.contact`](Shared-assets.md#asset-renderer-contact) |
| [`skykeep.turret`](Skykeep.md#asset-skykeep-turret) | [`prop.keep.tower`](Skykeep.md#asset-prop-keep-tower) |
| [`crown.skyline`](Crown-of-Skykeep.md#asset-crown-skyline) | [`crown.sunwing`](Crown-of-Skykeep.md#asset-crown-sunwing) |
| [`crown.belfries`](Crown-of-Skykeep.md#asset-crown-belfries) | [`crown.sunwing`](Crown-of-Skykeep.md#asset-crown-sunwing) |
| [`restoration.diadem`](Crown-of-Skykeep.md#asset-restoration-diadem) | [`skykeep.restored`](Skykeep.md#asset-skykeep-restored) |
| [`restoration.stars`](Crown-of-Skykeep.md#asset-restoration-stars) | [`skykeep.restored`](Skykeep.md#asset-skykeep-restored) |
| [`restoration.collection`](Crown-of-Skykeep.md#asset-restoration-collection) | [`ui.ending`](Crown-of-Skykeep.md#asset-ui-ending) |
| [`ui.credits.pages`](Crown-of-Skykeep.md#asset-ui-credits-pages) | [`ui.credits`](Crown-of-Skykeep.md#asset-ui-credits) |
| [`ui.journal.strip`](Shared-assets.md#asset-ui-journal-strip) | [`ui.book`](Shared-assets.md#asset-ui-book) |
| [`hero.expression`](Shared-assets.md#asset-hero-expression) | [`hero.pip`](Shared-assets.md#asset-hero-pip) |
| [`hero.contact`](Shared-assets.md#asset-hero-contact) | [`hero.pip`](Shared-assets.md#asset-hero-pip) |
| [`hero.motion`](Shared-assets.md#asset-hero-motion) | [`hero.pip`](Shared-assets.md#asset-hero-pip) |
| [`hero.salute`](Shared-assets.md#asset-hero-salute) | [`hero.pip`](Shared-assets.md#asset-hero-pip) |
| [`hero.greeting`](Skykeep.md#asset-hero-greeting) | [`hero.pip`](Shared-assets.md#asset-hero-pip) |

### Provenance still to settle

The original game work, its new production files and the isolated studies share the project’s local review scope. The signed owner record remains separate. [Type sources](../../assets/source/typography.json) and [bundled notices](../../public/assets/licenses/STARSTEP-Art.txt) travel with the game. [Recovered source record](Evidence/sources.md#r-f16691a0c6807e) covers 20 files including the original and replacement clock, the returned artwork, the journal scene, the raw basin and music masters. [Basin recipe](../../scripts/skykeep/basin.py) is editable. A separate original basin scene is absent from the recovered set.

Keep the inherited favicon and promotional images distinct from the playable courses. The layered originals and full outside-publication provenance of that inherited artwork remain unverified. Keep the earlier studies and geometry contracts unchanged. A model file, export or attribution check cannot stand in for a rights decision.

## Source families and next checks

<a name="kit-courier"></a>
### Pip · `courier`

Brushed coat, striped tail, ribbed knit, stitched leather and morphing face.

**Runtime and editable code** <br>
[production-hero.ts](../../src/game/art/production-hero.ts) · [pip.ts](../../src/game/art/pip.ts) · [courier.ts](../../src/game/art/courier.ts) · [render.ts](../../src/game/render.ts)

**Source material and dependencies** <br>
[atlas.mjs](../../assets/source/hero/atlas.mjs) · [sculpt.mjs](../../assets/source/hero/sculpt.mjs) · [skin.mjs](../../assets/source/hero/skin.mjs) · [animation.mjs](../../assets/source/hero/animation.mjs) · [export.mjs](../../assets/source/hero/export.mjs) · [README.md](../../assets/source/hero/README.md) · [pip-import.json](../../qa/pip-import.json) · [pip-transfer.json](../../qa/pip-transfer.json) · [pip-palette.json](../../docs/preproduction/pip-v0.3/data/pip-palette.json) · [pip-animation-contract.csv](../../docs/preproduction/pip-v0.3/data/pip-animation-contract.csv)

**File bindings** <br>
[pip.glb](../../public/assets/hero/pip.glb)

**Required views** <br>
`ART/PIP-V01` · `ART/PIP-V02` · `ART/PIP-V03` · `ART/PIP-V04` · `ART/PIP-V05` · `ART/PIP-V06` · `ART/PIP-V07`

**Remaining checks**

- Check the silhouette, feet, hands, facial response and interruptions in motion on phone and controller.

<a name="kit-origin"></a>
### Study and fallback · `origin`

Pip craft study for comparison and original simple geometry for fallback.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [pip.ts](../../src/game/art/pip.ts) · [pip-motion.ts](../../src/game/art/pip-motion.ts) · [pip-rig.ts](../../src/game/art/pip-rig.ts)

**Source material and dependencies** <br>
[sculpt.mjs](../../docs/preproduction/specimens/pip-craft/sculpt.mjs) · [atlas.mjs](../../docs/preproduction/specimens/pip-craft/atlas.mjs)

**File bindings** <br>
[pip-craft.glb](../../docs/preproduction/specimens/pip-craft/pip-craft.glb)

**Required views** <br>
`ART/PIP-V01` · `ART/PIP-V02`

**Remaining checks**

- Keep the comparison study. Validate error and loading states separately.

<a name="kit-light"></a>
### Light and shade · `light`

Toon A sRGB bands, directional shade, atmospheric fill and contact wash.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [course-light.ts](../../src/game/art/course-light.ts) · [daylight.ts](../../src/game/art/daylight.ts) · [surface-shading.ts](../../src/game/art/surface-shading.ts) · [spring-light.ts](../../src/game/art/spring-light.ts)

**Source material and dependencies** <br>
[production-material.json](../../docs/preproduction/stage7/production-material.json) · [package-lock.json](../../package-lock.json) · [STARSTEP-Art.txt](../../public/assets/licenses/STARSTEP-Art.txt)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/SK-V01` · `ART/MR-V01` · `ART/PIP-V07` · `ART/RI-V05` · `ART/EM-V05` · `ART/FN-V01`

**Remaining checks**

- Match the edge and character values in grayscale on the lowest supported device preset.

<a name="kit-distance"></a>
### Horizon · `distance`

Distant relief, backdrop, cloud floor and sky drift.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [skyline.ts](../../src/game/art/skyline.ts) · [horizon.ts](../../src/game/art/horizon.ts) · [forge-finish.ts](../../src/game/art/forge-finish.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/SK-V01` · `ART/MR-V03` · `ART/RI-V01` · `ART/RI-V02` · `ART/RI-V05` · `ART/EM-V01` · `ART/FN-V01`

**Remaining checks**

- Check the horizon at movement speed with scenery reduced and the camera facing back.

<a name="kit-contact"></a>
### Contact · `contact`

Ground shadow, projected ring, airborne guide and brake zone.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [landing-cue.ts](../../src/game/landing-cue.ts) · [view-clip.ts](../../src/game/view-clip.ts) · [camera-cover.ts](../../src/game/camera-cover.ts) · [timber-guide.ts](../../src/game/art/timber-guide.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/MR-V02` · `ART/MR-V08` · `ART/PIP-V04` · `ART/RI-V02`

**Remaining checks**

- Check takeoff, the last six airborne ticks, first supported frame and a missed landing.

<a name="kit-quality"></a>
### Graphics settings · `quality`

Presets, pixel ratio, geometry and optional scenery switches.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [graphics.ts](../../src/game/graphics.ts) · [graphics-store.ts](../../src/game/graphics-store.ts) · [scenery.ts](../../src/game/scenery.ts) · [course-illustration.ts](../../src/game/art/course-illustration.ts) · [graphics.tsx](../../src/components/game/graphics.tsx) · [graphics.css](../../src/components/game/graphics.css)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/SK-V06` · `ART/MR-V07` · `ART/PIP-V06` · `ART/PIP-V07` · `ART/RI-V05` · `ART/EM-V05` · `ART/FN-V03`

**Remaining checks**

- Compare Balanced and Performance on both phones. Record the effective tier, frame budget and battery conditions.

<a name="kit-brushes"></a>
### Paint inputs · `brushes`

Decoded seed paintings with per-world recipe fallback.

**Runtime and editable code** <br>
[terrain.ts](../../src/game/art/terrain.ts) · [terrain-paint.ts](../../src/game/art/terrain-paint.ts) · [surface-shading.ts](../../src/game/art/surface-shading.ts) · [brushes.ts](../../src/game/art/brushes.ts)

**Source material and dependencies** <br>
[README.md](../../assets/source/tiles/README.md) · [export.mjs](../../assets/source/tiles/export.mjs) · [landscape.mjs](../../docs/preproduction/specimens/moss-study/landscape.mjs) · [materials.mjs](../../docs/preproduction/specimens/meadow-pass/materials.mjs) · [atlas.mjs](../../docs/preproduction/specimens/moss-study/atlas.mjs)

**File bindings** <br>
[brush-limestone.webp](../../src/game/art/assets/brush-limestone.webp) · [brush-bank.webp](../../src/game/art/assets/brush-bank.webp) · [brush-timber.webp](../../src/game/art/assets/brush-timber.webp) · [brush-orchard.webp](../../src/game/art/assets/brush-orchard.webp) · [brush-sod.webp](../../src/game/art/assets/brush-sod.webp) · [brush-grain.webp](../../src/game/art/assets/brush-grain.webp)

**Required views** <br>
`ART/SK-V01` · `ART/MR-V01` · `ART/MR-V08` · `ART/PIP-V07`

**Remaining checks**

- Check cold first input, late decoding and scene switches on the same hardware.

<a name="kit-wind"></a>
### Environmental motion · `wind`

Wind strength, anchored fronds, grass and cloth.

**Runtime and editable code** <br>
[wind.ts](../../src/game/art/wind.ts) · [court-banner.ts](../../src/game/art/court-banner.ts) · [crown-finish.ts](../../src/game/art/crown-finish.ts) · [orchard.ts](../../src/game/art/orchard.ts) · [scenery.ts](../../src/game/scenery.ts) · [presentation.ts](../../src/game/presentation.ts) · [render.ts](../../src/game/render.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/SK-V04` · `ART/MR-V01` · `ART/MR-V04` · `ART/FN-V01`

**Remaining checks**

- Confirm a quiet still pose with wind off and motion reduced.

<a name="kit-absent"></a>
### Deferred and removed orders · `absent`

No separate runtime instance or collision.

No active runtime placement.

**Source material and dependencies** <br>
[asset-inventory.json](../../docs/preproduction/stage7/asset-inventory.json)

Generated in code or shared from an existing family.

Outside the live shot list.

**Remaining checks**

- Keep the removed order in history. The existing deck paint is a separate binding.
- Preserve the signed omission. No separate production work is authorized for this prop.

<a name="kit-garden"></a>
### Title garden · `garden`

Portrait meadow, sewn pennants, wildflowers, floating masonry and painted clouds.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [title-garden.ts](../../src/game/art/title-garden.ts) · [inlay.ts](../../src/game/art/inlay.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/PIP-V02` · `ART/PIP-V06` · `ART/PIP-V07`

**Remaining checks**

- Check title timing, first impression, portrait and motion reduction.

<a name="kit-keep"></a>
### Courtyard construction · `keep`

Sunlit grass, cream limestone, architectural trim and enamel.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [skykeep.ts](../../src/game/art/skykeep.ts) · [skykeep-paint.ts](../../src/game/art/skykeep-paint.ts) · [skykeep-garden.ts](../../src/game/art/skykeep-garden.ts) · [terrain.ts](../../src/game/art/terrain.ts) · [terrain-paint.ts](../../src/game/art/terrain-paint.ts) · [surface-shading.ts](../../src/game/art/surface-shading.ts) · [skykeep-opening.ts](../../src/game/art/skykeep-opening.ts) · [skykeep-paving.ts](../../src/game/art/skykeep-paving.ts) · [prepare-scene.ts](../../src/game/art/prepare-scene.ts) · [inlay.ts](../../src/game/art/inlay.ts) · [skykeep-finish.ts](../../src/game/art/skykeep-finish.ts) · [court-trim.ts](../../src/game/art/court-trim.ts) · [climb-lattice.ts](../../src/game/art/climb-lattice.ts)

**Source material and dependencies** <br>
[greensward.png](../../docs/preproduction/skykeep-opening/greensward.png) · [stonework.png](../../docs/preproduction/skykeep-opening/stonework.png) · [prompts.json](../../docs/preproduction/skykeep-opening/prompts.json) · [README.md](../../docs/preproduction/skykeep-opening/README.md) · [textures.mjs](../../scripts/skykeep/textures.mjs) · [landscape.mjs](../../docs/preproduction/specimens/moss-study/landscape.mjs) · [materials.mjs](../../docs/preproduction/specimens/meadow-pass/materials.mjs) · [atlas.mjs](../../docs/preproduction/specimens/moss-study/atlas.mjs)

**File bindings** <br>
[stonework.webp](../../src/game/art/assets/stonework.webp) · [greensward.webp](../../src/game/art/assets/greensward.webp) · [brush-limestone.webp](../../src/game/art/assets/brush-limestone.webp)

**Required views** <br>
`ART/SK-V01` · `ART/SK-V02` · `ART/SK-V03` · `ART/SK-V06` · `ART/SK-V07a` · `ART/SK-V07b`

**Remaining checks**

- Read the face from the route, then reverse the camera and check contact on the true edge.

<a name="kit-doors"></a>
### Gate faces · `doors`

Closed destination reliefs, pictographs, paired embroidery, signs and locks.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [skykeep.ts](../../src/game/art/skykeep.ts) · [skykeep-paint.ts](../../src/game/art/skykeep-paint.ts) · [skykeep-garden.ts](../../src/game/art/skykeep-garden.ts) · [course-rules.ts](../../src/game/course-rules.ts) · [progression.ts](../../src/game/progression.ts) · [keep-m3.ts](../../src/game/content/keep-m3.ts) · [court-banner.ts](../../src/game/art/court-banner.ts) · [skykeep-finish.ts](../../src/game/art/skykeep-finish.ts) · [inlay.ts](../../src/game/art/inlay.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/SK-V01` · `ART/SK-V04` · `ART/SK-V06`

**Remaining checks**

- Read name, lock, count and named prerequisite without hue from the approach and after returning.

<a name="kit-spring"></a>
### Fountain · `spring`

Enamel, inset water, four low jets, garden foliage and reflections.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [skykeep-opening.ts](../../src/game/art/skykeep-opening.ts) · [skykeep-paving.ts](../../src/game/art/skykeep-paving.ts) · [prepare-scene.ts](../../src/game/art/prepare-scene.ts) · [skykeep.ts](../../src/game/art/skykeep.ts) · [skykeep-spring.ts](../../src/game/art/skykeep-spring.ts) · [skykeep-garden.ts](../../src/game/art/skykeep-garden.ts) · [courtyard-blooms.ts](../../src/game/art/courtyard-blooms.ts) · [spring-fans.ts](../../src/game/art/spring-fans.ts) · [spring-light.ts](../../src/game/art/spring-light.ts)

**Source material and dependencies** <br>
[basin.py](../../scripts/skykeep/basin.py) · [pack.mjs](../../scripts/skykeep/pack.mjs) · [STARSTEP-Art.txt](../../public/assets/licenses/STARSTEP-Art.txt)

**File bindings** <br>
[basin.glb](../../src/game/art/assets/basin.glb)

**Required views** <br>
`ART/SK-V01` · `ART/SK-V04` · `ART/SK-V06` · `ART/SK-V07b`

**Remaining checks**

- Compare the jump and bypass at phone size with the full fountain top and HUD visible.

<a name="kit-restoration"></a>
### Restored world · `restoration`

Matte, pending and brass states. Confirmed finale relief.

**Runtime and editable code** <br>
[restoration.ts](../../src/game/restoration.ts) · [course-rules.ts](../../src/game/course-rules.ts) · [victory.ts](../../src/game/victory.ts) · [save-v2.ts](../../src/game/save-v2.ts) · [m3-persistence.ts](../../src/game/m3-persistence.ts) · [court-trim.ts](../../src/game/art/court-trim.ts) · [courtyard-blooms.ts](../../src/game/art/courtyard-blooms.ts) · [skykeep.ts](../../src/game/art/skykeep.ts) · [skykeep-paint.ts](../../src/game/art/skykeep-paint.ts) · [skykeep-garden.ts](../../src/game/art/skykeep-garden.ts) · [restored-sky.ts](../../src/game/art/restored-sky.ts) · [court-banner.ts](../../src/game/art/court-banner.ts) · [skykeep-finish.ts](../../src/game/art/skykeep-finish.ts) · [render.ts](../../src/game/render.ts)

**Source material and dependencies** <br>
[crown.py](../../scripts/skykeep/crown.py) · [sunwing.py](../../scripts/skykeep/sunwing.py) · [restoration.py](../../scripts/skykeep/restoration.py) · [pack.mjs](../../scripts/skykeep/pack.mjs)

**File bindings** <br>
[restored-sky.glb](../../src/game/art/assets/restored-sky.glb)

**Required views** <br>
`ART/SK-V05` · `ART/FN-V02` · `ART/FN-V03`

**Remaining checks**

- Check confirmation thresholds and whether retries grow the right beds once.
- Compare the 6, 11 and 16 saved thresholds and complete frame.
- Inspect out-of-order saves and the handoff to the diadem after a saved finale.
- Judge lit and pending marks without hue, especially with portrait overlays and one hand on the stick.
- On real phones, identify each seal state at the same pose. Check readable gaps around the warning, crown and gate.
- Verify the fallback handoff on both phones. Check the upper edge and the sky overhead.

<a name="kit-carpentry"></a>
### Posts and crates · `carpentry`

Wood grain, timber cuts and marker details.

**Runtime and editable code** <br>
[terrain.ts](../../src/game/art/terrain.ts) · [terrain-paint.ts](../../src/game/art/terrain-paint.ts) · [surface-shading.ts](../../src/game/art/surface-shading.ts) · [skykeep.ts](../../src/game/art/skykeep.ts) · [terraces.ts](../../src/game/art/terraces.ts) · [render.ts](../../src/game/render.ts)

**Source material and dependencies** <br>
[landscape.mjs](../../docs/preproduction/specimens/moss-study/landscape.mjs) · [materials.mjs](../../docs/preproduction/specimens/meadow-pass/materials.mjs) · [atlas.mjs](../../docs/preproduction/specimens/moss-study/atlas.mjs)

**File bindings** <br>
[brush-timber.webp](../../src/game/art/assets/brush-timber.webp) · [brush-grain.webp](../../src/game/art/assets/brush-grain.webp)

**Required views** <br>
`ART/SK-V02` · `ART/SK-V03` · `ART/MR-V08`

**Remaining checks**

- Inspect the top edge and stepping surface at chase distance.

<a name="kit-grass"></a>
### Ground · `grass`

Sod, sand, cut roots, dark earth and greensward.

**Runtime and editable code** <br>
[terrain.ts](../../src/game/art/terrain.ts) · [terrain-paint.ts](../../src/game/art/terrain-paint.ts) · [surface-shading.ts](../../src/game/art/surface-shading.ts) · [terraces.ts](../../src/game/art/terraces.ts) · [timber-guide.ts](../../src/game/art/timber-guide.ts) · [skykeep-opening.ts](../../src/game/art/skykeep-opening.ts) · [skykeep-paving.ts](../../src/game/art/skykeep-paving.ts) · [prepare-scene.ts](../../src/game/art/prepare-scene.ts) · [wildflowers.ts](../../src/game/art/wildflowers.ts) · [orchard.ts](../../src/game/art/orchard.ts)

**Source material and dependencies** <br>
[landscape.mjs](../../docs/preproduction/specimens/moss-study/landscape.mjs) · [materials.mjs](../../docs/preproduction/specimens/meadow-pass/materials.mjs) · [atlas.mjs](../../docs/preproduction/specimens/moss-study/atlas.mjs) · [greensward.png](../../docs/preproduction/skykeep-opening/greensward.png) · [prompts.json](../../docs/preproduction/skykeep-opening/prompts.json) · [textures.mjs](../../scripts/skykeep/textures.mjs)

**File bindings** <br>
[greensward.webp](../../src/game/art/assets/greensward.webp) · [brush-bank.webp](../../src/game/art/assets/brush-bank.webp) · [brush-sod.webp](../../src/game/art/assets/brush-sod.webp)

**Required views** <br>
`ART/SK-V01` · `ART/MR-V01` · `ART/MR-V02` · `ART/MR-V04` · `ART/MR-V05` · `ART/MR-V08`

**Remaining checks**

- Compare against R2 through takeoff, touchdown and the reverse view.
- Read the sand separately from grass on both sides of the hedge.

<a name="kit-wood"></a>
### Timber · `wood`

Timber planks, supports, landing stops and brass fasteners.

**Runtime and editable code** <br>
[terrain.ts](../../src/game/art/terrain.ts) · [terrain-paint.ts](../../src/game/art/terrain-paint.ts) · [surface-shading.ts](../../src/game/art/surface-shading.ts) · [terraces.ts](../../src/game/art/terraces.ts) · [timber-guide.ts](../../src/game/art/timber-guide.ts) · [orchard.ts](../../src/game/art/orchard.ts) · [inlay.ts](../../src/game/art/inlay.ts)

**Source material and dependencies** <br>
[landscape.mjs](../../docs/preproduction/specimens/moss-study/landscape.mjs) · [materials.mjs](../../docs/preproduction/specimens/meadow-pass/materials.mjs) · [atlas.mjs](../../docs/preproduction/specimens/moss-study/atlas.mjs)

**File bindings** <br>
[brush-timber.webp](../../src/game/art/assets/brush-timber.webp) · [brush-grain.webp](../../src/game/art/assets/brush-grain.webp)

**Required views** <br>
`ART/MR-V03` · `ART/MR-V04` · `ART/MR-V08`

**Remaining checks**

- Check the true edge at speed and the brake, miss and catch on Timber Trail.

<a name="kit-orchard"></a>
### Orchard · `orchard`

Rooted orchard relief, clipped hedge, leaves and flower motion.

**Runtime and editable code** <br>
[terrain.ts](../../src/game/art/terrain.ts) · [terrain-paint.ts](../../src/game/art/terrain-paint.ts) · [surface-shading.ts](../../src/game/art/surface-shading.ts) · [terraces.ts](../../src/game/art/terraces.ts) · [timber-guide.ts](../../src/game/art/timber-guide.ts) · [orchard.ts](../../src/game/art/orchard.ts) · [wildflowers.ts](../../src/game/art/wildflowers.ts) · [wind.ts](../../src/game/art/wind.ts)

**Source material and dependencies** <br>
[carvings.mjs](../../docs/preproduction/specimens/moss-study/carvings.mjs) · [atlas.mjs](../../docs/preproduction/specimens/moss-study/atlas.mjs)

**File bindings** <br>
[brush-orchard.webp](../../src/game/art/assets/brush-orchard.webp)

**Required views** <br>
`ART/MR-V01` · `ART/MR-V03` · `ART/MR-V04` · `ART/MR-V08`

**Remaining checks**

- Check the roots, hidden route and return shelf at running speed in both cameras.
- The supported M03 base passes geometry. Review the canopy and moving approach.

<a name="kit-markers"></a>
### Markers · `markers`

Sequential checkpoint plates, altar setting and home engraving.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [inlay.ts](../../src/game/art/inlay.ts) · [waymarks.ts](../../src/game/art/waymarks.ts) · [collectibles.ts](../../src/game/art/collectibles.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/MR-V05` · `ART/MR-V06` · `ART/RI-V04` · `ART/EM-V04` · `ART/FN-V01` · `ART/FN-V02`

**Remaining checks**

- Read the destination, rank or requirement without relying on motion or color.

<a name="kit-prizes"></a>
### Collectibles · `prizes`

Chased gold disk, cut red gem, crest and highlights.

**Runtime and editable code** <br>
[render.ts](../../src/game/render.ts) · [inlay.ts](../../src/game/art/inlay.ts) · [collectibles.ts](../../src/game/art/collectibles.ts) · [medallions.ts](../../src/game/art/medallions.ts) · [glints.ts](../../src/game/art/glints.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/MR-V01` · `ART/MR-V03` · `ART/MR-V05` · `ART/RI-V04` · `ART/EM-V03` · `ART/FN-V01`

**Remaining checks**

- Compare collectible silhouettes at distance in grayscale and on contact.

<a name="kit-creatures"></a>
### Moss critters · `creatures`

Moss body, leaves, eyes and feet.

**Runtime and editable code** <br>
[wildlife.ts](../../src/game/art/wildlife.ts) · [medallions.ts](../../src/game/art/medallions.ts) · [terrain.ts](../../src/game/art/terrain.ts) · [render.ts](../../src/game/render.ts)

**Source material and dependencies** <br>
[carvings.mjs](../../docs/preproduction/specimens/moss-study/carvings.mjs) · [atlas.mjs](../../docs/preproduction/specimens/moss-study/atlas.mjs)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/MR-V01` · `ART/MR-V02` · `ART/PIP-V05`

**Remaining checks**

- Check enemy detection, stomp and recovery near the first terrace.

<a name="kit-feedback"></a>
### Effects · `feedback`

Impact, streak, stomp, checkpoint and pickup marks.

**Runtime and editable code** <br>
[tracks.ts](../../src/game/art/tracks.ts) · [surface-bursts.ts](../../src/game/art/surface-bursts.ts) · [accents.ts](../../src/game/art/accents.ts) · [glints.ts](../../src/game/art/glints.ts) · [courier.ts](../../src/game/art/courier.ts) · [render.ts](../../src/game/render.ts) · [presentation.ts](../../src/game/presentation.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/MR-V02` · `ART/MR-V05` · `ART/MR-V06` · `ART/MR-V08` · `ART/PIP-V03` · `ART/PIP-V05` · `ART/RI-V02` · `ART/EM-V04` · `ART/FN-V02`

**Remaining checks**

- Inspect trigger, interruption and removal with reduced motion and minimum quality.

<a name="kit-isles"></a>
### Ring islands · `isles`

Cloudstone tiles, slate courses, polished brass and vapor.

**Runtime and editable code** <br>
[course-illustration.ts](../../src/game/art/course-illustration.ts) · [ring.ts](../../src/game/art/ring.ts) · [isle-finish.ts](../../src/game/art/isle-finish.ts) · [quarry.ts](../../src/game/art/quarry.ts) · [inlay.ts](../../src/game/art/inlay.ts) · [render.ts](../../src/game/render.ts) · [ring.ts](../../src/game/content/ring.ts) · [wind.ts](../../src/game/art/wind.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/RI-V01` · `ART/RI-V02` · `ART/RI-V03` · `ART/RI-V04` · `ART/RI-V05`

**Remaining checks**

- Check depth through both travel limits, the cycle wrap and a missed crossing.
- Check discovery from the left, return direction and depth in grayscale.
- Check two jumps and braking on 11. Keep the apparent lip inside the landing surface.
- Keep the checkpoint distinct from the red return post at player height.

<a name="kit-forge"></a>
### Forge · `forge`

Basalt, warm treads, kiln borders and chased vault.

**Runtime and editable code** <br>
[course-illustration.ts](../../src/game/art/course-illustration.ts) · [ember.ts](../../src/game/art/ember.ts) · [forge-finish.ts](../../src/game/art/forge-finish.ts) · [quarry.ts](../../src/game/art/quarry.ts) · [inlay.ts](../../src/game/art/inlay.ts) · [render.ts](../../src/game/render.ts) · [ember.ts](../../src/game/content/ember.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/EM-V01` · `ART/EM-V02` · `ART/EM-V03` · `ART/EM-V04` · `ART/EM-V05`

**Remaining checks**

- Check the alcove entrance and safe reverse route with heat off.
- Read the next safe lip through the turns and both shaft exits in grayscale.

<a name="kit-lava"></a>
### Heat · `lava`

Anchored emissive channels and optional refracted air.

**Runtime and editable code** <br>
[ember.ts](../../src/game/art/ember.ts) · [forge-finish.ts](../../src/game/art/forge-finish.ts) · [heat.ts](../../src/game/art/heat.ts) · [render.ts](../../src/game/render.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/EM-V01` · `ART/EM-V04` · `ART/EM-V05`

**Remaining checks**

- Match visible seams to the hazard in still and moving views, including a failed landing.

<a name="kit-crown"></a>
### Crown · `crown`

Cut stone, amber enamel, Sunwing clock, textile and clockwork.

**Runtime and editable code** <br>
[course-illustration.ts](../../src/game/art/course-illustration.ts) · [crown.ts](../../src/game/art/crown.ts) · [crown-finish.ts](../../src/game/art/crown-finish.ts) · [crown-paint.ts](../../src/game/art/crown-paint.ts) · [inlay.ts](../../src/game/art/inlay.ts) · [render.ts](../../src/game/render.ts) · [crown.ts](../../src/game/content/crown.ts)

**Source material and dependencies** <br>
[crown.py](../../scripts/skykeep/crown.py) · [sunwing.py](../../scripts/skykeep/sunwing.py) · [pack.mjs](../../scripts/skykeep/pack.mjs)

**File bindings** <br>
[crown-sunwing.glb](../../src/game/art/assets/crown-sunwing.glb)

**Required views** <br>
`ART/FN-V01` · `ART/FN-V02` · `ART/FN-V03`

**Remaining checks**

- Check anchored seams, stillness and the far belfry silhouettes at Performance.
- Check the dim face with a denied finale and its lit state after durable readback.
- Trace both shuttle reversals, the shaft exits, summit and reduced-motion return.

<a name="kit-oldcrown"></a>
### Crown archive · `oldCrown`

Original tower study superseded by the Sunwing clock.

No active runtime placement.

**Source material and dependencies** <br>
[crown.py](../../scripts/skykeep/crown.py) · [pack.mjs](../../scripts/skykeep/pack.mjs)

**File bindings** <br>
[crown.glb](../../src/game/art/assets/crown.glb)

Outside the live shot list.

**Remaining checks**

- Keep as historical source. Exclude from transfer and production comparisons.

<a name="kit-front"></a>
### Title · `front`

Sunwing, outlined wordmark and action hierarchy.

**Runtime and editable code** <br>
[game-menu.tsx](../../src/components/game/game-menu.tsx) · [menu-action.tsx](../../src/components/game/menu-action.tsx) · [insignia.tsx](../../src/components/game/insignia.tsx) · [production.css](../../src/components/game/production.css) · [styles.css](../../src/styles.css)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/PIP-V02` · `ART/PIP-V06` · `ART/PIP-V07`

**Remaining checks**

- Review the title with a new player, portrait and landscape, and record the first action.

<a name="kit-interface"></a>
### HUD and menus · `interface`

Accessible ink, symbols, outline, focus and HUD hierarchy.

**Runtime and editable code** <br>
[hud.tsx](../../src/components/game/hud.tsx) · [skykeep-hud.css](../../src/components/game/skykeep-hud.css) · [game-menu.tsx](../../src/components/game/game-menu.tsx) · [dialog-menu.ts](../../src/components/game/dialog-menu.ts) · [panels.tsx](../../src/components/game/panels.tsx) · [menu-action.tsx](../../src/components/game/menu-action.tsx) · [compare-panel.tsx](../../src/components/game/compare-panel.tsx) · [comparison.css](../../src/components/game/comparison.css) · [insignia.tsx](../../src/components/game/insignia.tsx) · [production.css](../../src/components/game/production.css) · [game-overlay.tsx](../../src/components/game-overlay.tsx) · [styles.css](../../src/styles.css)

**Source material and dependencies** <br>
[package-lock.json](../../package-lock.json) · [STARSTEP-Art.txt](../../public/assets/licenses/STARSTEP-Art.txt)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/SK-V06` · `ART/MR-V07` · `ART/PIP-V05` · `ART/PIP-V06` · `ART/FN-V03`

**Remaining checks**

- Read text and focus at 360 px wide, both orientations, muted and with assistive settings.

<a name="kit-type"></a>
### Typography · `type`

Baloo 2 and Outfit, same Latin type and weights.

**Runtime and editable code** <br>
[__root.tsx](../../src/routes/__root.tsx) · [styles.css](../../src/styles.css) · [typography.css](../../src/components/game/typography.css)

**Source material and dependencies** <br>
[typography.json](../../assets/source/typography.json) · [STARSTEP-Art.txt](../../public/assets/licenses/STARSTEP-Art.txt)

**File bindings** <br>
[baloo-2-latin-wght-normal.woff2](../../src/components/game/type/baloo-2-latin-wght-normal.woff2) · [outfit-latin-wght-normal.woff2](../../src/components/game/type/outfit-latin-wght-normal.woff2)

**Required views** <br>
`ART/SK-V06` · `ART/MR-V07` · `ART/PIP-V06` · `ART/FN-V03`

**Remaining checks**

- Check fallback, minimum readable size, loading and line wrapping on both phone engines.

<a name="kit-controls"></a>
### Controls · `controls`

Sewn action rims, directional gesture feedback and readable labels.

**Runtime and editable code** <br>
[touch-layer.css](../../src/components/game/touch-layer.css) · [touch-layer.tsx](../../src/components/game/touch-layer.tsx) · [touch-icon.tsx](../../src/components/game/touch-icon.tsx) · [camera-views.tsx](../../src/components/game/camera-views.tsx) · [camera-views.css](../../src/components/game/camera-views.css) · [input.ts](../../src/game/input.ts) · [touch-moves.ts](../../src/game/touch-moves.ts) · [camera-control.ts](../../src/game/camera-control.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/SK-V06` · `ART/SK-V07a` · `ART/SK-V07b` · `ART/MR-V07` · `ART/PIP-V06`

**Remaining checks**

- Verify two thumbs, simultaneous camera actions, reach, focus and controller prompts on real hardware.

<a name="kit-book"></a>
### Journal · `book`

Miniature scene strip, journal stamps and save state.

**Runtime and editable code** <br>
[campaign-journal.tsx](../../src/components/game/campaign-journal.tsx) · [campaign-journal.css](../../src/components/game/campaign-journal.css) · [insignia.tsx](../../src/components/game/insignia.tsx) · [production.css](../../src/components/game/production.css) · [journal.ts](../../src/game/journal.ts) · [hud-model.ts](../../src/game/hud-model.ts)

**Source material and dependencies** <br>
[crown.py](../../scripts/skykeep/crown.py) · [sunwing.py](../../scripts/skykeep/sunwing.py) · [journal.py](../../scripts/skykeep/journal.py)

**File bindings** <br>
[course-journal.webp](../../src/game/art/assets/course-journal.webp)

**Required views** <br>
`ART/SK-V05` · `ART/MR-V05` · `ART/PIP-V05` · `ART/FN-V02` · `ART/FN-V03`

**Remaining checks**

- Read goals, per-crest states and next objective in a fresh and returning session.

<a name="kit-reward"></a>
### Crest card · `reward`

Earned card, pending and saved legends.

**Runtime and editable code** <br>
[rewards.tsx](../../src/components/game/rewards.tsx) · [insignia.tsx](../../src/components/game/insignia.tsx) · [production.css](../../src/components/game/production.css) · [hud-model.ts](../../src/game/hud-model.ts) · [save-events.ts](../../src/game/save-events.ts) · [save-v2.ts](../../src/game/save-v2.ts)

Generated in code or shared from an existing family.

**Required views** <br>
`ART/SK-V05` · `ART/MR-V05` · `ART/MR-V08` · `ART/PIP-V05` · `ART/FN-V02`

**Remaining checks**

- Identify saved, pending and unsafe departure states, then retry and reopen.

<a name="kit-ending"></a>
### Victory and credits · `ending`

Sunwing medal, complete and pending states, credits.

**Runtime and editable code** <br>
[victory.tsx](../../src/components/game/victory.tsx) · [victory.css](../../src/components/game/victory.css) · [insignia.tsx](../../src/components/game/insignia.tsx) · [production.css](../../src/components/game/production.css) · [victory.ts](../../src/game/victory.ts) · [credits.ts](../../src/game/content/credits.ts) · [hud-model.ts](../../src/game/hud-model.ts) · [save-events.ts](../../src/game/save-events.ts)

**Source material and dependencies** <br>
[crown.py](../../scripts/skykeep/crown.py) · [sunwing.py](../../scripts/skykeep/sunwing.py) · [restoration.py](../../scripts/skykeep/restoration.py)

**File bindings** <br>
[sunwing-medal.webp](../../src/game/art/assets/sunwing-medal.webp)

**Required views** <br>
`ART/FN-V02` · `ART/FN-V03`

**Remaining checks**

- Test recognition of restored and complete states in hand, plus both credits pages and skip with a physical controller.

<a name="kit-music"></a>
### Score · `music`

Original looping scores and proximity mix.

**Runtime and editable code** <br>
[audio.ts](../../src/game/audio.ts) · [music.ts](../../src/game/music.ts) · [sound-mix.ts](../../src/game/sound-mix.ts) · [soundscape.ts](../../src/game/soundscape.ts)

**Source material and dependencies** <br>
[README.md](../../scripts/audio/README.md) · [score.mjs](../../scripts/audio/score.mjs)

**File bindings** <br>
[skykeep.mp3](../../src/game/music/skykeep.mp3) · [meadow.mp3](../../src/game/music/meadow.mp3)

**Required views** <br>
`ART/SK-V01` · `ART/MR-V01` · `ART/PIP-V07`

**Remaining checks**

- Check loops, focus recovery, mute, and interruption on both phone engines.

<a name="kit-sound"></a>
### Sound · `sound`

Boot and fountain bank, synthesized effects and ambience.

**Runtime and editable code** <br>
[audio.ts](../../src/game/audio.ts) · [music.ts](../../src/game/music.ts) · [sound-mix.ts](../../src/game/sound-mix.ts) · [soundscape.ts](../../src/game/soundscape.ts) · [cues.ts](../../src/game/cues.ts) · [foley.ts](../../src/game/foley.ts)

**Source material and dependencies** <br>
[README.md](../../scripts/audio/README.md) · [foley.mjs](../../scripts/audio/foley.mjs)

**File bindings** <br>
[foley.mp3](../../src/game/music/foley.mp3)

**Required views** <br>
`ART/PIP-V03` · `ART/PIP-V05` · `ART/PIP-V07` · `ART/EM-V04` · `ART/RI-V04` · `ART/FN-V03`

**Remaining checks**

- Listen through contact, failure, focus loss and resume. Verify the same cues with audio off.

<a name="kit-shell"></a>
### Application art · `shell`

Existing app icon, preview image and banner.

**Runtime and editable code** <br>
[__root.tsx](../../src/routes/__root.tsx) · [site.json](../../src/lib/og/site.json) · [STARSTEP-Art.txt](../../public/assets/licenses/STARSTEP-Art.txt)

**File bindings** <br>
[favicon.svg](../../public/favicon.svg) · [og.jpg](../../public/og.jpg) · [x-banner.jpg](../../public/x-banner.jpg)

Outside the live shot list.

**Remaining checks**

- Keep licenses and installed branding separate from visual sign-off.
- Keep separately from course art. Record missing editable origins before any later publication decision.

<a name="production-proposals"></a>
## Proposed production work

**Priority 5.2 and 5.3 · Design recommendations for M3.** The comparison baseline is source `dd75404`, browser output `d5d4474fa397`. The [implementation register](Records/dd75404-d5d4474f/Production-inventory.json), evidence and owner decisions retain their original meanings. The directions below carry no new production order, test result, verification status or acceptance. Each link identifies an existing part or source family. Proposed additions have no production ID yet.

[Skykeep](Skykeep.md#production-proposals) · [Meadow Rise](Meadow-Rise.md#production-proposals) · [Ring Isles](Ring-Isles.md#production-proposals) · [Ember Stair](Ember-Stair.md#production-proposals) · [Crown of Skykeep](Crown-of-Skykeep.md#production-proposals)

| Proposed action | How to apply it |
| --- | --- |
| **Retain** | Protect an existing asset or behavior in the next comparison. Its open checks still apply. |
| **Refine** | Improve the current treatment while keeping its role, placement and gameplay behavior. |
| **Replace** | Compare a named visual component with an alternative. Preserve its source, previous appearance and functional boundaries. |
| **Create** | Explore an additional treatment or kit. First check the existing sources for anything reusable. |

**Visual priority.** In the illustrated miniature world, lead with Pip and the next safe landing. Follow with hazards and usable faces, route direction, rewards, architectural landmarks, nearby detail and distant scenery. Reduce contrast, saturation and fine texture toward the horizon. Test the order at normal play size with the HUD and thumbs visible.

### Character and shared gameplay art

| Existing asset | Current M3 treatment | Proposed action and comparison |
| --- | --- | --- |
| [Pip](#asset-hero-pip) | Production export with one atlas, 27 joints and 18 clips. | **Retain** the proportions, cupped ears, muzzle, terracotta cap, scarf, coat, tail bands, boots, skeleton and movement capsule. Keep the [348,208-byte export](Inventory-crosswalk.md#pip) within its 350,000-byte limit. |
| [Material and expression](#asset-hero-expression) | Two skinned surfaces share the atlas. | **Refine** painted fur direction, ribbing, seams, compass clasp and sole contrast in the existing atlas. Compare blink variation, gaze, anticipation and recovery at 48, 72 and 96 px character height. |
| [Motion and contact](#asset-hero-contact) | The existing rig follows simulation action time, including grip and mantle. | **Refine** scarf and tail follow-through, transition interruptions, paw placement and sole contact. Check slide, kick, catch, landing, hurt and salute without changing action time or root movement. |
| [Moss critter](Meadow-Rise.md#asset-actor-moss-critter) | Animated patrol with a sprig and still pose. | **Refine** eye and bib contrast, foot plants, turn anticipation and the difference between a stomp and a hit. Keep ambient animals distinct from enemies. |
| [Gold](#asset-pickup-coin), [reds](#asset-pickup-coin-red) and [crests](#asset-pickup-crest) | Stamped gold, cut red diamonds and four-point crests. | **Retain** the three silhouettes. **Refine** rim, rotation, face light and glint duration against sky, foliage and lava. Keep every trigger, center and radius. |
| [Reds altars](#asset-marker-red-altar) | Eight sockets share a common system. | **Refine** empty and filled shapes. Use orchard wood, a celestial dial or dark iron around the sockets while preserving local post heights and reward anchors. |
| [Checkpoints](#asset-marker-checkpoint) and [home](#asset-marker-return) | Ranked plates and a compass with a home emblem. | **Refine** inactive, active and recovery appearances. Keep rank visible after the burst and a common house silhouette inside each course’s trim. |
| [Practice](#asset-marker-practice), [stripes](#asset-marker-stripe) and [halos](#asset-marker-halo) | Existing symbols identify different actions and targets. | **Retain** shape, location and size. Keep a single long-jump mark distinct from dashes and alternating wall marks. Keep static targets distinct from the projected boot position. |
| [Landing support](#asset-renderer-contact) | A projected ring and contact shadow track the live support. | **Refine** contrast on pale stone, grass, timber and moving decks. Use the same support point. Keep the cue through low quality and reduced motion. |
| [Destination faces](Skykeep.md#asset-skykeep-gate-face) | Each gate has its own art and live eligibility. | **Create** a shared recessed face treatment for the proposed close-view replacement. Coordinate the four gate symbols with their journal tiles. Preserve text, locks and prompts. |

<a name="production-kits"></a>
### Reusable materials and scenery

| Source family | Existing basis | Proposed work |
| --- | --- | --- |
| [Light and stone](#kit-light) | Toon A, directional key, hemisphere fill, fog and snapped shadows. | **Retain** Toon A and each area's palette. **Refine** warm limestone with broad painted faces, joint shade and soft edge highlights. Keep cut stone distinct from Ember’s dark fractured basalt and Ring’s cool chalky cloudstone. |
| [Turf and soil](#kit-grass) | Fitted terrain paintings and cut faces. | **Refine** broad green masses over continuous soil with embedded stones and roots below the lip. Use [Meadow R2](Evidence/captures.md#r-ac2bfed614a6d0) as the finish reference. |
| [Timber](#kit-wood) | Deck paint, end grain, side braces, bindings and pins already fit the supports. | **Create** reusable underside variations from those components. Recess beams and cross-bracing beneath simple tops. Use darker structural sides, discreet fasteners and consistent grain in Meadow and Crown. Preserve the moving transform in Crown. |
| [Metal and carpentry](#kit-carpentry) | Existing stone trim, posts, crates and metal details. | **Refine** painted fasteners, dark engraved grooves and restrained brass highlights. Reserve the brightest gold for significant awards and ceremony. |
| [Foliage](#kit-orchard) and [wind](#kit-wind) | Shared tree variants, shrubs, wind and cloth motion. | **Refine** leaf groups, light-facing tips and fabric folds. **Create** canopy and fruit variants on supported trees. Plant stems and stitched hems should stay attached in motion. |
| [Spring](#kit-spring), [lava](#kit-lava) and [glass](#kit-crown) | The basin, hot channels and a stained pane are present. | **Refine** illustrated water shimmer, stable hot channels and controlled glass highlights. A ripple, glow or light spill must never imply a different walkable edge. |
| [Distance](#kit-distance) | Existing skyline, depth cues, cloud layers and fog. | **Create** shared low-contrast silhouettes for Skykeep roofs, orchard rows, Ring observatories, Ember vents and Crown spires. Keep the title garden separate from play. |
| [Cloud banks](#kit-isles) | Ring has vapor below the fall boundary. Crown has sculpted banks. | **Create** reusable layers with soft broken contours, a quiet middle distance and slow parallax. Use cool blue in Ring and warm peach in Crown. Reject apparent platforms or paths in the clouds. |

The zone proposals own the specific architectural changes. Keep the standalone window, crenellation, rail, lantern, flower clump and loose rock deferred. Keep the bridge trim and original Crown export retired. The [order crosswalk](Inventory-crosswalk.md) remains the authority for earlier dispositions.

### Environment and feedback proposals

Keep lighting readable in still frames. Favor painted shade at structural joints, steady contact shadows, selective reflected light and clear separation between Pip and the ground. Avoid glare, full-screen blur or grading that washes out the next landing.

| Zone | Proposed key light and shadow | Proposed environmental motion |
| --- | --- | --- |
| [Skykeep](Skykeep.md#production-proposals) | Warm morning sun and cool courtyard shadows. | Gentle jets and water contact, anchored banners, grouped ivy and slow clouds beyond the roofs. |
| [Meadow Rise](Meadow-Rise.md#production-proposals) | Golden daylight, soft green-blue canopy shade and distant haze. | Broad grass waves, slower branches, light leaf tips and rare drifting leaves away from jumps. |
| [Ring Isles](Ring-Isles.md#production-proposals) | Bright cool daylight, lavender shade and warm brass. | Broken vapor below the route, slow cloud parallax and occasional highlights away from pickups. |
| [Ember Stair](Ember-Stair.md#production-proposals) | Low furnace light and deep violet shadows. | Broad lava flow, distant smoke, sparse embers and slow machinery. Keep heat optional on High. |
| [Crown](Crown-of-Skykeep.md#production-proposals) | Golden rim light, violet-blue shade and glass spill. | Attached pennants, peach clouds, rare summit motes and a brief, skippable light response to confirmed restoration. |

| Existing feedback | Proposed action | Still or reduced-motion cue |
| --- | --- | --- |
| [Run and takeoff](#asset-fx-stride) | **Refine** the short directional stroke at the foot. **Create** small surface variations using the existing event timing. | Clear pose, travel direction and support ring. |
| [Landing](#asset-fx-landing) and [impact](#asset-fx-world) | **Create** grass flecks, restrained wood dust and small stone accents. Scale the response to existing impact data. Put a wall-kick accent at the real contact. | Boot placement, compression pose, contact shadow and wall engraving. |
| [Pickup](#asset-fx-pickup) and [checkpoint](#asset-fx-checkpoint) | **Refine** short glints, a faceted red response and a single activation ring. | Persistent counts, sockets and active rank. |
| [Hurt and recovery](#asset-fx-hurt) | **Refine** the difference between damage, clean stomp and recovery. Avoid repeated bright flashes. Keep the returning player oriented toward safety. | Hurt or recovery pose, life marks and checkpoint identity. |
| [Crest](#asset-fx-crest) and [return](#asset-marker-return) | **Refine** raised paws, streamers and the home transition. Clear the next foothold quickly. | Award card, save status and stable return emblem. |
| [Restoration](#kit-restoration) and [collection](#kit-ending) | **Create** a coordinated beacon-to-courtyard response and a separate finishing ornament for all 16 confirmed. | Persistent seals, restored diadem, constellation and the distinct collection frame. Keep the home view identical after skip and reload for the same confirmed IDs. |

### Presentation proposals

- **Retain** the [animated title](Views/dd75404-d5d4474f/title-settled-after.webp), wordmark, teal, cream and gold palette, Baloo 2 and Outfit, menu layout and heart language. **Refine** Pip’s glance and greeting timing while keeping Start available and the still pose inviting.
- **Refine** [HUD and controls](Interaction.md#hud) for phone spacing, objective hierarchy and contrast. Keep gesture responses on the active control, existing input maps and accessibility options. Check [thumb coverage](Interaction.md#gestures) in both orientations.
- **Retain** the [five-scene journal](Views/dd75404-d5d4474f/Pages/journal-after.webp). **Refine** its miniature landmarks to match the finished zones. Distinguish the next attainable objective, earned crests, confirmed saves and outstanding retries by shape and words.
- **Refine** [prize and warning placement](#kit-reward). Keep boots, the next gate and the departure choice visible. Compare saved, pending, failed and recovered states at the same pose.
- **Retain** [victory](Views/dd75404-d5d4474f/victory-after.webp), [collection](Views/dd75404-d5d4474f/collection-settled-after.webp) and two credits pages. **Refine** the view of restored architecture and carry small illustrated landmarks or Pip poses into the credits. Keep controls, skip and continued exploration available.
- **Retain** the [application artwork](#kit-shell) pending a provenance review. Recover editable originals and verify origin and usage rights for inherited artwork and the basin before considering replacement.

### Proposed quality and review criteria

This table describes desired visual behavior. The [current settings](#kit-quality), [recorded measurements](Performance.md) and [open physical checks](Qualification.md) describe what is evidenced today.

| Feature | Performance | Balanced | High |
| --- | --- | --- | --- |
| Materials, markers and landing guidance | Core illustration, complete shapes, stable contact | Same guidance, fuller shading | Same guidance, finer shadow edges |
| Distant scenery and plants | Simple silhouettes where enabled, minimal movement | Layered scenery and grouped wind | More canopy and background detail |
| Water and lava | Simple readable surface, stable hazard boundary | Animated water and painted flow | Optional reflection detail and heat where enabled |
| Feedback and restoration | Essential cues and the full persistent state | Short material effects and state changes | Additional ambient detail and restrained flourish |

**Reduced motion stays independent of quality.** Keep every meaningful state visible with decorative motion disabled. Preserve gameplay motion, including shuttle travel. Compare [grayscale and color](Interaction.md#color) with all optional scenery off as well as under each preset.

**Suggested order.** Profile [first entry](Performance.md#meters) before adding detail. Reuse atlases, instance repeated parts, bake small relief, bound transparent layers and preserve loading fallbacks. Compare the separate brush preparation work on its own output. Then review shared cues, Skykeep and Meadow, the restoration states, Ring, Ember and Crown. Review effects and presentation in the full campaign.

**For each proposed change**, compare one treatment on the same playable M3 route, then check it with the full illustrated finish. Match camera, pose, save, settings and platform phase. Include the approach, contact, miss and recovery for motion. Keep [original pairs](Switches.md) intact and judge the visible feature away from frame borders and switch controls. Record the source, runtime binding, dependencies, output, before and after, cost and reviewer in the owning record if adopted.

Cover all 16 crests in Smart Follow and Free, keyboard, physical controller, iPhone and Android in both phone orientations. Include reduced quality, reduced motion, failed saves, retry, reopening, victory, restoration and postgame. Track title p75 ≤3 s, playable Skykeep p75 ≤5 s, initial transfer ≤3 MB, uncached course ≤4 MB, desktop frame time p95 ≤20 ms, mobile frame time p95 ≤40 ms, sustained mobile ≥30 FPS, memory and 30-minute stability. Keep automated, physical, independent player and owner evidence separate.

**Change history · 21 December 2026 UTC · Codex.** Added these recommendations against M3 `dd75404` / `d5d4474fa397` for the linked shared families. The current inventory, editable sources, evidence and decisions are unchanged.
