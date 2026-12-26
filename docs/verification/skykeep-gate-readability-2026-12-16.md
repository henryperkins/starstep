# Skykeep gate readability · 16 December 2026

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

[Play the candidate](../../artifacts/game-qa/m2/gates-balanced/STARSTEP-Skykeep.html) · [Compare both openings](../../artifacts/game-qa/m2/gates-balanced/Review.html) · [Play the baseline](../../artifacts/game-qa/m2/gates-balanced/Baseline.html) · [Measurements](../../artifacts/game-qa/m2/gates-balanced/comparison.json) · [Identities](../../artifacts/game-qa/m2/gates-balanced/identities.json)

**Local candidate for visual review.** The change makes the joints in the piers and the arch stones easier to pick out under provisional toon A. The pale ledge and deeper base give the sign a clearer footing. The improvement is subtle at play distance. Contrast at many boundaries with other surfaces decreased. Start with Ring Isles in portrait, then check Ember Stair in grayscale with the right pier in shadow. Use **1** and **2** in the viewer to switch at the same scale, or **0** to see both.

## Scope and identity

Only `addArch()` in `src/game/art/skykeep.ts` changes the game. The existing vertex colors use `#fffff8` for pale faces, `#e6dac8` for alternating stones and `#b39b87` for the base. The recessed backing retains `#88775e`. Existing cuts and side faces with absolute local normal Z at or below 0.99 receive half the linear RGB. This uses the existing color array once during construction. The [patch](../../artifacts/game-qa/m2/gates-balanced/candidate.patch) also updates the one reviewed LF digest in `scripts/stage7-assets/playable-art.json`. All other 81 playable inputs match.

The leaf, ring and stairs stayed distinct in the checked front views. Neither the tablet paint nor its state logic needed a change. The backing itself contributed zero exposed pixels in the measured touch layouts and only 30–63 in the desktop views. The visible depth cue comes from the stonework around the tablet. K01 remains sealed. The outer coping, enamel, shared limestone, fountain, grass, Pip, lighting, atmosphere, camera, input and physics retain their original implementation.

Baseline and candidate were built separately from `18e7fbcafab770881ef0a01c412f3efc6b091990`. The candidate includes an uncommitted two-file patch, SHA-256 `7a57f43706b9ab467c37fe16ffd1393e8f910b058b8edbb9e2872d114796903b`. This note is outside the executable. The Windows checkouts used Node 22.24.0, Three 0.187.0, Chromium 156.0.8078.4 and the M2 craft study. Source digests use the checkout bytes. The art pin normalizes line endings.

| SHA-256 | Baseline | Candidate |
| --- | --- | --- |
| `skykeep.ts`, LF | `d73e32008c5c5b9fe0d409e590d79351555f598ad50441370c9998582f043b4b` | `341a9de9e1dd8374a182d023c114c04ce5909208fabc2e25e9279aeb321c5371` |
| QA sources | `a76b1ba5ae855dbf16cee82fb9c9588f3704bd1b8e74a66c5c84ff56005b7009` | `dcf0335f16d99b12b4bc072ebad888a0d7afdf1755ad58e6c1bb7250c8cd223f` |
| Verified served inputs | `8a40d99f0dac9ff6b5715537ea303bfe9917d0a07b65bb5a869ec920172139a5` | `8d663c2ac723c1a550d0122f75d8a294dd7bc3cec068dba9ae406aabda2e99c9` |
| Production output | `77452ad9889a05c799f64bdc7a167386c86c11cb429dfd3e91f1e01e4d926e7f` | `52334847bd1179b15418692c010074577c943110d5a8022f99321351b9389967` |
| Portable HTML | `35dfa1c478812c84e5119a2d8d7a2fea0bb52ced555852f4718bcc3e29149f86` | `fd77ecc3f8a0f70206cce22aee1865adabf29ee65aaf3d1b0eaaaef619d9589a` |

The [earlier report](m2-graphics-art02-2026-12-16.md) describes a different executable based on `b32ca4b` plus working changes. Its served input digest matches this baseline. Its production and portable digests differ. The earlier local archive verified against all 3,663 entries, 4,463,033,300 bytes. Selected signed A/B and illustrated images and motion frames were inspected. The original material trials were not repeated. The first new palette trial (`0bdc2b3c…` served) reduced within-stone contrast in every measured view and was discarded.

## Matched views

The Git-ignored packet lives in `artifacts/game-qa/m2/gates-balanced/`. Each build has 54 full-HUD poses in both color and grayscale. These include the three gates at zero through three crests plus close and rear checks at 1280 × 800, 390 × 844 and 844 × 390. The scripted gate poses hold animation at 0.6 seconds. Smart Follow, 52° field of view, DPR 1, study Pip and requested and effective Balanced were fixed. The two narrow layouts use touch overlays on desktop Chromium. The gates unlock in the order `100 → 110 → 110 → 111`. Meadow is always available.

SwiftShader provided the stills. At zero and three crests, temporary low and high vertex colors identified pixels affected by the arch and backing arrays. Both builds produced identical masks and restored their original RGB exactly. Zero pixels outside those masks changed in the 18 measured pairs, checked separately on canvas, color screenshots and grayscale screenshots. Geometry, UVs, normals, transforms, material properties and decoded map hashes matched on the ten inspected objects. The 512 × 512 limestone also on BasinStone had RGBA digest `bc4ba58d9a03a644861927259e96fe32d0d0af018e77d1acd173361be9231f59`. The five reachable 512 × 640 tablet paints matched. Both used the eight-step ramp `62, 62, 108, 148, 196, 228, 255, 255`, 4× filtering and 1024 shadows.

