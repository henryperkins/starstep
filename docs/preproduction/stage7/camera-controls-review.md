# Smart Follow and touch controls — candidate review

> **20 December 2026 · Priority 5 production is active.** The owner lifted the production hold for the existing integrated 16-crest campaign. Priority 4 closed with outstanding validation carried forward. Prior decisions remain dated evidence. Independent visual acceptance and physical play remain open. Release and deployment are excluded. [Owner direction](owner-decisions.md#priority-5-production)

> **[20 December owner direction](owner-decisions.md#priority-4-and-subsequent-development)** — Use the integrated M3 build for all gameplay checks and both sides of every playable comparison. Extend this sheet to all 16 crests and reload in both camera modes for every input and orientation. M2 is a historical regression reference only. The P01 waiver leaves physical gameplay checks intact.

**Separate reviews required by [v0.4.1](owner-decisions.md#art-02-amendment-approval) · Camera and control decisions pending.** Apply independently of [material and playable-art qualification](art-02-review.md). Preserve the [signed baseline](../../verification/m2-graybox-freeze.md) at `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`. Local experiments may differ. Before replacing accepted behavior, reopen the affected row with the justified diff, repeat relevant fixtures and human rows, obtain approval and follow the [signed change procedure](../../verification/m2-graybox-freeze.md#reopening-rule). Do not regenerate evidence for an experiment.

## What a green freeze establishes

[freezeManifest](../../../src/game/graybox-freeze.ts) serializes the lens and chase constants, movement, contact and hazard tuning, ordered supports, movers, anchors, markers, doors, cues, checkpoints, restoration layout, crest IDs and the 14 legal inputs’ identities and expected outcomes. The comparison checks those fields. It does not execute every trajectory, capture screen coverage or measure comfort.

| Area outside that comparison | Candidate change to review |
| --- | --- |
| Interpreting movement | [RunCamera](../../../src/game/camera-control.ts) and [Sim](../../../src/game/sim.ts) latch normalized direction and pre-look yaw. Noise or magnitude changes can leave the basis unchanged. A turn of about 0.14 rad or a fresh gesture resamples it. Sliding uses a different threshold. The signed implementation normally updated movement yaw again when the drag ended. |
| Follow and reset | Smart is the session default. On a steady grounded run it commits after 0.24 s and eases over 0.18 s. Manual look has priority and a one-second hold. A reset recenters behind Pip without redirecting the held run. Free disables automatic follow but retains the new steering, reset and obstruction behavior. Legacy playback is a distinct path. |
| Actual lens placement and drawing | [ChaseView](../../../src/game/camera-visibility.ts), [near-plane helpers](../../../src/game/view-clip.ts), [CameraCover](../../../src/game/camera-cover.ts) and [World](../../../src/game/render.ts) choose, shorten or offset the view, anticipate descent and fade foregrounds. The local Skykeep snapshot also tests which side of a gate the camera occupies, adds roof timber and more ivy to cover handling, and conditionally hides the facade. These effects can change the visible route with identical lens constants. |
| Recording and preferences | [V2 reader](../../../src/game/replay-recording.ts), [game bridge](../../../src/game/game.ts) and [authored replay path](../../../src/game/diagnostics.ts) distinguish untagged legacy inputs from held-direction recordings. New fingerprints include steering, follow and orbit parameters. Camera choice is session-local. Saved or system motion preferences affect the effective mode. |
| Input and screen area | [Touch layer](../../../src/components/game/touch-layer.tsx), [sizing and feedback](../../../src/components/game/touch-layer.css), [Pip glyphs](../../../src/components/game/touch-icon.tsx), [panels](../../../src/components/game/panels.tsx), [HUD](../../../src/components/game/hud.tsx) and [input bindings](../../../src/game/input.ts) affect simultaneous presses, lock prompts, focus, safe areas and occlusion. The December 13 layout postdates the [earlier camera report](../../verification/smart-follow.md). |

## Test sheet

Use a fresh disposable profile and synthetic saves. Record full SHA and asset identity, control layout/version, selected and effective mode, input, physical device/model, OS, browser, GPU, DPR, viewport and safe areas, refresh, quality, motion settings, route, save/crest state, tick range, result, symptoms, file hashes, reviewer and date. Label emulation, simulation, diagnostic poses and intentional faults separately. Record skipped, inconclusive and failed rows explicitly.

| Required pass | Inputs and evidence |
| --- | --- |
| Keyboard and mouse | Both modes. WASD and diagonals, drag/release, Q/E, R, Space and G/Enter. Compare left and right at matched yaw. |
| Physical standard controller | Both modes. Left stick, partial deflection, right-stick orbit, View/reset, D-pad and actions. Release, reconnect, verify neutral re-entry, focus and no phantom action. |
| Physical iPhone · Safari | Both modes in portrait **and** landscape. Thumb reach, two simultaneous fingers, rotation, safe areas, interruption and resume. |
| Physical Android phone · Chrome | Repeat both modes and both orientations independently. Retain device-specific results. |
| Reduced motion | For each input test system only, game only and both. Test preference changes independently of valid recordings. Verify the effective mode and restoration of the session choice. |

### Motion and visibility

- [ ] Start on the same courtyard pose in each mode. Hold left, then repeat from fresh state holding right. Drag across the direction of travel, release look, orbit by keys or stick, reset and jump without releasing movement. Compare world heading and velocity. Release, then steer again relative to the new view. Test gradual turns, magnitude-only changes, reverse, slide, small corrections and simultaneous look/move onset.
- [ ] Observe Smart's delay, easing, manual hold and short arc. Test bumps, aerial moves, wall kicks and moving supports. Stop and orbit with a clear view. Reject involuntary turns, camera fighting the player or a hidden landing. Repeat in Free. Check latch release at pause, crest, course change and respawn.
- [ ] Play the west bypass, G1 entry, Lookout steps, crates, roof climb, practice walls and both pad approaches. Sweep both directions past signs, foliage and the spring. Check near plane, head, feet, real edge, foreground fade and restoration on exit. Inspect the roof sequence around campaign ticks 1884–1909. Turn behind and in front of each gate without making a solid wall look passable.
- [ ] Check Meadow's terrace landings, Timber Trail MP04 braking, the MP00 grass catch and the separate MP00B close-camera case, Ring movers and the Ember tunnel/wall kick. Inspect the full landing area from takeoff through descent and the final six ticks. Revisit the documented portrait midair drag where the exact point briefly leaves frame. Record whether enough usable surface remains visible and the player can anticipate contact.
- [ ] Ask about disorientation, snap, drift, nausea and camera corrections after unprompted play. Keep the response beside the route and clip. A projected point, a silhouette percentage or a successful replay cannot answer the comfort question.

### Controls, screen and state

- [ ] On both phones compare actual finger reach, normal play and held states. Check joystick bearing, Jump, Dive, Crouch, Cam, Pause, lock and contextual Enter against the Controls legend and accessible names. Retain at least 44 × 44 CSS px targets. Check contrast, safe-area insets, left/right spacing, prompt area, action feedback and keyboard focus. Inspect the desktop HUD as well as both phone orientations.
- [ ] Hold move plus jump, crouch then jump, drag with one finger while moving with another, tap between frames, release outside, cancel, lose pointer capture, blur, rotate while held, background, return and resume. Confirm ownership, no duplicated action, no stuck axis, no stray Enter and usable menus. Repeat at small heights with browser chrome present.
- [ ] Verify that either motion preference forces Free and suppresses shake and nonessential motion without losing cues. Clearing both restores the session choice. Check the disabled choice, retained preference behavior and reload default. Confirm the material, camera and UI record identifies the **effective** mode.
- [ ] Use empty, pending, durable, denied and mixed progress. Exercise the 0/1/3 gates, save retry, reload, Continue, return and cross-tab changes. Check `found` versus `durableFound`, individual seals, lit beacon, journal and warning. Preserve protected saves and storage keys. Confirm a camera change alone writes no new progress or mode preference.

### Replay and decision

The [local cross-version comparison](../../verification/art-02-reconciliation.md#replay-compatibility) covers all 14 authored routes and five synthetic V2 recordings. Preserve the signed reader’s rejection of the four tagged recordings as a compatibility limit when deciding whether to adopt the successor.

- [ ] Run the [original legal routes](../../verification/m2-graybox-freeze.md#legal-replays) from clean in-memory saves. Compare input digests, per-tick state and end saves for all 14 with the signed reader. Retain historical untagged V2 successes and prior incompatibilities. Do not retag or regenerate old recordings.
- [ ] Capture new tagged V2 in Smart and Free from title and pause. Check initial camera, mode commands, held steering and first divergence via `npm run replay:check -- <recording.json>` and `npm run replay:inspect -- <recording.json> --ticks 1884:1909` on a long enough run. Require current-reader round trips. Record older-reader refusal as a known one-way compatibility limit for owner review. Verify malformed tags, stale fingerprints, changed saved settings, system motion changes and diagnostic input cannot pass as valid captures.
- [ ] Complete the eleven-crest campaign and reload using keyboard/mouse, controller and touch in both modes. Compare accepted interactions, ticks, final session/durable IDs and return position. Keep virtual devices separate. Retain the original 13 GEOM sightlines at 640 × 360 and 390 × 844, the written return follow-up and affected real-HUD art captures including landscape.
- [ ] Record **two explicit decisions** for camera behavior and control layout in the [ledger](phase-acceptance.json), with independent technical, visual and human evidence. If revisions differ, identify the integrated build and repeat affected checks there before relying on either decision. Recheck affected ART-02B views after any change. An unresolved choice leaves final qualification open for builds using it.
