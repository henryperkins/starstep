# Skykeep yard surface study

Henry chose version 3 on 26 December 2026. The default packed earth from `art-workflow` is part of [Build 1](../../superpowers/plans/2026-12-25-skykeep-castle-build-1.md#accepted-checkpoint--26-december-2026), accepted on `skykeep-castle` at `a3b084a`. The reference is the quiet packed earth in [mockup 02](../../superpowers/specs/2026-12-24-skykeep-castle/02-courier-school.webp). Only piece 21 uses this finish.

## Try the options

Run `npm run dev` and open one of these paths on the same server. Start a fresh game in a disposable browser profile. Head right from the fountain, past the timber platforms, to the large yard against the east wall. Reload the address to switch.

| Address | Surface |
| --- | --- |
| `/` or `/?yard=painted` | 3 · Painted packed earth |
| `/?yard=today` | 1 · Original sand |
| `/?yard=code` | 2 · Stone brushwork and grain from the lawn |

The illustrated Keep reuses its sand mesh, Toon A material, shadows and single 512 × 512 texture slot. Both earth finishes use the same 9.5 metre repeat set slightly across the wall. Meadow keeps its own sand. A failed painting leaves the normal sand in place. Graybox and the fallback courtyard keep sand.

The [approved WebP](../../../src/game/art/assets/packed-earth.webp) is embedded in the game bundle for every option. This saves a separate production request. The artwork check counts the original 491,074 bytes plus 8,212 for the WebP, leaving 500,714 of [1,000,000 bytes](../../verification/README.md#physical-hardware-and-budgets). The data URL takes 10,975 characters in uncompressed JavaScript. The art budget measures source asset bytes separately from transport encoding and code.

## Repeat the comparison

- Close this worktree’s dev server before running `node scripts/skykeep/yard-review.mjs` with Playwright Chromium installed. It starts and stops a private development server, checks the integrated campaign, Pip and Save V2, then prints the new folder under `screenshots/`. Inspect both angles at 1280 × 800, 844 × 390 and 390 × 844. Phone views use simulated touch. Poses are for matching art and cannot establish a playable route.
- The runner visits Pell, Quince and Handsel first so the same textures are in memory. Compare the arch and the grass edge under the same preset. Check the tile images in a 3 × 3 repeat and walk across the yard. Look for mortar marks, stripes, orange glare and seams. Compare the calls, triangles, textures and requests in `frames.json`.
- Run `node scripts/skykeep/yard-texture.mjs` to check the WebP against the [lossless source](packed-earth.png) with the project's Chromium encoder. It also counts the embedded file against the 1 MB art allowance. Use `--create` only when the output is absent. Keep the original and [production notes and prompt](prompts.json) together.

Use the [art skill](../../../.agents/skills/starstep-art/SKILL.md) for future changes. This art choice applies only to the development branch.
