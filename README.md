# STARSTEP

A small 3D platformer. Pip jumps, dives, and brings crests home.

[Design and milestones](docs/README.md) · [Art direction](docs/preproduction/Stage7-Art-Direction.md) · [Tools and tests](scripts/README.md) · [Verification records](docs/verification/README.md)

## Local playtesting

**[Priority 5 production and subsequent work](docs/verification/priority-5-production.md)** use the complete integrated M3 campaign. In Settings, open **Compare changes** to switch between Before and After on the same route. Both use all 16 crests. Keep M2 exclusively for historical regression.

Use Node 22 and npm 11. On a fresh checkout, install the locked dependencies with `npm ci`. **`npm run dev`** and **`npm run dev:m3`** open the [integrated M3 campaign](docs/verification/m3-campaign-integration.md). Explore all five areas, restore the Sunwing beacon and return for any of the 16 crests you missed. The Course Journal shows which gates are open, what each locked gate needs and which crests are saved.

For compiled 16-crest comparisons, use the [isolated integrated study build](scripts/README.md#building-and-publishing-m3). `npm run dev:ember` opens the four-area illustrated Ember study on port 8083. Named packaging and publishing remain pinned to that Ember study.

`npm run dev:m2` selects the signed 11-crest M2 game on port 8082. An unflagged local build also selects M2. Use a disposable browser profile and keep M2 on its own origin. Serving it where players have [M3 saves](docs/verification/m2-rollback-procedure.md#m3-save-v2-addendum-december-16-2026) hides their progress.

Local experiments can use uncommitted work and differ from the [signed baseline](docs/verification/m2-graybox-freeze.md#reopening-rule). Run focused checks where they help. A clean checkout, full campaigns, device reviews and milestone sign-off belong to candidate verification. You can keep iterating while those checks are outstanding.

## Project layout

| Working on | Start here |
| --- | --- |
| Game startup | [Home route](src/routes/index.tsx) → [Canvas](src/components/game-canvas.tsx) → [Game loop](src/game/game.ts) |
| Movement and camera | [Input](src/game/input.ts), [simulation](src/game/sim.ts), [camera control](src/game/camera-control.ts) and [view clipping](src/game/view-clip.ts) |
| Courses and progression | [M3 manifest](src/game/content/campaign.ts), [levels](src/game/levels.ts), [course rules](src/game/course-rules.ts) and [Save V2](src/game/save-v2.ts) |
| Menus and controls | [Overlay](src/components/game-overlay.tsx), [HUD](src/components/game/hud.tsx), [menus](src/components/game/game-menu.tsx), [touch controls](src/components/game/touch-layer.tsx) and [lessons](src/game/lessons.ts) |
| World and sound | [Renderer](src/game/render.ts), [art and models](src/game/art/), [audio](src/game/audio.ts) and [music and effects](scripts/audio/README.md) |
| Tests and troubleshooting | [Test groups](scripts/README.md#tests), [replay diagnostics](docs/verification/replay-diagnostics.md) and [rollback](docs/verification/m2-rollback-procedure.md) |

## Crests and progress

Crests are saved in the browser on the device that found them. In M3, Crown of Skykeep opens at 12 crests including Top of the Rise, Last Isle and The Vault. Save the finale crest and return home for victory; it can be your thirteenth. Keep exploring to complete the collection at 16.

Crest cards pause play until you continue or return. Meadow Rise's summit portal opens after you earn the summit crest. Its two checkpoints keep the highest rank reached on the current run. Falls preserve collected coins and defeated enemies. Skykeep's facade lights each seal after the corresponding save is confirmed. An outline marks a crest that is still pending.

Hiding the game suspends sound and drops queued cues. Returning to the tab leaves play and sound paused until you deliberately resume play.

## Touch controls

Use the left stick to move. On the right, tap **Jump** to hop or hold it for more height. Tap **Dive** while moving to dive. Hold **Dive** to crouch on the ground or pound in the air.

Slide one thumb from **Dive** onto **Jump** to long jump while running or backflip from a standstill. You can also hold Dive and press Jump with another finger. The ring and the symbol inside each button show the gesture.

## Camera

**Smart Follow** eases behind Pip on a steady run. Keep holding the same direction to run straight while you look around. Release and steer again, or turn the stick deliberately, to use the new view. Drag, use Q/E or move the right stick to orbit. Double-tap the playfield, press R or use the controller’s View button to put the camera behind Pip.

Choose **Free Camera** in Settings from the title or pause menu to turn off automatic rotation. The choice lasts until reload. Reduced motion on the device or in the game selects Free Camera while it is active. Both modes protect the view of Pip near walls and trees.

To compare them, run right from the Skykeep fountain and jump onto the Lookout steps. In Smart Follow, the next jump is to the left of the turned view. In Free Camera with the starting view, it is straight ahead. See [Smart Follow verification](docs/verification/smart-follow.md) for the routes and remaining device checks.

## Art direction

Start with the [M3 art direction](docs/preproduction/Stage7-Art-Direction.md) for Pip, interface and all five areas. The [graphics and effects reference](docs/STARSTEP-Graphics-Update.md) describes the illustrated game’s palettes, light, presets and effects. Find matched play views and remaining reviews in the [zone records](docs/zones/README.md).

[Toon A and the Meadow R2 shot](docs/preproduction/stage7/owner-decisions.md#priority-5-material-and-meadow-reference) are settled. [Both ART-02 gates remain open](docs/preproduction/stage7/phase-acceptance.json). The [art software guide](docs/preproduction/art-toolchain.md) covers Blender 5.3 and GLB validation.

## Local alpha verification (no hosted CI)

Run `npm run verify:alpha` with Node 22 and npm in a separate, clean checkout of the candidate without live environment files. The [candidate guide](docs/verification/README.md#checking-a-candidate) explains what the alpha, M1 and M2 checks cover, which files to keep and where to record device results.
