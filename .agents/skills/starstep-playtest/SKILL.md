---
name: starstep-playtest
description: Use when playtesting, smoke-testing, or debugging STARSTEP in a browser — driving the title/play/pause loop, checking movement or camera changes, capturing evidence, or when threejs-qa-release/web-game-playtest expect test hooks this repo does not have.
---

# STARSTEP playtest

STARSTEP has its own browser probes and QA scripts. Use them. Do not look for `threejs-game-director` manifests, `inspect-threejs-canvas.mjs`, or other scaffold hooks: they are not installed in this repo, and `threejs-qa-release`'s inspector will not find what it expects. The input discipline in `web-game-playtest` still applies.

## Verify the integrated campaign

Read [the current test guide](../../../scripts/README.md). Use the STARSTEP preflight skill when the Windows harness is installed. Tool discovery alone is insufficient. Require the candidate runtime check and a matching build receipt for evidence. Only the integrated illustrated campaign runs. Reject a wrong campaign, stale digest, partial course list, different crest ID, unverified actor or wrong save version.

Use `npm run dev`, `npm run build` and `npm run preview`. Run `npm run smoke:game` after building for paired desktop and mobile evidence. Do this in a separate checkout if another session is working. Never serve archived output or touch the owner's browser storage. On this host the harness can prepare an isolated clean revision, smoke both targets and verify a save across an actual Chrome restart.

In a fresh session expect campaign `m3-16`, stage `integrated`, treatment `illustrated`, ordered courses `keep, meadow, clouds, ember, crown` and the exact 16 IDs in the campaign definition. Verify the production GLB against `qa/pip-import.json`, `data-pip-model="production"`, the actor digest, and `data-save-version="2"`. Inspect course-specific art readiness after each transition.

## Debug hooks

Use `window.__controlsTest.snapshot()` to read the mode, course, pose, support, progress and warnings. The optional `?diag=1` development tools allow explicit placement, projection, frame holding and traces. Release a held frame after capture. A placed diagnostic cannot establish a legal route. Use `npm run replay:check` for input-driven simulation, `npm run play:game` for the Skykeep gate and `npm run verify:browser` for the complete Chrome matrix on a clean isolated checkout.

## Playtest loop

1. Use a fresh isolated browser context. Wait for `window.__controlsTest?.snapshot().mode === "title"` and one `canvas`; collect `pageerror`, console errors, and failed requests.
2. Click the `Start` button (exact name) and wait for `mode === "play"`. Confirm `grounded` and record the starting position.
3. Drive real keys through the page: hold `w` to move forward and confirm `z` (or the course axis) changes. For any movement or camera change, verify **A = left and D = right while moving forward** — hold `w` + `a`, then `w` + `d`, and compare the lateral delta against the chase camera. A still frame does not prove steering.
4. Other bindings: `Space` jump, `Shift`/`c` crouch/dive, `f`/`k` attack/dive, `g`/`Enter` interact, `q`/`e` camera orbit, `r` reset camera, `Esc`/`p` pause.
5. Pause → `Resume`; confirm `mode` returns to `play` without losing the expected state. On touch viewports use the on-screen joystick and buttons.
6. Capture title, active play, and outcome under `screenshots/` (never `/tmp`). Check the whole viewport for overlays covering Pip, clipped text, blank canvas, and horizontal overflow at 390×844.
7. Read `snapshot()` before → after each input. If you changed code, replay the same route on the changed build, then smoke the built output with the dev verdict as `--baseline`.

Follow the real-device skill for physical evidence. Preserve failures and distinguish emulated touch, synthetic saves, physical checks and owner approval. The browser suite needs the pinned native agent-browser CLI and hardware Chrome. Use Chrome DevTools MCP with a disposable profile for diagnosis. Leave tracing off when measuring frame times.
