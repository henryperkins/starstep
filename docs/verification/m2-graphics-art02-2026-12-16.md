# M2 graphics comparisons and ART-02 review · 16 December 2026

**Desktop evidence collected. ART-02A and ART-02B remain open.** Keep toon A and Balanced as working settings. Outstanding owner decisions cover the material profile, D8 and the camera, controls and opening on this revision. The [plan](../superpowers/plans/2026-12-15-m2-and-16-crest-m3.md), [ART-02 protocol](../preproduction/stage7/art-02-review.md) and [decision ledger](../preproduction/stage7/phase-acceptance.json) retain their existing gates.

[Open the local review](../../artifacts/game-qa/m2/20261216-1613-graphics-art02/Review.html) · [Play Skykeep](../../artifacts/game-qa/m2/20261216-1613-graphics-art02/STARSTEP-Skykeep.html) · [Evidence guide](../../artifacts/game-qa/m2/20261216-1613-graphics-art02/README.md) · [Verified index](../../artifacts/game-qa/m2/20261216-1613-graphics-art02/index-02.json)

Start with a fresh disposable browser profile. Record the first invitation to play, the intended destination and anything confusing or unfinished before opening comparisons. “Nothing” is a valid response. Notes download locally. Keep the review page with its adjacent files. Evidence below is local and Git-ignored under `artifacts/game-qa/m2/20261216-1613-graphics-art02/`.

## What ran

Windows 11 build 26320, GTX 1070, Node 22.24.0, Three 0.187.0 and Chromium 156.0.8078.4. The isolated QA checkout used `b32ca4bb0a87261c523cf351d43fd5cf6e213805` plus the [gameplay and controls patch](m2-gameplay-controls-2026-12-16.md). The only additional tracked code change was to the [playable art lifecycle check](../../scripts/playable-art.e2e.mjs). The game, renderer, art, signed replay definitions, camera and controls are unchanged from the prior working patch.

| Identity | SHA-256 |
| --- | --- |
| Gameplay patch at entry | `f0749421bf2fda9e155d530010a53fe9498aa3a21c14984d1fb4c7487f47f08f` |
| Combined tracked patch in both checkouts | `827eed5ce6b7940196beeb406d8fadb1734c8354b9e25ff0c732c129a9c33674` |
| QA sources before the test correction | `3dd429ab67f4c97a15b58f4243c2e9ab675e8a2516532ad4c039b7497b588be3` |
| QA sources after the test correction | `8f12d219cc81007e3b49e35af3733888379351f2756a82697c426f8358a11dc0` |
| Verified playable inputs throughout | `8a40d99f0dac9ff6b5715537ea303bfe9917d0a07b65bb5a869ec920172139a5` |
| Fresh paired output | `1f48b255c09615f5f80350b0797d7abc087bdc76666763ef51fa08d14369e85f` |
| Portable opening | `cb025645c7321a322536e759a4aeaa8566e07921268ca6230c216afcca70c43d` |

The fresh build and 47 development and 40 production UI cases passed. Of 44 output files, only the build date in `nitro.json` differed. Typecheck, scoped ESLint, the 337 game tests, 27 material tests and the full 986-test run passed. The focused suites overlap the full run. The first full run inherited a browser-only extension setting and failed four extension tests. The repeat used ordinary test settings. The earlier repository-wide lint finding outside the game remains documented in the baseline.

Course checks, the original graybox, all 14 frozen replay definitions and the asset contract passed. Six replay traces matched across illustrated, intentional graybox and forced fallback, including the complete 6,508-tick, 11-crest campaign. All 24 recorded opening runs independently passed offline replay through tick 581. See `trace-01/`, `final-checks/` and `paired-output-after/`.

## Six graphics studies

The [graphics specification](../STARSTEP-Graphics-Update.md) calls for both isolated treatments and normal defaults. `studies-01/` exercised all 15 session switches, reset, reload, spawn, west, gate and Photo mode. The preset counts below describe the comparison build. They remain proposals for O05.

| Preset | Startup switches on | Mean draws off → defaults | Mean triangles off → defaults | Default CPU / GPU p95, ms |
| --- | ---: | ---: | ---: | ---: |
| Performance | 4 | 55.21 → 55.76 | 65,358 → 65,350 | 1.30 / 2.86 |
| Balanced | 12 | 56.35 → 57.19 | 65,413 → 73,100 | 1.50 / 4.12 |
| High | 14 | 56.72 → 59.79 | 65,430 → 76,682 | 1.50 / 2.92 |

