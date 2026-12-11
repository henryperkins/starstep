# STARSTEP — Asset Craft Sheets

**The Handcrafted Sky Kingdoms**  
**Issue 0.1 · 2026-12-11 · Proposed production recipes and disposition review**

Controlling authority: approved [Art Production Contract v0.4](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/docs/preproduction/STARSTEP-Art-Production-Contract-v0.4.md). Source review pin `961cd293e6b9e337633c17f76e51aacbc99b83c2` on `henryperkins-fictional-eureka`. This is the missing asset-specific layer beneath that contract, **not a replacement for it, a signed commission, a geometry freeze, or approval of new artwork**. No changes to the archives, gameplay or repository. M1 acceptance, Stage 6 freeze, D8 and the paired specimen remain separate gates.

## 1. Inventory and release policy

The archived order register has 63 rows: 57 M2 and six already deferred Ring/Ember rows. Six of the M2 rows are audio (four shared cue families and two ambience families). We verified the reproduced CSV against the recorded SHA-256 `14be4a23dedcc2ac1f143c42c5f6f950d5ed444d83b22eeea44d02ec0b24ca92`; the 63 proposed craft records match every original ID exactly once. Each original ID retains its owner, scope, anchor description and budget group. New recipes, proposed routes to files and binding names are live suggestions, not alterations to the historical archive.

| Proposed disposition | M2 rows | Meaning |
|---|---:|---|
| Author | 20 | Produce one reviewed source asset or family, including non-mesh UI/audio deliverables; not one GLB per order. |
| Shared binding | 16 | Reuse an existing proposed source mesh, material, procedural component or licensed UI family; record concrete binding. |
| Procedural | 14 | Retain/refine dimension-bound generators, cues or state presentation after actual review. |
| Defer/remove | 7 | Candidate optional scenery without a defensible current placement; no asset or new prop until explicit decision. |
| Total | 57 | Every row still needs explicit disposition approval. |

The hero is mandatory authored production art; fallback never satisfies it. A shared binding cannot refer to an absent asset and a procedural disposition must still have art acceptance. If a proposed mesh has no source anchor, either approve a non-solid placement under the existing geometry policy or explicitly remove/defer it. Do not add scenery just to satisfy the order count. These counts are proposed dispositions, not final file counts.

The editable [CSV](data/asset-craft-register.proposed.csv) and [JSON](data/asset-craft-register.proposed.json) include a proposed build type, fit, construction, paint, complexity, shot IDs, reuse, path proposals and unfilled evidence fields per ID. `source-order-v0.3.csv` is an exact reproduced historical order, not a replacement. `m2-inventory-gap-register.proposed.json` and `m3-family-briefs.proposed.json` are separate proposal registers.

## 2. Common workshop instructions

**Approve from the game, not from a concept crop.** Use the 52° vertical chase camera, intended 5.7-unit follow distance, rest pitch .32 rad and actual clipped camera. Do not change collision, pickup radius, movement, course graph or camera to fit art. MR-KF01 is staging only (pitch .22 and non-canonical Pip). D8 requires corrected rest-camera reference with canonical proxy and explicit approval. Generated images are mood references and not source meshes/textures.

### Work order for each piece

1. Establish immutable geometry/anchor ID from the accepted course; write reference bounds, origin, transform, ownership and whether it is collision-bound, non-solid, actor, pickup, UI or procedural. A provisional recipe can be blocked out against current candidate, but not commissioned as final geometry until Stage 6 approval.
2. Block silhouette in Blender (or equivalent proven DCC). Use applied positive transforms, Y-up export, named root, stable axes, no hidden colliders, simple normals and a flat honest safe surface. Use one unit module with world-unit UV scale or explicit dimensions. A top-center pivot for surfaces is distinct from a bottom-center prop or body-centered hero.
3. Paint base color in sRGB; data textures linear. Broad strokes, visible edge and large seams. Use shared tiles or atlases; do not bake a screenshot into paint. Reuse by binding or instancing; avoid unique sculpture per platform. Preserve actual moving support offset and existing resource ownership. Keep `.blend`, paint master, animation master and license/provenance out of runtime under `assets/source/` or documented art workspace. Ship GLB for authored 3D meshes; procedural geometry, SVG/DOM, font and audio are explicit separate representations.
4. Compare identical four proxies in actual game: grass crown/soil, M07 deck, sealed arch, canonical single-model Pip proxy. Current `MeshToonMaterial` + shared gradient versus bounded matte glTF material treatment; same meshes, camera, light, pose/replay and texture where possible. Separate any changed variable. First decouple literal hex lookup `PAINT` from semantic role; mapped base color remains white-tinted unless an explicit neutral tint is approved. Cache key = role + texture identity/version + tint + emission + selected material treatment. One directional key, hemisphere fill, existing shadow/contact system. No renderer rewrite or extra point lights. Only after evidence choose one pipeline and approve the reference frames. Four proxies do not require finished hero rig or clips.
5. Author the approved production piece, check raw export structure/metadata, actual dimensions, source and runtime hashes, license, runtime import, fallbacks, skin/animation where applicable and disposal. Record true raw and network bytes, triangle counts (source and instantiated/rendered), material slots, decoded texture dimensions and draw calls. Compression is a measured choice, not an assumed requirement. The current hero validator's root/joint-name check is insufficient; separately implement the v0.4 actual rig/weight/clip-track/no-root-motion validator before hero import.
6. Capture required ART shots at exact SHA, asset hash, camera and pose/tick, viewport/DPR/quality, state and source profile. Include grayscale, relevant mobile orientations, collision overlay, moving sequence for contact, reduced motion and audio-off. Reject misleading foothold, hidden critical UI, false state, clipping, resource growth or budget miss. GEOM evidence, legal replay and actual human/device acceptance remain independent.

### Technical allocation seeds, not approved additional caps

The v0.3 startup envelope is 3,000 decimal kB compressed network transfer: app shell 1,100; hero 350; shared 450; keep unique 500; UI 180; shared SFX 120; reserve 300. Meadow uncached assets 4,000 kB: terrain meshes 700; structures 900; foliage 650; props 350; course textures 750; course audio 300; reserve 350. Count initial resources once and course-local uncached bytes once. Do not double charge shared cached meshes; if shared foliage appears in Skykeep, its first-load cost belongs to startup, not hidden in Meadow. Record original `budget_group` and proposed actual allocation separately. These allocations are planning targets until hardware measurement; no individual row is entitled to consume the group cap.

| Surface / resource | Authoring seed | Accounting rule |
|---|---|---|
| Shared stone, wood, grass/soil/sand | 256–512² tiling textures or equivalent combined regions, sRGB color only initially | `initial.shared`; one copy per distinct texture; no 1k per prop. |
| Keep accents and crest/coin atlas | 128–256² effective regions; shared stone/wood tiles reused | Charge unique Keep accents to `initial.keep`, shared pickups to `initial.shared`. |
| Foliage and critter | 256–512² combined atlas; shared preload only if used in keep | Charge startup portion if loaded for keep; unique Meadow assets count only uncached Meadow bytes. |
| Pip | 1024² ceiling, 2 target/3 slots maximum; 8k target/12k triangle ceiling | 350,000 raw GLB bytes **and** 350 kB actual transfer target; 100/140/85/25 kB allocation seeds geometry/atlas/clips/reserve. Do not delete clips to hit budget. |
| Marker/UI | Shared vector glyphs, no icon font; wordmark ≤20 kB, icon additions ≤25, remaining font target ≤135 kB | Proposed splits inside existing 180 kB UI allocation; actual JS/icons/font and fallback measured. |
| Effects | Shared geometry or small 128² sprite tile only if justified; the live pool is 28 particles; a cap of 24 is a proposed reduction, not the current pool. No per-object lights | Budget measured with full simultaneous actual gameplay; no particle is collision. |
| Audio | Original procedural bank or short 48kHz source masters/compact supported files; low-volume 15–25s ambience seed | Initial shared SFX 120 kB, Meadow area audio 300 kB; keep ambience startup fetch charged if present before first playable. Music gap requires explicit allocation. |

All non-Pip triangle/dimension/texture/effect seeds in §3–4 are newly proposed engineering starting envelopes, not commitments derived from measurements. Measure the first specimen and revise allocations in writing before scaling the library. No arbitrary triangle floor. Actual budgets and reference-device minimum supported profile are ratified by M1/M2 hardware review, not inferred from headless WebGL. Preserve the GDD provisional desktop p95 ≤20 ms, mobile p95 ≤40 ms and sustained ≥30 fps, p75 title/hub ≤3/5s, warm/cold transition p95 ≤2/5s and lifecycle gates. Use actual transfer on representative network (10 Mbps/100ms). No new quality menu assumed.

### Visual construction studies

The editable SVG plates are deliberately flat technical schematics. They prescribe relationships, motifs and relative envelopes, not an approved sculpt, texture atlas, production-ready icon set or actual engine render.

- [Surface construction](boards/01-surface-construction.svg)
- [Keep architecture and small props](boards/02-architecture-and-props.svg)
- [Foliage and moss-critter](boards/03-foliage-and-critter.svg)
- [Gameplay glyph grid](boards/04-gameplay-glyphs.svg) and [24-grid source symbols](boards/gameplay-glyphs.proposed.svg)
- [Restoration and effects](boards/05-restoration-and-effects.svg)

## 3. M2 craft recipes — all 57 IDs

All recipes below are **proposed**. The archived row remains identifiable. `Author` includes sound and vector assets; `Shared binding` requires an explicit actual reused source at release. Neither proposal nor source existence is completion. The JSON register stores the full recipe and proposed paths for implementation tickets. Every row inherits the common tests in §2 plus its specific failure test. Exact geometry comes from frozen runtime, not drawing pixels.

### Character

#### `hero.pip` — Author

**Representation:** skinned GLB. **Owner / original budget:** shared / `initial.hero`.

**Form:** Compact fox-like courier; broad cream muzzle, pointed ears, round terracotta knit cap and small ochre pom, teal coat with one compass clasp, short ochre scarf, matching dark boots and tapered four-band tail.

**Fit and datum:** Body center (0,0,0); Y-up, +Z forward, +X left; neutral soles −0.58. Envelope ≈.78 W ×1.38 H ×.93 D; AABB HALF extents .32/.58/.32, full .64×1.16×.64.

**Build:** Block a single mesh from the Pip v0.3 dimension/rig schedules; sculpt volumes; retopologize around jaw, hips, knees, elbows and ankles; UV one atlas; bind 26 deform targets beneath fixed unweighted root; normalize ≤4 influences; test tuck, wall, backflip and contact, then author all 18 clips at 30 fps seed. Export identity root, no animated root motion; validate all clips, usable tracks, skin/bounds and real game adapter.

**Paint:** Use pip-palette.json exactly: coat #477B70, cap #B74C3D, scarf #D9A548, cuff #E8DDC1, fur #EAB18C, muzzle #F5E7CF, boots #352B26, soles #211D1D; tail teal/cream/teal/ochre. Broad painted seams, matte fabric and fur, no pouch or belt.

**Complexity seed:** 8,000 target, 12,000 ceiling triangles; 2 target/3 ceiling slots; ≤1024² atlas; 350,000 raw GLB bytes AND 350 kB transfer share.

