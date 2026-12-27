# Tools and tests

[Game and source map](../README.md) · [Project guide](../docs/README.md) · [Verification and acceptance](../docs/verification/README.md)

## One integrated campaign

Use Node 22.24 and npm 11. Run `npm ci` and `npm ci --prefix scripts/stage7-assets --ignore-scripts` on setup or when the corresponding dependencies change. For browser checks install Playwright Chromium and make native `agent-browser` available for input journeys. The Windows Codex harness provides these tools. Use disposable profiles and fresh test origins.

| Command | Scope |
| --- | --- |
| `npm run dev` | The complete illustrated game, production Pip and Save V2 on port 8080 |
| `npm run build` | Build the same entry, check the home page module graph and Pip, and record output digests. Local builds use `.output`. The hosted build uses the same command. |
| `npm run preview` | Check the build receipt and digests, then serve the local production output on 8081 |
| `npm run qa:quick` | Incremental types, cached lint, changed-file tests and a standing campaign, course and Save V2 check. No production build or full replays. |
| `npm run qa:standard` | Type checking, lint, three regression suites, four legal replays and courses within those suites, technical assets, renderer, one verified build and paired desktop/mobile smoke. |
| `npm run verify:release` | Explicit certification only. Adds the full Chrome matrix including its own smoke, review tests, production art and Pip approval and formal campaign comparison. [Hardware, performance and owner evidence](../docs/verification/README.md#release-only) remain separate requirements. |

`dev:m3` and `build:m3` use the normal entry. `verify:m3` and `verify:game` are Standard aliases. Remove old stage, art, entry and profile flags if the [entry guard](game-entry.mjs) rejects a local environment. Do not use historical build instructions. A diagnostic must operate within the full campaign.

For measured checks use a clean local copy of the intended revision with the lockfiles installed, no Git remote, project link or environment files, and no linked database. Keep development changes in place in the source checkout. [The workflow](../.github/workflows/integrated.yml) shows the CI sequence. Do not publish a diagnostic build.

## Tests

Use Quick for the current diff, including staged and new files. Add focused tests for indirect risks. Choose Standard at completion. Use `npm run check:game` for a fresh full game suite with types and lint, or `npm test` for all three technical suites without the browser. Do not stack equivalent checks.

The default uses five game test workers when Node sees at least 16 CPUs and four on smaller machines. `npm run check:game -- --full-speed` lets Node choose the worker count. More workers can slow down CPU-heavy tests.

Every run discovers the current files and tests each in a separate process. The previous timings put the longest files first. Local caches live under `node_modules/.cache/`. On Node 22, workers share the output of Node's type stripping by source content and Node version. On a cache miss you may see an experimental API warning. Standard can reuse successful local simulation results when the working files, test inputs, toolchain and settings match. CI and release always rerun simulations. `STARSTEP_QA_FRESH=1` requests fresh simulations. `STARSTEP_FORCE_BUILD=1` requests a rebuild. Local build reuse checks the input and environment fingerprints and both output digests. Live smoke, storage isolation, cold starts and real restarts remain independent.

`npm test` runs these three suites in order. Node discovers files recursively, so a new test that follows the naming pattern needs no entry in `package.json`.

| Command | Files | Use for |
| --- | --- | --- |
| `npm run test:scripts` | `scripts/**/*.test.mjs` | Platform scripts, browser helpers, audio and asset tools |
| `npm run test:lib` | `src/lib/**/*.test.ts` | Shared libraries, authentication helpers and preview paths |
| `npm run test:game` | `src/game/**/*.test.ts` | Simulation, presentation, camera modes and the 16-crest campaign |

### Choosing a game test

| Group | Coverage |
| --- | --- |
| [Controls](../src/game/tests/controls/) | Input, movement, camera and Smart Follow |
| [Interface](../src/game/tests/interface/) | HUD, bridge, lessons, journal, menus, preferences, settings and contrast |
| [Runtime](../src/game/tests/runtime/) | Audio, resource cleanup, sessions, saves, replay and recording |
| [Simulation](../src/game/tests/simulation/) | Collision, course validation and rules, movement and progression regressions |
| [Art](../src/game/art/) | Pip’s rig and terrain geometry, alongside the renderer modules |
| [Campaign](../src/game/) | [All four paths](../src/game/m3-replay.ts), [Save V2](../src/game/tests/runtime/save-v2.test.ts) and [courtyard geometry](../src/game/courtyard-geometry.test.ts) |

## Gameplay checks

| Task | Command |
| --- | --- |
| Synthetic migration, concurrency, interruption and safe retry | `npm run test:migration` |
| Courses, objectives, gates, geometry, portals and assets | `npm run course:check` |
| Deterministic journeys and event counts | `npm run replay:check` and `npm run replay:inspect`. See [replays](../docs/verification/replay-diagnostics.md). |
| Development and production desktop and phone screenshots | After building, `npm run smoke:game`. Inspect both pairs. |
| Gate walk, touch, rotation and jumping | `npm run play:game` in a clean QA copy with a verified build |
| Full desktop and mobile development and preview matrix | `npm run verify:browser` builds first. Add `-- --reuse` only for a verified build of that revision. The matrix is a technical check and includes its own smoke. |
| Check the journal, reward card, prompts, credits, victory and collection at enlarged text | `npm run check:text` opens each card in the 16-crest game at 100%, 125%, 150% and 200% text and at phone zoom, and fails if words or buttons are lost. Add `-- --only journal` for one card, `--visit "credits"` for one way of playing, `--moments` to leave out the display sizes, `--shots` for pictures or `--url` for a game that is already running |
| Walk up to everybody in the story and hear them out | `npm run check:story` plays a new game, a save after Top of the Rise, an older save after the Vault and the Before view on seven screens. It checks who is there, their signs, every bubble with its recording, the picture, Pip’s answer, the title line, the notes and the letter. Set `STARSTEP_QA_GPU=1` to draw with the graphics card. It’s much faster, and most computers are too slow without it to show Pip’s answer. Add `-- --screens 390x844` for one screen, `--shots` for pictures or `--url` for a development server that is already running |
| Endurance startup only | `npm run soak:desktop -- --candidate . --init-only` on an isolated candidate. Exercises mounted campaign completion and V2 reload, then exits with separate initialization evidence. |
| Physical devices, timing and stability | `npm run device:serve`, `npm run budget:measure`, `npm run budget:traversal` and `npm run soak:desktop`. Follow [hardware requirements](../docs/verification/README.md#physical-hardware-and-budgets) and use the same candidate throughout. |

## Art and audio tools

- [Skykeep tools](skykeep/) include `node scripts/skykeep/pack.mjs --check`. This and `npm run asset:check` enforce the [v0.5](../docs/preproduction/STARSTEP-Art-Production-Contract-v0.5.md) 3,000,000-byte unique Skykeep pool, including inline and deferred artwork. Put new exports under `src/game/art/assets/skykeep/`. The [limits](art-contract.mjs) distinguish exported files from actual compressed downloads. Use `node scripts/skykeep/yard-texture.mjs` to compare the yard WebP with its source.
- On a verified isolated candidate, `npm run budget:measure -- --candidate .` records title, play, art-ready and settled startup. Check `startupBudget` against 5,000,000 bytes. Pass the resulting report to `npm run budget:traversal -- --budget <budget-summary.json>` for per-doorway transfers (6,000,000 bytes per additional uncached course), frame timings and diagnostic scene warnings. Use `traversal.json` for measured course totals, including the proxy’s worker traffic. `diagnostics.json` reports peak submitted triangles and draws by area and effective preset. The first 60 setup frames per area cannot establish worst-case cost in unvisited rooms. Check those views separately. [Hardware and budget evidence](../docs/verification/README.md#physical-hardware-and-budgets) remains separate from Standard.
- The [audio guide](audio/README.md) covers source files, reproduction and playback checks.
- `npm run test:assets` exercises the offline [validators and renderer](stage7-assets/README.md). `npm run asset:check` checks the current Pip manifest, source and rights evidence, rig, clips, geometry, textures, runtime binding and model validity. `npm run release:art` and `npm run freeze:m3` are reserved for explicit approval reviews or certification.

Keep local reports under `artifacts/game-qa/` and preview captures under `screenshots/`. Preserve failed findings and evidence identities separately for each build.