`costs-01/` and `costs-02/` cover 23,680 instrumented draws across 35 passes at 1280 × 800 CSS pixels. Preset means use the first ten matched 80-frame windows. CPU time covers synchronization and submission, excluding simulation. Default frame intervals reached 18.1 ms p95 on all three. No disjoint timer window was used. High with switches off ranged from 2.25 to 4.74 ms GPU p95 as clocks changed. Small timing differences cannot rank presets.

| Phase | Findings and proposed disposition |
| --- | --- |
| 1 · Renderer | Keep Balanced as the ordinary default. Retain Performance and High as options pending wider hardware checks. The current startup defaults, requested and effective presets and resource settings are recorded in `studies-01/` and `binding-01/`. |
| 2 · Distance | Retain the procedural sky comparison. High horizon at arrival added one draw and 8,248 triangles. Shafts added three draws and six triangles. On the diagonal, the distant Ember sign’s 5th–95th percentile luminance span fell from 127.13 to 89.32 with haze and 87.98 with all six treatments. The close Meadow sample held at 175.53. This sign-mask proxy warrants a motion review and cannot establish text accessibility. |
| 3 · Life | At the High grass stop, wind added two draws and 5,008 triangles. Wildlife added one and 96. Camera, gameplay, saves and effect-event hashes matched within each Smart Follow and Free campaign across off, normal, zero-particle and extra-particle runs. The last filled all 28 slots for 6,289 ticks. Keep reduced motion and the pause checks below. |
| 4 · Contact | The 89 K03 checks passed. Ten illustrated and forced-fallback runs kept the square support and four dry corners, with water radii 1.20 and 1.09. The impact landed at tick 76. Ripples and reflections shared an extra draw. Reduced motion suppressed the moving response. High heat added one draw and 92 triangles in Ember. Keep the existing material and relative-contact tests for grass, sand, timber, stone, cloud and lava. |
| 5 · Restoration | Pending progress added no bed. One, two, four, eight and eleven confirmed IDs showed 9, 9, 27, 45 and 72 blooms. Eight and eleven in reverse order reproduced tracked scene state. Returning to one removed the frame. Review the image differences for both save orders below. No finale elements appeared. |
| 6 · Presentation | Keep introductions opt-in. Nine Meadow cases matched the first 90 control ticks for watched, early or late skip, held input, simulated pad and reduced motion against their respective controls. Photo export omitted the HUD and returned to Pause. Arrival glints changed mean draws by −1.15 with batching. The soundscape switch had no extra draw in the sampled windows. Audio mixing cost remains unmeasured. The craft study has head-bound eye geometry and no independent blink. Carry that into Pip review. |

**Image comparisons failed on hardware.** In `high-views-02/`, 174 of 192 checks passed. The 18 failures were all among 22 image assertions covering pause, title, idle, save order and scenery reset. The separate 640 × 400 software run passed all 192. For a controlled follow-up, both renderers used High at 1280 × 800 CSS, 2560 × 1600 buffer and 2048 shadows. All 16 static pairs matched exactly in software. On the GTX, 2–15 of 4,096,000 pixels changed per pair. Fifteen pairs peaked at one channel level. One immediate system-reduced pause redraw peaked at three, with two pixels at that maximum. A second decoder confirmed the counts in `buffer-check-01.json`.

Camera matrices, eye and gameplay state matched in these pairs. The reduced title and idle scene samples differed only in the spring time uniform. The [shader](../../src/game/art/spring-light.ts) ignores time while motion is disabled. This bounds the observed differences. Their driver-level cause remains unknown. No tolerance replaced the exact tests.

## ART-02A · Material comparison

The [signed kit](art-02-reconciliation.md) stayed separate from the illustrated game. The evidence includes 20 matching Device files, 19 tool hashes, signed runtime `61adf95`, art `91dd8e99` and the retained freeze. The fixed A ramp uses 62, 62, 108, 148, 196, 228, 255, 255. B uses zero metalness and roughness 0.92 for Pip, 0.72 for grass, 0.80 for sod, 0.88 for bank, 0.85 for both timber roles and 0.90 for stone and tablet. The full mapping is in `materials/material-profile.json`.

**Profile identity remains unresolved.** The rerun produced `720289e5db0908853788800ac16c115266c5077cf57b56a134476d73b76feb7e`. The historical packaged file was recorded as `3e407b8a515e30404e8f1c2c2c15338c6e15a9c93dce3a5421059dd180c1c3e6`. Its original bytes were unavailable for comparison. The serializer embeds December 12. This rerun took place December 16. Retain the earlier identity and select an explicit reproducible profile only after O01 review.

