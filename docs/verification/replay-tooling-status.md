# Replay/diagnostics tooling — candidate evidence

Date: 2026-12-10. Development branch: `tooling/replay-diagnostics`, based on `8cca79b118b1c0a1efdb1ca89b26e189375fa1ee` (current main at task start). The base ledger records `verify:m1` passing on `a54a489`; that result does not certify this tooling branch.

## Implemented

- Version-2 resolved-input recording, accepted UI commands, simulation-state checksums, content fingerprint, isolated-memory verification and save reload checks.
- Opt-in local recorder, downloadable JSON, bounded route and session telemetry, frame percentiles, transition submission and audio/camera resource samples.
- CLI inspection and static append-only v0.3 blueprint screen; existing V1 fixtures remain intact.
- Native regression tests included in test:game and browser round-trip checks wired into local verify:m1. No hosted CI or game content/tuning change.

## Executed here

Direct GitHub and package-registry resolution are unavailable in the execution container. Source reads/writes through the authenticated GitHub connector succeeded. The following checks ran in an adapted JavaScript harness using the actual fetched TypeScript sources with annotations removed, in-memory storage and no-op audio/HUD/browser event adapters. This is not a native Node/npm, Playwright, device, GPU, audio or integration test.

At `25970ee256a7c388677430fe90223ff9bd584a6a`, all eight callbacks in replay-recording.test.ts passed in the adapted harness:
1. Ordered touch taps, analog movement, look and first-tick cadence; commands round-trip and isolated saves.
2. First altered effective input reported at the exact event.
3. Incompatible content, illegal command, arbitrary mutation fields, invalid recordings rejected.
4. Event overflow fails closed; debug injection flag sticky.
5. External save changes rejected.
6. Existing V1 campaign converted and checked through V2: all 8 unique crest IDs, 5,460 ticks, persisted/reloaded; 13 overlap episodes in route trace.
7. Session distributions, discarded time, per-course/resource samples, overflow.
8. Transition completed/superseded/pending metrics.

At `bf4c9c084a8412df6c04ff868bd601f42ab40beb`, all three callbacks in course-validation.test.ts passed in the adapted harness:
1. Existing catalog: 8 crests, all four areas reachable under optimistic count-only graph, zero static findings.
2. Duplicate global crest IDs and impossible gate thresholds detected.
3. Additive blueprint validates; original solid mutation and new intersections rejected.

The same adapted static screen accepted coordinate schedules reconstructed from the v0.3 blueprint solid tables (Skykeep 8 original + 7 additions, Meadow 15 original + 6 additions). This screen is not execution of the full blueprint JSON CLI or of new objective/checkpoint policies. Previous blueprint-stage adapted replay proof is independent evidence; run the new command on the actual extracted documents.

## Still required

Run a clean native checkout of this branch through `npm run verify:m1`, review all new browser recording and report artifacts, execute the actual blueprint inputs and exercise the optional export panel on reference hardware. Record the physical-device matrix, performance and 30-minute soak separately. The browser round-trip gate is authored, not executed here. No claim of M1 acceptance, deploy or merge. Source-level testing is not a replacement for the native gate.
