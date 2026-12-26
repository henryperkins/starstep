# Skykeep return study 02

> **Scope of this record.** Preserve the original art decisions, source names and review history. All game commands and previous campaign targets below are historical. Use the [current integrated workflow](../../../../../scripts/README.md) for new work.

December 12, 2026 · ART/SK-V05 and ART/SK-V06 · Stage 7 preparation

[Four-page review](Return.pdf) · [Measurements and image hashes](measurements.json) · [Original study](../README.md)

## Owner waiver · December 12, 2026

The owner waived the human review gate for the Skykeep portrait HUD and revised saved brass insert. Both proposals may proceed as preproduction studies without a separate owner or physical-device review. The automated measurements below stand on their own. No physical-device trial was performed or counted as a pass.

This waiver applies only to these two proposals. The signed runtime, the Stage 6 record, D8, ART-02 and production acceptance remain unchanged.

![Same denied return with the signed HUD and the proposed HUD, inlay and accepted static Pip](Return.png)

## Scope for the portrait HUD

The [layout prototype](../../../../../scripts/stage7-skykeep/followup/portrait.css) applies to active Skykeep portrait play. It styles the existing game controls. The experiment uses temporary DOM labels on held poses. A production version would derive its scope and named elements in `HudBar` and `CueLane` and remove the treatment on course, mode or orientation changes.

- Put the course, subtitle, eight health segments and counters on the left. Keep Pause in the same upper-right position and place the full save warning and Retry save below it. Preserve the separate “Not saved yet” label, button names, keyboard order, accessibility tree and existing announcements.
- Leave the center open. Keep the side panels within 90 CSS pixels and reduce their width with the available side margin. Use the existing paper, ink and coral colors and the game’s Baloo 2 and Outfit faces.
- For heights up to 650 CSS pixels, wrap the hint beside Cam above the stick. Reserve space for the extra Enter button when a gate is in range. Only Retry moves among the tested touch targets. All retain at least 44 × 44 CSS pixels and a reachable center.
- Keep all other courses, landscape, dialogs, camera, controls, inventory, save logic and geometry unchanged. The new layout has only been studied at the return, during a short jump and at two gate prompts. A wider rollout would need moving checks on the bypass, crate ascent, roof and practice routes.

### What changed at the return

The four save states and a reload were tested at 390 × 844. The warning previously covered the five lower centers and the location panel covered the upper-left center. The counter panel also clipped two upper faces. The proposal cleared the eleven tile rectangles and the beacon at every tested size. With a denied save at 390 × 844, HUD surface area fell from 22.3% to 18.8% of the screen. Retry was 78.16 × 44 CSS pixels.

| Denied return | Simulated top padding | Intersected tiles before → after | Minimum clearance |
| --- | --- | --- | ---: |
| 320 × 568 | Default | 10 → 0 | 4.73 px |
| 360 × 800 | Default | 10 → 0 | 5.02 px |
| 375 × 667 | Default | 8 → 0 | 14.98 px |
| 390 × 844 | Default | 8 → 0 | 5.08 px |
| 393 × 852 | 47 px | 6 → 0 | 5.10 px |
| 430 × 932 | 59 px | 4 → 0 | 13.66 px |
| 844 × 390 | Landscape control | 0 → 0 | 85.03 px |

The measurements project all four corners of each 0.78-unit tile face and a conservative 1.02-unit square around the beacon. Clearance is the minimum rectangle distance to a visible HUD surface. The signed and proposed views share the same held pose and simulated padding. These checks exclude shadows, physical display cutouts and fingers. At 320 × 568, the stock hint covered Pip’s projected ground point. The revised hint clears it by about four pixels.

### Saved brass

The [detached finish](../../../../../scripts/stage7-skykeep/followup/brass.mjs) gives durable seals a pale gold face, continuous beveled rim and larger four-point compass with a bronze outline. Only `keep-courtyard` is durable in these examples. All inactive stones, the four pending corners and the beacon retain their original study treatments. No light was added.

| Pending to saved | Signed game | First inlay | Revised insert |
| --- | ---: | ---: | ---: |
| Desktop 1920 × 1080 | 795 | 331 | 462 |
| Portrait 390 × 844 | 527 | 190 | 292 |
| Landscape 844 × 390 | 110 | 26 | 61 |

Each number counts native pixels changing by at least 64 of 255 gray levels in the [same Courtyard region](../README.md#how-much-of-the-seal-changes-in-grayscale). The revised insert improves on the first study at all three sizes. The signed flat fill still changes more pixels. Recognition at play scale needs a human check.

The twelve signed world frames and twelve original inlay frames reproduced the first study’s SHA-256 hashes. The revised empty and pending frames were byte-identical to their original inlay frames. Only Courtyard changed in the saved and denied images. Every finish trial reverted to the signed PNG exactly. The combined views use the accepted static Pip, proposed beacon and inlays with the real game HUD. The HUD-only views keep the signed art.

## Review findings and untested conditions

- **Save feedback.** The study forced selected browser writes to fail. A retry saved Courtyard when storage became available. The next crest, Lookout, stayed pending after a failed return and failed retry. Continue after reload recovered Courtyard alone. All eleven journal rows matched the first study at each of five visits.
- **Touch.** Simultaneous steering and jumping worked at 320 × 568 and 390 × 844. Ring Isles refused entry at zero crests. Enter at Meadow led to Meadow Rise. The inherited prompt repeats “Enter · Enter Meadow Rise”. Review the destination wording separately. QA positions shortened pickup and gate approaches. Only the separate finish captures use the input replays.
- **Waived checks.** The beacon center lies about 31–34 pixels from the top on the two padded profiles. Real display cutouts and home indicators, recognition at native size, Retry while steering, and denied storage through reload on desktop, iOS Safari and Android Chrome remain untested on hardware.
- **Status.** Chromium 156 with SwiftShader, DPR 1 and touch emulation. No physical performance or storage result. The signed Stage 6 freeze, waivers, D8 and ART-02 status are unchanged.

## Reproduction

Use Node 22. From the repository root with dependencies installed, use the [first study’s signed checkout and local server instructions](../README.md#reproduce). Leave the signed Vite server running while capturing, with `STARSTEP_GAME` and `STARSTEP_ORIGIN` set. The game checkout must be clean at `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`. The original pixel hashes require the same browser and rendering environment.

```bash
tools=scripts/stage7-skykeep/followup
run=$(mktemp -d /workspace/screenshots/skykeep-return.XXXXXX)
node "$tools/finish.mjs" "$run/finish"
node "$tools/hud.mjs" "$run/hud"
node "$tools/touch.mjs" "$run/touch"
node "$tools/verify.mjs" "$run" "$run/measurements.json"
node "$tools/book.mjs" "$run" "$run/review"
node --test "$tools/followup.test.mjs"
```

For the packaged run, use `sha256sum -c SHA256SUMS` and `node scripts/stage7-skykeep/followup/verify.mjs .` from the extracted root. The verifier checks the recorded measurements and original frame hashes without launching a browser.
