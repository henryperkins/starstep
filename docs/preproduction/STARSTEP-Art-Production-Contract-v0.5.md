# STARSTEP Art Production Contract v0.5

**Approved by Henry · 26 December 2026 · Skykeep Build 3 and subsequent development**

This is the current production standard for the integrated campaign. It supersedes conflicting budgets, methods, lighting restrictions, sequencing and per-change approval rules in [v0.4](STARSTEP-Art-Production-Contract-v0.4.md), [v0.4.1](STARSTEP-Art-Production-Amendment-v0.4.1.md), the [Stage 7 guide](Stage7-Art-Direction.md) and earlier build briefs. Retain the original records, nonconflicting specifications, asset bindings, approved references, decisions and outstanding acceptance work. Follow the [verification guide](../verification/README.md) and [current commands](../../scripts/README.md).

## What a finding means

| Kind | How to act |
| --- | --- |
| Hard requirement | Correct a failure before acceptance. Report the affected build, route and evidence. A missing measurement stays unverified. Continue development and technical checks while addressing the issue. |
| Performance target | Profile the affected scene on the intended devices. Optimize, repeat the route, record the result and document any remaining exception with its cost, benefit and fallback. An exception to a scene target cannot waive hardware qualification. |
| Design guideline | Exercise judgment within the chosen direction. Show why the result works at normal play distance, in motion and with the HUD. |

## Creative authority and review

Henry chooses major directions, including new environments, new asset families and significant changes to the established look or character identity. For a new choice show two or three genuinely different approaches from the same playable frame, preserve sightlines and gameplay edges, and record the selection and scope in the [owner record](stage7/owner-decisions.md). Opt-in studies may precede a decision. A concept or paint-over is a reference. Never sample it for a production texture.

Once the direction is chosen, proceed with routine modeling, material variations, lighting placement, set dressing, finish, LOD, accessibility corrections and optimization. These changes need no new option set or owner vote. Reopen a choice when the creative direction or gameplay scope would change materially. Keep selected references and sources available. Henry retains final artistic acceptance.

**Great Hall · The Royal Post.** The chosen Build 3 family includes the compact grand staircase, soaring timber arches, stained glass, carved walnut doors and royal mail furnishings. Use the hall as a working post office. Make the route, doors and landings easy to read from the entrance, floor and upper level. Stair dimensions, clearance, camera behavior, occlusion and approach views still require playable testing. Direction selection gives no acceptance verdict on those results.

## Hard requirements

