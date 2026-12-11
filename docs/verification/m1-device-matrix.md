# M1 physical-device and visual acceptance record

Do not mark M1 accepted on emulation or source-adapted results. Use the exact reviewed candidate, a clean checkout, no hosted CI, no production credentials. Run `npm run verify:m1` and attach the complete summary/logs; retain the old M0 pass separately from the new candidate.

Current candidate: `c06ff71c94387912557a25b7dfbd367e0e76e365` on `alpha/m1-acceptance-candidate`, adopted December 11. It is `8cca79b` plus only the background-audio backport and its browser check. It passed the local Windows gate. [Acceptance ledger](roadmap-status.md) · [Gate summary](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-2026-12-11T05-46-25.004Z/summary.json)

Prior candidate `8cca79b118b1c0a1efdb1ca89b26e189375fa1ee` passed its gate on December 10 and is unchanged. Its soak, timing, and spot-check records below are prior-candidate evidence. The corrected soak has been repeated on `c06ff71` (see December 11 below). Repeat the human runs and audible checks on `c06ff71`. [Prior gate summary](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-2026-12-10T22-23-24.411Z/summary.json)

## Reference device records

For each device record candidate SHA, OS, browser/version, GPU or phone model, viewport/orientation, controller model and standard mapping (where relevant), network conditions, assist/settings, date and tester. Capture screenshots/video with permission; no private user saves or identifiers in artifacts.