**Acceptance check:** Single-mesh orthographic + 3/4, 48/72/96px views; all 18 clip/action and interrupt checks; sole contact, close wall, grayscale, actual hardware; fallback works on failure but cannot pass hero production.

**Proof:** `ART/PIP-V01`, `ART/PIP-V02`, `ART/PIP-V03`, `ART/PIP-V04`, `ART/PIP-V05`, `ART/PIP-V06`, `ART/PIP-V07`.

**Path proposal:** `assets/source/hero/pip.blend` → `public/assets/hero/pip.glb`.

**Review note:** Authoritative v0.3 Pip JSON/CSV and approved ART-01; specimen proxy is not the finished hero. No hair cards, cloth solver or root motion.

### Surface system

#### `terrain.grass.crown` — Procedural

**Representation:** dimension-bound procedural top using authored tiling material. **Owner / original budget:** shared / `initial.shared`.

**Form:** Flat carved green slab, one crisp edge; subtle painted patch variation.

**Fit and datum:** Solid top-center; scale to full actual X/Z bounds, cap thickness min(.22, .5×solid height) as starting construction; do not exceed footprint. Bind K00, M00–M05, MP00/MP00B.

**Build:** Build reusable box/topology generator or normalized unit cap; retain horizontal top up to exact edges, keep chamfer on non-contact lower edge; generate world-unit UVs on top and separate side UVs. Merge/batch stationary solids; offset movers from Sim.

**Paint:** terrain.grass #729452; moss #476947 only in skirt/edge. 256–512² tile seed; paint broad patches and few broad tufts, not noisy lawn.

**Complexity seed:** 12–96 tris per simple cap seed; 1 shared material; exact count depends on generator.

**Acceptance check:** Collision overlay and downward view align all support corners; no fake landing lip, seam gap or platform shift; revise current 1.012/1.02 visual overhang in art path only and preserve WP3 visual box handling.

**Proof:** `ART/SK-V01`, `ART/MR-V01`, `ART/MR-V02`, `ART/MR-V08`.

**Review note:** One role/tiling material, not a bespoke GLB per slab; procedural retention requires approval. If an authored unit cap replaces generator, ship GLB and prove UV scaling.

#### `terrain.soil.skirt` — Procedural

**Representation:** dimension-bound procedural side mesh / tile. **Owner / original budget:** shared / `initial.shared`.

**Form:** Tapered-looking carved soil mass with horizontal broad strata; no prominent root shelves.

**Fit and datum:** Same solid top-center binding; below cap down to approved minY, entirely within support extents; no visible horizontal ledges beyond crown.

**Build:** Generate flat vertical side planes with inset shallow cuts on lower visual bands; close bottom; keep side mass touching cap. World-space or repeat UV consistent with unit scale.

**Paint:** Warm soil proposed #9B7653 with muted #765C45 strata, underside darker; shared 256–512² paint tile; paint rather than model tiny roots.

**Complexity seed:** 12–160 tris/slab seed; 1 shared material.

**Acceptance check:** From below and above, no fake step, visible void or visual hole; same seam on MP00/MP00B; landing read at mobile cap.

**Proof:** `ART/MR-V01`, `ART/MR-V02`, `ART/MR-V04`, `ART/MR-V08`.

**Reuse:** terrain.grass.crown assembly; role terrain.soil.

#### `terrain.stone.cap` — Procedural

**Representation:** dimension-bound procedural top / tile. **Owner / original budget:** shared / `initial.shared`.

**Form:** Broad parchment limestone top with restrained joint marks; flat, readable rim.

**Fit and datum:** Top center, exact frozen stone AABB; e.g. K07 4.4×2.9×.7 and KP01–03, KP06/07 tops.

**Build:** Reuse cap generator; no raised mortar or proud bricks on contact face; bake broad edge contrast into UV/material. Keep top plane at maxY.

**Paint:** stone.limestone #E8DDC1; shadow #AC9D80; 256–512² shared stone tile; broad strokes and short seams.

**Complexity seed:** 12–96 tris/cap seed, 1 material.

**Acceptance check:** K07 and steps visually exact; wall kick top/side truthful, no tile seam catch or false footing.

**Proof:** `ART/SK-V02`, `ART/SK-V03`, `ART/SK-V07a`.

**Reuse:** Shared cap geometry strategy, stone material role.

#### `terrain.stone.face` — Procedural

**Representation:** dimension-bound procedural sides / tile. **Owner / original budget:** shared / `initial.shared`.

**Form:** Solid carved masonry face, staggered broad block courses, subtle inward recesses only.

**Fit and datum:** Top-center, existing stone side planes, from cap underside to minY. Contact walls keep visual face flush with AABB.

**Build:** Build planar tiled faces with optional shallow inward grooves in non-contact areas; use painted joints on wall-kick lanes; preserve exact contact plane; no individual extruded bricks.

**Paint:** Limestone and muted shadow; 256–512² shared masonry tile with staggered joints.

**Complexity seed:** 12–160 tris/solid seed; 1 material.

**Acceptance check:** Both wall contacts and close-camera clipping pass; no misleading handholds or protruding collision-free ledge.

**Proof:** `ART/SK-V03`, `ART/SK-V07a`, `ART/PIP-V04`.

**Reuse:** terrain.stone.cap assembly.

#### `terrain.wood.deck` — Author

**Representation:** reusable modular GLB plus dimension binding. **Owner / original budget:** shared / `initial.shared`.

**Form:** Rectangular plank crown with rounded-looking painted edges, four broad board bands at M07; ends show end grain.

**Fit and datum:** Top-center. M07 reference 2.4×2.4×.4, top Y1.5; same recipe fitted to M07–14 and MP01–04, KP04–05. Exact width/depth/top; no proud pegs.

**Build:** Model a rectangular capped unit deck; split visual bands via UV or coplanar seams, no physical gaps; bevel inward/downward below crown, UV repeat lengthwise; export normalized unit and explicit reference dimensions; scale geometry while maintaining grain density.

**Paint:** wood.timber #C79458; broad honey strokes and dark endgrain, 256–512² shared wood tile, peg details painted.

**Complexity seed:** 80–240 tris/module seed, 1 shared material.

**Acceptance check:** Overlay exact extents including 3×5 MP04; repeated seams read as solid top, not cracks; brake, catch and red coin landings verified.

**Proof:** `ART/SK-V07b`, `ART/MR-V03`, `ART/MR-V08`.

**Path proposal:** `assets/source/terrain/wood/deck.blend` → `public/assets/terrain/wood/deck.glb`.

#### `terrain.wood.support` — Shared binding

**Representation:** underside component of deck kit. **Owner / original budget:** shared / `initial.shared`.

**Form:** Shallow crossbeam/underside mass, two painted joist bands, no upright fake platforms.

**Fit and datum:** Same top-center deck; fit within existing sy below cap, not a decorative column filling clear space beneath airborne platforms.

**Build:** Use underside mesh/UV region in terrain.wood.deck GLB; rectangular inward supports, cap seam; cut to thickness for .35 or .4 deck and .75 pads.

**Paint:** Same wood tile and dark underside band; no new texture.

**Complexity seed:** 0 new unique mesh when integrated; if separate, 24–96 tris seed, shared material.

**Acceptance check:** Underside clearance and camera pass; no visual blocker across a legal path; no duplicate overlapping support shell.

**Proof:** `ART/MR-V03`, `ART/MR-V08`, `ART/SK-V07b`.

**Reuse:** terrain.wood.deck / named underside.

### Architecture

#### `prop.keep.wall` — Shared binding

**Representation:** stone surface assembly. **Owner / original budget:** keep / `initial.keep`.

**Form:** Broad keep facade with large staggered masonry, plain horizontal cap; three separate destination markers in front, not openings.

**Fit and datum:** K01 center X0/Z−16, 26×8×8, top8; front face Z−12; assemble within frozen bounds, bottom-center or seam anchors.

**Build:** Bind terrain.stone.face and cap; paint staggered courses and shallow seam strips; facade accent modules sit only where approved; leave seal anchors clear. Do not overlay second solid shell.

**Paint:** Limestone/stone shadow shared tile; limited terracotta only roof accents.

**Complexity seed:** No second unique wall mesh; cap/face counts charged to terrain role; any facade insert ≤200 tris seed.

**Acceptance check:** K01 reads as solid wall, roof route exact; gate signs and restoration are visible, no implied traversable opening.

**Proof:** `ART/SK-V01`, `ART/SK-V03`, `ART/SK-V04`, `ART/SK-V05`.

**Reuse:** terrain.stone.face + terrain.stone.cap.

#### `prop.keep.arch` — Author

**Representation:** shared marker GLB with symbol/state attachments. **Owner / original budget:** keep / `initial.keep`.

**Form:** Closed destination tablet framed by chamfered stone piers and shallow arch cap. Solid backplate/relief makes it visibly a sign, not a tunnel; three exchangeable plaque glyphs.

**Fit and datum:** Existing gate props X−8/0/8, Y0, Z−9.2; baseline marker width ~2.7, height ~3.3 including sign, depth .36; fit to approved approach and collider visibility. Bottom-center.

**Build:** Model one frame and opaque inset plaque, modest carved bevel, name/symbol sockets; no hole/extra collision. Use existing door metadata for course name, icon and lock text. Build one mesh with interchangeable plaque instances.

**Paint:** Parchment stone, muted dark plaque, leaf/terrace, ring/island, stair/chevron glyphs; no identical blue shields or crest spam. Shared stone atlas + icon vector.

**Complexity seed:** 300–700 tris/frame seed, 1–2 materials.

**Acceptance check:** All three distinguishable without hue and names readable; the tablet stays a sealed sign; interaction uses the existing door control and never opens the mesh or suggests a walk-through wall.

**Proof:** `ART/SK-V01`, `ART/SK-V04`, `ART/SK-V06`.

**Path proposal:** `assets/source/prop/keep/arch.blend` → `public/assets/prop/keep/arch.glb`.

**Review note:** Four-proxy specimen includes this frame; production finish after specimen.

#### `prop.keep.tower` — Author

**Representation:** modular visual shell GLB. **Owner / original budget:** keep / `initial.keep`.

**Form:** Square-base polygonal limestone tower with broad carved block courses and small terracotta roof silhouette; stable vertical landmark.

**Fit and datum:** K02 center(16.2,−8), width/depth5.2, top11, baseY0. Must show exact square playable crown if reachable. Existing cylindrical decorative tower is not collision authority.

**Build:** Model square contact shell or bind cap/face; sculpt inward corners below top, retain honest flat top. Roof and flag separate non-solid sockets only after top clearance review; do not leave square AABB corners invisible.

**Paint:** Shared stone tile; terracotta cap only if approved placement; no ivy in approach.

**Complexity seed:** 400–900 tris seed for shell if replacing face, 1–2 materials; avoid duplicate renderer shell.

**Acceptance check:** Approach and overhead views reveal actual support including corners; WP3 camera remains safe; no new visible usable roof above collider.

**Proof:** `ART/SK-V01`, `ART/SK-V03`, `ART/PIP-V04`.

**Reuse:** terrain.stone.cap/face where practical; prop.keep.roof optional socket.

**Path proposal:** `assets/source/prop/keep/tower.blend` → `public/assets/prop/keep/tower.glb`.

#### `prop.keep.roof` — Shared binding

