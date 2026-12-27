# Courier School · Garden Post

**Build 2 · Local artistic review · 26 December 2026**

Tested game `0b18449e1d75702dcdb9ec98ac5a620c8cc82b7f` on `skykeep-castle`. The comparison starts at the verified recovery game `e36d29f8736cd5b1bd95110a5ab9386fea6fb81a`. The 5,000,000-byte transfer allowance applies to the whole startup, including the terrain worker. The exported opening artwork has its own 1,000,000-byte allowance inside that total.

**Decision pending.** Henry cleared the earlier recovery issue. This pass is ready for his computer and phone comparison. Only the exterior is playable. Both hall doors stay closed. There is no Build 3 work, release certification or publication here.

## What changed in play

| Area | Treatment | Where to look |
|---|---|---|
| Light | Warmer key light and softer shadow edges in the court. Short contact lines and broader shade anchor the steps, stone joints, planted edges and sign. | Walk around the post, then look down behind the kick walls. |
| Garden | Illustrated bluebells, daisies, ivy, low shrubs and strings of leaves follow shaped, folded surfaces. Stems follow the coping. The planting and shadow layout share coordinates. | Pass the sign at both feet, then climb to see the edge of the beds. |
| Ninth stamp | The ordinary notice stays small. The last one opens a pair of gold wings and presents all nine impressions with stars and confetti in view. The board catches the light, the bell rings and the two pennants stay up. Reduced motion holds the final design still. | Face away from the bell on Dive or Ground pound. Compare with the high Climb finish. |
| Belfry | Recessed teal arches frame the bell. A brass edge, modeled lip and clapper, a raised letter and a crimson seal catch the light. Sun rays sit inside the two backing walls. | Look from the yard, the wall walk and the ferry. The landing and roof are unchanged. |
| Distance | A new illustrated wrap replaces the simple mountain silhouettes in the keep. Clouds, snow, dark woods and village roofs separate the planes. Mist hides the lower join. | Pan across the valley and the distant roofs from the top of the lattice. |
| Materials | More relief around the lettering and nine wells, inset shadow, edge highlights, beveled stone, grain, brass sprigs and fittings. The tops and touch cues stay clear. | Compare the blank and full post, the level changes in the lane and the mail ferry. |

The final post keeps the approved 0.24-unit lift and figures in motion. The base of the belfry retains its simple bands and gold chevrons. The ferry keeps the winged letter, plain teal hull, clear deck, 7.2 height, 3.2 horizontal amplitude and nine-second cycle. All sixteen campaign crests, the player model and animations, the motion and lesson rules, saved stamp mask, manual bell, sound cues and collision layout continue to use the existing game.

## How the pass converged

1. Replaced the distant silhouettes and added a garden sheet. Made the loading order favor the game script. Original image sources, prompts and export notes live with the project in `docs/preproduction/skykeep-garden`. No new music or dialogue was created.
2. Softened the light, built up the bell and painted trim, then compared the post and grounds from play height and above. Tightened the roots of the borders and the contact lines under stone. Kept the snow line stationary. The densest flowers stay at the feet of the sign to keep takeoff edges clear.
3. Gave the last stamp a visible reward wherever the player is facing. A separate first-use check caught a large pause painting the new notice. Investigating the GPU trace and trying simpler styles isolated the expensive decoration. The final award keeps the two wings, moving medals and spray, with simpler highlights, solid rims and scaled sparks.
4. Brought the script forward, overlapped shader linking with courtyard construction and painting, then scheduled ready texture uploads across spare frames. The title still waits for the courtyard. The late-art checks cover held, delayed and missing transfers.

## Parity with the approved pictures

The sign is the closest match. Nine gold faces, the walnut posts, the bluebells and brass trim read as a unit at the approach. The moving award and the new bell recess make graduation easy to recognize even when the camera misses the ceremony. The illustrated valley is the largest change above the walls.

The concept still has deeper shade in the aerial view, softer foliage from the side and a larger bell in a tighter composition. The game has a navigable shaft and a wider working yard. With the free camera held straight ahead, the parapet can briefly fill part of the frame on the return ferry ride. Some leaves show their thin edges from above, and the distant panorama repeats as the camera turns. It cannot supply full terrain parallax. The small stamp figures also demand a closer look on narrow phones. Adding more flat layers would do little for these differences and would narrow the remaining art allowance. The most useful next judgment is how the route feels on a physical phone.

## What was measured

Chrome 159.0.8154.113, NVIDIA GTX 1070, Balanced, 1280 × 800. Production checks used the revision above in an isolated checkout. Browser captures of the running development game use the same revision. The benchmark trials ran separately from the films. Browser contexts used disposable saves, including for Continue.

- Integrated measurement build `6deac88759b9cfce73e8e0d6890392f052250f5366307389b4efd31c69f13786`
- Client payload `4657e7eb595acad37ba4f4cebb15b3f4e813cbff935977773f0195f4d354075d`
- Standard passed lint, type checking, asset validation, production build and paired development and integrated browser smoke. Test totals were 485 scripts, 59 library, 1,122 game and three assets. Quick passed on the last change. Inspected desktop and mobile title captures for both targets.
- The local launcher checks the packaged assets by hash. The two already installed tracks are read locally. The game and films have no new music. Earlier review folders and the current browser origin are preserved.

