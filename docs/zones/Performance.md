# STARSTEP · Priority 5 performance

[Zone index](README.md) · [How to play](README.md#play) · [Evidence guide](README.md#evidence)

[Skykeep](Skykeep.md) · [Meadow Rise](Meadow-Rise.md) · [Ring Isles](Ring-Isles.md) · [Ember Stair](Ember-Stair.md) · [Crown of Skykeep](Crown-of-Skykeep.md)

[Alignment report](Priority-5-Alignment.md) · [Qualification](Qualification.md) · [Play and compare M3](README.md#play) · [Before and After](Illustrated-comparisons.md) · [Seven changes](Refinements.md) · [Shared assets](Shared-assets.md) · [Measurements and hashes](Records/dd75404-d5d4474f/Performance.json)

**21 December 2026 · Integrated M3 · `9d41e95`.** The startup worker is part of the source. The isolated build produced 70 files. The 59 focused tests, type check and changed-file lint passed. Startup timing, hardware qualification and acceptance remain open. [Build record](Records/9d41e95-cc9a37cf/Integration.json) · [Opening textures](Shared-assets.md#opening-worker).

**Illustrated comparisons · 084ea9b · 20 December 2026 Chicago · 21 December UTC**

**Deferred.** No performance budget result is attributed to 084ea9b. The new file size is 5,274,939 bytes. Measure network transfer on the served package separately. Preserve the open startup, Ring delay, frame time, memory, thermal and stability questions. Measure the 9d41e95 worker build independently of both earlier outputs.

### Earlier production record · dd75404

Source `dd75404e6adb2398380b380a6ca2991f466ea6bb` · integrated M3 production output `d5d4474fa3970593c69db1fb26ca33a92da397ece1642f429d6543aa3212c162`. These observations apply to that output only where indicated. The downloadable game, active brush worker and older builds have different identities.

The measured p75 and direct-movement stress results answer different questions. The [earlier three immediate-start traces](Evidence/runs.md#r-05266b3a56446d) on these same bytes exceeded five seconds to movement in the phone proxy. The structured measure excludes delay before Start and stops at first grounded play. First movement on actual phones still needs to be measured.

<a name="startup"></a>
## Title, first play and initial transfer

**Technically verified · all three desktop-based profiles met the p75 title, p75 playable and initial transfer limits.** [Run settings](Evidence/runs.md#r-76d32accdbbc43) · [Measurements](Evidence/sources.md#r-f4356d9001ae26)

| Profile | n | Title p75 | Playable p75 | Including reaction, p75 | Artwork observed, p75 | Max bytes at art check |
| --- | --- | --- | --- | --- | --- | --- |
| Desktop · local | 7 | 1174.7 ms | 2565.6 ms | 3356.5 ms | 3421.9 ms | 2,299,456 |
| Desktop · shaped | 7 | 1456.6 ms | 2862.6 ms | 3470.4 ms | 3511.1 ms | 2,299,456 |
| Pixel 7 emulation · shaped, CPU ×4 | 7 | 2519.5 ms | 3901.5 ms | 6395.3 ms | 6622.6 ms | 2,299,456 |

The local server was warmed with three page requests and one discarded Chrome run. Each recorded run opened a fresh installed Chrome profile. Title is the first frame with an enabled Start button. Playable adds the interval from Start to the first grounded play frame, excluding automation reaction time. Each p75 uses the sixth sorted result of seven. The last time column includes automation delay and polling until the canvas identified production Pip and illustrated Skykeep. It is a later observation. It does not report the time to first movement.

Each shaped profile uses 10 Mbps and 100 ms of added delay. All phone simulations here use the Windows desktop GPU. The maximum at the playable checkpoint was 2,299,456 bytes. The art check recorded at most 2,299,456 bytes including production Pip. Third-party bytes peaked at 0. Measurements use the project’s local compression proxy. The uncompressed offline file is a separate format.

The [standard measurement script](../../scripts/device-harness/budget.mjs) normally rebuilds. Its [first run](Evidence/sources.md#r-e9de186abfe492) produced `3689e2942e2108436a70a3fd4f1f64095d61bb5ba1fdac2724f3286ed4d4b6d3` at the same source. A later attempt to reuse the preview directory stopped at its lock and supplied zero samples. [Setup failure](Evidence/sources.md#r-c1071033d2b3f8) · [Preflight](Evidence/sources.md#r-a3c7021268c597). The existing preview stayed in place.

The measured run used an isolated copy of all 69 reviewed build files. The [adapter](Evidence/sources.md#r-3bb06e846bc74e) replaced the rebuild with source and output checks and pointed imports at the clean checkout. The [runner](Evidence/sources.md#r-e2dceb999b7ad0) retained the measurement function, profile settings, sampling loop and statistics. [Differences and hashes](Evidence/runs.md#r-3380e9e4d9639f).

### Same source, separate build · excluded from current results

[Run settings](Evidence/runs.md#r-e438f293790c88) · [Measurements](Evidence/sources.md#r-e9de186abfe492)

| Profile | n | Title p75 | Playable p75 | Including reaction, p75 | Artwork observed, p75 | Max bytes at art check |
| --- | --- | --- | --- | --- | --- | --- |
| Desktop · local | 7 | 1423.7 ms | 2885.5 ms | 3588.5 ms | 3612.9 ms | 2,299,456 |
| Desktop · shaped | 7 | 1519 ms | 2812.8 ms | 3502.6 ms | 3550.8 ms | 2,299,456 |
| Pixel 7 emulation · shaped, CPU ×4 | 7 | 2472.8 ms | 3860.4 ms | 6416.5 ms | 6634.9 ms | 2,299,456 |

<a name="frames"></a>
## Timber and Crown at native cadence

**12/12 route assertions passed.** 9/9 desktop p95 observations inside the respective limits and 3/3 emulated phone p95 observations inside the respective limits. [Test design](../../scripts/m3-traversal.mjs) · [Run report](Evidence/sources.md#r-54508cfa71994f) · [Samples by trial](Evidence/sources.md#r-f7480b6b51479a) · [WebGL counters](Evidence/sources.md#r-f086121494b00e)

Each isolated browser starts on the illustrated title and reaches the takeoff or checkpoint through a legal, accelerated input path. The clock then returns to native animation frames. Only these windows measure timing. The test sends keyboard events. Each window uses 10 Mbps and 100 ms of delay. The emulated iPhone layout uses a fourfold CPU slowdown on the desktop. These short trials cannot establish sustained mobile speed.

| Profile | Window | Intervals | p95 | Worst | Over 50 ms | Average fps | Observation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [Desktop · balanced](Evidence/sources.md#r-881f2551c65642) | [Timber · tap](Evidence/sources.md#r-c30abfef91bc64) | 66 | 18.2 ms | 18.9 ms | 0 | 56.6 | Inside target |
| [Desktop · balanced](Evidence/sources.md#r-7c289aa46dfcfe) | [Timber · long](Evidence/sources.md#r-82c1b35091dfb4) | 58 | 18.2 ms | 18.6 ms | 0 | 56.8 | Inside target |
| [Desktop · balanced](Evidence/sources.md#r-51158b6c3240a2) | [Crown · falls](Evidence/sources.md#r-bf426fc54ace3a) | 421 | 18.1 ms | 18.6 ms | 0 | 56.7 | Inside target |
| [Desktop · performance](Evidence/sources.md#r-cb361aaf371909) | [Timber · tap](Evidence/sources.md#r-66487cae8c54ed) | 89 | 18.2 ms | 18.4 ms | 0 | 56.5 | Inside target |
| [Desktop · performance](Evidence/sources.md#r-cc6b1709b3dfd2) | [Timber · long](Evidence/sources.md#r-af5392fed9f750) | 57 | 18.2 ms | 18.6 ms | 0 | 56.8 | Inside target |
| [Desktop · performance](Evidence/sources.md#r-9726d4b94b851f) | [Crown · falls](Evidence/sources.md#r-9b324f8515414f) | 420 | 18.1 ms | 18.7 ms | 0 | 56.7 | Inside target |
| [Desktop · high](Evidence/sources.md#r-95b7bbf99f0824) | [Timber · tap](Evidence/sources.md#r-b58e30486b7106) | 66 | 18.2 ms | 18.9 ms | 0 | 56.6 | Inside target |
| [Desktop · high](Evidence/sources.md#r-3b37bb74ed2fc3) | [Timber · long](Evidence/sources.md#r-d070b00af52034) | 58 | 18.4 ms | 18.7 ms | 0 | 56.6 | Inside target |
| [Desktop · high](Evidence/sources.md#r-2bb89f86d049ae) | [Crown · falls](Evidence/sources.md#r-09925459a0d368) | 421 | 18.1 ms | 18.6 ms | 0 | 56.7 | Inside target |
| [iPhone proxy · high](Evidence/sources.md#r-29b5dac63556ca) | [Timber · tap](Evidence/sources.md#r-223e2384e72d7f) | 65 | 18.2 ms | 35.2 ms | 0 | 55.7 | Inside target |
| [iPhone proxy · high](Evidence/sources.md#r-238c5d5ed4453b) | [Timber · long](Evidence/sources.md#r-d75a1efd7537c4) | 49 | 34.4 ms | 160.1 ms | 2 | 46.2 | Inside target |
| [iPhone proxy · high](Evidence/sources.md#r-4483bc1c4de21b) | [Crown · falls](Evidence/sources.md#r-0a1586f49cc673) | 421 | 18.2 ms | 18.7 ms | 0 | 56.5 | Inside target |

On a tap, Pip must reach the apron at support 15 without an award. A short ledge catch and deliberate drop are allowed. A long jump must reach deck 20 and save Timber. Each Crown trial requires three recoveries at support 3, exactly two health lost each time, checkpoint rank 1 retained and movement afterward.

| Crown profile | Fall 1 | Fall 2 | Fall 3 |
| --- | --- | --- | --- |
| [Desktop · balanced](Evidence/sources.md#r-bf426fc54ace3a) | 722.6 ms | 739.8 ms | 729.6 ms |
| [Desktop · performance](Evidence/sources.md#r-9b324f8515414f) | 722.4 ms | 726.8 ms | 725.7 ms |
| [Desktop · high](Evidence/sources.md#r-09925459a0d368) | 741.6 ms | 726.3 ms | 722 ms |
| [Proxy · high](Evidence/sources.md#r-0a1586f49cc673) | 728.8 ms | 761.6 ms | 742.1 ms |

<a name="entries"></a>
## Cold entries, shared costs and returns

| Area | First visits | First visit bytes | Largest revisit | Additional requests with positive transfer | Doorway to ready |
| --- | --- | --- | --- | --- | --- |
| [Meadow Rise](Evidence/sources.md#r-5b46fe45c84518) | 12 | 88,376 | 0 B in 12 | `meadow-tujeCv74.mp3` | 476.4–1132.2 ms |
| [Ring Isles](Evidence/sources.md#r-2b28615e500cb4) | 4 | 2,070 | 0 B in 12 | `ring-CnBKdxO8.js` | 264.8–563.5 ms |
| [Ember Stair](Evidence/sources.md#r-2b28615e500cb4) | 4 | 2,362 | No revisit | `ember-DsLFgKsY.js` | 352.7–797.6 ms |
| [Crown of Skykeep](Evidence/sources.md#r-2b28615e500cb4) | 4 | 157,369 | No revisit | `crown-BT3wwsS5.js` · `crown-sunwing-C_jfHUWL.glb` | 589.1–812.4 ms |

These costs cover additional transfers after entering an area. Browser Resource Timing groups completed requests by start time from a doorway to the next doorway. A positive status 200 transfer for a named resource in each area is required in the checkpoint test. 157,369 bytes was the largest first entry in these paths against 4,000,000. Skykeep, fonts, shared artwork and Pip also contribute to the initial budget. A zero can reflect browser cache or inline data. The repeat column only covers revisits in this trace. A single visit supplies no evidence of revisit traffic.

Entry delays include accelerated setup and instrumentation. Keep them separate from normal gameplay loading. The receipt preserves the order of entries, individual request names and bytes. The routes stop after resolving the first Crown checkpoint or a Timber attempt. Ending, newly opened panels and longer postgame play call for separate coverage.

<a name="meters"></a>
## Where rendering work appears

The [instrumented diagnostic](Evidence/sources.md#r-7d3bc5ab311f33) sampled the first 60 submitted play callbacks per area along the accelerated path to Crown. Balanced at desktop resolution, with shadows included. The browser reported timer support and no disjoint event. The [instrumentation](../../scripts/m3-browser/webgl.mjs) counts instanced draws and measures CPU submission separately from GPU queries.

| Area | Draws median / max | Triangles median / max | CPU submission p95 / max, ms | GPU query p95 / max, ms | New sources · RGBA8 equivalent, bytes |
| --- | --- | --- | --- | --- | --- |
| [Skykeep](Skykeep.md) | 91 / 112 | 126,323 / 128,936 | 9.2 / 541.2 | 14.85 / 568.8 | 134 · 171,514,536 |
| [Meadow Rise](Meadow-Rise.md) | 57 / 70 | 104,392 / 106,952 | 2.6 / 8.9 | 3.05 / 7.52 | 4 · 2,228,224 |
| [Ring Isles](Ring-Isles.md) | 38 / 44 | 59,122 / 59,480 | 4.3 / 47.5 | 4.03 / 42.29 | 7 · 2,293,760 |
| [Ember Stair](Ember-Stair.md) | 46 / 50 | 77,471 / 77,649 | 2.1 / 162.3 | 5.04 / 156.72 | 4 · 720,896 |
| [Crown of Skykeep](Crown-of-Skykeep.md) | 33 / 36 | 76,170 / 76,534 | 2.5 / 234.3 | 3.52 / 228.2 | 7 · 6,815,744 |

The largest Skykeep sample was number 1 of 60. It took 541.2 ms to submit and returned a GPU timer of 568.8 ms. Inspect first entry and the immediate Start path. This instrumented pass cannot establish the cause or be combined with the real animation frame intervals. Do not add the two timer columns.

The upload column counts each distinct image or canvas the first time this diagnostic sees it. Shared and title allocations may precede an area. It excludes audio, buffers, mip levels and driver overhead. It cannot establish resident memory or a leak.

<a name="development"></a>
## Desktop stability · development server

**Technically verified for the source exercise.** The stock integrated run completed 39.5 minutes, 72 entries, five remounts and six graphics interruptions. Each graphics interruption paused until Resume and movement recovered. A separate tab interruption also recovered. The final reload returned to Skykeep with all 16 saved and the campaign complete. There were no reported browser error events during the soak.

[Complete report](Evidence/sources.md#r-f570369a2999da) · [Empty-save route](Evidence/sources.md#r-ec2444736c1a43) · [Event log](Evidence/sources.md#r-ecefd3848b856f) · [Per-frame samples](Evidence/sources.md#r-22dc111db0921f) · [Browser events](Evidence/sources.md#r-f3b0f92f208f51) · [Browser console](Evidence/sources.md#r-010de472ffcccf) · [Before timed play](Evidence/sources.md#r-ced43cd9f87d3c) · [Launch](Evidence/runs.md#r-751f2b0b254da2) · [Runner](../../scripts/desktop-soak/run.mjs) · [Resource rules](../../scripts/desktop-soak/checks.mjs) · [Browser probe](Evidence/sources.md#r-54a21266890078)

The runner uses development-only diagnostics with production Pip and illustrated M3, Balanced, Free, 1280 × 800. It starts with empty storage and completes the automated campaign, including victory and credits, before the timed loop. This checks source dd75404. It cannot establish the stability of the compiled output or the downloadable file.

The 39.5 minutes include diagnostics, gateways, pauses and restarts. Untraced traversal contributes 1597 seconds. An additional 15 seconds were profiled and excluded from the table. Frame intervals are differences between successive animation callbacks, recomputed from raw timestamps and checked against the runner for every zone. Samples cover movement within the start platforms. They do not measure a full speedrun.

| Area | Windows | Active s | Frames | p50 ms | p95 ms | p99 ms | Longest ms | >20 ms | >50 ms | Mean fps |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Skykeep | 17 | 85 | 4,890 | 17.5 | 18.1 | 18.5 | 29.2 | 7 | 0 | 57.5 |
| Meadow Rise | 54 | 378 | 21,716 | 17.5 | 18.1 | 18.5 | 41.2 | 4 | 0 | 57.5 |
| Ring Isles | 54 | 378 | 21,763 | 17.5 | 18.1 | 18.5 | 219 | 17 | 1 | 57.6 |
| Ember Stair | 54 | 378.1 | 21,784 | 17.5 | 18.1 | 18.5 | 23.3 | 6 | 0 | 57.6 |
| Crown of Skykeep | 54 | 378 | 21,771 | 17.5 | 18.1 | 18.5 | 33.3 | 26 | 0 | 57.6 |
| Overall | 233 | 1597 | 91,924 | 17.5 | 18.1 | 18.5 | 219 | 60 | 1 | 57.6 |

The Ring pass included a 219 ms gap. Machine samples bracketing that interval show unrelated activity, including file indexing, at coarse intervals. No causal attribution is possible. Recheck this approach separately on the compiled output. All gaps of at least 50 ms are listed below. Times are approximate, aligned to the host record at the end of each traversal.

| Zone | UTC estimate | Trace line | Sample index | Gap ms |
| --- | --- | --- | --- | --- |
| Ring Isles | 2026-12-21T02:28:52.719Z | 178 | 48 | 219 |

These transition times measure the runner’s arrival checks in the development build. The 18 accelerated Crown revisits recorded all three checkpoints, a portal return and no duplicate award. Those climbs are excluded from the timings. Ordinary warm samples include hub returns.

| Arrival | Samples | p50 ms | p95 ms | Max ms |
| --- | --- | --- | --- | --- |
| First after mount | 24 | 214.6 | 618.8 | 973.4 |
| Warm | 102 | 715.2 | 881.8 | 1094.5 |

After two tours per renderer, 96 comparable scene samples stayed within the session and the corresponding renderer baselines for geometries, textures and shader programs. The high columns include settling. These are live renderer counters. They cannot establish absence of memory leaks or bound whole-process heap use.

| Scene | Warmed frames | Geometry | Textures | Programs | High geometry | High textures | High programs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Skykeep | 48 | 71 | 43 | 50 | 72 | 43 | 51 |
| Meadow Rise | 12 | 41 | 23 | 49 | 41 | 23 | 49 |
| Ring Isles | 12 | 31 | 16 | 34 | 31 | 16 | 34 |
| Ember Stair | 12 | 38 | 16 | 38 | 38 | 16 | 38 |
| Crown of Skykeep | 12 | 30 | 22 | 34 | 30 | 22 | 34 |

<a name="conditions"></a>
## Hardware and measurement limits

Intel(R) Core(TM) i7-8700K CPU @ 3.70GHz, 31.9 GiB RAM · Chrome 159.0.8154.113 · GeForce GTX 1070 · driver 560.94 · 60 Hz display. The test ran in a disposable profile with hardware graphics. The hardware samples give machine-wide load and memory. Other applications share that hardware.

| Run | GPU readings | GPU range | GPU memory | Thermal flags | CPU load | Free memory | Sources |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Cold · reviewed | 47 | 43–51 °C | 1204–1693 MiB | 0 | 16–73 % | 10.1–11.1 GiB | [GPU samples](Evidence/runs.md#r-fb321b5af30b74) · [Host samples](Evidence/runs.md#r-4631f5c62dc8d5) · [Console](Evidence/runs.md#r-83d5d9bf717eee) · [Exit status](Evidence/runs.md#r-6e22a99cfb8dbd) |
| Cold · rebuilt | 63 | 42–51 °C | 1204–1684 MiB | 0 | 4–79 % | 11.2–12.7 GiB | [GPU samples](Evidence/runs.md#r-fa3b2c0064cc47) · [Host samples](Evidence/runs.md#r-9676a1c3cbbb37) · [Console](Evidence/runs.md#r-3285b40dfec5ba) · [Exit status](Evidence/runs.md#r-e00cb8e647a9e4) |
| Traversal | 111 | 44–56 °C | 1204–1841 MiB | 0 | 17–68 % | 9.6–11 GiB | [GPU samples](Evidence/runs.md#r-59ef8be0df9832) · [Host samples](Evidence/runs.md#r-68a3849c298089) · [Console](Evidence/runs.md#r-c0073d0a045f81) · [Exit status](Evidence/runs.md#r-3f583491a43968) |
| Stability · development | 803 | 42–50 °C | 1270–2009 MiB | 0 | 14–74 % | 6.4–9.8 GiB | [GPU samples](Evidence/runs.md#r-51a4687be74f01) · [Host samples](Evidence/runs.md#r-2962f03ca9e8f3) · [Console](Evidence/runs.md#r-1ed468a41deb3e) · [Exit status](Evidence/runs.md#r-326ea088791540) |

The GPU log samples temperature and hardware or software thermal slowdown flags about every three seconds. Host samples are taken before, roughly every 45 seconds and after each run. Peaks between samples may be missed. Overall memory includes unrelated applications. Phone memory, power, temperature and physical gameplay are still open.
