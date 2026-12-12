# M2 art evidence map

22 groups · 23 separate cases · 57 asset IDs · 5 coverage questions

Evidence planning and isolated studies. No production approvals. Owner review is separate from capture coverage.

Capture the renderer, profile, SHA, asset hash, viewport, DPR, save and crest state, course, input, pose, camera, tick and known issues. Pair color and grayscale. Record sequences for movement and check low and default profiles where relevant.

The IDs and pass criteria come from [the contract](../../STARSTEP-Art-Production-Contract-v0.4.md). The [live index](../../index.json) defines related camera views. The [register](../../asset-craft-sheets/data/asset-craft-register.proposed.csv) supplies asset links. Lead roles are proposed. A context link supplies staging evidence only. Every production decision remains open.

Use [the case table](art-evidence.csv) to filter by lead and [the asset links](asset-links.csv) to filter by individual ID. The [JSON map](art-evidence.json) lists every camera filename in the separate GEOM directory of the evidence package.

## Skykeep

### ART/SK-V01 · Find Meadow

Grounded arrival; directional cue and west route readable, including portrait where gate center may be out of frame. Fail if blocked onboarding.

**[Context](../../../verification/m2-camera-hud-review.md)** · The west route leads around K03. G1 can start outside the portrait frame.

**Next evidence** · Trace the grounded west bypass to the prompt with the direction cue visible at default and low quality. Lead role — Level art.

- Route or scope — SK-R01
- Related geometry — GEOM/SK-V01, GEOM/SK-V01B
- Assets — `terrain.grass.crown`, `prop.keep.wall`, `prop.keep.arch`, `prop.keep.tower`, `prop.keep.crenellation`, `prop.keep.window`, `prop.keep.banner`, `prop.keep.fountain`, `prop.meadow.tree.01`, `marker.gate`, `marker.practice`
- Proposed deferrals or removals — prop.keep.crenellation, prop.keep.window
- Open questions — M2-G02

### ART/SK-V02 · Read the crates

Crate approach; all intended step edges and next safe landing apparent. Fail false foothold.

**[Context](../../../verification/m2-camera-hud-review.md)** · K04 to K06 form the climbing line. The top of the next crate must read as support.

**Next evidence** · Follow the ascent beside the wall. Show the next safe top during each approach, jump and landing. Lead role — Level art.

- Route or scope — SK-R03
- Related geometry — GEOM/SK-V02
- Assets — `terrain.stone.cap`, `prop.keep.stairs`, `prop.shared.crate`, `prop.shared.stone.trim`

### ART/SK-V03 · Land on the roof

Roof crest ledge; wall, feet and edge legible. Fail clip/visual support mismatch.

**[Context](../../../verification/m2-camera-hud-review.md)** · The K07 ledge sits against the facade. The fixed target projection cannot verify foot contact.

**Next evidence** · Capture the final jump, both soles on the edge, pickup and a close camera turn against the wall. Lead role — Level art.

- Route or scope — SK-R03
- Related geometry — GEOM/SK-V03
- Assets — `terrain.stone.cap`, `terrain.stone.face`, `prop.keep.wall`, `prop.keep.tower`, `prop.keep.roof`, `prop.keep.stairs`, `prop.keep.crenellation`, `prop.shared.crate`, `prop.shared.post`, `prop.shared.stone.trim`, `pickup.crest`
- Proposed deferrals or removals — prop.keep.crenellation

### ART/SK-V04 · Understand the gates

Locked/unlocked gates; distinct silhouettes, symbols, requirements and names without hue. Fail implied walk-through wall.

**[Study](../../specimens/meadow-pass/Meadow.pdf)** · Meadow page 2 studies the marker finish. A single arch cannot demonstrate all lock states.

**Next evidence** · Show G1, G2 and G3 at 0, 1 and 3 crests. Test symbols, names and costs without hue and keep the wall solid. Lead role — Environment and UI.

