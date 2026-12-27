# Skykeep · Courier School · Build 2

**26 December 2026 · Build 2A approved by Henry. Implementation authorized, final acceptance open.**

Henry [approved](../../preproduction/stage7/owner-decisions.md#skykeep-castle-and-courier-school) the complete [Garden Post package](../specs/2026-12-24-skykeep-castle/courier-school/garden-post/README.md) at `2fd9239abf3ea131da9e8be0ca9db0cbb1f5c807`. Its immutable local [review and source records](2026-12-26-skykeep-courier-school-preproduction.md#garden-post-revision) describe the status when presented. Build on accepted [Build 1](2026-12-25-skykeep-castle-build-1.md) under the [binding design](../specs/2026-12-24-skykeep-castle-design.md#courier-school).

## Boundaries

Use the approved dimensions, original physics, camera and controls. Preserve both closures and the exterior return. Any change to the dimensions or shared movement or camera behavior needs Henry’s decision. Keep stamps optional and independent of the campaign. A missed formal performance limit requires a stop and report. Final acceptance follows Henry’s computer and phone playtests. Build 3, release, merging, pushing and deployment are outside this work.

## 2B · Physical construction

The integrated level has 90 solids, keeping 0–16 in order. The prior 62 castle solids still match their Build 1 digest when the eleven school rows are omitted. Design pieces 72–78 use supports 65–71, 83–86 use 76–79 and the closures use 88–89. The lattice exposes its south face. The 2.8-square ferry travels 3.2 either side of x 18.4 at height 7.2 over nine seconds. Validation preserves its motion on an unchanged blueprint and checks the whole sweep.

Initial checks exposed the missing pieces and a walk-back script that aimed through deck 84 and the balcony. In the new layout the return crosses between 83 and 84 at z 19.9 and passes the existing lawn pads on their south side. Both camera modes reached home with eight hearts using direction keys. The first Quick pass completed 137 tests, lint and type checking. The layout, movement and camera studies below extend that coverage.

## 2C and 2D · Routes and instructions

- Fixed-step input tests start at each station, then use ordinary controls. All twelve taught moves worked. At 83, running Jump also crossed the first gap. At 84, running Jump, Long jump and a ground Dive landed below 85. At 76, the marked approach and two off-centre starts led to a third-jump catch and pull-up. One or two jumps fell short from the sampled marks. A plain jump from the seal missed 74. The shaft took four alternating kicks to either rim, with a further chain to roof 82.
- Ferry tests covered boarding a quarter second early, on time and a quarter second late each way, riding hands-off for over 5.6 units and jumping off to 1 or 33. Separate tests followed 84 departures from fixed stations and 28 around the moving ferry and its approach to rest, then walked home. Climbing 73 and continuing north stopped at 91, with a return via 33. Checks include both camera modes, reduced motion, health, the respawn counter and menus.
- A further southbound triple jump and late dive from 83 crossed the outer edge of wall 30. At z 34.4, 180 of 672 variant runs lost two hearts. A separate trial of z 40.4 had zero losses in that sample and a farthest stop at z 36.73. The first implementation retained the approved dimensions pending a decision.
- At 84 the second-gap instruction follows current action labels. All three inputs restored the hint after missing and jumping back. Seventeen of eighteen sampled keyboard timings worked, with one early shortfall. Nine controller timings and nine touch taps crossed. Holding the touch button pounded and cancelling left the jump intact. These are simulated inputs and touch timers. A physical phone trial remains separate. Elsewhere the original lessons supply the text.
- Quick passed 192 targeted tests, lint and type checking on the traversal and lessons changes over `b9209af`. The additional wall trial above is outside those 192.

## 2E · Move recognition

The observer consumes an ordered list per fixed step. It shares the simulation's actual launch, kick, interruption and pre-landing events. It records Jump held on the rising launch tick and measures climbing before a mantle starts. It has no campaign rule or input of its own.

Quick passed 156 tests, lint and types over `65dcda1`. The 27 focused checks include both wall pairs, both ladders, both catch blocks, both long jumps, a one-step Pound, six versus five rising ticks on all three High jump launches, a held jump cancelled by a dive onto 10, and a backflip onto 10. The double jump from 75 reached 74 both directly and with a pull-up. Neither that shortcut nor a running jump to 84 earned a stamp.

On the intact yard, a full third jump reached feet height 3.808. The ordinary direct step onto 76 requires 3.85 (5.0 less 1.15). The playable approaches tested used a catch and pull-up. The recognizer also accepts a direct landing, covered by a supplied launch and contact sequence. That second case is a rule test, not evidence of a direct jump in play.

## 2E · Optional record and presentation

The game's fixed-step loop now hands facts to a separate observer. It keeps a nine-bit `starstep-courier-v1` record, keyed independently from the campaign and story. It reads again before a new award and merges already-written stamps. This is best-effort local storage with no cross-tab locking. The board can continue in memory after a storage failure. A future version or denied read is left alone. Only a fresh award writes.

The observer queues a two-second notice, uses the existing announcement channel, and hides just a matching practice instance from the same step. It also drives an original struck-bell effect and short sounds for pressing a stamp, boarding and a nearby ferry turnaround. These go through the existing effects mix. It restores the collection without replaying the ceremony.

After correcting two fixture type errors, Quick passed 112 tests, lint and type checking over `4b1926f`. Another 89 focused checks included campaign saving, audio and the school. Across nine moves with both route selections the comparison test serialized the simulation replay state and Save V2 value after each tick with and without the observer. They matched, including the Lookout pickup. This compares runs on the same new geometry. It does not imply that an old route recording will match a level which has gained eleven solids. Browser appearance and hardware measurements are separate checks.

### Independent check of `ab612ae`

The independent reviewer confirmed identical same-geometry replay state and campaign values on the paired runs, then found two gaps. At tick 100 an immediate restart after Pound → Backflip could lose the ninth notice and bell. A new notice now replaces the tail of the preceding one immediately. A foreign tab's courier storage event could also enter the campaign observation log before the migration filter ran. The listener now excludes that specific key before collecting early and live events. The regression still records Save V2 and focus. Deliberately supplied recording commands remain intact.

Both regressions failed before their fixes and passed afterward. The resulting changes passed 99 focused checks and Quick with 119 tests, lint and type checking.

## 2F · The Garden Post in play

The board is 2.30 wide and 3.10 high on the raised stone shoes at x 22.8, z 19.44. The impression centres are fixed. Earning one changes its depth and print. The bell swings under the beam and the paired flags rise on the ninth stamp. Light crosses the board, with two small gold glints on the HUD for players facing away. Reduced motion goes straight to the raised flags and nine gold faces. The belfry replaces four decorative merlons with the flat top and pennant fittings. Collision geometry is unchanged.

The same nine drawings supply the SVG notices and the WebP medals. The sign, winged envelope, leaves, timber, wax, caps and metalwork share the one 1024² print. Rebuild or compare it with `node --experimental-strip-types scripts/skykeep/courier-sheet.mjs --check` on the authoring host (Georgia and bundled Chromium 156.0.8078.4). No concept pixels are game assets. The first 172,990-byte sheet left the unearned marks dark and the timber blurred. The 175,604-byte revision changes the impression contrast, grain and arrow weights, enables the existing anisotropic filtering and restores a brighter golden finish under the belfry roof.

The initial ivy addition exceeded the original castle mesh test at 10,246 triangles. The new leaves now travel with the new flowers. Only the main body of the post casts a shadow, taking that pass from 2,162 triangles to 352. An instrumented development arrival at 1280 × 800 then read 128 calls and 187,657 triangles. This is a development comparison. The production budget and returns require separate evidence.

The real Three.js scene with the test driver checked all six bounds of the single moving ferry against the collider through 541 samples including the endpoints, one shared finish, disposal on departure and a fresh attachment on return. The print reproduced byte for byte. The 50 focused renderer, opening and review checks passed. Quick passed 144 targeted tests, lint and type checking on these edits over `eaa586f`.

### Browser practice

Chrome on a disposable development origin, with station placement followed by keyboard events, earned nine awards from an empty board. The first automation stopped at the existing Lookout crest. A later attempt used an old wall number and missed the second kick. Continuing through the crest and waiting for each specific contact produced one HUD notice and one live message for each of nine distinct awards. The same wall notice persisted from the airborne kick through landing. On reload the mask was 511, the flags were up, the bell at rest and the only recorded campaign pickup was Lookout. W+A moved left, W+D moved right and Pause → Resume restored play.

Chrome touch emulation exercised the joystick, the slide from Dive to Jump, a separate Jump and airborne Dive tap, and landings on 84 and 85. The notice and the instruction stayed clear of the controls at 390 × 844, 360 × 800, 320 × 568 with reduced motion, and 844 × 390. Re-placing Pip at each station tests the move, not the route to it. These checks cannot qualify a physical device.

### Working on the first descent

On `51b6587` the greeting linked temporary surfaces. It left the new textures and camera-cover variants for the first live draw. A sampled development trace also found time in first-use shader queries. The title now links the illustrated set with the existing cover materials, restores them immediately and prepares ready maps and completed programs a few at a time. It uses the existing four-millisecond scheduling window. A single upload can exceed that window. Starting immediately still works, and the first live draw does the unfinished work.

On the development GTX 1070, instrumented Chrome with a one-crest Continue recorded gaps of 299.9 and 300.0 ms for an early click and one with 2.2 seconds more title time. The final pair measured 249.9 and 166.7 ms. Across intervening experiments the early case reached 350 ms. Work remains visible and title dwell matters. New program links during the measured interval fell from 31 to 21, with texture uploads in the longer-title sample dropping from 90.4 to 23.7 ms. These are single diagnostics, not displayed production returns or a budget verdict.

The delayed-illustration and cover-link checks failed before the corresponding changes. Afterward the 51 focused tests and Quick (90 tests, lint and type checking) passed.

### Matching the approved entrance and crossing

At the approved welcome viewpoint (24.85, 0.58, 20.75, yaw −0.339, pitch 0.132) the bluebells first disappeared behind both shoes. The revised leaves part around the dressed stone. The inner tufts, trailing east-wall blooms, carved vine below the coping and short grass at the yard edge use the existing flower draws. The ground painting is unchanged. The panel beside the winged letter now samples the same teal glaze all the way to the brass corners.

The desktop development check still counted 128 draws and 187,657 triangles at arrival, with 79 and 135,297 at the blank entrance. Quick on the edits over `828f5f9` passed 82 tests, lint and type checking. The 51 focused tests passed again, including all six ferry bounds and repeated course attachment.

In an earlier browser crossing the westward dismount landed on 1. Eastward, a long approach from 1 left Pip a little right of centre and he landed safely at x 22.71 on 34, adjoining the expected arch 33. A shorter approach with reduced motion landed on 33. The deck carried Pip over 6.3 units each way with all eight hearts. The second kick of a four-kick ascent completed an eight-stamp fixture. The board lit from left to right, both flags rose and a further jump from the rim reached the roof. A separate upward jump on 79 rang the bell again without a second notice.

### One journey, from Start and back

The [continuous keyboard test](../../../src/game/tests/runtime/courier-tour.test.ts) starts a new campaign. The same 6,661 input ticks at 60 Hz took Pip from spawn to all twelve stations and back beneath 33. The only intervening screen was Continue exploring for Lookout. No station placement or time reset was used. It covers both walls of each pair, the 3.8 and 6.4 gaps, the belfry roof, manual bell, ninth stamp on the climb, both ferry rides and the return to the lawn. Normal and reduced motion earned the nine in the same order with eight hearts, two bell cues, two boarding cues and only Lookout in Save V2. Free Camera kept the input bearings fixed. After a type fix to check for missing test storage, Quick passed lint, type checking and 66 tests.

On `86ad315` the illustrated browser also produced nine distinct awards by playing from station placements. After a Continue, 150 samples retained 511 and the raised pennants without the bell swing, glints or another notice. With emulated touch a ground Dive missed the far deck. A jump back to 84 restored the instruction, which survived rotation with no award.

### Camera and departures

At 60 Hz the production camera code in simulation followed 525 trips (200,505 frames) with the full set of 90 solid boxes and 90 caps. This included Smart Follow, Free Camera and reduced motion over all five requested shapes. The visibility test, eye and near-rectangle tests found no violation in this sample. On a 360 × 800 return from a northwest long jump and dive off 33 the largest cut was 3.530 units while Pip moved 0.108. Eight of nine linearly interpolated views intersected the arch. Inward turns at the gatehouse cut by up to 1.405 in this selection. The earlier larger observations remain relevant.

A second 432-case portrait sweep under the bell roof added 30,240 frames. In the tightest case the eye was 1.601 units from Pip's centre. The largest cut there was 2.444. No near-plane or sightline test failed. Actual portrait images show how closely the camera frames Pip. Preserve the collision tests and review comfort with Henry. Shared camera behaviour has not changed.

In Chrome, with eight hearts, a southbound third jump from 83 and a Dive 38 ticks later landed sliding at z 32.64 on 30. With no further keys held, Pip slid past the edge and respawned at the entrance with six hearts. This corroborates the earlier wider sweep. It is a failed recovery case. The extra six units remained a proposal during this pass.

## Integrated checks and play copy

The first production revision was `fcb26e9b737db6c53405522b06bd9004ec962a0d` on `skykeep-castle`. At that point the production files still matched `86ad315`. The next commit added the keyboard tour. The following commit updated the two affected test expectations.

Standard ran once on `1651718`. The integrated build, paired desktop and narrow development and built browser checks, type checking, lint, scripts, library, model and asset checks passed. Two game assertions failed. They still expected a single climbing face and static terrain for every solid. The replacements check both faces, gate behaviour and the absence of the ferry's four corners from the static terrain while retaining the fixed surfaces. All 29 focused tests passed. On `fcb26e9` the game check passed including lint, types and 1,117 tests. The evidence check accepted 482 script, 59 library and 1,117 game results. The initial aggregate failure remains in the logs. No second Standard run or release certification was performed.

The earlier Windows play copy and its measurement build use the same commit. Their full receipts have different build identities. Excluding `starstep-build.json`, all 96 static files matched by relative name, size and SHA-256. The production Pip asset remains 348,208 bytes, SHA-256 `bd1ef4c809242db1523443ca7603eb8480dd1507ea534aa4a6fe620f8374261b`. Checks found 90 solids, the original 79 definitions in order after removing the school additions, both closed entrances, five courses and sixteen crest IDs.

- Play build digest `e7e126a06fe3c4280f107e7a72e4e2fd23c966facb23c2dbf97e0b491255373a`.
- Measurement build digest `29384a8b000cb72851e7c633ae4387f10cf5d965e46579936f42ba8312d133e9`.

Chrome, Firefox and portrait WebKit started from the title, visited Meadow and returned with one board, one ferry and clean error logs. The first reduced motion WebKit attempt used the wrong steering sequence. Free Camera directions passed. In separate real-time production play, keyboard inputs carried Pip over both gaps, up the lattice and both ways on the ferry, then back after Continue, up the shaft, to roof 82 and into the bell. The launcher's packaged client earned both gap awards in a disposable profile and retained them on reload.

## Finishing the first stamp

On the initial build the training lane and shaft both showed gaps of about 100 ms at a first stamp. In a separate pair of production runs, the same long jump registered a maximum of 100 ms with a fresh impression versus 16.9 ms with the stamp already owned. A Chrome GPU raster flush occupied 124.88 ms near the first notice. The storage write took about 0.1 ms and sampled Three.js draws there took at most 2.5 ms.

A simpler medal highlight alone cut the sampled gap to 50 ms. The next study used a two-colour linear gold highlight and a steady opaque notice, with the last 0.34 seconds of the two seconds reserved for the fade. That sample peaked at 16.8 ms. Reduced motion keeps a steady notice. The board, geometry, movement and save code stayed unchanged.

The final playable revision **`93873339ce8e566b0e8dc8a7927f10047ec2f896`** differs from `fcb26e9` only in `src/components/game/skykeep-hud.css`. Quick passed 76 targeted tests, types and lint. The rebuilt candidate passed paired desktop and mobile development and production smoke including inspection of all four images. Its build digest `099b77254c38cfb3edebef18aa8fc6840aa6b273c3bf1ea1b6f2ffe3ad4099b9` identifies the output used both for the launcher and the measurements below. All 98 client entries matched, including two local soundtrack references. The active session also serves the eight preceding hashed assets for the earlier open page.

## Production costs

Foreground Chrome 159.0.8154.113 used Direct3D 11 on the GTX 1070, 1280 × 800 at pixel ratio 1, Balanced, normal motion, integrated art and production Pip. A one-crest Meadow summit save enabled Continue. The play window stayed open separately. An eight-second spot check before the sequential foreground runs observed approximately 6.1% total processor use and the GPU at P8. No other test ran alongside them.

The arrival camera at (0, 4.525, 26.38), 55.8°, counted **129 calls and 188,056 triangles** against 132 and 189,750. The same result held after each of three Meadow returns. The geometry count stayed at 95. The first return took textures from 56 to 58 and programs from 61 to 63. Both counts then held steady. The scene checks saw one ferry in Skykeep and none in Meadow.

| Desktop path | Frame intervals | p95 ms | Maximum ms |
| --- | ---: | ---: | ---: |
| Training gaps, lattice and both ferry rides | 2,271 | 16.8 | 17.3 |
| Shaft, roof and manual bell | 1,165 | 16.8 | 17.1 |
| First courtyard walk for pause / portal | 271 / 271 | 16.8 / 16.8 | 283.4 / 316.7 |
| Repeat courtyard walk for pause / portal | 260 / 260 | 16.8 / 16.8 | 16.9 / 16.9 |
| Yard after pause / portal | 446 / 446 | 16.8 / 16.8 | 16.9 / 16.9 |

The first two routes used Free Camera after resuming play. The others used Smart Follow. All eight samples kept focus and eight hearts. The nearest-rank p95 on each route was within 20 ms. Maximum intervals on the training lane and in the shaft were 16.9 and 16.8 ms. There were still visible pauses during the first descent. These are animation-frame intervals. The table below uses separate presentation traces.

| Displayed return | Build 1 ms | Build 2 ms | Limit |
| --- | ---: | ---: | ---: |
| First pause | 100.026 | 66.706 | <150 ms |
| Warm pause | 83.336 | 64.383 | <150 ms |
| First portal | 116.653 | 99.933 | <150 ms |
| Warm portal | 83.304 | 66.617 | <150 ms |

Each return path used its own fresh browser and a second trip. Chrome traces matched the final Meadow and first Skykeep renderer marks via `ProxyMain::BeginMainFrame` to fully presented `PipelineReporter` records and consecutive `Display::FrameDisplayed` events on the same layer tree.

Opening art used 674,890 of 1,000,000 bytes. The complete cold opening used 2,800,082 of 3,000,000 compressed bytes including the 8,556-byte terrain worker. With the existing sixteen crests, separate clean contexts used 805,146 additional bytes for Meadow, 2,095 for Clouds, 2,333 for Ember and 159,520 for Crown. Each was under 4,000,000. Across seven cold runs per profile, first-playable p75 was 2,026.7 ms on loopback, 2,565.5 ms at 10 Mbps and 100 ms latency, and 8,955.9 ms with the same throttling and a simulated fourfold CPU slowdown.

An instrumented Continue still showed gaps of 333.3, 149.9 and 233.2 ms on first descent. The title's last draw used 40 programs and 24 textures. The first play draw used 59 and 48, with a 113.6 ms render, first-use shader queries up to 46.1 ms and 21 links after the command across the trace. Dwell at the title affects the result. The earlier roughly 583 ms observation is context for the investigation. A controlled series and GPU timing would be needed to apportion the later gaps.

### Phone layouts and playtest status

In clean Chrome contexts at 390 × 844, 360 × 800, 320 × 568 with reduced motion, and 844 × 390, ordinary keyboard movement reached 83. Emulated touch then ran along the lane, slid from Dive to Jump, landed on 84, jumped, tapped Dive in the air and landed diving on 85. All four journeys earned Long jump and Dive with eight hearts. The stamps showed the final gold treatment. The portraits put the hint above both sets of controls. The first automated landscape check incorrectly required the same vertical stack. Inspection and a corrected two-sided check verified that the instruction fits between the left stick and right buttons, with clearance on both sides.

No USB phone or XInput controller was present in the inventory. The 40 ms phone limit, physical control feel and owner playtests remain unverified. At that point the south edge still needed a decision. Henry has not accepted Build 2. No Build 3 work, push, merge or deployment was performed.

## Playable handoff

Open `Play Courier School.cmd` in `%USERPROFILE%\Documents\STARSTEP\Skykeep-Build2-Implementation-2026-12-26`. The local launcher uses a dedicated browser profile and leaves the player's personal profile alone. The original soundtrack entries resolve from the existing checkouts on this computer. The gallery, illustrated PDF, footage, playtest sheet and evidence are separate from both earlier preproduction packages.

The packaged game was also driven in a fresh Chrome profile with no existing campaign or stamps. From Start, with Free Camera, ordinary keyboard events took Pip through the twelve stations and both ferry rides, back under the arch to the fountain. The browser ran at normal speed. The test driver neither placed Pip at stations nor wrote to storage. The game saved progress through play. Over 6,566 frames and 109.6 seconds of game time, 35 route points retained all eight hearts. Each of the nine distinct stamp notices had corresponding live-region text. Only the existing Lookout crest was collected. On the next Continue the record still held all nine. A walk up to the post showed all nine gold impressions with no additional award.

In a separate run with trusted UI activation, music at zero and effects at full level, the browser scheduled both bell events (at masks 255 and 511), two ferry boardings, four nearby turns and six ordinary stamp effects. All had a running context and a nonzero master signal nearby. This is a technical check of the mix. It cannot establish subjective loudness or phone speaker quality.

`index.html` has 26 scenes and 187 distinct images, including eight final touch captures and five frames from the packaged game. `Courier School.pdf` contains 35 illustrated and checklist pages. The earlier silent film lasts 112.03 seconds and matches 36 checkpoints in the fixed-step tour. It predates the final notice adjustment. `Review.html` records those distinctions and the measured limits. `Playtest.html` offers 16 computer, phone and follow-up checks, including a local notes download.

All 187 gallery images decoded in Chrome. The gallery, report and notes sheet fit the narrow checks. A test of the notes download produced the revision, tester name and selected item. The PDF rendered 35 pages with both fonts and no detected overflow. The implementation manifest covers 625 files. Its SHA-256 is `bc768cebfe4785576927f230c88802913dfca74dcbd11673ec80fd97d8a037a7`. The original and revised Build 2A manifests still matched all 529 and 265 listed files.

## South wall and first descent · 26 December 2026

Henry [approved](../../preproduction/stage7/owner-decisions.md#skykeep-castle-and-courier-school) the extension, then increased the compressed startup allowance to 5 MB. The game in the recovery package is `e36d29f8736cd5b1bd95110a5ab9386fea6fb81a`. The budget check and guidance are at `0b019bf930b494bf33a2559e8dadf329affe37d6`. These have identical game and artwork inputs.

### Recovery

Only wall 30’s south edge changed, from z 34.4 to 40.4. The battlements follow the solid. The other 89 pieces, both hall closures, movement, camera collision and Save V2 remain unchanged.

- Pip fell in 180 of 672 matched departures before the change and in none afterward. Each set included 336 ordinary and 336 triple jumps. Both camera preferences and the additional reduced-motion series returned with eight hearts. The farthest stop at z 36.729 left 3.671 units to the edge. Another 1,728 triples tested 0, 100, 200 and 400 ms of continued input after landing. All walked home.
- At `4233dab`, 336 fixed departures, 112 ferry and approach cases including overshoots and four lattice climbs reached rest and returned without damage, respawn or menus. The release-delay tests and silent film used `bffa991`. Only the instruction styling and shader preparation changed after the station sweep. The simulation inputs stayed identical.
- On the final build the keyboard run from 83 landed on 30 at z 32.641, coasted to 36.305 and walked back to the fountain. Portrait and landscape touch input reproduced the slide to z 35.919. Keys handled the approaches and returns. An earlier test held Dive instead of tapping and continued running off the wall. Deliberately running past the new edge still causes a fall.
- One earlier ferry test dismounted on adjacent wall 34 and failed the check for 33. A slightly more westerly boarding point reached 33 on both builds. The recorded attempts and original checks remain in the evidence.

### First play

The garden now prepares the actual daylight court using a temporary lens and the same renderer. It starts linking both Pip materials after its first frame, keeps the two-upload cap, and prepares inert, offscreen gauges and thumb controls. The menu enables play after the first court render. The landing instruction now has a crisp shadow.

A matched Continue at `9387333` linked 19 programs after activation and took 349.2 ms to submit the first play frame. The new trace linked zero and took 72.6 ms. In four clean foreground Chrome sessions at 1280 × 800 using Balanced on the GTX 1070, immediate and delayed Start and Continue displayed the first play frame in 76.839–90.740 ms. The largest displayed interval from that picture to landing was 16.735 ms. The largest through 61 intervals was 18.159 ms. Four emulated phone layouts reached 33.316 ms through landing.

The button becomes available later. In seven cold starts per profile, desktop p75 at 10 Mbps and 100 ms latency was 3.103 s to enabled Start and 3.360 s to landing, excluding the test driver’s reaction. The title exceeded the broader 3 s target. At 4× CPU slowdown the corresponding 11.336 and 12.538 s missed both the 3 s and 5 s targets. These headless diagnostics need physical follow-up. The foreground Build 2 checks below use separate measurements.

### Production observations

- All eight desktop routes measured 16.8 ms p95. Displayed Meadow returns took 66.647 and 66.664 ms via Pause, 99.968 and 66.580 ms via the portal. The matched arrival used 129 calls and 188,204 triangles. After three trips geometry stayed at 95 and a single ferry was present on return.
- Opening artwork used 674,890 bytes. Total compressed startup used 2,801,441 bytes across 24 responses including the 8,556-byte worker. That fit the earlier 3 MB allowance and leaves 2,198,559 bytes under the new 5 MB limit. Additional uncached transfers were Meadow 805,146, Ring Isles 2,097, Ember 2,336 and Crown 159,518 bytes.
- Quick and Standard passed. Standard ran 485 script, 59 library, 1,122 game and three asset tests, lint, type checking, production build and paired desktop and mobile smoke. The measurement build digest is `9205fc11c286eb73dc14522432df547f70923721065ac5c87cdc067a2589573a`. The packaged game matches its payload `793c71a5575a73a566a490f5335d54a99a5ea7500ba85a970bb76d5fe1b6286c`.
- A fresh Start on the packaged game covered twelve stations, the bell, both ferry rides and the arch in 6,568 frames. All 35 checkpoints had eight hearts. Continue retained the Lookout crest and all nine stamps without repeating an award.

The local supplement in `Documents/STARSTEP/Skykeep-Build2-Recovery-2026-12-26` contains the launcher, a 31-second film, interactive comparison, four illustrated pages and raw measurements. Earlier packages are preserved. Physical phone timing, input feel and Henry’s Build 2 decision remain open. Both sorting hall entrances remain closed for Build 3.

### Final Garden Post art pass

The [refinement record](2026-12-26-skykeep-garden-post-finish.md) covers the finished game at `0b18449`, the registered comparisons to `e36d29f`, timing and the remaining phone risk. The local Garden Finish package sits alongside the previous reviews. Visual acceptance remains with Henry.
