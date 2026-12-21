# STARSTEP · 48 production comparisons

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · [Meadow Rise](Meadow-Rise.md) · [Ring Isles](Ring-Isles.md) · [Ember Stair](Ember-Stair.md) · [Crown of Skykeep](Crown-of-Skykeep.md)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Earlier matched views](Comparisons.md) · [Shared assets](Shared-assets.md) · [Qualification](Qualification.md) · [Production inventory](Records/dd75404-d5d4474f/Production-inventory.json) · [Switch evidence](Records/dd75404-d5d4474f/Switches.json)

**21 December 2026 · Integrated M3 · `9d41e95`.** The startup worker is part of the source. The isolated build produced 70 files. The 59 focused tests, type check and changed-file lint passed. Startup timing, hardware qualification and acceptance remain open. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Opening textures](Shared-assets.md#opening-worker).

**Illustrated comparisons · 084ea9b · 20 December 2026 Chicago · 21 December UTC**

The [seven individual comparisons](Refinements.md#what-changed) bring the menu to 48 individual production choices. Visibility, camera and gestures switches those seven together with the complete illustrated M3 scene on both sides. The earlier gallery still presents its original 41 comparisons. In **Settings → Compare changes → Production**, choose **Visibility, camera and gestures** for all seven changes or choose one by name. Enable **Switch during play**. Press **B** or tap the switch on the same route. The Before view for these options keeps the illustrated M3 world, production Pip and the earlier interaction work. A single option isolates just that change. The default campaign shows all seven.

### Earlier production record · dd75404

Open the [41-pair gallery](Switches.md) or select a focus below. These are the integrated M3 controls in [production.ts](../../src/game/production.ts). Each control has one visually inspected pair with a separate browser receipt. The short observation is a desktop image review by Codex. Physical testing, motion judgments and owner decisions remain Planned.

In Settings choose Compare changes. Select the named treatment, enable the in-play switch and use B or tap. A focused treatment keeps the production character on both sides except for the Pip comparison. The turn and streamers also keep the side card. Other controls stay at their comparison defaults. The complete Before and After treatment is a separate switch. A comparison can be a family of related details. Its evidence only covers what the chosen view shows.

<a name="index"></a>
## Review index

| Set | Focus |
| --- | --- |
| Pip, light and shared cues | [Pip in motion](#switch-courier) · [Light and shade](#switch-lighting) · [Collectibles](#switch-rewards) · [Checkpoints and home](#switch-markers) · [Moss critters](#switch-critters) · [Distant scenery](#switch-distance) |
| Skykeep | [Skykeep stonework](#switch-court) · [Destination banners](#switch-banners) · [Courtyard spring](#switch-fountain) · [Sunwing feathers](#switch-restoration) |
| Meadow Rise | [Meadow terraces](#switch-terraces) · [Timber decks](#switch-timber) · [Orchard foliage](#switch-orchard) |
| Ring Isles | [Ring cloudstone](#switch-cloudstone) · [Island brass](#switch-brass) · [Shuttle trim](#switch-shuttle) · [Ring wisps](#switch-wisps) |
| Ember Stair | [Forge masonry](#switch-masonry) · [Wall-kick engraving](#switch-kilns) · [Lava flow](#switch-lava) · [The Vault](#switch-vault) |
| Crown of Skykeep | [Crown terraces](#switch-royal) · [Crown shuttles](#switch-carriages) · [Sunwing clock](#switch-sunwing) · [Belfry pennants](#switch-pennants) |
| Movement, contact and reactions | [Run and takeoff](#switch-stride) · [Landing](#switch-landing) · [Coin pickup](#switch-pickup) · [Checkpoint reached](#switch-checkpoint) · [Damage and stomps](#switch-hit) · [Pip’s salute](#switch-turn) · [Crest celebration](#switch-salute) |
| Title, journal and homecoming | [Skykeep garden](#switch-garden) · [Title artwork](#switch-front) · [Title greeting](#switch-greeting) · [Pause and settings](#switch-panels) · [In-play display](#switch-tally) · [Course Journal](#switch-book) · [Crest card](#switch-prize) · [Victory and collection](#switch-ending) · [Credits](#switch-credits) |

## Evidence limits

All 41 representative pairs are desktop Smart Follow at 1,280 × 800, Balanced, with controlled keyboard inputs. 29 use a single held gameplay view. The landing and hit use synchronized replays to avoid advancing camera shake between draws. Ten use a title, reward or menu state. Matrices are recorded values and may be reused by the graphics driver. The controls also remain available in the versioned game.

Of 120 successful state comparisons, 4 showed no RGB change above 15 in any channel outside the switch region. This diagnostic masks the control with a margin. It detects changed pixels but cannot assign their cause or certify readability. These rows stay in the record. Each has a stronger sample in the gallery.

| Focus | Moment | Earlier sample | Selected |
| --- | --- | --- | --- |
| `restoration` | at-1510 | [Raw run](Evidence/runs.md#r-6a8fa73ce1d173) | [Visible example](Switches.md#restoration) |
| `markers` | at-10201 | [Raw run](Evidence/runs.md#r-7c713138f78ca9) | [Visible example](Switches.md#markers) |
| `carriages` | at-14450 | [Raw run](Evidence/runs.md#r-4285e06d02afb5) | [Visible example](Switches.md#carriages) |
| `stride` | at-385 | [Raw run](Evidence/runs.md#r-547dab8b83d7bd) | [Visible example](Switches.md#stride) |

The medal slot in the first collection capture is empty. On the repeat, the browser reported an incomplete image at the first read. After decoding and two paints, the 1,280 × 420 image was complete on both sides. Check the transient delay at normal speed. This was a capture-readiness observation. [Original pair](Evidence/runs.md#r-ee86c49f66f8d6) · [Decoded repeat](Evidence/runs.md#r-00103db0f3d609) · [Medal](Switches.md#ending)

The first landing attempt began the two routes with different counts of zero-duration title draws. [That comparison](Evidence/runs.md#r-bac364b6df4c9e) is excluded. The repeated run begins both routes at zero elapsed time and frame 18. Frame count, simulated time, inputs, state and recorded matrices agree through contact.

Source line numbers refer to the reviewed version in [Build identities](Records/dd75404-d5d4474f/Identity.json). The related views are the union of the owning families’ shot lists. Each shot remains open until its full conditions are satisfied. The 41 observations are separate from the [Matched views](Comparisons.md).

## Focus records

<a name="switch-courier"></a>
### Pip in motion · `courier`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `at-75` in Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#courier) · [Before](Views/dd75404-d5d4474f/Switches/courier-before.webp) · [After](Views/dd75404-d5d4474f/Switches/courier-after.webp) · [Run record](Evidence/runs.md#r-604143a87ee94f) · [Index ↑](#index)

At the west turn the production cap, cloth, tail and boots give a broader silhouette. The gait needs a motion review.

**Binding** · [`hero.pip`](Shared-assets.md#asset-hero-pip) · [`renderer.origin`](Shared-assets.md#asset-renderer-origin) · [`hero.expression`](Shared-assets.md#asset-hero-expression) · [`hero.contact`](Shared-assets.md#asset-hero-contact) · [`hero.motion`](Shared-assets.md#asset-hero-motion) <br>
**Source** · [render.ts L414](../../src/game/render.ts) · [render.ts L464](../../src/game/render.ts) · [pip.ts L38](../../src/game/art/pip.ts) · [pip.ts L107](../../src/game/art/pip.ts)

**Next check** · Check the silhouette, feet, hands, facial response and interruptions in motion on phone and controller. Keep the comparison study. Validate error and loading states separately. <br>
**Related views** · `ART/PIP-V01` `ART/PIP-V02` `ART/PIP-V03` `ART/PIP-V04` `ART/PIP-V05` `ART/PIP-V06` `ART/PIP-V07`

<a name="switch-lighting"></a>
### Light and shade · `lighting`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `at-9783` in Ember Stair. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#lighting) · [Before](Views/dd75404-d5d4474f/Switches/lighting-before.webp) · [After](Views/dd75404-d5d4474f/Switches/lighting-after.webp) · [Run record](Evidence/runs.md#r-366567b369dc13) · [Index ↑](#index)

The forge walls and cream floor pick up a warmer cast. Judge the vertical distance at speed.

**Binding** · [`M2-G02`](Shared-assets.md#asset-m2-g02) · [`renderer.environment`](Shared-assets.md#asset-renderer-environment) · [`renderer.shadow`](Shared-assets.md#asset-renderer-shadow) · [`renderer.atmosphere`](Shared-assets.md#asset-renderer-atmosphere) <br>
**Source** · [render.ts L1448](../../src/game/render.ts) · [render.ts L2018](../../src/game/render.ts)

**Next check** · Match the edge and character values in grayscale on the lowest supported device preset. <br>
**Related views** · `ART/SK-V01` `ART/MR-V01` `ART/PIP-V07` `ART/RI-V05` `ART/EM-V05` `ART/FN-V01`

<a name="switch-rewards"></a>
### Collectibles · `rewards`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `at-75` in Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#rewards) · [Before](Views/dd75404-d5d4474f/Switches/rewards-before.webp) · [After](Views/dd75404-d5d4474f/Switches/rewards-after.webp) · [Run record](Evidence/runs.md#r-5a8833581afdd9) · [Index ↑](#index)

Look along the turn toward the crates. The coin face is easier to distinguish in the full-size frame. Check the other shapes separately.

**Binding** · [`pickup.coin`](Shared-assets.md#asset-pickup-coin) · [`pickup.coin.red`](Shared-assets.md#asset-pickup-coin-red) · [`pickup.crest`](Shared-assets.md#asset-pickup-crest) <br>
**Source** · [render.ts L1644](../../src/game/render.ts)

**Next check** · Compare collectible silhouettes at distance in grayscale and on contact. <br>
**Related views** · `ART/MR-V01` `ART/MR-V03` `ART/MR-V05` `ART/RI-V04` `ART/EM-V03` `ART/FN-V01`

<a name="switch-markers"></a>
### Checkpoints and home · `markers`

Meadow Rise, Ring Isles, Ember Stair, Crown of Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `at-1930` in Ring Isles. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#markers) · [Before](Views/dd75404-d5d4474f/Switches/markers-before.webp) · [After](Views/dd75404-d5d4474f/Switches/markers-after.webp) · [Run record](Evidence/runs.md#r-7c713138f78ca9) · [Index ↑](#index)

An eight-sided trim and a central disc surround the red-coin sockets. Checkpoint rank and portal readiness need separate readings.

**Binding** · [`marker.checkpoint`](Shared-assets.md#asset-marker-checkpoint) · [`marker.return`](Shared-assets.md#asset-marker-return) · [`ring.altar`](Ring-Isles.md#asset-ring-altar) · [`ring.return`](Ring-Isles.md#asset-ring-return) · [`ember.return`](Ember-Stair.md#asset-ember-return) · [`ember.altar`](Ember-Stair.md#asset-ember-altar) · [`crown.return`](Crown-of-Skykeep.md#asset-crown-return) · [`marker.red.altar`](Shared-assets.md#asset-marker-red-altar) <br>
**Source** · [render.ts L1647](../../src/game/render.ts)

**Next check** · Read the destination, rank or requirement without relying on motion or color. <br>
**Related views** · `ART/MR-V05` `ART/MR-V06` `ART/RI-V04` `ART/EM-V04` `ART/FN-V01` `ART/FN-V02`

<a name="switch-critters"></a>
### Moss critters · `critters`

Meadow Rise · **Implemented** · **Technically verified** · **Visually reviewed** at `at-385` in Meadow Rise. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#critters) · [Before](Views/dd75404-d5d4474f/Switches/critters-before.webp) · [After](Views/dd75404-d5d4474f/Switches/critters-after.webp) · [Run record](Evidence/runs.md#r-60ea69c6661d91) · [Index ↑](#index)

Small leaf details by the eyes distinguish the foreground critters. A still cannot test their gait or early recognition.

**Binding** · [`actor.moss-critter`](Meadow-Rise.md#asset-actor-moss-critter) <br>
**Source** · [render.ts L1648](../../src/game/render.ts)

**Next check** · Check enemy detection, stomp and recovery near the first terrace. <br>
**Related views** · `ART/MR-V01` `ART/MR-V02` `ART/PIP-V05`

<a name="switch-distance"></a>
### Distant scenery · `distance`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `at-2110` in Ring Isles. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#distance) · [Before](Views/dd75404-d5d4474f/Switches/distance-before.webp) · [After](Views/dd75404-d5d4474f/Switches/distance-after.webp) · [Run record](Evidence/runs.md#r-491d70706b7851) · [Index ↑](#index)

A cloud band and taller distant peaks separate the near platform from the sky.

**Binding** · [`renderer.distance`](Shared-assets.md#asset-renderer-distance) · [`ember.caldera`](Ember-Stair.md#asset-ember-caldera) <br>
**Source** · [render.ts L2017](../../src/game/render.ts)

**Next check** · Check the horizon at movement speed with scenery reduced and the camera facing back. Read the next safe lip through the turns and both shaft exits in grayscale. <br>
**Related views** · `ART/SK-V01` `ART/MR-V03` `ART/RI-V01` `ART/RI-V02` `ART/RI-V05` `ART/EM-V01` `ART/FN-V01` `ART/EM-V02` `ART/EM-V03` `ART/EM-V04` `ART/EM-V05`

<a name="switch-court"></a>
### Skykeep stonework · `court`

Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `at-1295` in Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#court) · [Before](Views/dd75404-d5d4474f/Switches/court-before.webp) · [After](Views/dd75404-d5d4474f/Switches/court-after.webp) · [Run record](Evidence/runs.md#r-afdd93883630b0) · [Index ↑](#index)

Green fascia, corner tabs and the chevrons follow the stone lip and the practice planks.

**Binding** · [`terrain.stone.cap`](Skykeep.md#asset-terrain-stone-cap) · [`terrain.stone.face`](Skykeep.md#asset-terrain-stone-face) · [`prop.keep.wall`](Skykeep.md#asset-prop-keep-wall) · [`prop.keep.tower`](Skykeep.md#asset-prop-keep-tower) · [`prop.keep.roof`](Skykeep.md#asset-prop-keep-roof) · [`prop.keep.stairs`](Skykeep.md#asset-prop-keep-stairs) · [`prop.shared.stone.trim`](Skykeep.md#asset-prop-shared-stone-trim) · [`marker.practice`](Shared-assets.md#asset-marker-practice) · [`skykeep.trellis`](Skykeep.md#asset-skykeep-trellis) <br>
**Source** · [render.ts L2091](../../src/game/render.ts)

**Next check** · Read the face from the route, then reverse the camera and check contact on the true edge. <br>
**Related views** · `ART/SK-V01` `ART/SK-V02` `ART/SK-V03` `ART/SK-V06` `ART/SK-V07a` `ART/SK-V07b`

<a name="switch-banners"></a>
### Destination banners · `banners`

Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `at-291` in Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#banners) · [Before](Views/dd75404-d5d4474f/Switches/banners-before.webp) · [After](Views/dd75404-d5d4474f/Switches/banners-after.webp) · [Run record](Evidence/runs.md#r-3e26e56db2af02) · [Index ↑](#index)

The green leaf pennants frame the opening. The tablet has faded, leaving the wall visible between the posts.

**Binding** · [`prop.keep.banner`](Skykeep.md#asset-prop-keep-banner) · [`skykeep.gate.crown`](Skykeep.md#asset-skykeep-gate-crown) <br>
**Source** · [render.ts L2091](../../src/game/render.ts) · [hud.tsx L117](../../src/components/game/hud.tsx)

**Next check** · Read name, lock, count and named prerequisite without hue from the approach and after returning. <br>
**Related views** · `ART/SK-V01` `ART/SK-V04` `ART/SK-V06`

<a name="switch-fountain"></a>
### Courtyard spring · `fountain`

Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `at-37` in Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#fountain) · [Before](Views/dd75404-d5d4474f/Switches/fountain-before.webp) · [After](Views/dd75404-d5d4474f/Switches/fountain-after.webp) · [Run record](Evidence/runs.md#r-abafc2ff7aec59) · [Index ↑](#index)

Low arcs cross the water beneath the floating coin. Compare the covered and open side of the route.

**Binding** · [`prop.keep.fountain`](Skykeep.md#asset-prop-keep-fountain) · [`ambient.water`](Skykeep.md#asset-ambient-water) <br>
**Source** · [render.ts L2092](../../src/game/render.ts)

**Next check** · Compare the jump and bypass at phone size with the full fountain top and HUD visible. <br>
**Related views** · `ART/SK-V01` `ART/SK-V04` `ART/SK-V06` `ART/SK-V07b`

<a name="switch-restoration"></a>
### Sunwing feathers · `restoration`

Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `at-850` in Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#restoration) · [Before](Views/dd75404-d5d4474f/Switches/restoration-before.webp) · [After](Views/dd75404-d5d4474f/Switches/restoration-after.webp) · [Run record](Evidence/runs.md#r-6a8fa73ce1d173) · [Index ↑](#index)

One small gold detail appears at the top of the first-return wall. The full diadem requires a saved finale.

**Binding** · [`skykeep.feathers`](Skykeep.md#asset-skykeep-feathers) <br>
**Source** · [render.ts L2091](../../src/game/render.ts)

**Next check** · Inspect out-of-order saves and the handoff to the diadem after a saved finale. <br>
**Related views** · `ART/SK-V05` `ART/FN-V02` `ART/FN-V03`

<a name="switch-terraces"></a>
### Meadow terraces · `terraces`

Meadow Rise · **Implemented** · **Technically verified** · **Visually reviewed** at `at-385` in Meadow Rise. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#terraces) · [Before](Views/dd75404-d5d4474f/Switches/terraces-before.webp) · [After](Views/dd75404-d5d4474f/Switches/terraces-after.webp) · [Run record](Evidence/runs.md#r-542dd66d81e1f2) · [Index ↑](#index)

The grass becomes cooler and more varied, with protruding sod along the upper edge of the first step.

**Binding** · [`terrain.grass.crown`](Shared-assets.md#asset-terrain-grass-crown) · [`terrain.soil.skirt`](Shared-assets.md#asset-terrain-soil-skirt) · [`prop.meadow.summit.altar`](Meadow-Rise.md#asset-prop-meadow-summit-altar) · [`M2-G01`](Meadow-Rise.md#asset-m2-g01) · [`meadow.summit`](Meadow-Rise.md#asset-meadow-summit) · [`meadow.verge`](Meadow-Rise.md#asset-meadow-verge) <br>
**Source** · [render.ts L1646](../../src/game/render.ts)

**Next check** · Compare against R2 through takeoff, touchdown and the reverse view. Read the sand separately from grass on both sides of the hedge. <br>
**Related views** · `ART/SK-V01` `ART/MR-V01` `ART/MR-V02` `ART/MR-V04` `ART/MR-V05` `ART/MR-V08`

<a name="switch-timber"></a>
### Timber decks · `timber`

Meadow Rise · **Implemented** · **Technically verified** · **Visually reviewed** at `at-7262` in Meadow Rise. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#timber) · [Before](Views/dd75404-d5d4474f/Switches/timber-before.webp) · [After](Views/dd75404-d5d4474f/Switches/timber-after.webp) · [Run record](Evidence/runs.md#r-86ddcc3aa69b09) · [Index ↑](#index)

Corner hardware and long dark inlays separate the ends of the two timber decks. Check the brake and catch in play.

**Binding** · [`terrain.wood.deck`](Shared-assets.md#asset-terrain-wood-deck) · [`terrain.wood.support`](Shared-assets.md#asset-terrain-wood-support) · [`prop.meadow.timber.frame`](Meadow-Rise.md#asset-prop-meadow-timber-frame) · [`prop.meadow.orchard.marker`](Meadow-Rise.md#asset-prop-meadow-orchard-marker) · [`meadow.timber.pins`](Meadow-Rise.md#asset-meadow-timber-pins) <br>
**Source** · [render.ts L1646](../../src/game/render.ts)

**Next check** · Check the true edge at speed and the brake, miss and catch on Timber Trail. <br>
**Related views** · `ART/MR-V03` `ART/MR-V04` `ART/MR-V08`

<a name="switch-orchard"></a>
### Orchard foliage · `orchard`

Meadow Rise · **Implemented** · **Technically verified** · **Visually reviewed** at `at-385` in Meadow Rise. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#orchard) · [Before](Views/dd75404-d5d4474f/Switches/orchard-before.webp) · [After](Views/dd75404-d5d4474f/Switches/orchard-after.webp) · [Run record](Evidence/runs.md#r-b4e537b0704d46) · [Index ↑](#index)

The small leaves and grass around the approach are subtle at this angle. Use the summit and hedge crops for the anchor review.

**Binding** · [`prop.meadow.tree.01`](Shared-assets.md#asset-prop-meadow-tree-01) · [`prop.meadow.tree.02`](Shared-assets.md#asset-prop-meadow-tree-02) · [`prop.meadow.tree.03`](Shared-assets.md#asset-prop-meadow-tree-03) · [`prop.meadow.hedge`](Meadow-Rise.md#asset-prop-meadow-hedge) · [`prop.meadow.shrub`](Shared-assets.md#asset-prop-meadow-shrub) <br>
**Source** · [render.ts L1646](../../src/game/render.ts)

**Next check** · The supported M03 base passes geometry. Review the canopy and moving approach. Check the roots, hidden route and return shelf at running speed in both cameras. <br>
**Related views** · `ART/MR-V01` `ART/MR-V03` `ART/MR-V04` `ART/MR-V08`

<a name="switch-cloudstone"></a>
### Ring cloudstone · `cloudstone`

Ring Isles · **Implemented** · **Technically verified** · **Visually reviewed** at `at-1930` in Ring Isles. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#cloudstone) · [Before](Views/dd75404-d5d4474f/Switches/cloudstone-before.webp) · [After](Views/dd75404-d5d4474f/Switches/cloudstone-after.webp) · [Run record](Evidence/runs.md#r-9272a431ab0bf0) · [Index ↑](#index)

Painted joints and mottling break up both the top chart and cool side bands.

**Binding** · [`terrain.cloud.crown`](Ring-Isles.md#asset-terrain-cloud-crown) · [`ring.plaza`](Ring-Isles.md#asset-ring-plaza) <br>
**Source** · [render.ts L2086](../../src/game/render.ts)

**Next check** · Check depth through both travel limits, the cycle wrap and a missed crossing. Keep the checkpoint distinct from the red return post at player height. <br>
**Related views** · `ART/RI-V01` `ART/RI-V02` `ART/RI-V03` `ART/RI-V04` `ART/RI-V05`

<a name="switch-brass"></a>
### Island brass · `brass`

Ring Isles · **Implemented** · **Technically verified** · **Visually reviewed** at `at-3315` in Ring Isles. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#brass) · [Before](Views/dd75404-d5d4474f/Switches/brass-before.webp) · [After](Views/dd75404-d5d4474f/Switches/brass-after.webp) · [Run record](Evidence/runs.md#r-709a0726fee6cc) · [Index ↑](#index)

The blue corner fans and brass face mark the top edge and the ring on the fascia.

**Binding** · [`ring.slate`](Ring-Isles.md#asset-ring-slate) · [`ring.wayfinders`](Ring-Isles.md#asset-ring-wayfinders) · [`ring.corner`](Ring-Isles.md#asset-ring-corner) · [`ring.nimbus`](Ring-Isles.md#asset-ring-nimbus) · [`ring.wind`](Ring-Isles.md#asset-ring-wind) <br>
**Source** · [render.ts L2086](../../src/game/render.ts)

**Next check** · Check depth through both travel limits, the cycle wrap and a missed crossing. Check discovery from the left, return direction and depth in grayscale. Check two jumps and braking on 11. Keep the apparent lip inside the landing surface. <br>
**Related views** · `ART/RI-V01` `ART/RI-V02` `ART/RI-V03` `ART/RI-V04` `ART/RI-V05`

<a name="switch-shuttle"></a>
### Shuttle trim · `shuttle`

Ring Isles · **Implemented** · **Technically verified** · **Visually reviewed** at `at-2150` in Ring Isles. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#shuttle) · [Before](Views/dd75404-d5d4474f/Switches/shuttle-before.webp) · [After](Views/dd75404-d5d4474f/Switches/shuttle-after.webp) · [Run record](Evidence/runs.md#r-08b23212b89a64) · [Index ↑](#index)

Two opposed arrows identify the moving deck. Confirm the direction during both reversals.

**Binding** · [`prop.cloud.mover.rim`](Ring-Isles.md#asset-prop-cloud-mover-rim) · [`ring.moving.island`](Ring-Isles.md#asset-ring-moving-island) <br>
**Source** · [render.ts L2086](../../src/game/render.ts)

**Next check** · Check depth through both travel limits, the cycle wrap and a missed crossing. <br>
**Related views** · `ART/RI-V01` `ART/RI-V02` `ART/RI-V03` `ART/RI-V04` `ART/RI-V05`

<a name="switch-wisps"></a>
### Ring wisps · `wisps`

Ring Isles · **Implemented** · **Technically verified** · **Visually reviewed** at `at-2110` in Ring Isles. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#wisps) · [Before](Views/dd75404-d5d4474f/Switches/wisps-before.webp) · [After](Views/dd75404-d5d4474f/Switches/wisps-after.webp) · [Run record](Evidence/runs.md#r-8543c85f3a0091) · [Index ↑](#index)

A low curved vapor band sits below the near corner of the crossing. Check for false landing cues at phone size.

**Binding** · [`prop.cloud.wisp`](Ring-Isles.md#asset-prop-cloud-wisp) <br>
**Source** · [render.ts L2086](../../src/game/render.ts)

**Next check** · Check depth through both travel limits, the cycle wrap and a missed crossing. <br>
**Related views** · `ART/RI-V01` `ART/RI-V02` `ART/RI-V03` `ART/RI-V04` `ART/RI-V05`

<a name="switch-masonry"></a>
### Forge masonry · `masonry`

Ember Stair · **Implemented** · **Technically verified** · **Visually reviewed** at `at-9510` in Ember Stair. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#masonry) · [Before](Views/dd75404-d5d4474f/Switches/masonry-before.webp) · [After](Views/dd75404-d5d4474f/Switches/masonry-after.webp) · [Run record](Evidence/runs.md#r-25509a42daccd9) · [Index ↑](#index)

The kiln plates, warm edge cuts and pale cut-stone floor replace the flat wall and tread faces.

**Binding** · [`terrain.ember.basalt`](Ember-Stair.md#asset-terrain-ember-basalt) · [`ember.treads`](Ember-Stair.md#asset-ember-treads) · [`ember.shafts`](Ember-Stair.md#asset-ember-shafts) · [`ember.cinder`](Ember-Stair.md#asset-ember-cinder) · [`ember.glow`](Ember-Stair.md#asset-ember-glow) <br>
**Source** · [render.ts L2084](../../src/game/render.ts)

**Next check** · Read the next safe lip through the turns and both shaft exits in grayscale. Check the alcove entrance and safe reverse route with heat off. <br>
**Related views** · `ART/EM-V01` `ART/EM-V02` `ART/EM-V03` `ART/EM-V04` `ART/EM-V05`

<a name="switch-kilns"></a>
### Wall-kick engraving · `kilns`

Ember Stair · **Implemented** · **Technically verified** · **Visually reviewed** at `at-10030` in Ember Stair. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#kilns) · [Before](Views/dd75404-d5d4474f/Switches/kilns-before.webp) · [After](Views/dd75404-d5d4474f/Switches/kilns-after.webp) · [Run record](Evidence/runs.md#r-34b128792a5b50) · [Index ↑](#index)

Both inward walls show paired engraved accents around the old chevrons.

**Binding** · [`prop.ember.wall.chevron`](Ember-Stair.md#asset-prop-ember-wall-chevron) <br>
**Source** · [render.ts L2084](../../src/game/render.ts)

**Next check** · Read the next safe lip through the turns and both shaft exits in grayscale. <br>
**Related views** · `ART/EM-V01` `ART/EM-V02` `ART/EM-V03` `ART/EM-V04` `ART/EM-V05`

<a name="switch-lava"></a>
### Lava flow · `lava`

Ember Stair · **Implemented** · **Technically verified** · **Visually reviewed** at `at-9630` in Ember Stair. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#lava) · [Before](Views/dd75404-d5d4474f/Switches/lava-before.webp) · [After](Views/dd75404-d5d4474f/Switches/lava-after.webp) · [Run record](Evidence/runs.md#r-66149715d0caf4) · [Index ↑](#index)

Bright currents and broken streaks cover the darker pool. Check the hazard edge without optional motion.

**Binding** · [`prop.ember.lava.surface`](Ember-Stair.md#asset-prop-ember-lava-surface) · [`ember.heat`](Ember-Stair.md#asset-ember-heat) <br>
**Source** · [render.ts L2083](../../src/game/render.ts)

**Next check** · Match visible seams to the hazard in still and moving views, including a failed landing. <br>
**Related views** · `ART/EM-V01` `ART/EM-V04` `ART/EM-V05`

<a name="switch-vault"></a>
### The Vault · `vault`

Ember Stair · **Implemented** · **Technically verified** · **Visually reviewed** at `at-10201` in Ember Stair. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#vault) · [Before](Views/dd75404-d5d4474f/Switches/vault-before.webp) · [After](Views/dd75404-d5d4474f/Switches/vault-after.webp) · [Run record](Evidence/runs.md#r-e5f3b4f4878afb) · [Index ↑](#index)

An inset hearth emblem and trimmed posts appear behind the prize. Read the lip from the other approach too.

**Binding** · [`ember.vault`](Ember-Stair.md#asset-ember-vault) <br>
**Source** · [render.ts L2084](../../src/game/render.ts)

**Next check** · Read the next safe lip through the turns and both shaft exits in grayscale. <br>
**Related views** · `ART/EM-V01` `ART/EM-V02` `ART/EM-V03` `ART/EM-V04` `ART/EM-V05`

<a name="switch-royal"></a>
### Crown terraces · `royal`

Crown of Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `at-14450` in Crown of Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#royal) · [Before](Views/dd75404-d5d4474f/Switches/royal-before.webp) · [After](Views/dd75404-d5d4474f/Switches/royal-after.webp) · [Run record](Evidence/runs.md#r-d0b0e47ba15b20) · [Index ↑](#index)

The leading edge carries additional gold lines, a centered lozenge and stepped corner caps.

**Binding** · [`crown.stairs`](Crown-of-Skykeep.md#asset-crown-stairs) · [`crown.laurel`](Crown-of-Skykeep.md#asset-crown-laurel) <br>
**Source** · [render.ts L2088](../../src/game/render.ts)

**Next check** · Trace both shuttle reversals, the shaft exits, summit and reduced-motion return. <br>
**Related views** · `ART/FN-V01` `ART/FN-V02` `ART/FN-V03`

<a name="switch-carriages"></a>
### Crown shuttles · `carriages`

Crown of Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `at-14150` in Crown of Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#carriages) · [Before](Views/dd75404-d5d4474f/Switches/carriages-before.webp) · [After](Views/dd75404-d5d4474f/Switches/carriages-after.webp) · [Run record](Evidence/runs.md#r-4285e06d02afb5) · [Index ↑](#index)

The near travelling deck gains arrows on a green rail. Compare each end stop independently.

**Binding** · [`crown.carriages`](Crown-of-Skykeep.md#asset-crown-carriages) <br>
**Source** · [render.ts L2088](../../src/game/render.ts)

**Next check** · Trace both shuttle reversals, the shaft exits, summit and reduced-motion return. <br>
**Related views** · `ART/FN-V01` `ART/FN-V02` `ART/FN-V03`

<a name="switch-sunwing"></a>
### Sunwing clock · `sunwing`

Crown of Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `at-14775` in Crown of Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#sunwing) · [Before](Views/dd75404-d5d4474f/Switches/sunwing-before.webp) · [After](Views/dd75404-d5d4474f/Switches/sunwing-after.webp) · [Run record](Evidence/runs.md#r-23e4b6f3c848f7) · [Index ↑](#index)

New minute strokes follow the clock behind the crest. The wings already exist on both sides.

**Binding** · [`crown.clock`](Crown-of-Skykeep.md#asset-crown-clock) <br>
**Source** · [render.ts L2088](../../src/game/render.ts)

**Next check** · Check the dim face with a denied finale and its lit state after durable readback. <br>
**Related views** · `ART/FN-V01` `ART/FN-V02` `ART/FN-V03`

<a name="switch-pennants"></a>
### Belfry pennants · `pennants`

Crown of Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `at-13694` in Crown of Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#pennants) · [Before](Views/dd75404-d5d4474f/Switches/pennants-before.webp) · [After](Views/dd75404-d5d4474f/Switches/pennants-after.webp) · [Run record](Evidence/runs.md#r-f581908ff5e011) · [Index ↑](#index)

The distant flag silhouette varies little at chase distance. Motion and the return to stillness remain open.

**Binding** · [`crown.flags`](Crown-of-Skykeep.md#asset-crown-flags) <br>
**Source** · [render.ts L2088](../../src/game/render.ts)

**Next check** · Check anchored seams, stillness and the far belfry silhouettes at Performance. <br>
**Related views** · `ART/FN-V01` `ART/FN-V02` `ART/FN-V03`

<a name="switch-stride"></a>
### Run and takeoff · `stride`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `at-75` in Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#stride) · [Before](Views/dd75404-d5d4474f/Switches/stride-before.webp) · [After](Views/dd75404-d5d4474f/Switches/stride-after.webp) · [Run record](Evidence/runs.md#r-547dab8b83d7bd) · [Index ↑](#index)

Thin white cuts are visible beside the boots on the west path.

**Binding** · [`fx.stride`](Shared-assets.md#asset-fx-stride) <br>
**Source** · [render.ts L2119](../../src/game/render.ts) · [accents.ts L13](../../src/game/art/accents.ts) · [accents.ts L145](../../src/game/art/accents.ts)

**Next check** · Inspect trigger, interruption and removal with reduced motion and minimum quality. <br>
**Related views** · `ART/MR-V02` `ART/MR-V05` `ART/MR-V06` `ART/MR-V08` `ART/PIP-V03` `ART/PIP-V05` `ART/RI-V02` `ART/EM-V04` `ART/FN-V02`

<a name="switch-landing"></a>
### Landing · `landing`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `at-475` in Meadow Rise. Two runs from the empty title. Equal input trace, frame count, state, save, viewport and recorded projection and view.

[Side by side](Switches.md#landing) · [Before](Views/dd75404-d5d4474f/Switches/landing-before.webp) · [After](Views/dd75404-d5d4474f/Switches/landing-after.webp) · [Run record](Evidence/runs.md#r-947987e59982ed) · [Index ↑](#index)

Short rays open at first-terrace contact while the stance and support stay fixed.

**Binding** · [`fx.landing`](Shared-assets.md#asset-fx-landing) <br>
**Source** · [render.ts L2119](../../src/game/render.ts) · [accents.ts L13](../../src/game/art/accents.ts) · [accents.ts L139](../../src/game/art/accents.ts)

**Next check** · Inspect trigger, interruption and removal with reduced motion and minimum quality. <br>
**Related views** · `ART/MR-V02` `ART/MR-V05` `ART/MR-V06` `ART/MR-V08` `ART/PIP-V03` `ART/PIP-V05` `ART/RI-V02` `ART/EM-V04` `ART/FN-V02`

<a name="switch-pickup"></a>
### Coin pickup · `pickup`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `at-75` in Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#pickup) · [Before](Views/dd75404-d5d4474f/Switches/pickup-before.webp) · [After](Views/dd75404-d5d4474f/Switches/pickup-after.webp) · [Run record](Evidence/runs.md#r-7b2d11cdc8c49d) · [Index ↑](#index)

Several small gold cuts flare just above the cap on the pickup frame.

**Binding** · [`fx.pickup`](Shared-assets.md#asset-fx-pickup) <br>
**Source** · [render.ts L2119](../../src/game/render.ts) · [accents.ts L13](../../src/game/art/accents.ts) · [accents.ts L149](../../src/game/art/accents.ts)

**Next check** · Inspect trigger, interruption and removal with reduced motion and minimum quality. <br>
**Related views** · `ART/MR-V02` `ART/MR-V05` `ART/MR-V06` `ART/MR-V08` `ART/PIP-V03` `ART/PIP-V05` `ART/RI-V02` `ART/EM-V04` `ART/FN-V02`

<a name="switch-checkpoint"></a>
### Checkpoint reached · `checkpoint`

Meadow Rise, Ring Isles, Ember Stair, Crown of Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `at-408` in Meadow Rise. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#checkpoint) · [Before](Views/dd75404-d5d4474f/Switches/checkpoint-before.webp) · [After](Views/dd75404-d5d4474f/Switches/checkpoint-after.webp) · [Run record](Evidence/runs.md#r-dfcd314f24f29d) · [Index ↑](#index)

A fine second circle opens along the ground under the existing checkpoint ring.

**Binding** · [`fx.checkpoint`](Shared-assets.md#asset-fx-checkpoint) <br>
**Source** · [render.ts L2119](../../src/game/render.ts) · [accents.ts L13](../../src/game/art/accents.ts) · [accents.ts L157](../../src/game/art/accents.ts)

**Next check** · Inspect trigger, interruption and removal with reduced motion and minimum quality. <br>
**Related views** · `ART/MR-V02` `ART/MR-V05` `ART/MR-V06` `ART/MR-V08` `ART/PIP-V03` `ART/PIP-V05` `ART/RI-V02` `ART/EM-V04` `ART/FN-V02`

<a name="switch-hit"></a>
### Damage and stomps · `hit`

Meadow Rise, Ember Stair · **Implemented** · **Technically verified** · **Visually reviewed** at `at-418` in Meadow Rise. Two runs from the empty title. Equal input trace, frame count, state, save, viewport and recorded projection and view.

[Side by side](Switches.md#hit) · [Before](Views/dd75404-d5d4474f/Switches/hit-before.webp) · [After](Views/dd75404-d5d4474f/Switches/hit-after.webp) · [Run record](Evidence/runs.md#r-10af7fbf31cf7a) · [Index ↑](#index)

Red impact shapes appear around Pip at the Meadow collision. A clean stomp and lava recovery need separate checks.

**Binding** · [`fx.hurt`](Shared-assets.md#asset-fx-hurt) <br>
**Source** · [render.ts L2119](../../src/game/render.ts) · [accents.ts L13](../../src/game/art/accents.ts) · [accents.ts L152](../../src/game/art/accents.ts) · [accents.ts L154](../../src/game/art/accents.ts)

**Next check** · Inspect trigger, interruption and removal with reduced motion and minimum quality. <br>
**Related views** · `ART/MR-V02` `ART/MR-V05` `ART/MR-V06` `ART/MR-V08` `ART/PIP-V03` `ART/PIP-V05` `ART/RI-V02` `ART/EM-V04` `ART/FN-V02`

<a name="switch-turn"></a>
### Pip’s salute · `turn`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `top` in Meadow Rise. Same controlled clock, game state, save and viewport. No separate 3D lens measurement.

[Side by side](Switches.md#turn) · [Before](Views/dd75404-d5d4474f/Switches/turn-before.webp) · [After](Views/dd75404-d5d4474f/Switches/turn-after.webp) · [Run record](Evidence/runs.md#r-1f11f9c9d2b8f5) · [Index ↑](#index)

The smiling face points toward the camera while the landing ring and card stay fixed.

**Binding** · [`hero.salute`](Shared-assets.md#asset-hero-salute) <br>
**Source** · [pip.ts L86](../../src/game/art/pip.ts)

**Next check** · Check the silhouette, feet, hands, facial response and interruptions in motion on phone and controller. <br>
**Related views** · `ART/PIP-V01` `ART/PIP-V02` `ART/PIP-V03` `ART/PIP-V04` `ART/PIP-V05` `ART/PIP-V06` `ART/PIP-V07`

<a name="switch-salute"></a>
### Crest celebration · `salute`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `top` in Meadow Rise. Same controlled clock, game state, save and viewport. No separate 3D lens measurement.

[Side by side](Switches.md#salute) · [Before](Views/dd75404-d5d4474f/Switches/salute-before.webp) · [After](Views/dd75404-d5d4474f/Switches/salute-after.webp) · [Run record](Evidence/runs.md#r-57cd63420d399b) · [Index ↑](#index)

Small streamers sit on both sides of the raised paws. The later sample shows more of the effect.

**Binding** · [`fx.crest`](Shared-assets.md#asset-fx-crest) <br>
**Source** · [render.ts L2119](../../src/game/render.ts) · [accents.ts L13](../../src/game/art/accents.ts) · [accents.ts L151](../../src/game/art/accents.ts)

**Next check** · Inspect trigger, interruption and removal with reduced motion and minimum quality. <br>
**Related views** · `ART/MR-V02` `ART/MR-V05` `ART/MR-V06` `ART/MR-V08` `ART/PIP-V03` `ART/PIP-V05` `ART/RI-V02` `ART/EM-V04` `ART/FN-V02`

<a name="switch-garden"></a>
### Skykeep garden · `garden`

Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `title` in Skykeep. Same controlled clock, game state, save and viewport. No separate 3D lens measurement.

[Side by side](Switches.md#garden) · [Before](Views/dd75404-d5d4474f/Switches/garden-before.webp) · [After](Views/dd75404-d5d4474f/Switches/garden-after.webp) · [Run record](Evidence/runs.md#r-e8bf0c418e7a54) · [Index ↑](#index)

A grassy flower bank and the floating castle replace the courtyard behind the same standing model.

**Binding** · [`skykeep.garden`](Skykeep.md#asset-skykeep-garden) <br>
**Source** · [render.ts L412](../../src/game/render.ts) · [render.ts L690](../../src/game/render.ts) · [render.ts L906](../../src/game/render.ts) · [render.ts L1495](../../src/game/render.ts) · [render.ts L2019](../../src/game/render.ts) · [render.ts L2079](../../src/game/render.ts) · [skykeep-opening.ts L116](../../src/game/art/skykeep-opening.ts) · [brushes.ts L28](../../src/game/art/brushes.ts)

**Next check** · Check title timing, first impression, portrait and motion reduction. <br>
**Related views** · `ART/PIP-V02` `ART/PIP-V06` `ART/PIP-V07`

<a name="switch-front"></a>
### Title artwork · `front`

Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `title` in Skykeep. Same controlled clock, game state, save and viewport. No separate 3D lens measurement.

[Side by side](Switches.md#front) · [Before](Views/dd75404-d5d4474f/Switches/front-before.webp) · [After](Views/dd75404-d5d4474f/Switches/front-after.webp) · [Run record](Evidence/runs.md#r-1abf32b732dbf3) · [Index ↑](#index)

The winged wordmark, bright Start button and two smaller controls replace the pale panel.

**Binding** · [`ui.wordmark`](Skykeep.md#asset-ui-wordmark) <br>
**Source** · [game-menu.tsx L62](../../src/components/game/game-menu.tsx) · [game-menu.tsx L139](../../src/components/game/game-menu.tsx)

**Next check** · Review the title with a new player, portrait and landscape, and record the first action. <br>
**Related views** · `ART/PIP-V02` `ART/PIP-V06` `ART/PIP-V07`

<a name="switch-greeting"></a>
### Title greeting · `greeting`

Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `title` in Skykeep. Same controlled clock, game state, save and viewport. No separate 3D lens measurement.

[Side by side](Switches.md#greeting) · [Before](Views/dd75404-d5d4474f/Switches/greeting-before.webp) · [After](Views/dd75404-d5d4474f/Switches/greeting-after.webp) · [Run record](Evidence/runs.md#r-3600ffb21915e2) · [Index ↑](#index)

The courier smiles and raises a paw on the same title clock, with the production skin in both views.

**Binding** · [`hero.greeting`](Skykeep.md#asset-hero-greeting) <br>
**Source** · [pip.ts L86](../../src/game/art/pip.ts)

**Next check** · Check the silhouette, feet, hands, facial response and interruptions in motion on phone and controller. <br>
**Related views** · `ART/PIP-V01` `ART/PIP-V02` `ART/PIP-V03` `ART/PIP-V04` `ART/PIP-V05` `ART/PIP-V06` `ART/PIP-V07`

<a name="switch-panels"></a>
### Pause and settings · `panels`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `pause` in Skykeep. Same controlled clock, game state, save and viewport. No separate 3D lens measurement.

[Side by side](Switches.md#panels) · [Before](Views/dd75404-d5d4474f/Switches/panels-before.webp) · [After](Views/dd75404-d5d4474f/Switches/panels-after.webp) · [Run record](Evidence/runs.md#r-3d18a4ad750b22) · [Index ↑](#index)

The selected row, paper frame and separate button outlines stand out against the shaded hub.

**Binding** · [`M2-G05`](Shared-assets.md#asset-m2-g05) · [`ui.panels`](Shared-assets.md#asset-ui-panels) <br>
**Source** · [game-menu.tsx L94](../../src/components/game/game-menu.tsx) · [game-menu.tsx L142](../../src/components/game/game-menu.tsx)

**Next check** · Read text and focus at 360 px wide, both orientations, muted and with assistive settings. <br>
**Related views** · `ART/SK-V06` `ART/MR-V07` `ART/PIP-V05` `ART/PIP-V06` `ART/FN-V03`

<a name="switch-tally"></a>
### In-play display · `tally`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `at-75` in Skykeep. Same visit, pose, save, recorded projection and view.

[Side by side](Switches.md#tally) · [Before](Views/dd75404-d5d4474f/Switches/tally-before.webp) · [After](Views/dd75404-d5d4474f/Switches/tally-after.webp) · [Run record](Evidence/runs.md#r-72219bf9d45ca4) · [Index ↑](#index)

The gold crest count, coin tally, segmented life marks and pause control retain the play area.

**Binding** · [`ui.icons`](Shared-assets.md#asset-ui-icons) · [`ui.tally`](Shared-assets.md#asset-ui-tally) <br>
**Source** · [hud.tsx L37](../../src/components/game/hud.tsx)

**Next check** · Read text and focus at 360 px wide, both orientations, muted and with assistive settings. <br>
**Related views** · `ART/SK-V06` `ART/MR-V07` `ART/PIP-V05` `ART/PIP-V06` `ART/FN-V03`

<a name="switch-book"></a>
### Course Journal · `book`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `journal` in Skykeep. Same controlled clock, game state, save and viewport. No separate 3D lens measurement.

[Side by side](Switches.md#book) · [Before](Views/dd75404-d5d4474f/Switches/book-before.webp) · [After](Views/dd75404-d5d4474f/Switches/book-after.webp) · [Run record](Evidence/runs.md#r-07757f65e8b404) · [Index ↑](#index)

The illustrated zone strip is retained. The parchment colors, selected row and border change.

**Binding** · [`ui.book`](Shared-assets.md#asset-ui-book) <br>
**Source** · [game-menu.tsx L141](../../src/components/game/game-menu.tsx) · [campaign-journal.tsx L41](../../src/components/game/campaign-journal.tsx)

**Next check** · Read goals, per-crest states and next objective in a fresh and returning session. <br>
**Related views** · `ART/SK-V05` `ART/MR-V05` `ART/PIP-V05` `ART/FN-V02` `ART/FN-V03`

<a name="switch-prize"></a>
### Crest card · `prize`

All five areas · **Implemented** · **Technically verified** · **Visually reviewed** at `top` in Meadow Rise. Same controlled clock, game state, save and viewport. No separate 3D lens measurement.

[Side by side](Switches.md#prize) · [Before](Views/dd75404-d5d4474f/Switches/prize-before.webp) · [After](Views/dd75404-d5d4474f/Switches/prize-after.webp) · [Run record](Evidence/runs.md#r-89309d20d9ec87) · [Index ↑](#index)

The reward moves left, so the model and landing disc remain visible. The saved count stays one.

**Binding** · [`ui.prize`](Shared-assets.md#asset-ui-prize) <br>
**Source** · [game-menu.tsx L140](../../src/components/game/game-menu.tsx)

**Next check** · Identify saved, pending and unsafe departure states, then retry and reopen. <br>
**Related views** · `ART/SK-V05` `ART/MR-V05` `ART/MR-V08` `ART/PIP-V05` `ART/FN-V02`

<a name="switch-ending"></a>
### Victory and collection · `ending`

Skykeep, Crown of Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `collection` in Skykeep. Same controlled clock, game state, save and viewport. No separate 3D lens measurement.

[Side by side](Switches.md#ending) · [Before](Views/dd75404-d5d4474f/Switches/ending-before.webp) · [After](Views/dd75404-d5d4474f/Switches/ending-after.webp) · [Run record](Evidence/runs.md#r-00103db0f3d609) · [Index ↑](#index)

The framed sixteen-seal card and the medal are both visible after the image finishes decoding.

**Binding** · [`ui.ending`](Crown-of-Skykeep.md#asset-ui-ending) <br>
**Source** · [victory.tsx L65](../../src/components/game/victory.tsx) · [victory.tsx L89](../../src/components/game/victory.tsx)

**Next check** · Test recognition of restored and complete states in hand, plus both credits pages and skip with a physical controller. <br>
**Related views** · `ART/FN-V02` `ART/FN-V03`

<a name="switch-credits"></a>
### Credits · `credits`

Skykeep, Crown of Skykeep · **Implemented** · **Technically verified** · **Visually reviewed** at `credits` in Skykeep. Same controlled clock, game state, save and viewport. No separate 3D lens measurement.

[Side by side](Switches.md#credits) · [Before](Views/dd75404-d5d4474f/Switches/credits-before.webp) · [After](Views/dd75404-d5d4474f/Switches/credits-after.webp) · [Run record](Evidence/runs.md#r-7f6f6f152f3b67) · [Index ↑](#index)

The first credits sheet gains a framed header and two gold-edged controls.

**Binding** · [`ui.credits`](Crown-of-Skykeep.md#asset-ui-credits) <br>
**Source** · [victory.tsx L34](../../src/components/game/victory.tsx)

**Next check** · Test recognition of restored and complete states in hand, plus both credits pages and skip with a physical controller. <br>
**Related views** · `ART/FN-V02` `ART/FN-V03`
