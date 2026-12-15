# Phase 1 graphics

Local verification on December 14–15, 2026, Central time. The final checks cover the Phase 1 changes on top of `16db9b3b4e851f33ba0cd5485855831254ae93d4`, which includes the touch control update. The [signed graybox](m2-graybox-freeze.md) is still the movement and replay reference.

Phase 1 adds higher rendering resolution and sharper textures, stabilized shadows and revised lighting, surface contact shading, and Performance, Balanced and High presets. Balanced preserves the original limits and lighting for existing callers.

## Presets and defaults

- The regular game defaults to Balanced. `VITE_STARSTEP_GRAPHICS_DEFAULT=high` or `node scripts/skykeep/portable.mjs --graphics` makes High the default for the standalone preview build (`artifacts/game-qa/graphics-phase1/STARSTEP-Graphics.html`, ignored by Git).
- The saved preference uses the `starstep-graphics-v1` key with `{"v":1,"preset":"performance" | "balanced" | "high"}`. A damaged value falls back to the build default; a newer version is left untouched; unavailable storage locks the choices and explains why. Selections apply on the next launch.
- A failed High boot can retry in Balanced for that session (`safeBoot`) without overwriting the saved choice. Limited devices report the fallback instead of promising “Next launch · High” forever.

## Rendering behavior

- High raises the desktop drawing buffer up to a 4K pixel budget, enables antialiasing and 8× anisotropic filtering, and uses a 16-stop toon ramp. Performance reduces pixels, shadow size and filtering; Balanced keeps the original 8-stop ramp and settings.
- High snaps the shadow camera target to the light-space texel grid, adds a meadow contact AO map through `uv1` channel 1, and deepens carved surface shading without extra draw calls. Resizing changes only the drawing-buffer ratio and limit reporting; the chosen materials and context stay for the run.
- Storage, fallback copy, resize reporting and the AO chart layout have unit coverage in `src/game/tests/runtime/graphics.test.ts`. The Graphics panel, persistence, denied storage and limited-device fallback have browser scenarios in `scripts/m2-ui-check.mjs`.

## Verification

- `npm test`: 896 passed (545 script, 59 library, 292 game tests).
- `npm run typecheck`, `npm run build`: passed.
- `npm run freeze:graybox`: unchanged; 4 courses and 14 legal replays. `npm run course:check`: passed.
- `npm run ui:m2`: development and production interface scenarios passed, including the Graphics preset, denied-storage and limited-device fallback cases.
- `node scripts/skykeep/portable.mjs --graphics`: rebuilt the standalone High preview.

The local evidence directory `artifacts/game-qa/graphics-phase1/` is ignored by Git. Earlier full-run hashes in `verified-phase1.json` describe the initial Phase 1 candidate, not this follow-up tree.

## Remaining limits

High still uses a fixed pixel budget with no adaptive frame-time step-down. Performance on lower-end integrated GPUs, physical iOS Safari and Android Chrome remains a separate measurement and tuning pass. The fallback paths and unit/browser coverage above address the code-review findings; they do not replace that hardware validation.
