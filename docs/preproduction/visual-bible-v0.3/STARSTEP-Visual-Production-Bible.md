# STARSTEP — Visual Production Bible

**The Handcrafted Sky Kingdoms**  
Revision **0.3** · 2026-12-10 · **Art direction proposal / awaiting approval**  
Scope: visual design and production standards for M2; reusable rules for the selected M3 campaign.

![Skykeep quality-target keyframe](boards/skykeep-keyframe.jpg)

*Original AI-generated art-direction keyframe. Not a game screenshot, not approved level geometry, not a final Pip model. Adopt the crafted surfaces, clear scale, light and composition; do not copy the illustrated wall, parapet, gate or crate geometry into collision definitions.*

## 01 / The visual promise

**A little explorer in a world worth climbing.** STARSTEP is an approachable third-person platformer set in tiny, sunlit kingdoms suspended above a soft, expansive sky. Its defining quality is not generic fantasy ornament. It is **the feeling that every island was carefully made by hand, and every inviting edge is an honest invitation to play.**

The primary artistic tension is between crafted intimacy (visible joints, chisel marks, cloth seams, worn edges) and legibility at gameplay scale (strong masses, simple color groups, unmistakable footholds). Keep the former at close range and the latter at chase distance. The target is a stylized physical miniature, not photorealism, pixel art, anime, or a glossy cinematic fantasy render that depends on heavy postprocessing.

### Four signatures to own

| Signature | Apply | Avoid |
|---|---|---|
| Carved crowns | Each traversable platform has a broad flat crown, defined edge, and sculpted mass beneath | Jagged landing lips; grass that appears to extend the support footprint |
| Heraldic craft | One four-point compass-crest motif on meaningful seals, banners and collectibles; slightly imperfect carved edges | Generic star spam, ubiquitous gold trim, franchise iconography |
| Wind and cloth | Small trailing scarves, pennants, leaves and distant clouds imply movement while stable landmarks anchor the view | Constant screen-wide particle streams, wind forces, misleading moving decor |
| Warm surface / cool air | Parchment, honey wood, green foliage, warm direct light and cool blue distance | Heavy purple-gold fantasy cliché; neon glows, dense fog, high-contrast scenery everywhere |

### Visual hierarchy — non-negotiable

1. **Pip and the next safe landing.** First read even in peripheral vision, even against a bright sky.
2. **Collision edges and hazards.** Safe top planes are coherent; dangerous surfaces have independent textural/symbolic distinctions.
3. **Actionable navigation.** Real gates, checkpoints and return markers have understandable shapes and labels.
4. **Rewards.** Crest is largest and most distinct; coin trails guide without masquerading as terrain.
5. **Atmosphere.** Far islands, wisps, foliage and ornamental architecture recede into secondary value groups.

**Keep:** original compact Pip, scarf, cap, ears, boots and tail; warm crafted materials; existing 60 Hz gameplay and all input modalities. **Change:** generic primitives, low-detail textures, ambiguous visual edges and inconsistent visual feedback, only through reviewed render/asset changes. **Reject:** cloned character designs, borrowed art, invented mechanics, art that moves an actual landing edge, overly saturated all-over decoration and unvalidated shader effects.

## 02 / Skykeep — the signature scene

![Skykeep concept](boards/skykeep-keyframe.jpg)

*Quality target: a welcoming, lived-in courtyard with crisp pale stone, clear dark openings, warm fabric, a modest focal fountain and a visible vertical reward. This concept is a visual study; its architecture is not a literal rendering of the current level.*

**Composition:** foreground grass and Pip; midground fountain as an orientation cue; far plane three identifiable archways; roof/ledge route to the left and tower to the right. Reserve the central approach and its bypass lanes. One focal landmark per view, with negative space around it. Use silhouettes and signs so the three gates cannot be confused without color. Keep playable approaches clear of ivy, flowers, banners and collidable-looking rails. Retain the gate interaction contract: an arch is an explicit destination, not automatically a physical passage through a wall.

