# M1 physical-device and visual acceptance record

Do not mark M1 accepted on emulation or source-adapted results. Use the exact reviewed candidate, a clean checkout, no hosted CI, no production credentials. Run `npm run verify:m1` and attach the complete summary/logs; retain the old M0 pass separately from the new candidate.

Current candidate: `c06ff71c94387912557a25b7dfbd367e0e76e365` on `alpha/m1-acceptance-candidate`, adopted December 11. It is `8cca79b` plus only the background-audio backport and its browser check. It passed the local Windows gate. [Acceptance ledger](roadmap-status.md) · [Gate summary](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-2026-12-11T05-46-25.004Z/summary.json)

Prior candidate `8cca79b118b1c0a1efdb1ca89b26e189375fa1ee` passed its gate on December 10 and is unchanged. Its soak, timing, and spot-check records below are prior-candidate evidence. Repeat the soak, human runs, and audible checks on `c06ff71`. [Prior gate summary](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-2026-12-10T22-23-24.411Z/summary.json)

## Reference device records

For each device record candidate SHA, OS, browser/version, GPU or phone model, viewport/orientation, controller model and standard mapping (where relevant), network conditions, assist/settings, date and tester. Capture screenshots/video with permission; no private user saves or identifiers in artifacts.

| Device / modality | Title/start | All 8 crests and gate/return/reload | Camera/landing readability | Pause/restart/hub, interruption, storage | Result |
|---|---|---|---|---|---|
| Desktop, keyboard/mouse | Scripted Start passed | Scripted gates, returns and reload passed with replay-earned crests | Scripted mouse look and reset passed in Skykeep | Scripted key movement, pause, restart, return, tab interruption and durable mute passed | Human eight-crest run on a physical keyboard and mouse is pending. [Desktop spot check](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/desktop-input-audio/summary.json) |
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

The session ran **31 minutes 3.55 seconds** on `8cca79b`, from 22:34:56 to 23:06:00 UTC by the monotonic duration and recorded start time. The run covered 26 legal course entries, 26 normal hub returns, and five in-document game unmounts and remounts. All eight crests from the pre-soak empty-save replay survived those remounts and a full reload. The test used scripted browser inputs in a separate profile. The human progression requirement remains in the device table. [Soak summary](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/desktop-soak-summary.json) · [Event log](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/events.jsonl)

The desktop profile was Windows 11 Pro Insider Preview x64 10.0.26320, an i7-8700K, 31.9 GiB RAM, and a GeForce GTX 1070 with driver 32.0.15.6094. Chrome 158.0.8127.108 ran headless at 1280 × 800, DPR 1, with ANGLE Direct3D 11 WebGL. Local loopback served the exact development checkout without network throttling. The fresh Chrome profile reached the interactive title in 865 ms and first playable Skykeep in 1,898 ms from navigation, including 328 ms from Start to grounded play. This was a cold browser and already-running local server. Chrome tracing ran for cold navigation and a short sample on each course. The other frame samples use requestAnimationFrame intervals from movement and jumps near the course starts with tracing off. [Raw traversals](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/traversals.jsonl) · [Timing traces and screenshots](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/)

| Scene | Frame samples | Frame p50 / p95 / p99 (ms) | Draw calls | Triangles | Geometries | Textures |
|---|---:|---:|---:|---:|---:|---:|
| Skykeep | 2,401 | 16.7 / 16.8 / 16.8 | 107 | 12,936 | 74 | 19 |
| Meadow Rise | 34,018 | 16.7 / 16.8 / 16.8 | 149 | 18,548 | 101 | 16 |
| Ring Isles | 34,017 | 16.7 / 16.8 / 16.8 | 166 | 21,116 | 125 | 16 |
| Ember Stair | 30,241 | 16.7 / 16.8 / 16.8 | 108 | 15,150 | 64 | 16 |

Transition p50/p95/p99 were 265.4/365.6/365.6 ms on 18 first loads after mount and 247.6/282.2/282.4 ms on 34 warm transitions. Timing ran from interact or Return to Skykeep to first grounded play. The timed run captured 1,690 seconds of foreground traversal and recorded zero page errors. The explicit navigation used to unmount the game produced the expected router warnings. [Browser errors](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/browser-errors.json) · [Browser console](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/browser-console.json)

The original resource assertion exited 1 and flagged six samples. It compared 16 textures on fully warmed visits against 13 on the first Meadow visit and 15 on the first Ring Isles visit after mount. Comparing the same grounded spawn poses after the final renderer had visited all courses produced the stable counts in the table across the last 9 minutes 24 seconds. This comparison included eight Skykeep, three Meadow, three Ring Isles, and two Ember observations. The result is consistent with the renderer retaining textures by material kind while it lives. [Matched comparison](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/matched-resource-counts.json) · [Original soak result](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/attempt-07/desktop-soak-summary.json)

Tab hiding paused gameplay, froze simulation time and cleared held input on deliberate resume. The forced WebGL interruption showed the recovery message and restored movement after deliberate resume. Web Audio unlocked, mute suppressed new oscillator starts, and the mute setting survived reload in the desktop spot check. During a separate 4.3-second hidden-tab check the game stayed paused while the audio context stayed running and its clock advanced. Background mute at the output and audible behavior on physical devices remain open. [Interruption and mute spot check](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/desktop-input-audio/summary.json)

### M2 follow-up: M1 audio and corrected soak