- **Matched poses.** SwiftShader captured 36 signed pairs and nine fitted pairs at desktop, portrait and landscape sizes. No outside-mask pixels changed. Pip’s mean mask brightness was 18.98–39.03 levels higher with A. B had stronger average outline contrast in 24 of 36 signed poses and stronger limestone edges in all nine gate samples. A led on 25 of 26 signed grass seams, with one tie. The white cuffs and boots favor A at the lip. Keep B available for the gate comparison.
- **Geometry.** The signed M01 wall pose had 105 sampled vertices inside the wall, deepest at the paw by 0.050 world units. At M07 the paw and cuff had 32 inside, deepest by 0.043. The M01 landing sole sat 0.0389 above support. The hat and torso obscure the sliding feet. Neither finish resolves fit. The fitted cap and sealed gate remain isolated studies.
- **Desktop timing.** The retained signed and fresh fitted Edge exports each passed debrief. Worst repeat p95 was 18.3 and 18.2 ms respectively. Operator confirmation remains outstanding. Two new local Chromium pairs gave at most 18.2 ms per repeat. The second pair ran in isolation. Each export contained 1,920 frames in eight A–B–B–A cold and warm passes, including first frames. Cold requests transferred bytes 32 times and warm requests reported zero 32 times. The old cached-cold fitted export remains excluded.
- **Stalls.** Every frame above 40 ms in those six desktop files was the first G1 cold frame at tick 199. The isolated pair spanned 55.2–212.5 ms there, with a worst warm frame of 18.7 ms and lowest signed and fitted window rates of 49.13 and 47.76 fps. A separate instrumented experiment spent 74–85% of its first cold CPU submission window inside `getProgramInfoLog`. It cannot establish causality or GPU time for the unmodified trials.
- **Budget.** Five trial textures cost 1,082,640 B raw, 1,081,238 B encoded and 1,082,738 B received. That would exceed the 450,000 B shared startup allowance by **632,738 B** if shipped together. All eight trial inputs received 1,591,127 B. Keep the current reuse approach for comparison. No budget exception was granted.

In 18 isolated texture checks, a successful opening reused the same 1254 × 1254 lawn image in Meadow, tinted `#f4ffed` and repeated by 11.4 / 7.4. With a corrupt first basin, Meadow kept its own 512 × 512 paint until a successful return. The other four surfaces used local canvas paint. These paths made zero separate trial PNG requests. Generation still costs bundle bytes, CPU and GPU resources. The five procedural maps matched the decoded trial images in SwiftShader. On accelerated Chromium all five differed, with mean maximum channel deltas of 0.17–1.69 levels per pixel. Disabling 2D acceleration alone also produced differences. Treat them as distinct outputs.

Across Performance, Balanced and High, 14 named Keep and six Meadow material bindings matched after resetting the effects and returning. The playable gate faces use 512 × 640 images. High uses a 16-step ramp and different lighting. These differences preclude treating the opening as the exact signed material specimen. See `binding-01/` and `reuse-03/`.

## ART-02B · Illustrated opening

[Play first](../../artifacts/game-qa/m2/20261216-1613-graphics-art02/STARSTEP-Skykeep.html), then inspect the review page’s **In motion**, **Routes**, **Gallery**, **Timber Trail** and **Source art** sections. The copy uses study Pip and the illustrated opening. Local Chromium and Windows WebKit exercised Start, Meadow entry, return, a saved Courtyard crest, reload, Continue, touch jump and rotation.

- The 24 silent opening clips use the actual HUD, 581 gameplay ticks and 290 movie frames at 30 fps. There are 14 synchronized stills per clip. Comparable branches matched their replay, camera and HUD traces. Mute was checked separately. Reduced Performance uses effective Free camera and adapted steering. Graybox is a same-build control. The corrupted basin is an intentional failure. Neither supplies an earlier illustrated release comparison.
- Six authored route movies per layout and 370 color/grayscale pairs include the bypass, approaches, practices, pending and saved states, denied save, retry and reload. These include scripted poses. The kit maps 24 entries, eight ART cases, 23 sources and 11 emitted files. The packet preserves those sources plus eight Pip study files. The captured kit accounts for 5,597,020 geometry bytes and an estimated 54,373,640 texture bytes including mip levels. These are unique kit resources, excluding driver overhead and other allocations.
- **Timber Trail.** Three layouts × three presets × five camera conditions × two jumps produced 90 cases. All 2,250 disc samples from tick 585 through contact had pixels outside the real HUD, minimum 859. Each accepted mask repeated twice with exact RGB restoration. The probe rejected 77 unstable readbacks. The long jump reached MP04 at 604 and earned the crest at 606. The miss landed safely on MP00 at 614. Both stayed on their supports to 629.
- The 18 Balanced clips show the 45-tick sequence at half speed. In portrait Smart Follow, “Deck left” precedes visible deck pixels until tick 592 on success and 597 on the miss. At 609–613, both boots and the grass catch contributed pixels in all nine Balanced miss views. At 614 one boot was hidden in all Free and game-reduced views. In landscape reduced, the visible boot contributed only ten pixels. Check whether a player understands the landing and retry in motion on a phone. The ID passes, simulated controls and scripted miss cannot answer that.