| Device / modality | Title/start | All 8 crests and gate/return/reload | Camera/landing readability | Pause/restart/hub, interruption, storage | Result |
|---|---|---|---|---|---|
| Desktop, keyboard/mouse | Scripted Start passed | Scripted gates, returns and reload passed with replay-earned crests | Scripted mouse look and reset passed in Skykeep | Scripted key movement, pause, restart, return, tab interruption and durable mute passed | Human eight-crest run on a physical keyboard and mouse is pending. [Desktop spot check](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T22-26-29.216Z/desktop-input-audio/summary.json) |
| Desktop, physical standard controller | Pending | Pending | Pending | Pending | Requires a physical pad with browser `standard` mapping and a tester. The local inventory showed only the synthetic gamepad bus. |
| Physical iOS Safari touch | Touch Start passed; first playable in 1.48 s over home Wi-Fi | Not covered. Meadow Rise gate admission at 0 crests and a pause-menu return only; no crests earned, no reload | Tester reported pass | Pause and return to Skykeep passed; the session ended with the page hidden; storage not exercised | **Accepted by owner decision for M1 on December 11** as a short touch check. This waives the eight-crest touch run, landscape, multitouch cancellation and touch reload checks. Portrait only. [iPhone session](#december-11-iphone-session-on-c06ff71) |
| Physical Android Chrome touch | Waived | Waived | Waived | Waived | Waived for M1 by owner decision on December 11. iOS Safari is the M1 touch reference. Carry Android to the M4 device matrix. |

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

### December 11 corrected desktop soak on `c06ff71`

The corrected protocol **passed** on exact `c06ff71` with runner `089f8f7` (`npm run soak:desktop`). The session ran **30 minutes 2.4 seconds**, from 06:13:05 to 06:43:07 UTC, and covered 62 legal course entries, 62 hub returns, and five in-document remounts. Each of the six renderer lifetimes completed two tours of all four scenes before its warmed comparisons, and no warmed geometry or texture count rose above its first warmed baseline across 52 warmed samples. All eight crests from the pre-soak empty-save replay survived every remount and a full reload. The page recorded no errors. The console showed only the router warning pair at each remount, which December 10 also logged, and the forced context loss and restore. Tab interruption, graphics loss and recovery, audio unlock and mute passed. A 12-entry rehearsal on the same setup passed first and is not soak evidence. [Soak summary](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-desktop-soak-2026-12-11T06-12-39.472Z/desktop-soak-summary.json) · [Event log](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-desktop-soak-2026-12-11T06-12-39.472Z/events.jsonl) · [Raw traversals](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-desktop-soak-2026-12-11T06-12-39.472Z/traversals.jsonl)

The profile matched December 10: the same workstation and driver, Chrome 158.0.8127.108 headless at 1280 × 800, DPR 1, ANGLE Direct3D 11, the Balanced power plan, agent-browser 0.45.0, and the unchanged page helper. The runner differs in two ways. It started a dedicated candidate dev server on loopback with Grok extensions and auth off and no database URL, and it held a Windows keep-awake request for the run.

| Scene | Frame samples | Frame p50 / p95 / p99 (ms) | Max (ms) | Draw calls | Triangles | Geometries | Textures |
|---|---:|---:|---:|---:|---:|---:|---:|
| Skykeep | 5,998 | 16.7 / 16.8 / 16.8 | 33.4 | 107 | 12,936 | 74 | 19 |
| Meadow Rise | 26,460 | 16.7 / 16.8 / 16.8 | 20.5 | 149 | 18,548 | 101 | 16 |
| Ring Isles | 26,406 | 16.7 / 16.8 / 16.8 | 190.6 | 166 | 21,116 | 125 | 16 |
| Ember Stair | 25,196 | 16.7 / 16.8 / 16.8 | 83.4 | 108 | 15,150 | 64 | 16 |

Transition p50/p95/max were 265.5/332.6/332.6 ms on 18 first loads after mount and 247.0/282.2/282.4 ms on 106 warm transitions, matching December 10. The run captured 1,414 seconds of foreground traversal. Of 84,060 frame intervals, 28 exceeded 20 ms. Nineteen fell between 06:22:42 and 06:22:58 UTC, while an unrelated desktop application started on the host and created a Hyper-V virtual network adapter; the worst was 116.8 ms. Outside that window, one 190.6 ms Ring Isles frame at 06:34:16 UTC has no matching system event, and the 83.4 ms frame on the first Ember visit repeats December 10 (83.3 ms), which suggests a first-visit stall. Skykeep reports 75 geometries at the Start spawn and 74 after every hub return, as on December 10; the warmed comparison uses the hub-return pose.

The cold-start figures are not comparable with December 10. The fresh dev server compiled its server render on the first request (4.6 s to the first HTML byte), so first playable Skykeep took 7.4 s. The summary's network note, which describes a warm server, is inaccurate for this run. Production cold-load measurements follow below.

### December 11 production cold load and transfer on `c06ff71`

`npm run budget:measure` built exact `c06ff71` with the gate's build environment (output digest `95a1a4ee406d…`). It served the build from `vite preview` behind a loopback proxy that compresses with brotli as a static host would, with Grok extensions and auth off. After a discarded warm-up, each of 21 measured runs launched a fresh Chrome 158.0.8127.108 with an empty profile on the GTX 1070 (ANGLE Direct3D 11) and pressed Start as soon as the title was interactive. *Title* is navigation start to the first title-mode frame with an enabled Start button. *First playable* adds the time from the Start click to the first grounded play frame, excluding the automation's reaction time. The mobile proxy emulates a Pixel 7 viewport, touch input and user agent with a 4× CPU slowdown on this desktop GPU; it is not phone evidence. [Budget summary](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-budget-2026-12-11T06-59-39.487Z/budget-summary.json) · [Playable screenshots](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-budget-2026-12-11T06-59-39.487Z/)

| Profile, 7 runs each | Title p50 / p75 (ms) | Start to grounded p75 (ms) | First playable p50 / p75 (ms) |
|---|---:|---:|---:|
| Desktop, loopback | 688 / 698 | 276 | 958 / 974 |
| Desktop, 10 Mbps / 100 ms | 774 / 786 | 290 | 1,057 / 1,064 |
| Mobile proxy, 10 Mbps / 100 ms, 4× CPU | 1,547 / 1,618 | 486 | 2,016 / 2,121 |

Every run transferred about 326.6 KB before first playable. About 260 KB came from the candidate (HTML, two script chunks, styles and favicon) and 66.7 KB was web fonts from `fonts.googleapis.com` and `fonts.gstatic.com`, fetched over the live internet. The complete game output is 1.09 MB raw, 304 KB gzip and 257 KB brotli, and all of it loads before first playable. The build has no deferred course chunks or course assets, so entering a course transfers nothing further.

Measured against the provisional GDD §11 budgets, for ratification:

| GDD §11 metric | Proposed target | Measured on `c06ff71` | Status |
|---|---|---|---|
| First interactive title | ≤3 s p75, midrange mobile, 10 Mbps / 100 ms | 1.62 s p75 on the mobile proxy; 1.22 s in one iPhone session over home Wi-Fi | Within target |
| First playable hub | ≤5 s p75, same profile | 2.12 s p75 on the mobile proxy; 1.48 s in one iPhone session over home Wi-Fi | Within target |
| Desktop frame time | p95 ≤20 ms | 16.8 ms on every course (GTX 1070 soak) | Within target |
| Mobile frame time | p95 ≤40 ms, at least 30 fps sustained | iPhone Safari p95 19.3 ms in Skykeep (30 s) and 20.3 ms in Meadow Rise (31 s); one interval over 50 ms | Within target on a short, high-end sample; Ring Isles and Ember Stair not sampled |
| Course transition | ≤2 s p95 warm, ≤5 s p95 cold | 282 ms warm, 333 ms first load after mount (desktop soak, dev server) | Within target on desktop; not timed on mobile |
| Initial compressed transfer | ≤3 MB | 326.6 KB, including 66.7 KB of third-party fonts | Within target |
| Per-course compressed assets | ≤4 MB | 0 bytes; no deferred course assets | Within target |
| Stability | 30 min, 20 transitions, 5 remounts, no growth, no lost progress | Passed on desktop | Within target on desktop |
| HUD / CPU | No unnecessary per-tick full React renders; profile render, physics and input response | Soak traces captured but not analyzed | Not assessed |

On December 11 the owner chose the reference mobile profiles: the iPhone below for real-device frame times, and the emulated midrange proxy above for cold load. The iPhone is a high-end device, so its frame times are not midrange evidence. Ratification still needs a HUD/CPU review or an explicit deferral.

### December 11 iPhone session on `c06ff71`

One touch session ran through the [device harness](m1-human-test-kit.md) from 07:08:22 to 07:09:29 UTC on the same production build (identical content-hashed game files). The phone was an iPhone with a 402 × 874-point, 3× display (iPhone 16 Pro or iPhone 17 size class; exact model not recorded). It ran Safari 27.3, whose user agent reports a frozen `iPhone OS 18_7`, with WebGL 2 on "Apple GPU" over home Wi-Fi. The title was interactive at 1.22 s and play was grounded 264 ms after the Start tap, so first playable was 1.48 s. The player moved by touch in Skykeep, entered Meadow Rise through its gate at 0 crests, paused, returned to Skykeep through the pause menu, and hid the page after 67 seconds. No crests were earned. Health stayed at 8, no save warning appeared, and the session stayed in portrait. Frame p50/p95/p99 were 17.3/19.3/29.3 ms over 1,798 Skykeep intervals and 17.3/20.3/29.3 ms over 1,860 Meadow Rise intervals; the longest interval was 165 ms, in Skykeep. The tester reported the evaluation as passed. [Session record](../../artifacts/game-qa/c06ff71c94387912557a25b7dfbd367e0e76e365-device-sessions-2026-12-11T07-03-44.448Z/sessions/mxin9psx-fttwla4wun.json)

The owner accepted this short session as the M1 touch evidence and waived the eight-crest touch run with its gate refusal, landscape, multitouch cancellation, interruption-resume and reload checks. The owner also waived the Android Chrome row for M1. Both decisions were made on December 11 and are recorded here as waivers, not as passes of the original checklist.

## Sign-off

The project owner accepted M1 on `c06ff71c94387912557a25b7dfbd367e0e76e365` on December 11, 2026, and approved proceeding with Stage 6. Open evidence items below remain open; only the previously recorded touch waivers apply. This decision does not authorize a main merge or release.

For prior candidate `8cca79b`, the independent review confirmed the native and browser checks, visual overlap review, desktop timing and save evidence, and the final 9-minute-24-second window of stable warmed samples. The original runner's resource verdict remains `fail-resource-growth`. The repeat with two complete warm-up tours per renderer stopped at wrap-up after 20 minutes 12 seconds, with 42 course entries, 41 hub returns, four completed remounts, and zero resource flags in the comparisons it reached. A complete repeat under the corrected comparison remains pending. [Partial repeat disposition](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T23-10-matched/attempt-02/runner-stopped.json) · [Partial repeat events](../../artifacts/game-qa/8cca79b118b1c0a1efdb1ca89b26e189375fa1ee-desktop-soak-2026-12-10T23-10-matched/attempt-02/events.jsonl)

- [ ] Exact candidate local verification, all tests/build/smokes and M1 browser evidence independently reviewed. `c06ff71` passed `verify:m1` and the corrected desktop soak; independent review of their logs, screenshots and soak evidence is pending (completed for prior candidate `8cca79b`).
- [x] All 8 crests replay-proven in native runner, real gate counts, no duplicates, return/reload. Rerun passed on `c06ff71`.
- [ ] Mandatory routes completed by humans with keyboard, controller and touch. Touch is covered by owner waiver: the short iOS Safari session was accepted on December 11 without an eight-crest touch run, and Android is waived for M1. The keyboard and controller eight-crest runs are pending.
- [ ] Camera and collision limitations reviewed, no known P0/P1 core defects.
- [x] Automated persistence denial/retry, recovery and interruption verified, and rerun on `c06ff71`. Physical behavior is still tracked in the device rows.
- [x] Complete the resource soak with the corrected warm-up. Passed on `c06ff71` on December 11, pending independent review.
- [ ] Verify background audio behavior audibly on physical output.
- [ ] Ratify the measured performance budget.
- [x] M1 accepted explicitly; main merge/release remain separate decisions.