**Representation:** reused roof/accent module or painted roof band. **Owner / original budget:** keep / `initial.keep`.

**Form:** Low terracotta tile rhythm, not a new rooftop.

**Fit and datum:** Bind only approved architectural roof region; K07 crest landing remains flat/unchanged. Current decorative tower cap cannot establish walkable roof surface.

**Build:** Use stone cap with roof-colored paint where support is approved; optional inward roof panel over nonreachable region only after camera review. Paint large tile rows rather than individual tiles.

**Paint:** roof.terracotta #B74C3D, darker seams, 128–256² region of keep atlas.

**Complexity seed:** 0 new mesh for paint-only disposition; separate accent 80–200 tris seed if approved.

**Acceptance check:** No sloped apparent support over flat collision, no hidden crest landing, no false high platform.

**Proof:** `ART/SK-V03`, `ART/PIP-V04`.

**Reuse:** terrain.stone.cap + keep atlas.

**Review note:** If no safe approved location exists, explicitly remove rather than place new roof geometry.

#### `prop.keep.stairs` — Shared binding

**Representation:** assembled existing crate/stone modules. **Owner / original budget:** keep / `initial.keep`.

**Form:** Readable ascending blocks with clear horizontal tops; no decorative staircase projecting beyond the route.

**Fit and datum:** K04–K06 original crate steps and KP01–03 stone practice steps; do not fill existing gaps or alter rises.

**Build:** Bind existing crate and stone cap/face meshes to each solid index, tile UVs; paint front tread stripe on each top edge; no new stair wedge or ramp.

**Paint:** Shared wood/stone; restrained edge contrast.

**Complexity seed:** 0 unique stairs mesh; per-instance counts under bound modules.

**Acceptance check:** Existing roof replay and lookout route pass; no additional riser or misrepresented jump.

**Proof:** `ART/SK-V02`, `ART/SK-V03`. The long-jump pads are `ART/SK-V07b` on the timber deck, not these stairs.

**Reuse:** prop.shared.crate + terrain.stone.cap/face.

#### `prop.keep.crenellation` — Defer/remove proposal

**Representation:** optional modular ornament. **Owner / original budget:** keep / `initial.keep`.

**Form:** Squat rectangular carved teeth with rounded corners; small rhythm on an inaccessible facade band.

**Fit and datum:** Candidate reference unit .55W×.40H×.30D; no approved anchor currently in LEVELS. Do not place on reachable top or camera envelope.

**Build:** One simple beveled box, bottom-center; repeat only along reviewed non-walkable facade band or replace with shallow painted relief; no new collision.

**Paint:** Shared parchment stone atlas.

**Complexity seed:** 48–120 tris seed, 1 material if activated.

**Acceptance check:** Reject any apparent step/ledge or skyline occlusion; if no approved safe anchor, defer/remove in writing.

**Proof:** `ART/SK-V01`, `ART/SK-V03`.

**Review note:** Not a new required placed object; recommended deferral until placement is approved.

#### `prop.keep.window` — Defer/remove proposal

**Representation:** optional painted relief / flush decal. **Owner / original budget:** keep / `initial.keep`.

**Form:** Recessed-looking small arched window with dark painted inset and pale rim, not a hole.

**Fit and datum:** Proposed .45×.75 face region; flush to reviewed wall face, no sill overhang. No source window anchors.

**Build:** Paint inset and rim on wall atlas; if needed use coplanar UV panel with depth-safe decal. No actual cut or protruding ledge.

**Paint:** Stone shadow and ink, no window light.

**Complexity seed:** 0 mesh for atlas treatment; if decal 2–16 tris.

**Acceptance check:** No apparent doorway, false opening or confusion with gate; reject without approved placement.

**Proof:** `ART/SK-V01`, `ART/SK-V04`.

**Review note:** Recommend defer unless art review selects an existing facade region.

#### `prop.keep.banner` — Shared binding

**Representation:** reusable flat flag/plaque cloth. **Owner / original budget:** keep / `initial.keep`.

**Form:** Short rectangular swallowtail cloth, broad course glyph, seam at top. One distinct gate label each, limited tower pennant.

**Fit and datum:** Existing arch plaque and tower flag sockets; current arch banner reference 1.7×.7×.08, tower flag .7×.38; preserve clearance.

**Build:** One low-segment cloth plane or thin closed mesh; use course glyph atlas, anchored top; subtle keyframed sway only if approved; reduced-motion static.

**Paint:** Muted teal/cream/terracotta variants; glyph by shape and text, not color; no repeated compass crests.

**Complexity seed:** 24–80 tris/flag seed; 1 shared atlas material.

**Acceptance check:** Readable gates in grayscale, no flag masks sign, roof or landing; no collision or new lights.

**Proof:** `ART/SK-V01`, `ART/SK-V04`, `ART/SK-V06`.

**Reuse:** prop.keep.arch plaque socket + tower flag socket.

### Landmarks

#### `prop.keep.fountain` — Author

**Representation:** single landmark GLB with procedural/painted water insert. **Owner / original budget:** keep / `initial.keep`.

**Form:** Low octagonal or round basin inside square stone plinth; broad rim and shallow painted still-water disk, one restrained decorative compass mark that is not a save-state seal.

**Fit and datum:** K03 center(0,10), 3.4×3.4×1, top1; prop anchor(0,1,10). Show entire collision-backed square top. Keep west bypass unobstructed; low detail above support only.

**Build:** Model square plinth as existing cap/face, basin visual inset within footprint; rim visually shallow and coplanar or below safe top on supported walkable region. Water as decorative color/UV insert, not a hole or additional collision; no raised lip that implies blocker.

**Paint:** Shared limestone, desaturated blue-green water paint, one broad cream ripple; no water transmission or extra lighting.

**Complexity seed:** 250–600 tris for basin insert seed, 1–2 materials; reuse cap.

**Acceptance check:** Walkable crown and coin k3 preserved; bypass, gate view, and no false water hazard or basin hole; grayscale shape check.

**Proof:** `ART/SK-V01`, `ART/SK-V06`.

**Reuse:** terrain.stone.cap/face for K03.

**Path proposal:** `assets/source/prop/keep/fountain.blend` → `public/assets/prop/keep/fountain.glb`.

**Review note:** Source fountain shader is baseline only. Choose static painted insert unless profiled optional ripple approved.

#### `prop.keep.beacon` — Author

**Representation:** one carved mesh / state variants. **Owner / original budget:** keep / `initial.keep`.

**Form:** Small four-point compass gemstone/medallion set in carved socket, stable silhouette.

**Fit and datum:** Existing RESTORE_FACADE.beacon (0,6.3,−11.88); current octahedron radius .49 is scale reference, not new collider. Face +Z.

**Build:** Extrude shallow compass form with bevel, central inset; single mesh with named finish binding. Place clear of 6/5 seal rows. No animated floating movement.

**Paint:** Inactive matte stone, pending warm outline/accent, lit restrained brass/emission; no point light.

**Complexity seed:** 120–300 tris seed, 1–2 state material roles.

**Acceptance check:** Beacon lit iff any seal durable, pending only if none durable and one pending, inactive otherwise. Four matched return captures, denied-save warning and grayscale.

**Proof:** `ART/SK-V05`.

**Reuse:** Shared restoration state controller; compass motif from pickup.crest.

**Path proposal:** `assets/source/prop/keep/beacon.blend` → `public/assets/prop/keep/beacon.glb`.

#### `prop.keep.seal.unlit` — Author

**Representation:** one canonical seal GLB / three material states. **Owner / original budget:** keep / `initial.keep`.

**Form:** Shallow .78×.78 square relief with carved compass recess, edge outline socket.

**Fit and datum:** Facade Z−11.88, Y5/3.9, X spacing1.15; 11 tiles in rows6/5, generated from M2_CREST_MANIFEST; front +Z, original thickness .055 seed.

**Build:** Model one tile, single shallow relief silhouette; optional thin outline overlay inset behind face; duplicate by manifest ID, no separate mesh per crest/state.

**Paint:** Inactive muted matte stone; pending same stone + dashed/amber outline or distinct outline shape; lit brass finish from lit order row. Shared keep atlas.

**Complexity seed:** 60–180 tris/tile source seed; shared mesh, 1 face + optional outline material.

**Acceptance check:** Four matched captures, pending not lit, prior durable stays lit, correct per-ID position, no z-fight; verify reload/return.

**Proof:** `ART/SK-V05`.

**Path proposal:** `assets/source/prop/keep/seal/unlit.blend` → `public/assets/prop/keep/seal/unlit.glb`.

**Review note:** Canonical geometry shared by both archived seal rows; state pending is not a third independent model.

#### `prop.keep.seal.lit` — Shared binding

**Representation:** material-state binding. **Owner / original budget:** keep / `initial.keep`.

**Form:** Same seal, restrained brass insert; no geometry change or independently placed light.

**Fit and datum:** Identical origin/mesh and per-ID placement as prop.keep.seal.unlit.

**Build:** Use same GLB node and material role substitution; no duplicated face in scene; controller chooses durable from read-back projection, not effect.

**Paint:** Warm brass #D9A548 seed with matte worn edges, small emissive accent only if selected material path permits.

**Complexity seed:** 0 new mesh; one shared finish role, count texture bytes once.

**Acceptance check:** Lit iff durableFound contains ID; pending stays outline; beacon any-durable behavior; no duplicate resources or false save.

**Proof:** `ART/SK-V05`.

**Reuse:** prop.keep.seal.unlit / lit material role.

### Shared props

#### `prop.shared.crate` — Author

**Representation:** instanced box GLB. **Owner / original budget:** shared / `initial.shared`.

**Form:** Stout honey-timber packing crate, broad plank faces and painted diagonal brace, inset nails.

**Fit and datum:** Bottom center; K04–06 each 1.4×1.4×1.1; exact top and width/depth, stacked at frozen positions.

**Build:** Model normalized rectangular shell, contact top flush, inward bevel below edge; painted brace/nails rather than projecting bars; UV grain along boards.

**Paint:** Shared timber tile, slightly darker brace and endgrain; no big metal corner blocks.

**Complexity seed:** 100–260 tris seed, 1 material.

**Acceptance check:** Roof steps match box bounds, corner and jump overlay, no protruding false foothold.

**Proof:** `ART/SK-V02`, `ART/SK-V03`, `ART/PIP-V04`.

**Path proposal:** `assets/source/prop/shared/crate.blend` → `public/assets/prop/shared/crate.glb`.

#### `prop.shared.post` — Author

**Representation:** reusable decorative post GLB. **Owner / original budget:** shared / `initial.shared`.

**Form:** Short square/tapered timber peg with chamfered cap, simple stamped face; distinct from checkpoint and crest.

**Fit and datum:** Existing post anchor at roof and Meadow red altar; baseline .9 tall, .55 cap, bottom-center. Non-solid, only existing anchors.

**Build:** Four/six-sided taper, cap inset, paint grain and peg; reuse under marker only if non-solid and doesn’t cross support.

**Paint:** Honey timber, cream endgrain.

**Complexity seed:** 48–120 tris seed, 1 shared wood material.

**Acceptance check:** No apparent step/rail, no misleading pickup or checkpoint state; safe landing beside post.

**Proof:** `ART/SK-V03`, `ART/MR-V03`, `ART/MR-V05`.

