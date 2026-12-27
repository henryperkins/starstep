# Skykeep Build 1 · Illustrated refinement

**Historical pass.** Henry subsequently [accepted Build 1](2026-12-25-skykeep-castle-build-1.md#accepted-checkpoint--26-december-2026) on 26 December 2026 and authorized Build 2A visual preproduction. The findings and review checklist below belong to this earlier pass.

Henry authorized the visual and rendering pass after the [integration checkpoint](2026-12-25-skykeep-castle-build-1.md#return-time-limit) and approved the illustrated Skykeep opening adjustment. For subsequent work the [current limits](../specs/2026-12-24-skykeep-castle-design.md#limits) permit Skykeep artwork downloads within 1,000,000 bytes and the current compressed startup budget. No acceptance, release or later build is implied.

## What changed

The six concepts and the existing title guided the pass. The earlier game view hid much of the western roof behind the HUD. The central tower read as another square platform, the arch faces lacked depth and the stars were hard to see against the roof.

- Added stepped teal and terracotta roofs, round drums, carved limestone, arched reveals, brass edges and winged standards. Each pitched roof still fades as a unit to expose the real landing. Set the pair of small pinnacles beyond the north edge, clear of the route. The bell and belfry pennants stay in Build 2.
- Grouped flowers at the path edges, rooted ivy in the walls, varied the grass and joined the paving across the terraces. The winged letter sits flush with the stone. The fountain fork stays open and the yard stays plain. The brighter blue sky and banks of cloud frame the central flag.
- Adjusted only the [normal Skykeep opening](../specs/2026-12-24-skykeep-castle-design.md#the-first-view). Kept 25.3% below Pip’s feet on desktop. On the shorter phone the two-line hint has about 14 px of clearance. The HUD and reduced-motion camera retain their existing behavior.
- Lit the diadem and the sixteen points along the existing thread. The two inner pairs cross plain teal. The saved crest wall still reflects earned progress independently of the sky. The reveal and return keep their timing.

## Evidence

**Tested game** `763ce68a199222f9fab2d04057546ff28d4fd421`. The clean, remote-free production build had digest `6c7cc19c8d40144526bac024027c52c224bfe2a3184f236d49906ac7c257aa7e`. The loaded entries, revision, Pip identity and Save V2 matched. The isolated source matched all 79 recorded solids in order, including the wider walk, deeper wall 30, barrier 94 and both closures. The five courses, 16 IDs, four gates, courtyard view, breeze, living scenery and story were present.

- Standard ran once at `6cd17b1`. Typecheck, lint, library (59), scripts (479), assets (3), technical validation of Pip and 12 other models, build and paired smoke passed. Inspected desktop and mobile captures. **Game had 1,022 passes and three failures** comparing the sky with and without the village setback. The final fix chooses the Keep sky by course. The original assertions stayed intact. Quick passed on the fix (87 tests, lint and types), as did the 12 focused gatehouse and skyline tests and 12 further camera and horizon cases. Active sky geometry matched the preceding render across five courses and three presets. No second Standard or release certification.
- In the stamped game, W+A and W+D moved left and right during forward travel. Both cameras yielded to manual look. Emulated touch covered jump, rotation, movement and reload with a saved crest. Opening diagnostics covered 35,442 normal and 35,442 reduced-motion frames at 30, 60 and 144 Hz. No hidden Pip, clipping or damage appeared on those paths. Five opening sizes, both camera modes, short hints and the gatehouse approach have focused coverage.
- Compared development renders at `8deacf1` and `ff07d51`, updating the short view with the `6cd17b1` framing. Inspected the gates, fountain, walls, roofs, arch undersides, recovery walk, ground handoff and return. All six covers worked independently. Checked haze on three presets and both motion settings. The browser cases used controlled development positions for views off the timed route. Across five returns per browser the illustrated scene’s geometry, texture and program counts stayed level after warm-up in Chrome, Firefox and WebKit.
- Checked 65 points in the reveal at 11 aspect ratios against the castle and solid boxes. Browser cases included normal reveal, rotation, reduced motion and a deliberately failed model request. The finale awarded the fifteenth saved crest in the synthetic run, showed all sixteen stars and returned to play. Reduced-motion portrait still shows less sky when gameplay resumes.

### Frame cost

Matched Chrome Balanced development views, including visible scenery and shadows. The historical desktop design reference was 128 calls and 171,750 triangles with allowances of 4 and 18,000. The active comparison below starts with the already integrated castle.

| View | Draw calls | Triangles |
| --- | ---: | ---: |
| 1280 × 800 | 146 → 131 | 191,520 → 185,704 |
| 390 × 844 | 115 → 103 | 168,090 → 162,110 |
| 360 × 800 | 113 → 99 | 167,940 → 161,554 |
| 320 × 568 | 120 → 113 | 169,214 → 179,981 |
| 844 × 390 | 148 → 133 | 192,933 → 188,059 |
| East wall | 117 → 103 | 139,482 → 150,494 |

The castle batch uses 9,941 triangles plus a 570-triangle shadow pass. The turf uses 1,752 and the 454 grass instances use 3,632. Crest instancing, reduced garden shadow geometry and reuse of static buffers and maps offset the added detail. Keeping 14 terrain maps available away from the court costs an estimated 27.3 MiB with RGBA8 mipmaps, excluding finishes and driver overhead. Landscape used 52 textures against a general guideline of 40. Check memory and sustained pacing on the phone.

### Production timing

Foreground Chrome 159.0.8154.113 on Windows with an idle GTX 1070, 1280 × 800, DPR 1, Smart Follow, Balanced and normal motion. Illustrated defaults included haze, wind, wildlife, terrain, lighting and story. No quality fallback was indicated. Each route used a fresh disposable profile with only the Meadow summit crest saved. A second visit in the same session measured the warm return. Keyboard input took Pip around the fountain and through the Meadow gate. The portal route included three jumps up to the summit.

| Meadow to Skykeep | Render mark gap | Between presentations | Under 150 ms |
| --- | ---: | ---: | --- |
| Pause menu, first | 69.0 ms | 124.453 ms | Pass |
| Pause menu, warm | 40.0 ms | 89.344 ms | Pass |
| Portal, first | 64.3 ms | 124.035 ms | Pass |
| Portal, warm | 52.5 ms | 122.435 ms | Pass |

The last Meadow render and first playable Skykeep render mapped to adjacent full Chrome compositor presentations. The frame pairs were 623–624, 954–955, 980–981 and 1662–1663 respectively. The two ends of each interval agreed with Chrome’s frame-displayed events. These browser timings include any tracing overhead. They do not measure physical pixels or input latency.

All four measured returns were under 150 ms. Outside the traces, the four courtyard walks and two separate yard runs measured 18.2–18.3 ms p95 against the desktop limit of 20 ms. During the first arrival, animation-frame intervals reached 317.5 and 231.7 ms in the pause session and 318.6 and 211.5 ms in the portal session. All four occurred during the initial descent, before horizontal movement. Warm walks and yard runs had no intervals above 50 ms. Physical phone performance remains open.

## Owner review at this pass

- Judge the scale from Start, read the gates at the fountain, look around while backing toward the gatehouse and compare both camera modes. The towers remain farther apart and the castle fills less of the frame than the concept. The approved walking surfaces and margins remain intact.
- Turn inward on wall 29, try the west roof and dive from the belfry and east wall. Walk home under arch 33. Earlier work found later losses after extra jumps on the south edge, a 3.53-unit cut by 33 and a 1.76-unit portrait close-up under the belfry. Those cases remain open. See the [earlier findings](2026-12-25-skykeep-castle-build-1.md#technical-and-gameplay-evidence).
- Try both ways home, then check the stars, saved crest wall and return to play. In portrait check hint clearance, rotate while moving, try reduced motion and compare the same path under sustained play. Physical phone p95 must be at most 40 ms. Computer and phone review and owner acceptance were pending at this pass.
