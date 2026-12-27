# Skykeep Build 1 · Final artistic polish

**Historical pass.** Henry subsequently [accepted Build 1](2026-12-25-skykeep-castle-build-1.md#accepted-checkpoint--26-december-2026) on 26 December 2026 and authorized Build 2A visual preproduction. The [design](../specs/2026-12-24-skykeep-castle-design.md#limits), [Build 1 checkpoint](2026-12-25-skykeep-castle-build-1.md) and [first illustrated pass](2026-12-26-skykeep-visual-pass.md) retain the decisions and earlier results. This record covers the second visual pass only.

**Tested game** `28a5404424853e3ec560bac3fd956ea3003affde`. Henry chose to remove only the later skyline experiment. Local revert `49846b2a052a704929aa159b71566f58de55ae1b` has the identical Git tree `3c23693ae0453913ba24edb56e9bde28602b60c2`. Builds 2 and 3 remain out of scope. No release certification, merge into main, push or deployment took place.

## Visual decisions

- **Silhouette and first view.** The six paintings and live title showed a much taller centre than the first pass. Henry chose F from four desktop studies with the taller roof. At 1280 × 800 the 55.8° lens leaves 15.84% below Pip, who grew from 67 to 81 pixels. The castle spans 44.89% of the frame from tip to foundations, up from 33.52%. The painting reaches about 59%. The playable walls still extend farther apart. Henry approved a decorative tip of 26.24, the 78.75° short-phone fit and separate victory framing. The eave stays at 15.15 and landing at 16.5.
- **Buildings and landscape.** A carved cornice and round eight-window arcade join the flared teal spire to the square landing. Shingled pinnacles, lined banners, stone reveals, timber straps and vaults give the other faces depth. Inlaid wind roses, a winged letter, coping, drains and chevrons mark real edges and routes. The flower beds, reflected light, distant ridges and softer banks of cloud frame an open court.
- **Visibility and restoration.** A hidden roof’s shadow proxy used to remain over the landing. The castle depth pass now clips it with its roof. Shared camera collision and cover rules stay intact. The Ring Isles ornament sits closer to the glass. The diadem and earned sockets read separately. The sixteen stars clear the new roof in victory. Henry chose B to keep the wings apart after Continue and on reload. The 2.65-second reveal and reduced-motion timing remain intact.

The 79 pieces include the original 17 in order and both temporary closures at support indices 77 and 78. The enlarged recovery paths, deeper wall 30, barrier 94 and collision fix remain intact. No changes to campaign logic, movement, bindings, dialogue, Save V2, Pip or other courses. The yard and belfry stay open and plain. Both entrances stay closed.

## Subsequent development

On 26 December Henry approved a 1,000,000-byte allowance for Skykeep opening artwork, including additional downloads. That pass used a 3 MB compressed startup budget, 4 MB per uncached course and returns under 150 ms. See the [current limits](../specs/2026-12-24-skykeep-castle-design.md#limits) for subsequent work. The measurements below describe the tested polish build.

## Measured cost

The matched desktop arrival with four courtyard actors and the landing effect went from **131 calls / 185,704 triangles** to **131 / 185,635**, within the 132 / 189,750 targets. The settled view used 130 / 185,579. The castle used 9,904 triangles in one colour batch plus 570 for shadows. The lawn went from 5,184 to 3,120 without reducing the boundary samples. One generated 512 × 256 map costs about 0.67 MiB with RGBA8 mipmaps and adds no download. Landscape 844 × 390 used 133 / 188,470 and 53 textures, up from 52 and above the general guidance of 40.

Foreground Chrome 159.0.8154.113 on Windows, idle GTX 1070, Balanced, Smart Follow, normal motion, 1280 × 800 at DPR 1. Both clean, remote-free production candidates used illustrated scenery and the normal characters, wind, lighting and story. Each method used a fresh profile with Meadow summit saved and a second visit in that profile. Keyboard and menu inputs took Pip around the fountain and through Meadow. The portal path climbed to the summit.

| Displayed return | Previous `763ce68` | Kept `28a5404` | Removed `0503010` |
| --- | ---: | ---: | ---: |
| Pause, first | 124.453 ms | 116.593 ms | **216.647 ms** |
| Pause, warm | 89.344 ms | 133.300 ms | 133.284 ms |
| Portal, first | 124.035 ms | **149.992 ms** | 133.346 ms |
| Portal, warm | 122.435 ms | 116.595 ms | **166.669 ms** |

These are adjacent Chrome compositor presentations, from the final displayed Meadow frame to the first playable rendered court frame. They include tracing overhead and exclude physical panel and input latency. All four kept samples were below 150 ms. **The first portal had only 0.008 ms to spare.** A single result per cell cannot establish repeatable headroom.

Reusing cloud and valley buffers reduced median script time in a separate scratch comparison (40.6 to 31.3 ms, eight samples each). The production experiment `0503010a1ed3031d975b7638616bec7f365cde10` then missed two displayed returns. Work stopped and Henry chose the revert. The two runs do not isolate the cause of the variation.

Each build measured **16.8 ms p95** on each of four courtyard walks and two yard runs, within 20 ms. First descent still hitches. The earlier peak was about 318 ms. The kept sessions had gaps of 349.9 and 250.0 ms, then 333.4 and 366.7 ms, before horizontal movement. The removed sessions peaked at 483.3 and 416.7 ms. Warm routes and yard runs had no gaps over 50 ms. A separate profile saw 29 new shader programs and 131.2 ms in program status queries in a 328 ms task. A later 266.7 ms gap had no comparable task. Attribution remains partial.

| Local output | Full build digest |
| --- | --- |
| Timed `28a5404` | `f44f9cc94fd2e30f57c2e3ef2b9fccce97e2e0f771deb63ca617a7b7525428aa` |
| Removed `0503010` | `95fdd20760db9432f2ee2665f08ae75fbe3ea8751cd0be06d7323144294af16c` |
| Play copy of `28a5404` | `654ae65fe774211d94a5264211a98b24e83311192200f63185872d8d4cb2c397` |

The experiment replaced the output, so local play required rebuilding the same tested revision. The complete output, which includes dated Nitro metadata, has a different digest. The three loaded entry scripts matched the pause and portal sessions of the kept build by SHA-256. The production Pip bytes, five courses, 16 objective IDs and Save V2 identity matched. The timing table describes the original measured outputs.

## Verification and review

- Ran Quick during iteration. Standard ran once on `c445d5e`. Lint, types, build, technical asset checks, 59 library tests, 479 scripts and 3 asset tests passed. Game passed 1,038 of 1,039. The high flag exposed a bird-height failure. A concurrent capture held the Vite lock and blocked smoke. In `9703fb8` the castle birds moved up four units. All 12 effects tests, Quick (82) and paired development and production desktop/mobile smoke passed after correction. Quick for the final star arrangement passed 98 targeted tests, lint and types. No second Standard or release certification.
- In both modes 306 starts over 35,442 frames showed no sampled occlusion, clip or damage. W+A moved left and W+D right while advancing. Manual takeover, touch jump, rotation and reload worked. The two-line hint cleared the boots by 14.2 CSS pixels at 320 × 568. All six covers cleared independently. Seven lawn seams stayed aligned through loading and return. Five return visits in each of Chrome, Firefox and WebKit showed stable warmed resource counts.
- Two focused checks covered 65 reveal samples across 11 aspects and five views after Continue. Nine browser cases covered the illustrated and fallback stars, rotation, reduced motion, saved counts, the victory interface and return. The closest Skip clearance was 19.43 px. The normal landscape view left 9.14 px after Continue. In reduced-motion portrait the victory card shows all sixteen, then the ordinary 52° camera looks below them.
- The local review folder `Skykeep-Build1-Art-2026-12-26` contains a 55-view comparison gallery, 19-page illustrated PDF and `Measurements.json` with frame pairs and capture provenance. The earlier package remains separate. Desktop play has its own save. Private Wi-Fi play shows a save warning and offers **Play this session**. The LAN test used a touch viewport on the PC.

## Henry’s playtest

1. Check both cameras at Start, the western roof, coin, path fork and gates. Turn inward from wall 29. Look for residual shadows on the great and west roofs.
2. Visit the belfry and east walk. Return under arch 33. Prior samples found cuts up to 3.53 units there and 2.2 at the gatehouse, a 1.76-unit portrait close-up under the belfry and heart loss after extra south-edge jumps or dives.
3. Compare first and warm pause and portal returns. Check the first descent separately. On the phone, rotate, check hints and repeat the same path and preset after warm-up. **Physical phone p95 ≤40 ms and absence of repeatable slowdown remain unverified.**
4. On a save-capable connection, check the diadem, stars, crest rows, Continue and reload. This was the playtest checklist before Henry’s decision.
