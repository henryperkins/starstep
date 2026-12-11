# M1 physical-device and visual acceptance record

Do not mark M1 accepted on emulation or source-adapted results. Use the exact reviewed candidate, a clean checkout, no hosted CI, no production credentials. Run `npm run verify:m1` and attach the complete summary/logs; retain the old M0 pass separately from the new candidate.

Candidate `8cca79b118b1c0a1efdb1ca89b26e189375fa1ee` passed the local Windows gate. [Acceptance ledger](roadmap-status.md) · [Gate summary](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-2026-12-10T22-23-24.411Z/summary.json)

## Reference device records

For each device record candidate SHA, OS, browser/version, GPU or phone model, viewport/orientation, controller model and standard mapping (where relevant), network conditions, assist/settings, date and tester. Capture screenshots/video with permission; no private user saves or identifiers in artifacts.

| Device / modality | Title/start | All 8 crests and gate/return/reload | Camera/landing readability | Pause/restart/hub, interruption, storage | Result |
|---|---|---|---|---|---|
| Desktop, keyboard/mouse | Scripted Start passed | Scripted gates, returns and reload passed with replay-earned crests | Scripted mouse look and reset passed in Skykeep | Scripted key movement, pause, restart, return, tab interruption and durable mute passed | Human eight-crest run on a physical keyboard and mouse is pending. [Desktop spot check](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/desktop-input-audio/summary.json) |
| Desktop, physical standard controller | Pending | Pending | Pending | Pending | Requires a physical pad with browser `standard` mapping and a tester. The local inventory showed only the synthetic gamepad bus. |
| Physical iOS Safari touch, portrait/landscape | Pending | Pending | Pending | Pending | Requires a physical iPhone or iPad running Safari and a touch tester. |
| Physical Android Chrome touch, portrait/landscape | Pending | Pending | Pending | Pending | Requires a physical Android phone or tablet running Chrome and a touch tester. |

For each route record whether the player acquired the actual crest, all 8 red coins where required, deaths/retries, any camera clipping or stuck input, and the return/reload result. Use no debug movement or state injection. Emulated tests may help reproduce issues but are not physical-device evidence.

Start each human session with an empty QA save. Record gate refusal before the relevant crest threshold, admission after reaching it, return to Skykeep, and the same eight unique crests after reload. Check camera drag or stick look, airborne landing visibility, restart, interruption while holding input, and deliberate resume without stuck movement. On touch, capture both orientations and multitouch cancellation. Record controller disconnect and reconnect on the pad row.

## Long session and performance

Use reference hardware and the same documented browser/network conditions. Record cold interactive title and first playable hub, representative per-course traversal p50/p95/p99 frame times, warm/cold transition times, resource counts (geometry/texture/draw calls/triangles), and the 30-minute continuous session. Include 20 course transitions and 5 unmount/remount cycles; compare identical scene states after warmup. Check tab interruption and WebGL loss/recovery when supported, audio unlock/mute and no lost durable progress.

The existing dev-only `?diag=1` probe exposes `window.__starstepRender()` and the initial frame sample via `window.__starstepFrames()`; use browser performance recordings for representative traversal and cold-load measures rather than treating that bounded startup sample as a device budget. Capture actual raw measurements, not FPS guesses. Record browser devtools profiling overhead and software/GPU renderer identity.

GDD §11 budgets remain provisional until explicitly ratified. The `verify:m1` browser gate used Chromium software WebGL and controller/touch emulation. The desktop soak used the workstation's physical GPU.

### December 10 Windows desktop soak

The session ran **31 minutes 3.55 seconds** on `8cca79b`, from 22:34:56 to 23:06:00 UTC by the monotonic duration and recorded start time. The run covered 26 legal course entries, 26 normal hub returns, and five in-document game unmounts and remounts. All eight crests from the pre-soak empty-save replay survived those remounts and a full reload. The test used scripted browser inputs in a separate profile. The human progression requirement remains in the device table. [Soak summary](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/desktop-soak-summary.json) · [Event log](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/events.jsonl)

