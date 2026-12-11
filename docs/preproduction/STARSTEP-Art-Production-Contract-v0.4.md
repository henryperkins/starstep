# STARSTEP — Art Production Contract v0.4

**The Handcrafted Sky Kingdoms**  
**Status:** approved live cross-milestone supplement (ART-01–ART-06, Henry Perkins, 2026-12-11); approval of production direction and gates, not approval of a sculpt, keyframe, renderer experiment, commission, authored asset delivery, milestone acceptance or permission to integrate.  
**Review date:** 2026-12-11. **Source review pin:** `089f8f74b38546278e6c8ee04c13915b29c0dc8f` on `henryperkins-fictional-eureka`. **M1-only candidate:** `c06ff71c94387912557a25b7dfbd367e0e76e365`. The latest readiness report records a clean gate on M1 `c06ff71` and M2 `397e2d2`; hardware/human acceptance remains open. Confirm current refs before work. The existing D7 canonical-spec precedence remains approved. This correction records the user’s approval of ART-01–ART-06 after the review corrections; individual visual, specimen, asset and device acceptance gates remain open. D8 is an approved dependency, not a completed keyframe acceptance.

## 1. Authority and scope

The GDD defines product and gameplay; milestone documents define scope and gates; approved runtime collision/catalog and recorded design locks define coordinates and behavior. This approved live supplement binds both M2 B2/M2-05–09 and M3-07–09 plus finale presentation to the same acceptance system. Where the GDD or roadmap states a costume, restoration picture, course material, or shading treatment, this supplement controls. Those two product documents have been aligned to it. The v0.3 Pip JSON/CSV supplies character dimensions and names; the visual bible supplies visual grammar and production seeds. Images are subordinate to these contracts. When a source disagrees with an accepted runtime/design decision, stop and record the discrepancy rather than silently choosing an interpretation.

| Authority | Owns | Does not own |
|---|---|---|
| Accepted gameplay + D1–D8 + Stage 6 freeze | Collision, camera, actions, identities, state and course rules | Artistic detail or texture finish |
| This approved v0.4 live supplement | Art decisions, references, tests and approval gates | Gameplay changes or milestone waivers |
| Pip v0.3 rig/proportions/palette/animation/order | Character technical reference and proposed budgets | Exact generated-image measurements |
| Visual Bible v0.3 and asset order | Material roles, construction, shared kit and performance envelope | Immutable approval of shader seeds or old graybox massing |
| M2/M3 milestone docs | Product scope and milestone exit | Competing character or art technical standards |
| Generated imagery and vector compositions | Inspiration, scene intent, provenance | Authoritative mesh, collider, light rig, finished shader or proof of acceptance |

Retain the three archived v0.3 packages and their hashes as historical evidence. Do not rewrite archive contents in place or update a hash to conceal a modified file. These archived sentences stay in place and lose to this supplement: Visual Bible §07 ("do not choose a new species"; "Pip package v0.2 remains unchanged"), the `hero.pip` order row ("unchanged Pip package"), blueprint shot IDs written without a `GEOM/` or `ART/` namespace, and the Pip package line "Not yet approved: species/proportions." ART-01 approves the fox-like proportions and `pip-palette.json` as direction. The sculpt, skin, clips, and in-engine palette check named in that same package line remain unapproved. Add a live revision/supplement and update canonical entry points. Keep the duplicated Obsidian milestone files synchronized or replace duplicates with pointers. M2 uses eleven development crest IDs; M3 scope remains undecided. Concepts and isolated technical experiments can proceed now; production integration still requires the relevant milestone gates.

## 2. Approved production decisions and outstanding evidence

| ID | Decision | Approved direction / outstanding evidence |
|---|---|---|
| ART-01 | Pip identity and reference | Adopt v0.3 fox-like courier proportions and the controlling colors in `pip-palette.json`, not colors sampled from the procedural fallback. D7 precedence already approved; final sculpt and single-model reference views still require visual approval. Reject inconsistent generated costume and stripe variants. |
| ART-02 | Rendering approach | Start with current toon renderer; choose one shared material treatment after paired specimen review. No final texture library before choice. |
| ART-03 | Environment source | Fit only Stage 6 accepted ordered collision extents and marker anchors. Preserve exact safe surfaces. |
| ART-04 | Restoration | Retain M2 manifest-derived state projection. Define M3 finale presentation separately; no collision changes or per-seal light sources. |
| ART-05 | Commission release | Require approved reference views, passing specimen and explicit asset-order dispositions before release of full asset batches. Validate certification tooling independently; certify each authored production asset at its import gate, not at the proxy specimen. An approved concept image is insufficient. |
| ART-06 | M3 continuation | Reuse Pip, renderer, shared kits and UI. Author course-specific material families and shots after M2 acceptance and scope lock. |

