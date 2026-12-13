# Local replay and session diagnostics

**Development-only, local, no hosted CI.** This tooling is based on the existing 60 Hz simulation and original V1 replay catalog. It adds a V2 resolved-input recording, not a new engine, playback UI, or physics change.

## Record a route on a real device

Use an isolated development checkout and disposable browser profile (never a live preview, personal save, or credentials). Pin the checkout to a clean SHA. Set `VITE_STARSTEP_REVISION` to its full Git SHA before starting Vite if you want the exported recording to carry that revision; the CLI also prints its own actual Git SHA and cleanliness. Follow the existing QA/auth-off environment setup, using a free dedicated port. On desktop or a trusted LAN test device, open:

`/?diag=1&record=1&panel=1`

Record from title; play normally using keyboard/mouse, controller or touch. The small optional QA panel saves the recording as JSON. You can omit `panel=1` and use the console:

```js
window.__starstepQA.status()
window.__starstepQA.downloadRecording()
```

Export stops the recording. To make another, reload from title using the intended test save. The recorder does not clear or seed the browser's save. For fresh-save acceptance, explicitly start in a fresh disposable profile. Do not use debug key/steer/forced-pad injection: any observed debug injection invalidates the recording. V2 records effective controls (including ordered jump edges, look, analog movement, first-tick flag), accepted UI commands, content fingerprint and per-event state checksums. It does not record raw OS events or unsampled pad taps, identities, credentials, or arbitrary browser storage. Edited files are not tamper-proof. The report is simulation evidence, not an independent attestation of physical input. Record tester/device and screenshots separately.

```sh
npm run replay:check -- path/to/starstep-replay-v2.json
npm run replay:inspect -- path/to/starstep-replay-v2.json --out artifacts/game-qa/route-inspection.json
npm run replay:inspect
```

The checker validates the recording and runs it twice in isolated memory-backed saves. It fails on different content/tuning, illegal commands, malformed input, first checksum drift, terminal mismatch or durable reload mismatch. It never mutates a browser save. The inspector defaults to the built-in V1 all-eight route; it reports mode/course transitions, crest and red counts, health, action, supports, walls, checkpoints, save warning changes and body/solid overlap episodes above 0.05 world units. Its thresholds are diagnostic, not automatic bug classification. A still-active overlap at export is explicitly reported. Save and compare outputs for geometry revisions; never weaken assertions or rewrite expected traces merely to pass.

Checksums round floating state at 1e-8 and detect divergence rather than certify authenticity; exact cross-platform math parity remains an evidence requirement. A content fingerprint is not a substitute for the source SHA. V2 is a versioned tool format, not a save migration or a contract for future physics changes. Old V1 fixtures remain intact.

### Camera behavior in a recording

Authored V1 routes and pre-follow V2 files without a `cameraMode` field keep the original steering and checksum rules. A file must match the appropriate gameplay fingerprint. Do not edit the tags, rewrite recorded snapshots or regenerate historical fixtures to force a pass.

New V2 recordings include the effective starting mode (`smart` or `free`) and a fingerprint for held-direction steering. Older players reject these files. The new reader checks the initial mode, replays `camera-smart` and `camera-free` commands from the title or pause menu, and checks the steering state at every event. `provenance.initialCamera` identifies the starting rules. The bounded tick inspector reports the active mode on each row. A changed device motion preference or saved settings change invalidates an in-progress recording. Select those preferences before recording. Camera mode changes alone are reproducible.

The camera choice is session-only. The save and preference schemas are unchanged. Rendering corrections and foreground fades never feed back into input playback. Check the rendered views separately.

## Collect M1 soak and frame evidence

Open a clean dev page with `?diag=1&panel=1` (do not use `record=1` when benchmarking). Start metrics after warmup, or use:

```js
window.__starstepQA.startTrace(false) // metrics-only
window.__starstepQA.startTrace(true)  // richer route trace; adds overhead
window.__starstepQA.downloadTrace()
```

Use only one active trace. Record a 30-minute representative traversal session. Run the separate 20-transition/5-remount lifecycle scenarios and retain their evidence; a reload ends the in-memory trace. Save each session before navigation/reload. The trace contains raw RAF intervals, executed tick count, discarded simulation time, CPU wall durations around input/simulation and render submission, p50/p95/p99/max by play/course, resource counts and sampled camera matrices/landing state, plus visibility/blur/resize/context-loss events. Do not call CPU submission duration GPU execution time. First frame may include a partial interval preceding trace start; interruptions are explicitly marked and hidden-frame time is not included in observed frame sums. Use wallElapsedMs and session records for soak duration. Resource samples are periodic (120 frames and course/mode changes), not a continuous memory profiler. Compare like-for-like scene states; counts alone do not prove a memory leak or lack of one.

