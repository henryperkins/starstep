# Skykeep yard surface study

Henry’s choice is pending. This branch keeps the existing floor on a normal start. The reference is the quiet packed earth in [mockup 02](../../superpowers/specs/2026-12-24-skykeep-castle/02-courier-school.webp). Only the floor of piece 21 changes in the trial. The return walk stays a paint-over study.

## Try the options

Run `npm run dev` and open one of these paths on the same server. Start a fresh game in a disposable browser profile. Head right from the fountain, past the timber platforms, to the large yard against the east wall. Reload the address to switch.

| Address | Surface | New art requests | Opening art bytes |
| --- | --- | ---: | ---: |
| `/` | Current sand | 0 | 491,074 |
| `/?yard=code` | Stone brushwork and grain from the lawn | 0 | 491,074 |
| `/?yard=painted` | New packed earth | 1 | 499,286 |

The illustrated Keep reuses its sand mesh, Toon A material, shadows and single 512 × 512 texture slot. Both studies use the same 9.5 metre repeat set slightly across the wall. Meadow keeps its own sand. A failed painting leaves the normal sand in place. The shared trial code is in the game bundle for all three options. The byte counts cover the basin and surface artwork only.

The [new WebP](../../../src/game/art/assets/packed-earth.webp) uses 8,212 of the remaining 8,926 bytes. That leaves 714 bytes. The castle also disallows new downloads. Keep the painting optional for review. If Henry later allows a request, it could wait until Pip approaches the yard, leaving the sand visible while it loads. Delaying the request saves nothing on a visit that reaches the yard.

## Repeat the comparison

- Close this worktree’s dev server before running `node scripts/skykeep/yard-review.mjs` with Playwright Chromium installed. It starts and stops a private development server, checks the integrated campaign, Pip and Save V2, then prints the new folder under `screenshots/`. Inspect both angles at 1280 × 800, 844 × 390 and 390 × 844. Phone views use simulated touch. Poses are for matching art and cannot establish a playable route.
- The runner visits Pell, Quince and Handsel first so the same textures are in memory. Compare the arch and the grass edge under the same preset. Check the tile images in a 3 × 3 repeat and walk across the yard. Look for mortar marks, stripes, orange glare and seams. Compare the calls, triangles, textures and requests in `frames.json`.
- Run `node scripts/skykeep/yard-texture.mjs` to check the WebP against the [lossless source](packed-earth.png) with the project's Chromium encoder. It also counts the optional file against the 500,000 byte cap. Use `--create` only when the output is absent. Keep the original and [production notes and prompt](prompts.json) together.

Use the [art skill](../../../.agents/skills/starstep-art/SKILL.md) for the decision and second opinion. No asset approval or release record is part of this study.
