# Starstep · Toon and matte at the chase camera

**ART-02 · 12 December 2026 · Working recommendation — keep A, toon.** The grass lip and soil read more clearly in toon. Pip’s coat and tail stand out against the wall and the timber. Matte has a real advantage against the bright sky and the limestone backdrop. The comparison leaves the final choice to the owner after testing on physical hardware.

[Five-page review](Trial.pdf) · [Compare the 45 pairs](Review.html) · [Desktop sheet](Comparison.png) · [Contact sheet](Contact.png) · [Separate geometry study](Study.png) · [Device kit instructions](Device/README.txt)

![First terrace, Pip, M07, G1 and near-wall details at the same crop for A and B](Comparison.png)

## What changed on screen

The primary set covers **12 views in three viewport profiles**. Each frame uses the accepted static Pip. The two materials differ in how they shade the same paint. The images include signed graybox scenery beyond the four subjects. The earlier dressed Meadow arrival stays in its original folder.

| Question | Toon A | Matte B | Interpretation |
| --- | ---: | ---: | --- |
| How bright is Pip at arrival? | %%ARRIVAL%% | Matte deepens the coat and the shadows under the hat. |
| How much does Pip stand out against the sky? | %%LIGHT%% | Matte has the stronger silhouette. The lighter muzzle is easier to see in toon. |
| How clear is the M01 turf and soil seam? | %%CROWN%% | Toon better defines the change of level. |
| How well does Pip separate from the bank at the wall? | %%WALL%% | Toon keeps the sleeve and tail distinct from the dark soil. |
| How clear is Pip’s edge in the air, then at touchdown? | %%JUMP%% | The advantage reverses as the background changes. |
| How clear is Pip’s edge on M07, then in the slide? | %%DECK%% | Toon holds the figure against the plank bands. |
| How strong is the signed G1 stone edge? | %%STONE_A%% | %%STONE_B%% | Matte separates the pale frame from the wall. |
| How much tonal range is in the signed leaf graphic? | %%TABLET%% | The lighter mark and deep field stay farther apart in toon. |

These are desktop samples on an 8-bit scale. **Matte leads on Pip’s outline in 24 of 36 signed comparisons.** Toon leads in the other 12. Those 12 are the wall, stationary M07, flight over the first step and the M07 slide at all three sizes. **Toon leads on the turf seam in 25 of 26 measurable comparisons.** The portrait slide ties with just 23 samples. The other ten frames have no measurable seam. The same poses repeat across formats. These counts describe the views, with no claim of statistical independence or human preference.

**Measurement.** Brightness is the mean of rounded 0.2126R + 0.7152G + 0.0722B on the rendered sRGB values. A second, unlit pass assigns a unique color to each role, preserving opaque occlusion and omitting translucent effects. Exact mask colors define the samples. Outline contrast is the mean absolute luma difference from a boundary pixel on Pip to a nearby pixel outside Pip, sampled in four directions. The turf measurement crosses from the sod strip down to the bank. The stone measurement crosses a horizontal edge of limestone into unchanged scenery. The step is six pixels on desktop, two in portrait and three in landscape. The leaf range is p95 minus p05. These diagnostics complement the images. They do not measure eye recognition, playability or accessibility by themselves.

[Visual measurements](reports/visual.csv) · [Per-role distributions](reports/roles.csv) · [Raw visual manifest](visual/manifest.json)

### Where Pip loses light

A separate check uses the approved sculpt’s triangle ranges and the captured world, view and projection matrices. The nearest visible front face at each pixel center assigns a part name. The check intersects those labels with the engine’s Pip mask, then excludes boundary pixels whose four neighbors do not share that same part and mask. Left and right counterparts are pooled. Color comes from the two original renders. Across all frames at least %%PIP_MATCH%%% of the mask pixels had a matching projected triangle before excluding boundaries.

%%PIP_DETAIL%%

The gap between the cream brim and the knit cap falls from about %%GAP_A%% luma levels in toon to %%GAP_B%% in matte. These geometric regions describe the static costume in this lighting. They do not substitute for expression or animation review. [Part samples](reports/pip-parts.csv) · [Projection coverage](reports/pip-samples.csv)

## What was locked

