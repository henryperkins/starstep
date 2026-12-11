# 01 / Visual production bible

**Revision 0.2 · December 10, 2026 · Proposed for review**  
**Direction:** The Handcrafted Sky Kingdoms  
**Authority:** STARSTEP-GDD §8, roadmap B2/B3, prior *STARSTEP — The Handcrafted Sky Kingdoms* art direction §1–7. Source geometry and current visual implementation are pinned separately. This specification refines, rather than replaces, those materials.

![Original visual language board](boards/visual-language.svg)

## 1. Creative direction and hierarchy

STARSTEP is a small acrobatic adventurer exploring handcrafted, floating storybook miniatures. Use rounded but readable forms, carved limestone, painted timber, worn metal, stitched fabric, sculpted foliage and generous sky. It should feel like an adventure-book diorama at gameplay scale, not a photorealistic scene, a copy of another platformer, or a dashboard.

Read order: **Pip and the next safe landing → collision surfaces and hazards → interactions and gate requirements → crest/coin rewards → scenery.** At the default chase view, the player must distinguish safe top surfaces from decorative cliff, foliage, cloud and prop geometry. Warm sunlight and cool fill establish dimensionality. Preserve a bright, calm visual tone; reserve high saturation and strong motion for rewards and hazards. No screen-filling fog, bloom or heavy ornamental HUD.

| Visual rule | Production requirement | Reject if |
|---|---|---|
| Broad, carved forms | Large silhouette changes, soft chamfers beneath safe tops, restrained small detail | Silhouette reads as noise at chase distance |
| Clear footing | Top crown matches authoritative solid footprint and top Y; visible edge seam | Mesh suggests extra range, blocks a real jump or masks a hazard |
| Honest decoration | Non-solid plants, ornaments and wisps kept outside mandatory contact and landing areas | Looks like a solid support or enemy, or obstructs camera |
| Earned attention | Brass accents at useful interactions, crest outline distinct from coins | All scenery competes with goals |
| Friendly feedback | Brief readable anticipation, landing, checkpoint, harm and reward | VFX or animation affects authoritative timing or obscures control |
| Consistent scale | Character, props and collision anchors in shared world units | Ad hoc renderer offsets hide asset defects |

## 2. Palette and materials

Starting sRGB tokens are retained from the existing art brief. These are design colors, not measured display contrast. Validate in actual game lighting, grayscale and mobile screenshots. Use named surface IDs, not hex literals as texture lookup keys.

| Stable proposed role | Hex | Use |
|---|---|---|
| `stone.limestone` | #E8DDC1 | Safe stone surfaces, architecture |
| `stone.shadow` | #AC9D80 | Recesses and vertical faces |
| `cloth.explorer` | #477B70 | Pip coat and restrained textile accents |
| `roof.terracotta` | #B74C3D | Roofs and cap |
| `metal.brass` | #D9A548 | Crest and key interactables |
| `terrain.grass` | #729452 | Readable grass crowns |
| `foliage.moss` | #476947 | Background foliage |
| `wood.timber` | #C79458 | Wooden structures |
| `ui.ink` | #253845 | Text and grounded dark accents |
| `ui.paper` | #F8F4E9 | Menus and label surfaces |
| `hazard.hot` | #EF863E | Hazard with texture/marking |
| `pickup.red` | #C34D3A | Red-coin face only, with independent engraving |

Texture families: shallow stone block seams; wood grain across each board; large hand-painted soil shapes; restrained grass markings; coarse cloth edge stitching. Favor one atlas or shared tiling textures per family over unique textures per prop. Base-color textures use sRGB; data maps use linear color space. Test toon material tint and painted texture reuse: current `PAINT` maps literal colors to texture kinds and uses white tint when mapped. Merely editing `PAL` may discard existing painted textures. Decouple material role from color in a small renderer-only change with a visual fallback.

## 3. Production visual profiles

The following settings are tuning seeds carried from the earlier art specification, not a measured lighting preset. Existing `World` uses directional and hemisphere lights, PCF shadows (desktop 2048/mobile 1024) and no tone mapping. Start with that architecture; avoid introducing new tone mapping or lighting per pickup without a comparison. Stabilize the actual light direction and match the authored sky sun; inspect high platforms.

| Area | Key color / intensity | Hemisphere sky, ground / intensity | Fog / near / far | Composition |
|---|---|---|---|---|
| Skykeep | #FFE7B5 / 1.85 | #ADC9DE, #8E795E / 1.05 | #DADFCB / 35 / 92 | Late-morning limestone, colored gate silhouettes |
| Meadow | #FFF0C4 / 1.75 | #B7D4DF, #7E9067 / 1.10 | #D4E2C9 / 36 / 88 | Warm orchard, readable terrace shadows |
| Ring Isles (M3) | #FFF2DA / 1.65 | #BACEE8, #839CAB / 1.10 | #C6D7E8 / 32 / 86 | Cool atmospheric separation; pale safe crowns |
| Ember Stair (M3) | #FFD2A1 / 1.70 | #A8B8CF, #9A5340 / 1.05 | #AA7563 / 35 / 90 | Warm hazard fill, cool contrast on safe stone |