- Route or scope — SK-R01
- Related geometry — No direct alias
- Assets — `prop.keep.wall`, `prop.keep.arch`, `prop.keep.window`, `prop.keep.banner`, `prop.shared.lantern`, `marker.gate`, `ui.icons`, `audio.interact`
- Proposed deferrals or removals — prop.keep.window, prop.shared.lantern

### ART/SK-V05 · Restore the facade

Four matched return-pose captures: (1) nothing earned; (2) earned but unsaved (pending seal); (3) confirmed durable; (4) return with a denied save, retaining session progress without a false saved seal/label (include previously lit seal if applicable). Fail false durability, lost warning or ambiguous changes; verify beacon remains lit if any other seal is durable.

**[Matched study](README.md)** · Four matched states, separate signed and inlay views, plus HUD, retry, journal and reload evidence. Portrait HUD overlaps the facade.

**Next evidence** · Review the lost sightlines, pending corners and durable fill on devices. Recheck warning and reload with approved art. Lead role — Art and save QA.

- Route or scope — SK-R02 + SK-R04
- Related geometry — GEOM/SK-V06 (written follow-up only)
- Assets — `prop.keep.wall`, `prop.keep.beacon`, `prop.keep.seal.unlit`, `prop.keep.seal.lit`, `fx.crest`

### ART/SK-V06 · Read the arrival HUD

Desktop, portrait, landscape arrival with HUD/touch. Fail hidden approach or controls.

**[Study](README.md)** · This study covers stationary return with the actual HUD and touch controls. First-time onboarding is separate.

**Next evidence** · Record first arrival through the west bypass on desktop and both phone orientations. Check controls, cue and landing. Lead role — UI and touch QA.

- Route or scope — SK-R01
- Related geometry — GEOM/SK-V01, GEOM/SK-V01B
- Assets — `prop.keep.arch`, `prop.keep.banner`, `prop.keep.fountain`, `prop.shared.rail`, `marker.return`, `marker.gate`, `ui.wordmark`, `ui.icons`, `ui.font`, `audio.keep.ambience`
- Proposed deferrals or removals — prop.shared.rail
- Open questions — M2-G05

### ART/SK-V07a · Turn in the wall lane

Two separately required subcases: `ART/SK-V07a` wall lane (both contacts, camera turn/reset/escape, no false wall); `ART/SK-V07b` optional long-jump pad launch/landing/recovery (KP05 tree clearance, honest takeoff and landing). Neither capture can satisfy the other.

**[Context](../../../verification/m2-camera-hud-review.md)** · KP06 and KP07 face one another. A static wall view cannot prove escape.

**Next evidence** · Show both wall contacts, kicks, camera turn, reset and escape. Check that decorative walls never suggest support. Lead role — Movement QA.

- Route or scope — SK-R06
- Related geometry — GEOM/SK-V04
- Assets — `terrain.stone.cap`, `terrain.stone.face`, `prop.shared.stone.trim`, `marker.practice`, `audio.interact`

### ART/SK-V07b · Clear the practice gap

Two separately required subcases: `ART/SK-V07a` wall lane (both contacts, camera turn/reset/escape, no false wall); `ART/SK-V07b` optional long-jump pad launch/landing/recovery (KP05 tree clearance, honest takeoff and landing). Neither capture can satisfy the other.

**[Context](../../../verification/m2-camera-hud-review.md)** · The KP05 landing has a tree clearance check separate from the wall lane.

**Next evidence** · Record the KP04 launch stripe, leap, KP05 contact and a deliberate miss with recovery. Check tree clearance. Lead role — Movement QA.

- Route or scope — SK-R05
- Related geometry — GEOM/SK-V05
- Assets — `terrain.wood.deck`, `terrain.wood.support`, `prop.meadow.tree.01`, `marker.practice`, `audio.interact`

## Meadow Rise

### ART/MR-V01 · Enter Meadow

