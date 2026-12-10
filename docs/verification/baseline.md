# Baseline, 2026-12-10

Node v22.23.3, npm 10.9.9, Linux x86_64. `@tanstack/react-start` 1.168.60. `npm ci` was not re-run. This workspace has no `.git`, so the local SHA is unavailable. GitHub Actions will record `github.sha` when `.github/workflows/game-ci.yml` runs. That workflow has not been executed.

## Correctness gate

`node scripts/game-verify.mjs` runs `typecheck`, `test:lib`, and `test:game`. It prints the SHA when `GITHUB_SHA` or git is available. It does not measure frame time.

| Command | Result |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm run test:lib` | 59/59 pass |
| `npm run test:game` | 23/23 pass |
| `npm run build` | Pass. Migration skipped because `DATABASE_URL` is unset. |
| Dev and production smoke | Pass. Title visible, canvas present, no console errors, no horizontal overflow. Production text matches dev. |
| `npm test` as one command | Not re-run. Still expected to stop on 8 inherited PWA failures: injector writes `og:title` `STARSTEP`, fixtures expect `Hello World`. |
| `npm run lint` | Not re-run as a whole. Edited game files are clean. The empty block in `src/lib/app-data/client.server.ts` is unchanged scaffold. |

The game gate was red before two fixes that are not physics retunes:

- The Ember vault script started at `z = -34`, under the lip, and a jump stopped at `y = 4.969`. It now starts at `z = -32`, in the open shaft. Same inputs, same `TUNE`.
- `instanceof HTMLElement` threw in Node, so the session-cancel test never ran. The check is skipped only when `HTMLElement` is undefined.

## Diagnostics

Production build calls the probe with `false`. On `?diag=1` the live keys are `getYaw`, `getSpeed`, `getPos`, `snapshot`. `setKeys` and `setSteer` are absent. The frame log is absent. No page errors. Recorded in [production-probe.json](production-probe.json).

Dev with `?diag=1` does expose `setKeys` and `setSteer`. Replay tests run one script twice and require the same snapshot. A wrong expected crest fails the gate.

## Frame sample — not a device budget

[frame-sample.json](frame-sample.json). Headless Chromium 156, SwiftShader, 1280×800, device pixel ratio 1, 2 cores. First 18 animation frames after load, raw intervals in seconds:

| n | p50 | p95 | max | draw calls | triangles | geometries | textures |
|---|---|---|---|---|---|---|---|
| 18 | 0.700 | 0.933 | 4.800 | 111 | 13180 | 76 | 15 |

A later idle capture on the same renderer, after the scene was already running, kept 110 frames once the first 10 were dropped: min 400 ms, p50 583 ms, p95 650 ms, max 733 ms, and all 110 were over 50 ms. The simulation clock advanced 6.55 s while those frames were taken, because a frame is allowed at most four 60 Hz steps. An empty animation callback on a fresh page in the same browser stayed near 16.7 ms. The slow series is this game on SwiftShader, not the idle scheduler. Recorded in [frame-sample-steady.json](frame-sample-steady.json).

GDD §11 budgets are not ratified. This is software WebGL, not a phone or desktop GPU. No 20-transition memory soak was run.

## Not done

A2 menu navigation across keyboard, pad, and touch. Legal collection of all eight crests. Save-failure UI. GPU soak. Device matrix. GitHub execution of the new workflow.