### Startup

Each row is the 75th percentile of seven fresh runs. The button measures navigation to an enabled Start. Landing is the harness estimate of first grounded play, excluding the test driver's delay in pressing Start. The latter has a separate five-second goal.

| Profile · seconds | Before Start | Now Start | Before landing | Now landing | Press to landing now |
| --- | --- | --- | --- | --- | --- |
| Desktop local | 2.645 | 2.316 | 2.903 | 2.573 | 0.258 |
| Desktop 10 Mbps, 100 ms | 3.103 | 2.447 | 3.360 | 2.705 | 0.258 |
| Same network plus touch and 4× CPU slowdown | 11.336 | 12.028 | 12.538 | 13.244 | 1.089 |

The 3.103-second figure was the desktop network button time. In the new series, all seven runs enabled Start within three seconds, from 2.391 to 2.499 seconds. Including the input driver's delay, the network p75 through landing was 2.829 seconds.

All 21 runs recorded the three illustrated sheets at the art checkpoint. Four additional instrumented visits found the valley, plants and post on the first play render. Their Start observations ranged from 2.43 to 5.99 s on desktop. In the slow visit the script request alone took 4.03 s. These probes ran separately from the cold-load series.

**Phone risk.** The 4× CPU proxy missed both startup targets. A separate instrumented phone simulation received the last new illustration at 8.39 s and first saw Start enabled at 13.48 s. This gap points to further work outside the download. Profile the main thread on a physical phone before changing the art again. This is a desktop simulation. Physical startup, thermal behavior and the physical 40 ms frame p95 are unmeasured.

### Display and route timing

| Displayed frame time · ms | Press to view | Peak through first landing | Peak of first 61 gaps |
| --- | --- | --- | --- |
| start | 86.826 | 16.749 | 16.749 |
| continue | 90.030 | 16.730 | 17.416 |
| start-wait | 87.681 | 16.728 | 16.734 |
| continue-wait | 105.742 | 16.703 | 16.717 |
| start-390 | 110.060 | 16.699 | 16.735 |
| continue-360 | 109.697 | 33.302 | 33.302 |
| start-320 | 143.736 | 16.715 | 16.739 |
| continue-844 | 142.430 | 16.717 | 16.738 |

The first two trials activate Start or Continue as soon as it is available. The wait cases let the title settle first. The sizes in the other four names identify emulated phone layouts. All eight landed in the illustrated keep on support 0. No repeat of the previous 583 ms stall appeared in the traces. The largest displayed desktop gap through landing was 16.749 ms. The activation delay before the first game frame is recorded separately.

| Route · ms | Intervals | p50 | p95 | p99 | Peak |
| --- | --- | --- | --- | --- | --- |
| Lane + ferry | 2,265 | 16.7 | 16.8 | 16.8 | 16.9 |
| Belfry | 1,165 | 16.7 | 16.8 | 16.8 | 17.2 |
| Pause 1 · court | 275 | 16.7 | 16.8 | 16.9 | 50.1 |
| Pause 2 · court | 260 | 16.7 | 16.8 | 16.8 | 16.9 |
| Portal 1 · court | 274 | 16.7 | 16.8 | 16.9 | 49.9 |
| Portal 2 · court | 260 | 16.7 | 16.8 | 16.8 | 16.9 |
| Pause · yard | 446 | 16.7 | 16.8 | 16.8 | 16.9 |
| Portal · yard | 446 | 16.7 | 16.8 | 16.8 | 16.9 |

These are foreground animation callback intervals. The desktop limit is 20 ms p95. Both first Meadow trips had an isolated frame near 50 ms. All runs retained focus and eight hearts. The following returns use consecutive compositor presentations from the final Meadow frame to the first playable keep frame, each with a strict limit below 150 ms.

| Displayed return · ms | Recovery | Refined |
| --- | --- | --- |
| pause-first | 66.647 | 99.959 |
| pause-warm | 66.664 | 66.631 |
| portal-first | 99.968 | 83.199 |
| portal-warm | 66.580 | 83.311 |

### A first-use pause at graduation

An intermediate build at `97a7e73` could hold the picture at the first winged award even though p95 looked good. We tested progressively simpler versions of just the decoration. The final code change was limited to `src/components/game/skykeep-hud.css`. Measured intervals below are maxima in the 190-interval window around the event. The separate trace row uses display timestamps.

| Largest gap · ms | Initial winged notice | Finished notice |
| --- | --- | --- |
| Dive first | 349.9 | 16.9 |
| Climb, all nine | 16.9 | 16.9 |
| Dive repeat | 16.9 | 16.8 |
| Dive, separate traced display | 366.605 | 16.723 |

