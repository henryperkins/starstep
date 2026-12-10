# STARSTEP

A small 3D platformer. Pip jumps, dives, and brings crests home.

The game is in `src/game`. Courses and lessons are in `src/game/levels.ts`. Movement is in `src/game/sim.ts`. The phone controls and pause card are in `src/components/game-overlay.tsx`.

Crests are saved in the browser on the device that found them.

## Local alpha verification (no hosted CI)

Use a separate clean Git checkout of the candidate commit. Run `npm run verify:alpha` with Node 22 and npm. The command installs locked dependencies, runs typecheck, lint, the full test suite, the game/library gate, an isolated build, and desktop/portrait/landscape interaction smoke in development and production preview. It writes logs, screenshots, exit codes and commit provenance to `artifacts/game-qa/<sha>-<timestamp>/`. Install Chromium OS dependencies separately if required. A nonzero exit is a failed or blocked gate. Do not run in a checkout containing live .env files; the runner does not deploy or migrate a production database.

This gate does not establish physical-device performance, real-controller behavior or legal eight-crest completion. Record those separately according to `docs/STARSTEP-Roadmap.md` and do not advance M1 without that evidence.

### Additional alpha acceptance

Run `npm run verify:m1` in the same isolated, clean checkout to include the full eight-crest replay and additional browser checks (storage denial/retry, emulated multi-touch/controller, WebGL context recovery, renderer transitions and remounts). Retain `m1-browser-summary.json`, `m1-resource-lifecycle.json` and screenshots with the other SHA-pinned logs. Emulated controls and software WebGL do not satisfy the real-device matrix. See `docs/verification/m1-device-matrix.md` for the physical acceptance record.

### Local replay authoring and diagnostics

See [Replay and session diagnostics](docs/verification/replay-diagnostics.md) for opt-in live capture, offline verification, route inspection and hardware soak measurements.