The local review page passed 160 interaction and layout checks at 1280 × 800, 390 × 844, 844 × 390 and 320 × 568. Chromium decoded 1,754 distinct images across 1,079 selectable still combinations. All 54 movies loaded and sought to three positions. No console or page errors were recorded. See `check-final/`.

### Local production measurements

Two sets of eight fresh accelerated Chromium starts used the matching compiled outputs with local Brotli, 10 Mbps and 100 ms latency at 1920 × 1080. Four runs per set were instrumented. Title visibility is a proxy for interactivity. Each timing applies only to this route on this machine.

| Measurement | First set | Rebuilt set |
| --- | ---: | ---: |
| Maximum startup received | 1,165,313 B | 1,159,553 B |
| Visible Start / settled art / grounded hub, p75 | 1.38 / 1.79 / 2.12 s | 1.38 / 1.74 / 2.11 s |
| Desktop traversal p95 | 18.1 ms over 1,963 intervals | 18.1 ms over 1,960 intervals |
| Cold Meadow entry / return p95 | 719 / 656 ms | 843 / 736 ms |
| Warm entry / return p95 | 473 / 651 ms | 506 / 689 ms |
| New Meadow transfer on entry | 85,561 B | 85,561 B |

The last row is the first new Meadow request after loading shared code and assets in Skykeep. Other uncached courses, physical devices, lower-end graphics and the sustained soak remain outside these measurements.

### Corrected lifecycle check

The original assertion failed on “west inlay cache”. The [renderer](../../src/game/render.ts) evicts GPU textures on leaving the Keep while retaining canvas and material objects. The corrected test checks the old WebGL handle, a live upload on return, identity of the retained objects, event counts and double disposal. Three negative controls detected a retained GPU copy, substituted material and premature release.

The software browser passed 20 measured transitions and five remounts. The marker and inactive seal had 10 exits, 11 texture disposal events including final cleanup in Meadow, and one material disposal each. Delayed and corrupt payloads for all three opening files left zero stale Keep roots and one live basin on return. Partial installation cleaned up once. The separate 18 reuse runs verified direct double disposal from a live Keep with both handles resident, then absent after the first call. See `installation-01/`, `installation-02/`, `cache-negative-01/` and `reuse-03/`.

## Remaining decisions in order

1. **P01 and O01.** Only a service check was present in the private collector at the last check. Obtain the four untouched signed and fitted portrait and landscape exports on the same physical phone and browser. Record operating conditions, debrief each export and reconcile all six identities, transfer costs, fit and stalls. Record the owner’s material decision. The conditional [D8 R2 file](../../artifacts/game-qa/m2/20261216-1613-graphics-art02/materials/ART-MR-V01-61adf95-rest-A-r2.png) matched `8717400bec81439d276dbbc67c23d234c9fcdea1b8cd7c255c249f357d87432a` at 2,613,521 B. Recheck at decision time. Tested A can activate that exact file. B or changed bytes need a new reference decision.
2. **P02 and O02.** Obtain separate camera and control decisions with physical controller, iPhone Safari and Android Chrome evidence. Include uncoached observations of the portrait gate, Timber launch and both catches.
3. **O03.** Repeat affected captures with the selected finish, accepted controls, actual phone orientations, live HUD, required original comparison and physical results. Record the owner’s first impression and explicit illustrated-opening verdict separately.

The inventory still has 57 dispositions, five bindings and zero production-verified deliveries. No candidate gate, owner acceptance, production authorization or M3 changes are claimed. The locked M1 checkout, branch and tag remained at `c06ff71`, the local iPhone branch at `afb9fbe`, and main at `b32ca4b`. Prior evidence and both isolated worktrees were preserved.
