# STARSTEP

A small 3D platformer. Pip jumps, dives, and brings crests home.

The game is in `src/game`. Courses and lessons are in `src/game/levels.ts`. Movement is in `src/game/sim.ts`. The phone controls and pause card are in `src/components/game-overlay.tsx`.

Start with the [art direction guide](docs/preproduction/Stage7-Art-Direction.md) for Pip, the courses and the [owner’s review criteria](docs/preproduction/stage7/owner-decisions.md#playable-art-acceptance). The [approved v0.4.1 amendment](docs/preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) requires material and playable-art qualification. [Both ART-02 gates remain open](docs/preproduction/stage7/phase-acceptance.json). The [art software guide](docs/preproduction/art-toolchain.md) covers Blender 5.3 and GLB validation. The [Skykeep horizon comparison](docs/preproduction/skykeep-opening/README.md#horizon-study) is an optional study. The regular game uses a procedural sky.

Crests are saved in the browser on the device that found them. M2 adds the Courtyard Trail and Lookout Lesson in Skykeep, plus Timber Trail in Meadow Rise. For Timber Trail, run across the marked launch deck and long-jump to the landing deck before picking up the crest.

Crest cards pause play until you continue or return. Meadow Rise's summit portal opens after you earn the summit crest. Its two checkpoints keep the highest rank reached on the current run; falls preserve collected coins and defeated enemies. Skykeep's facade lights a seal only after a crest has been saved and read back. A pending seal is not a promise that the crest will survive reload.

Hiding the game suspends sound and drops queued cues. Returning to the tab leaves play and sound paused until you deliberately resume play.

## Camera

**Smart Follow** eases behind Pip on a steady run. Keep holding the same direction to run straight while you look around. Release and steer again, or turn the stick deliberately, to use the new view. Drag, use Q/E or move the right stick to orbit. R, Cam or the controller’s View button puts the camera behind Pip.

Choose **Free Camera** in Settings from the title or pause menu to turn off automatic rotation. The choice lasts until reload. Reduced motion on the device or in the game selects Free Camera while it is active. Both modes protect the view of Pip near walls and trees.

To compare them, run right from the Skykeep fountain and jump onto the Lookout steps. In Smart Follow, the next jump is to the left of the turned view. In Free Camera with the starting view, it is straight ahead. See [Smart Follow verification](docs/verification/smart-follow.md) for the routes and remaining device checks.

## Local playtesting

With Node 22 and dependencies installed, run `npm run dev` from the working checkout. Play the section you changed, adjust it and try it again. Use a disposable browser profile for experiments that might change player progress.

Local experiments can use uncommitted work and differ from the [signed baseline](docs/verification/m2-graybox-freeze.md#reopening-rule). Run focused checks where they help. A clean checkout, full campaigns, device reviews and milestone sign-off belong to candidate verification. You can keep iterating while those checks are outstanding.

## Local alpha verification (no hosted CI)

Use a separate clean Git checkout of the candidate commit. Run `npm run verify:alpha` with Node 22 and npm. The command installs locked dependencies, runs typecheck, lint, the full test suite, the game/library gate, an isolated build, and desktop/portrait/landscape interaction smoke in development and production preview. It writes logs, screenshots, exit codes and commit provenance to `artifacts/game-qa/<sha>-<timestamp>/`. Install Chromium OS dependencies separately if required. A nonzero exit is a failed or blocked gate. Do not run in a checkout containing live .env files; the runner does not deploy or migrate a production database.

This gate does not establish physical-device performance, real-controller behavior or legal eight-crest completion. Record those separately according to `docs/STARSTEP-Roadmap.md` and do not advance M1 without that evidence.

### Additional alpha acceptance

Run `npm run verify:m1` in the same isolated, clean checkout to include the full eight-crest replay and additional browser checks (storage denial/retry, emulated multi-touch/controller, WebGL context recovery, background audio lifecycle, renderer transitions and remounts). Retain `m1-browser-summary.json`, `m1-resource-lifecycle.json` and screenshots with the other SHA-pinned logs. Emulated controls, synthetic visibility events and software WebGL do not satisfy the real-device matrix. See `docs/verification/m1-device-matrix.md` for the physical acceptance record.

### Local replay authoring and diagnostics

See [Replay and session diagnostics](docs/verification/replay-diagnostics.md) for opt-in live capture, offline verification, route inspection and hardware soak measurements.

Run `npm run test:game` for both camera modes, the input-only 11-crest campaigns and the original replay routes. `npm run camera:m2` checks the four courses in the renderer, measures Pip’s silhouette, compares both touch-only Lookout climbs and checks the HUD. `npm run ui:m2` covers camera selection and reduced motion in development and in the local production build. Use the [M2 rollback procedure](docs/verification/m2-rollback-procedure.md) before testing any pre-M2 build with local saves.

See the [M2 readiness record](docs/verification/m2-candidate-readiness.md), [proposed Stage 6 interface spec](docs/superpowers/specs/2026-12-10-m2-stage6-interface-graybox.md) and [conditional Meadow Rise reference](docs/preproduction/stage7/owner-decisions.md#conditional-d8-acceptance). The [earlier Meadow concept](docs/preproduction/meadow-rise-keyframe.svg) is a staging study only.