| Element | Production direction | Baseline anchor / limitation |
|---|---|---|
| Courtyard | Broad grass crown with small stone paving accents at landmarks; perimeter detail beneath or outside safe edge | Existing K00: 48 × 42, top Y=0. No decorative paving alters collision. |
| Keep wall | Large masonry courses, shallow recessed seams, controlled crenellations, terracotta roof accents | K01: 26 × 8 footprint, top Y=8; decorative arch face cannot imply a traversable cutout where there is a solid wall. |
| Tower | Distinct circular or polygonal silhouette with roof/trim; avoid extra apparent footing | K02 AABB 5.2 × 5.2, top Y=11; do not silently replace with cylindrical physics. |
| Fountain | Readable low central landmark with restrained water surface, stone rim and one seal | K03 footprint 3.4 × 3.4, top Y=1, center (0,10) in X/Z. Avoid tall water effects masking the gate approach. |
| Roof path | Stacked crate silhouette, contrasting step edge and crest landing cap | K04–K07 unchanged in visual-only pass. Crate shells fit actual boxes; no new stacking or rails. |
| Gates | Separate Meadow / Ring / Ember insignia, distinct silhouette or sign trim, locked treatment plus text | Centers X=-8/0/8, Z=-9.2; existing 0/1/3 thresholds until gameplay scope changes explicitly. |

![Skykeep source-grounded massing](boards/skykeep-baseline-massing.svg)

*Existing level solids projected from the pinned coordinate schedule. This is a simplified massing diagram, not the proposed M2 blueprint, a finished composition, or a runtime screenshot.*

### Skykeep production shots (required in engine)

SK-V01: at arrival after grounding, looking toward fountain and gates; show all required navigation or verify the shortest unobstructed turn to see it. SK-V02: at crate approach, show step silhouettes and intended landing. SK-V03: standing on roof crest ledge, check wall/feet and edge clarity. SK-V04: one locked gate, one unlocked gate, both readable without color. SK-V05: return from Meadow and compare before/after restoration at identical framing. SK-V06: portrait and landscape HUD and controls at arrival, no hidden approach. Record exact SHA, actual viewport, camera position/yaw/pitch, save IDs and screenshot file.

### Restoration is an environment language

![Restoration state reference](boards/restoration-states.svg)

Use a modular seal system on a stable monument: inactive seals are embossed matte stone; acquired and persisted seals gain a restrained brass insert; a pending save retains the earned state in memory but carries the persistent warning and does not claim durable progress. The renderer consumes explicit state; it never derives durable progress from an animation or an assumed successful write. The final beacon/celebration is M3. Do not author a fixed number of seals based on an image: bind marks to the selected manifest and approved restoration mapping. M2 visual treatment should make the first return emotionally meaningful without foreshadowing unbuilt courses as available.

## 03 / Meadow Rise — the production course

![Meadow landscape study](boards/meadow-concept-02.jpg)

*Small pictorial concept crop: an orchard-like terrain language of broad green shelves, pale sunlit stone, deep soil and timber details. The illustrated waterfall, masonry arch and trees are atmosphere ideas, not prescribed gameplay geometry or extra mechanics. No full-resolution standalone Meadow gameplay render was produced in this revision.*

**Composition:** foreground approach and visible near terrace; middle plane successive broad grass steps; elevated timber branch with distinct plank edges and red objective coins; far plane summit silhouette. Frame the next landing rather than only the distant goal. Trees are punctuation, not a canopy that hides jumps. Cluster foliage on outer slopes and away from approach cones. On the hedge branch, a deliberate silhouette break and a coin breadcrumb should suggest an optional route without revealing its crest through a wall. Keep the course sunny and open; wooded shadows must not turn safe landings into dark voids.