### ART-01: one Pip

Approved character direction (not an approved sculpt): compact fox-like woodland courier, broad cream muzzle, short articulated limbs, pointed ears, round terracotta knit cap with cream cuff and **small** ochre pom, short ochre scarf with pale edging, teal coat, one small compass clasp, matching dark matte boots with pale cuffs. Short tapered tail attached to pelvis, bands base-to-tip teal / cream / teal / ochre. Reject orange-and-cream tail, mixed-color boots, large pom, extra belt/pouch/strap costume and shiny vinyl finish from the turnaround. The existing palette's `belt` color does not authorize an extra costume belt; retain it only as a material swatch or explicitly retire that role in a successor palette. No new movement mechanic or species-driven physics.

Controlling sRGB base colors from `pip-palette.json`: coat `#477B70`, cap `#B74C3D`, scarf/tip `#D9A548`, cuff/tail cream `#E8DDC1`, boot `#352B26`, sole `#211D1D`, fur `#EAB18C`, muzzle `#F5E7CF`. Final rendered color must be reviewed in the selected material pipeline, not sampled from AI pixels or the procedural fallback. `buildHero()` at the review pin uses a different palette (coat `#2a6d84`, cap `#e15a45`, scarf `#e2a31b`, fur `#f6d2b4`, boots `#2c241c`); its colors are fallback implementation details, not art authority.

Required reference sheet is rendered from **one** reviewed nonproduction proxy or approved model, not four separately invented views: front +Z, profile, rear, three-quarter, same orthographic scale, neutral feet, plus chase-camera 48/72/96-pixel stress references. Show tail attachment, small pom, matching footwear, clasp and material separations. Include neutral, focused, hurt and celebration expressions. Approve silhouette at actual game scale and on bright and dark backgrounds. Until this exists, label prior turnaround `inspiration only / rejected costume details` prominently on the first page of any artist handoff.

Technical datum: Y-up, +Z model front, +X character-left; root at body center; soles at Y=-0.58. Runtime AABB half extents (0.32,0.58,0.32) unchanged; proposed outer visual envelope width 0.78, height 1.38, depth 0.93 world units. Renderer applies yaw + pi exactly once. Inspect decorative extents in low ceilings and wall kick contacts. Do not enlarge AABB, move contact plane or retune trajectory to fit art. Preserve the 27 named transform targets, comprising fixed non-deforming root plus 26 deform targets, until a measured and approved revision. Node hierarchy and skinning are different contracts: root may be a non-skin ancestor or an unweighted skin joint if exporter requires it; no nonzero weights to root and no nonidentity animated root transform. Bind/model-space target positions are not parent-local translations. Validate one exported model and report actual bounds, parent hierarchy, skin weights and joint names.

Required clips (stable spelling): `idle`, `walk`, `run`, `jump_takeoff`, `jump_air`, `land`, `jump_chain_2`, `jump_chain_3`, `jump_long`, `jump_backflip`, `wall_kick`, `ground_pound`, `dive`, `slide`, `bonk`, `hurt`, `recover`, `celebrate_crest`. All 18 named, actual usable animation tracks, no root motion. Clip names alone are insufficient. Select and interrupt from simulation state/events, actual contact, action and velocity; presentation never writes gameplay state. Preserve authored animation interruption on pause, reset, course change, new action, damage and recovery. The procedural fallback must remain usable when loading fails; activation of fallback **fails the production hero acceptance gate**. It is resilience, not the commissioned deliverable.

## 3. Specimen and rendering decision (ART-02)

**Do not paint or model the full library yet.** First build a tightly bounded in-engine specimen against the current renderer, using existing game camera and collision. Before Stage 6 freeze, use throwaway proxies only; no final environment mesh production or integration.

| Specimen | Existing reference / order ID | Must demonstrate |
|---|---|---|
| Grass crown + soil skirt | Meadow M00/M01; `terrain.grass.crown` and related soil family | Exact support, crisp edge, no overhang, repeatable UVs |
| Timber deck | M07 2.4 x 2.4 x .4; `terrain.wood.deck` | Exact top and footprint, sculpted skirt below, honest landing |
| Destination arch | Skykeep G1 marker; `prop.keep.arch` | Clearly sealed/marked destination, not a traversable aperture through K01; independent course symbols and text |
| Hero-scale proxy | `hero.pip` | Canonical colors, scale, datum, basic deformation feasibility and clearance; same proxy mesh for both comparisons; no production rig/clip certification required |

### Experiment protocol