**Path proposal:** `assets/source/prop/shared/post.blend` → `public/assets/prop/shared/post.glb`.

#### `prop.shared.rail` — Defer/remove proposal

**Representation:** optional reusable rail module. **Owner / original budget:** shared / `initial.shared`.

**Form:** Two short posts with one slim horizontal timber crossbar, clearly scenic outside route.

**Fit and datum:** Candidate .85 tall, .10 bar thickness, lengths derived from approved anchors only; no existing rail collider or source placement.

**Build:** Use post mesh plus thin beam, endpoint sockets; only on background/inaccessible skirt, never across reachable edge. No new collision or fake safety fence.

**Paint:** Shared timber; pale worn top.

**Complexity seed:** 80–180 tris/module seed if activated; 1 material.

**Acceptance check:** No player can apparently rely on rail to stop a fall; no hidden next landing.

**Proof:** `ART/SK-V06`, `ART/MR-V08`.

**Review note:** Recommend defer or painted edge accent; placement requires separate review.

#### `prop.shared.lantern` — Defer/remove proposal

**Representation:** optional decorative mesh. **Owner / original budget:** shared / `initial.shared`.

**Form:** Small squat daytime waymark lantern with four broad opaque panes, dark frame, cream ceramic core; not a Moonwood light source.

**Fit and datum:** Proposed .22W×.32H×.22D, bottom-center or named post socket; no existing M2 lantern anchor.

**Build:** Model four-sided taper and simple cap, opaque panels with painted pale core; no transparent glass, hanging physics or light.

**Paint:** Shared brass/stone/wood atlas; muted pale amber.

**Complexity seed:** 100–220 tris seed, 1 material if activated.

**Acceptance check:** Daytime detail reads as decor, not gate/collectible; no light or camera occlusion.

**Proof:** `ART/SK-V04`, `ART/MR-V05`.

**Review note:** Recommend defer unless approved anchor and purpose; Moonwood variant is a separate conditional material binding.

#### `prop.shared.stone.trim` — Shared binding

**Representation:** painted or shallow seam accent. **Owner / original budget:** shared / `initial.shared`.

**Form:** Continuous broad band and small bevel line, no ledge.

**Fit and datum:** Bind below stone crown or flush face; thickness inward/below; derive length from current support.

**Build:** Use stone cap/face UV strip or inlaid surface, repeat at seams; no protruding horizontal molding on walkable side.

**Paint:** Stone shadow #AC9D80 with cream top stroke.

**Complexity seed:** 0 separate mesh preferred, 12–48 tris/strip if needed; one stone material.

**Acceptance check:** Collision overlay and wall kick check; no false ledge or UV discontinuity.

**Proof:** `ART/SK-V02`, `ART/SK-V03`, `ART/SK-V07a`.

**Reuse:** terrain.stone.cap/face.

### Foliage

#### `prop.meadow.tree.01` — Author

**Representation:** instanced primary tree GLB. **Owner / original budget:** meadow / `meadow.foliage`.

**Form:** Tiered rounded orchard-conifer silhouette: tapered trunk, three broad overlapping carved leaf masses, flattened lower edge but no horizontal platform.

**Fit and datum:** Normalized base at ground, source s multiplier retained; target height≤1.77 and maximum width≤1.56 at s1 (existing tree envelope); canopy stays within reviewed approach clearance.

**Build:** Model six-sided tapered trunk and 2–3 low-poly lobes tapering upward, merge UVs, avoid individual leaves. Bake broad lit/shadow faces and stump ring.

**Paint:** Bark warm brown, leaf greens #729452/#476947, shared 256–512 foliage atlas.

**Complexity seed:** 220–420 tris seed, 1–2 materials.

**Acceptance check:** At existing Meadow and keep tree anchors, next safe landing and KP05 remain unobstructed; no false support.

**Proof:** `ART/SK-V01`, `ART/SK-V07b`, `ART/MR-V01`, `ART/MR-V04`, `ART/MR-V08`.

**Path proposal:** `assets/source/prop/meadow/tree/01.blend` → `public/assets/prop/meadow/tree/01.glb`.

**Review note:** Reuse in Skykeep via explicit shared preload/binding; assign variants per approved existing anchor without moving props.

#### `prop.meadow.tree.02` — Shared binding

**Representation:** derived silhouette variant of tree.01. **Owner / original budget:** meadow / `meadow.foliage`.

**Form:** Narrow taller taper impression: compress lower mass width to .72× primary, stagger upper lobe; same overall max height; recognizable orchard family.

**Fit and datum:** Base and source s unchanged; target width≤1.15, height≤1.77 before s; review exact anchor.

**Build:** Reuse trunk and leaf modules; alternate lobe scale/rotation or bake a second mesh only if batching/profile justifies it; no new branch collision.

**Paint:** Same foliage atlas, dark lower band and light crown; no new texture.

**Complexity seed:** No new unique GLB required; ≤primary source tris if separate.

**Acceptance check:** Distinct silhouette next to tree.01 without new occlusion; leaf tips not step-shaped.

**Proof:** `ART/MR-V01`, `ART/MR-V04`.

**Reuse:** prop.meadow.tree.01 / narrow variant.

#### `prop.meadow.tree.03` — Shared binding

**Representation:** derived silhouette variant of tree.01. **Owner / original budget:** meadow / `meadow.foliage`.

**Form:** Low rounded double-lobe orchard tree: broad base canopy, asymmetry kept inside reference envelope.

**Fit and datum:** Ground base, target height≤1.48, width≤1.56 at s1; current s applies.

**Build:** Reuse trunk/lobes, lower crown and merge silhouette; no large blossom effects or new flowers on landing.

**Paint:** Same leaf/bark atlas, light green upper lobe.

**Complexity seed:** No unique mesh required; ≤primary count.

**Acceptance check:** Different silhouette but no disguising enemy or safe shelf; retain approved anchor visibility.

**Proof:** `ART/MR-V04`, `ART/MR-V05`.

**Reuse:** prop.meadow.tree.01 / low variant.

#### `prop.meadow.hedge` — Author

**Representation:** reusable low foliage segment GLB. **Owner / original budget:** meadow / `meadow.foliage`.

**Form:** Low dense rounded hedge made of three unequal lobes, visibly soft leafy edge; not a vertical collision wall.

**Fit and datum:** Bind only reviewed existing bush/hedge art anchors on side shelf; source has bushes, no solid hedge. Initial normalized module .76W×.55H×.65D; scale by approved envelope, bottom center.

**Build:** Merge clustered faceted lobes with inward bevel silhouette; paint shadow gaps, no leaf cards or solid rails; stagger existing anchor instances only after discovery/reverse-route review.

**Paint:** Dark moss #476947 and leaf #729452, foliage atlas.

**Complexity seed:** 100–240 tris seed, 1 material.

**Acceptance check:** Secret hint visible without advertising false blocker; reverse route and landing clear; no new solid or unapproved prop.

**Proof:** `ART/MR-V04`.

**Path proposal:** `assets/source/prop/meadow/hedge.blend` → `public/assets/prop/meadow/hedge.glb`.

**Review note:** Exact mapping of hedge segment to current bush anchors must be accepted at Stage 6/placement review.

#### `prop.meadow.shrub` — Shared binding

**Representation:** short hedge/lobe variant. **Owner / original budget:** meadow / `meadow.foliage`.

**Form:** Compact two-lobed leafy cushion with no face, feet or pickup-like highlight.

**Fit and datum:** Use existing bush anchors and s multiplier, target ≤.76 diameter and .55 high at s1.

**Build:** Use hedge lobe mesh scaled asymmetrically within source envelope; simple broad top.

**Paint:** Same foliage atlas; matte darker than actor face.

**Complexity seed:** No separate geometry required; ≤120 tris if standalone.

**Acceptance check:** Read as scenery, not moss-critter; no hidden path, no reward sparkle.

**Proof:** `ART/MR-V01`, `ART/MR-V04`.

**Reuse:** prop.meadow.hedge / shrub variant.

#### `prop.meadow.flower.clump` — Defer/remove proposal

**Representation:** optional painted surface motif or tiny mesh. **Owner / original budget:** meadow / `meadow.foliage`.

**Form:** Three low four/five-petal flowers in one small irregular patch, never compass-star silhouettes.

**Fit and datum:** Proposed .30×.24 footprint, max height .12; no source flower anchor; outer skirt only after approved placement.

**Build:** Prefer grass atlas painted blooms; if actual mesh needed, one low-poly merged clump, no billboards facing player or particles.

**Paint:** Cream/ochre petals with dark centers; subdued value relative to coins.

**Complexity seed:** 0 tris painted; 30–80 tris/clump seed if activated.

**Acceptance check:** No reward-like shape/color scatter on landings; no performance burden or false support.

**Proof:** `ART/MR-V01`, `ART/MR-V08`.

**Review note:** Recommend painted/deferred disposition; no new placement by default.

#### `prop.meadow.rock` — Defer/remove proposal

**Representation:** shared small rock mesh GLB. **Owner / original budget:** meadow / `meadow.foliage`.

**Form:** Low faceted rounded limestone pebble with angled top; clearly irregular, not flat platform.

**Fit and datum:** Bottom-center; candidate normalized .5×.35×.45; use reviewed rock prop sizes only; Meadow currently has no rock prop anchor.

**Build:** Make one asymmetrical convex low-poly mesh, broad chipped planes; use same variant as decorative rocks where future approved, not a collider.

**Paint:** Muted stone/shadow, existing stone atlas.

**Complexity seed:** 40–100 tris seed, 1 material.

**Acceptance check:** No new Meadow placement unless approved; if no M2 use, defer this model instead of loading unused asset.

**Proof:** `ART/MR-V04`.

**Review note:** Proposed conditional authoring/disposition. Existing Ring/Ember rocks stay procedural in M2 unless explicit shared binding is reviewed.

### Course structures

#### `prop.meadow.timber.frame` — Shared binding

**Representation:** underside/below-crown deck trim. **Owner / original budget:** meadow / `meadow.structures`.

**Form:** Two visible inset joists and simple peg pattern, not a new support column in air.

**Fit and datum:** Bind to existing timber deck underside and actual sy; no new vertical support in clear traversal space.

**Build:** Reuse terrain.wood.support assembly; use named underside socket; paint cross-brace rather than extend outside existing bounds.

**Paint:** Shared honey/dark wood material.

**Complexity seed:** 0 new unique mesh; charged to wood module.

**Acceptance check:** Under-deck route clear and landing true; no extra fake obstacle.

**Proof:** `ART/MR-V03`, `ART/MR-V08`.

**Reuse:** terrain.wood.support / terrain.wood.deck.

#### `prop.meadow.bridge.trim` — Defer/remove proposal

**Representation:** optional non-solid edge paint. **Owner / original budget:** meadow / `meadow.structures`.

**Form:** Narrow dark painted plank-end strip, no handrail, no new bridge span.

**Fit and datum:** Only existing deck edges; no new bridge in current LEVELS. Width seed .08 u inboard, below contact plane.

**Build:** Paint edge in wood UV or use flush trim; never stretch geometry across gap.

**Paint:** Shared wood tile with cream endgrain, no emissive effect.

**Complexity seed:** 0 new mesh preferred.

**Acceptance check:** No perceived bridge across MP03→04 gap; reject unless explicitly bound to approved deck.

