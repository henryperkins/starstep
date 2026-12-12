# ART-01 / ART-02 • Pip specimen handoff

**December 12, 2026 · The owner accepted the subsequent [Pip reference](../pip-craft/README.md) for ART-01.** See the [new Meadow studies](../meadow-pass/README.md) for that model. The December 11 evidence below retains the earlier models. Keep treatment A (toon). D8 is open. M2 is incomplete.

The owner held the first Pip revision. The December 11 revision corrected the mesh and regenerated the views from the same model. Full ART-02 acceptance requires a corrected paired trial on reference desktop and mobile hardware.

**Capture base** — `main` at `f0d9ede5d9617f40a60834ede5602d7a75ee2ea0`. The specimen and its harness were uncommitted when captured. At capture, the working copies and committed blobs of `levels.ts`, `sim.ts`, `render.ts`, `view-clip.ts` and `course-rules.ts` matched `397e2d28dd23b2fdb40f33bd332549712b45886a`. The isolated harness uses the game renderer. The playable game still uses its procedural hero.

## Corrected Pip from December 11

| Front +Z | Profile | Rear | Three-quarter |
|---|---|---|---|
| [![Front](evidence/ortho-front-A.png)](evidence/ortho-front-A.png) | [![Profile](evidence/ortho-profile-A.png)](evidence/ortho-profile-A.png) | [![Rear](evidence/ortho-rear-A.png)](evidence/ortho-rear-A.png) | [![Three-quarter](evidence/ortho-three-quarter-A.png)](evidence/ortho-three-quarter-A.png) |

| Neutral | Focused | Hurt | Celebrate |
|---|---|---|---|
| [![Neutral](evidence/expression-neutral-A.png)](evidence/expression-neutral-A.png) | [![Focused](evidence/expression-focused-A.png)](evidence/expression-focused-A.png) | [![Hurt](evidence/expression-hurt-A.png)](evidence/expression-hurt-A.png) | [![Celebrate](evidence/expression-celebrate-A.png)](evidence/expression-celebrate-A.png) |

All four neutral views use the same orthographic scale. The chase-camera checks measured 47.9, 72.1 and 96.0 pixels. At 48 pixels the cap, ears, coat and pale boot cuffs remain distinct. The dark soles have less contrast against the dark field.

| Field | 48 px | 72 px | 96 px |
|---|---|---|---|
| Bright | [48 bright](evidence/readability-48-bright-A.png) | [72 bright](evidence/readability-72-bright-A.png) | [96 bright](evidence/readability-96-bright-A.png) |
| Dark | [48 dark](evidence/readability-48-dark-A.png) | [72 dark](evidence/readability-72-dark-A.png) | [96 dark](evidence/readability-96-dark-A.png) |

### Mesh and attachment checks

Both original exports had 196 inward-facing head triangles and 144 inward-facing torso triangles, excluding degenerates. Both treatments exposed the far surfaces. The generator now winds the ellipsoids and tube walls outward, shares pole and seam vertices, and faces both inner ears forward. It seats the eyes, brows and mouth marks against the corrected face. The nose, scarf, collar and clasp were adjusted to keep those details visible and attached.

| Check on the revised files | OBJ | GLB |
|---|---:|---:|
| Outward head faces | 196 / 196 | 196 / 196 |
| Outward torso faces | 144 / 144 | 144 / 144 |
| Correctly oriented triangles across 47 unique groups | 3,358 / 3,358 | 3,358 / 3,358 |
| Degenerate triangles | 0 | 0 |
| Shared edges at the three tail color boundaries | 30 | 30 |
| Minimum inset of the root cap inside the torso | 0.03849 | 0.03849 |

The teal base extends from the pelvis `(0, −0.18, 0)` through `tail.01` at `(0, −0.16, −0.16)`. The four bands share cross sections in teal, cream, teal, ochre order. The profile shows a continuous join in [toon A](evidence/ortho-profile-A.png) and [matte B](evidence/ortho-profile-B.png). The tail intersects the coat at the pelvis. Rigging and deformation checks belong to the later sculpt.

The [generator](source/build-pip.mjs) writes the [OBJ](source/pip-specimen.obj) and [MTL](source/pip-specimen.mtl). The harness parses that OBJ once for both treatments. The [GLB](export/pip-specimen.glb) opens on neutral and offers three alternate expression scenes sharing the body geometry. Reimport verified identical indices, float32 positions, roles and identity transforms for every displayed group. Body geometry totals 2,454 triangles, or 2,702 with the neutral expression. The proxy uses 13 material roles and contains no rig, skin or clips. Production hero import still requires the 27-transform hierarchy, weights, 18 usable clips and production budgets.

| Artifact | SHA-256 |
|---|---|
| OBJ · 106,423 bytes | `1457f7af5f62ad33b1192c4faea22c971ce3b8745e43b81d14c4965ce1e07edf` |
| MTL · sRGB role colors | `9fa66ecb831d5311a0446d5d29e02bfbb1545d8d27691daf949913b9f9fe3d6d` |
| GLB · 113,132 bytes | `6ef517f0d104d16d1ee8aa1d94432bbcf2869575b240a95e87519582a2e01fdd` |