- **Game** [61adf95](https://github.com/henryperkins/starstep/tree/61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961) supplied the signed renderer, camera, world, levels, simulation, recorded inputs, HUD, touch controls, styles and dependency lock. The [freeze](sources/freeze.json) matched all four courses and 14 legal replays. The focused run passed 29 tests. The signed camera check covered 26 cases across 13 sightlines with no violations. It also captured 64 real-HUD frames.
- **Art** [91dd8e9](https://github.com/henryperkins/starstep/tree/91dd8e99ec6832765ca0ca5a8c212f3934c07d7e) supplied the owner-approved [Pip sheets, pages 1 and 2](sources/pip-craft/Pip.pdf), [static model](Device/assets/Pip.glb), art contract and seven paint recipes. All seven PNGs match the hashes in their original study reports. [The illustrated reference guide](sources/Art-Guide.html) and [file inventory](sources/Sources.json) cover the 247 preproduction files, including the 40 boards and 16 glyphs, plus the rest of the tracked repository.
- **Reference choices.** The character package and accepted sculpt govern proportions, cream muzzle, terracotta cap, small pom, teal coat, scarf, tail and matching soles. The Visual Bible supplies the painted scale and grouping of light and dark. The blueprints and craft sheets guide support checks, reveal order and the leaf landmark. The field, Meadow and moss studies supply the actual surface art. Earlier concepts inform the look. The signed runtime decides where the feet, camera, label, pickups and walls are. No foliage, pickup, critter, sky or lighting variants enter the switch.
- **Pose and camera.** Arrival uses player center (0, 0.58, 18), yaw 0, pitch 0.32, eye (0, 2.793029, 23.410642) and distance 5.7. Vertical FOV is 52°, near 0.12 and far 240. Other poses retain their own signed follow distance, movement and clipping, including the single additional bright-sky fixture on M00. See the exact camera, projection and shadow matrices in the manifest.
- **Light.** One hemisphere fill at 1.15 and one directional key at 2.35. The key tracks (player X + 16, 26, player Z + 10) and aims at (player X, 0, player Z). One dynamic PCF shadow map, sRGB output and no tone mapping. The code checks light colors, transforms, shadow settings, fog and sky in each pair. No exposure correction or postprocessing.
- **Comparison.** Inside each pose the same world is switched A–B–A or B–A–B, then returned to the native presentation. The harness checks the signed buffers, paired geometry including UVs, transforms, material roles, textures, pose, input, state, save, camera, light, draw calls and triangles. Every return produced the first color PNG exactly. All three graybox arrivals match the previous signed controls byte for byte. The underlying project files and signed game remain unchanged.

The independent PNG reader rechecked **%%PIXELS%% pixel locations** across the 45 pairs, including all grayscale values and per-role means. **%%OUTSIDE%% of %%BACKGROUND%%** pixels in the black background masks changed. Blended mask edges are reported separately. [Verification record](reports/verification.json) · [Gates](gates/geom/summary.json) · [Signed HUD](gates/geom/m2-camera-hud.json)

## Material profile under review

A uses `MeshToonMaterial` and the signed eight-step ramp `62, 62, 108, 148, 196, 228, 255, 255`. B uses `MeshStandardMaterial` with zero metalness. Both use the same baked sRGB textures with white tint, zero emission and the same vertex-color path within a pair. Each file is loaded once per context. The cache separates role, texture identity, finish, tint, emission, vertex-color flag and shader settings. A palette change retained the intended map. Course switches reset the environment and retained reusable materials.

| Subject | Contract role | Source | B roughness |
| --- | --- | --- | ---: |
| Pip | `hero.pip` | Accepted GLB, one embedded 896 × 896 JPEG | 0.92 |
| M00/M01 top | `terrain.grass.crown` | Meadow grass tile | 0.72 |
| Green lip | `terrain.grass.crown` | Moss sod strip | 0.80 |
| Soil side | `terrain.soil.skirt` | Moss bank | 0.88 |
| M07 boards and cut ends | `terrain.wood.deck` | Meadow timber and grain | 0.85 |
| G1 frame and leaf | `prop.keep.arch` | Meadow limestone and field-study tablet | 0.90 |

The scene uses six test roles in Meadow and three in Skykeep, including Pip in both. The seven surface maps are 512 × 512. Original materials cover everything else. [Exact profile, maps and source hashes](reports/material-profile.json) · [Build inputs and versions](Device/build.json)

## Two geometry scopes

**Signed comparison, 36 pairs.** The same position, normal, index and instance buffers remain in place. Only the target faces receive the study UVs and material groups. The signed turf and plank caps span 101.2% of the collision width and depth. M07’s cap extends 0.0144 units beyond each side. G1 has an open frame in front of solid K01. The signed text label stays unchanged. The short banner takes only the leaf section of the tablet so that the course name appears once.

**Separate study, nine pairs.** The [fitted study](Study.png) tests the archived flush turf, four inset board bands and sealed G1 with an opaque leaf and name panel. Both finishes use those same study meshes. The signed collision, player, camera and lights still match their corresponding primary pose. Different mesh counts, silhouettes and shadow shapes stay out of the primary comparison.

**Contact findings.** The independent check transforms the accepted GLB’s 5,649 vertices into each pose and tests them against every signed solid with 0.00001 units of tolerance. It reports vertex depth, not a continuous mesh collision solution.

| Pose | Observation | Follow-up |
| --- | --- | --- |
| Neutral | The lowest point is the outsole. At rest it lies on the signed surface to within tolerance. | Preserve the neutral datum. |
| Wall | 105 vertices of the cheek, ear, sleeve, cuff and paw enter M01. The deepest point is a paw, 0.0500 units inside. | Check side clearance with the later pose. |
| M01 contact at tick 416 | Collision is grounded. The existing stride raises the soles by 0.0389 units. | Preserve the signed stride in these captures. |
| M07 slide at tick 2349 | 25 paw and 7 cuff vertices enter the timber by up to 0.0430 units. | Recheck the slide with the later animated pose. |

Both treatments show the same contacts. The trial leaves the model, animation, camera and collision as found. [Compare the overlaid frames](Contact.png)


## Rendering and transfer

**Software results only.** Chromium %%BROWSER%% used ANGLE with Vulkan SwiftShader on Linux, Three.js r187, WebGL 2. All three profiles ran locally on the same software renderer. The phone dimensions and touch settings are simulated. These results establish repeatability and reveal workload differences. They cannot establish a hardware winner.

| Profile | CSS viewport | Device DPR | Drawing buffer | Active quality |
| --- | ---: | ---: | ---: | --- |
| Desktop | 1920 × 1080 | 1 | 1920 × 1080 | Ratio 1, MSAA on, PCF 2048² |
| Portrait | 390 × 844 | 2 | 526 × 1139 | Ratio 1.35, MSAA off, PCF 1024² |
| Landscape | 844 × 390 | 2 | 1139 × 526 | Ratio 1.35, MSAA off, PCF 1024² |

The desktop cap is 1.7. The phone cap is 1.35. The clean color, grayscale, mask and collision PNGs use the drawing buffer. HUD screenshots use CSS pixels. HUD and touch surfaces match in all 12 HUD pairs. Timings use the canvas alone.

### Paired replays

One trial per viewport and geometry ran **A–B–B–A**, each with a new WebGL context, fresh asset URLs, then a warm pass on that context. Each pass played three windows in order. The first two use `m2SummitPortal` at ticks 199–258 and 297–416. The third uses `meadowRoute` at ticks 2307–2366. Each interval advances one fixed 1/60 second simulation step. Replay state was checked on every tick against the signed simulation. Camera, player transforms, landing marker, key light and draw-count sequences matched across repeats and treatments. The harness interrupts a run if it detects a hidden, resized or rotated page.

**%%INTERVALS%% recorded intervals, %%SEGMENTS%% windows, %%TRAVERSALS%% traversals and %%CONTEXTS%% contexts.** The first rendered frame stays in each window. The replay prefix, scene setup, GLB parse, decode and synchronized texture upload are outside the timing loop. Browser, driver and OS caches may survive a cold traversal. The warm pass reconstructs the signed scene for each segment while reusing the loaded inputs, renderer and material cache. Separate CPU submission and timer-query samples measure different operations. The frame interval includes stepping, drawing, checks, browser scheduling and display pacing. Timings on this shared software host can also vary with unrelated work.

### Signed geometry · software measurements in milliseconds

Each line pools two 240-frame passes of one finish and temperature. Both individual p95 values are shown in chronological order. Percentiles use nearest rank. Frame rate is 1000 divided by mean interval. CPU is time spent in the render submission call. Query is the WebGL elapsed-time extension on the software driver. Missing or disjoint results stay blank.

%%TIMES_SIGNED%%

Across %%TIME_COMPARISONS%% signed comparisons on the software renderer, the pooled p95 favored toon in %%TIME_A%% and matte in %%TIME_B%%, with %%TIME_TIE%% ties. The ranges of the two repeat p95 values overlapped in %%OVERLAP%% comparisons. The desktop and mobile targets apply only to the physical runs listed below.

### Submitted workload · signed geometry

Peaks are the maximum observed in each window. Counts include shadow rendering. The same values were recorded for A and B on every corresponding frame. These are submitted scene totals, separate from file triangle counts.

%%WORKLOAD%%

%%RESOURCE_NOTE%%

[All window statistics](reports/frame-times.csv) · [Pass statistics](reports/traversals.csv) · [Pooled statistics and spread](reports/summary.csv) · [Contexts](reports/contexts.csv) · [Raw timing index](timings/manifest.json)

### Separate geometry study · software measurements in milliseconds

%%TIMES_FIT%%

The separate study changes draw grouping and silhouette. For instance, in desktop M07 the peak moved from 125 to 115 calls and from 30,458 to 30,566 triangles. The comparison above holds the study geometry fixed between finishes.

### Art payload and startup observations

The same art requests supply both finishes. Three fresh Chromium contexts used an emulated 10 Mbps connection with 100 ms latency. The page requests all the resources together. Encoded size is body bytes after negotiated compression. Browser transfer size includes the browser’s reporting overhead. It is not a packet capture. Decode includes GLB parsing for Pip. Upload includes renderer initialization for each texture, a one-pixel readback and a synchronization wait. The final two columns give medians across the 24 timed contexts. They are software observations.

%%ASSETS%%

| Scope | Raw bytes | Encoded bytes | Browser transfer bytes |
| --- | ---: | ---: | ---: |
| Pip and all seven maps | %%ART_PAYLOAD%% |
| Entire detached page including script, CSS, fonts and the art above | %%TOTAL_PAYLOAD%% |

%%WARM_NOTE%% This page includes both material paths and preloads art from two locations. The isolated observations cannot certify production startup, actual course streaming, first-playable time or production shader bundle size.

**Pip.** The raw GLB uses 333,756 of 350,000 bytes, leaving 16,244 raw bytes. The attribute and index data take 220,428 bytes, the embedded JPEG 111,776 and the rest of the container 1,552. The body transfers as 260,050 encoded bytes, within the provisional 350 kB allocation. The file has one mesh, one material, 10,376 triangles and an 896² atlas. It exceeds the 8,000 triangle target by 2,376 while staying below the 12,000 ceiling. The [validator](sources/pip-craft/gltf-validation.json) reported zero errors and warnings, with an informational non-power-of-two atlas note. The approved specimen has no skin or animation clips. The production export and animation allocation remain untested.

**Meadow.** The three turf and soil maps total 892,342 encoded bytes. Timber and grain add 188,896. If all five maps were uncached Meadow-only textures, the total would be 1,081,238 bytes, 331,238 above the Visual Bible’s proposed 750 kB course texture line. Shared dependencies need a single allocation. Check cache ownership and compression before freezing the library. This planning risk applies to both A and B.

[CDP request accounting](reports/network.csv) · [Per-role cold and warm records](reports/assets.csv) · [Network manifest](network/manifest.json)

## What remains open

| Decision | Evidence available | Next action |
| --- | --- | --- |
| Physical desktop | Matched trial, repeatable kit | Run both geometry sets on a named accelerated desktop and check p95 ≤20 ms. |
| Physical phone | Both simulated orientations, real touch HUD code | Run both sets on the same phone in portrait and landscape. Check p95 ≤40 ms and sustained ≥30 fps in each. Confirm thermal stability in a longer play session. |
| Production transfer | Per-file sizes and isolated network measurements | Measure actual startup ≤3,000 decimal kB and each uncached course ≤4,000 kB at 10 Mbps and 100 ms. Record the shared cache separately. |
| Material choice | Visual recommendation A, exact [profile](reports/material-profile.json) and both treatment records | Record the owner’s choice, device files, rationale, settings and exceptions in [the decision record](Decision.md). If both treatments miss the targets, simplify and retest the specimen. |
| Contacts and shape | [Collision](Contact.png) and [study](Study.png) sheets | Review wall and slide clearance with the later poses. Decide on flush caps and the sealed sign separately from material selection. |
| Meadow D8 | Separate conditional R2 decision | If the owner selects A after testing, match the R2 filename and bytes and record the effective date. A different file or treatment requires a new owner decision. |
| Visual acceptance | Pending owner review of the fully illustrated playable game | After separately authorized integration, show matched views and movement with the real HUD on desktop and in both phone orientations. |

The detached kit serves only the test page and assets. It makes no production changes, accepts no uploads and saves device results locally. The [reproduction notes](tools/README.md) describe how to rerun and verify this evidence.