| Element | Production direction | Baseline anchor / limitation |
|---|---|---|
| Entry | Grass surface and short readable route cues; gentle changes in color rather than dense carpet flowers | M00: 24 × 26, top Y=0; preserve spawn (0,2.2,18) and actual patrols. |
| Terraces | Strong soil/stone side mass, bright grass crown, thin seam at top; steps read at grazing camera angle | M01–M03 top Y=1.05 / 2.15 / 3.4. No art-only increase in usable surface or rise. |
| Timber red route | Warm plank crowns, structural underside; clear silhouette against greenery; red coins visually independent | M07–M14 retain actual platform footprint and height. M07 example 2.4 × 2.4 × 0.4. |
| Hedge route | Foliage silhouettes and sightline reveals, not invisible blockers or disguised walkable leaves | M04–M06 side terraces and sand endpoint remain physical route authority. |
| Summit | A compact four-point crest plinth/post and open sky framing; celebratory without bloom | `meadow-summit` (0,5.1,-17.2). Do not move pickup or radius in art pass. |
| Collection | Red-objective tracker, distinguishable coin face and clear altar | Eight `mr` red pickups; existing `meadow-reds` altar at (0,2.3,16.2). |
| Actors / recovery | One readable moss-critter family, visible active checkpoint and recovery signal | Four existing patrols; checkpoint (0,3.1,-9), radius 3.2. Activation and collision governed by gameplay, not visual props. |

![Meadow source-grounded massing](boards/meadow-baseline-massing.svg)

*Source-based visual massing: existing terrain and timber platform placement only. No proposed practice or mastery geometry is approved or modified here.*

### Meadow production shots (required in engine)

MR-V01: grounded arrival looking toward first step; clear enemy and next safe landing. MR-V02: full/short jump at first terrace with feet and edge in frame. MR-V03: red-coin branch at approach and airborne near the top platforms; distinguish wood from grass and red coin from regular coin. MR-V04: hedge route discovery; no leaf collision ambiguity or camera occlusion. MR-V05: summit with crest and actual route to exit when implemented in B1. MR-V06: recover after fall and display checkpoint state. MR-V07: both mobile orientations, with two fingers controlling movement and jumping. Compare same scene at low and default quality.

## 04 / Shape, materials and texture

Use authored assets to create broad, imperfectly crafted forms with deliberate contact surfaces. Medium-scale wear and texture strokes carry character; microdetail is subordinate. Edges are softly chamfered **inward or below** the collision crown. Avoid random noise across every surface. Design close-up material swatches and then approve them from the actual chase view.

![Carved limestone detail](boards/stone-detail.jpg)

![Timber detail](boards/timber-detail.jpg)

![Grass detail](boards/grass-detail.jpg)

![Cloth detail](boards/cloth-detail.jpg)

![Heraldic brass detail](boards/brass-detail.jpg)

*Detail crops of the Skykeep concept. Use for material and craft direction, not exact meshes, texture sources, or character turnaround. Full-resolution production textures have not been made.*

| Material role | sRGB seed | Form / texture direction | Gameplay rule |
|---|---|---|---|
| `stone.limestone` | #E8DDC1 | Warm chipped block edges, subtle chisel strokes, broad light faces | Safe top crown stays flat and distinct from masonry face. |
| `stone.shadow` | #AC9D80 | Matte shaded seam, deeper recesses rather than pure black | Readable wall/corner and depth. |
| `terrain.grass` | #729452 | Flat broad painted crown, small tufts near outer edges | Avoid tall grass at jump takeoff/landing. |
| `foliage.moss` | #476947 | Sculpted grouped leaf clusters, dark secondary silhouette | No false walkable foliage. |
| `wood.timber` | #C79458 | Broad board grain, end grain on face, pegged joints | Plank edge matches solid; do not imply unsupported rails. |
| `roof.terracotta` | #B74C3D | Repeated tile rhythm, low sheen, restrained variations | Roof is only traversable where geometry says so. |
| `cloth.explorer` | #477B70 | Stitched edge, matte woven color blocks | Existing Pip coat identity; readable silhouette. |
| `metal.brass` | #D9A548 | Worn stamped rims, subtle specular glint | Meaningful interactions/rewards only. |
| `ui.ink` | #253845 | Dark text and grounded outline accents | Contrast verified on actual composited backgrounds. |
| `ui.paper` | #F8F4E9 | Matte paper surface; sparse border marks | UI stays calm and unobtrusive. |
| `hazard.hot` | #EF863E | Bright hazard with independent hatching or surface treatment | Hazard not signaled by hue alone. |
| `pickup.red` | #C34D3A | Deep red enamel with distinct engraved four-point face | Red objective discernible in grayscale. |