An isolated archive of exact M1 `8cca79b` (its lockfile matches M2) was run in the configured local browser. Start and a keyboard jump unlocked audio. A synthetic document hide paused play, but the `AudioContext` stayed `running` and its clock advanced **0.670 s** during the hidden sample. Restoring visibility did not unpause gameplay. This corroborates the missing suspension in the pinned source; the event is synthetic and the probe does not measure audible output. [Local probe result](../../artifacts/game-qa/m1-audio-8cca79b/summary.json).

The isolated M2 follow-up (`5e9c5d9`) suspends Web Audio on hide and detaches queued output. Visibility restoration and unmute do not resume it; an intentional return to play reconnects output with the existing mute and volume settings. The new browser regression checks suspension, a stopped clock, and button/keyboard resume.

The [M1-only backport patch](../../artifacts/game-qa/m1-audio-8cca79b/background-audio-backport.patch) applies to exact `8cca79b` without M2 code. Applied in a disposable checkout, it passed typecheck, 59 library and 81 game tests, and all eight software-browser checks, including the new audio regression. [Native log](../../artifacts/game-qa/m1-audio-8cca79b/backport-game-gate.log) · [Browser summary](../../artifacts/game-qa/m1-audio-8cca79b/backport-browser/m1-browser-summary.json). The patch was committed unchanged as `c06ff71` on `alpha/m1-acceptance-candidate`; `8cca79b` itself was not changed. Synthetic checks do not verify audible output on a device.

On December 11 the unmodified `verify:m1` passed 10 of 10 on a fresh clean checkout of `c06ff71`, 05:46:25-05:50:15 UTC (Windows 10.0.26320, Node 24.15.0, npm 11.13.0), with `checkoutUnchanged: true`. It ran 345 tests (205 scripts, 59 library, 81 game), including the all-eight empty-save replay. All eight software-browser scenarios passed, including background audio. The camera passed 14 obstacle cases with zero near-plane violations across 4,902 of 5,460 play ticks, and the resource fixture completed 20 transitions and five remounts. A spot check of the production desktop play, portrait play, and landscape pause renders showed the expected HUD, touch controls, and internally scrolling pause menu. On desktop, the transient course banner sits partly behind the arrival tip; that rendering code is unchanged from `8cca79b`. [Evidence folder](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-2026-12-11T05-46-25.004Z/)

For the next reference-device run on `c06ff71`, complete two tours of all four courses for **each** renderer lifetime before taking its warmed baseline. Compare the same grounded spawn camera, viewport/DPR, and quality per course; retain cold samples separately and compare warmed samples both within and across renderer lifetimes. Capture at least 30 minutes of continuous play with at least 20 completed course transitions and five completed game unmount/remounts. Record legal gate/return inputs, resource/transition samples, renderer identity, recovery and all eight saved crests after reload. Verify output silence during an actual hide while a cue is playing, no unexpected resume on return to the tab, and sound only after intentional resume, respecting mute.

Run the automated part from this repository with `npm run soak:desktop -- --candidate <clean candidate checkout> --cli <agent-browser 0.45.x executable> [--expect-renderer <regex>]`. The runner serves the candidate's own dev server on `127.0.0.1:8092` with a fresh identity, uses installed Chrome on the hardware GPU, keeps Windows awake only while it runs, and writes evidence to `artifacts/game-qa/<sha>-desktop-soak-<timestamp>/`. It applies the corrected protocol above: at least 30 minutes and 54 course entries, five remounts, and two warm-up tours per renderer. `--rehearsal` (12 entries, one remount) checks the setup and is not soak evidence. Close other CPU- or GPU-heavy work, including stray dev servers, before a run. Audible checks and human playthroughs stay manual.

The [M2 browser run](m2-candidate-readiness.md) passed its short, warmed software-WebGL resource fixture. It did not complete the corrected M1 hardware soak, physical playthroughs, audible checks, or device-budget ratification.

## Sign-off

For prior candidate `8cca79b`, the independent review confirmed the native and browser checks, visual overlap review, desktop timing and save evidence, and the final 9-minute-24-second window of stable warmed samples. The original runner's resource verdict remains `fail-resource-growth`. The repeat with two complete warm-up tours per renderer stopped at wrap-up after 20 minutes 12 seconds, with 42 course entries, 41 hub returns, four completed remounts, and zero resource flags in the comparisons it reached. A complete repeat under the corrected comparison remains pending. [Partial repeat disposition](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T23-10-matched/attempt-02/runner-stopped.json) · [Partial repeat events](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T23-10-matched/attempt-02/events.jsonl)

- [ ] Exact candidate local verification, all tests/build/smokes and M1 browser evidence independently reviewed. `c06ff71` passed `verify:m1`; independent review of its logs and screenshots is pending (completed for prior candidate `8cca79b`).
- [x] All 8 crests replay-proven in native runner, real gate counts, no duplicates, return/reload. Rerun passed on `c06ff71`.
- [ ] Mandatory routes completed by humans with keyboard, controller and touch.
- [ ] Camera and collision limitations reviewed, no known P0/P1 core defects.
- [x] Automated persistence denial/retry, recovery and interruption verified, and rerun on `c06ff71`. Physical behavior is still tracked in the device rows.
- [ ] Complete the resource soak with the corrected warm-up, verify background audio behavior, and ratify the measured performance budget.
- [ ] M1 accepted explicitly; main merge/release remain separate decisions.
