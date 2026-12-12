# Moss critter and Meadow Rise

[Field guide](Moss.pdf) · [Critter](MossCritter.glb) · [Critter with foliage](Orchard.glb) · [Capture log](report.json) · [glTF validation](gltf-validation.json)

**December 12, 2026 · For review.** The [accepted Pip](../pip-craft/README.md), [Meadow materials](../meadow-pass/README.md) and toon treatment A carry forward. The study runs in a detached copy of the game renderer. No changes to the playable game, collision, AI, pickups, camera rules or previous approvals.

## Art direction

The [contract](../../STARSTEP-Art-Production-Contract-v0.4.md) governs this pass. The [foliage board](../../asset-craft-sheets/boards/03-foliage-and-critter.svg) and [proposed craft register](../../asset-craft-sheets/data/asset-craft-register.proposed.csv) guided the silhouettes and size checks. The [prop studies](../../visual-bible-v0.3/boards/prop-sculpture.jpg) informed the carved branch masses. All meshes and paint are original. The distant ridges and cloud banks live on the existing sky sphere.

| Subject | Construction | Review |
|---|---|---|
| `actor.moss-critter` | 864 triangles, 484 vertices, one material, two alternating stride targets. The bib and seed-shaped markings wrap the body. Both eyes have curved inlays. | Page 1 compares the procedural actor and revised GLB from the same 24 angles in the interactive version. The large portrait has its own camera. |
| Trees 01–03 | 356 triangles each. Tiered, narrow and low crowns use the same paint and tapered trunk. | Page 2 shows the three forms at the same scale. |
| Shrub and hedge | 112 and 168 triangles. Two and three uneven lobes, dark undersides. | Compare their outlines with the actor in grayscale. |
| Turf and sky | Painted sod and bank maps at 512² with a 2048 × 1024 sky panorama. | Pages 2–4 show the terrace edge, haze and shelf. The twenty grass and timber solids pass the inherited corner and bound checks. |

Both GLBs use a 512² atlas with embedded JPEG. The standalone actor is 117,848 bytes. The 167,320-byte group includes the same actor and all five foliage forms arranged on display parents. Use one copy of the actor. Both passed Khronos glTF Validator 2.0.0-dev.3.10 with zero errors or warnings. These are file sizes. Transfer, startup cost and device performance remain unmeasured.

The actor follows the original body-centered root. Neutral dimensions are 0.776 × 0.690 × 0.730. The soles reach −0.36 as proposed, 0.02 below the gameplay box. The game retains its 0.8 × 0.68 × 0.8 collision box, vertical bob, yaw, patrol, flattening and disappearance. The stride follows the existing bob. The static Pip reference shows heading and position without an authored character animation.

## Placement decisions for review

- The two trees at (7.2, 0.15, −8) and (7.4, 0.15, −14) have no ground under their trunk centers. The western edge of M05 is X = 8.7. Page 4 compares all ten decorations with the eight whose center points have support. **Hold these two trees out of the provisional composition** until placement review. No relocation or extra ground. The summit tree at (−6, 3.4, −19) is exactly on the M03 edge. Inspect its trunk footprint at freeze.
- On the recorded entry, the first critter spans X = 247–293 at 390 × 844 on tick 305. It fits in 179 of 375 stationary portrait samples, first clips at tick 351 and fully re-enters at 547. It fits throughout both wide views. These are projected mesh bounds. Other arrival times can give different results.
- In the half-speed clip, both inputs start at the title with a disposable empty save. The jump hits on tick 375, triggers a rebound with 8 health and hides the defeated actor on tick 422. The running route loses 2 health on tick 372. The critter stays alive. The landscape Timber Trail replay still qualifies on MP04 at tick 604 and stops with 1.83 units of deck remaining. The two hedge views use fixed poses.

## Comparison at tick 305

| Viewport | Previous calls | Study calls | Previous triangles | Study triangles |
|---|---:|---:|---:|---:|
| 1920 × 1080 | 98 | 46 | 30,162 | 36,644 |
| 390 × 844 | 68 | 39 | 28,214 | 34,516 |
| 844 × 390 | 104 | 46 | 30,264 | 36,644 |

The comparison includes instancing and the two held placements. The previous desktop and portrait images matched the earlier Meadow capture hashes. The previous landscape image differed on 49 pixels with the same camera and submission counts. The [capture log](report.json) records the source hashes, browser, Three version, 3,129 camera checks, frame counts, event traces and hashes for 99 PNGs, 112 motion frames and two GLBs. Each renderer reported zero remaining geometries and textures after disposal.

Software WebGL and emulated phone displays support visual review only. The [Stage 6 checks](../../../superpowers/specs/2026-12-10-m2-stage6-interface-graybox.md), physical device comparisons, geometry freeze, owner approval by filename for D8 and production import remain separate.

## Reproduce the review

From the repository root use Node 22, dependencies installed with `npm ci`, Playwright Chromium and FFmpeg with libx264 and drawtext. Set `STARSTEP_CHROMIUM` for a system browser or `MOSS_FONT` for another installed Open Sans Semibold path. Use a new capture folder.

```sh
study=docs/preproduction/specimens/moss-study
out="artifacts/game-qa/moss-$(date -u +%Y%m%dT%H%M%SZ)"
node "$study/capture.mjs" "$out" &&
  node "$study/film.mjs" "$out" &&
  node "$study/book.mjs" "$out"
```

The temporary capture server closes on exit. Open `Moss.html` for the offline turntable, value checks, entry controls and embedded replay. `Moss.pdf` uses stills at contact. `Encounters.mp4` plays one frame per three simulation ticks at half speed. Use `--quick` on the capture command alone for a smaller desktop proof. The film and book require the full capture.