**Texture authoring:** initially use shared tiling textures or atlases, 128–512px for simple props, 1024px only for justified hero/shared surface detail. Set base color to sRGB and data textures to linear. Prefer painted broad gradients, subtle vertex shading and ordinary lighting to baking perspective highlights. In a GLB PBR prototype, propose roughness 0.75–0.95 for stone/wood/cloth, 0.60–0.85 for grass, and 0.35–0.60 for worn brass; metallic 0 for dielectric materials, 0.7–1 for bare brass only. These are **experiment seeds**, not a requirement to replace current toon material. First compare a single material family against current `MeshToonMaterial` with shared `gradientMap` and painted texture. Decide between toon or compatible GLB material treatment after real screenshots and hardware profiling. Do not silently combine pipelines. Current `PAINT` lookup is keyed by literal hex values and uses a white tint when mapped; decouple role from texture before changing colors or textures may disappear.

## 05 / Modular construction and asset ordering

![Modular prop visual reference](boards/prop-sculpture.jpg)

*Pictorial crop of AI-generated modular concept objects; shapes and craft cues only. Star/portal visuals in this image are not the authoritative gameplay grammar; use §06 instead.*

![Collision-aligned construction reference](boards/construction-contract.svg)

One production rule governs all assemblies: **simulation geometry owns the playable surface; the art asset owns its appearance.** Author in world units with Y-up runtime, explicit origin, applied transforms, no negative scale, stable names and no unreviewed colliders. Author modular surfaces at a reference size, then fit approved source extents; ensure repeats do not stretch material grain or overhang the top. Use repeatable seam connectors; split decorative props from collision-bound mesh. Scene ownership belongs to the world/course that loads the resource. Repeat shared foliage/coin/prop families with instances where practical.

| Family | First-wave order | Production contract |
|---|---|---|
| Surface kit | Grass crown + soil skirt; stone cap + face; wood deck + support | Safe top width/depth/Y exact, origin top center, cosmetic bevel below or inward. Material role IDs. |
| Skykeep | Wall/arch/tower/roof/stair/crenellation/window/banner, fountain and beacon, lit/unlit seal | Snap to approved geometry or explicitly non-solid marker; no illustrated opening through a solid. Source route geometry unchanged during art-only integration. |
| Shared props | Crate, post, rail, lantern, trim | Ground anchor or named socket; crate bound to its real solid. Rail outside reachable routes unless separately approved collision. |
| Meadow | Three tree silhouettes, hedge, shrub, flower clump, rock, timber frame, bridge trim, orchard marker, summit altar | Non-solid decoration clear of contact zones and camera. Platform supports below deck. |
| Gameplay | Coin/red coin/crest, moss-critter, checkpoint/return/gate/practice markers | Same runtime pickup center, body and state; no changed acquisition behavior. |
| Interface/feedback | Wordmark, icon family, licensed type, event VFX and cue library | CSS/DOM/SVG and event-driven animation/audio; no gameplay-tick side effects. |

The editable [asset-order.csv](data/asset-order.csv) contains **63 proposed orders**, including six deferred Ring/Ember kit entries. Rows are orderable families or individual registry IDs, not a claim that 63 production models are required or exist. Every row identifies owner, anchor, fit/validation contract and budget group. Create actual entries only when there is a validated exported asset, explicit license/source/credit and measured transfer/decode metadata. Scope lock must precede new course asset orders. Tideglass and Moonwood remain conditional; no assets ordered for them here.

### Pipeline approval specimen

Build precisely one M07-style timber deck, one grass crown, one arch marker and one existing-Pip-compatible model prototype before scaling the library. Check collision overlay, default camera and narrow passages; render with shared materials; measure file transfer, decode, GPU counts, disposal and device frame times. Reject an attractive but non-conforming prototype. Production modeling is a separate future task; this bible contains no GLB or `.blend` assets.

## 06 / Gameplay visual grammar

![Gameplay symbol and pickup grammar](boards/gameplay-grammar.svg)