Entry, first terrace, actual enemy and breadcrumb. Fail if safe next top or enemy indistinct.

**[Study](../../specimens/meadow-pass/Meadow.pdf)** · Meadow pages 1, 3 and 4 show arrival and the post overlap. This map does not include the separately reported signed pair.

**Next evidence** · Attach the signed pair and patrol sequence. Check coin, critter and first terrace, then record D8 by filename. Lead role — Level art.

- Route or scope — MR-R01
- Related geometry — GEOM/MR-V01
- Assets — `terrain.grass.crown`, `terrain.soil.skirt`, `prop.meadow.tree.01`, `prop.meadow.tree.02`, `prop.meadow.shrub`, `prop.meadow.flower.clump`, `prop.meadow.orchard.marker`, `pickup.coin`, `actor.moss-critter`, `marker.checkpoint`, `audio.meadow.ambience`
- Proposed deferrals or removals — prop.meadow.flower.clump
- Open questions — M2-G02

### ART/MR-V02 · Read jump height

Full/short jump and edge with actual feet/contact marker. Fail false contact.

**[Study](../../specimens/art-02/evidence/GEOM-MR-V02-airborne-A.png)** · The archived airborne study supplies a single pose. The two jump arcs still need the same edge.

**Next evidence** · Capture short and full arcs, takeoff, apex, contact and the feet marker against the real platform top. Lead role — Movement QA.

- Route or scope — MR-R01
- Related geometry — GEOM/MR-V02
- Assets — `terrain.grass.crown`, `terrain.soil.skirt`, `actor.moss-critter`, `fx.landing`
- Open questions — M2-G03

### ART/MR-V03 · Follow red pickups

Red branch approach and high airborne view; ordinary/red shapes and timber/grass distinguishable in grayscale.

**[Study](../../specimens/meadow-pass/Meadow.pdf)** · Meadow page 2 covers deck paint. The high route needs a moving grayscale comparison.

**Next evidence** · Traverse the timber ascent. Distinguish red and ordinary pickups by shape above grass and wood through the apex. Lead role — Level art.

- Route or scope — MR-R03
- Related geometry — GEOM/MR-V03
- Assets — `terrain.wood.deck`, `terrain.wood.support`, `prop.shared.post`, `prop.meadow.timber.frame`, `prop.meadow.bridge.trim`, `pickup.coin`, `pickup.coin.red`, `pickup.crest`, `fx.pickup`, `audio.pickup`
- Proposed deferrals or removals — prop.meadow.bridge.trim

### ART/MR-V04 · Find the hedge shelf

Hedge discovery, safe reverse traversal, no collidable-looking vegetation or occluded landing.

**[Study](../../specimens/moss-study/Moss.pdf)** · Moss page 4 compares ten placements with eight supported centers. Two proposed trees lie west of M05.

**Next evidence** · Show both directions to M06. Compare exclusions, supported foliage, sand and the M03 edge tree without hiding landings. Lead role — Environment art.

- Route or scope — MR-R02
- Related geometry — GEOM/MR-V04
- Assets — `terrain.soil.skirt`, `prop.meadow.tree.01`, `prop.meadow.tree.02`, `prop.meadow.tree.03`, `prop.meadow.hedge`, `prop.meadow.shrub`, `prop.meadow.rock`
- Proposed deferrals or removals — prop.meadow.rock
- Open questions — M2-G01

### ART/MR-V05 · Read the summit return

Summit crest, enabled portal, Continue/Return and durable/pending feedback. Fail ambiguous destination.

**[Context](../../../verification/m2-camera-hud-review.md)** · The locked camera target lies outside interaction range. The prompt needs a closer observation.

**Next evidence** · Record summit pickup and portal enablement. Compare Continue, Return and a denied write through the next screen. Lead role — Art and save QA.

