# STARSTEP · Visibility, camera and gestures

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · [Meadow Rise](Meadow-Rise.md) · [Ring Isles](Ring-Isles.md) · [Ember Stair](Ember-Stair.md) · [Crown of Skykeep](Crown-of-Skykeep.md)

[Alignment report](Priority-5-Alignment.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Qualification](Qualification.md)

**21 December 2026 · Integrated M3 · `9d41e95`.** The startup worker is part of the source. The isolated build produced 70 files. The 59 focused tests, type check and changed-file lint passed. Startup timing, hardware qualification and acceptance remain open. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Opening textures](Shared-assets.md#opening-worker).

**Illustrated comparisons · 084ea9b · 20 December 2026 Chicago · 21 December UTC**

[Open the ten illustrated comparisons](Illustrated-comparisons.md). The playable shortcuts are part of the full local evidence package. The repository gallery is a static reference.

**From the regular game.** In **Settings → Compare changes → Production**, choose **Visibility, camera and gestures** for all seven changes or choose one by name. Enable **Switch during play**. Press **B** or tap the switch on the same route. The Before view for these options keeps the illustrated M3 world, production Pip and the earlier interaction work. A single option isolates just that change. The default campaign shows all seven.

The seven controls below extend the [41 existing art treatments](Treatments.md). They reuse the [production inventory](Records/dd75404-d5d4474f/Production-inventory.json). No new asset order, crest, route, move, input mapping, gesture threshold or save format was introduced.

## What changed

**Implemented · Technically verified · Visually reviewed in the named views.** Each row links to its affected assets, source, receipts and next observation. Physical verification is Planned. Campaign qualification and acceptance are Deferred. Neither a screenshot nor a software result records Henry’s approval.

| Comparison | Effect | Related inventory IDs | Editable source | Examples | Still open |
| --- | --- | --- | --- | --- | --- |
| [Courtyard sightlines](Illustrated-comparisons.md#home) · `courtyardView` | A wider view separates the coin and Ring plaque on arrival. The restored crown has headroom above all sixteen seals. The portrait tally shares the top row. | `skykeep.gate.face`, `pickup.coin`, `restoration.diadem`, `ui.tally` | [route-view.ts](../../src/game/route-view.ts) · [render.ts](../../src/game/render.ts) · [hud.tsx](../../src/components/game/hud.tsx) · [skykeep-hud.css](../../src/components/game/skykeep-hud.css) | [show02](Evidence/runs.md#r-dbc1de44551f7d) · [show07](Evidence/runs.md#r-a8c8436b608e23) · [show08](Evidence/runs.md#r-13247c20a2ab1f) · [show13](Evidence/runs.md#r-9efbebc5946c17) | Recheck the west turn under manual input and on narrow physical screens. |
| [Gate approach](Illustrated-comparisons.md#gate) · `gateView` | The gate keeps its enamel leaf above Pip when the lower sign fades. The nearby prompt still names the destination. | `marker.gate`, `skykeep.gate.face` | [camera-cover.ts](../../src/game/camera-cover.ts) · [render.ts](../../src/game/render.ts) | [show02](Evidence/runs.md#r-dbc1de44551f7d) · [clear14](Evidence/runs.md#r-35b8118717874e) | Observe whether first-time players find Meadow without help. |
| [Clear return path](Illustrated-comparisons.md#warning) · `returnNotice` | The pending crest and Retry save move to the side below the gate. The same button clears the warning after a successful write. | `ui.warning`, `skykeep.gate.crown`, `skykeep.seal.pending` | [hud.tsx](../../src/components/game/hud.tsx) · [skykeep-hud.css](../../src/components/game/skykeep-hud.css) | [show07](Evidence/runs.md#r-a8c8436b608e23) · [show08](Evidence/runs.md#r-13247c20a2ab1f) · [show12](Evidence/runs.md#r-ad072b71ddaa16) · [show14](Evidence/runs.md#r-6f06d939a11aa5) · [clear17](Evidence/runs.md#r-e7244abe34fc00) | Check safe areas, longer text, view rotation and blocked storage on devices. |
| [Shuttle approach](Illustrated-comparisons.md#approach) · `ringView` | A narrow view opens up around the fixed shuttle lane. Pip can see the lip, direction marks and far platform above the touch guidance. | `ring.moving.island`, `prop.cloud.mover.rim`, `ring.stripes`, `ui.controls` | [route-view.ts](../../src/game/route-view.ts) · [render.ts](../../src/game/render.ts) | [show02](Evidence/runs.md#r-dbc1de44551f7d) · [clear15](Evidence/runs.md#r-6b6ac963846812) | Observe both directions, camera overrides and moving-platform timing in hand. |
| [Landing camera](Illustrated-comparisons.md#impact) · `steady` | A repeated draw of one landing uses one impact offset. A stationary redraw stops compounding the Timber offset. Reduced motion suppresses the added shake. | `renderer.contact`, `hero.contact`, `fx.landing`, `meadow.catch` | [route-view.ts](../../src/game/route-view.ts) · [render.ts](../../src/game/render.ts) · [course-framing.ts](../../src/game/course-framing.ts) | [show03](Evidence/runs.md#r-8c76039a833881) · [show04](Evidence/runs.md#r-f64e70b43577a5) · [show05](Evidence/runs.md#r-213087f99d5d4b) · [show11](Evidence/runs.md#r-431ec455452558) · [clear09](Evidence/runs.md#r-0bfe508f62d3bf) · [clear12](Evidence/runs.md#r-d1d0202c0d38c7) | Confirm prediction and comfort at normal speed with both camera modes. |
| [Gesture feedback](Illustrated-comparisons.md#thumb) · `thumb` | The rim tracks a press outside a thumb-sized mask. Dive gives a short Run first cue above the same button. Hold and combined actions use distinct outlines. | `ui.controls` | [touch-layer.tsx](../../src/components/game/touch-layer.tsx) · [touch-layer.css](../../src/components/game/touch-layer.css) | [show09](Evidence/runs.md#r-3fca37a74eceac) · [show10](Evidence/runs.md#r-6dfd628d639d6f) | Verify reach and comprehension with real thumbs and assistive settings. |
| [Sunwing medal](Illustrated-comparisons.md#medal) · `medalView` | The existing gold crest fills the medal slot until the Sunwing illustration is ready. The continue button stays in place. | `ui.medal`, `ui.ending`, `restoration.collection` | [victory.tsx](../../src/components/game/victory.tsx) · [victory.css](../../src/components/game/victory.css) | [show01](Evidence/runs.md#r-b82f13fda09da2) · [show06](Evidence/runs.md#r-3bc624a977b37b) | Observe ordinary collection on a cold phone and after returning from Crown. |

The [comparison panel](../../src/components/game/compare-panel.tsx) and [selection rules](../../src/game/production.ts) define the seven individual options and one group. The gallery names the change to look for. The receipt list records whether the capture used the group or an isolated option. The [full change set](Evidence/sources.md#r-5f23fb2b948ac9) preserves the comparison against dd75404.

<a name="camera"></a>
## Camera and route visibility

**Arrival.** [At sixteen saved](Illustrated-comparisons.md#home) the upper wall fits under the skyline. [At the west gate](Illustrated-comparisons.md#gate) the enamel survives the name plate fade. The view releases on the [west turn](Views/084ea9b-e919bfa0/west.webp) and eases out for manual look. The guard checks Pip, the ground below the boots and the clear camera path. A blocked view keeps the existing safe framing. The lens stays unchanged.

**Landings.** [Before boarding](Illustrated-comparisons.md#approach) and [on the shuttle](Illustrated-comparisons.md#board), the narrow-screen camera uses the fixed lane to frame the target. Across 26 paired route states with landing stabilization selected, the Before camera changed on 10 immediate redraws and the After camera changed on none. All five dedicated Free samples in [show11](Evidence/runs.md#r-431ec455452558) reproduced the difference. The five [courtyard-only comparisons](Evidence/runs.md#r-9efbebc5946c17) keep the landing fix off on both sides. Two of those repeated views moved on both sides. They are excluded from the stabilization result.

**Timber.** [Six recorded steps before the reward](Illustrated-comparisons.md#timber), the landing disc marks the platform. [Contact](Views/084ea9b-e919bfa0/timber-contact.webp) is on support 20. The preceding build caught a short jump on support 15 in [Free](Evidence/runs.md#r-0bfe508f62d3bf) and examined the last six steps of the [Smart Follow approach](Evidence/runs.md#r-d1d0202c0d38c7). No jump tuning followed. Predicting the landing without coaching is a separate question.

<a name="input"></a>
## Touch and return feedback

**Gesture feedback.** In [the masked comparison](Illustrated-comparisons.md#thumb), the dark circle simulates a centered 64 CSS pixel thumb. The first sampled press drew the progress arc. The measured inner diameters were 72.69 and 71.75 CSS pixels. The hint cleared the mask by 2.54 and 2.00 CSS pixels. Hold keeps a solid ring. The [slide to Jump](Views/084ea9b-e919bfa0/slide.webp) has a dashed outline. The split press cue remains with motion reduction. [Smaller display](Views/084ea9b-e919bfa0/small.webp) · [Held Dive](Views/084ea9b-e919bfa0/dive.webp). These measurements do not predict the reach of a real hand.

**Return.** [Top of the Rise](Illustrated-comparisons.md#warning) showed one earned and zero saved after a deliberately dropped write. [Retry save](Views/084ea9b-e919bfa0/cleared.webp) brought the saved count to one in the sampled desktop, portrait and [short landscape](Views/084ea9b-e919bfa0/short.webp) returns. The button remained at least 44 CSS pixels high. [Ember Reds](Illustrated-comparisons.md#optional) stayed pending in the separate 16 earned, 15 saved case. The restored world still showed the earlier saved victory. This trial stopped before retry.

**Medal.** The [held request](Illustrated-comparisons.md#medal) shows the same completion state at both settings. A 15-crest test slot was derived from a prior 16-crest save by omitting Lookout. Its normal award triggered the card. The [1280 × 420 illustration](Views/084ea9b-e919bfa0/settled.webp) replaced the existing gold crest without moving the button or its focus in the two sampled layouts.

<a name="proof"></a>
## Focused checks

The [24 targeted tests](Evidence/runs.md#r-694d8216a78177), [type check](Evidence/runs.md#r-551e96a4f8700f), [source lint](Evidence/runs.md#r-76116a1d1b7835) and [integrated build](Evidence/runs.md#r-29f2175a8a9a70) cover the pinned copy. The [main](Evidence/runs.md#r-4cb4f4b69be8f1) and [editable production](Evidence/runs.md#r-f3b3d2c1df648b) trees each passed the focused tests and their own type check. The editable copies retain additional work. The [gallery check](Evidence/runs.md#r-4a878f4d31e9e4) inspected all 20 embedded images and the layout at five viewport sizes.

Fourteen focused Chrome sessions produced 35 matched states. Each pair preserved game state, saved bytes, elapsed time, viewport and the production art identity. 31 route pairs also compared projection. The two remaining gesture pairs and two medal pairs compare overlays. The ten examples in the gallery are a selection. Phone dimensions are simulated. The cases use controlled input and isolated slots. Some start with saved progress from an earlier M3 run. The resulting states do not constitute new end-to-end runs.

| Receipt | Selected control | Camera and viewport | Pairs | Bounded observation |
| --- | --- | --- | --- | --- |
| [show01](Evidence/runs.md#r-b82f13fda09da2) | `medalView` | Smart Follow · 1280 × 800 | 1 | Sunwing held on the desktop reward card, then decoded. |
| [show02](Evidence/runs.md#r-dbc1de44551f7d) | `clarity` | Smart Follow · 390 × 844 | 6 | Keyboard route at a phone viewport. Coin, gate, takeoff and boarding. |
| [show03](Evidence/runs.md#r-8c76039a833881) | `clarity` | Smart Follow · 390 × 844 | 3 | Entered Meadow from a recorded eight-crest slot. Long jump to deck and reward. |
| [show04](Evidence/runs.md#r-f64e70b43577a5) | `clarity` | Smart Follow · 1280 × 800 | 3 | Entered Ember from eleven saved. Basalt landing near lava and the wall route. |
| [show05](Evidence/runs.md#r-213087f99d5d4b) | `clarity` | Smart Follow · 1280 × 800 | 3 | Entered Crown from fifteen saved. Stops at the approach to the carriages. |
| [show06](Evidence/runs.md#r-3bc624a977b37b) | `medalView` | Free · 390 × 844 | 1 | Delayed Sunwing image on a narrow reward card. |
| [show07](Evidence/runs.md#r-a8c8436b608e23) | `clarity` | Smart Follow · 1280 × 800 | 2 | First crest, dropped write, retry and a separately restored full save. |
| [show08](Evidence/runs.md#r-13247c20a2ab1f) | `clarity` | Free · 390 × 844 | 2 | Same test in Free with a phone viewport. |
| [show09](Evidence/runs.md#r-3fca37a74eceac) | `thumb` | Smart Follow · 390 × 844 | 1 | Simulated contacts and occlusion in Smart Follow. |
| [show10](Evidence/runs.md#r-6dfd628d639d6f) | `thumb` | Free · 360 × 640 | 1 | Smaller screen, Free, simulated contacts and occlusion. |
| [show11](Evidence/runs.md#r-431ec455452558) | `steady` | Free · 390 × 844 | 5 | Free camera. Five Ring states drawn again at the same instant. |
| [show12](Evidence/runs.md#r-ad072b71ddaa16) | `clarity` | Smart Follow · 640 × 360 | 1 | Dropped first write, short landscape display and retry. |
| [show13](Evidence/runs.md#r-9efbebc5946c17) | `courtyardView` | Smart Follow · 390 × 844 | 5 | Courtyard alone. Fountain jump, bank, west turn and leaf path. |
| [show14](Evidence/runs.md#r-6f06d939a11aa5) | `clarity` | Smart Follow · 1280 × 800 | 1 | Final optional trip from a saved victory. Ember Reds left pending at home. |

**Local launch.** The [regular game link](Evidence/runs.md#r-2d9dc51d150406) opened the production file from the first gallery. The [shortcut check](Evidence/runs.md#r-131f711fd83342) followed the eight distinct comparison settings from the updated gallery. Every choice kept production Pip, started at the expected setting and switched After → Before → After using B and the on-screen button.

The [Evidence index](Records/084ea9b-e919bfa0/Refinements.json) maps the source, build, pins, exact screenshot files, controls, original reports and all 35 paired states. Historic [campaign](Qualification.md), [performance](Performance.md), [recovery](Save-recovery.md) and [accessibility](Interaction.md) results keep their own revision. Qualification is paused by request. No physical device, controller, independent-player or owner verdict has been added.

## Source and evidence history

**Illustrated comparison · 084ea9b.** `084ea9b2a35a66fe2834ea00081df62c72989af6` · 69-file output `e919bfa01d565a38ae39f21c0dce5d6b4bacd4693b72e95276749ff8c85dd25e`. [Build inventory](Evidence/runs.md#r-049e8e63f45ab1) · [Local package record](README.md#play) · [File check](Evidence/runs.md#r-dc4ef9a4bef112). Portable SHA-256 `295f502d7c9e3e02453086a15871237848d23e80e5b282142e64e71b078d4729` · 5,274,939 bytes. The portable file ran in a clean local browser profile in Free. It loaded the production rig, offered the seven options, accepted movement and switched After → Before → After.

**Earlier · e048822.** `e04882293c3a863236c1b4310597124743495259` · 69-file output `2183a91a27d771259e1b474efaac1f6840b1a082863b54c9ad912332756969bd`. [Build inventory](Evidence/runs.md#r-dfc060d1ecfe90) · [Local package record](README.md#versions) · [File check](Evidence/runs.md#r-8f521fe1636a7a). Portable SHA-256 `d76de9648f7f784318671cb0db0308de90eb39de945ee5ba8444a0906a27fbdd` · 5,274,115 bytes. The first six changes share their source with the current review. The later revision adds the medal option. The earlier portable test covers Smart Follow. An early [movement probe](Evidence/runs.md#r-eb586498b3114a) pressed before Pip settled. The repeat waited for ground contact.

**Retained exceptions.** The first six changes had 16 successful focused cases and two incomplete attempts. [The first Timber probe](Evidence/runs.md#r-8ca40f9ca031b5) looked for the normal play switch on a reward card. [The repeat](Evidence/runs.md#r-d1d0202c0d38c7) used the inline control. [A resumed Crown crossing](Evidence/runs.md#r-7062f65f151aea) had 6 health where the comparison expected 8. The phase and cause remain unresolved. [Earlier](Evidence/runs.md#r-f8dc5e536cf426) and [current checkpoint views](Evidence/runs.md#r-213087f99d5d4b) cover the approach only.

**Earlier illustrated baseline · dd75404.** `dd75404e6adb2398380b380a6ca2991f466ea6bb` · output `d5d4474fa3970593c69db1fb26ca33a92da397ece1642f429d6543aa3212c162` · [Earlier M3 · dd75404](README.md#versions). The [earlier production record](Records/dd75404-d5d4474f/Identity.json) and [original art comparisons](Switches.md) stay paired with those files. M2 remains historical only.

The [working copy record](Evidence/sources.md#r-87594c297a42f4) lists 14 affected paths in each editable tree and the predecessor hashes. Five separate startup files remain in progress, with shared renderer edits preserved. [Validation](Records/084ea9b-e919bfa0/Validation.json) checks these against the local source, game files, assets and receipts. The same 23 separately packaged art and media resources match dd75404 byte for byte. The art notice has different line endings with equivalent text. The original Crown study remains a source reference.