**Proof:** `ART/MR-V03`, `ART/MR-V08`.

**Reuse:** terrain.wood.deck UV edge.

**Review note:** Recommend defer or merge into deck material.

#### `prop.meadow.orchard.marker` — Shared binding

**Representation:** practice/route marking skin. **Owner / original budget:** meadow / `meadow.structures`.

**Form:** Simple flat leaf/terrace arrow with short labeled plaque; not a new objective or checkpoint.

**Fit and datum:** Use existing practice stripe/cue anchors only; no standalone orchard marker anchor. Keep surface marking flush and non-solid.

**Build:** Reuse marker.practice shape kit and DOM hint; swap leaf/terrace glyph; only add mesh plaque if approved sightline.

**Paint:** Cream on muted teal/wood; high value contrast.

**Complexity seed:** 0 new mesh if shared; one glyph region.

**Acceptance check:** Correct actual cue only, distinguish mastery launch from checkpoint; no additional gate.

**Proof:** `ART/MR-V01`, `ART/MR-V08`.

**Reuse:** marker.practice.

#### `prop.meadow.summit.altar` — Shared binding

**Representation:** reused plinth/post and crest frame. **Owner / original budget:** meadow / `meadow.structures`.

**Form:** Low carved compass plinth suggested by surface paint, reward remains a floating crest, not another platform.

**Fit and datum:** Summit M03 top3.4, crest (0,5.1,−17.2). No source summit-altar solid/prop; source post is red altar at (0,0,16.2).

**Build:** Use existing summit surface with flat painted inset marker, no new raised plinth; reuse post only at existing red altar anchor. Any new non-solid summit plaque requires placement review.

**Paint:** Shared limestone and restrained brass compass relief; no giant star or added light.

**Complexity seed:** 0 new mesh preferred; ≤80 tris flush marker if approved.

**Acceptance check:** Summit crest and return portal distinct, true M03 landing, no fake raised step.

**Proof:** `ART/MR-V05`.

**Reuse:** terrain.stone.cap paint/marker + prop.shared.post (red altar only).

**Review note:** Do not move the red altar or invent summit collision.

### Collectibles

#### `pickup.coin` — Author

**Representation:** instanced pickup GLB. **Owner / original budget:** shared / `initial.shared`.

**Form:** Round thin medallion with raised-looking painted rim and vertical inset line, flat readable disc.

**Fit and datum:** Center from Sim; baseline diameter .52, thickness .07; normalize local face orientation to renderer adapter. Collection radius .72, magnet start 1.7 unchanged.

**Build:** Build 12–16 sided thin cylinder, chamfer rim inward, paint face/edge inset; instance using live coin transform, no new per-coin lights.

**Paint:** Brass #D9A548, cream rim accent, dark inset line; 128² shared pickup atlas region.

**Complexity seed:** 48–120 tris seed; 1 material.

**Acceptance check:** Ordinary coin clearly round and distinct from red and crest in grayscale, pickup center and timing unchanged.

**Proof:** `ART/MR-V01`, `ART/MR-V03`.

**Path proposal:** `assets/source/pickup/coin.blend` → `public/assets/pickup/coin.glb`.

**Review note:** Use explicit role/atlas and instanced mesh; do not merge with gameplay collision.

#### `pickup.coin.red` — Author

**Representation:** instanced shape variant using shared pickup atlas. **Owner / original budget:** shared / `initial.shared`.

**Form:** Round or subtly notched disc with large engraved four-point face; silhouette notch independent of color.

**Fit and datum:** Same .52 diameter/.07 thickness starting envelope and Sim center, existing red acquisition unchanged.

**Build:** Derive from coin mesh; cut 2–4 broad rim notches inward; UV large engraved mark; separate instancing bucket; no sparkles that resemble crest.

**Paint:** Red enamel #C34D3A with light cream engraved shape, dark rim, shared pickup atlas.

**Complexity seed:** 64–144 tris seed, 1 shared role.

**Acceptance check:** Grayscale paired view at red-deck height, small mobile view, eight-count state and ordinary/red distinction.

**Proof:** `ART/MR-V03`.

**Reuse:** pickup.coin shared source/atlas; distinct geometry/face.

**Path proposal:** `assets/source/pickup/coin/red.blend` → `public/assets/pickup/coin/red.glb`.

#### `pickup.crest` — Author

**Representation:** shared objective GLB. **Owner / original budget:** shared / `initial.shared`.

**Form:** Bold four-point compass medallion with central insert, largest reward silhouette, modest halo below if retained.

**Fit and datum:** Sim crest center unchanged; current radius1.12; propose outer radius .46 and thickness .14 for first specimen (visual only), tune at chase distance. Halo never a safe platform.

**Build:** Extrude four long/short points and shallow central inset, bevel inward; UV single face and edge; animate visual-only orientation/pickup; hide based on actual found/qualification.

**Paint:** Brass/cream and dark accent, matte; shared pickup atlas; restrained emission only.

**Complexity seed:** 96–240 tris seed, 1–2 slots.

**Acceptance check:** Largest reward still visible at chase distance and grayscale; correct hidden mastery/reds states, no halo fake footing or duplicate grant.

**Proof:** `ART/SK-V03`, `ART/MR-V03`, `ART/MR-V05`, `ART/MR-V08`, `ART/PIP-V05`.

**Path proposal:** `assets/source/pickup/crest.blend` → `public/assets/pickup/crest.glb`.

### Enemy

#### `actor.moss-critter` — Author

**Representation:** single mesh + simple presentation rig or mesh-part adapter. **Owner / original budget:** shared / `initial.shared`.

**Form:** Round low seed-like critter, squat moss body, pale belly, two bold dark pupils in cream eyes and two dark short feet. No leafy crown silhouette or spikes.

**Fit and datum:** Body-centered root follows existing e.x/y/z; enemy AABB half extents .4/.34/.4 (full .8×.68×.8). e.y=yTop+.36 plus existing bob; align neutral visual soles about −.36 (review against actual pose), not Pip datum.

**Build:** Retopologize one rounded compressed volume, broad belly mask, eye whites/pupils and two feet; use simple body+feet joints or current mesh animation adapter; key patrol lean/waddle, neutral, stomp flatten/defeat and existing disappearance from authoritative alive/deadT. No new AI, knockback or animation-owned collider.

**Paint:** Moss green #476947/leaf, pale cream belly, dark eyes and soles; shared foliage/actor atlas 256² initial region; silhouette brighter/rounder than shrub.

**Complexity seed:** 400–900 tris seed, 1–2 materials.

**Acceptance check:** Neutral front/profile/rear and chase scale; patrol/actual stomp/damage/defeat across phases; distinct from shrub in grayscale; no new attack, no live actor hidden in foliage.

**Proof:** `ART/MR-V01`, `ART/MR-V02`, `ART/MR-V06`, `ART/PIP-V05`.

**Path proposal:** `assets/source/actor/moss-critter.blend` → `public/assets/actor/moss-critter.glb`.

**Review note:** Body and motion contracts pinned to enemyBody() and Sim; visual sole is a proposed correction, not measured production rig.

### Navigation

#### `marker.checkpoint` — Author

**Representation:** shared state marker GLB or simple geometry with vector emblem. **Owner / original budget:** shared / `initial.shared`.

**Form:** Short upright standard with shield-shaped cream panel; inactive hollow circle, active check seal, rank number/name as readable label.

**Fit and datum:** Use checkpoint runtime center for activation and support top for post base: C1 M00 top0 at X0/Z6.8, C2 M02 top2.15 at X0/Z−9. Proposed height1.05, width.48, base footprint .20; not at spawn center Y.

**Build:** Build thin pole/flat panel and two state glyphs, bottom-center, no collision; reflect actual currentRank, prior reached and not reached without changing policy; if old checkpoint visited, do not show active downgrade.

**Paint:** Teal, cream, ink; shape + label, small amber check if needed, no point light.

**Complexity seed:** 70–180 tris seed, 1–2 materials or shared glyph atlas.

**Acceptance check:** C1/C2 transitions, recovery and revisits; active state matches actual rank, cue only on real activation, no saved claim.

**Proof:** `ART/MR-V06`, `ART/MR-V01`.

**Path proposal:** `assets/source/marker/checkpoint.blend` → `public/assets/marker/checkpoint.glb`.

#### `marker.return` — Author

**Representation:** shared ring/arrow marker assembly. **Owner / original budget:** shared / `initial.shared`.

**Form:** Flat carved oval/ring on safe ground with raised home/arrow plaque or floating medallion; no void/tunnel. Dormant vs eligible sign shown by symbol/text.

**Fit and datum:** Portal base(3.5,3.4,−17), anchor(3.5,4.35,−17), M03 support, existing radius1.85 and vertical tolerance .75. Visual ring r~.95 seed; keep interaction bounds.

**Build:** Reuse thin flat ring geometry, shallow home glyph panel at anchor, no physical blocker. Show eligible only when required crest earned and state permits; optional dormant ground paint must not imply functional portal.

**Paint:** Muted teal/cream for return, contrasting text; no separate light.

**Complexity seed:** 80–220 tris seed, shared glyph/stone material.

**Acceptance check:** Actual prompt/continue/return and denied save, no auto transition or false availability; distinct from gate and crest.

**Proof:** `ART/MR-V05`, `ART/SK-V06`.

**Path proposal:** `assets/source/marker/return.blend` → `public/assets/marker/return.glb`.

#### `marker.gate` — Shared binding

**Representation:** state signage on destination arch. **Owner / original budget:** shared / `initial.shared`.

**Form:** Three glyph/name plaques plus lock icon/requirement; open means interact, not opening in geometry.

**Fit and datum:** Bind exactly G1–G3 arch sockets and current DoorDef label/count.

**Build:** Use same frame from prop.keep.arch, interchangeable leaf/terrace, ring/island, stair/chevron glyphs with readable full names; actual HUD/DOM for dynamic requirement, no separate progression store.

**Paint:** Paper/ink, muted course colors as secondary cue; locked icon and text remain distinct grayscale.

**Complexity seed:** 0 new frame; 2–24 tris per plaque or SVG texture region.

**Acceptance check:** 0/1/3 gate rules unchanged, early Ember consequence preserved, held input and wrong state cannot trigger; portrait cue clear.

**Proof:** `ART/SK-V01`, `ART/SK-V04`, `ART/SK-V06`.

**Reuse:** prop.keep.arch + ui.icons.

#### `marker.practice` — Procedural

**Representation:** procedural flush ground glyphs + actual cue UI. **Owner / original budget:** shared / `initial.shared`.

**Form:** Directional chevron, start/launch stripe, destination stripe, wall-contact outline; no floating objective.

**Fit and datum:** Source N (0,.015,13.6); Skykeep stripe anchors and wall cue from LEVELS; Meadow J0–J3 actual anchors. Existing stripe 1.7×.018×.12 seed; maintain flush elevation.

**Build:** Build shape geometry/paint decal per marker kind; use broad direction and stop stripe differentiation; same ID handles all kinds. Use actual input bindings and success event for feedback.

**Paint:** Cream/ink or subdued teal, no collectible sparkle.

**Complexity seed:** 2–32 tris per marker seed; 1 role.

**Acceptance check:** Practice walking bypass does not show success; actual long/wall state only; no change to support extents or occluded gap.