1. Record exact checkout, browser, GPU, viewport/DPR, active renderer quality and cold/warm conditions. Pin the geometry, camera (52 degree vertical FOV, 5.7 intended chase distance, rest pitch 0.32 rad, actual clipped pose), lights, shadow map, textures and action traces for both alternatives. Record baseline art/geometry screenshots. Preserve WP3 near-plane and landing-marker invariants.
2. Extract explicit surface/material role IDs from current hex-keyed `PAINT`. Preserve baseline texture kind and white-tint behavior for baked-color textures, or explicitly define a neutral tintable texture path. Cache key includes role, texture, tint, emission and relevant shader parameters; do not key only by hex. Test a palette change retaining its intended texture and a level transition resetting its profile. Dispose owned resources, retain shared material/texture cache.
3. A: current `MeshToonMaterial`, shared gradient map, painted texture and existing lighting/shadow pipeline. B: narrowly scoped glTF-compatible material treatment on the same specimen (e.g. MeshStandardMaterial, matte roughness/metal values from the bible as starting seeds); keep renderer, tone mapping and lights unchanged for comparison. If changing a texture treatment is necessary, record as a separate variable. No full renderer replacement, postprocess stack, automatic global PBR migration or new lights.
4. Capture matching actual-engine color and grayscale views, collision overlay, near-wall view, grounded and airborne landing, bright cloud/grass background, and both mobile orientations. Compare raw and compressed transfer, texture decode/upload cost where measurable, triangles/materials/draw calls, GPU/resource counts after warmup and after disposal, raw frame interval p50/p95/p99, CPU submission and actual browser/GPU profiling where available. CPU submission is not GPU time. Use real reference desktop and mobile hardware. Repeat paired trials and record variance and failure cases; software WebGL is correctness only.
5. Select the simplest treatment that meets readability and performance. Default remains toon unless measured evidence justifies B. Record choice, rationale, exact material ID mapping and reviewed profile values in a live art profile. No shipping a mixture by accident. Reject if either candidate depends on unbudgeted features or changes physics. If neither meets the standard, simplify asset treatment before reopening renderer architecture.

Renderer baseline: one hemisphere fill and one directional key, one dynamic PCF shadow map (2048 desktop / 1024 mobile), DPR caps 1.7/1.35, sRGB output and NoToneMapping as current comparison starting point. Keep v0.3 Skykeep and Meadow profile values as *seeds*, not approved output. No per-object point lights; emulate lantern, lava and seal glow with painted color, restrained emissive/unlit materials and pooled effects. No required bloom, volumetric lighting, transmission, ray tracing, custom cloth simulation or fur strands. Reduced motion retains contact, hazard, state and reward cues.

### Distinct specimen and certification gates

The paired in-engine specimen is the next art deliverable. Pass it by showing the four proxies, collision/pose alignment, repeatable role-based materials, matched A/B captures, readability, observed transfer/render cost and resource ownership on the defined reference hardware, then recording the selected treatment and budgets. Validate proxy exports for basic importability and safe disposal if used. A proxy need not contain the production skin, complete rig or all 18 clips. Missing production `pip.glb` remains `not_authored_yet` and does not fail preproduction/specimen review.

The production validator must be developed and tested independently before certification. Its full rig hierarchy, weights, clip-track, no-root-motion, atlas, bounds, provenance and budget checks apply to the actual authored hero at hero import (§5); full asset certification is not a precondition for the four-proxy shading experiment. Passing the specimen is not passing hero import, asset production or M2.

### Provisional performance and export targets

- Initial actual compressed network transfer <= 3,000 decimal kB; uncached course-specific assets <= 4,000 kB, shared cache reported separately. Keep original allocation table; do not count shared data twice. Ratify on reference devices and revise explicitly if necessary.
- Hero raw GLB ceiling 350,000 bytes under current validator, and hero actual transfer allocation 350 kB. Measure both; they are not equivalent. Planning split geometry/skin/container 100, atlas/data textures 140, animation 85, reserve 25 kB. The 85 kB suballocation is a planning target, not permission to delete clips. Report measured contributions where technically possible; if target is infeasible, seek explicit reallocation before relaxing overall cap.
- Hero triangle target 8,000, ceiling 12,000; material target 2, ceiling 3; 1024 px base-color atlas ceiling; max four normalized bone influences per vertex. Separate file mesh triangle counts from instantiated/rendered triangles.
- Provisional GDD device targets: desktop p95 <=20 ms; mobile p95 <=40 ms and sustained >=30 fps; title/hub p75 <=3/5 s; warm/cold transition p95 <=2/5 s under defined conditions. Startup and transfer use the agreed representative mobile/network profile (10 Mbps, 100 ms). M1 hardware ratification remains pending. Never use a software renderer timing as hardware acceptance.

## 4. Environment and reference correction (ART-03)