The desktop profile was Windows 11 Pro Insider Preview x64 10.0.26320, an i7-8700K, 31.9 GiB RAM, and a GeForce GTX 1070 with driver 32.0.15.6094. Chrome 158.0.8127.108 ran headless at 1280 × 800, DPR 1, with ANGLE Direct3D 11 WebGL. Local loopback served the exact development checkout without network throttling. The fresh Chrome profile reached the interactive title in 865 ms and first playable Skykeep in 1,898 ms from navigation, including 328 ms from Start to grounded play. This was a cold browser and already-running local server. Chrome tracing ran for cold navigation and a short sample on each course. The other frame samples use requestAnimationFrame intervals from movement and jumps near the course starts with tracing off. [Raw traversals](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/traversals.jsonl) · [Timing traces and screenshots](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/)

| Scene | Frame samples | Frame p50 / p95 / p99 (ms) | Draw calls | Triangles | Geometries | Textures |
|---|---:|---:|---:|---:|---:|---:|
| Skykeep | 2,401 | 16.7 / 16.8 / 16.8 | 107 | 12,936 | 74 | 19 |
| Meadow Rise | 34,018 | 16.7 / 16.8 / 16.8 | 149 | 18,548 | 101 | 16 |
| Ring Isles | 34,017 | 16.7 / 16.8 / 16.8 | 166 | 21,116 | 125 | 16 |
| Ember Stair | 30,241 | 16.7 / 16.8 / 16.8 | 108 | 15,150 | 64 | 16 |

Transition p50/p95/p99 were 265.4/365.6/365.6 ms on 18 first loads after mount and 247.6/282.2/282.4 ms on 34 warm transitions. Timing ran from interact or Return to Skykeep to first grounded play. The timed run captured 1,690 seconds of foreground traversal and recorded zero page errors. The explicit navigation used to unmount the game produced the expected router warnings. [Browser errors](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/browser-errors.json) · [Browser console](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/browser-console.json)

The original resource assertion exited 1 and flagged six samples. It compared 16 textures on fully warmed visits against 13 on the first Meadow visit and 15 on the first Ring Isles visit after mount. Comparing the same grounded spawn poses after the final renderer had visited all courses produced the stable counts in the table across the last 9 minutes 24 seconds. This comparison included eight Skykeep, three Meadow, three Ring Isles, and two Ember observations. The result is consistent with the renderer retaining textures by material kind while it lives. [Matched comparison](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/matched-resource-counts.json) · [Original soak result](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/desktop-soak-summary.json)

Tab hiding paused gameplay, froze simulation time and cleared held input on deliberate resume. The forced WebGL interruption showed the recovery message and restored movement after deliberate resume. Web Audio unlocked, mute suppressed new oscillator starts, and the mute setting survived reload in the desktop spot check. During a separate 4.3-second hidden-tab check the game stayed paused while the audio context stayed running and its clock advanced. Background mute at the output and audible behavior on physical devices remain open. [Interruption and mute spot check](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/desktop-input-audio/summary.json)

## Sign-off

The independent review confirmed the native and browser checks, visual overlap review, desktop timing and save evidence, and the final 9-minute-24-second window of stable warmed samples. The original runner's resource verdict remains `fail-resource-growth`. The repeat with two complete warm-up tours per renderer stopped at wrap-up after 20 minutes 12 seconds, with 42 course entries, 41 hub returns, four completed remounts, and zero resource flags in the comparisons it reached. A complete repeat under the corrected comparison remains pending. [Partial repeat disposition](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T23-10-matched/attempt-02/runner-stopped.json) · [Partial repeat events](../../../starstep-wp3/artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T23-10-matched/attempt-02/events.jsonl)

- [x] Exact candidate local verification, all tests/build/smokes and M1 browser evidence independently reviewed.
- [x] All 8 crests replay-proven in native runner, real gate counts, no duplicates, return/reload.
- [ ] Mandatory routes completed by humans with keyboard, controller and touch.
- [ ] Camera and collision limitations reviewed, no known P0/P1 core defects.
- [x] Automated persistence denial/retry, recovery and interruption verified. Physical behavior is still tracked in the device rows.
- [ ] Complete the resource soak with the corrected warm-up, verify background audio behavior, and ratify the measured performance budget.
- [ ] M1 accepted explicitly; main merge/release remain separate decisions.