**Proof:** `ART/SK-V01`, `ART/SK-V07a`, `ART/SK-V07b`, `ART/MR-V08`.

### Effects

#### `fx.landing` — Procedural

**Representation:** pooled simple sprite/mesh particle preset. **Owner / original budget:** shared / `initial.shared`.

**Form:** Short low radial dust chips, no airborne halo, preserve collider-only contact/landing disc as separate persistent cue.

**Fit and datum:** Actual contact point on support; do not trigger from jump takeoff just because fx.kind is land.

**Build:** Reuse existing pool; initial 4 particles, lifetime .18s, max radius .30 u, small scale fade; no new geometry per event; no effect if void.

**Paint:** Muted cream/soil, soft alpha, no emission/light.

**Complexity seed:** 4 pooled instances/event seed. The live pool is 28 particles; a cap of 24 is a proposed reduction. The .18s landing lifetime is a proposed seed, not the current effect. No added texture beyond shared effects atlas.

**Acceptance check:** No hidden feet/edge or false contact; reduced motion static disc/text only; no particles during pause/hidden.

**Proof:** `ART/MR-V02`, `ART/PIP-V03`, `ART/PIP-V04`.

#### `fx.pickup` — Procedural

**Representation:** pooled short reward accents. **Owner / original budget:** shared / `initial.shared`.

**Form:** Two or three tiny brass chips moving inward or fading at pickup, no full-screen effect.

**Fit and datum:** Actual coin or red event anchor; red identity remains engraved shape.

**Build:** Reuse pool, 3 instances, .20s, radius .25 u seed; rate-limit visual bursts per tick without delaying grants. Reduced motion static count update only.

**Paint:** Cream/brass, optional red-specific shape; not new light.

**Complexity seed:** 3/event seed. Shares the live pool of 28; a cap of 24 is a proposed reduction.

**Acceptance check:** Exactly one count change per actual pickup; no duplicated cue, correct grayscale and muted behavior.

**Proof:** `ART/MR-V03`.

#### `fx.crest` — Procedural

**Representation:** pooled bounded burst + UI reward emblem. **Owner / original budget:** shared / `initial.shared`.

**Form:** Four short compass rays or 6 sparse chips behind crest; visual reward not durable-save indicator.

**Fit and datum:** Actual crest event position; crest card and save state authoritative.

**Build:** Reuse pool; 6 instances, .45s max seed, .6 u radius; immediate Skip/Continue/Return; cancel on reset/transition; reduced motion still emblem.

**Paint:** Brass/cream, no flashes, bloom or extra lights.

**Complexity seed:** 6/event seed. Shares the live pool of 28; a cap of 24 is a proposed reduction. Optional CSS emblem animation.

**Acceptance check:** No forced delay, false saved state or duplicate reward; skip and denied-save captures.

**Proof:** `ART/MR-V05`, `ART/PIP-V05`, `ART/SK-V05`.

#### `fx.hurt` — Procedural

**Representation:** material/pose state plus optional pooled cue. **Owner / original budget:** shared / `initial.shared`.

**Form:** Stable readable hurt pose, short warm outline/accent and restrained recoil, no whole-character flicker.

**Fit and datum:** Actual accepted damage/bonk event, invulnerability tracked separately; no timing changes.

**Build:** Drive pose from action; optional 2 muted impact chips .16s; reduced motion stable icon/text, no alternating flash.

**Paint:** Muted terracotta accent contrasting background, no screen tint.

**Complexity seed:** 0–2 particles seed, one material role; no postprocess.

**Acceptance check:** Actual health decrement, invulnerable hero visible, sound-off and dark-background checks; never hide landing.

**Proof:** `ART/PIP-V05`, `ART/PIP-V07`.

#### `fx.checkpoint` — Procedural

**Representation:** procedural state change + optional pulse. **Owner / original budget:** shared / `initial.shared`.

**Form:** Small single check seal transition, two restrained chips; state remains visible afterwards.

**Fit and datum:** Actual successful higher-rank activation at existing marker.

**Build:** Set marker active finish immediately; optional 2 chips .25s or one non-scaling fade; suppress pulse under reduced motion; no event on lower-rank revisit.

**Paint:** Teal/cream, icon plus status text; no durable-save color claim.

**Complexity seed:** 0–2 instances seed, shared pool.

**Acceptance check:** C1→C2, return lower checkpoint, recovery; one announcement per valid activation, no misleading save.

**Proof:** `ART/MR-V06`.

**Reuse:** marker.checkpoint state.

### Interface

#### `ui.wordmark` — Author

**Representation:** original vector SVG + live text. **Owner / original budget:** shared / `initial.ui`.

**Form:** STARSTEP uppercase rounded carved lettering with broad stems, compact word spacing; one optional tiny compass counter/accent only.

**Fit and datum:** DOM title/credits, responsive width; keep actual accessible name STARSTEP. No texture baked into game world.

**Build:** Draw custom vector letters on consistent baseline or outline a licensed display face; deliver SVG source and text fallback; monochrome ink/cream variants, no long animation.

**Paint:** Ink #253845 / paper #F8F4E9; restrained brass accent.

**Complexity seed:** One SVG, target ≤20 kB transfer seed; not a mesh/texture.

**Acceptance check:** Read at mobile title and desktop; no blocking view, contrast and accessible text; no borrowed logo.

**Proof:** `ART/SK-V06`.

**Path proposal:** `assets/source/ui/wordmark.svg` → `public/assets/ui/wordmark.svg`.

**Review note:** Final design approval pending; Stage 6 layout remains governing.

#### `ui.icons` — Shared binding

**Representation:** licensed existing Lucide + custom SVG glyph family. **Owner / original budget:** shared / `initial.ui`.

**Form:** 24×24 grid, rounded stroke, simple filled/outline distinctions for coin/red/crest, gates, checkpoint, return, practice, health, sound, pause, motion, camera and save.

**Fit and datum:** DOM/SVG plus sign plaque atlas generated from same source where appropriate; ≥44px actual touch target, icon can be 20–24.

**Build:** Reuse lucide-react for conventional controls; author original gameplay symbols on 24-grid (leaf/terrace, ring/island, stair/chevron, compass, notched red, active check, pending outline); no icon-only locked/save semantics. Use named sprite/components.

**Paint:** Ink on paper, cream on dark, muted teal; check grayscale and contrast.

**Complexity seed:** One shared vector source; target ≤25 kB added transfer seed; no icon font.

**Acceptance check:** Contrast, focus, labels, device glyph, state independence; every required icon used in journal, gates, reward and touch.

**Proof:** `ART/SK-V04`, `ART/SK-V06`, `ART/MR-V07`, `ART/MR-V05`, `ART/MR-V06`.

**Review note:** Verify actual dependency license/credit. Technical SVG sheet included; not a finalized UI design.

#### `ui.font` — Shared binding

**Representation:** existing declared font stack + licensed local font files if approved. **Owner / original budget:** shared / `initial.ui`.

**Form:** Rounded readable heading face and plain legible body/number face; prefer existing CSS declarations Baloo 2 and Outfit, with system fallback.

**Fit and datum:** DOM CSS; no text-as-image; title, signs, journal, settings and counters.

**Build:** Review actual font availability and licenses; if retained, self-host only required WOFF2 weights/subsets, record source/license and inspect fallback; use tabular numbers where supported, preserve localization glyphs.

**Paint:** No baked decorative texture; ink/paper contrast.

**Complexity seed:** Planning ≤135 kB transfer for font(s) within 180 kB UI allocation after wordmark/icon seeds; measure actual bundles, fallback if infeasible.

**Acceptance check:** Text contrast≥4.5:1 normal/3:1 large, no clipping, 200% zoom, actual fallback renders, license and offline start.

**Proof:** `ART/SK-V06`, `ART/MR-V07`.

**Reuse:** Existing CSS --font-display Baloo 2, --font-sans Outfit.

**Review note:** CSS declarations verified, not verified licensed font files; final font selection and rights pending.

### Audio

#### `audio.move` — Procedural

**Representation:** original Web Audio cue bank / optional reviewed sample replacement. **Owner / original budget:** shared / `initial.audio`.

**Form:** Distinct soft wooden/cloth foot/landing sound and airy jump accents; long, double, triple, wall, back, dive, pound differentiated by rhythm.

**Fit and datum:** Existing sfx.jump(kind), dive, pound, land events; accepted actual movement event only.

**Build:** Keep existing synth as provisional; compose original restrained variants using short filtered noise/soft tones; normalize levels, avoid familiar franchise melody; author 48kHz mono master if samples needed; export supported compact format only after device decode check.

**Paint:** Warm tactile transient, no harsh square buzz or looping voice.

**Complexity seed:** Initial .08–.30s cue seeds, jump chain ≤.45s; no added bytes for retained procedural synth, report JS contribution.

**Acceptance check:** Distinct actions with eyes off, visual equivalent with sound off; mute/volume/hidden/resume and no queued replay.

**Proof:** `ART/PIP-V03`, `ART/PIP-V07`.

**Review note:** Audio approval requires real listening and source rights; not an authored recording.

#### `audio.interact` — Procedural

**Representation:** original Web Audio cue bank. **Owner / original budget:** shared / `initial.audio`.

**Form:** Short soft click for UI, lower muted two-note refusal, gentle rising success for gate/practice/checkpoint.

**Fit and datum:** Existing UI/ready and gameplay-authoritative interaction hooks; new cue binding proposed, not invented event.

**Build:** Use soft wood tap + 1–2 sine/triangle tones, .05–.20s; coalesce repeated prompts; reject cue on held input or unchanged checkpoint.

**Paint:** Quiet non-distracting, success and denial differentiated by rhythm/pitch, no familiar melody.

**Complexity seed:** No added files if procedural; optional sample bank shares initial.audio.

**Acceptance check:** No sound on invalid/duplicate activation; mute/volume/background behavior; corresponding icon/status.

**Proof:** `ART/SK-V04`, `ART/SK-V07a`, `ART/SK-V07b`, `ART/MR-V06`.

#### `audio.pickup` — Procedural

**Representation:** original Web Audio reward bank. **Owner / original budget:** shared / `initial.audio`.

**Form:** Small dry coin tick, distinct red two-beat tick, short four-tone crest cadence; no fanfare suggesting saved state.

**Fit and datum:** Existing sfx.coin, star, ready; red distinction proposed from actual pickup event.

**Build:** Compose original short interval pattern; .10–.20s coin/red, ≤.50s crest seed; mix capped concurrency; no auto musical cue on save retry without event.

**Paint:** Rounded chime/tapped brass, crest highest emphasis.

**Complexity seed:** No added audio file if synth retained; optional shared bank under 120 kB initial.audio.

**Acceptance check:** Eight red pickups and crest clearly distinct, count/visual equivalent, no double cue, no delayed sound on hide.

**Proof:** `ART/MR-V03`, `ART/MR-V05`, `ART/PIP-V05`.

#### `audio.recovery` — Procedural

**Representation:** original Web Audio state cues. **Owner / original budget:** shared / `initial.audio`.

**Form:** Low softened bonk/hurt, brief stomp and gentle recovery tick; no harsh repeated alarm.

**Fit and datum:** Actual accepted damage, stomp, respawn/recovery; existing sfx.hurt/stomp plus proposed narrow recovery bindings.