The Skykeep generated keyframe is a light, scale and craft reference only. Do not trace its architecture, apparent open tunnels, giant fountain, flower scatter, repeated blue banners, extra stars or orange-tail Pip. Require three distinct non-color destination signs: proposed leaf/terrace (Meadow), ring/island (Ring), stair/chevron (Ember), plus actual course labels and lock requirements. The four-point compass-crest motif belongs to rewards, seals and a few significant architectural uses, not every gate and flower. Fountain remains the existing landmark footprint; show the western bypass and portrait direction cue. No fake traversable opening through solid wall K01.

MR-KF01 (`docs/preproduction/meadow-rise-keyframe.svg`) is **staging only — non-rest camera and non-canonical figure**. It is a 1920 × 1080 editable vector composition pinned to candidate `9a9eed9`: grounded arrival, yaw 0, pitch 0.22 rad, vertical FOV 52°, intended chase distance 5.7. Rest pitch in `sim.ts` is 0.32 rad; the staging camera is about 0.55 world units lower at that distance (before obstruction/clipping). Its cream/ochre tail (`#dfd2a7`, `#c18a48`) and coat gradient starting `#428c85` do not follow `pip-palette.json`. The frame shows Pip, coin trail, checkpoint, terraces, summit crest and portions of optional routes; retain it for staging/provenance only, not the composition or costume authority. D8 remains open.

Before Meadow composition approval, redraw/reproject from the actual grounded entry using yaw 0, rest pitch 0.32 rad, FOV 52°, intended distance 5.7 and record the actual clipped camera pose. Use the same canonical single-model Pip proxy (teal/cream/teal/ochre tail, locked coat and matched dark boots) as the paired specimen. Preserve accepted extents including annex and apron; no waterfall, scenery-as-content or new collision. Include the next safe landing, coin trail, crest/goal and readable moss-critter where present in the real route; show Timber Trail approach/landing separately and review portrait framing. Produce actual-engine material target frames after specimen choice. A corrected image/engine capture still requires explicit review; do not mark D8 fulfilled solely because a file exists. Do not commission from the old Meadow crop. An approved frame must be reproducible with permitted renderer features; if it cannot be reproduced, revise the frame rather than engine scope.

## 5. M2 production gate: fail-able definition of done

Use 57 M2 **asset-order IDs** as inventory, not 57 independent GLB files or an automatic art count. Each row must be dispositioned: required authored asset, named shared/reused asset with explicit binding, accepted procedural implementation where suitable, or explicitly approved deferral/removal. No required asset left pending. The six Ring/Ember rows remain deferred for M3. The live index overrides the archived `hero.pip` row’s obsolete “unchanged Pip package” reference: use Pip v0.3 and this contract. Preserve the original CSV and archive bytes; record dispositions in a live successor inventory. Track accepted source file/hash, runtime path/hash, license/provenance/credit, category, material role, ownership, actual measured bytes, anchor/collider policy, validation and captured proof. Reuse kits/instances rather than duplicate geometry. Production hero may not be fulfilled by fallback. Concept boards may not be used as runtime textures.

### Mandatory production shots

Use explicit `GEOM/` and `ART/` namespaces in tickets, manifests and filenames; unqualified historical IDs are not valid live acceptance references. `GEOM/*` retains the 13 recorded blueprint scenarios × two viewports and WP3/camera regressions; written `GEOM/SK-V06` is a separate restoration follow-up, not a fourteenth case in that original audit. `ART/*` is the visual bible/Pip shot matrix below. The crosswalk in §8 and the live index maps every historical geometry shot to related art coverage without making them interchangeable. An art capture cannot replace geometry or human traversal proof. All art shots use the actual accepted renderer/profile with named SHA, asset hash/version, viewport/DPR/quality, save/crest state, course, input, camera/pose/tick, and observed issues. Review moving scenes as clips or sequences, not a single convenient frame. Cover color/grayscale and default/mobile lowest supported profile on relevant scenes.