The [v0.3 palette](../../pip-v0.3/data/pip-palette.json) controls the teal coat, terracotta cap, ochre scarf, pom and tip, cream cuffs, fur and muzzle, and matching dark boots and soles. The belt swatch is unused. The MR-KF02 study nose reached Z=0.372. This proxy reaches 0.35712 within the scheduled 0.358 limit.

## Owner decisions and remaining evidence

### Treatment A retained

Use the existing `MeshToonMaterial`, shared gradient, runtime paint textures, hemisphere fill, directional key and PCF shadows. B uses `MeshStandardMaterial` with zero metalness and role-based roughness. The GLB stores matte factors because glTF lacks the engine toon material. Both treatments use sRGB and `NoToneMapping`. The other three proxies cover the [M00/M01 grass crown](evidence/proxy-grass-M00-M01-A.png), [M07 timber deck](evidence/proxy-timber-M07-A.png) and [G1 arch](evidence/proxy-arch-G1-A.png).

| SwiftShader arrival at 1920 × 1080 | Draw calls per treatment | Triangles per treatment |
|---|---:|---:|
| Original, held Pip | 164 | 15,182 |
| Corrected Pip | 164 | 14,318 |

Equal submissions establish geometry parity. Relative GPU cost is **unmeasured**. The capture samples cover CPU submission and animation-frame intervals on software WebGL. They do not compare device costs. Before switching to matte or accepting ART-02, repeat the corrected, matched A/B trial on both reference desktop and mobile hardware under [contract §3](../../STARSTEP-Art-Production-Contract-v0.4.md#3-specimen-and-rendering-decision-art-02). Record warm-up, variance, transfer, GPU and resource costs, failures and budgets.

### Decorative clearance accepted

Keep collision half extents `(0.32, 0.58, 0.32)` and soles at local Y=−0.58. The owner accepts **0.05 per side** and **0.22 above the collision top** as decorative limits. The neutral body measures 0.740 × 1.380 × 0.910 within the 0.78 × 1.38 × 0.93 envelope. It extends 0.037 forward and 0.232 rearward beyond the box.

At [M01](evidence/near-wall-A.png), with Pip centered at `(−6.32, 0.58, −2)`, the sleeve enters the riser by 0.05. The tail overlaps it in projection and stays at least 0.232 away in world space. Check the later sculpt during wall kicks and under a ceiling the collider can enter. M07 provides only 1.10 clearance for a 1.16-high collider.

### Launch stripe retained at Z=9.84

The 1.70 × 0.018 × 0.12 marker spans Z=9.78–9.90, reaches the MP03 edge at 9.90 and extends 0.12 into the gap. It provides no collision support. Reopen placement only if human graybox play shows players treating it as footing or using it to time a late jump. Revisit the marker itself in that case.

## Provisional framing on f0d9ede

The owner accepted **exactly five original A frames for framing only**. The [original hashes](evidence/reviewed-f0d9ede/framing.json) identify the held model and the five preserved PNGs. The [held OBJ](evidence/reviewed-f0d9ede/held-model/pip-specimen.obj), [MTL](evidence/reviewed-f0d9ede/held-model/pip-specimen.mtl), [GLB](evidence/reviewed-f0d9ede/held-model/pip-specimen.glb), [generator](evidence/reviewed-f0d9ede/held-model/build-pip.mjs) and [capture report](evidence/reviewed-f0d9ede/held-model/capture-report.json) are archived for inspection. They retain the defects and are not the revised model. The revised captures use the same cameras and poses. The provisional framing decision covers only the original five.

| Accepted use | Original accepted for framing | December 11 correction |
|---|---|---|
| Grounded Meadow entry, first terrace, coins, summit and nearby critter | [GEOM-MR-V01-arrival-A.png](evidence/reviewed-f0d9ede/GEOM-MR-V01-arrival-A.png) | [Arrival](evidence/GEOM-MR-V01-arrival-A.png) |
| Landscape composition | [GEOM-MR-V01-landscape-A.png](evidence/reviewed-f0d9ede/GEOM-MR-V01-landscape-A.png) | [Landscape](evidence/GEOM-MR-V01-landscape-A.png) |
| Timber launch edge on MP03, Z=11 | [GEOM-MR-V06-launch-A.png](evidence/reviewed-f0d9ede/GEOM-MR-V06-launch-A.png) | [Launch](evidence/GEOM-MR-V06-launch-A.png) |
| Posed MP04 landing, Z=7.4 | [GEOM-MR-V06-landing-A.png](evidence/reviewed-f0d9ede/GEOM-MR-V06-landing-A.png) | [Landing](evidence/GEOM-MR-V06-landing-A.png) |
| Brake markings, Z=4.8 | [GEOM-MR-V06-brake-A.png](evidence/reviewed-f0d9ede/GEOM-MR-V06-brake-A.png) | [Brake](evidence/GEOM-MR-V06-brake-A.png) |

[GEOM-MR-V01-portrait-A.png](evidence/GEOM-MR-V01-portrait-A.png) stays diagnostic. The center of `me1` projects to X=386.7 in a 390-wide view, cropping its body. [GEOM-MR-V06-miss-A.png](evidence/GEOM-MR-V06-miss-A.png) is a posed airborne instant at `(15.3, 3.3, 8.8)`. It supplies no landing evidence.

### Separate ART/MR-V08 catch-apron diagnostic

A 60 Hz fixture starts at `(16.3, 2.83, 11)` on MP03 and then uses simulation inputs. Both treatments produced the same 107 recorded states. A second replay through the game test fixture matched every recorded tick. Pip launches a long jump on tick 14, misses the right edge of MP04, first grounds on MP00B at tick 46 and stays supported through tick 106 with 8 health and no mastery. The final center is only 0.051 inside the right edge, with visible boot overhang. This demonstrates one recoverable miss from a fixture start. Human traversal and visual acceptance remain open.

[Run-up · 13](evidence/ART-MR-V08-apron-t13-A.png) · [Airborne · 24](evidence/ART-MR-V08-apron-t24-A.png) · [Descent · 41](evidence/ART-MR-V08-apron-t41-A.png) · [First contact · 46](evidence/ART-MR-V08-apron-t46-A.png) · [At rest · 106](evidence/ART-MR-V08-apron-t106-A.png) · [Inputs, states and cameras](evidence/specimen-report.json)

## Geometry, camera and verification

- All 21 ordered Meadow solids match the MR-KF02 projected study and archived schedule. The [study input](evidence/MR-KF02-solids.csv) is a byte-preserved copy of `data/solids.csv` from the proposed, unaccepted MR-KF02 package. Its SHA-256 is `1656d8800f49315dcc34132f0537464f09ae6d1e21df6d5aeb9c1b52546fe235`, matching the package's `SHA256SUMS`. MP00 meets M00 at X=12. MP03 and MP04 share X=13.8–16.8 and Y=1.90–2.25. Their Z ranges are 9.90–12.90 and 2.90–7.90, leaving a 2.00 gap. MP00B covers X=13.2–17.5 and Z=0–4 with its top at Y=0.
- Grounded arrival uses `(0, 0.58, 18)`, yaw 0, rest pitch 0.32 rad, 52° vertical FOV and distance 5.7. The unclipped desktop and portrait eye is `(0, 2.793029, 23.410642)`. The Timber launch eye is `(15.3, 5.043029, 16.410642)`. The gold ring above Pip at arrival belongs to the reds reward. The summit crest is visible and the mastery reward and return portal are hidden.
- Headless Chrome 156.0.8078.4, Three.js 0.187.0 and ANGLE SwiftShader produced 31 matched A/B pairs, four grayscale derivatives and ten apron images. Both profiles logged zero console or page errors. Desktop used antialiasing, 2048 shadows and DPR 1. The emulated coarse-pointer profile used 1024 shadows, antialiasing off and DPR 2 capped at 1.35. Portrait and landscape drawing buffers measured 526 × 1139 and 1139 × 526.
- [Capture](../../../../scripts/art02-specimen.mjs) and [isolated mount](../../../../src/specimen/art02-mount.ts) produced the [report](evidence/specimen-report.json). The [mesh checks](../../../../scripts/art02-mesh.mjs) and [geometry audit](../../../../scripts/art02-audit.mjs) produced [audit.json](evidence/audit.json). Negative checks rejected the original mesh, one reversed face, a detached tail and a broken band seam.
- To recheck the historical evidence without replacing `audit.json`, run `node --experimental-strip-types --import ./scripts/game-test-register.mjs scripts/art02-audit.mjs --check`. The audit requires the capture base to be an ancestor, checks the five gameplay modules against that base and the working tree, and verifies the recorded generator, mount and export hashes. It does not establish equivalence of every transitive runtime dependency or independently establish the corrected PNG bytes at capture. A descendant commit does not turn these images into captures from its SHA.
- The local build, typecheck, focused lint and preproduction asset check passed. All 139 game tests passed, including the 37 focused geometry, Meadow, camera and collision tests. The production hero remains `not_authored_yet`.
- On Windows, desktop and mobile app smoke checks passed in development and built preview using the local workspace path. The first mobile preview image showed the title over a plain background at one second. The 4.5-second recheck showed Skykeep with a clean console. These checks and the six HUD images cover the procedural game shell. Stage 6 graybox review and the full milestone gates are separate.
- Direct verification included a second read of the OBJ faces and raw GLB accessors against the v0.3 head and torso centers, plus a byte comparison of the five archived originals. An independent reviewer was unavailable due to a usage limit.

## D8 remains open · M2 remains incomplete

The owner signed the [Stage 6 freeze](https://github.com/henryperkins/starstep/blob/c65aa283998f443937c61a754c0e6b4c2b61e35b/docs/verification/m2-graybox-freeze.md#stage-7-handoff) with recorded waivers. **Recapture Meadow on the signed runtime `61adf95`** using the accepted ART-01 reference. Record the asset hash, camera, viewport and quality profile. The owner must explicitly accept the resulting reference by filename to close D8. The five provisional framing decisions grant no production or milestone approval.