**Build:** Use short filtered low thump .12–.25s, recovery two soft ascending tones .20s; no repeated cue during invulnerability.

**Paint:** Restrained timbre, distinguish harm vs safe return; no franchise imitation.

**Complexity seed:** No added audio file if synth retained; optional sample contribution measured.

**Acceptance check:** Real-device audible test, stable mute/background suspension, visual hurt/recovery cues and no duplicated event.

**Proof:** `ART/PIP-V05`, `ART/MR-V06`, `ART/PIP-V07`.

### Ambience

#### `audio.keep.ambience` — Author

**Representation:** original or licensed loop / explicitly deferred asset. **Owner / original budget:** area / `area.audio`.

**Form:** Quiet airy miniature courtyard: faint wind and occasional distant wooden chime, optional faint fountain texture. No unbudgeted positional sound system.

**Fit and datum:** Area-owned, started only after intentional play and audio permission; unload/crossfade on course change, stop/suspend hidden, honor volume/mute.

**Build:** Compose 15–25s seamless restrained loop, mono or narrow stereo source master, gentle fades and loop points; use compact browser-supported audio after decode profile. Music identity may be a separately approved shared motif, not assumed in this row.

**Paint:** Low bed behind cues; avoid busy birds or loud fountain.

**Complexity seed:** Propose ≤100 kB encoded/transfer seed if deferred on-demand; startup bytes charged to initial budget if auto-loaded.

**Acceptance check:** No seam click, no cue masking, no autoplay or background leakage, ownership/disposal, real listening.

**Proof:** `ART/SK-V06`, `ART/PIP-V07`.

**Path proposal:** `assets/source/audio/keep/ambience.wav` → `public/assets/audio/keep/ambience.<approved-audio-format>`.

**Review note:** Current runtime procedural SFX only; loop not authored; user may approve procedural silence/defer if budget or rights fail.

#### `audio.meadow.ambience` — Author

**Representation:** original or licensed loop / explicitly deferred asset. **Owner / original budget:** area / `area.audio`.

**Form:** Soft grassland breeze and sparse wooden taps/rustle, little musical density so jump cues dominate.

**Fit and datum:** Meadow-only loader after entry and explicit audio intent; release/reuse with area ownership; hidden suspension.

**Build:** Author 15–25s seamless loop with no hard transitions; export compact supported file; actual loop boundary, volume and fade checked.

**Paint:** Warm natural texture, no waterfall sound (not course content).

**Complexity seed:** Propose ≤100 kB encoded/transfer seed inside 300 kB Meadow course audio; account music separately.

**Acceptance check:** Real-device audio, cue clarity, transitions, mute and hidden/resume; no pending source/license.

**Proof:** `ART/MR-V01`, `ART/MR-V07`, `ART/PIP-V07`.

**Path proposal:** `assets/source/audio/meadow/ambience.wav` → `public/assets/audio/meadow/ambience.<approved-audio-format>`.

## 4. M3 — six existing deferred orders

These are design recipes for the existing six archived rows, not release orders. No new M3 mesh, asset manifest, geometry or campaign scope has been approved. Both Ring and Ember require selected-manifest course geometry and M2-approved material treatment, human/replay proof and approved asset-order delta. The alpha geometry is useful for examples only.

#### `terrain.cloud.crown` — Deferred M3 design only

**Representation:** dimension-bound procedural cap/skirt plus painted tile. **Owner / original budget:** clouds / `future`.

**Form:** Flat matte pale cloudstone crown, cool slate side mass and clear solid edge.

**Fit and datum:** Final selected Ring solid bounds and moving transforms after approved M3 geometry; not current alpha extents as production lock.

**Build:** Reuse cap/skirt generator, paint broad bands, keep top edge physically exact, no scalloped overhang.

**Paint:** Pale cream/slate, restrained brass edge role; 256–512² tile seed.

**Complexity seed:** 12–160 tris/solid seed, 1–2 shared roles; M3 allocation pending.

**Acceptance check:** Next safe top legible against clouds at widest crossing and lowest actual profile; true landing disc; no added support.

**Proof:** `ART/RI-V01`, `ART/RI-V02`, `ART/RI-V05`.

#### `prop.cloud.wisp` — Deferred M3 design only

**Representation:** instanced non-solid decorative mesh. **Owner / original budget:** clouds / `future`.

**Form:** Three small unequal translucent-looking but opaque matte cloud lobes, no flat top or brass rim.

**Fit and datum:** Approved non-solid off-route anchors, below or lateral to platform silhouettes.

**Build:** Merge 2–3 low-poly lobes, irregular tapered edge, no large volumetric effect; use static/slow optional drift only if doesn’t hide landing.

**Paint:** Pale cool shade, lower contrast than actual cloudstone.

**Complexity seed:** 60–160 tris/wisp seed, 1 material.

**Acceptance check:** Grayscale airborne view distinguishes wisp from support; no masking movers or targets.

**Proof:** `ART/RI-V02`, `ART/RI-V05`.

#### `prop.cloud.mover.rim` — Deferred M3 design only

**Representation:** shared inset rim on actual moving crown. **Owner / original budget:** clouds / `future`.

**Form:** Thin brass edge band on top/side boundary, not free-floating hoop.

**Fit and datum:** Actual moving solid extents, transform follows Sim offsets; inset within cap, no stationary trails.

**Build:** Bind as material strip/UV ring on true mover shell; no projecting torus; same transform and lifetime.

**Paint:** Worn brass, pale stripe contrast.

**Complexity seed:** 0 unique mesh preferred, ≤64 tris strip seed if separate.

**Acceptance check:** Both extrema and midpoint match collider with true landing disc, no visible lag.

**Proof:** `ART/RI-V03`, `ART/RI-V05`.

**Reuse:** terrain.cloud.crown / mover strip.

#### `terrain.ember.basalt` — Deferred M3 design only

**Representation:** dimension-bound cap/side material family. **Owner / original budget:** ember / `future`.

**Form:** Dark forge stone body and pale flat safe tread, broad carved block joints, no industrial steel realism.

**Fit and datum:** Selected Ember frozen solid bounds and wall planes after M3 validation.

**Build:** Reuse cap/face generator; lighter top role, paint broad basalt fissures on vertical faces; no decorative wall projections.

**Paint:** Muted basalt/slate/terracotta, cream safe tread; 256–512 tile seeds; no lava hue on walkable top.

**Complexity seed:** 12–160 tris/solid seed, 1–2 roles.

**Acceptance check:** Grayscale safe tread vs lava, actual wall contact normals, lowest supported profile.

**Proof:** `ART/EM-V01`, `ART/EM-V02`, `ART/EM-V03`, `ART/EM-V05`.

#### `prop.ember.lava.surface` — Deferred M3 design only

**Representation:** procedural hazard plane / authored tile. **Owner / original budget:** ember / `future`.

**Form:** Broad high-luminance cracked molten pattern with dark crust islands that do not look walkable.

**Fit and datum:** Use actual hazard plane/region from selected Ember Sim; old renderer Y.08 plane is reference only; no collision inference.

**Build:** Flat plane/mesh clipped to actual hazard boundary, opaque tile, optional slow UV shift under normal motion; static grayscale legible when effects disabled.

**Paint:** Warm orange #EF863E seed with darker crust texture, non-color separation from pale treads; no point lights, refraction or bloom.

**Complexity seed:** 2–64 tris/plane seed, shared 256–512² hazard tile; measured profile.

**Acceptance check:** Hazard edge and recovery legible in grayscale/static/low profile; no false safe islands or animation-owned damage.

**Proof:** `ART/EM-V01`, `ART/EM-V04`, `ART/EM-V05`.

#### `prop.ember.wall.chevron` — Deferred M3 design only

**Representation:** painted contact-wall accent. **Owner / original budget:** ember / `future`.

**Form:** Broad upward stepped chevrons engraved/painted on contact faces, paired for alternating walls.

**Fit and datum:** Actual approved kick surfaces, flush to collider faces; no raised ledge.

**Build:** Reuse practice glyph shape with repeated UV decal/paint; direction indicates actual climb route, no animated force.

**Paint:** Pale limestone on dark forge, contrast independent of hue.

**Complexity seed:** 0 new mesh preferred; 2–16 tris/decal if needed.

**Acceptance check:** Both contact normals readable, correct route, no apparent handhold or changed wall clearance.

**Proof:** `ART/EM-V02`, `ART/EM-V03`, `ART/EM-V05`.

**Reuse:** marker.practice / wall glyph + basalt face.

## 5. Missing coverage and conditional M3 families

The following are **review handles**, not added IDs in the 57-row M2 total. They resolve coverage holes explicitly; approve a new live binding or existing-row disposition before production. No artwork commissioned by this document.

### M2-G01 — Sand shelf material

**Why:** M2 mandatory existing M06 appearance. **Proposed handle:** `terrain.sand.cap`.

Reuse dimension-bound cap/side generator at M06 center (11.2,-18.4), 5.2×5.2×1.5, top .45. Cream sandy top #EFD6A6 seed, broad brushed ripples and darker strata below. Exact support; no ripple geometry or water. 256² tile seed; reuse stone/soil geometry.

**Disposition:** Propose new material role/binding under existing shared terrain budget, not a new sculpt. **Proof:** ART/MR-V04; grayscale shelf separation and reverse traversal.

### M2-G02 — Sky and light profiles

**Why:** Required existing renderer presentation. **Proposed handle:** `environment.profile`.

Retain procedural sky sphere/gradient; paint two broad color stops per level via selected art-profile values, clouds separate non-solid silhouette; no sky photo or large texture. Calibrate actual current one directional key + hemisphere fill, PCF shadow, DPR and fog in A/B; choose stable direction and map colors, reset course profile at each load. Existing fog near/far 28/78 vs v0.3 proposed 35/92 keep and 36/88 meadow are alternatives, not simultaneous settings.

**Disposition:** Propose procedural family with per-area profile records, no extra shipped GLB. **Proof:** `ART/SK-V01`, `ART/MR-V01`, and `ART/PIP-V07` matched warm/cool, default/mobile, course transitions; no profile leak.

### M2-G03 — Contact/landing indicator

**Why:** WP3 existing safety cue. **Proposed handle:** `fx.contact.indicator`.

Retain collider-only radial contact disc (current 64² generated gradient). Use soft charcoal/neutral alpha, stable grounded size and airborne projection only onto real safe support; no disc over void/hazard. Keep separate from short landing dust. Never replace with baked shadow on the hero or a cosmetic fake platform.

**Disposition:** Propose explicit procedural disposition and proof, existing behavior remains authority. **Proof:** `ART/MR-V02`, `ART/MR-V08`, `ART/PIP-V04`; GEOM camera checks and reduced motion; no misleading landing.

### M2-G04 — Representative music identity

**Why:** M2 milestone requires original or appropriately licensed musical identity. **Proposed handle:** `audio.music.theme`.

Compose a short original 4–8 bar motif in plucked wood, soft bell and muted strings; simple 70–90 BPM seed, no franchise quotation. Deliver source score/stems and seamless 20–30s light loop or alternate motif embedded into two approved ambience loops. Duck under interaction cues; no autoplay, hidden or stale playback.

**Disposition:** Propose explicit binding to area ambience or separately budgeted shared score; do not equate current SFX with finished music. **Proof:** Listening review on desktop and mobile; loop boundary, volume, mute, hidden/resume, rights and transfer.

