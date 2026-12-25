---
name: starstep-playtest
description: Use when playtesting, smoke-testing, or debugging STARSTEP in a browser — driving the title/play/pause loop, checking movement or camera changes, capturing evidence, or when threejs-qa-release/web-game-playtest expect test hooks this repo does not have.
---

# STARSTEP playtest

STARSTEP has its own browser probes and QA scripts. Use them. Do not look for `threejs-game-director` manifests, `inspect-threejs-canvas.mjs`, or other scaffold hooks: they are not installed in this repo, and `threejs-qa-release`'s inspector will not find what it expects. The input discipline in `web-game-playtest` still applies.

## Run it

- Dev: `npm run dev` → `http://127.0.0.1:8080/`. QA scripts (`scripts/alpha-browser.mjs`, `npm run camera:m2`, `npm run ui:m2`, `npm run check:story`, `npm run check:text`, `scripts/m3-browser.mjs`) start their own server on a disposable loopback port; leave the live preview alone.
- Built output: `npm run build`, then `npm run preview` → `http://127.0.0.1:8081/`. On Windows `npm run preview:restart` exits because `scripts/preview.mjs` requires `/proc`; start `npm run preview` yourself. (`preview:restart` is Linux-sandbox-only.)
- Render smoke: `node scripts/browser-smoke.mjs http://127.0.0.1:8080/ screenshots/<name>.png`. On Windows the PNG and any `--baseline` verdict JSON must be under `screenshots/`; the script prints a JSON verdict and writes desktop, `-mobile.png`, and `.json` files. Open both screenshots — HTTP 200 is not enough.

## Debug hooks (dev server only)

Open `http://127.0.0.1:8080/?diag=1` for the QA surface. Add `&record=1&panel=1` for a replay recording and the on-screen QA panel.

- `window.__controlsTest` is mounted in every build. Always available: `snapshot()` (returns `mode`, `course`, `tick`, `x`, `y`, `z`, `vx`, `vy`, `vz`, `grounded`, `action`, `health`, `coins`, `reds`, `found`, `checkpointRank`, `support`, `wall`, and more), `getSpeed()`, `getYaw()`, `getPos()`.
- In dev builds only, `__controlsTest` also has `setKeys(codes)` and `setSteer(v)`; with `?diag=1` it adds `pose({ course, pos, camYaw?, camPitch?, support? })`, `project([x, y, z])` (CSS pixels), `holdFrame(bool)`, and `landingAnchor()`. Production has only the read methods.
- With dev + `?diag=1`: `window.__starstepQA` (`status()`, `graphics()`, `startTrace(route?)`, `stopTrace()`, `finishRecording()`, `downloadRecording()`, `downloadTrace()`), `window.__starstepFrames()` (bounded frame-time summary `{ n, p50, p95, max }`), and `window.__starstepRender()` (render counts).
- Production strips the QA hooks: `__starstepQA`, `__starstepFrames`, `__starstepRender`, `pose`, `project`, `setKeys`, and `setSteer` are absent even with `?diag=1`.
- `setKeys`, `setSteer`, `pose`, and `holdFrame(true)` invalidate a `?record=1` replay. Never use them to force a legal recording or a passing check.

## Playtest loop

1. Use a fresh isolated browser context. Wait for `window.__controlsTest?.snapshot().mode === "title"` and one `canvas`; collect `pageerror`, console errors, and failed requests.
2. Click the `Start` button (exact name) and wait for `mode === "play"`. Confirm `grounded` and record the starting position.
3. Drive real keys through the page: hold `w` to move forward and confirm `z` (or the course axis) changes. For any movement or camera change, verify **A = left and D = right while moving forward** — hold `w` + `a`, then `w` + `d`, and compare the lateral delta against the chase camera. A still frame does not prove steering.
4. Other bindings: `Space` jump, `Shift`/`c` crouch/dive, `f`/`k` attack/dive, `g`/`Enter` interact, `q`/`e` camera orbit, `r` reset camera, `Esc`/`p` pause.
5. Pause → `Resume`; confirm `mode` returns to `play` without losing the expected state. On touch viewports use the on-screen joystick and buttons.
6. Capture title, active play, and outcome under `screenshots/` (never `/tmp`). Check the whole viewport for overlays covering Pip, clipped text, blank canvas, and horizontal overflow at 390×844.
7. Read `snapshot()` before → after each input. If you changed code, replay the same route on the changed build, then smoke the built output with the dev verdict as `--baseline`.

## Gotchas

- `pose` requires active play with no pending confirm; it loads the course and invalidates recordings.
- Release `holdFrame(false)` after freezing a frame for a screenshot.
- `threejs-devtools-mcp` is for inspecting the live 3D scene (separate bridge on port 9222) and is disabled by default; `docs/opencode.md` explains how to turn it on. It is not a substitute for input-driven playtests.
- For hardware-GPU soak/M3 runs, `agent-browser` 0.45.x is installed; FFmpeg and ffprobe are on PATH for audio/film tooling.