| Shot | Required content and failure criterion |
|---|---|
| ART/SK-V01 | Grounded arrival; directional cue and west route readable, including portrait where gate center may be out of frame. Fail if blocked onboarding. |
| ART/SK-V02 | Crate approach; all intended step edges and next safe landing apparent. Fail false foothold. |
| ART/SK-V03 | Roof crest ledge; wall, feet and edge legible. Fail clip/visual support mismatch. |
| ART/SK-V04 | Locked/unlocked gates; distinct silhouettes, symbols, requirements and names without hue. Fail implied walk-through wall. |
| ART/SK-V05 | Four matched return-pose captures: (1) nothing earned; (2) earned but unsaved (pending seal); (3) confirmed durable; (4) return with a denied save, retaining session progress without a false saved seal/label (include previously lit seal if applicable). Fail false durability, lost warning or ambiguous changes; verify beacon remains lit if any other seal is durable. |
| ART/SK-V06 | Desktop, portrait, landscape arrival with HUD/touch. Fail hidden approach or controls. |
| ART/SK-V07 (new) | Two separately required subcases: `ART/SK-V07a` wall lane (both contacts, camera turn/reset/escape, no false wall); `ART/SK-V07b` optional long-jump pad launch/landing/recovery (KP05 tree clearance, honest takeoff and landing). Neither capture can satisfy the other. |
| ART/MR-V01 | Entry, first terrace, actual enemy and breadcrumb. Fail if safe next top or enemy indistinct. |
| ART/MR-V02 | Full/short jump and edge with actual feet/contact marker. Fail false contact. |
| ART/MR-V03 | Red branch approach and high airborne view; ordinary/red shapes and timber/grass distinguishable in grayscale. |
| ART/MR-V04 | Hedge discovery, safe reverse traversal, no collidable-looking vegetation or occluded landing. |
| ART/MR-V05 | Summit crest, enabled portal, Continue/Return and durable/pending feedback. Fail ambiguous destination. |
| ART/MR-V06 | Fall/recovery, C1/C2 state and camera settle. Fail apparent checkpoint downgrade or lost cue. |
| ART/MR-V07 | Portrait and landscape two-finger action; low/default profile. Fail obscured landing or unreachable controls. |
| ART/MR-V08 (new) | Timber Trail run-up, first grounded landing, brake zone, safe missed jump and catch apron. Fail misleading decking or overshoot cue. |
| ART/PIP-V01 | Single sculpt neutral views, exact contact and canonical materials. |
| ART/PIP-V02 | Near/normal/far clipped gameplay camera; silhouette not hidden except deliberate existing close-wall handling. |
| ART/PIP-V03 | All supported movement/contact actions and clip interruptions, including bonk. |
| ART/PIP-V04 | Narrow walls, roof steps, moving supports, overhead and edge clearance. |
| ART/PIP-V05 | Damage, recovery, invulnerability, crest and save failure; no misleading animation/saved state. |
| ART/PIP-V06 | Physical desktop, iOS and Android views, touch overlays and small-screen legibility. |
| ART/PIP-V07 | Bright sky, grass, limestone, dark Ember, grayscale, muted and reduced-motion cues. |

The matrix contains 22 art-shot groups (7 Skykeep, 8 Meadow, 7 Pip); SK-V07 has two mandatory separately evidenced subcases.

Required M2 exit: approved Pip identity and one model-derived sheet; recorded material decision and specimen; accepted actual engine Skykeep/Meadow shots above; all 57 rows dispositioned and all required assets integrated and licensed; 18 playable animation mappings and valid rig, art-on versus fallback/off unchanged gameplay traces; local full verification and eleven-crest legal replay with reload; physical modality and viewport review; measured performance and warmed lifecycle plateau; approved geometry freeze and no known P0/P1. Scope-lock decision and Stage 8 study still separate. Failure of any mandatory item blocks B2 completion even if the game still plays.

### Strengthen the existing validator for production import (not the specimen gate)

Current `asset-contract-check.mjs::inspectGlbContract` reads the JSON chunk, counts declared mesh primitives/materials, unique names in `skin.joints` and animation names, and checks raw GLB size. Specification/synthetic fixture success does not prove a valid shipped GLB. The current requirement that all 27 transforms appear in skin.joints conflates the non-deforming root with skin joints. Preserve the 27-node contract, validate 26 deform target names and ancestry, explicitly allow fixed unweighted root as ancestor or skin joint; reject missing nodes, duplicate names, wrong parents, invalid/nonzero root influence, nonidentity root motion. Add fixtures for both legal root export forms and malformed assets.

Extend validation for full GLB chunk/buffer/accessor/index structure (use a standards-conformant glTF validator when available), finite transforms, skin hierarchy and inverse-bind data, decoded image dimensions/texture color space, normalized and valid weights with <=4 nonzero influences, actual clip channels/tracks/duration and required names, no root-motion channels except identity, neutral model-space sole and bounds measurements (and transformed contact in engine), manifest references/hash/licenses/ownership, required asset status, supported extensions and fallback policy. Measure file bytes and actual network transfer separately. Import in engine and test mesh placement, actual animations and disposal; do not pretend static validation proves those. Missing production GLB remains `not_authored_yet` and is acceptable during preproduction and proxy specimen review; it cannot pass the production hero import or M2 art acceptance gate. Use local tests, no GitHub Actions.

## 6. Restoration and finale state contract (ART-04)

Keep existing M2 `projectRestoreSeals` in `src/game/course-rules.ts` as gameplay-state source. Seals bind to manifest IDs, not anonymous count or image; current layout is 11 entries, row sizes 6 and 5, facade Z=-11.88, row Y=5.0/3.9, spacing X=1.15. Beacon anchor (0,6.3,-11.88). Do not move collider or gate. For selected M3 manifest use a reviewed responsive facade layout; do not hardcode eleven or add seals for omitted content. Preserve distinct meaning of `found` and `durableFound`.