| State | Shape / visual treatment | Timing and authority |
|---|---|---|
| Ordinary coin | Small round brass rim, inset line | Event-driven brief pickup; current coin magnet/pickup unchanged. |
| Red coin | Red enamel plus notched/four-point face; separate count | Shape and tracker distinguish it without color. Current eight-coin objective gate retained. |
| Crest | Four-point compass medallion, central insert, bold silhouette | Short skippable celebration only when gameplay permits; actual acquired ID and save warning displayed. |
| Checkpoint | Upright marker, embossed state symbol, inactive/active contrast | Only on authoritative activation event; no fake animation implying checkpoint recorded. |
| Gate | Course icon, name and explicit locked requirement | Current contextual input action; no false unlocked visual. |
| Return | Home/arrow mark, separate from course gate | Gameplay controls return state and confirmation; no visual-only return implementation. |
| Enemy | Low round moss critter with face and movement, not decorative leaf | Existing hitbox and patrol remain authoritative; readable hurt/stomp feedback. |
| Hazard | Material/shape contrast, warning texture, non-color sign | No lava changes in M2. Future Ember treatment preserves clear safe treads. |
| Landing | Small contact dust / projected safe-surface marker | Use actual contact; airborne marker only on valid support within tested range; hide over void/hazard. Existing grounded-only shadow is baseline, not airborne proof. |

Current source uses 0.72 world-unit coin collection distance with magnet pull beginning inside 1.7, 1.12 crest collection distance, and gate proximity 1.85 X/Z plus vertical condition. These are **simulation facts**, not visual dimensions to enlarge. Align visual center to current coordinates; show true reach through player feedback, not oversized meshes. No per-object lights, uncontrolled flash or large effects that hide landings. Reserve the largest reward effect for a crest; use short nonessential particles, restrained warm glint, and a reduced-motion version without shake or flash. Audio-off users must retain visible damage, pickup, checkpoint and save feedback.

## 07 / Pip: visual integration boundary

![Costume craft study](boards/cloth-detail.jpg)

*The crop is a costume and material suggestion only. It is not a character redesign or approved species/anatomy reference.*

Pip must read as the existing small explorer: pointed ears, terracotta cap with pale brim and brass-colored pom, short ochre scarf, teal coat, compact head/body, dark boots and distinctive banded tail. Preserve the original expressive face and feet visible in motion. Do not choose a new species, hat, face shape, body proportions, tail anatomy, skeleton or animation clip inventory through this art-bible revision. The separate **Pip character package v0.2 remains unchanged and requires its own review.** Generated characters on the concept references differ in anatomy, hat and stripe color; use the original procedural silhouette as identity authority. Keep the 0.32 / 0.58 half extents, body-center render root, sole contact plane at local Y=-0.58, existing +Z model front and yaw + π convention; visual poses must not change physics. Initial modeling envelope from prior art brief: 6–12k triangles, 2–3 material slots, 1024px atlas; provisional. Animation is simulation-driven, with no root motion; visual blending and cloth secondary motion never alter gameplay. This chapter sets look and integration boundaries, not a modeling or animation handoff.

## 08 / Light, atmosphere and render profiles

Lighting should reveal mass and contact, not overwhelm it. The keyframe suggests bright warm morning light, cool air and lifted shaded surfaces. Do not use a physically unrealistic glow to hide weak shape design. Grounded feet and landed platform edges stay visible even under shadow.

| Parameter | Existing renderer | Skykeep proposed seed | Meadow proposed seed |
|---|---|---|---|
| Sky top/bottom | Level-defined | #6EB6EF / #E5F4C4 | #67B4EE / #D7F3B4 |
| Key light | #FFF6E4 / 2.35 | #FFE7B5 / 1.85 | #FFF0C4 / 1.75 |
| Hemisphere sky/ground | #D7F0FF / #8D6A42 / 1.15 | #ADC9DE / #8E795E / 1.05 | #B7D4DF / #7E9067 / 1.10 |
| Fog color / near / far | Course-specific | #DADFCB / 35 / 92 | #D4E2C9 / 36 / 88 |
| Shadows | PCF; 2048 desktop, 1024 mobile | Retain first | Retain first |
| Tone / color | NoToneMapping; SRGBColorSpace | Retain first | Retain first |
| DPR cap | 1.7 desktop / 1.35 mobile | Retain first | Retain first |