- Route or scope — MR-R05
- Related geometry — GEOM/MR-V05
- Assets — `prop.shared.post`, `prop.shared.lantern`, `prop.meadow.tree.03`, `prop.meadow.summit.altar`, `pickup.crest`, `marker.return`, `fx.crest`, `ui.icons`, `audio.pickup`
- Proposed deferrals or removals — prop.shared.lantern

### ART/MR-V06 · Recover at checkpoints

Fall/recovery, C1/C2 state and camera settle. Fail apparent checkpoint downgrade or lost cue.

**[Context](../../../verification/m2-camera-hud-review.md)** · The recovery shot concerns rank and camera settling. Timber Trail has a separate art ID.

**Next evidence** · Fall after C1 and C2. Record cue, respawn and settled camera. Revisit C1 after C2 to test rank protection. Lead role — Movement QA.

- Route or scope — MR-R01
- Related geometry — GEOM/MR-V07
- Assets — `actor.moss-critter`, `marker.checkpoint`, `fx.checkpoint`, `ui.icons`, `audio.interact`, `audio.recovery`

### ART/MR-V07 · Steer and jump on touch

Portrait and landscape two-finger action; low/default profile. Fail obscured landing or unreachable controls.

**[Study](../../specimens/meadow-pass/Meadow.pdf)** · Meadow page 3 shows a touch layout. The overlay alone cannot prove two-finger control.

**Next evidence** · Hold steer while jumping and turning. Record physical portrait and landscape at default and low quality. Lead role — Touch QA.

- Route or scope — MR-R01
- Related geometry — No direct alias
- Assets — `ui.icons`, `ui.font`, `audio.meadow.ambience`
- Open questions — M2-G05

### ART/MR-V08 · Brake on Timber Trail

Timber Trail run-up, first grounded landing, brake zone, safe missed jump and catch apron. Fail misleading decking or overshoot cue.

**[Study](../../specimens/meadow-pass/Meadow.pdf)** · Meadow pages 5 and 6 cover launch, contact and the catch. A human braking check remains outstanding.

**Next evidence** · Run through the MP03 stripe and edge to MP04. Record first contact, braking after Continue, a miss and the apron. Lead role — Movement QA.

- Route or scope — MR-R04
- Related geometry — GEOM/MR-V06
- Assets — `terrain.grass.crown`, `terrain.soil.skirt`, `terrain.wood.deck`, `terrain.wood.support`, `prop.shared.rail`, `prop.meadow.tree.01`, `prop.meadow.flower.clump`, `prop.meadow.timber.frame`, `prop.meadow.bridge.trim`, `prop.meadow.orchard.marker`, `pickup.crest`, `marker.practice`
- Proposed deferrals or removals — prop.shared.rail, prop.meadow.flower.clump, prop.meadow.bridge.trim
- Open questions — M2-G03

## Pip

### ART/PIP-V01 · Model and palette

Single sculpt neutral views, exact contact and canonical materials.

**[Reference](../../specimens/pip-craft/Pip.pdf)** · Pip pages 1 and 2 are the approved ART-01 reference. The production mesh still needs review.

**Next evidence** · Match one authored model to the accepted views, palette, four expressions, tail root and neutral sole datum. Lead role — Character art.

- Route or scope — Studio
- Related geometry — No direct alias
- Assets — `hero.pip`

### ART/PIP-V02 · Keep Pip in view

Near/normal/far clipped gameplay camera; silhouette not hidden except deliberate existing close-wall handling.

**[Study](../../specimens/pip-craft/Pip.pdf)** · Pip page 3 studies screen size. The close-wall transition remains to be shown.

**Next evidence** · Record near, normal and far cameras. Follow the wall clip and recovery in profile and from behind. Lead role — Character and camera.

- Route or scope — SK-R03
- Related geometry — No direct alias
- Assets — `hero.pip`

### ART/PIP-V03 · Interrupt the actions

All supported movement/contact actions and clip interruptions, including bonk.