| State/event | Seal appearance | Beacon/architecture | Navigation and feedback |
|---|---|---|---|
| Unowned ID | Matte carved stone | Inactive if no earned/durable crests | Actual locked state from simulation |
| Earned, not durably confirmed | Outline/pending symbol, no completed brass | Pending beacon if no durable IDs; if another ID is durable beacon remains lit | Persistent warning and retry; earned session count still determines M2 gate availability |
| Confirmed durable ID | Restrained brass insert | Beacon lit after first durable ID; more individual inserts reflect accumulation | Journal and reload agree; no false write success |
| M2 thresholds 0/1/3 reached | No special seal unrelated to actual earned ID | Gate icon/lock/sign changes only; no physical arch opening or new collider | Meadow 0, Ring 1, Ember 3; preserve accepted early-Ember consequence |
| M3 gate condition met | Same per-ID semantics | Marker availability only; use selected count + route prerequisites and approved legacy access | No visual shortcut around gate rules; legacy does not bypass finale |
| Finale earned, write pending | Finale seal pending | Session achievement may be shown with warning; do not depict durable restoration as complete | Retry, continue or leave with explicit warning |
| Finale durably confirmed | Finale seal lit | Proposed completed-crown treatment using material/mesh state, not extra lights | Victory/credits, then Continue; 100% derived separately from all selected IDs |
| Reload completed save | Stable restored state | No duplicate ceremony or reward | Continue/postgame; no forced replay of credits |

M3 finale storyboard proposal: brief arrival/contact acknowledgement, reveal existing beacon/crown finish and seal, immediate skippable victory/credits choice. Suggested nonessential reveal <=3 seconds, skippable from first frame; reduced-motion substitutes static before/after emblem and text with no camera sweep, flash or moving particles. No forced cutscene, automatic movement, additional unlock flag or camera-as-physics. All relevant inputs retain ownership; animation does not grant/save reward. Full completionist acknowledgement separate from victory. Author storyboard and measure during M3 finale work only after scope selection.

## 7. M3 art extensions (ART-06)

No new campaign content or conditional-course asset production before accepted M2 and selected 16/24 manifest. M3 work packages inherit this contract rather than just a palette list. For each included course: approve geometry-anchored gameplay frame, material specimen, explicit asset-order delta and budget allocation, actual shot matrix and local replay/physical acceptance; reuse shared systems and materials whenever possible. Use proposed names below as review handles, not approved new asset IDs or orders. New material families are explicit work, not automatically included in M2 kit. No new AI behavior for material variants.

| Course | Distinct material/kit direction | Mandatory shot IDs and proof |
|---|---|---|
| Ring (both scopes) | Pale matte cloudstone crown, cool slate side, restrained brass safe rim, separate non-solid wisps; moving rim follows runtime solid offsets. Fog near/far and sky contrast chosen from real longest mandatory sightline; don't fade target into cloud. Reuse hero, marker, coin/crest and feedback. | ART/RI-V01 entry & next island silhouette; ART/RI-V02 widest required airborne crossing (landing disc on true support, no wisp masquerade); ART/RI-V03 mover extrema and seam; ART/RI-V04 red/secret/recovery/return; ART/RI-V05 low profile and grayscale depth. |
| Ember (both) | Storybook miniature forge masonry, matte basalt, pale safe treads, engraved wall chevrons, painted/emissive lava with stable pattern and luminance. No industrial realism or point lights. Candidate moss-critter material variant only if existing actor is in course, preserve hitbox and cues. | ART/EM-V01 safe approach beside lava color/grayscale; ART/EM-V02 alternating wall contacts and near-plane; ART/EM-V03 vault crest/feet; ART/EM-V04 lava recovery/return; ART/EM-V05 low profile, lava pattern visible without effects. |
| Tideglass (24 only) | Reuse timber/stone; sea-glass is opaque matte painted teal with worn edge accents, no unbudgeted transmission/refraction. Docks, rope/crane silhouettes and timing markers; water visually below/alongside support as fall hazard, distinct edge, no swimming. | ART/TG-V01 dock boundary/approach; ART/TG-V02 timed moving-platform extrema; ART/TG-V03 momentum landing/return; ART/TG-V04 water recovery and low profile. |
| Moonwood (24 only) | Deep evergreen canopies and amber lantern paint/emissive accents; cool lifted fill, no violet-gray gloom or individual lantern light. Explicit canopy surface/wood family and foliage that cannot hide landing; material-only enemy variant if necessary. | ART/MW-V01 entry/next safe platform; ART/MW-V02 canopy jump/wall/mover; ART/MW-V03 secret/red path/return; ART/MW-V04 low-profile and grayscale shadow traversal. |
| Finale (both) | Reuse Skykeep stone/timber/crest/beacon, only capstone-specific anchors and restrained effects; separate bounded course if selected design. | ART/FN-V01 capstone three-stage ascent/landing; ART/FN-V02 finale earned pending vs durable, before/after restored hub; ART/FN-V03 normal/reduced-motion/skip/credits/continue/reload/100% recognition. |