Use a common proposed normalized target-to-light direction (0.744, 0.576, 0.336), derived from the existing sky shader direction (0.62,0.48,0.28). This is a tuning proposal. Keep the key's relative direction stable when the player changes elevation; use a consistent scene/shadow focus and align authored sky sun. Current shadow camera near/far 1/70, ortho extents ±18, bias -0.00035 and normalBias 0.04 are baseline values, not universal settings for larger courses. Measure shadow acne, peter-panning and actual caster bounds before changing them. The [profile data](data/art-profiles.proposed.json) is machine-readable proposal only, not an implemented renderer configuration.

No dynamic weather/day-night cycle, screen-wide fog/bloom, SSR, ray tracing, DOF, or required postprocess for the vertical slice. Use static baked/vertex ambient detail and one dynamic key/contact shadow for clarity. Test near and far fog behavior on every course transition; no stale Skykeep profile in Meadow. Compare one existing toon scene against the candidate with identical camera, resolution, time and device. The seed values are not calibrated to the AI concept image. Select and approve the actual in-engine lighting reference before mass authoring.

### M3 palette extensions, not production orders

Ring Isles: cool pale cloudstone, pale slate, distinct engraved safe rims, airy distant cloud forms clearly non-solid. Ember Stair: terracotta/basalt, pale safe treads, warm lava and cool fill, patterned hazard boundaries. Conditional Tideglass: sea-glass teal and amber weathered timber; no new water physics. Conditional Moonwood: deep green and lantern warmth, high-contrast walkable edges; no dark visibility traps. Finale: Skykeep stone/crest vocabulary, reuse existing structural kit. Do not pre-author conditional course environments before the M2 scope decision.

## 09 / Framing, interface and presentation

![Framing and UI style reference](boards/framing-style.svg)

*Original overlay composition on the AI concept keyframe. Crop/scale and HUD placements are illustrative, counts show an example current-alpha state, and buttons are not implemented. Review actual UI at physical-device size and verify control targets separately.*

The current gameplay camera is a 52° perspective camera, 5.7-world-unit intended follow distance, look target +0.42 Y above player center; default pitch 0.32 rad, near 0.12 and far 240. Treat these as source camera constants, not an excuse to redesign the camera in art work. The image concept's angle, Pip size and world scale are illustrative. Establish definitive art approval at the actual camera and across clipping/recovery scenarios; near-plane or collision changes belong to the accepted gameplay work.

**Desktop:** two compact edge clusters at most — health/crest and contextual course/action. Persistent HUD target ≤20% of viewport; clear central and lower-middle playfield. **Portrait:** place short stacked chips at top corners; safe-area joystick and buttons at lower edges; keep mid-screen landing visible. **Landscape:** low-height controls at left/right edges; compact HUD and no wide permanent bottom panel. Touch target aim ≥44 CSS px. Contrast targets for ordinary DOM text: ≥4.5:1, large text and essential UI components ≥3:1 as design targets; verify actual composites and focus indicators. Do not claim accessibility compliance from tokens alone. Color, form and labels reinforce state, not color alone. No screenwide RPG frame or dashboard. Native button semantics, visible focus, meaningful status announcements, and controller navigation remain intact.

| Surface | Direction | Reject if |
|---|---|---|
| Title | Composed Skykeep backdrop, restrained wordmark and single clear Start/Continue | Landscape text over bright moving scenery without backing; forced modal tutorial. |
| HUD | Paper/ink with minimal brass seal, eight-unit health information, actual crest count and relevant course coins | Decorative panels cover next landing, fixed fictitious `3/8` or `4/11`, redundant menus. |
| Prompt | Course icon, exact requirement and actual device action | Color-only locked state or invalid controller glyph. |
| Pause/journal | Parchment panels, resume first, route actions, objective hints and settings; confirm discarded run state | Gameplay input leaks into menu; long hint panels obscure focus. |
| Celebration | Brief crest silhouette, actual name/count, save state and approved choice | Fake saved badge, excessive camera shake or input delay not in gameplay contract. |
| Settings | Simple sound/music/SFX, reduced motion/shake, look sensitivity as supported | Controls appear functional before implementation. Later customization remains M4. |