The measurement uses absolute horizontal and vertical differences of encoded RGB luma (0.2126 R + 0.7152 G + 0.0722 B). The sample centers on the approached gate within 0.45 viewport heights on each side of screen center. It measures local detail. It cannot establish player comprehension, text accessibility or a uniform gain against the wall.

| Measurement | Higher in candidate | Relative change per view |
| --- | ---: | ---: |
| Mean difference within the stone mask | 18/18 | +6.6% to +41.9% |
| Mean including edges to neighbors | 18/18 | +1.7% to +10.8% |
| 5th–95th percentile luma span | 18/18 | +11.4% to +33.2% |
| Mean at the boundary with any other surface | 2/18 | −14.3% to +3.5% |

The boundary includes trim, the sign and grass. The untouched coping forms part of the outer silhouette. The two increases were desktop Ember. No broad silhouette improvement is claimed.

**Motion.** Accelerated Chromium on a GTX 1070 captured 17 matched approach pairs using the game renderer, HUD and recorded simulation inputs. Each silent clip covers 61 frames at 30 fps. The ordinary approaches use the Smart Follow campaign with a simulated pad on desktop and touch controls in the narrow layouts. Available approaches have zero, four and six earned crests respectively. Locked runs use an empty save with the corresponding movement inputs. The portrait Ring campaign turn crops the sign on both builds. Two supplementary pairs turn earlier by movement input alone. The viewer applies grayscale to movies on request.

All 34 saved recordings passed `npm run replay:check -- <recording-path>`. Camera and projection matrices, HUD, input recording, simulation digests, support, hero visibility, gate states and draw counts matched across the 1,037 paired frames. All approaches reached their expected lock or entry cue. The clips are scripted observations. Physical phone, controller and uncoached play evidence remain open.

## Resource and execution checks

| Measure | Baseline | Candidate |
| --- | ---: | ---: |
| Meshes / geometries / materials / textures in the kit | 94 / 68 / 56 / 39 | 94 / 68 / 56 / 39 |
| Geometry bytes | 5,597,020 | 5,597,020 |
| Estimated texture bytes including mip levels | 54,373,640 | 54,373,640 |
| Portable bytes | 2,839,222 | 2,839,293 |
| Two Brotli JavaScript bodies, bytes | 364,718 | 364,885 |
| Startup received, six runs per build, bytes | 1,168,994–1,169,004 | 1,169,158–1,169,167 |
| Traversal frame interval p95 in each two-run set | 16.8 ms | 16.8 ms |

No new resource or request was added. The two scripts together grew 71 raw bytes and 167 compressed bytes. All nine other static startup files matched. Generated HTML compression and external transfers varied. The texture estimate covers the captured kit only, excluding driver overhead and other GPU allocations.

The local production probe simulated 10 Mbps and 100 ms latency. Each set paired an instrumented and an uninstrumented run. The initial baseline reached the grounded hub in 3,013 / 1,997 ms and the candidate in 4,188 / 2,807 ms. The subsequent baseline, candidate, candidate, baseline sets reached it in 2,871 / 2,020, 2,648 / 2,046, 2,691 / 2,301 and 2,702 / 1,994 ms respectively. The slowest initial candidate cold Meadow entry and return took 1,079 and 1,010 ms. The small samples do not isolate a startup cost or establish performance qualification.

- **Passed locally.** Both builds, candidate typecheck, scoped ESLint, course validation, unchanged four-course graybox and 14 replay definitions, asset checks and basin pack check. Candidate `npm test` passed 986 tests (590 + 59 + 337) with zero skips. The game and material subsets overlap this total.
- **Browser checks.** Candidate development 47/47 and built 40/40 passed the UI case register with matching source and output digests. The rendered desktop and mobile smoke checks had no page or console errors, horizontal overflow, brand warnings or baseline divergence. The Windows adapter resolves the screenshot and brand roots and waits for illustrated Pip and fonts. The two portable browser checks in Chromium and Windows WebKit covered entry, return, earning a crest, reload, Continue, touch jump and rotation. Fresh forward key checks in Chromium ended left with A and right with D.
- **Gameplay and lifecycle.** Six matching routes across both builds and all three illustrated, graybox and forced fallback paths, including the 6,508-tick campaign. The candidate passed 28 return views covering pending and saved progress, denial, retry and reload. The installation check covered 20 transitions, five remounts and three damaged-asset cases. The view export recorded 20 views and 15 solids.
- **Review page.** Chromium decoded 216 distinct images and sought to three points in each of 34 clips. Layout checks covered 1280 × 800, 390 × 844, 844 × 390 and 320 × 568. The viewer is separate from both games.
- **Limits and retries.** A development-server lock and missing preview metadata in a copied checkout blocked initial launches. A separate matching development checkout and the original compiled checkout resolved them. The builds warned about chunk size and module directives. Database migration skipped with no configured database. The earlier report retains its initial extension-setting failures, earlier repository-wide lint finding, 18 accelerated image failures, cold stalls and profile identity discrepancy. Only scoped lint ran here. No image tolerance or historical pin changed.

This study stays within the [limited Skykeep authorization](../preproduction/stage7/owner-decisions.md) and leaves the [ART-02 protocol](../preproduction/stage7/art-02-review.md) intact. Material selection, D8, physical performance, owner visual acceptance and general production batches remain open.
