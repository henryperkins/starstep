# STARSTEP

A small 3D platformer. Pip jumps, dives, and brings crests home.

[Design and milestones](docs/README.md) · [Art Production Contract v0.5](docs/preproduction/STARSTEP-Art-Production-Contract-v0.5.md) · [Stage 7 art references](docs/preproduction/Stage7-Art-Direction.md) · [Tools and tests](scripts/README.md) · [Verification records](docs/verification/README.md)

## Local playtesting

The integrated M3 campaign is the only game. Start in Skykeep, travel through Meadow Rise, Ring Isles and Ember Stair, and finish in Crown of Skykeep. Collect 13 crests to win or all 16 to complete the collection. Every entry loads the illustrated environments, production Pip and Save V2.

Use Node 22.24 and npm 11. On a fresh checkout run `npm ci`, then `npm ci --prefix scripts/stage7-assets --ignore-scripts` for offline validation. Use `npm run dev` to play and `npm run build` followed by `npm run preview` to check the built game. The default development address is [the game](http://127.0.0.1:8080/) and the preview address is [the build](http://127.0.0.1:8081/). An old or modified build will be refused. Rebuild from the intended revision.

Iterate with `npm run qa:quick`. Finish a feature with `npm run qa:standard` for the integrated test suites, technical assets, build and paired browser smoke tests. Reserve `npm run verify:release` for explicit certification. Use a disposable browser profile on a fresh test origin. Keep player data on its original origin and never use it as test input.

## Project layout

| Working on | Start here |
| --- | --- |
| Game startup | [Home route](src/routes/index.tsx) → [Canvas](src/components/game-canvas.tsx) → [Game loop](src/game/game.ts) |
| Movement and camera | [Input](src/game/input.ts), [simulation](src/game/sim.ts), [camera control](src/game/camera-control.ts) and [view clipping](src/game/view-clip.ts) |
| Courses and progression | [Levels](src/game/levels.ts), [course rules](src/game/course-rules.ts), [crest IDs](src/game/catalog.ts) and [Save V2](src/game/save-v2.ts) |
| Menus and controls | [Overlay](src/components/game-overlay.tsx), [HUD](src/components/game/hud.tsx), [menus](src/components/game/game-menu.tsx), [touch controls](src/components/game/touch-layer.tsx) and [lessons](src/game/lessons.ts) |
| World and sound | [Renderer](src/game/render.ts), [art and models](src/game/art/), [audio](src/game/audio.ts) and [music and effects](scripts/audio/README.md) |
| Tests and troubleshooting | [Test groups](scripts/README.md#tests), [input playback](scripts/replay-tool.mjs) and [save and device checks](docs/verification/README.md) |

## Crests and progress

Save V2 stores progress and settings in this browser on this origin. A valid earlier save is read into the current format, including access to previously unlocked courses. Its original records stay intact. Corrupt, unsupported or inaccessible data can block confirmation. Keep the original browser profile and use Retry save after storage recovers. A new device or site origin has separate storage.

For Timber Trail, run across the marked deck and long-jump to the landing before picking up the crest.

Crest cards pause play until you continue or return. Meadow Rise's summit portal opens after you earn the summit crest. Its two checkpoints keep the highest rank reached on the current run. Falls preserve collected coins and defeated enemies. Skykeep's facade lights a seal only after a crest has been saved and read back. A pending seal is not a promise that the crest will survive reload.

Hiding the game suspends sound and drops queued cues. Returning to the tab leaves play and sound paused until you deliberately resume play.

## Touch controls

Use the left stick to move. On the right, tap **Jump** to hop or hold it for more height. Tap **Dive** while moving to dive. Hold **Dive** to crouch on the ground or pound in the air.

Slide one thumb from **Dive** onto **Jump** to long jump while running or backflip from a standstill. You can also hold Dive and press Jump with another finger. The ring and the symbol inside each button show the gesture.

## Camera

**Smart Follow** eases behind Pip on a steady run. Keep holding the same direction to run straight while you look around. Release and steer again, or turn the stick deliberately, to use the new view. Drag, use Q/E or move the right stick to orbit. Double-tap the playfield, press R or use the controller’s View button to put the camera behind Pip.

Choose **Free Camera** in Settings from the title or pause menu to turn off automatic rotation. The choice lasts until reload. Reduced motion on the device or in the game selects Free Camera while it is active. Both modes protect the view of Pip near walls and trees.

To compare them, run right from the Skykeep fountain and jump onto the Lookout steps. In Smart Follow, the next jump is to the left of the turned view. In Free Camera with the starting view, it is straight ahead. See [Smart Follow verification](docs/verification/smart-follow.md) for the routes and remaining device checks.

## Art direction

Start with the [art direction guide](docs/preproduction/Stage7-Art-Direction.md) for Pip, the courses and the [owner’s review criteria](docs/preproduction/stage7/owner-decisions.md#playable-art-acceptance). The [approved v0.4.1 amendment](docs/preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) requires material and playable-art qualification. [Both ART-02 gates remain open](docs/preproduction/stage7/phase-acceptance.json). The [art software guide](docs/preproduction/art-toolchain.md) covers Blender 5.3 and GLB validation. The [Skykeep horizon comparison](docs/preproduction/skykeep-opening/README.md#horizon-study) is an optional study. The regular game uses a procedural sky.