For all courses, include default and actual lowest supported rendering profile, relevant desktop and physical mobile orientations, grayscale, HUD/safety and motion/audio-off checks. Do not invent a new graphics settings feature in M2 to satisfy wording. At M2 art approval identify the actual existing constrained/mobile render profile and document minimum supported settings; if not sufficient, formally schedule bounded quality-profile implementation rather than assume future M4 toggles. Review fog and key/fill using measured runtime reach/contrast, not speculative shader values. Add M3-specific order rows after scope lock; six existing deferred rows are a starting catalog, not complete Ring/Ember kit. Preserve actual human route acceptance and M3 replay/save graph gates separately.

## 8. Documentation and implementation handoff

ART-01–ART-06 are approved by the user on 2026-12-11, with the corrections in this revision. Publish as a documentation-only reconciliation on the designated candidate branch; the live preproduction index is the entry point. Do not modify the archived packages or their provenance. No gameplay, asset authoring, renderer changes or production integration in that documentation change.

| Destination | Required change |
|---|---|
| `docs/STARSTEP — M2 Vertical Slice.md` and Obsidian copy | Link controlling contract; replace loose art definition of done with Section 5 gates; link exact 18 clips and hero export contract; add specimen prerequisite to M2-05; bind M2-06/07/08/09 to shot matrix and approved geometry. Distinguish fallback from production completion. |
| `docs/STARSTEP M3 Complete Campaign.md` and Obsidian copy | Link inherited contract and per-course material deltas/shot IDs. Make geometry and scope lock prerequisites; extend M3-07/08/09 acceptance and finale storyboard; clarify lowest supported profile. |
| `docs/preproduction/README.md` and live index | Link controlling v0.4; include full shot crosswalk below, approval/status, staging-only notices and the live `hero.pip` row override. Distinguish archives from current requirements; keep archived hashes and inventory unchanged. |
| `docs/preproduction/visual-bible-v0.3/STARSTEP-Visual-Production-Bible.md` | Keep archive unchanged; live successor/errata redirects section 07 to Pip v0.3, pins current geometry freeze and namespaced art shots. Generated keyframe is light/scale/craft only. |
| `docs/superpowers/specs/2026-12-10-m2-stage1-handoff.md` | Preserve D7/D8 lock and history; link new art decisions without claiming approval of unreviewed model or extending Stage 2–5 waiver. |
| Stage 6 handoff / later Stage 7 plan | Pin accepted geometry, actual rest/clipped camera, profile, asset-order IDs; distinguish proxy specimen approval from production import certification. D8 reference approval remains a separate Stage 7 prerequisite. |
| `scripts/asset-contract-check.mjs` & tests (separate later tooling change) | Implement role-based rig/export validation and production readiness reporting described in §5; preserve synthetic/spec tests and distinguish unbuilt assets. |

### Live shot-ID crosswalk (mirrored in the preproduction index)

The geometry column preserves the 13 captured scenarios and the separately written SK-V06 follow-up. Related art evidence complements, but never substitutes for, geometry, human route or device proof.

| Historical geometry ID (use namespace) | Geometry scene | Related art ID(s) | Art obligation / collision warning |
|---|---|---|---|
| `GEOM/SK-V01` | Arrival; Meadow gate center (portrait intentionally out of frame) | ART/SK-V01; ART/SK-V06 | Arrival cue/route; arrival HUD and controls |
| `GEOM/SK-V01B` | West fountain bypass; Meadow gate center | ART/SK-V01; ART/SK-V06 | Bypass and arrival controls |
| `GEOM/SK-V02` | Crate approach; K05 top | ART/SK-V02 | Crate steps and next landing |
| `GEOM/SK-V03` | Roof approach; K07 landing | ART/SK-V03 | Roof ledge and feet |
| `GEOM/SK-V04` | Wall lane; both contact normals | ART/SK-V07a | Wall-lane art; ART/SK-V04 instead means locked/unlocked gates |
| `GEOM/SK-V05` | Practice long jump; KP05 landing | ART/SK-V07b | Pad launch/landing/recovery and tree clearance; ART/SK-V05 instead means restoration |
| `GEOM/SK-V06` | Written return-pose restoration follow-up (not in original 26 viewport cases) | ART/SK-V05 | Four restoration captures; ART/SK-V06 instead means arrival HUD/touch |
| `GEOM/MR-V01` | Arrival; first terrace top | ART/MR-V01 | Entry, enemy and coin trail |
| `GEOM/MR-V02` | First terrace; first safe landing | ART/MR-V02 | Short/full jump and contact |
| `GEOM/MR-V03` | Red ascent; M08 landing | ART/MR-V03 | Red branch, color/grayscale |
| `GEOM/MR-V04` | Hedge branch; M06 safe shelf | ART/MR-V04 | Hedge route and safe return |
| `GEOM/MR-V05` | Summit return; interaction target | ART/MR-V05 | Summit reward, portal and save state |
| `GEOM/MR-V06` | Timber Trail launch; MP04 landing/brake/miss/catch apron | ART/MR-V08 | Mastery crossing; ART/MR-V06 instead means recovery/checkpoint |
| `GEOM/MR-V07` | Recovery checkpoint; summit terrace, fall/respawn | ART/MR-V06 | Recovery/checkpoint; ART/MR-V07 instead means portrait/landscape controls |

