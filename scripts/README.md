# Tools and tests

[Game and source map](../README.md) · [Project guide](../docs/README.md) · [Candidate checks](../docs/verification/README.md#checking-a-candidate)

Run commands from the project root. The [npm scripts](../package.json) group development and build commands, tests, gameplay checks, device tools and candidate verification.

## Building and publishing M3

[Local development](game-entry.mjs) opens the [integrated five-area campaign](../docs/verification/m3-campaign-integration.md). The [release pin](game-build.mjs) stays on illustrated Ember. Explicit study flags must be paired and cannot be combined with a campaign selection.

| Command | What it does |
| --- | --- |
| `npm run dev` or `npm run dev:m3` | Full illustrated M3 with Save V2 on port 8080. |
| `npm run dev:m2` | Signed M2 with Save V1 on loopback port 8082. |
| `npm run dev:ember` | Illustrated Ember study with Save V2 on loopback port 8083. |
| `npm run build:m3` | Builds a fresh copy in `.vercel/output` and verifies the game served by its home page. |
| `npm run preview` | Serves the latest root build. Run `build:m3` first for Ember. |
| `npm run deploy:m3 -- --dry-run` | Rebuilds, copies and checks the upload locally. No Vercel login or upload is involved. |
| `npm run deploy:m3` | **Publishes to production.** Rebuilds and checks a private snapshot, then uploads that snapshot to the linked project. |

Before publishing, confirm the existing STARSTEP project and its live address. The [publisher](m3-release.mjs) requires a Vercel login and an existing `.vercel/project.json` link or both `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`. If both sources are present they must agree. An unlinked checkout can still rehearse the release. The publisher uses a pinned [Vercel CLI for prebuilt deployments](https://vercel.com/docs/cli/deploy#prebuilt).

The verifier follows the home page's game imports and checks the stage, art, illustration chunks, M3 campaign and Save V2. [Vercel source builds](https://vercel.com/docs/project-configuration/vercel-json#buildcommand) use `build:m3` through [vercel.json](../vercel.json). The build rejects a plain hosted build. Dashboard rollbacks and manual uploads of older files bypass these repository checks. Keep every [V2 player origin](../docs/verification/m2-rollback-procedure.md#m3-save-v2-addendum-december-16-2026) on a V2-aware release.

An unflagged local `build` still selects M2 and writes to `.output`. The integrated entry is restricted to local development. Older [Ember study commands](../docs/verification/m3-d14-ember-study.md) with explicit flags keep their own output and preview under `artifacts/game-qa/ember-<art>/`. When advancing the player build, update the stage selection, verifier and release tests together.

## Tests

For a local game edit, run **`npm run check:game`**. It runs incremental type checking, ESLint with content caching, and the full game test suite in parallel. It reports each result and elapsed time, then exits with a failure if any check failed. Use `npm test` for the script and library suites as well.

The default uses five game test workers when Node sees at least 16 CPUs and four on smaller machines. `npm run check:game -- --full-speed` lets Node choose the worker count. More workers can slow down CPU-heavy tests.

Every run discovers the current files and tests each in a separate process. The previous timings put the longest files first. Local caches live under `node_modules/.cache/`. On Node 22, workers share the output of Node's type stripping by source content and Node version. On a cache miss you may see an experimental API warning. Test results are never reused.

`npm test` runs these three suites in order. Node discovers files recursively, so a new test that follows the naming pattern needs no entry in `package.json`.

| Command | Files | Use for |
| --- | --- | --- |
| `npm run test:scripts` | `scripts/**/*.test.mjs` | Platform scripts, browser helpers, audio and asset tools |
| `npm run test:lib` | `src/lib/**/*.test.ts` | Shared libraries, authentication helpers and preview paths |
| `npm run test:game` | `src/game/**/*.test.ts` | Simulation, presentation, camera modes and the eight- and eleven-crest campaigns |

### Choosing a game test

| Group | Coverage |
| --- | --- |
| [Controls](../src/game/tests/controls/) | Input, movement, camera and Smart Follow |
| [Interface](../src/game/tests/interface/) | HUD, bridge, lessons, journal, menus, preferences, settings and contrast |
| [Runtime](../src/game/tests/runtime/) | Audio, resource cleanup, sessions, saves, replay and recording |
| [Simulation](../src/game/tests/simulation/) | Collision, course validation and rules, phase and Stage 6 regressions |
| [Art](../src/game/art/) | Pip’s rig and terrain geometry, alongside the renderer modules |
| [M2 scenarios](../src/game/) | [Camera campaign](../src/game/camera-campaign.test.ts), [geometry](../src/game/geometry-m2.test.ts), [Skykeep](../src/game/skykeep-b1.test.ts), [Meadow](../src/game/meadow-b1.test.ts), [replay](../src/game/m2-replay.test.ts) and [freeze](../src/game/graybox-freeze.test.ts) |

The [arrival](stage7-arrival/capture.mjs) and [Meadow](stage7-meadow/gates.mjs) tools use the replay and freeze filenames directly. For a quick test, load the same [import hook](game-test-register.mjs) as the full game suite and pass one filename or a quoted pattern.

```sh
node --experimental-strip-types --import ./scripts/game-test-register.mjs --test "src/game/tests/controls/*.test.ts"
```

## Gameplay checks

| Task | Command or guide |
| --- | --- |
| Check integrated M3 objectives, gates, geometry, portals and asset files | `npm run course:check -- --campaign m3` |
| Check signed M2 course IDs, spawn clearance and reachability | `npm run course:check` |
| Compare the live game with the signed geometry and routes | `npm run freeze:graybox` reads the [baseline](../docs/verification/m2-graybox-freeze.md#reopening-rule) without replacing it |
| Record, verify or inspect a route | [Replay diagnostics](../docs/verification/replay-diagnostics.md) covers `replay:check` and `replay:inspect` |
| Review framing and touch controls | `npm run camera:m2` measures Pip’s silhouette, compares touch-only Lookout climbs and checks the HUD |
| Check camera settings and reduced motion | `npm run ui:m2` runs against development and a local production build |
| Check the journal, reward card, prompts, credits, victory and collection at enlarged text | `npm run check:text` opens each card in the 16-crest game at 100%, 125%, 150% and 200% text and at phone zoom, and fails if words or buttons are lost. Add `-- --only journal` for one card, `--visit "credits"` for one way of playing, `--moments` to leave out the display sizes, `--shots` for pictures or `--url` for a game that is already running |
| Walk up to everybody in the story and hear them out | `npm run check:story` plays a new game, a save after Top of the Rise, an older save after the Vault and the Before view on seven screens. It checks who is there, their signs, every bubble with its recording, the picture, Pip’s answer, the title line, the notes and the letter. Set `STARSTEP_QA_GPU=1` to draw with the graphics card. It’s much faster, and most computers are too slow without it to show Pip’s answer. Add `-- --screens 390x844` for one screen, `--shots` for pictures or `--url` for a development server that is already running |
| Collect session and device evidence | [Desktop soak](desktop-soak/), [device harness](device-harness/) and [measurement guide](../docs/verification/replay-diagnostics.md#collect-m1-soak-and-frame-evidence) |

## Art and audio tools

- **Playable Skykeep.** [Opening workflow](../docs/preproduction/skykeep-opening/README.md#reproduce) and [authoring tools](skykeep/). Use `node scripts/skykeep/pack.mjs --check` to check the existing export.
- **Music and sound.** [Audio guide](audio/README.md) covers source files, reproduction and playback checks.
- **Asset contracts.** `npm run asset:check` checks the archives and inventory. The [offline asset guide](stage7-assets/README.md) explains which extra validators use the separate lockfile.
- **Stage 7 studies.** [Material comparisons](stage7-materials/README.md), [Meadow arrival](stage7-arrival/README.md), [route comparisons](stage7-meadow/README.md), [owner review](stage7-review/README.md) and [Skykeep seal captures](stage7-skykeep/) have their own inputs and evidence.

Keep generated reports under `artifacts/game-qa/` and preview captures under `screenshots/`. Both are local. Use [verification records](../docs/verification/README.md) for durable summaries and the [production index](../docs/preproduction/README.md) for versioned art sources.