A separate fresh production Dive recorded 16.8 ms p95 and 17.2 ms maximum. The Dive checks in the table begin with seven stamps. Climb is the last of nine earned by input from an empty file. The trace, callback runs and film are separate observations.

**Other first-use checks.** A fresh browser started at eight stamps for Dive and, separately, Climb. Both reached 16.8 ms p95 and 16.9 ms peak. The Dive test also peaked at 16.9 ms in each combination of visible and headless Chrome with recording off and on. A separate check from a blank record earned all nine with a 16.9 ms maximum around Climb.

A High jump attempt entered the Lookout crest screen just after graduation, failing the play-only test condition. That driver also waited an extra frame on the crest screen. We excluded it from the play-only figures and repeated the two paths with an independent continuous sampler. Landing toward the edge earned the ninth stamp alone and peaked at 17.4 ms. In the middle, the crest appeared 49.9 ms after the stamp. The peak was 33.3 ms, and the award remained visible on returning to play. Both runs had a 16.8 ms p95, eight hearts and all nine stamps.

**Limits of the film.** In the development camera setup with diagnostic placement, the first recorded award paused for 266.6 ms, first on Climb and then on Dive when we reversed the order. With recording off, the first diagnostic Dive still showed a 269.7 ms callback gap and 22.7 ms p95. The ordinary keyboard route in a fresh development browser peaked at 16.9 ms around Dive, as did the corresponding packaged run. The diagnostic pause remains unexplained. The right side of the split film uses warmed takes. We recorded the excluded first takes separately. These checks do not measure frame times for every possible player position.

### Budget and scene cost

| Bytes | Recovery | Refined | Limit |
| --- | --- | --- | --- |
| Opening art | 674,890 | 951,786 | 1,000,000 |
| Compressed startup | 2,801,441 | 3,085,832 | 5,000,000 |
| Meadow | 805,146 | 805,146 | 4,000,000 |
| Ring Isles | 2,097 | 2,095 | 4,000,000 |
| Ember | 2,336 | 2,330 | 4,000,000 |
| Crown | 159,518 | 159,510 | 4,000,000 |

The sky export is 118,836 bytes. The garden is 133,446 bytes. The revised courier sheet grew from 175,604 to 200,218 bytes. Together the changes used 276,896 more art bytes. The complete transfer grew by 284,391 bytes, including all 27 responses with the 8,556-byte terrain worker. The remaining allowances are 1,914,168 transfer bytes and 48,214 art bytes. The figures use final transfers because a snapshot at first control can miss late responses.

| Arrival view | Draws | Triangles | Geometries | Textures | Programs |
| --- | --- | --- | --- | --- | --- |
| arrival | 128 | 184,658 | 94 | 63 | 54 |
| home1 | 128 | 184,658 | 94 | 65 | 56 |
| home2 | 128 | 184,658 | 94 | 65 | 56 |
| home3 | 128 | 184,658 | 94 | 65 | 56 |

The arrival limits are 132 draws and 189,750 triangles. Three Meadow returns kept the same warmed counts and one moving ferry. Object counts alone cannot establish long-session memory use.

## Gameplay and comparison evidence

- The 119-second recording starts on a fresh file. Keyboard inputs crossed all twelve practice stations, rang the bell, earned nine different stamps, rode the ferry both ways and returned through the arch. The traversal log covers 6,551 sampled frames and 35 checkpoints. Pip finished with all eight hearts. Continue preserved `keep-lookout` and stamp mask 511. No duplicate notices appeared.
- Wall 30 still ends at z 40.4. A real input slide stopped at z 36.305. The emulated touch stops were 35.919 and 35.919. Each returned to the main floor with full health. Earlier simulation coverage reused unchanged movement and collision inputs. Those earlier sweeps covered 2,688 approaches and 1,728 delayed releases. This pass repeated the input checks and Standard against the new game.
- The 110 registered pairs match pose and camera in 100 play views and ten inspection views. The 45 last-stamp examples start from eight stamps and trigger each possible final move across five layouts. The 320 × 568 set uses reduced motion. Award timings, moving props and idle animation can vary by frame. All 45 showed the correct final move. The 20-second split film aligns independent takes by award time. It shows three play views and two detail cameras. The continuous input route is the separate traversal check.
- Touch-input runs cover Long jump, Dive and a ninth Dive at 390 × 844, 360 × 800, 320 × 568 and 844 × 390. Desktop Chrome 159.0.8154.113, Firefox 157.0 and WebKit 27.2 completed the browser return checks. No physical phone was measured.

## Local review

Open `Documents/STARSTEP/Skykeep-Build2-Garden-Finish-2026-12-26/index.html` for the gallery, art library, films, measurements and interactive playtest notes. `Garden Post.pdf` is the portable comparison. `Play Courier School.cmd` runs the local game.

On computer, watch the first fall, read the post from across the lane, turn away from the tower before the ninth stamp, then return by ferry and use Continue. On a phone, check the Dive cue above the controls, the landing with two thumbs on screen, the small award and the full graduation. Compare reduced motion, audio settings and repeated visits. Henry's visual decision and device checks remain open.