Frame, recording and trace limits are bounded; overflow is visible and truncated evidence cannot be accepted as a complete run. Recording cap is 120,000 events; metrics cap 300,000 frames, roughly 41 minutes at 120 fps. Actual duration depends on frame rate. Use multiple named captures for longer or higher-refresh sessions. Profiling overhead must be reported; use metrics-only plus browser performance traces for hardware budgets. UA, viewport and GPU renderer are local metadata; attach actual device model, OS/browser version and controller model manually. Software WebGL, browser emulation and headless replay are not physical-device acceptance.

## Integration and acceptance

`npm run test:game` includes replay-recording regression tests. The normal dev smoke captures real browser events, writes V2 and session artifacts, and runs the offline verifier on each viewport. Production smoke deliberately requests `?diag=1&record=1` and checks that the QA surface is absent. All prior local `verify:m1` steps still apply. There are no GitHub Actions.

Future course authoring: use the route report to locate failure ticks and support/wall identities (course-local indices, not stable asset IDs). Add legal input replays from an empty or explicitly seeded save, assert actual crest acquisition, red count, gate access and reload, and keep focused geometry fixtures distinct from full legal routes. A successful recorded route does not prove all possible paths or mastery/checkpoint policies.

## Screen additive course blueprints before implementation

`npm run course:check` checks the current typed catalog for unique crest/coin identifiers, valid bounds and motion definitions, initial spawn/checkpoint body clearance and support, red count and optimistic count-only gate reachability. It is not a traversal or hazard-phase proof.

Extract the v0.3 blueprint package, then run:

```sh
npm run course:check -- keep path/to/data/skykeep-blueprint.json
npm run course:check -- meadow path/to/data/meadow-blueprint.json
```

The overlay validator checks the v0.3 static collision schema, unchanged solid order and bounds, added dimensions, and positive-volume intersections. After the M2 solids ship, the original `existing`/`proposed` labels still refer to the M1 blueprint baseline; the validator also checks the installed suffix. It runs the original eight-crest replay against the runtime catalog and then with only the blueprint solids temporarily installed in process memory. It fails if acquisitions, ticks or the final snapshot change. It does not install new crests, mastery rules, checkpoint ranking, returns, props, enemies, or art. Intentional changes beyond append-only additions require a new reviewed schema/fixture.

`npm run camera:m2` renders the 13 Skykeep and Meadow sightlines at both blueprint sizes. It checks the near plane, Pip's visibility against a wall, the practice lane and annex landings. The [Smart Follow checks](smart-follow.md) include both camera modes across four courses, sampled silhouette measurements and a touch-only Lookout run. Captures and JSON reports default to `artifacts/game-qa/m2-camera-<sha>/`. Use `STARSTEP_QA_DIR` to choose a separate capture directory.

The M1 browser touch and controller emulations also export and replay their effective control recordings; these remain emulated checks. Reports distinguish the recorded source revision from the checkout revision. The automated QA server supplies its exact candidate SHA.

## Inspect exact failure windows and transition timings

`npm run replay:inspect -- --ticks 1207:1211` extracts the existing campaign's bounded per-tick window (position, velocity, action, camera orientation, support/wall, collider bounds and input); append a V2 file before `--ticks` to inspect a new recording. Windows are capped at 300 ticks and 1,000 rows to avoid an unbounded dump. The V2 observer includes the first divergent event and actual resulting state. For V1, partial trace remains available when a route fails. This does not render a scene or classify a collision automatically.

Session exports now include navigation-to-first-title and first-play **render submission** milestones (not guaranteed interactive or GPU presentation times), transition records from the game-step/command boundary through the first submitted frame, world-load CPU durations, and whether a course has been visited during the current mount. A first visit is not proof of a cold network/cache. Superseded or not-yet-rendered transitions have a null first-submission time. Collect separate browser navigation/resource timings and cold-cache runs for the GDD load/transfer targets. Resource samples and export include read-only AudioContext state/mute (not audio playback correctness). The optional QA panel is collapsed by default so it does not cover the playfield during traversal.

Tick windows start at tick 1. A requested window that is not fully observed is marked incomplete and exits nonzero. A resource-probe sampling failure marks the diagnostic report truncated rather than throwing into the gameplay loop.