Tideglass and Moonwood are conditional M3 concepts only, not production asset orders. Use maritime sea-glass/amber timber and twilight green/lantern treatments respectively if 24 crests is selected. A typed profile should specify sky/fog, key/fill, shadow policy and allowed effects and be reapplied on every course transition. No real-time weather or day-night cycle.

## 4. Reusable asset kit — first production wave

Names are proposed registry IDs. Source files remain separately versioned in an authoring workspace; shipped GLBs/texture dependencies live under `public/assets/`. This is an asset-order sheet, **not an existing asset catalog**. Prototype one terrain tile and the hero before mass authoring. Size and complexity values below are planning ceilings subject to actual profile and artist review; they are not measured.

| ID / family | Required variants and contract | Priority / reuse |
|---|---|---|
| `hero.pip` | One skeleton, documented body-center root, animation set in package 02, neutral rig pose | P1, all worlds |
| `terrain.grass.crown` | Procedural or authored top matches solid width/depth; soil skirt below top; no unsupported overhang | P1, hub/Meadow, reuse future |
| `terrain.stone.cap` | Clean rectangular safe edge; trim sizes independent of solid extents | P1, hub/Ember/finale |
| `terrain.wood.deck` | Honey-plank top, painted edge, thin and thick variants driven by solid dimensions | P1, Meadow/Ring/Tideglass |
| `prop.keep.wall`, `.arch`, `.tower` | Archway clearance, tower shell, stone trim and crenellation modules; no collision assumed for ornaments | P1, hub/finale |
| `prop.keep.fountain`, `.beacon` | Existing fountain anchor, restoration landmark / lit medallion state | P1, hub |
| `prop.shared.crate`, `.post`, `.rail` | Crate footprint exactly follows existing roof solids; decorative post/rail variants distinct from collision | P1, reusable |
| `prop.meadow.tree.01`–`.03`, `.hedge`, `.shrub` | Three recognizable foliage silhouettes, instancing; keep out of approach cones | P1, Meadow/Moonwood |
| `pickup.coin`, `pickup.coin.red`, `pickup.crest` | Brass inset round, red enamel notched/four-point engraving, four-point crest silhouette; align existing collision radius and center | P1, all worlds |
| `actor.moss-critter` | One production skin/idle-walk/hurt/stomp visual set; retain current AI and body | P1, Meadow and reusable |
| `marker.checkpoint`, `.return`, `.gate` | Inactive/active checkpoint; neutral lock icon and name; distinct return arrow; no fictional unlocks | P1, all worlds |
| `fx.landing`, `.pickup`, `.crest`, `.hurt` | Pooled cheap effect; reduced-motion variant; no continuous expensive emitters | P2, all worlds |
| `audio.*` | Original or documented license; movement, interaction, reward, recovery and area ambience | P1 cues / P2 music |

**Size budgets:** Pip draft 6–12k triangles, ≤3 material slots, initial 1024px atlas (earlier art brief); propose ≤2 materials for standard modular prop, 128–512px tiling/shared atlases for simple scenery, 1024px only where screen-visible value warrants. No arbitrary overall triangle/draw-call target until M1 hardware baseline and reference scene measurements exist. Track transfer bytes and resource counts by shared/area ownership. GDD provisional ceilings: ≤3 MB initial compressed transfer (title/hub), ≤4 MB compressed assets per course excluding reusable cached content. Reserve headroom for scripts and fonts; budget every asset in actual bundled form, not source file size.

## 5. Visual state grammar

| State | Visual cue | Sound / motion |
|---|---|---|
| Ordinary coin | Small round rim and inset line; value separate from red objective | Quiet short pickup |
| Red coin | Distinct star/notched face and red tracker; grayscale distinguishable | Distinct tone, increment 0–8 |
| Crest | Four-point compass medallion, largest collectible silhouette | Short fanfare, name/count, no control lock beyond state contract |
| Checkpoint | Upright sign with embossed inactive/active symbol | Short restrained pulse; text status |
| Locked gate | Course-specific icon/name + exact missing requirement | Neutral blocked cue, no fake green access |
| Return portal | Arrow/home symbol, contextual action | Transition feedback; confirmation if discarding run state |
| Damage / recovery | Clear non-flashing tint/pose and health change | Brief cue; do not obscure feet |
| Landing | Contact dust at actual collision; safe marker on valid solid beneath projected position only | Match physics contact event; hide on hazard or unsupported void |
| Hub restoration | Visible beacon markers from durable acquired IDs | Subtle progression motif, final effect belongs to M3 |

