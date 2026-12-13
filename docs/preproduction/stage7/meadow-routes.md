# Meadow Rise route review

**December 12, 2026 · ART/MR-V04, V08, V01 and V07 · Capture record**

**Subsequent owner decision, December 12.** The [owner accepted](owner-decisions.md#meadow-rise-presentation) the M05 omissions, M03 footing check in place, 0.58 post and stamped gold. Toon A stays provisional. See the [conditional D8 decision](owner-decisions.md#conditional-d8-acceptance) and [approved inventory](README.md) for the later decisions. The recommendations and measurements below describe the original study.

Keep the two trees west of the hedge out of the candidate. Shorten the post to 0.58 units and try the stamped gold face. The post clears the view. The stamp gives the coin a distinct edge and center. The most important physical check is the camera on a missed Timber Trail jump.

Open `Meadow-Routes.pdf` for the eight-page brief, `Review.html` for matched original frames and `Motion.mp4` for the routes in motion. The separate `Meadow-Routes.html` is self-contained and uses WebP viewing copies. The archive contains the original PNGs, the film sources and the measurements.

## 1. Hedge and summit

**Look west at tick 1298, then back from the sand at tick 1570.** Both bases fit in all three views at those moments. The wall behind the trunks can make them look rooted on the return. From the hedge, open sky shows under them.

| Trunk  | Center X, Z | Support edge X | Measured footing                                                                                |
| ------ | ----------- | -------------- | ----------------------------------------------------------------------------------------------- |
| Narrow | 7.20, −8    | 8.70 on M05    | Center 1.50 units west. Nearest vertex still 1.325 units clear of support.                      |
| Low    | 7.40, −14   | 8.70 on M05    | Center 1.30 units west. Nearest vertex still 1.146 units clear of support.                      |
| Tiered | −6, −19     | −6 on M03      | Center on the edge. The base extends 0.112 units past support and 0.040 beyond the visible cap. |

The original study already held the first two trees out. The comparison reinstates those shapes on their recorded anchors only for the `trees` view. The seven base vertices come from the rendered meshes. All 45 paired views give identical landing grids. No trees moved and no collision or support was added.

The outbound route crosses M04, M05 and M06, earns Behind the Hedge at 1463 and returns to M00 at 1795. Both earned crests survive reload. The separate west turn uses the same approach through tick 1254. For the summit, inspect desktop 651 and portrait 672. At 709 Pip’s cap overlaps the trunk. The summit tree stays in place pending its own footing review.

## 2. Timber Trail

**The crossing and the missed-jump catch both work. The catch needs a readability check.** Use the upper and lower panels in the film, then compare the signed graybox with approved Pip on the same route. The first 585 input ticks match exactly. The jump chord and subsequent key holds differ deliberately.

| Tick               | Long jump                                                              | Normal jump tap                                          |
| ------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------- |
| 420, 466, 508, 566 | Grass approach, first step, second step, launch deck                   | Same input prefix                                        |
| 585                | Last grounded step on MP03 at Z 11.002                                 | Same pose, camera, lighting, marker and controls         |
| 586                | Forward, Shift and jump, then continue forward with jump               | Forward and jump for one tick, then release both         |
| 596                | Above the two-unit gap, MP04 visible                                   | Falling short, lower apron hidden behind MP03            |
| 604                | Grounded at (16.001, 2.83, 7.147) and qualified                        | Still airborne                                           |
| 606, 609           | Crest awarded, then Continue                                           | No crest. Eye distance reaches 6.65 at 609.              |
| 612, 613           | Braking                                                                | Camera moves under the deck. Pip’s feet leave the frame. |
| 614                | Braking on the far deck                                                | Caught on MP00 at (15.954, 0.58, 8.221), full health     |
| 629                | Stopped at Z 5.055, 1.835 units of clearance including the 0.32 radius | Stopped safely on the grass, no mastery credit           |

The 0.12-deep stripe is centered at Z 9.84, 0.06 past the launch edge at 9.90. The receiving deck begins at 7.90. All three stayed fixed. At MP04 contact, approved Pip covers 13 of 77 landing samples and the graybox covers 11. With the HUD, 60 samples remain clear in desktop and landscape, 53 in portrait. The safe lower landing also has clear samples at contact in all three views.

**Review ticks 609–614 on a phone.** The camera closes from 6.65 units at 609 to 1.47 at 612. The landing marker contributes zero visible pixels outside the HUD on ticks 591–600 of the successful jump and 596–612 of the miss. That is about 167 and 283 ms at 60 Hz. Both presentations have exactly the same fully hidden intervals. At 613 much less of the marker returns with approved Pip.

| Marker pixels outside HUD rectangles | Graybox at 613 | Toon A at 613 | Graybox at 614 | Toon A at 614 |
| ------------------------------------ | -------------: | ------------: | -------------: | ------------: |
| Desktop                              |          5,659 |           784 |         68,387 |        62,708 |
| Portrait                             |          5,240 |           848 |         48,277 |        44,188 |
| Landscape                            |          1,322 |           185 |          4,422 |         3,711 |

These counts compare changed drawing-buffer pixels within each viewport. The study briefly hides only the disc for a diagnostic render and checks the restored RGB values. At 614 the emulated portrait keyboard hint crosses Pip. Only 7 of 12 otherwise clear grass samples stay outside the HUD there. Physical touch prompts and noticeability need a real phone. The signed GEOM checks cover camera and sightline rules. A projected landing anchor can pass those checks while the deck hides the disc. No freeze value was reopened.

## 3. Post and gold pickups

**Use the rest pose at tick 305.** Compare original against short to judge height. Compare short against short plus rim to judge the gold material. The original control matches the prior arrival byte for byte at touchdown and rest, including HUD companions, across all three profiles.

| Treatment                | Post height | Rays reaching coin 1 past Pip and post | Blocked by post | Blocked by pom |
| ------------------------ | ----------: | -------------------------------------: | --------------: | -------------: |
| Original flat gold       |        0.96 |                      352 of 486, 72.4% |             115 |             19 |
| Short post, flat gold    |        0.58 |                      467 of 486, 96.1% |               0 |             19 |
| Short post, stamped gold |        0.58 |                      467 of 486, 96.1% |               0 |             19 |

Only the decorative post pieces scale vertically about their base. The stamped variant applies the archived Meadow gold face and toon material to ordinary coins. Red coins, anchors, sizes, triggers, reward logic and the ring stay fixed. The desktop middle 90% of sampled first-coin brightness spans 91–205 for the stamp and 187–187 for flat gold. Player recognition still needs an observation on the device.

The short post helps on 40 of 44 ticks from 275 to 318. At 318 Pip alone covers 483 of 485 rays. At rest the reward ring crosses 237 of 478 rays to the second coin in every treatment. Both pickups occur at ticks 319 and 347. Keep the remaining overlaps visible in the review.

## How to check the evidence

- `reports/frames.csv` indexes all 303 views with and without the HUD. `runs/` contains inputs, player and save state, actual camera, lights, HUD bounds, projections and individual sample grids. The 11 × 7 landing grid tests opaque surfaces and HUD rectangles. Coin grids use 25 × 25 rays and count only those that hit the coin.
- `reports/landing-marker.csv` covers every tick from the last grounded step through contact. `reports/coin-samples.csv` separates the two heights from 275 through 346. `reports/replay-checks.csv` records all 18 runs. `reports/verification.json` summarizes them.
- The six input-only replays start with an empty save. All 16,611 browser states match the independent signed browser replay. Extra Node comparisons differ only in computed patrol values and player yaw, by at most 1.78 × 10⁻¹⁵. Supports, rewards, saved progress and reloads match. All 8,055 checked near planes clear the signed solids.
- The frozen revision is `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`. The tools build on `c65aa28`. The reference index for `91dd8e9` covers 539 tracked files, including 247 preproduction files and 40 boards. The accepted static Pip GLB, Orchard critter, Meadow paint, sky, gold face and signed game inputs have separate hashes in `manifest.json`. The artwork follows the chase-camera guide, the craft register, the art contract and the signed layout.
- Desktop uses 1920 × 1080. Phone views use 390 × 844 and 844 × 390 with the signed 1.35 drawing ratio. Raw phone buffers are 526 × 1139 and 1139 × 526. HUD captures use CSS pixels. These are software WebGL observations from keyboard replays with emulated touch layouts. Pip follows the signed body transform without a production rig.
- `checks/geometry/` keeps the 13 GEOM sightlines at two sizes, the HUD checks and the crest checks separate from ART. The freeze matched four courses and 14 legal replays. All 29 focused tests passed. No signed course or runtime asset changed.

## Decisions at the time of the study

| Owner or test | Evidence and next action                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Meadow art    | Review both M05 omissions, the M03 footing, the post height and the ordinary gold treatment independently. Use pages 2, 3 and 7.                                                                                                                                                                                                                                                                                                                                                                                                      |
| Physical play | Repeat the miss on the phone in both orientations. Check the lip, disc, camera, hint and ability to recover. Keep any proposed freeze change separate. Use pages 4–6.                                                                                                                                                                                                                                                                                                                                                                 |
| ART-02        | Run the existing paired device kit cold and warm on the reference desktop and the same phone in both orientations. Record hardware, browser, GPU, DPR, quality, repeats, variation, p50/p95/p99, sustained rate and transfer, including cache conditions. Check p95 at 20 ms desktop and 40 ms phone, sustained 30 fps or better, 3,000 kB startup and 4,000 kB per uncached course. Resolve the open surface, sealed arch and contact checks in the material packet. Record settings, reasons and exceptions. A remains provisional. |
| D8            | Once the art and material choices are recorded, capture the selected candidate separately. Record the exact accepted filename, digest, revision, owner and date. This study grants no reference approval.                                                                                                                                                                                                                                                                                                                             |
| Asset release | Review the separate 57-row register and five coverage proposals. The first batch needs its own authorization. Production models, rigging, clips, integration, Stage 8 and release remain outside this work.                                                                                                                                                                                                                                                                                                                           |