### Release order

1. ART-01–ART-06 and the corrected reference policy are approved. Next art deliverable: the bounded paired in-engine specimen (§3), with corrected single-model Pip proxy views and a new rest-camera Meadow reference as required by D8. No commission or production-asset integration yet.
2. Close M1 and Stage 6 gates; freeze geometry/camera/anchors. Isolated specimen and importer/validator tooling may proceed in parallel; final meshes and runtime integration wait for authorization.
3. Pass the four-proxy renderer/material specimen and record the selected treatment, reproducible engine quality target, measured budgets and corrected/approved Meadow and Pip reference views. Review asset-order dispositions. This gate does not require a production GLB, 27-node production hierarchy or 18 baked clips. D8 must be satisfied before final Meadow production.
4. Author/import/approve Pip and reusable kits in small reviewable batches. At hero import, run full production validator and in-engine tests for 27 transforms (26 deform targets and fixed unweighted root), skin, weights, bounds, all 18 usable clips/no root motion, material/texture limits and measured budgets. Certify other required assets at import, including rights, ownership and placement. Procedural fallback is not production certification. Keep gameplay invariant; execute all §5 acceptance gates before M2 sign-off and campaign selection.
5. Apply §7 to included M3 courses. No new mechanic, renderer rewrite, campaign asset production for omitted courses, GitHub Actions, merge or deployment without separate authorization.

## Primary references

Live documents on this branch:

- [M2 milestone](<../STARSTEP — M2 Vertical Slice.md>) and [M3 milestone](<../STARSTEP M3 Complete Campaign.md>)
- [GDD](../STARSTEP-GDD.md) and [roadmap](../STARSTEP-Roadmap.md)
- [Stage 1 lock](../superpowers/specs/2026-12-10-m2-stage1-handoff.md), [Stage 6 spec](../superpowers/specs/2026-12-10-m2-stage6-interface-graybox.md), [readiness ledger](../verification/m2-candidate-readiness.md)
- [Visual Bible v0.3](visual-bible-v0.3/STARSTEP-Visual-Production-Bible.md) and [Pip v0.3](pip-v0.3/Pip-Character-Package.md), archived text with the overrides in §1
- [Asset Craft Sheets, issue 0.1](asset-craft-sheets/STARSTEP-Asset-Craft-Sheets.md), a proposed per-asset handbook, not an approved commission
- [Meadow staging frame](meadow-rise-keyframe.svg), the labeled file, not an older pin

Runtime and validator at the review pin `089f8f7`, unchanged by the art-doc alignment:

- [Renderer](https://github.com/henryperkins/starstep/blob/089f8f74b38546278e6c8ee04c13915b29c0dc8f/src/game/render.ts), [restoration projection](https://github.com/henryperkins/starstep/blob/089f8f74b38546278e6c8ee04c13915b29c0dc8f/src/game/course-rules.ts#L106-L125), [asset validator](https://github.com/henryperkins/starstep/blob/089f8f74b38546278e6c8ee04c13915b29c0dc8f/scripts/asset-contract-check.mjs#L125-L235)

**Evidence boundary:** the user approved ART-01–ART-06 as the corrected live production contract on 2026-12-11. This is approval of direction, precedence and gates, not approval of a finished Pip sculpt, corrected Meadow reference, shader choice, finale timing, measured budget, asset certification, commission, integration or milestone. This pass changes documentation and staging labels only; no image redraw, mesh, shader comparison, actual asset import, hardware profile or gameplay test was executed. Existing D7/D8 and runtime contracts are retained; D8 remains unsatisfied. Next art deliverable: paired in-engine specimen.
