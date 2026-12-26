# STARSTEP · Smart Follow

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../../scripts/README.md) for all development and testing.

**First playable goal** · Run from the fountain to the Lookout, see where to jump and land without touching the camera. Look back over Pip’s shoulder while running and keep the same course.

Start in the illustrated Skykeep with the normal HUD. Use the [local playtest workflow](../../../README.md#local-playtesting). Make a change, play the route and adjust it immediately. Use the existing walkthrough as a reference. There is no need to repeat the baseline study or produce a review package for each change.

## Build the smallest useful version

1. **Keep steering steady.** In [Sim](../../../src/game/sim.ts), hold the direction of travel in the world while the player holds the same movement input. Keep it through a camera turn, drag release or reset. A new direction or deliberate stick turn should steer relative to the new view. Ignore stick jitter. Keep this calculation on the existing 60 Hz simulation clock, independent of rendering and obstacle avoidance.
2. **Follow the run.** Start with Smart Follow on in the Skykeep trial. After about a quarter second of steady ground travel, ease behind Pip along the shortest arc. Leave brief corrections, backpedaling and moving platforms alone. Stop turning when the player stops. Hold the view steady through jumps and wall kicks, with Pip’s feet and the immediate landing visible.
3. **Give the player control.** Drag, Q/E and controller look take over immediately for full 360° orbit. Keep the chosen angle and pitch while stationary. Allow about a second after manual input before following a run again. R, Cam or controller reset should find a clear view behind Pip. Offer Free Camera in [Settings](../../../src/components/game/panels.tsx) for the session. Use Free for reduced motion. Both modes keep obstruction protection and steady steering.
4. **Keep Pip visible.** Start with the Lookout tree. In the [renderer](../../../src/game/render.ts), check the view to Pip’s head, body and feet. Fade only the tree or gate detail that blocks Pip. Around solid walls and roof crates, try a higher or side view that preserves [camera clearance](../../../src/game/view-clip.ts) before pushing in for a close-up.

Play after each change. The first useful comparison is a single run with follow on and off. Tune the feel from that run. The timing values are starting points.

## Try it as Pip

| Try | Watch for |
| --- | --- |
| Hold Right from spawn, then jump onto the Lookout steps. | The camera turns early enough to judge the jump. The tree stays clear of Pip, including after reset. In portrait, prioritize the first landing over fitting the whole staircase. |
| Keep Right held, drag to look back, release the drag, then reset. Repeat to the left. | Pip keeps running straight. Stop and look up. The view stays where you leave it. Steering again follows the new view. |
| Walk past each gate, turn between the practice walls and climb the crates. | Pip stays visible, the camera avoids extreme close-ups and the gates still enforce their locks. |

Try a desktop view and a narrow touch layout. If a problem appears, replay just that moment. A short clip or a focused test is useful when it explains a failure. Once the Lookout feels good, try the same camera on Meadow’s landings, Ring Isles’ moving platforms and Ember’s hazards.

## Keep iteration cheap

- **Reuse the evidence.** The December 12 walkthrough on `1f81ef6` plus the illustrated opening found a 63° change of course on drag release and eight hidden ticks on the roof jump. The local comparison is in `artifacts/game-qa/skykeep/pip-walk/`. Use roof ticks 1884–1909 for a targeted reproduction.
- **Protect progress.** Leave saves, crest IDs, jump physics and level collision alone. Use disposable storage for [replay tests](../../../src/game/diagnostics.ts). If the trial changes how recorded input behaves, flag those new recordings as incompatible with [V2 playback](../../../src/game/replay-recording.ts). Keep old recordings intact. Defer saving the camera choice and redesigning the replay format.
- **Separate tuning from milestone acceptance.** Local changes can differ from the [signed baseline](../../verification/m2-graybox-freeze.md#reopening-rule). Full campaigns in both modes, device sign-off, asset recertification, new telemetry and formal A/B studies are outside this trial. Use the existing verification process when preparing a milestone candidate.

For a quick optional check of camera, input and movement during tuning, run these tests directly from the working checkout.

```sh
node --experimental-strip-types --import ./scripts/game-test-register.mjs --test "src/game/tests/controls/*.test.ts"
```

The result to judge is the playable courtyard. Pip should stay in sight, the next jump should be clear, and players should be able to look anywhere without fighting the camera.
