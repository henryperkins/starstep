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
- A further southbound triple jump and late dive from 83 crossed the outer edge of wall 30. At z 34.4, 180 of 672 variant runs lost two hearts. A separate trial of z 40.4 had zero losses in that sample and a farthest stop at z 36.73. The game retains the approved dimensions pending a decision on this issue.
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
