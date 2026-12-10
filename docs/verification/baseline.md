# Baseline, 2026-12-10

Checked against `6df91e7`, then the input change in this commit. Node v22.23.3, npm 10.9.9, Linux x86_64. `npm ci` was not re-run; `node_modules` was already installed.

| Command | Result |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm run build` | Pass. Database migration skipped because `DATABASE_URL` is unset. |
| Library tests in `npm test` | 59/59 pass when run on their own |
| `src/game/phase1.test.ts` `src/game/phase2.test.ts` | 15/15 pass after the input fix (12/12 on `6df91e7`) |
| `npm test` as one command | Fail. `scripts/grok-pwa-plugin.test.mjs` has 8 failures: the injector writes `og:title` `STARSTEP`, and those cases expect `Hello World`. The `&&` chain stops there, so this command does not reach the game tests. |
| `npm run lint` | Fail. `src/lib/app-data/client.server.ts` empty block is unchanged scaffold. The `prefer-const` in `render.ts` is fixed in this commit. |
| Dev server | HTTP 200 on the preview before this change. No new browser play of all eight crests. |

Not done: Z2 replay/CI, menu navigation, legal collection of all eight crests, save-failure UI, GPU soak, device matrix.
