# Smart Follow verification

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

**Local working tree, December 12, 2026.** The starting point was `1f81ef64bccd138f6b057e38196b7d8422bfd903` with the illustrated Skykeep opening already in progress. The [initial trial](../superpowers/specs/2026-12-12-smart-follow.md) describes the first playable comparison. The extended check covers Skykeep, Meadow Rise, Ring Isles and Ember Stair in both modes. The [signed graybox record](m2-graybox-freeze.md#reopening-rule) remains in place. Physical playtesting and release review are open.

## Try the same climb twice

1. In Settings on the title or pause menu, choose Smart Follow. Start at the fountain and hold Right until Pip reaches the first Lookout stair. Keep holding Right and jump. Release movement on the step.
2. Smart Follow turns to face the direction of travel. Steer left for each of the next two jumps. Check that the next stone surface is visible above the controls and that the Lookout Lesson card reports a saved crest.
3. Repeat with Free Camera in a fresh run. The second and third jumps are forward from the starting view. Neither climb needs manual camera input.
4. From spawn, hold Right, drag to look back, release the drag and reset. Keep holding Right throughout. Repeat to the left. Pip should keep the same course. Stop and orbit past the stair edge. With a clear view, the angle should hold until new input or a run.

The selected camera lasts until reload. Either system or game reduced motion forces Free Camera and suppresses shake. Removing the last reduced-motion request restores the session choice. The camera setting adds no save key.

## What changed

- [Simulation](../../src/game/camera-control.ts) samples the movement basis at the start of a gesture. Changes of stick magnitude or small directional noise leave it alone. A new gesture or a turn of about 8° adopts the view at the start of that tick.
- Smart Follow waits 0.24 seconds for steady grounded running, then ramps up over 0.18 seconds along the short arc. It leaves backpedaling, brief corrections, jumps, wall kicks and moving supports alone. Manual orbit takes priority, with one second of hold after release. Reset aligns the view with Pip.
- [Camera placement](../../src/game/camera-visibility.ts) checks the head, body, boots, solids and near plane. It can raise the view, try a side angle or shorten the distance. During descent it checks ahead for a ledge. Where only a hat brim clips a shelf it checks the face before changing sides.
- [Foreground shading](../../src/game/camera-cover.ts) fades an obstructing tree or sign separately from its neighbors. It clears only the foreground around Pip on batched stone, wood and crate surfaces. Collision, door requirements, platform motion and jump tuning are unchanged.

## Local results

| Check | Evidence |
| --- | --- |
| Starting behavior | 193 game tests passed. Releasing a drag while holding Right changed the old run by about 62.8°. The earlier roof walkthrough reported Pip hidden on ticks 1897–1904. |
| Held movement | Left and right runs retain the same world direction across orbit, drag release, Q/E, reset and jumping. A separate check covers a light slide correction below the run threshold. |
| Full campaigns | Each of the six [input runs](../../src/game/camera-campaign.test.ts) starts empty and finishes after 6,508 ticks. Keyboard and mouse, simulated controller, and simulated touch each earned all 11 crests at the same ticks in both modes. All returned to Skykeep and passed offline playback and save reload. Each recording also contains 17 menu commands outside its 6,508 ticks. Menu actions use accepted game commands. |
| Framing | In both modes, [camera tests](../../src/game/camera-campaign.test.ts) check both the stick and keyboard paths at 1280 × 800, 390 × 844 and 844 × 390. All 70,692 samples kept Pip in view with a clear near plane. Each run includes every roof tick from 1884 through 1909. |
| Landing anticipation | Per run, the stick track had 50 changes of support after airtime and the keyboard track had 51. The touchdown point projected in frame for the last six ticks or the entire flight if shorter. Forward approaches within 30° at launch and the oblique roof jump also passed from takeoff, subject to the midair drag check below. |
| Renderer | [Browser campaign checks](../../scripts/smart-follow-check.mjs) covered 23,564 play frames at desktop and portrait sizes on each renderer. Software WebGL and a GeForce GTX 1070 with ANGLE each passed 71 image comparisons against a 90% visibility threshold. Both measured 93.1% in the weakest sample, where a collectible crosses Pip’s arm during an Ember wall kick. |
| Manual orbit | Both directions of a full turn cleared the Lookout, crates, practice walls, a flush wall and the Ember tunnel. A quick turn by the steps exposed occlusion missed by center rays. After the fix, a separate sweep at 15 positions in illustrated Skykeep, including both sides of the spring, retained at least 96% of Pip’s silhouette in all 435 views. |
| Touch and HUD | [Browser routes](../../scripts/m2-camera-check.mjs) use the joystick and Jump from a fresh start at 390 × 844. Both climbs save Lookout Lesson. All six target points are visible outside HUD controls. The input recordings contain no orbit or reset and verify offline. The existing 26 view cases, 24 practice-wall angles and 64 HUD captures also pass. |

The [input tracks](../../src/game/camera-campaign.ts) supply fixed stick headings and button timings. The keyboard path uses WASD plus 81 whole-pixel mouse drags in each mode. A Chromium run using keyboard events and the drag handler repeated both routes. The gamepad test polls simulated axes, buttons and D-pad, returning to neutral between menu actions. The touch test uses the movement and button handlers and a look gesture. The two browser Lookout routes exercise the actual onscreen controls. Additional checks switched both camera choices at 320 × 568, 568 × 320, 360 × 640, 667 × 375 and 1024 × 768. At 568 × 320 both options stay in view while the lower settings scroll. Tabbing to Reduced motion and toggling it with Space worked.

A separate local timing check used the same 60 Hz input tracks. It sampled the camera at 20, 30, 60 and 120 Hz for all three viewport shapes, including every offset for slower frames. All 353,460 sampled views passed the Pip framing and near-plane checks. The largest change of tilt in one frame was 17.7° at 20 Hz at the Ember wall kick, compared with 5.4° at 60 Hz. The test simulates rendering schedules. It does not measure device speed or comfort.

### What the checks caught

- A keyboard run through Ember exposed a 33° upward cut just after a drag. Keeping automatic follow paused while allowing obstacle avoidance to anticipate the ledge brought the largest tilt change below 5.4° at 60 Hz. The smallest camera distance on those keyboard runs rose from 1.81 to 4.11 world units. The test bounds movement between frames and accounts for the yaw the player requests.
- On the curved jump into the Ember tunnel, a midair drag takes the precise touchdown point off the right edge of the portrait view. In both keyboard runs at 390 × 844 the point was outside for 16 ticks (267 ms), up to 59 pixels beyond the edge. It returned 233 ms before touchdown. The brick landing stayed visible. During such a drag the check requires a clear patch the width of Pip on the same static platform, within two body widths of the landing. It tests projection and line of sight at all four corners. The final 100 ms still require the actual foot position in frame. A player looking away can see less of a landing at takeoff, particularly on sideways and backward jumps.
- The renderer checks pose and matrices on each play tick. Sampled images compare Pip against the level and against the sky with the shadow map held still. This exposed a near wall that faded at the edge of the screen. Measuring the fade at Pip’s depth limits it to the foreground around Pip. Comparing the wall with its original solid material showed 121,134 changed pixels at the sides of the image before the fix and zero after it. These measurements leave depth perception and comfort for human review.

## Saved progress and replays

- The [replay reader](replay-diagnostics.md#camera-behavior-in-a-recording) retains the original steering and checksum rules for authored routes and untagged V2 recordings. The camera choice and steering latch affect only the new recording rules.
- A comparison with the original reader matched all 14 authored routes, including per-tick state and final disposable storage across 30,720 ticks. An independent review repeated this comparison. Of 25 archived V2 recordings, the same nine played and the same 16 were rejected for earlier content or tuning mismatches.
- A 165-tick historical drag recording plays in both readers. The inspector confirmed the selected mode for every tick from 1884 to 1909 in each new campaign recording. New V2 recordings carry an initial camera mode and a different gameplay fingerprint. The previous reader rejects them. Switching cameras on the title or pause menu produces a recorded command. Changing persistent settings or the system motion preference during capture invalidates the recording.
- All nine final browser recordings passed the offline checker in the working checkout. The Free Camera touch run starts with the default Smart Follow, records a switch to Free Camera, then starts play. The separate settings recording also switches back to Smart Follow from pause and resumes.
- The existing routes, recordings, save format, crest identifiers and signed freeze files are unchanged. The playable asset inventory identifies the changed sources separately from signed sources. Its checks still report production approval as pending.

## Reproduce the checks

Use Node 22, locked dependencies and disposable profiles. Keep credentials and personal saves out of the test environment. Local checks ran on Windows with Node 22.17.0, Three.js 0.187.0 and Playwright 1.64.0. The automated browser suites use Chromium with software WebGL. The additional renderer and orbit checks used the local GPU. The side-by-side recording uses two instances of the game and its renderer on a hardware-accelerated browser. Both videos use scripted inputs and omit the HUD.

```sh
npm test
npm run typecheck
npm run lint -- --ignore-pattern 'artifacts/**'
npm run course:check
npm run asset:check
npm run freeze:graybox
node scripts/brand-check.mjs --root . --game
npm run build
npm run camera:m2
node scripts/alpha-browser.mjs --m1-only
npm run ui:m2
node scripts/alpha-browser.mjs
node scripts/alpha-browser.mjs --production
```

Run the browser fixtures in an isolated copy of the same sources and build. A single suite at a time keeps timing-sensitive touch checks independent. The browser results include `smart-follow.json`, `lookout-touch.json`, `lookout-touch-free.json`, both V2 recordings and their offline results, `m2-camera-hud.json` and the UI summaries. Use the [replay inspector](replay-diagnostics.md) to diagnose a divergence.

The local suite passed all 809 tests (520 scripts, 59 library, 230 game). Type checking, lint excluding generated artifacts, the production build, static course checks, asset checks covering 109 files, branding and the unchanged graybox freeze check passed. The static graph covers four courses and 11 crests. The input runs supply the traversal evidence.

All eight M1 browser checks passed. Emulated controller and touch runs held a straight line through follow, manual orbit and reset. Touch passed in both orientations. Graphics resource counts stabilized across 20 transitions and five remounts. All 23 development and 21 production-preview M2 UI scenarios passed. The additional alpha checks passed on desktop, portrait and landscape in each build. That suite exercises movement on desktop. The separate touch checks and Lookout routes cover movement on small screens. The illustrated asset check also passed for loading, fallback and leaving a course while art loaded.

The repository’s preview restart script needs Linux process information, which was unavailable on Windows. The existing preview stayed up. An isolated preview served the local production build. SHA-256 matched for all 564 source, asset and configuration files in the test copy and all 40 build files. The three entry assets fetched over HTTP also matched the built files. The browser smoke check used the repository script with Windows paths for screenshot output and project branding. It waited for Start to become available and for the illustrated level and Pip’s model to render. Desktop and portrait displayed the game in development and production preview. The smoke reports recorded no browser errors, branding warnings or differences from the development baseline.

Earlier runs exposed two timing-sensitive failures. A process-tree test reported its temporary port busy. The port was free on recheck and all five tests for that helper passed separately. A touch test timed out tapping Enter at a locked gate while two software renderers ran together. The unchanged scenario passed with suites run one at a time. The final runs kept the original timeouts and assertions.

## Physical checks still open

No physical gamepad, iPhone or Android phone was available for this run. Scripted input and viewport checks cannot establish controller feel, touch comfort or sustained device performance. Record hardware, OS, browser, input device, motion settings, course, camera mode, result and any replay or screenshot on the reviewed revision.

| Device | Exercise in both modes |
| --- | --- |
| Desktop with a physical standard controller | Run from Skykeep to each gate, orbit with the right stick while holding the left stick, release, reset with View, disconnect and reconnect. Check neutral re-entry and menu focus. |
| iPhone with Safari and Android phone with Chrome | Repeat the Lookout climb in both orientations. Use one finger to steer and another to jump or drag. Rotate during play and try interrupted touches, backgrounding and resume. |
| All three | Try the Meadow long jump, Ring Isles moving supports and the Ember wall kick. Watch for hidden boots, obstructed landings, unintended steering and camera snaps. Repeat with reduced motion and confirm the saved crest count after reload. |

Keep the candidate review separate from the local results. Prior milestone waivers and approvals do not constitute a physical run of this camera.
