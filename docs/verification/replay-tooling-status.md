# Replay/diagnostics tooling — verified local evidence

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

Date: 2026-12-11. Candidate: `130e5a1b7137adb1e9d132a497fefa6aeb952f52` on `tooling/replay-diagnostics`, after merging current `main` at `d209ae9521ecc83fb8690969f4ee09dd36b0e000`. The branch retains the M1 baseline and adds replay, session-diagnostics, and additive-course screening only; it does not change game content or tuning.

## Implemented

- Version-2 resolved-input recording, accepted UI commands, simulation-state checksums, content fingerprint, isolated-memory verification and save reload checks.
- Opt-in local recorder, downloadable JSON, bounded route and session telemetry, frame percentiles, transition submission and audio/camera resource samples.
- CLI inspection and static append-only v0.3 blueprint screening; existing V1 fixtures remain intact.
- Native regression tests included in `test:game` and browser round-trip checks wired into local `verify:m1`. No hosted CI or game content/tuning change.

## Native candidate verification

A clean native Windows checkout of `130e5a1b7137adb1e9d132a497fefa6aeb952f52` passed `npm run verify:m1` on December 11, 2026. Node v24.15.0 and npm 11.13.0 completed all 10 checks: install, typecheck, lint, full tests, game gate, production build, browser install, development smoke, production smoke, and M1 browser checks. The run finished with `passed: true` and `checkoutUnchanged: true`.

The browser summary passed all seven M1 scenarios under software WebGL: storage denial/retry and future-version preservation, touch portrait/landscape V2 replay round trips, emulated controller replay, context-loss recovery, camera, and resource lifecycle. The camera audit checked 4,902 campaign play ticks with zero violations and reviewed 13 overlap episodes. The resource fixture completed 20 transitions and five remounts with stable course counts. [Gate summary](../../artifacts/game-qa/130e5a1b7137adb1e9d132a497fefa6aeb952f52-2026-12-11T04-06-52.827Z/summary.json) · [M1 browser summary](../../artifacts/game-qa/130e5a1b7137adb1e9d132a497fefa6aeb952f52-2026-12-11T04-06-52.827Z/m1-browser-summary.json)

This native gate supersedes the earlier adapted-harness limitation for the tooling candidate itself. It is still not physical-device, hardware-performance, or formal M1 acceptance evidence.

## Earlier adapted-harness evidence

Before the native run, the initial implementation environment could not resolve GitHub or the package registry directly. Those source-adapted checks remain useful historical evidence, but are separate from the native gate above.

At `25970ee256a7c388677430fe90223ff9bd584a6a`, all eight callbacks in `replay-recording.test.ts` passed in the adapted harness: ordered touch/analog/look capture, commands and isolated saves, first-divergent input detection, invalid-recording rejection, overflow/debug-injection protection, V1-to-V2 campaign verification for 5,460 ticks and 8 unique crests, session metrics, and transition states.

At `bf4c9c084a8412df6c04ff868bd601f42ab40beb`, all three callbacks in `course-validation.test.ts` passed in the adapted harness: the current catalog, impossible gate/duplicate-ID rejection, and additive-blueprint validation with rejection of mutated originals or new intersections. The Stage 0 clean-checkout run at `7f29a07` then executed the actual v0.3 blueprint inputs and recorded matching eight-crest acquisition ticks and terminal/reloaded state.

## Still separate from tooling acceptance

Exercise the optional export panel on reference hardware, retain review of the full screenshots/traces, and continue the physical-device matrix, hardware performance budget, background-audio behavior, and completed 30-minute warmed soak. No claim of formal M1 acceptance, deployment, or physical-device certification follows from this tooling gate.
