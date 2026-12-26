# Integrated replay diagnostics

Use `npm run replay:check` to record and replay four input journeys through the complete campaign in local synthetic storage. Use `npm run replay:inspect` for per-action counts. Append `-- path/to/recording.json` to check a specific integrated recording. Neither command opens a player profile. Recording format 3 and Save V2 have different purposes.

[The verifier](../../src/game/m3-replay.ts) uses the integrated simulation, input, campaign writer and ending director. [The journeys](../../src/game/m3-routes.ts) cover mixed objectives, no reds, no mastery and completionist play. Check the manifest version, content fingerprint, digests, checkpoint events and interruption boundaries. Treat a changed input or content digest as a review finding. Never replace the [campaign proposal](m3-campaign-freeze.json) to make a run pass.

Use [the browser matrix](../../scripts/m3-browser.mjs) for actual keyboard, touch, camera, HUD, storage and course loads. Check the verified build and real loaded game through the current [verification guide](README.md). The [device server](../../scripts/device-harness/server.mjs) and [desktop soak](../../scripts/desktop-soak/run.mjs) cover separate hardware measurements.

## Performance workflow

Start with a clean, isolated candidate and approved production assets. Use a fresh browser profile. Run `npm run budget:measure -- --candidate . --runs 7` and preserve the measured output, digest and raw samples. Use `npm run budget:traversal -- --budget <report>` only with a passing measurement report from that exact build. Use `npm run soak:desktop -- --candidate . --cli <agent-browser-path>` for the instrumented development soak. Verify the real renderer and explicitly separate its results from production timings.

Rehearse `npm run device:serve -- --candidate . --host 127.0.0.1 --no-build` on a previously verified build. Follow the [physical evidence requirements](priority-4-m3.md#physical-evidence) on actual hardware. Do not put save contents in logs.