### M2-G05 — Gate and HUD state graphics

**Why:** Stage 6 proposed interface spec, not yet authorized for implementation. **Proposed handle:** `ui.state-spec`.

Bind wordmark, icon grid, local font and paper/ink tokens into actual title, journal, HUD, settings, crest and confirmation states. Include saved/pending/locked and audio-off cues; draw one static small reward emblem, not an extra mesh.

**Disposition:** Coverage obligation fulfilled by existing ui.* and marker.* bindings; no additional order if approved. **Proof:** Stage 6 UI capture matrix plus ART/SK-V06 MR-V07; 44px targets, focus, contrast, no hidden landings.

### Candidate M3 asset-family deltas

M2 does not supply cloudstone, hazard lava, opaque sea-glass or canopy materials automatically. The six deferred rows are insufficient for a whole course. The following family recipes can be used in a future commission brief after the 16/24 decision and each course’s geometry freeze. Do not reserve final instance counts, IDs, anchors, texture memory or triangle ceilings before that point; the M2 allocation/production method is inherited and new-family budgets measured. Use a bounded specimen for each distinct new material family, not a new renderer.

#### Ring Isles · cloudstone side and safe edge (both)

Retain actual flat cap, build cool slate side strips, brass inlaid rim only at existing top border. Extend existing cloud crown/mover recipes; repeated UV and actual Sim offset. Opaque muted cloudstone tile, 256–512² seed.

**Required proof:** `ART/RI-V01`, `ART/RI-V02`, `ART/RI-V03`, `ART/RI-V05`.

#### Ring Isles · ring landmark / secret marker (both)

One shallow carved ring insignia on existing safe post/altar; never a floating ring that reads as support. Reuse post, return/checkpoint and crest model; build no new anchor until course lock.

**Required proof:** `ART/RI-V04`.

#### Ring Isles · wind and distant cloud field (both)

Reuse wisp lobes in low-contrast background with no flat top; sky gradient cool, fog chosen so the longest mandatory landing remains readable; wind conveyed by small pennant or slow wisp drift, static reduced-motion. One area audio bed optional after budget.

**Required proof:** `ART/RI-V02`, `ART/RI-V05`.

#### Ring Isles · actor material variant (both)

Reuse same moss-critter body, rig, face, feet and collision only where selected manifest uses actor. Cool slate/lichen body paint, pale belly and recognizable dark pupils; never a cloud wisp.

**Required proof:** `ART/RI-V01`, `ART/RI-V04`.

#### Ember Stair · forge brick and safe tread (both)

Dimension-bound wall/cap shells with broad terracotta block courses, carved basalt sides and pale matte treads. Paint joints flush; wall chevrons on true collision planes; reuse limestone tile process, not industrial grates/rails.

**Required proof:** `ART/EM-V01`, `ART/EM-V02`, `ART/EM-V03`, `ART/EM-V05`.

#### Ember Stair · vault and forge landmarks (both)

Bind stone cap and keep relief motif to selected vault support and crest/post anchors; low recessed insert, no fake pressure plate or new mechanism. No additional light.

**Required proof:** `ART/EM-V03`, `ART/EM-V04`.

#### Ember Stair · lava boundaries and heat (both)

Reuse deferred lava surface; use non-color bright/dark pattern with distinct pale safe tread, broad painted edges below real support; optional low-rate pooled ember motes well off route, static pattern at minimum profile; no shimmer distortion. Original restrained forge ambience if budgeted.

**Required proof:** `ART/EM-V01`, `ART/EM-V04`, `ART/EM-V05`.

#### Ember Stair · actor material variant (both)

Reuse moss-critter mesh, eyes, feet and motion; dry rust-brown body with pale belly and charcoal feet, no flame attack or spikes. Only if actor retained in selected level.

**Required proof:** `ART/EM-V01`, `ART/EM-V04`.

#### Tideglass Harbor · dock deck and piles (24 only)

Reuse dimension-bound honey timber deck and underside; paint weathered end grain, add lower pile shapes only inside approved solid or clearly below inaccessible region. No rail implying fall protection. Exact moving and static deck extents after lock.

**Required proof:** `ART/TG-V01`, `ART/TG-V02`, `ART/TG-V03`.

#### Tideglass Harbor · opaque sea-glass trim and beacon (24 only)

Low faceted chunky opaque teal plaques with painted pale worn edges, matte roughness seed, no transparency, transmission, refraction or point light. Reuse beacon/seal geometry where appropriate; bind selected actual objective anchor.

**Required proof:** `ART/TG-V01`, `ART/TG-V03`.

#### Tideglass Harbor · rope and crane silhouettes (24 only)

One modular boom and simple pulley disc with painted rope line or low-segment closed cylinder; no rope simulation, swinging support or new interactable. Socket to approved scenery anchor; if attached to actual mover, inherit its Sim transform. No obstruction to timing view.

**Required proof:** `ART/TG-V02`, `ART/TG-V03`.

#### Tideglass Harbor · water/fall boundary (24 only)

Opaque painted teal water plane below or beside exact approved support/hazard region, broad pale ripple bands and dark shoreline; no swimming or walkable surface. Optional slow UV motion, static at constrained/reduced-motion profile; depth separation checked in grayscale. Sparse original shore ambience optional.

**Required proof:** `ART/TG-V01`, `ART/TG-V04`.

#### Moonwood Grove · canopy deck and trunk shell (24 only)

Reuse wood/grass cap generator for frozen safe top, deep evergreen underside and trunk-shaped side mesh only inside supporting bounds; leaf clusters never extend safe footprint. Warm painted edge contrast, no dark void at landing.

**Required proof:** `ART/MW-V01`, `ART/MW-V02`, `ART/MW-V04`.

#### Moonwood Grove · canopy foliage / lantern hollow (24 only)

Derive three Meadow tree variants with tighter approved canopy envelopes; keep leaf groups off approach sightlines; amber lantern authored from the deferred `prop.shared.lantern` recipe if M2 did not build that mesh; opaque luminous-looking paint, no point light. Reuse post and crest glyph; no new enemy behavior.

**Required proof:** `ART/MW-V02`, `ART/MW-V03`, `ART/MW-V04`.

#### Moonwood Grove · twilight sky / critter variant (24 only)

Lift cool fill and keep warm surfaces readable; no violet-gray fog. Select fog distance from actual longest required crossing and static low profile. Optional moss-critter dark evergreen coat with bright face and same hitbox. Ambient rustle audio, no nocturnal clutter.

**Required proof:** `ART/MW-V01`, `ART/MW-V04`.

#### Finale · capstone tower anchors (both)

Reuse Skykeep limestone, roof, brass, wood and compass kit, fit selected three-stage ascent/crossing/crown course extents. Author only missing seam/marker socket adapters; no boss art or new mechanic.

**Required proof:** `ART/FN-V01`.

#### Finale · crown restoration finish (both)

Reuse manifest-generated seal geometry, beacon, and crown finish. Pending finale only outline; durable finale permits completed emblem. Distinct all-crest acknowledgment derived from catalog, no extra progress flag. Static before/after design and optional reveal ≤3s seed, skippable immediately, no camera physics.

**Required proof:** `ART/FN-V02`, `ART/FN-V03`.

#### Finale · credits and postgame acknowledgment (both)

Reuse UI paper/ink, approved wordmark/fonts/icon family. Render licensed credits from production manifest, simple still before/after for reduced motion, explicit Continue and no forced replay on reload. Reuse approved score motif or silence by decision.

**Required proof:** `ART/FN-V03`.

## 6. Proposed build batches and fail-able release criteria

| Batch | Work | Entry / exit condition |
|---|---|---|
| P0 | Correct palette roles and prepare A/B specimen | Isolated throwaway proxies allowed; no final meshes. Exact matched captures, import/disposal, hardware and material choice recorded. |
| P1 | Correct single-model Pip views and Meadow D8 frame | Same proxy, actual clipped rest camera, no non-canonical tail. Approve visuals; does not approve final hero. |
| P2 | Approved surface families and gameplay glyphs | Stage 6 freeze, material selection and explicit row dispositions; one tested module each, then reusable bindings. |
| P3 | Pip production | Approve sculpt; rig prototype, full 18 clips, independent production validator, skin/contact/animation evidence. No fallback substitution. |
| P4 | Skykeep kit | Bind shared surfaces/props, closed gates and manifest-driven restoration; all ART/SK groups incl. V07a/b. |
| P5 | Meadow kit | D8 approved, foliage/actor, true deck edges, red route, hedge, return and checkpoint; all ART/MR groups incl. mastery. |
| P6 | Shared feedback, UI graphics, audio | Stage 6 UI authority; production glyphs, sound/reduced-motion and actual listening; no new simulation mechanics. |
| P7 | Art integration review | Every original M2 ID accepted disposition; no pending required imports; licensed sources; actual 22 ART groups, local game and physical tests, hardware/soak and transfer gates. |
| P8 | M3 scope review | M2 accepted and 16/24 manifest lock; select family deltas, produce actual per-course shot list and accepted geometry/asset inventories. |

**Per-piece deliverables:** editable source (or documented procedural source), production runtime file where applicable, normalized dimensions/pivot/UV/material declaration, license and provenance, geometry binding record, raw/actual network bytes, decoded texture and draw counts, validation results, named art captures and disposition sign-off. `data/asset-craft-register.proposed.json` contains evidence fields set to null/pending rather than fake measurements. No asset is certified simply because the document contains an instruction.

**Review before release:** resolve optional placement decisions, actual family budgets and material treatment, corrected Pip sculpt/Meadow frame, UI/font rights, required music identity and source/license. No final character, prop model, animation, textures, audio recordings, course lights, runtime code or validated renderer specimen are included. The SVG sheets are editable drawing references, not production meshes. No GitHub Actions, merge, deployment, new milestone waiver or scope approval.

## 7. Source references

- [Approved v0.4 art contract](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/docs/preproduction/STARSTEP-Art-Production-Contract-v0.4.md)
- [Archived order CSV](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/docs/preproduction/visual-bible-v0.3/data/asset-order.csv)
- [Live index and source hash](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/docs/preproduction/index.json)
- [Pip production instructions](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/docs/preproduction/pip-v0.3/Pip-Character-Package.md)
- [Hero export budget and clips](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/docs/preproduction/pip-v0.3/data/pip-asset-order.proposed.json)
- [Original transfer allocation](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/docs/preproduction/visual-bible-v0.3/data/transfer-budgets.proposed.json)
- [Actual candidate solids, anchors and actors](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/src/game/levels.ts)
- [Renderer, existing prop meshes, sky, caps and effects](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/src/game/render.ts)
- [Enemy bounds and restoration projection](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/src/game/course-rules.ts)
- [Manifest and facade coordinates](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/src/game/catalog.ts)
- [Existing audio cues and lifecycle](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/src/game/audio.ts)
- [Declared font stacks](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/src/styles.css)
- [UI and graybox gates](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/docs/superpowers/specs/2026-12-10-m2-stage6-interface-graybox.md)
- [Conditional campaign scope](https://github.com/henryperkins/starstep/blob/961cd293e6b9e337633c17f76e51aacbc99b83c2/docs/STARSTEP%20M3%20Complete%20Campaign.md)
