# Tools and tests

[Game and source map](../README.md) · [Project guide](../docs/README.md) · [Candidate checks](../docs/verification/README.md#checking-a-candidate)

Run commands from the project root. The [npm scripts](../package.json) group development and build commands, tests, gameplay checks, device tools and candidate verification.

## Tests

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
| Check course IDs, spawn clearance and reachability | `npm run course:check` |
| Compare the live game with the signed geometry and routes | `npm run freeze:graybox` reads the [baseline](../docs/verification/m2-graybox-freeze.md#reopening-rule) without replacing it |
| Record, verify or inspect a route | [Replay diagnostics](../docs/verification/replay-diagnostics.md) covers `replay:check` and `replay:inspect` |
| Review framing and touch controls | `npm run camera:m2` measures Pip’s silhouette, compares touch-only Lookout climbs and checks the HUD |
| Check camera settings and reduced motion | `npm run ui:m2` runs against development and a local production build |
| Collect session and device evidence | [Desktop soak](desktop-soak/), [device harness](device-harness/) and [measurement guide](../docs/verification/replay-diagnostics.md#collect-m1-soak-and-frame-evidence) |

## Art and audio tools

- **Playable Skykeep.** [Opening workflow](../docs/preproduction/skykeep-opening/README.md#reproduce) and [authoring tools](skykeep/). Use `node scripts/skykeep/pack.mjs --check` to check the existing export.
- **Music and sound.** [Audio guide](audio/README.md) covers source files, reproduction and playback checks.
- **Asset contracts.** `npm run asset:check` checks the archives and inventory. The [offline asset guide](stage7-assets/README.md) explains which extra validators use the separate lockfile.
- **Stage 7 studies.** [Material comparisons](stage7-materials/README.md), [Meadow arrival](stage7-arrival/README.md), [route comparisons](stage7-meadow/README.md), [owner review](stage7-review/README.md) and [Skykeep seal captures](stage7-skykeep/) have their own inputs and evidence.

Keep generated reports under `artifacts/game-qa/` and preview captures under `screenshots/`. Both are local. Use [verification records](../docs/verification/README.md) for durable summaries and the [production index](../docs/preproduction/README.md) for versioned art sources.
