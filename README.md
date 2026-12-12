# STARSTEP

A small 3D platformer. Pip jumps, dives, and brings crests home.

The game is in `src/game`. Courses and lessons are in `src/game/levels.ts`. Movement is in `src/game/sim.ts`. The phone controls and pause card are in `src/components/game-overlay.tsx`.

The [art software guide](docs/preproduction/art-toolchain.md) lists the tools and versions used for modeling, rendering and GLB validation, with a quick check using Pip.

Crests are saved in the browser on the device that found them. M2 adds the Courtyard Trail and Lookout Lesson in Skykeep, plus Timber Trail in Meadow Rise. For Timber Trail, run across the marked launch deck and long-jump to the landing deck before picking up the crest.

Crest cards pause play until you continue or return. Meadow Rise's summit portal opens after you earn the summit crest. Its two checkpoints keep the highest rank reached on the current run; falls preserve collected coins and defeated enemies. Skykeep's facade lights a seal only after a crest has been saved and read back. A pending seal is not a promise that the crest will survive reload.

Hiding the game suspends sound and drops queued cues. Returning to the tab leaves play and sound paused until you deliberately resume play.

## Local alpha verification (no hosted CI)

Use a separate clean Git checkout of the candidate commit. Run `npm run verify:alpha` with Node 22 and npm. The command installs locked dependencies, runs typecheck, lint, the full test suite, the game/library gate, an isolated build, and desktop/portrait/landscape interaction smoke in development and production preview. It writes logs, screenshots, exit codes and commit provenance to `artifacts/game-qa/<sha>-<timestamp>/`. Install Chromium OS dependencies separately if required. A nonzero exit is a failed or blocked gate. Do not run in a checkout containing live .env files; the runner does not deploy or migrate a production database.

This gate does not establish physical-device performance, real-controller behavior or legal eight-crest completion. Record those separately according to `docs/STARSTEP-Roadmap.md` and do not advance M1 without that evidence.

### Additional alpha acceptance

Run `npm run verify:m1` in the same isolated, clean checkout to include the full eight-crest replay and additional browser checks (storage denial/retry, emulated multi-touch/controller, WebGL context recovery, background audio lifecycle, renderer transitions and remounts). Retain `m1-browser-summary.json`, `m1-resource-lifecycle.json` and screenshots with the other SHA-pinned logs. Emulated controls, synthetic visibility events and software WebGL do not satisfy the real-device matrix. See `docs/verification/m1-device-matrix.md` for the physical acceptance record.

### Local replay authoring and diagnostics

See [Replay and session diagnostics](docs/verification/replay-diagnostics.md) for opt-in live capture, offline verification, route inspection and hardware soak measurements.

Run `npm run test:game` for the input-only 11-crest M2 campaign and the original eight-crest replay. `npm run camera:m2` adds the Skykeep and Meadow rendered sightline, landing and crest dialog checks. Use the [M2 rollback procedure](docs/verification/m2-rollback-procedure.md) before testing any pre-M2 build with local saves.

See the [M2 readiness record](docs/verification/m2-candidate-readiness.md), [proposed Stage 6 interface spec](docs/superpowers/specs/2026-12-10-m2-stage6-interface-graybox.md), and [Meadow Rise gameplay-scale concept](docs/preproduction/meadow-rise-keyframe.svg). These are review materials, not milestone approval.