- Preserve production Pip, the approved silhouette, proportions, colors, 27 bind targets, clips and movement identity. Keep the raw production GLB at or below **350,000 bytes** with its existing rig, material, geometry, rights, manifest and digest checks. No regeneration or restyling. A usable fallback protects play during failure. Production evidence must show the real asset.
- Keep visual detail separate from simulation. Preserve collision, safe edges, reachable paths, camera clearance, legible hazards and landing information. Avoid false platforms or doors. Keep the five courses, 16 crest identities, progression, confirmed-save feedback and Save V2 intact.
- Keep essential cues readable at minimum quality, in grayscale, with reduced motion and in both phone orientations. Preserve contrast, safe areas, thumb reach and stable input feedback. Quality changes must leave movement, physics and state identical.
- Maintain failure recovery, reliable context restoration and stable warmed resources. Preserve existing device, accessibility, stability and [release requirements](../verification/README.md#release-only). A technical pass, an illustration or a software renderer cannot confer hardware or artistic acceptance.

### Byte limits

Use decimal bytes. Enforce the [machine-readable values](../../scripts/art-contract.mjs) on the appropriate evidence.

| Boundary | Limit | Accounting |
| --- | ---: | --- |
| All Skykeep exported artwork | 3,000,000 | One pool across courtyard, hall and school. Count unique final files by content, including URL imports, inline images, models, baked maps and deferred exports. Exclude editable masters and unrelated course art. |
| Compressed cold startup | 5,000,000 | Count every actual opening response once, including the app, Pip, shared assets, embedded payloads as transferred in bundles, fonts, workers, preloads and pending transfers through settlement. |
| Each additional uncached course | 6,000,000 | Measure new compressed downloads on entry to each course separately. Charge shared files where fetched. Count repeated downloads if they actually occur. A cache hit provides no cold measurement. |

There is no per-room multiplier or extra opening allowance. Defer nonessential interiors, distant detail and later course assets until needed. Any prefetched data arriving during startup counts against startup. Shared resources should be cached. Earlier proposals for splitting the initial payload are planning history.

Keep new Skykeep runtime exports under `src/game/art/assets/skykeep/` with subfolders as needed. This includes assets addressed indirectly or through a lazy loader. The inventory also scans the existing Skykeep, royal and courier import files. Extend the inventory and its tests when adding another location or loading mechanism. Use `node scripts/skykeep/pack.mjs --check` for the export total and `npm run asset:check` for technical validation. A file total cannot establish network cost.

## Rendering and performance

Use the **effective** graphics preset after fallback. Measure a complete visible play frame, including instancing, shadows, transparent geometry and additional passes. Compare peak submitted triangles and draw calls over representative views. Keep raw frames, distributions, preset, device and route. These provisional targets replace the previous +4 calls and +18,000 triangles change allowance and the 132-call and 189,750-triangle arrival figures. They apply to everything drawn together, including through open doors. Asset-library size and an individual mesh count measure different things.

| Effective preset | Visible triangles per frame | Draw calls per frame |
| --- | ---: | ---: |
| Performance | 150,000 | 100 |
| Balanced | 250,000 | 150 |
| High | 450,000 | 225 |

Warn on overages. Inspect frame time, GPU time where available, fill rate, texture residency, upload stalls, memory and stability. Use batching, instancing, spatial culling, LOD, simpler shaders and selective effects before reducing meaningful silhouettes or route detail. Document any remaining overage against matched hardware results. Passing the table alone says nothing about frame pacing.

Retain desktop p95 ≤20 ms and phone p95 ≤40 ms with sustained ≥30 fps. Target 60 fps on capable devices. Preserve title and playable hub p75 ≤3 s and ≤5 s, warm and cold transition p95 ≤2 s and ≤5 s, and median checkpoint recovery under 3 s. Pause-menu and portal returns must each take **under 150 ms** from last displayed frame to first playable rendered Skykeep frame, first and warmed separately. Check 30 minutes of stability, 20 transitions and five remounts. Qualify on actual supported desktop and phone hardware.

### Plan by environment

Each environment owns its loading plan, visible-frame allocation and resident memory plan. Record what loads at entry, what is deferred, what remains shared, what is released and the expected and measured resident cost by preset. Track textures with dimensions, format and mipmaps, geometry buffers, render targets and program counts. Use measured device headroom to set local allocations. Report unavailable byte estimates explicitly. Compare baseline, peak and warmed returns and investigate growth. Avoid counting shared allocations twice.

| Environment | Spend detail on | Stream, simplify or release |
| --- | --- | --- |
| Skykeep courtyard | Castle silhouette, approach landmarks, vegetation and skyline | Batch planting, simplify distant roofs and cull hidden interiors |
| Great Hall | Staircase, crafted timber, stained glass, mail and interior lighting | Defer close detail, bake light, cull obscured wings, preserve door views |
| Courier School | Teaching props, readable motion and station landmarks | Instance repeats and deactivate offscreen motion |
| Meadow Rise | Terrain, foliage, orchard and depth | Tier grass and distance detail |
| Ring Isles | Floating silhouettes, clouds, wind and readable routes | Budget transparent layers and particles |
| Ember Stair | Basalt, lava edges and heat | Limit distortion and overdraw, preserve safe-edge contrast |
| Crown of Skykeep | Ceremonial architecture, Sunwing and finale | Stage restoration effects and unload course-only buffers |

Add an equivalent plan for a new area. Keep transitions gradual and avoid visible pop-in or a synchronous reload on return. Cache reused assets with explicit ownership. Dispose of unused course resources and check repeated entry, exit, restoration and return.

## Design guidelines and asset production

**Toon A is the visual foundation.** Preserve Pip first, then edges and hazards, route, rewards and atmosphere. Keep carved shapes, painted surfaces, clear value separation and restrained movement. Extend compatible material families by environment. Retain the selected Meadow reference and controlled comparison conditions when reproducing that study.

Give interiors and exteriors their own lighting profiles and blend at thresholds. Use baked lighting, ambient occlusion, lightmaps, painted or projected stained-glass light, localized emissive surfaces and limited dynamic point lights on capable hardware. High may add selective bloom and atmosphere. Keep Performance attractive with baked or painted light, simple shading and restrained effects. No essential information may depend on a light, effect or motion that can be disabled.

Select the best authoring method for each asset. Reuse, hand painting, code, Blender, generated 2D and optimized generated 3D are available without a fixed order. Preserve high-resolution editable sources separately. Record creator, rights and license, date, tool and model version, generation prompt and input references where applicable, hand edits, export settings and review status. Use authorized inputs and services. Preserve original mappings on edits. Review tiling at 3 × 3 and at chase distance.

Before integrating a generated or imported model, inspect and clean geometry, scale, axes, pivot, bounds, normals, UVs, material slots and texture sizes. Optimize topology, batching and LOD, check independent collision proxies and validate rigs and animation where applicable. Validate the exported GLB, review it in game and keep a working fallback. Unreviewed source meshes, missing rights or a concept render cannot establish production readiness.

## Playable evidence

Use the integrated illustrated game with normal controls, production Pip, real HUD and a legal route. Match revision, loaded assets, save state, pose, camera, lens, time, motion, graphics settings, effective preset and viewport. Compare treatments on the same playable route. Review desktop 1280 × 800, wide phone 844 × 390 and tall phone 390 × 844 at normal play distance. Inspect actual moving views, turns, returns, airborne and grounded frames, low quality, grayscale and reduced motion. Keep concept, proxy, emulated and hardware evidence clearly labeled.

Use Quick during iteration and Standard at normal completion. Measure a verified isolated candidate with `npm run budget:measure` and `npm run budget:traversal` when assessing transfer and frame costs. Record any unsampled areas or presets. Use physical hardware for qualification. Reserve campaign freeze, production approval and owner decisions for explicit review or release certification. Publication, external commissions and deployment require separate authorization.
