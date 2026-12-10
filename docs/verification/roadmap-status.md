# M0 / M1 acceptance ledger — December 10, 2026

Baseline: main at `3509f50c7895104df0af33cb49b5bea67347446b`. Automated checks passed on `bf9f7243f35cdf59c249561398bc8016befdaef8`. This branch is not merged.

## Execution constraint

GitHub Actions is excluded. No hosted runner is required. The default branch was not changed.

`npm run verify:alpha` on a clean checkout of `bf9f7243f35cdf59c249561398bc8016befdaef8` passed: install, typecheck, lint, the full test suite, the game gate, production build, and dev plus production browser smoke. Node v22.23.3, npm 10.9.9, Linux x64. The checkout was unchanged at the end. The first run, on `280491f`, failed because the runner forced `VITE_AUTH_ENABLED=false` into unit tests and a clean checkout did not contain the auth-off config or the platform docs those tests pin. That is fixed in `bf9f724`. The PWA fixture no longer inherits the live share card; the real project root still asserts `og:title` `STARSTEP`.

Browser smoke covered desktop, portrait, and landscape. Desktop pressed Start, moved with W, paused, and resumed. Touch viewports used the same buttons and did not drive the keyboard. Software WebGL only. No physical device was used.

## Changes and evidence

| Package | Implementation in candidate | Verification | Remaining acceptance |
|---|---|---|---|
| Z1 | Local runner checks clean SHA, installs dependencies, records full tests, lint, typecheck, isolated build, dev/production browser captures | `verify:alpha` passed on `bf9f724` | Human review of the retained screenshots. Not a device matrix |
| Z2 | Read-only diagnostics, full local gate, legal physical-input replay, guarded pause-menu actions | Native `test:game` passed inside the same run. Production probe had no mutation methods | Raw device frame time and transition profiling |
| A1 | Chronological keyboard/touch aggregation, consumed-hold cancellation, held pad suppression, repeat protection | Included in the passing game gate on `bf9f724`, including 30/60/120/144 Hz taps | Physical input, stall and focus matrix |
| A2 | Intentional controller activation, menu focus wrapping/trap, pointer owner handling, background pause, guarded menu commands | Included in the passing game gate. Browser smoke paused and resumed with the on-screen button | Controller and touch menu traversal on a real device |
| A3 | Existing physics and original levels preserved; prior targeted phase tests retained | Meadow routes exercised legal movement; no complete envelope/collision suite | Movement envelopes, wall/ledge/platform/coyote/buffer/recovery matrix |
| A4 | Camera base/shake separation; conservative escape from overlapping target colliders | 2 adapted checks passed, including old inside-wall failure | Final rendered camera/near-plane tests and screenshots |
| A5 | V1 repository, protects malformed/future payloads, retry, known unique crest filtering, read-back check | 8 adapted checks passed; original future-save overwrite reproduced | Native integration, real storage denial/reload and recovery tests |
| A6 | Candidate recorded physical-key replay with legal gate entry, menu return, save/reload | Two adapted replay runs matched across 1534 ticks; two crests acquired | Six remaining legal routes, all-eight campaign, real controllers and mobile |
| A7 | Owned resource disposal, instanced buffers, per-world paint cache, context-loss/reload handling, pointer listener cleanup | Adapted ownership check passed | GPU resource plateau, 20 transitions, 5 remounts, context recovery, audio lifecycle |

## Legal progression inventory

| Crest | Candidate evidence |
|---|---|
| keep-roof | Unverified |
| meadow-summit | Adapted input-only acquisition at tick 583; native fixture pending |
| meadow-secret | Adapted input-only acquisition at tick 1463; native fixture pending |
| meadow-reds | Unverified |
| clouds-far | Unverified |
| clouds-reds | Unverified |
| ember-vault | Unverified; prior height fixture does not prove acquisition |
| ember-reds | Unverified |

The recorded route starts from an empty title save, enters Meadow twice through the actual gate, acquires the two named crests, returns through the actual pause action, and reloads in Skykeep with both crest IDs. No player-position, found-set or coin-count injection was used. The harness stripped TypeScript annotations and supplied in-memory storage, no-op audio and HUD adapters. Exact final state, reload result and acquisition sequence matched across two runs. The native regression is in `src/game/replay.test.ts`; the recorded input fixture is `src/game/alpha-route.ts`.

## Local procedure (no hosted CI)

1. Use a separate clean Git checkout of this branch and Node 22 with npm; no live .env files or production credentials.
2. Run `npm run verify:alpha`. Review logs and desktop/portrait/landscape screenshots in `artifacts/game-qa/<sha>-<timestamp>/`. Resolve failures rather than bypassing them.
3. Record each of the six remaining legal keyboard replays and expand the route test to verify all eight IDs. Validate real device traversal, menu/pause and recovery.
4. Collect actual-device frame/load and lifecycle evidence; compare against approved GDD budgets. Record all P0/P1 defects, fixes and test results.
5. Only mark M0 or M1 accepted when its complete roadmap gate has evidence. No M2 production work is authorized by this ledger.

Status: **Automated M0 checks passed on `bf9f724`. That is not a device-matrix sign-off. M1 is not accepted.** Six crests still have no legal replay. No new campaign content, art integration, engine migration, release, or merge.