**[Contract](../../pip-v0.3/data/pip-animation-contract.csv)** · The animation schedule names 18 clips. The reference model is static.

**Next evidence** · Record each action and transition on the final rig, including cancelled actions, wall kicks, bonk and recovery. Lead role — Animation.

- Route or scope — 18 clips
- Related geometry — No direct alias
- Assets — `hero.pip`, `fx.landing`, `audio.move`

### ART/PIP-V04 · Clear the supports

Narrow walls, roof steps, moving supports, overhead and edge clearance.

**[Context](../../specimens/pip-craft/README.md)** · The static proxy establishes the envelope. Reported wall and slide intersections need a local replay.

**Next evidence** · Check roof steps, both narrow walls, a moving support, overhead clearance and the M07 slide at motion extremes. Lead role — Character and movement.

- Route or scope — SK-R03 + SK-R06
- Related geometry — No direct alias
- Assets — `hero.pip`, `terrain.stone.face`, `prop.keep.tower`, `prop.keep.roof`, `prop.shared.crate`, `fx.landing`
- Open questions — M2-G03

### ART/PIP-V05 · Read damage and rewards

Damage, recovery, invulnerability, crest and save failure; no misleading animation/saved state.

**[Study](README.md)** · The return study verifies reward and failed-save feedback. The hurt sequence needs a moving model.

**Next evidence** · Show hurt, invulnerability, recovery and crest interrupts. Record pending, retry and saved states with the final clips. Lead role — Animation and UI.

- Route or scope — SK-R02 + SK-R04
- Related geometry — No direct alias
- Assets — `hero.pip`, `pickup.crest`, `actor.moss-critter`, `fx.crest`, `fx.hurt`, `audio.pickup`, `audio.recovery`

### ART/PIP-V06 · Check device legibility

Physical desktop, iOS and Android views, touch overlays and small-screen legibility.

**[Plan](../../../verification/m1-device-matrix.md)** · The device matrix defines the review. Emulation cannot close a physical legibility check.

**Next evidence** · Capture desktop, iOS Safari and Android Chrome. Inspect the small hero with both touch layouts and real inputs. Lead role — Device QA.

- Route or scope — SK-R01 + MR-R01
- Related geometry — No direct alias
- Assets — `hero.pip`

### ART/PIP-V07 · Test contrast and motion

Bright sky, grass, limestone, dark Ember, grayscale, muted and reduced-motion cues.

**[Study](../../specimens/field-study/Starstep.pdf)** · The field book compares color and value. Dark Ember, audio and reduced motion need separate runs.

**Next evidence** · Show sky, grass, limestone and dark Ember in color and gray. Check muted and reduced-motion cues in motion. Lead role — Accessibility QA.

- Route or scope — Multi-course
- Related geometry — No direct alias
- Assets — `hero.pip`, `fx.hurt`, `audio.move`, `audio.recovery`, `audio.keep.ambience`, `audio.meadow.ambience`
- Open questions — M2-G02

## Open coverage questions

- **M2-G01 · Sand shelf material** — ART/MR-V04; grayscale shelf separation and reverse traversal.
- **M2-G02 · Sky and light profiles** — ART/SK-V01, ART/MR-V01, and ART/PIP-V07 matched warm/cool, default/mobile, course transitions; no profile leak.
- **M2-G03 · Contact/landing indicator** — ART/MR-V02, ART/MR-V08, ART/PIP-V04; GEOM camera checks and reduced motion; no misleading landing.
- **M2-G04 · Representative music identity** — Listening review on desktop and mobile; loop boundary, volume, mute, hidden/resume, rights and transfer.
- **M2-G05 · Gate and HUD state graphics** — Stage 6 UI capture matrix plus ART/SK-V06 MR-V07; 44px targets, focus, contrast, no hidden landings.

M2-G04 requires separate listening, mute, loop, background/resume, rights and transfer evidence. No screenshot satisfies it.
