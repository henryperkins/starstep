# M1 physical-device and visual acceptance record

Do not mark M1 accepted on emulation or source-adapted results. Use the exact reviewed candidate, a clean checkout, no hosted CI, no production credentials. Run `npm run verify:m1` and attach the complete summary/logs; retain the old M0 pass separately from the new candidate.

## Reference device records

For each device record candidate SHA, OS, browser/version, GPU or phone model, viewport/orientation, controller model and standard mapping (where relevant), network conditions, assist/settings, date and tester. Capture screenshots/video with permission; no private user saves or identifiers in artifacts.

| Device / modality | Title/start | All 8 crests and gate/return/reload | Camera/landing readability | Pause/restart/hub, interruption, storage | Result |
|---|---|---|---|---|---|
| Desktop, keyboard/mouse | Pending | Pending | Pending | Pending | Pending |
| Desktop, physical standard controller | Pending | Pending | Pending | Pending | Pending |
| Physical iOS Safari touch, portrait/landscape | Pending | Pending | Pending | Pending | Pending |
| Physical Android Chrome touch, portrait/landscape | Pending | Pending | Pending | Pending | Pending |

For each route record whether the player acquired the actual crest, all 8 red coins where required, deaths/retries, any camera clipping or stuck input, and the return/reload result. Use no debug movement or state injection. Emulated tests may help reproduce issues but are not physical-device evidence.

## Long session and performance

Use reference hardware and the same documented browser/network conditions. Record cold interactive title and first playable hub, representative per-course traversal p50/p95/p99 frame times, warm/cold transition times, resource counts (geometry/texture/draw calls/triangles), and the 30-minute continuous session. Include 20 course transitions and 5 unmount/remount cycles; compare identical scene states after warmup. Check tab interruption and WebGL loss/recovery when supported, audio unlock/mute and no lost durable progress.

The existing dev-only `?diag=1` probe exposes `window.__starstepRender()` and the initial frame sample via `window.__starstepFrames()`; use browser performance recordings for representative traversal and cold-load measures rather than treating that bounded startup sample as a device budget. Capture actual raw measurements, not FPS guesses. Record browser devtools profiling overhead and software/GPU renderer identity.

GDD §11 budgets remain provisional until measured and explicitly ratified. The local browser harness uses Chromium software WebGL and controller/touch emulation, not actual devices.

## Sign-off

- [ ] Exact candidate local verification, all tests/build/smokes and M1 browser evidence reviewed.
- [ ] All 8 crests replay-proven in native runner, real gate counts, no duplicates, return/reload.
- [ ] Mandatory routes completed by humans with keyboard, controller and touch.
- [ ] Camera and collision limitations reviewed, no known P0/P1 core defects.
- [ ] Persistence denial/retry, recovery and interruption verified.
- [ ] 30-minute physical-device soak, transitions/remounts and actual performance measured.
- [ ] M1 accepted explicitly; main merge/release remain separate decisions.
