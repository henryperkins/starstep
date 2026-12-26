# Skykeep visual review

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

December 13, 2026 · M2-07 · provisional toon A

[Play Skykeep](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/STARSTEP-Skykeep.html) · [Compare the artwork and watch the routes](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/index.html)

**The owner accepted Skykeep’s visuals for this build.** On first impression the owner said “The visuals” made them want to pick up the controls. After the playable build and comparisons, the owner chose “Accept the Skykeep visuals for this build”. No specific visual objection was raised. This verdict covers the provisional courtyard only. Physical phone trials, final material choice and production certification remain open.

The [recorded decision](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/owner-verdict.json) identifies the exact file and [original review page](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/as-reviewed.html). The expanded gallery adds verification evidence. These are local files in the ignored game evidence directory.

## What the owner reviewed

The owner separately authorized production authoring and integration of the Skykeep batch using provisional toon A. The [owner record](../preproduction/stage7/owner-decisions.md#skykeep-production-exception--december-13-2026) limits that exception to the hub. The [implementation plan](../superpowers/plans/2026-12-13-skykeep-visual-completion.md) defines the checks. The [Stage 7 register](../preproduction/stage7/asset-inventory.json) retains its existing approvals and pending evidence.

| Reference | Identity |
| --- | --- |
| Original illustrated comparison | `cf07bcbdbceced0de53e92c314bd1909b6129846` |
| Current base, including the separately landed touch controls | `5b2bf93b17de505967c5326b1d22eee08937d4b9` |
| Isolated local QA snapshot | `8c795d6582bcc753e9276341ab59a59fb9be045e` |
| Standalone file, SHA-256 | `32268cc2b66e17dc87c92d0152ccd77cf68a85be6771bd2afa37bcb07269b370` |
| Playable art, including the renderer and HUD | `6d4e46152007980e5c43096b8bcf68a8bb1eaa7aef99423854b4c51340b202f1` |
| Signed game and geometry | `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961` |
| Reference artwork | `91dd8e99ec6832765ca0ca5a8c212f3934c07d7e` |

The snapshot includes 32 scoped files over the touch control revision. It exists in a private detached verification checkout without a remote. The working branch retains unrelated local changes. The owner verdict and this report were added after the snapshot. The standalone export and browser checks use the same game sources. The standalone file builds a single client bundle with embedded game CSS and assets. It retains the normal external font and platform links. The measured transfer is for the production web build.

## What changed in play

- At the first landing, follow the bronze-edged green arrow toward the spring’s west side. Carved sprigs repeat on the curved slabs. The stone lip and soil remain distinct from the grass. Taller verge foliage that crossed Pip’s boots has moved out of the route. The basin keeps its packed geometry, with a painted tile border, inset water and ripples. Its square top, corners and third coin are intact.
- The wall has recessed joints, carved piers, coping, ivy and metal details. Look up from the edge of the courtyard for the square tower’s folded terracotta roof, finial and pennant. The flat roof reached by the three crates remains a different surface.
- A leaf, a winged ring over an island, and rising copper steps distinguish the entrances. The labels and costs come from the actual doors. The sealed tablets change between a lock and a check at 0, 1 and 3 crests. At two crests Ember Stair stays locked. The view no longer fades the painted panel when Pip and the camera are both in front of it.
- The wall has one cell per crest. A cut stone recess means unearned. Open brass corners mark session progress that has yet to save. Solid luminous inlays mark confirmed progress. The compass lights with confirmed progress. Pending progress can open a door without lighting that seal. The portrait status and recovery controls flank the inserts. The segmented health meter, score, Pause and Retry save remain live.
- Three worn plank tops, recessed pegs and side-only braces show the climb. The timber post and hoop give way to a flush socket at pickup, including a pending pickup. The roof landing, collision and pickup timing remain as signed.
- Lookout edges, exposed pad end grain and the three practice stripes line up with their supports. Kick marks are confined to the two facing walls. Four trees and three shrubs use the existing instanced shapes with additional leaves. These are Skykeep bindings of shared ingredients.

### Scope

No change to the level data, movement, simulation, unlock costs, save schema, chase camera trajectory, geometry freeze, PCF shadows, fog or lighting. The gate fix affects how illustrated meshes shade the view. Graybox, fallback and illustrated modes remain distinct. No course interiors, shared Pip replacement, red pickups, checkpoints, audio or deferred architecture were added.

## Where to look in the game

The six routes use the real HUD. Each set contains 748 rendered frames, one every two simulation ticks, encoded at 30 fps without audio. These are deterministic replays and test branches. Use the performance runs to judge frame delivery. The [desktop log](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/tour/tour.json), [portrait log](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/portrait/tour.json) and [landscape log](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/landscape/tour.json) retain the camera transform, position, action, support and progress at every sampled tick.

| Route | Desktop · 1280 × 800 | Touch layout · 390 × 844 | Touch layout · 844 × 390 | What the clip shows |
| --- | --- | --- | --- | --- |
| SK-R01 | [West bypass](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/tour/west.webm) | [West bypass](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/portrait/west.webm) | [West bypass](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/landscape/west.webm) | 17–257 · First turn, spring and Meadow prompt |
| SK-R02 | [Courtyard](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/tour/courtyard.webm) | [Courtyard](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/portrait/courtyard.webm) | [Courtyard](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/landscape/courtyard.webm) | 35–257 · West plants, crest and return |
| SK-R03 | [Roof](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/tour/roof.webm) | [Roof](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/portrait/roof.webm) | [Roof](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/landscape/roof.webm) | 1711–2115 · Crate ascent, pickup, Continue and landing |
| SK-R04 | [Lookout](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/tour/lookout.webm) | [Lookout](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/portrait/lookout.webm) | [Lookout](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/landscape/lookout.webm) | 113–413 · Supports 0, 8, 9, 10 and return |
| SK-R05 | [Long jump](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/tour/pads.webm) | [Long jump](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/portrait/pads.webm) | [Long jump](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/landscape/pads.webm) | 245–383 · Launch, crossing, landing and stop |
| SK-R06 | [Wall kicks](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/tour/walls.webm) | [Wall kicks](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/portrait/walls.webm) | [Wall kicks](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/landscape/walls.webm) | 285–465 · Both contact faces and exit |

### Eight art checks

[Browse the 612 color and grayscale pairs](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/captures.html) or inspect [each frame and its state](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/review.json). The main set of 370 pairs passed with 33 west, 54 gate, 28 return, 90 roof and 165 practice pairs. A [supplemental set](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/small/review.json) adds 242 pairs at 320 × 568 and 640 × 360. Both sizes passed all five scene groups with the same verified inputs, after the hero and courtyard were ready. The west and roof tracks exercise Smart Follow and Free. Additional poses, deliberate storage failures and camera turns are labeled separately from legal campaigns. GEOM/SK-V04 and GEOM/SK-V05 remain the wall and pad geometry checks. GEOM/SK-V06 remains the written return follow-up.

| Case | Result in the reviewed desktop browser |
| --- | --- |
| ART/SK-V01 | [At tick 55](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/west-390x844-west-smart-55.png) the leaf points left before the text changes at 122. G1 itself starts outside the portrait frame. The signed crossing spans 62–111. The [prompt](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/west-1280x800-west-smart-255.png) appears at 255 and the route enters at 259 with zero crests. The timing of an uncoached player’s first turn was not measured. |
| ART/SK-V02 | The three signed crate tops support Pip at 1834, 1840 and [1909](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/roof-1280x800-smart-1909.png). The six top triangles carry no side braces. Coins k6 and k7 disappear at 1837 and 1908. |
| ART/SK-V03 | The [roof crest](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/roof-1280x800-smart-1941.png) is earned airborne at 1941. A separate neutral branch chooses Continue before 2011. The raised post and hoop have gone by the four contact checks at 2013–2016. The socket remains. Both camera modes reach support 7 at [2016](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/roof-1280x800-smart-2016.png) and hold it for all 100 ticks through 2115. The signed campaign still returns before landing. |
| ART/SK-V04 | [Meadow Rise](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/gates-1280x800-close-0-gray.png), [Ring Isles](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/gates-1280x800-close-1-gray.png) and [Ember Stair](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/gates-1280x800-close-2-gray.png) require 0, 1 and 3. In that order the open masks at 0–3 session crests are `100`, `110`, `110`, `111`. This includes pending progress. Each gate has a solid rear face. |
| ART/SK-V05 | SK-R02 and SK-R04 lead to different inserts. See the matched states below, including a failed first write, a failed later write and both reload branches. |
| ART/SK-V06 | [Short portrait](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/return-390x844-rotate-320x568.png), safe areas, rotation, the entrance prompt, feet, controls and save warning were checked with the live interface. Measurements are below. |
| ART/SK-V07a | Alternating wall contacts register supports 13 then 14. A same-wall attempt earns no completion. The [kick](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/practice-390x844-walls-344.png), turn and grounded exit are visible. |
| ART/SK-V07b | The [crossing](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/practice-1280x800-pads-312.png) follows supports 0, 11 and 12. The [miss](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/practice-1280x800-miss-350.png) recovers on 0. The two turns reset behind Pip. Practice adds no saved reward. |

The practice passes also cover all four island edges, the canopy, the tree by the second pad, tower, spring edge and corner, k1–k5 and the landing disc. The disc follows the real support and disappears above the void. Seven tree and shrub placements and five cue meshes match the signed anchors. Together with the roof checks this covers all seven gold coins and all three Skykeep crests.

### Restoration and HUD

The diagnostic fixture stopped Pip at (0, 0.58, 16), facing forward, with the actual game UI. During the denial tests only, the browser rejected writes to the game’s save key. This isolates the warning and retry behavior from the normal save path.

| State | Session | Saved | What is visible |
| --- | --- | --- | --- |
| [`nothing earned`](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/return-390x844-nothing%20earned.png) | None | None | Eleven recesses and a dark compass |
| [`pending`](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/return-390x844-pending.png) | Courtyard | None | Open corners, dark center, “Not saved yet” |
| [`durable`](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/return-390x844-durable.png) | Courtyard | Courtyard | Filled inlay, lit compass center, warning cleared |
| [`denied save`](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/return-390x844-denied%20save.png) | Courtyard and Lookout | Courtyard | Courtyard stays lit. Lookout shows corners. Retry save remains available. |
| [Reload without retry](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/return-390x844-reload-denied.png) | Courtyard | Courtyard | Only the prior save returns |
| [Retry](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/return-390x844-retry.png) and [reload](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all/return-390x844-reload-retry.png) | Both | Both | Two solid inlays. The journal and reload agree. |

An [individual seal check](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/seals/seals.json) changed one crest ID at a time on a single mounted wall, first with each pending and then each saved. It checked all eleven faces and corners, the compass and roof post in all 24 fixtures including empty and cleared. Separately the [6,508-tick campaign](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all-lit/eleven.json) earned all eleven, then the game reloaded its own save. Continue showed all eleven inserts lit, no pending corners, three available gates and the lit beacon on [desktop](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all-lit/1280x800-live.png), [portrait](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all-lit/390x844-live.png) and [landscape](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/all-lit/844x390-live.png). These additional checks used the working copy with the same 38 verified art inputs.

Chromium 156.0.8078.4 used the GTX 1070 through ANGLE D3D11 at DPR 1. The scene set includes 1280 × 800, 390 × 844 and 844 × 390. The return test rotates through 320 × 568, 360 × 800, 375 × 667, 393 × 852 with 47 px top inset, 430 × 932 with 59 px, landscape and back to portrait. It uses the desktop and coarse-pointer render paths with 2048 and 1024 shadow maps. The frame log records actual overlay and profile independently, including held poses. Landscape practice also ran muted with reduced motion.

- All twelve projected wall rectangles cleared the HUD. The minimum measured gap in the 28 return captures was 4.73 CSS px. No controls overlapped, covered Pip’s feet or fell below the 44 × 44 CSS px hit target. Portrait columns stayed within 90 CSS px. Desktop panel area peaked at 5% against a 20% limit.
- Computed foreground and background checks over black and white gave minimum ratios of 4.59 to 1 for normal text and 3.58 to 1 for glyphs and accents. These checks cover the sampled controls and gradients. Physical screen readability, touch comfort and sustained frame rate remain unmeasured.

## Comparison and failure checks

The [earlier plates](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/baseline/skykeep.json) and [new plates](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/views/skykeep.json) have the same 15 solids, anchors and 20 camera matrices. They cover the title, arrival and ticks 55, 90 and 237 at 1280 × 800, 1920 × 1080, 390 × 844 and 844 × 390. The ground texture supplies 190 texels per unit rounded, above the 180 minimum. The earlier capture predates embedded build IDs. It was preserved separately from the revised renderer. The baseline had no unobstructed leaf at the fork, G2 lacked its carved keystone, and the portrait HUD crossed the roof tile. The final checks catch each of these failures.

### Roof contact

In the earlier build the raised post intersected Pip at four ticks. At 2014, 450 skinned vertices crossed the cap envelope and 48 crossed the shaft. The first comparison had random camera shake, so a second run fixed the visual random seed for both renderers. The [matched check](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/roof-contact/landing.json) compares all 60 samples at ticks 1920–1941 and 2011–2048. Player and chase camera data matched, as did the two additional camera transforms. No sampled point on Pip crossed the raised post while it was visible in the revised build.

| View | Earlier build | Reviewed build |
| --- | --- | --- |
| Side | [Old post](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/roof-contact/before/side.webm) | [Retracting post](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/roof-contact/after/side.webm) |
| Close | [Intersection](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/roof-contact/before/close.webm) | [Clear landing](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/roof-contact/after/close.webm) |

These four diagnostic clips use quarter speed and omit the celebration hold. The [original campaign branch at pickup](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/roof-contact/after/signed-1941.png) and the normal-speed SK-R03 tour retain the crest card.

### Gameplay, controls and graphics

- The [six traces](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/trace/traces.json) agree across illustrated, graybox and deliberately damaged courtyard runs. They compare the player, support, health, practice, gates, both crest sets, save warnings and serialized save per tick. The aggregate SHA-256 is `1b9d7fa9b38bed60c5d168f511573c48a0611c998ec97c2690824d4c33728bfb` in each mode. The entry replay reaches Meadow empty. The full campaign returns with eleven durable crests.
- The [portable journey](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/play/journey-gate.png) uses actual keyboard events through G1, returns to the courtyard, earns the Courtyard crest and [continues after reload](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/play/journey-reloaded.png). The dedicated tests of the accepted file used a fresh browser context. [Graphics interruption](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/recovery/lost.png) stopped play. [Recovery](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/recovery/restored-paused.png) waited for Resume. W+A and W+D moved in opposite X directions while both advanced toward negative Z. [Two simultaneous touches](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/recovery/touch-steer-jump.png) steered and jumped, then [released and landed](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/recovery/touch-release-land.png). The [record](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/recovery/recovery.json) includes the file hash and positions. [Mouse drags](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/pointer/pointer.json) orbited in each direction. Walking followed the new heading. R reset the camera for a fresh approach to [G1](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/pointer/reset-gate.png). All touch events used desktop browser emulation.
- [Loading tests](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/lifecycle/lifecycle.json) ran on Chromium with SwiftShader. Each opening file was delayed across departure and separately corrupted. There were zero stray courtyard roots in Meadow and one basin on return. Bad inputs exposed the intended playable fallback. Corrupting the hero separately exposed the procedural Pip. Both system and in-game reduced motion stopped the flag and two water movements. Normal motion resumed.
- After warmup the five cycles through all four courses gave the same 55 geometries, 41 textures and 32 programs in Skykeep. Five fresh mounts gave 50, 32 and 31 respectively. The original lifecycle report does not embed a revision. A [repeat with identity checks](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/load-proof/proof.json) compared 96 files against the isolated checkout and all 38 delivered inputs before and after the run. All counts, failure results and motion flags matched the [repeat report](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/load-proof/proof/lifecycle.json).
- A keyboard stop close to the front of G1 initially faded the tablet. The corrected cover test and close views preserve it. The capture harness now waits for the courtyard to finish decoding after a save retry. The exporter was also corrected to include both emitted stylesheets after the touch control revision. The reviewed file includes those fixes.

### Opening and small screens

The [production portrait view](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/production-portrait-title.png) caught the title before Pip appeared. The desktop loading tests, which hold scripts until the loading message appears, also captured this gap in [development](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/m2-ui-dev/dev-desktop-title.png) and [production preview](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/m2-ui-production/production-desktop-title.png). The title hides the hero until the model arrives. The interface checks can capture the Start button during that gap. A [controlled follow-up](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/opening-proof/opening.json) reproduced the [empty foreground](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/opening-proof/delayed-pip-held.png) by delaying the model, then showed [Pip on the same title](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/opening-proof/delayed-pip-loaded.png) when it arrived. In separate 390 × 844 runs, the title preceded the craft model by about 374 ms on the throttled web build and 488 ms in the standalone file. This brief gap is visible on cold entry. The [loaded web title](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/opening-proof/web-loaded.png), [standalone title](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/opening-proof/portable-loaded.png) and subsequent play all showed Pip. There were no load errors.

At 844 × 390, the [pause card](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/opening-proof/web-top.png) scrolls internally. A touch swipe moved it 94 CSS px and exposed the [sound button](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/opening-proof/web-bottom.png). The button changed state and play resumed in all three checks.

### Sky recommendation

Keep the signed procedural sky. The [horizon comparison](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/sky/horizon.json) checks Original, Clouds and Islands at spawn, the fork, the west turn, the roof and 49 orbit angles, for 159 frames. Clouds leaves only 824 raw bytes against the Keep planning allocation. Islands introduces silhouettes that can look reachable and exceeds the allocation. Both remain studies. The unchanged horizon keeps the strongest contrast on the actual play surfaces.

| Option | Additional bytes | Raw opening bytes |
| --- | ---: | ---: |
| Original | 0 | 491,074 |
| Clouds | 8,102 | 499,176 |
| Islands | 134,912 | 625,986 |

## Desktop performance and transfer

[Eight-run profile](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/profile/profile.json) · [Transfer and memory comparison](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/profile/comparison.json) · [Desktop frame](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/profile/desktop.png)

The production web output ran locally on Windows with an i7-8700K and GTX 1070 at 1920 × 1080 and DPR 1. The server used Brotli where it reduced the body. Chromium applied 10 Mbps and 100 ms latency. Each trial used a fresh browser context, opened the title, started play and made two keyboard trips to Meadow and back. Title timing ends after the visible Start button paints. Hub and transition timing require grounded play and the expected artwork. The standalone file embeds its own resources and has a different transfer pattern.

| Desktop measurement | Observed | Target |
| --- | ---: | ---: |
| Startup, largest sum of received bytes | 1,021,550 | ≤3,000,000 |
| Title p75 | 1.529 s | ≤3 s |
| Grounded illustrated hub p75 | 2.379 s | ≤5 s |
| First Meadow entry / return p95 | 0.597 / 0.577 s | ≤5 s |
| Warm entry / return p95 | 0.368 / 0.586 s | ≤2 s |
| Courtyard traversal frame interval p95 | 18.1 ms | ≤20 ms |

**All six desktop targets passed.** Eight samples make the reported transition p95 the slowest observed trip in each direction. The slowest start reached the title in 2.329 s and grounded play in 3.249 s. This measures the opening and the Meadow transition. Other course budgets and phone rates remain unqualified.

### Frame cost

The four instrumented trials logged 1,968 rendered frames and 1,960 within-traversal intervals. The first frame of each of eight traversals has no previous interval. GPU queries returned samples with no disjoint flag. CPU figures measure the browser frame callback, including simulation and submission.

| Metric | p50 | p95 | p99 | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Frame interval, ms | 17.6 | 18.1 | 18.5 | 106.8 |
| CPU, ms | 1.2 | 1.7 | 2.1 | 2.6 |
| GPU, ms | 4.56 | 6.68 | 7.71 | 8.84 |
| Draw calls | 73 | 89 | 90 | 90 |
| Triangles submitted | 110,696 | 119,175 | 119,223 | 119,223 |

One interval exceeded 20 ms, on trial three’s first traversal. The 106.8 ms interval ended with 1.9 ms of measured CPU time and 2.62 ms of GPU time. The cause of the gap is unknown. It remains in the sample. Each measured trial separately returned 18.1 ms at p95. A single [earlier run](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/baseline-profile/profile.json) under other load measured 74 draws and 101,554 triangles at p95. Use it for workload and payload comparisons only.

### File and memory costs

| Resource | Raw bytes | Encoded body | Received including headers |
| --- | ---: | ---: | ---: |
| Keep basin, grass and masonry | 491,074 | 393,165 | 393,762 |
| Pip craft model | 333,756 | 206,063 | 206,282 |
| JavaScript | 1,371,522 | 334,413 | 334,847 |
| CSS | 33,801 | 7,295 | 7,710 |

The startup figure also includes the document, fonts, icon and platform requests. No additional positive transfers were observed on either trip after startup. Each local asset transferred once per trial. The raw Keep subtotal is 192,528 + 224,430 + 74,116 bytes, leaving 8,926 bytes under a conservative raw check. Received Keep and hero bytes are below the 500,000 and 350,000 planning shares. The 450,000 shared allocation cannot be certified separately from the combined application chunks. No new model or image file entered the opening. Compared with the original illustrated build, JavaScript increased by 24,172 raw and 7,408 encoded bytes. CSS increased by 7,167 raw and 1,937 encoded bytes. These differences include the separately integrated touch controls.

- The GPU storage calls requested about 91.07 MB across 40 texture allocations, up from 78.02 MB. Buffer submissions were 6.07 MB, up from 5.20 MB. These are cumulative allocation estimates, including mip levels and a four-byte allowance for depth. They do not measure peak resident memory. The original 1254 × 1254 and 864 × 864 paintings together would occupy 9,276,048 bytes as uncompressed RGBA before mipmaps.
- Initial texture and buffer API calls took 58.8 ms median and 61.0 ms maximum in aggregate per measured trial. First image decode waits included retrieval and scheduling. Stonework took 700 ms median, grass 837 ms and the 896 × 896 bitmap 5.6 ms. Standalone decode CPU and GPU upload duration were not isolated.

## Artwork and release scope

[Editable sources and compiled assets](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/artwork.zip) · [File inventory](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/files.json) · [Binding, material, triangle and shot evidence](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/kit/kit.json)

The kit covers **24 active Skykeep requirements** with nine authored, ten shared and five procedural entries. It ties them to the signed solids, source and runtime digests, actual bytes, eight ART cases, six routes and the four named restoration states. The shrub remains a variant of the shared hedge. The entry scene lists 87 meshes, 63 geometries, 51 material slots and 39 referenced textures. Mesh and material groups overlap between requirements. Their row totals cannot be added as unique frame costs.

The archive contains the sources used by the snapshot, including the editable basin recipe, high-resolution surface originals, geometry and paint routines, the craft model and its authoring files. It includes the eight deployed-format browser assets, the kit, the SHA-256 file list and the separate owner verdict. All 97 entries were read back and checked. The owner note inside the snapshot predates the visual verdict. The current [owner record](../preproduction/stage7/owner-decisions.md#skykeep-visual-verdict--december-13-2026) records the later decision.

### What remains open

- **ART-02.** The signed and fresh fitted desktop comparisons were verified separately, 1,920 measured frames each and 18.1–18.3 ms repeat p95. These are material specimens without the game HUD. The older cached fitted result was excluded. Signed and fitted/sealed G1 still need one accelerated phone in portrait and landscape, four trials total. The local results contain only desktop exports. The collection service had a service check and no phone results on December 13. The owner’s final material choice, role mapping, phase-wide playable verdict and Meadow D8 condition remain open.
- **Shared dependencies.** `hero.pip` uses the accepted craft study. The production model and eighteen clips remain outstanding. The in-game gold and compass pickups, landing, pickup, crest and hurt feedback, title wordmark, Lucide and touch glyphs, Baloo 2 and Outfit are existing dependencies. Their final authored versions and cross-course proof are separate. No new Meadow, Ring Isles or Ember Stair interior, deferred masonry or shared prop was authorized by this batch.
- **Production certification.** The register retains 57 approved dispositions and five gap bindings. No named assignment, rights record, credit, license or validation receipt was supplied for the 24 rows. The archive records technical observations, leaving unverified fields empty. The formal register still shows zero submitted transfer records, zero production-verified entries and `productionCertified: false`. Physical device checks, final rights and dependency review, M2-07 sign-off and release remain open.

## Verification record

[Focused checks](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/focused.log) · [Complete run](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/summary.json) · [Read-only evidence verifier](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/verify-record.cjs)

All 15 steps of `npm run verify:m2` passed on `8c795d65` in an isolated Windows checkout with Node 22.17.0 and npm 11.13.0. No local environment file was present. Installation, type checking, lint, tests, build, browser installation, browser checks, course analysis and the geometry freeze passed. The checkout was unchanged at completion. The second web build reproduced all eight profiled client assets byte for byte. The read-only verifier matched 1,539 recorded file hashes, including the accepted playable file and original review page. The [seven focused checks in the working copy](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/root-checks.log) also passed after the owner decision was recorded.

| Check | Scope and evidence |
| --- | --- |
| Tests | [525 script tests, 59 application library tests and 238 game tests](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/test.log), 822 passes with zero failures or skips. [The game phase](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/game.log) repeats the 59 library tests and 238 game tests. It includes the eleven-crest replay with reload, the retained eight-crest route and simulated input variants. The separate focused run includes 25 packing, capture and catalog checks. |
| Build and entry | [Development](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/browser-dev.log) and [production preview](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/browser-production.log) both rendered title, play and pause in desktop, portrait and landscape with no unexpected console or page errors. The smoke runner drives movement on desktop. The dedicated checks supply touch evidence. |
| Controller, touch and storage | [Eight browser checks](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/m1-browser-summary.json) passed, covering storage failure and retry, two emulated touch layouts, virtual controller, context loss, audio during synthetic visibility changes, camera and resources. No physical controller or phone was tested. The [mouse check](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/pointer/pointer.json) uses the standalone file. |
| World and camera | [Four courses and 14 frozen routes](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/freeze-check.log) are unchanged. The [camera suite](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/m2-camera/summary.json) checked 26 cases across 13 sightlines without violations. [Four campaign runs](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/m2-camera/smart-follow.json) covered 23,564 play frames. The [64 held HUD frames](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/m2-camera/m2-camera-hud.json) had zero reported issues. The portrait gate center is outside the initial frame as documented. |
| Interface | [Development](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/m2-ui-dev/m2-ui-summary.json) passed 23 scenarios and [production preview](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/m2-ui-production/m2-ui-summary.json) passed 21. They cover loading, Continue, protected saves, startup failure and retry, input and focus, journal, preferences, crest confirmations, pending saves, rotation and five layouts. The boot retry test intentionally blocks WebGL creation. |
| Review materials | The [local gallery](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/gallery.log) played 18 route clips and four diagnostic roof clips. The [image viewer](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/library.log) decoded all 1,224 originals, including grayscale, and passed keyboard, filter, reload and responsive checks. The comparison slider covers 20 matched cameras. The horizon selector covers 159 studies. |

**Earlier failed run.** A concurrent local verification occupied the preview test port. Two port tests failed and the production smoke check refused to use another candidate’s listener. The [initial results](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/first-run/summary.json), [tests](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/first-run/test.log) and [production refusal](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/first-run/browser-production.log) are retained. Once both checks ended, the full run above started with free ports on the same source revision.

**Evidence limits.** The generic `scripts/browser-smoke.mjs` rejects this Windows output path because it only accepts the Linux workspace. The project’s game-specific browser runners tested both local outputs. Their generic geometry captures can precede full mesh loading. For example the [first geometry frame](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/qa/m2-camera/SK-V01-640x360.png) includes the temporary surface. The [loaded art frame](../../artifacts/game-qa/skykeep/review/skykeep-8c795d65/small/west-640x360-arrival.png) required both the craft model and the illustrated courtyard. Geometry evidence is kept separate from visual acceptance. Software WebGL timings are excluded from the desktop performance results.

No public build, deployment or change to the signed simulation was made. The existing horizon study remains optional and outside the accepted export.