No new full interface designs are approved in this pass. This chapter establishes visual style and framing, not B3 implementation. Produce actual responsive interface mockups from accepted gameplay-scale captures after visual prototype, and record viewport, safe area, input modality and layout states.

## 10 / Budgets, quality and runtime integration

M1 hardware measurements and formal approval remain prerequisites. Existing GDD provisional targets: initial compressed transfer ≤3 MB, uncached per-course compressed asset budget ≤4 MB, title cold p75 ≤3 s and first playable hub p75 ≤5 s under representative midrange mobile + 10 Mbps / 100 ms network; desktop traversal p95 ≤20 ms; mobile p95 ≤40 ms and sustained ≥30 FPS; warm transition p95 ≤2 s / cold ≤5 s; stability 30-minute session, 20 transitions, 5 remounts with plateau. No device results or approved budgets are claimed here.

### Initial transfer planning envelope (decimal kB)

| Group | Proposed ceiling |
|---|---:|
| App shell and dependencies | 1100 |
| Pip model and atlas | 350 |
| Shared gameplay and surface assets | 450 |
| Skykeep unique assets | 500 |
| UI fonts/icons | 180 |
| Shared SFX | 120 |
| Reserve | 300 |
| **Total** | **3000** |

### Meadow uncached area assets (decimal kB)

| Group | Proposed ceiling |
|---|---:|
| Terrain meshes | 700 |
| Structure meshes | 900 |
| Foliage meshes | 650 |
| Props and landmarks | 350 |
| Course textures | 750 |
| Course audio | 300 |
| Reserve | 350 |
| **Total** | **4000** |

These are allocated **planning envelopes** rather than measured payloads. Count initial JS/CSS/fonts and shared/area downloads only once; report shared cache separately and count Meadow texture bytes in the texture line, not again in mesh line. If existing app shell exceeds its proposal, measure the real baseline and negotiate an explicit revised split rather than hiding bytes. No arbitrary overall draw-call or triangle count before a real representative scene profile. Measure per asset compressed and decoded bytes, textures, material count, triangle and draw counts, frame intervals, CPU/GPU/decode/upload where supported. Compare like-for-like courses, equivalent camera/quality and actual hardware. The image files in this review book are not shipping game assets. [Editable budget allocation](data/transfer-budgets.proposed.json).

### Runtime priorities

Keep the imperative Three.js `World`, authoritative `Sim` and React DOM overlays. Prefer small ownership modules for profiles, materials, loader, hero, terrain, props and collectibles only when necessary. Keep current shared caches, instancing, particle pool and disposal tests. Load course-specific assets on demand. Use GLTFLoader; validate normals, transforms, dimensions, named nodes, pivot, material/texture sharing, required clips and licenses. Avoid raw DCC files in the shipped runtime. Optimize with pruning and deduplication; evaluate Meshopt or KTX2/BasisU compression, atlas size and LOD only with measured benefit and support/fallback. Retain procedural hero/terrain fallback; required asset failures produce actionable error/retry, never corrupt save or silently block progression. Evaluate quality reduction in pixel ratio, shadow cost, optional effects and LOD before changing gameplay. Never reduce the fixed simulation rate to meet renderer targets.

## 11 / Review gate and production sequence

| Gate | Review output | Reject if |
|---|---|---|
| V1 / Identity | Approved keyframe, shared material grammar, Pip boundaries and crest family | Art direction remains generic or differs from source identity; generated reference mistaken for game screenshot. |
| V2 / Surface prototype | One authored tile/deck, arch marker and hero-scale test; collision overlay; lighting comparison | False footing, hidden blocker, texture fallback failure or measurable regression. |
| V3 / Skykeep | Actual in-game SK-V01–06 captures and route proof | Gate/roof unreadable, camera blocked, restoration falsely promises persistence. |
| V4 / Meadow | Actual MR-V01–07 captures and route proof | Red route, summit, checkpoint or hedge obscured; art changes reachability. |
| V5 / Presentation | Actual HUD/mobile/menus, action feedback and audio-off/reduced-motion checks | Overlay covers critical landing, state depends on color/audio alone. |
| V6 / Budget and release to content team | SHA-pinned local `verify:m1` plus new legal M2 replay/asset validations, hardware comparison and lifecycle evidence | Any known P0/P1, lost crest, invalid asset, missing license or unapproved performance deviation. |