Audio remains subordinate to visible feedback. Keep existing synthesized sounds until replacement licensing and runtime lifecycle are proven; do not ship unlicensed music. Define separate music/SFX levels, user-gesture unlock and suspend/mute on background. Keep important notifications readable with audio off.

## 6. Interface visual standards

React DOM overlay remains separate from Three.js gameplay; parchment/ink with sparing brass accents. The title view shows a composed in-engine environment and one primary Start/Continue action. In play use a compact health/crest cluster and concise objective/prompt, no persistent center panels. On desktop keep persistent HUD ≤20% of viewport; preserve center/lower-middle view and landing visibility. Mobile portrait/landscape controls use safe areas and aim for ≥44 CSS px targets; test two-finger move/jump/look and modal focus.

Pause/journal/settings share a component hierarchy: resume first, secondary route actions, controls, journal and settings; confirm destructive run reset. Device prompt displays actual binding; unknown controller mappings use neutral labels. Include text, symbols and shape redundancies, visible focus and meaningful status announcements (not every frame). Reduced motion removes decorative shake, flash and excess particles without changing simulation or unlocks. Advanced remapping, touch handedness and comprehensive quality controls remain later scope.

## 7. Asset authoring and delivery checklist

1. Approve this style board, Pip silhouette, crest family and in-game sample framing; record revision, approver and exceptions.
2. Graybox reviewed collision geometry first. Render-only work must not edit `levels.ts` solid bounds, gate requirements, objective IDs or physics. Store source geometry separately from decorative mesh; ensure moving visual objects follow the same solid offset.
3. Author reusable asset in Blender (Y-up on export, world-unit scale, applied transforms, named nodes, correct normals/tangents; source `.blend` separate). Export GLB/glTF 2.0 with stable node/material IDs and declared collision relationship. No root motion, embedded scripts, raw DCC files or required external services in runtime.
4. Validate GLB before loading: bounded dimensions, finite transforms, expected anchor/scale, hierarchy, clip names, texture dimensions, material count, required provenance and references. Test fallback; an asset failure must not block movement or corrupt progress. Log validation results; license/credit missing blocks acceptance.
5. Optimize with pruning/deduplication and measured geometry/texture compression. Select Meshopt/KTX2 or additional LOD only after testing actual network/decode/GPU costs. Load area-specific assets on demand, share atlas/material instances and avoid double-dispose.
6. Integrate through existing `World` and small ownership modules (proposed `art/profiles`, `materials`, `assets`, `hero`, `terrain`, `props`, `collectibles`), not a new renderer. Retain procedural fallback and one-switch comparison in development only.
7. Capture same-SHA comparison at normal chase camera, title, narrow-wall, airborne, moving platforms, low health, checkpoint, crest, locked/unlocked gate, portrait and landscape. Review against current collision overlay and original acquisition replays; record screenshot scenario and device, no debug state injection for legal progression.
8. Run local verification (no GitHub Actions) on exact commit, review native tests and browser artifacts; repeat on physical reference devices and lifecycle soak. No production rollout if reference slice fails device budgets or creates a P0/P1 defect.

Asset manifest contract: `id`, `version`, `path`, compressed/decoded bytes, source, license, credit, dimensions in world units, root/pivot/axis, material IDs, clip names, collider binding, LOD and ownership scope. A non-solid asset declares `collision: none`; a renderer shell references a stable solid ID or runtime index, never a speculative second physics shape. Example schema is supplied in `data/asset-manifest-template.json`; it is a proposal, not runtime data.

## 8. Acceptance and unresolved decisions

- Approve exact character species impression, coat trim/buckle and tail silhouette; keep existing ears, cap, scarf and boots. Final mesh, rig and animation are not supplied.
- Approve 1 art profile and 1 shared platform family on actual gameplay captures before producing additional areas. Decide material/shader changes only after comparison.
- Ratify reference hardware budgets after M1. GDD: desktop p95 ≤20 ms, mobile p95 ≤40 ms and sustained ≥30 fps, cold interactive title p75 ≤3 s, hub ≤5 s, warm transition p95 ≤2 s/cold ≤5 s. Earlier art brief's shorthand 3-second playable goal is not the GDD's separate title/hub target; use GDD until revised explicitly.
- Keep all eight original crest IDs and physical routes intact through visual-only work; gameplay additions are a separate B1 package. M1 formal sign-off and B1 geometry acceptance are required before integrating finished art.
- Approve source binary storage policy, authorship/license evidence, rig budget, palette/contrast, and audio replacement scope before expensive production. No M3 area authoring until scope selection at M2 exit.

**Deliverable status:** concept and production specification ready for review; no production GLB, textures, audio, runtime asset loading or browser/GPU acceptance delivered.
