# STARSTEP · Graphics update

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../scripts/README.md) for all development and testing.

**December 15, 2026 · Local graphics candidate after PR #7 · Device qualification and visual decisions open**

Open **Settings → Graphics** to choose Performance, Balanced or High. Reopen the game to apply the choice. With no saved preference, the regular game starts on High on iPhone and Balanced on other devices. The standalone graphics build requests High on all devices. **Active** shows what the device is running.

[Phase 1 verification](verification/graphics-phase1.md) · [Candidate checks](verification/graphics-followup.md) · [Graphics choices](#graphics-choices) · [Sky comparison](#phase-2-sky-distance-and-light)

## Try this candidate

**Play with the new scenery.** Start normally on Balanced or High. Look past the towers at the mountains, run through Meadow and cross the spring. In **Settings → Graphics → Scenery**, toggle **Distant scenery** from the title screen or Pause to compare the same view. **All effects off** clears the fifteen switches. **Reset scenery** and reloading restore the active preset’s defaults. Your saved crests stay separate.

**Restore the courtyard.** Confirm a crest in Skykeep or return after saving one in a course. Look beside the west path. An outlined seal marks a pending save. Flowers, water glow, inlays, banners and the collection frame follow confirmed progress on every preset. With **Wildlife** active, animals return as the gardens fill.

**Try the camera.** Enable **Course introductions** before starting or entering a course. Skip with the on-screen action, Enter, Space or a controller. For a photo, pause and choose **Photo mode**. Drag, use the arrow keys or move the right stick. Pan, zoom or reset, then choose **Save photo** for a PNG without the controls. **Exit photo mode** always returns to Pause. Resume deliberately.

The new defaults apply to this local build. Device qualification and the signed art decisions remain open.

**Goal.** Keep the next safe landing easy to see and give players a reason to look around when they return to Skykeep. Look for the same gust in Meadow and Pip’s scarf, ripples where boots touch the spring and a visible change when a crest is saved.

Keep the [painted miniature style](preproduction/Stage7-Art-Direction.md). Give Pip, the next landing and hazards the strongest contrast. Let paths and rewards draw the eye next. Keep atmospheric detail in the background.

## Delivery plan

[Course direction](#course-direction) · [Effect presets](#how-effects-scale) · [Playthrough checks](#what-players-should-be-able-to-see) · [Integration and testing](#how-to-integrate-and-verify) · [Scope boundaries](#boundaries-and-decisions)

| Phase | Work | What to try in play |
| --- | --- | --- |
| [1. Renderer and settings](#phase-1-renderer-and-settings) | Resolution, stable shadows, shading, ambient occlusion and graphics settings | Follow the path past the spring to Meadow Rise, land the first jump and return. |
| [2. Sky, distance and light](#phase-2-sky-distance-and-light) | First compare the procedural sky with one lightweight layered horizon. Test other effects individually later. | Go east from the spring to Lookout. Turn back, then follow the west path to Meadow Rise. Check the next landing against each sky. |
| [3. Wind, plants and wildlife](#phase-3-wind-plants-and-wildlife) | Coordinated gusts, responsive vegetation, drifting particles, insects and birds | Follow a gust through Meadow, run through flowers, then repeat with reduced motion. |
| [4. Water and reactive terrain](#phase-4-water-and-reactive-terrain) | Footstep ripples, splashes, reflections and distinct responses for six surfaces | Cross the spring and land on grass, sand, timber and stone. Check cloud and lava effects in their own courses. |
| [5. Skykeep restoration](#phase-5-skykeep-restoration) | Crest-driven changes to the gardens, fountain, architecture, wildlife and finale sky | Save a crest in the courtyard and another away from home. Compare the changes after a retry, a return and a reload. |
| [6. Presentation and player features](#phase-6-presentation-and-player-features) | Animated title, course introductions, photo mode, collectible trails, soundscapes and idle animation | Start, skip an introduction, collect a reward, frame a photo and return to the same run. |

### Production sequence

The six phases describe scope. The sequence below also guides review. Recheck the procedural control before enabling another treatment. The local comparison covers one discrete desktop GPU. Lower-end integrated graphics, iPhone Safari and Android Chrome still need measurements.

1. Keep the [Phase 1 recovery, preset and gate fixes](verification/graphics-phase1.md#december-15-review-follow-up) together. Repeat the regression tests on the merge candidate.
2. Establish visual, frame-time, GPU and memory baselines on the target devices. Include both Timber Trail jumps.
3. Compare the two skies in Phase 2 with all other treatments fixed. The procedural sky alone is the Performance default and comparison view.
4. Establish the presentation clock, independent randomness, resource cleanup and contact events described in Phases 3 and 4.
5. Prototype the first confirmed crest in Skykeep from Phase 5. Test it both in place and on return, including saves that fail and later succeed.
6. Expand wind, vegetation, water, restoration and presentation one effect at a time. Measure each against the previous playable build before combining effects.

Review in motion with the normal controls, camera and HUD. The original estimate of 4–8 engineering days covered Phase 1 only. Estimate later work separately using device measurements and a list of reusable assets. The [existing decisions](#boundaries-and-decisions) apply to every step.

## Phase 1. Renderer and settings

**Playthrough.** Start in Skykeep, follow the west path around the spring, enter Meadow Rise, make the first jump and return. Keep the HUD, touch controls and chase camera visible. Pip's boots should stand out against the grass, the gate lettering should hold together on approach and the carved stone should have depth.

| Area | Implemented in Phase 1 |
| --- | --- |
| Resolution and shadows | Rendering scales to the screen and device limits. High stabilizes the sun shadows. The marker stays on its support. Timber Trail now fades the nearer wood over the lower grass marker and indicates which way to look if the far lip leaves the view. |
| Lighting and materials | High adds warmer sunlight, cooler fill, more shading steps and stronger surface detail at shallow viewing angles. |
| Graphics settings | Keyboard, controller and touch users can select a preset, see the active choice and check what will change on the next launch. |
| Recovery | A failed High launch offers Balanced for the session. A runtime graphics interruption pauses play and keeps the save warning visible. Retry the save without a working 3D view or wait for recovery. Reload requires confirmation for pending saves, unbanked Meadow reds or qualified Timber Trail mastery. A successful retry can still leave unfinished objectives at risk. |

**Still to verify.** Measure sustained performance on lower-end integrated graphics, physical iPhones running Safari and Android phones running Chrome. Check phones in both orientations. The optional Blender study below is separate from the implemented shading work.

### Graphics choices

The [graphics presets](../src/game/graphics.ts) scale the 3D scene independently of the HUD. Each ratio applies to both width and height. Device limits can reduce the settings shown below.

| Setting | Performance | Balanced | High |
| --- | --- | --- | --- |
| Desktop render ratio | Up to 1× | Up to 1.7× | Up to 2×, with a pixel budget for extra detail |
| Phone render ratio | Up to 1× | Up to 1.35× | Up to 1.6× |
| Sun shadow map, desktop / phone | 1024² / 512² | 2048² / 1024² | 2048² / 1024² with stabilized placement |
| Surface filtering at shallow angles, including newly opened gates | Up to 2× | Up to 4× | Up to 8× |
| Edge smoothing, desktop / phone | Off / off | On / off | On / off |
| Toon shading steps | 8 | 8 | 16 |
| Extra contact shading | Off | Off | On |

High uses a **soft** desktop pixel budget of 3840 × 2160. On a 2560 × 1440 CSS viewport at device pixel ratio 2, the [resolver](../src/game/graphics.ts) keeps Balanced’s 1.7× detail where hardware permits. That produces a 4352 × 2448 buffer, about 28% more pixels than 4K. There is no automatic reduction for slow frames. The [M4 roadmap](STARSTEP-Roadmap.md) keeps the three fixed presets and treats automatic selection as a separate proposal.

**Initial Phase 1 measurements.** In a 224-frame Skykeep run on a GTX 1070, a 1920 × 1080 window rendered at 3840 × 2160 with a 16.8 ms p95 frame time. A 390 × 844 emulated phone drew 624 × 1350. These figures describe the initial build. See the [verification record](verification/graphics-phase1.md) for subsequent changes and hardware coverage.

**Possible later tuning.** If measurements justify it, test 2.5× desktop resolution, 2× phone resolution, phone anti-aliasing or larger shadow maps individually. A 4096² desktop or 2048² phone shadow map would require four times the current High shadow texels. Keep only changes that improve visibility in motion and stay within the device budget.

### Where the depth comes from

1. **Moving shadows.** High aligns the center of the 36 × 36 shadow area to the shadow map’s pixel grid in light space. The sun and its target move together as Pip travels. The landing disc and airborne ring remain separate. Check high platforms and the return path for detached shadows, speckling and visible cutoffs.
2. **Light and color.** High aligns the procedural sky's sun with the cast shadows. It uses warmer sunlight, cooler fill and a 16-step toon gradient. Performance and Balanced retain the eight-step gradient. Record High as a separate candidate with its own lights, ramp, contact shading, settings and matched frames. Keep the signed ART-02 comparison and [M2-G02 environment](preproduction/stage7/README.md#five-approved-bindings-outside-the-57) intact.
3. **Contact shading.** High adds [surface shading](../src/game/art/surface-shading.ts) to the spring rim, arch recesses, paving joints, plants and timber. The Meadow grass receives a separate ambient occlusion map around steps and plants. Landing tops remain distinct from platform sides.
4. **Optional Blender study.** If the spring still looks flat at play distance, test a copy of the K03 basin (`prop.keep.fountain`) in Blender 5.3.1. Allow 1–2 art days for a CPU bake of soft crevice shading into its vertex colors or paint. Try a normal map only if that falls short. Preserve bounds, UVs and all three material roles. The game rebuilds the material, so any added map needs explicit support and an in-game check. Leave Pip’s model and rig unchanged.

## Phase 2. Sky, distance and light

**First comparison.** Keep the procedural sky as the control. Compare it to one lightweight layered horizon in Skykeep. Hold the preset, lighting, fog, camera, route, time and HUD constant. Leave cloud shadows, grading, extra haze, shafts, bloom and reflections off for this comparison. Use identical frames at spawn, the fork, the west turn, Lookout and the roof, then review the turn and jumps at normal speed in both phone orientations and on desktop.

The [earlier review](verification/skykeep-visual-review.md#sky-recommendation) found the strongest gameplay contrast with the procedural sky. The [horizon study](preproduction/skykeep-opening/README.md#horizon-study) recorded 499,176 raw bytes for the opening with Clouds and 625,986 with Islands against a provisional 500,000-byte allocation. The current [landscapes](../src/game/art/horizon.ts) use vertex colors over the procedural sky and require no image download. Balanced and High show these landscapes in the local build. The environment decision for release remains open.

**Before adding cost.** On lower-end integrated graphics, iPhone Safari and Android Chrome, record the device, browser, renderer, requested and effective preset, actual buffer, frame times, GPU timings where available, texture and render-target memory, and resource counts. Compare cold and warm routes with a 30-minute session, 20 transitions and five remounts. Check thermal slowdown, stalls and whether memory levels off. Label estimates and missing counters. The short 16.8 ms sample above cannot establish sustained capacity for extra passes. Use the [M2 performance targets](#how-to-integrate-and-verify).

**Optional comparisons.** Test each effect alone against the retained baseline before considering combinations. The hills use one local, untextured mesh. Cloud shadows tint selected ground, course colors affect sky and fog, and the halo uses a soft painted shape. Sunbeams require High. Hold any proposed change to default lights, material grading or post-processing for separate review.

| Priority | Effect | Treatment and check |
| --- | --- | --- |
| High | Moving cloud shadows | Let broad, soft patches of sunlight cross the ground slowly. Keep the change subtle on deck edges, gate lettering and Pip's landing disc. Check a jump as a shadow passes. |
| High | Atmospheric haze | Fade distant ridges toward the sky color. Set the distance from each course's longest required sightline. Keep the destination visible at both ends of a moving platform's travel. |
| High | Course-specific color grading | Tune sky, fog, painted surfaces and light together using the course directions below. Preserve Pip's costume colors, the HUD and the distinction between rewards and hazards. Check a round trip for color changes that carry over. |
| Medium | Sun shafts | Place soft rays through selected tree canopies and architectural gaps. Fade them when the camera crosses the beam. Keep the center of jump approaches clear. |
| Medium | Subtle bloom | Give magical objects and crests a small halo. Use a painted glow if selective bloom costs too much. Keep the crest silhouette, four-point mark and pending seal readable against bright stone. |

## Phase 3. Wind, plants and wildlife

**Timing first.** The [renderer](../src/game/render.ts) now uses a [presentation clock](../src/game/presentation.ts) for wind, particles, water and scenery. The old renderer advanced visible particles on pause. The camera and decorative particles now have separate random generators, independent of the numbers Three.js consumes to allocate objects. Advance it during active play, freeze it on pause, reward and confirmation screens, hidden tabs and graphics interruption, and resume without a catch-up burst. Give the title its own clock. Keep simulation time and the gameplay camera independent. Reset course effects on exit, bound pools by preset and reject late loads after disposal.

In a seeded replay, vary particle density from zero to the preset limit and compare the camera transform and simulation every tick. Hold pause across multiple renders, background and restore, then verify unchanged particle positions and lifetimes before deliberate resume.

**One breeze across the scene.** Send slow waves through the grass. Vary their timing across the field so a gust reaches nearby [wildflowers](../src/game/art/wildflowers.ts), tree canopies and climbing vines in sequence. Let it catch [Pip's scarf](../src/game/art/pip-motion.ts) as it passes. Anchor stems, trunks and ivy roots. Keep the existing run, jump and landing poses readable.

- **Flowers and grass.** Preserve the existing [two-way wildflower trail](verification/m2-gameplay-polish.md) to Behind the Hedge. The [production inventory](preproduction/stage7/owner-decisions.md#asset-scope) still defers `prop.meadow.flower.clump`. Resolve the deferral with the owner before expanding it. Check the route from both directions with motion off and on. Keep flowers distinct from coins, avoid suggesting a crossing at the gap and keep footing and platform edges fixed.
- **Falling leaves and drifting pollen.** Use sparse, short-lived particles around plants. Let gusts carry seeds across Meadow Rise. Keep particles away from the landing marker and give them a different shape and color from coins and crests.
- **Butterflies, bees and distant birds.** Butterflies move between flower patches, bees linger near blooms and birds cross the skyline. Keep their paths clear of jumps and gate signs. Check that players can distinguish them from the patrolling critters and collectible trails.

Review a quiet interval, a passing gust and a sprint through the same patch. The scene should settle when the gust passes. Repeated passes must reuse the same plants and particle pool.

The 16-crest campaign carries this gust through Skykeep's lawn, banners and tower flag, the clouds and the title meadow. With the wind off or reduced motion on, plants, cloth and clouds hold the pose they were in. The [motion record](verification/m3-environmental-motion.md) has the measurements. The same gust now also moves Ember's smoke, the cloud seas of Ring Isles and the Crown, the Crown's pennants and a few specks in the air of those three courses. The [living scenery record](verification/m3-living-scenery.md) covers them.

## Phase 4. Water and reactive terrain

**Contact events first.** [Simulation](../src/game/sim.ts) now reports separate [footstep, departure and impact events](../src/game/contact.ts). Each includes world contact position, support ID, surface, world velocity and velocity relative to the support. Impact records preserve incoming vertical speed before collision resolution. Verify a held stance emits no steps, a jump emits one departure and one impact, and walking off a moving support, a hard landing and an interrupted jump produce no duplicate splash or stale event. Preserve physics, replay outcomes and the existing independent support marker.

**Wet area.** K03 has a square walkable top. The [illustrated water](../src/game/art/skykeep-spring.ts) is a disc of radius 1.2 centered at X 0, Z 10. Require the matching support and a contact inside visible water. Test the center, both sides of the rim, all four dry corners and the fallback artwork. Dry stone must stay dry. Clip ripples to the water and keep the support and collision unchanged.

Extend the [spring's existing animated water and foam](../src/game/art/skykeep-spring.ts). Pip's steps over the visible water send out expanding ripples. A harder landing adds a small splash and droplets. Animate underwater light patterns over the mosaic, add wet stone around the waterline and use stylized reflections of the sky and nearby architecture. Keep reflections inside the basin. Check the square walkable top from above and from the west path.

Use the surface under Pip and the strength of the contact to choose each response. Keep the existing landing marker independent of every effect.

| Surface | Response | Check in play |
| --- | --- | --- |
| Grass | Displace grass blades and scatter a few leaves on landing. | The soil edge stays visible while the blades recover. |
| Sand | Leave temporary footprints and kick up fine dust. | Prints fade on the M06 shelf and stop at its edge. |
| Timber | Lift a small puff of dust and give the plank a brief visual impact cue. | Timber Trail's takeoff stripe, deck height and jump timing stay fixed. |
| Stone | Scatter fine debris on hard landings. | Ordinary steps stay quiet. Debris clears before the next jump. |
| Cloud | Release a soft vapor burst on contact and a short vapor trail on departure. | Vapor clears the solid rim and never appears to bridge a gap. |
| Lava | Raise embers and distort the air immediately above the hot surface. | Heat distortion leaves Pip, safe treads, wall markings and the HUD crisp. Lava remains a hazard. |

## Phase 5. Skykeep restoration

The [restoration model](../src/game/restoration.ts) selects the eleven M2 crests by default, and all eleven light the collection frame. M2 has no finale and saving its last crest cannot trigger an M3 victory. The integrated M3 campaign selects all 16 crests. Its saved finale lights the finale crown and constellations, and all 16 light the collection frame. Check the finale sequence and its skip in the playable M3 campaign.

**Make the courtyard respond to a confirmed crest.** Start with one small change near the west path, readable against the existing [seals and beacon](../src/game/art/skykeep.ts) across the courtyard. A crest can be earned right here. The [three local crests](../src/game/levels.ts) are The Courtyard Trail, Lookout Lesson and Over the Gate. Show the change in place as soon as the save succeeds. For a crest earned elsewhere, show it on the next visit. Keep the player in control.

| Moment | Environmental change |
| --- | --- |
| First visit | Keep the quiet courtyard, carved seals and gently moving spring as the starting point. Establish where flowers, architectural inlays and tower banners will appear. |
| First saved crest | Prototype one patch of courtyard flowers beside the west path. Use the earned brass seal and beacon for the distant cue. Check the route from both directions before adding any further dressing. |
| More saved crests | Spread blooms through the gardens, make the fountain water increasingly luminous and illuminate more golden architectural inlays. Unfurl banners from restored towers. Bring butterflies, bees and birds back to the courtyard. |
| Saved finale crest | Light the crown and show restored constellations even when optional crests remain. Offer an immediate skip and a still sky for reduced motion. Keep the restored skyline in postgame exploration. |
| All crests saved | Give the completed collection its own visible acknowledgment, such as a gold border around the full seal display. Keep it distinct from the finale sky. Preserve both after reload. |

Derive persistent scenery from the set of confirmed IDs (`durableFound`) in the selected manifest. Use [the existing pending seals](../src/game/course-rules.ts) for session-only progress. Compare the new confirmed set to the previous set only to decide which changes to animate. Gate access continues to follow gameplay rules. Decoration adds no unlock, collision or new save flag.

| Acceptance case | Expected result |
| --- | --- |
| Fresh save, first crest in Skykeep, first crest away | The quiet state changes once on confirmation or is already present when Skykeep loads. A gate crossing is optional. |
| Denied write, interrupted graphics and retry | Pending seals and save warnings remain clear. Previously saved scenery stays lit. No new restoration appears before a verified write. |
| Multiple pending crests confirmed together | Update the full set once. Show all earned changes together without repeated first-crest celebrations. A second retry adds nothing. |
| Same IDs in different orders, departure and reload | At matched time and camera the same decorations are present. Loading reconstructs the scene without replaying celebrations, victory or credits. |
| Finale pending, then saved with optional crests missing | Wait for confirmation before showing the lasting victory state. Continue exploring with no 100% award. |
| Last optional crest saved after the finale | Add the collection acknowledgment once without repeating victory. If the finale itself completes the selected [M3 campaign](<STARSTEP M3 Complete Campaign.md>), recognize both achievements. |

## Phase 6. Presentation and player features

| Feature | Player experience | Acceptance check |
| --- | --- | --- |
| Animated title screen | Use the live courtyard, moving water, wind in the ivy and the player's saved restoration state behind the title. | Menu text and focus stay clear. Start and Continue respond immediately, even during asset loading. |
| Cinematic course introductions | Briefly frame a landmark and the first safe destination. Offer **Skip** from the first frame on keyboard, controller and touch. Freeze gameplay and run the introduction on its own clock. | Compare full playback, immediate and late skips, and a still reduced-motion introduction at the first playable tick. Match spawn, camera, inputs, simulation time, moving-platform positions and phases, enemy timing and lesson timers. Replay the same next inputs. Held Skip cannot trigger a jump. Bypass on checkpoint recovery. |
| Photo mode | Enter from Pause. Freeze play and use a separate camera with bounded orbit, pan, zoom and reset. Constrain it to the current playable space and stop the lens before solid surfaces. | Check walls, corners, ceilings, the hedge and concealed routes at extreme zoom and rotation. Prevent views through geometry. Keep **Exit photo mode** visible and touchable even with the HUD hidden. Omit it only from the captured image. Verify keyboard and controller exits, rotation, interruption and exact restoration of the paused camera, HUD and focus. No movement, elapsed gameplay time, pickups or progress changes. |
| Collectible sparkle trails | Draw a short glint from a collected coin or crest toward Pip. Keep the trail distinct from uncollected items. | Award the item through the existing pickup event. Check consecutive pickups, pause and course exit. Keep a static confirmation with reduced motion. |
| Environmental soundscapes | Extend the [existing score and distance-based spring sound](../scripts/audio/README.md). Match leaf rustle to gusts, splashes to water contact, airy swells to cloud passages and a soft crackle to nearby lava. | Respect volume, mute, pause, hidden tabs and deliberate resume. Fade layers on course changes. Check that visual cues work with sound off and that ambience leaves room for jump and reward sounds. |
| Pip's idle animations | Add a blink, ear twitch, scarf adjustment or glance toward passing wildlife after a quiet moment on safe ground. | Movement interrupts immediately. Preserve foot contact, silhouette, facing and controls. Use a quiet resting pose for reduced motion. |

## Course direction

| World | Signature look and movement | Where to check it |
| --- | --- | --- |
| **Skykeep** | Golden sunlight on carved stone, animated fountains, climbing ivy and ceremonial changes as the courtyard is restored. | Start at the spring, take the west path, read the four gates and return after earning a crest. |
| **Meadow Rise** | Rolling grass, butterflies, drifting seeds and dappled sunlight across warm timber and green terraces. | Watch the first grass lip, the hedge route and the Timber Trail landing as the light and wind change. |
| **Ring Isles** | Layered clouds, visible wind currents, vapor trails and distant floating islands. Pale solid tops and brass rims distinguish safe ground from drifting wisps. | Follow the moving rim through both extremes and check the longest required jump against the clouds. |
| **Ember Stair** | Volcanic ash, molten cracks, localized heat shimmer and glowing embers against cool, pale safe treads. | Check the lava approach and alternating wall kicks in color and grayscale. Keep molten cracks on hazardous surfaces. |
| **Crown of Skykeep** | Blue vaulted arcades, stained glass, belfry pennants and rolling cloud seas around the winged Sunwing clock. Cyan lips and arrows mark the moving decks. | Chain the first steps, ride both moving decks, kick up the shaft and reach the Sunwing at the summit. |

## How effects scale

The [active preset](../src/game/scenery.ts) sets the scenery on launch. Course introductions are opt-in on all three. The painted crest glow and stylized spring reflections use local effects without a full-screen pass.

| Choice | Atmosphere and motion | Water, light and feedback |
| --- | --- | --- |
| **Performance** | Procedural sky with nature sounds. | Crest glow, spring ripples and pickup glints. |
| **Balanced** | Adds layered landscapes in all five areas, course colors, haze, moving cloud shadows, wind and wildlife. | Adds spring reflections, footprints and surface reactions. |
| **High** | Adds denser scenery, ivy motion and sunbeams. In the 16-crest campaign, ivy moves on every preset while the wind is on. | Adds localized heat shimmer above lava and more particles. |

All presets retain the same gameplay, progress, photo controls, skip options, hazard markings and landing information. With **reduced motion**, keep stable lighting, still foliage, clear surface colors, static restoration changes and visible pickup confirmation. Suppress moving shafts, cloud shadows, heat shimmer, decorative swarms, trails and camera sweeps. A player can still deliberately frame a photo. Keep sound and motion settings independent.

## What players should be able to see

Play the current build at normal speed. Judge each route from the player’s camera, including takeoff, landing and the return trip. Record the course, preset and device for any issue so the team can reproduce it.

| Play through | Pass condition |
| --- | --- |
| [Skykeep arrival](verification/skykeep-visual-review.md) on desktop and phone | Pip stands out immediately. The west route and paving remain legible while running, turning and looking back. The spring’s walkable edge stays clear. |
| Meadow gate and return | Read the leaf, destination and unlock requirement on approach. All four gates remain distinct. Pending and saved seals stay distinguishable in grayscale. |
| [Meadow first terrace and Meadow Reds](preproduction/stage7/meadow-routes.md) | Keep the grass lip, soil face and critter silhouette distinct. Red and ordinary coins should be recognizable by shape while moving. |
| [Timber Trail success](preproduction/stage7/meadow-routes.md#2-timber-trail) | Follow MP03 through the long jump, MP04 contact at tick 604 and braking to 629. The original marker had zero visible pixels outside the HUD at 591–600 (10 ticks, about 167 ms). Check the boots, stripe, remaining deck and marker separately. |
| [Timber Trail miss](preproduction/stage7/meadow-routes.md#2-timber-trail) | Use the same first 585 inputs, then tap a normal jump. The original zero-pixel interval was 596–612 (17 ticks, about 283 ms). Check when the marker returns, whether the boots and grass stay in view through 609–614 and safe MP00 contact at 614. |
| Lookout, Ring Isles and Ember Stair | Check high steps, moving platforms, water, lava and wall kicks. Shadows stay stable, hazards read clearly and previous course lighting does not persist. Use existing Ring and Ember artwork for M2 regression checks. Review the new effects again during their M3 production phases. |

**[Merged Phase 1 recheck](verification/graphics-phase1.md#timber-trail-marker-visibility).** Across all three presets and layouts, the historical inputs and current Free Camera run still lost the marker on ticks 591–600 of the successful jump. On the miss, the marker returned at 607, six ticks earlier than in the original study. Smart Follow retained some pixels on both jumps. Those intervals belong to the earlier build. The [candidate check](verification/graphics-followup.md) covers the new marker treatment. Check whether a player can actually see and use the cues in motion on a phone.

Repeat both branches for each proposed visual change on desktop, portrait and landscape. Compare the disc-on and disc-off drawing buffers outside actual HUD rectangles at every tick from 585 through contact, verify the restored pixels, and review motion through the stop. Record the preset, camera mode, input, support and visible intervals. Keep the signed replay, current-camera checks and physical-phone observations distinct. A projected anchor alone cannot prove visibility.

## How to integrate and verify

- **Art and animation.** Use Blender 5.3 for editable landscape layers, environmental models, baked shading and animation studies. Use Three.js for real-time wind, contact reactions, water, particles, restoration and camera presentation. Retain source art, usage rights, export settings, file sizes and the version of each asset shown in play.
- **Effect lifetime.** Use the Phase 3 clock and cleanup rules, Phase 4 contact events and existing pickup events. Test rapid exit while an asset is loading. A missing decorative asset should leave a readable scene.
- **Renderer.** Resolve quality once in [Game](../src/game/game.ts) and pass it into [World](../src/game/render.ts). Keep [terrain](../src/game/art/terrain.ts), the [spring loader](../src/game/art/skykeep-opening.ts) and [lawn shading](../src/game/art/skykeep-paving.ts) consistent, including asynchronous loads and fallback art. Report requested and effective quality, drawing-buffer dimensions, smoothing, shadow size and renderer identity in diagnostics.
- **Settings.** The [Graphics panel](../src/components/game/graphics.tsx) stores the preset [separately from crest progress](../src/game/graphics-store.ts). A missing or damaged choice requests the build default. Always report the effective preset as active, including when the default is limited or a boot retry selects Balanced. Blocked storage disables changes. A newer preference remains untouched and the game uses Balanced. **Try again with Balanced** leaves a saved High choice intact. Verify rotation with the fixed drawing buffer on touch Safari, denied storage, context loss, resume and reload.
- **Playtesting.** Start with the illustrated game. Check Smart Follow, Free Camera, reduced motion and muted sound. Test desktop, portrait and landscape. Keep emulation separate from iPhone Safari and Android Chrome. Record the first gate entry separately from warm repeats.
- **Device checks.** Keep High on a device class when the route and landings are readable at normal play distance and repeated cold and warm runs meet the targets. If High misses a target, isolate the expensive setting and retest. Keep Balanced available throughout.
- **Performance.** Use the [M2 targets](<STARSTEP — M2 Vertical Slice.md#performance-budgets>) for each offered preset on its intended devices. Desktop p95 frame time ≤20 ms. Phone p95 ≤40 ms and sustained ≥30 fps in both orientations. At 10 Mbps and 100 ms, compressed startup ≤3 MB and each uncached course ≤4 MB. Title and playable hub p75 ≤3 s and ≤5 s. Warm and cold transitions p95 ≤2 s and ≤5 s. Track stalls, draw calls, triangles, texture memory and cleanup across 20 transitions and five remounts.
- **Regression checks.** Test preset selection, capability limits, settings recovery and course resets. As introductions and photo mode arrive, repeat pause, rotation, backgrounding and graphics recovery in those modes. Verify that controls return to the right screen. Run the game tests, asset checks, typecheck, lint, build, development and production browser checks, camera and interface checks and signed replays on the combined candidate. Review changed [playable art hashes](../scripts/stage7-assets/playable-art.json) with their inputs and preserve the signed reference files. Check that disabling each new effect leaves gameplay intact.

## Boundaries and decisions

**Included.** Phase 1 uses the existing renderer and assets. Later phases include new scenery, decorative geometry, effects, soundscapes and presentation controls. The photo camera and cinematic framing are temporary. Keep movement, playfield geometry, collision, gate rules, saves and the gameplay camera unchanged.

**Rendering limits.** Keep one sun and hemisphere fill. Start with painted or emissive surfaces and local effects. Test selective bloom and heat distortion independently before combining them. Exclude a renderer replacement, per-object lights, a required full-screen processing stack, a global material conversion, a blanket texture upgrade, new levels and a new hero export. The [material trial](preproduction/stage7/art-02-review.md) recorded 1,082,738 bytes for five grass and timber inputs against a 450,000-byte shared allocation if all load at startup. Measure the actual game separately before adding texture downloads.

**Milestones.** Develop the visual language around Skykeep and Meadow Rise for [M2](<STARSTEP — M2 Vertical Slice.md>). Carry the Ring Isles, Ember Stair and finale treatments into the [M3 campaign plan](<STARSTEP M3 Complete Campaign.md>) under the [art contract](preproduction/STARSTEP-Art-Production-Contract-v0.4.md). Check future effects against the approved asset scope, camera and control decisions before production.

Keep the signed toon-versus-matte trial unchanged. Under the [owner record](preproduction/stage7/owner-decisions.md), on December 20, 2026 Toon A was selected, D8 took effect and the four phone exports were waived. ART-02A and ART-02B remain open. ART-02B requires the selected profile, accepted camera and controls, technical evidence, in-play review and explicit owner approval. High qualifies neither gate by itself. The earlier Skykeep verdict covers its identified build. [Priority 5 production](verification/priority-5-production.md) covers the integrated 16-crest campaign. Final M1–M3 visual acceptance and release remain separate decisions.

**Implementation reference.** Phase 1 uses [Three.js 0.187.0](../package-lock.json). See the [Phase 1 verification record](verification/graphics-phase1.md), [art toolchain](preproduction/art-toolchain.md), [M2 gameplay notes](verification/m2-gameplay-polish.md) and [camera and HUD review](verification/m2-camera-hud-review.md).