Capture exact SHA, course ID, input modality, viewport, DPR, quality settings, camera pose, save IDs, scene/time, renderer identity, artifact path and observed issue for every approval shot. Include color and grayscale, reference default and low-quality mode; real desktop GPU, iOS Safari and Android Chrome with portrait/landscape, keyboard and physical controller. Automated software WebGL is correctness evidence only. Use read-only diagnostic camera fixtures for controlled visual checks, never as legal route completion proof. Preserve all original crest IDs and baseline replay proof; if B1 changes physical geometry, regenerate legal route fixtures through approved gameplay work. Run the local gate only; GitHub Actions is excluded. Formal M1 acceptance and B1 graybox approval are blocking conditions for M2 art integration. No new M3 area production before selected campaign manifest is approved.

## 12 / Approval record, evidence and limits

**Approve in this pass:** the tactile miniature look, restrained heraldic signature, warm-light/cool-air hierarchy, material role table, construction/visual state contracts, starting profiles, first-wave asset order and provisional budget allocation. **Not approved here:** new Pip anatomy or rig, modified Skykeep/Meadow coordinates, final character assets or environment meshes, shader migration, final HUD mockups, audio files, M3 campaign scope, deployment or milestone acceptance.

| Decision | Status / next proof |
|---|---|
| Skykeep target | Proposed original AI concept; validate actual in-engine camera and geometry. |
| Meadow target | Small pictorial style reference + actual baseline massing; still requires a standalone gameplay-scale concept and then in-engine prototype. |
| Materials | Proposed visual studies and surface roles; author one sample and verify in current renderer. |
| Modules | Proposed asset order, not GLB exports; first sample needs authoring/validation. |
| Lighting | Existing values identified; proposal seeds uncalibrated. Approve actual render, not numeric seeds alone. |
| Restoration / cues | Proposed visual treatment; gameplay owner must approve state and save/activation behavior. |
| Budget | Allocation not measured; ratify after real hardware baseline. |
| Integration | Blocked by M1 acceptance; no production code, new testing, repository changes or asset integration in this pass. |

### Primary references

- Original `01-visual-production-bible.md` v0.2; companion Pip/blueprints retained without modification. Earlier *The Handcrafted Sky Kingdoms* art direction v0.1, §§1–7. Uploaded STARSTEP Roadmap B2/B3 and GDD §§7–11.
- [Source renderer at f402edb](https://github.com/henryperkins/starstep/blob/f402edb65b494533f80edca6b19a6d811c4b10f7/src/game/render.ts) — buildHero, material lookup, lighting, camera, pickup visuals, resource ownership.
- [Source level catalog at f402edb](https://github.com/henryperkins/starstep/blob/f402edb65b494533f80edca6b19a6d811c4b10f7/src/game/levels.ts) and [simulation](https://github.com/henryperkins/starstep/blob/f402edb65b494533f80edca6b19a6d811c4b10f7/src/game/sim.ts) — dimensions, positions and physics/pickup authority.
- [M1 ledger at f402edb](https://github.com/henryperkins/starstep/blob/f402edb65b494533f80edca6b19a6d811c4b10f7/docs/verification/roadmap-status.md) — `verify:m1` passed on `939c03f`; physical-device, camera, collision and soak acceptance remained open in that verified ledger.

Visual provenance: the Skykeep keyframe and detail crops derive from original generated concept imagery in this pass. Meadow/material/prop pictorial crops derive from generated overview artwork; embedded generated typography and budgets are excluded from specification authority. SVG massing, visual grammar, module and restoration boards are authored illustrations, not measured renders. Source-file baselines are retained; concept imagery is not licensed or validated runtime assets. The editable source package contains images, specifications, data and provenance index for review only.
