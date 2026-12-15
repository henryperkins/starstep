# STARSTEP · Graphics update

**Updated December 15, 2026 · Phase 1 implemented · Phases 2–6 planned**

Open **Settings → Graphics** to choose Performance, Balanced or High. Reopen the game to apply the choice. With no saved preference, the regular game starts on Balanced and the standalone graphics build starts on High.

[Phase 1 verification](verification/graphics-phase1.md) · [Graphics choices](#graphics-choices) · [Next phase](#phase-2-sky-distance-and-light)

**Goal.** Keep the next safe landing easy to see and give players a reason to look around when they return to Skykeep. In later phases, wind will travel through Meadow before it catches Pip’s scarf, the spring will ripple underfoot and each saved crest will leave a visible mark in the courtyard.

Keep the [painted miniature style](preproduction/Stage7-Art-Direction.md). Give Pip, the next landing and hazards the strongest contrast. Let paths and rewards draw the eye next. Keep atmospheric detail in the background.

## Delivery plan

[Course direction](#course-direction) · [Effect presets](#how-effects-scale) · [Playthrough checks](#what-players-should-be-able-to-see) · [Integration and testing](#how-to-integrate-and-verify) · [Scope boundaries](#boundaries-and-decisions)

| Phase | Work | What to try in play |
| --- | --- | --- |
| [1. Renderer and settings](#phase-1-renderer-and-settings) | Resolution, stable shadows, shading, ambient occlusion and graphics settings | Follow the path past the spring to Meadow Rise, land the first jump and return. |
| [2. Sky, distance and light](#phase-2-sky-distance-and-light) | Distant landscapes, skies, cloud shadows, haze, sun shafts, bloom and course color | Turn west at the spring, climb to Lookout and check the next landing against the sky. |
| [3. Wind, plants and wildlife](#phase-3-wind-plants-and-wildlife) | Coordinated gusts, responsive vegetation, drifting particles, insects and birds | Follow a gust through Meadow, run through flowers, then repeat with reduced motion. |
| [4. Water and reactive terrain](#phase-4-water-and-reactive-terrain) | Footstep ripples, splashes, reflections and distinct responses for six surfaces | Cross the spring and land on grass, sand, timber and stone. Check cloud and lava effects in their own courses. |
| [5. Skykeep restoration](#phase-5-skykeep-restoration) | Crest-driven changes to the gardens, fountain, architecture, wildlife and finale sky | Return with a pending crest, confirm the save and revisit after reload. Reserve the constellation reveal for the finale. |
| [6. Presentation and player features](#phase-6-presentation-and-player-features) | Animated title, course introductions, photo mode, collectible trails, soundscapes and idle animation | Start, skip an introduction, collect a reward, frame a photo and return to the same run. |

**Delivery.** Each phase adds its changes directly to the playable game. Review one build in motion with the normal controls, camera and HUD. The original estimate of 4–8 engineering days covered Phase 1 only. Estimate Phases 2–6 separately using device measurements and a list of reusable assets.

## Phase 1. Renderer and settings

**Playthrough.** Start in Skykeep, follow the west path around the spring, enter Meadow Rise, make the first jump and return. Keep the HUD, touch controls and chase camera visible. Pip's boots should stand out against the grass, the gate lettering should hold together on approach and the carved stone should have depth.

| Area | Implemented in Phase 1 |
| --- | --- |
| Resolution and shadows | Rendering scales to the screen and device limits. High stabilizes the sun shadows while keeping the landing marker visible. |
| Lighting and materials | High adds warmer sunlight, cooler fill, more shading steps and stronger surface detail at shallow viewing angles. |
| Graphics settings | Keyboard, controller and touch users can select a preset, see the active choice and check what will change on the next launch. |
| Recovery | If High cannot start, the player can retry with Balanced for the session. A graphics interruption pauses play so the player can resume after recovery. |

**Still to verify.** Measure sustained performance on lower-end integrated graphics, physical iPhones running Safari and Android phones running Chrome. Check phones in both orientations. The optional Blender study below is separate from the implemented shading work.

### Graphics choices

The [graphics presets](../src/game/graphics.ts) scale the 3D scene independently of the HUD. Each ratio applies to both width and height. Device limits can reduce the settings shown below.

| Setting | Performance | Balanced | High |
| --- | --- | --- | --- |
| Desktop render ratio | Up to 1× | Up to 1.7× | Up to 2×, with a pixel budget for extra detail |
| Phone render ratio | Up to 1× | Up to 1.35× | Up to 1.6× |
| Sun shadow map, desktop / phone | 1024² / 512² | 2048² / 1024² | 2048² / 1024² with stabilized placement |
| Surface filtering at shallow angles | Up to 2× | Up to 4× | Up to 8× on painted paths, grass, stone and timber |
| Edge smoothing, desktop / phone | Off / off | On / off | On / off |
| Toon shading steps | 8 | 8 | 16 |
| Extra contact shading | Off | Off | On |

On desktop, High budgets the extra detail around a 3840 × 2160 frame while retaining at least the detail of Balanced where hardware allows. It does not automatically lower quality when frame times rise.

**Initial Phase 1 measurements.** In a 224-frame Skykeep run on a GTX 1070, a 1920 × 1080 window rendered at 3840 × 2160 with a 16.8 ms p95 frame time. A 390 × 844 emulated phone drew 624 × 1350. These figures describe the initial build. See the [verification record](verification/graphics-phase1.md) for subsequent changes and hardware coverage.

**Possible later tuning.** If measurements justify it, test 2.5× desktop resolution, 2× phone resolution, phone anti-aliasing or larger shadow maps individually. A 4096² desktop or 2048² phone shadow map would require four times the current High shadow texels. Keep only changes that improve visibility in motion and stay within the device budget.

### Where the depth comes from

1. **Moving shadows.** High aligns the center of the 36 × 36 shadow area to the shadow map’s pixel grid in light space. The sun and its target move together as Pip travels. The landing disc and airborne ring remain separate. Check high platforms and the return path for detached shadows, speckling and visible cutoffs.
2. **Light and color.** High aligns the procedural sky's sun with the cast shadows. It uses warmer sunlight, cooler fill and a 16-step toon gradient. Performance and Balanced retain the eight-step gradient.
3. **Contact shading.** High adds [surface shading](../src/game/art/surface-shading.ts) to the spring rim, arch recesses, paving joints, plants and timber. The Meadow grass receives a separate ambient occlusion map around steps and plants. Landing tops remain distinct from platform sides.
4. **Optional Blender study.** If the spring still looks flat at play distance, test a copy of the K03 basin (`prop.keep.fountain`) in Blender 5.3.1. Allow 1–2 art days for a CPU bake of soft crevice shading into its vertex colors or paint. Try a normal map only if that falls short. Preserve bounds, UVs and all three material roles. The game rebuilds the material, so any added map needs explicit support and an in-game check. Leave Pip’s model and rig unchanged.

## Phase 2. Sky, distance and light

| Priority | Effect | Treatment and check |
| --- | --- | --- |
| High | Layered distant landscapes | Place painted mountains, valleys and floating islands beyond the playable area. Separate the layers by tone and depth. Turn the camera at Lookout and confirm that scenery cannot be mistaken for a reachable platform. |
| High | Moving cloud shadows | Let broad, soft patches of sunlight cross the ground slowly. Keep the change subtle on deck edges, gate lettering and Pip's landing disc. Check a jump as a shadow passes. |
| High | Atmospheric haze | Fade distant ridges toward the sky color. Set the distance from each course's longest required sightline. Keep the destination visible at both ends of a moving platform's travel. |
| High | Course-specific color grading | Tune sky, fog, painted surfaces and light together using the course directions below. Preserve Pip's costume colors, the HUD and the distinction between rewards and hazards. Check a round trip for color changes that carry over. |
| Medium | Sun shafts | Place soft rays through selected tree canopies and architectural gaps. Fade them when the camera crosses the beam. Keep the center of jump approaches clear. |
| Medium | Subtle bloom | Give magical objects and crests a small halo. Use a painted glow if selective bloom costs too much. Keep the crest silhouette, four-point mark and pending seal readable against bright stone. |

**Starting point for Phase 2.** The [Skykeep horizon study](preproduction/skykeep-opening/README.md#horizon-study) recorded 499,176 bytes for the opening assets with Clouds and 625,986 with Islands against a provisional 500,000-byte allocation. Keep the procedural sky available. Try a lighter layered horizon and measure actual transfer before choosing a default.

## Phase 3. Wind, plants and wildlife

**One breeze across the scene.** Send slow waves through the grass. Vary their timing across the field so a gust reaches nearby [wildflowers](../src/game/art/wildflowers.ts), tree canopies and climbing vines in sequence. Let it catch [Pip's scarf](../src/game/art/pip-motion.ts) as it passes. Anchor stems, trunks and ivy roots. Keep the existing run, jump and landing poses readable.

- **Flowers and grass.** Bend stems away from Pip's path and ease them upright after Pip passes. Keep collision, footing and the silhouette of the platform edge fixed.
- **Falling leaves and drifting pollen.** Use sparse, short-lived particles around plants. Let gusts carry seeds across Meadow Rise. Keep particles away from the landing marker and give them a different shape and color from coins and crests.
- **Butterflies, bees and distant birds.** Butterflies move between flower patches, bees linger near blooms and birds cross the skyline. Keep their paths clear of jumps and gate signs. Check that players can distinguish them from the patrolling critters and collectible trails.

Review a quiet interval, a passing gust and a sprint through the same patch. The scene should settle when the gust passes. Repeated passes must reuse the same plants and particle pool.

## Phase 4. Water and reactive terrain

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

**Make the return home the signature moment.** On the first walk back through the gate after a confirmed crest, show one change near the path and another visible across the courtyard. Let the player discover them while moving. Build on the [existing seals and beacon](../src/game/art/skykeep.ts) and [crest state](../src/game/course-rules.ts).

| Moment | Environmental change |
| --- | --- |
| First visit | Keep the quiet courtyard, carved seals and gently moving spring as the starting point. Establish where flowers, architectural inlays and tower banners will appear. |
| First saved crest | Open a patch of courtyard flowers beside the west path. Light the earned brass seal and beacon. Let a matching golden inlay catch the sunlight near the gate. |
| More saved crests | Spread blooms through the gardens, make the fountain water increasingly luminous and illuminate more golden architectural inlays. Unfurl banners from restored towers. Bring butterflies, bees and birds back to the courtyard. |
| Saved finale crest | In the future finale sequence, let the night sky gradually fill with restored constellations above the completed crown. Offer an immediate skip and a static constellation view for reduced motion. Keep a recognizable restored state in postgame exploration. |

Map each change to confirmed crest IDs in the selected campaign. Keep the exact sequence open for the playable review. Gate access continues to follow gameplay rules. Decoration adds no unlock, collision or new save flag.

**Check five returns.** Visit the courtyard before earning a crest, while its save is pending, after a denied save, after a successful retry and after reload. Keep the pending outline and retry warning visible until confirmation. Preserve earlier saved changes and a lit beacon if another crest is already saved. Apply each new change once. Reload should restore the scene without replaying celebrations, the finale or credits. Check the finale separately with a pending and a confirmed save.

## Phase 6. Presentation and player features

| Feature | Player experience | Acceptance check |
| --- | --- | --- |
| Animated title screen | Use the live courtyard, moving water, wind in the ivy and the player's saved restoration state behind the title. | Menu text and focus stay clear. Start and Continue respond immediately, even during asset loading. |
| Cinematic course introductions | Briefly frame a landmark and the first safe destination on arrival. Offer **Skip** from the first frame on keyboard, controller and touch. | Skipping and watching end at the same spawn, camera and control state. A held skip input cannot trigger a jump. Bypass on checkpoint recovery and provide a still introduction for reduced motion. |
| Photo mode | Enter from Pause. Freeze play, hide the gameplay HUD and touch controls, and give the player a separate free camera with orbit, pan, zoom, reset and a clean frame for capture. | Keep exit reachable with controls hidden. Restore the original camera, HUD, focus and paused state on exit. A photo cannot move Pip, advance a timer, collect a reward or change progress. |
| Collectible sparkle trails | Draw a short glint from a collected coin or crest toward Pip. Keep the trail distinct from uncollected items. | Award the item through the existing pickup event. Check consecutive pickups, pause and course exit. Keep a static confirmation with reduced motion. |
| Environmental soundscapes | Extend the [existing score and distance-based spring sound](../scripts/audio/README.md). Match leaf rustle to gusts, splashes to water contact, airy swells to cloud passages and a soft crackle to nearby lava. | Respect volume, mute, pause, hidden tabs and deliberate resume. Fade layers on course changes. Check that visual cues work with sound off and that ambience leaves room for jump and reward sounds. |
| Pip's idle animations | Add a blink, ear twitch, scarf adjustment or glance toward passing wildlife after a quiet moment on safe ground. | Movement interrupts immediately. Preserve foot contact, silhouette, facing and controls. Use a quiet resting pose for reduced motion. |

## Course direction

| World | Signature look and movement | Where to check it |
| --- | --- | --- |
| **Skykeep** | Golden sunlight on carved stone, animated fountains, climbing ivy and ceremonial changes as the courtyard is restored. | Start at the spring, take the west path, read the three gates and return after earning a crest. |
| **Meadow Rise** | Rolling grass, butterflies, drifting seeds and dappled sunlight across warm timber and green terraces. | Watch the first grass lip, the hedge route and the Timber Trail landing as the light and wind change. |
| **Ring Isles** | Layered clouds, visible wind currents, vapor trails and distant floating islands. Pale solid tops and brass rims distinguish safe ground from drifting wisps. | Follow the moving rim through both extremes and check the longest required jump against the clouds. |
| **Ember Stair** | Volcanic ash, molten cracks, localized heat shimmer and glowing embers against cool, pale safe treads. | Check the lava approach and alternating wall kicks in color and grayscale. Keep molten cracks on hazardous surfaces. |

## How effects scale

These are the planned settings for Phases 2–6. The [Phase 1 preset table](#graphics-choices) describes what is playable today.

| Choice | Atmosphere and motion | Water, light and feedback |
| --- | --- | --- |
| **Performance** | Procedural sky, simplified distant silhouettes, fixed dappled light, sparse wind and wildlife. | Painted reflections and glow, short contact effects and the complete saved restoration state. |
| **Balanced** | Layered horizon where it fits, traveling cloud shadows, coordinated gusts, nearby plants and a limited number of animals. | Local ripples, lightweight underwater light patterns, restrained particle trails and soft halos. |
| **High** | More landscape depth, animated canopy and ivy detail, richer wildlife and soft sun shafts. | Selective bloom, more detailed stylized reflections, splash droplets and localized heat distortion within measured limits. |

All presets retain the same gameplay, progress, photo controls, skip options, hazard markings and landing information. With **reduced motion**, keep stable lighting, still foliage, clear surface colors, static restoration changes and visible pickup confirmation. Suppress moving shafts, cloud shadows, heat shimmer, decorative swarms, trails and camera sweeps. A player can still deliberately frame a photo. Keep sound and motion settings independent.

## What players should be able to see

Play the current build at normal speed. Judge each route from the player’s camera, including takeoff, landing and the return trip. Record the course, preset and device for any issue so the team can reproduce it.

| Play through | Pass condition |
| --- | --- |
| [Skykeep arrival](verification/skykeep-visual-review.md) on desktop and phone | Pip stands out immediately. The west route and paving remain legible while running, turning and looking back. The spring’s walkable edge stays clear. |
| Meadow gate and return | Read the leaf, destination and unlock requirement on approach. All three gates remain distinct. Pending and saved seals stay distinguishable in grayscale. |
| [Meadow first terrace and Meadow Reds](preproduction/stage7/meadow-routes.md) | Keep the grass lip, soil face and critter silhouette distinct. Red and ordinary coins should be recognizable by shape while moving. |
| [Timber Trail](preproduction/stage7/meadow-routes.md#2-timber-trail) | Follow the MP03 takeoff, MP04 landing and braking, then miss onto MP00. Inspect ticks 585–614. Flag any new loss of the boots or landing marker separately from the documented camera obstruction on the miss. |
| Lookout, Ring Isles and Ember Stair | Check high steps, moving platforms, water, lava and wall kicks. Shadows stay stable, hazards read clearly and previous course lighting does not persist. Use existing Ring and Ember artwork for M2 regression checks. Review the new effects again during their M3 production phases. |

## How to integrate and verify

- **Art and animation.** Use Blender 5.3 for editable landscape layers, environmental models, baked shading and animation studies. Use Three.js for real-time wind, contact reactions, water, particles, restoration and camera presentation. Retain source art, usage rights, export settings, file sizes and the version of each asset shown in play.
- **Effect lifetime.** Drive related movement from a shared course clock and position. Pause it with the game. Let the title use its own ambient animation. Reuse the existing landing and pickup events, cap active particles and decals per preset, and remove old course effects on return. Test a rapid exit while an asset is loading. A missing decorative asset should leave a readable scene.
- **Renderer.** Resolve quality once in [Game](../src/game/game.ts) and pass it into [World](../src/game/render.ts). Keep [terrain](../src/game/art/terrain.ts), the [spring loader](../src/game/art/skykeep-opening.ts) and [lawn shading](../src/game/art/skykeep-paving.ts) consistent, including asynchronous loads and fallback art. Report requested and effective quality, drawing-buffer dimensions, smoothing, shadow size and renderer identity in diagnostics.
- **Settings.** The [Graphics panel](../src/components/game/graphics.tsx) stores the preset [separately from crest progress](../src/game/graphics-store.ts). A missing or damaged choice uses the build default. Blocked storage disables changes. A newer preference remains untouched and the game uses Balanced. The panel reports hardware limits and the active preset. **Try again with Balanced** leaves the saved High choice intact. Verify rotation with the fixed drawing buffer on touch Safari, denied storage, context loss, resume and reload.
- **Playtesting.** Start with the illustrated game. Check Smart Follow, Free Camera, reduced motion and muted sound. Test desktop, portrait and landscape. Keep emulation separate from iPhone Safari and Android Chrome. Record the first gate entry separately from warm repeats.
- **Device checks.** Keep High on a device class when the route and landings are readable at normal play distance and repeated cold and warm runs meet the targets. If High misses a target, isolate the expensive setting and retest. Keep Balanced available throughout.
- **Performance.** Use the [M2 targets](<STARSTEP — M2 Vertical Slice.md#performance-budgets>) for each offered preset on its intended devices. Desktop p95 frame time ≤20 ms. Phone p95 ≤40 ms and sustained ≥30 fps in both orientations. At 10 Mbps and 100 ms, compressed startup ≤3 MB and each uncached course ≤4 MB. Title and playable hub p75 ≤3 s and ≤5 s. Warm and cold transitions p95 ≤2 s and ≤5 s. Track stalls, draw calls, triangles, texture memory and cleanup across 20 transitions and five remounts.
- **Regression checks.** Test preset selection, capability limits, settings recovery and course resets. As introductions and photo mode arrive, repeat pause, rotation, backgrounding and graphics recovery in those modes. Verify that controls return to the right screen. Run the game tests, asset checks, typecheck, lint, build, development and production browser checks, camera and interface checks and signed replays on the combined candidate. Review changed [playable art hashes](../scripts/stage7-assets/playable-art.json) with their inputs and preserve the signed reference files. Check that disabling each new effect leaves gameplay intact.

## Boundaries and decisions

**Included.** Phase 1 uses the existing renderer and assets. Later phases include new scenery, decorative geometry, effects, soundscapes and presentation controls. The photo camera and cinematic framing are temporary. Keep movement, playfield geometry, collision, gate rules, saves and the gameplay camera unchanged.

**Rendering limits.** Keep one sun and hemisphere fill. Start with painted or emissive surfaces and local effects. Test selective bloom and heat distortion independently before combining them. Exclude a renderer replacement, per-object lights, a required full-screen processing stack, a global material conversion, a blanket texture upgrade, new levels and a new hero export. The [material trial](preproduction/stage7/art-02-review.md) recorded 1,082,738 bytes for five grass and timber inputs against a 450,000-byte shared allocation if all load at startup. Measure the actual game separately before adding texture downloads.

**Milestones.** Develop the visual language around Skykeep and Meadow Rise for [M2](<STARSTEP — M2 Vertical Slice.md>). Carry the Ring Isles, Ember Stair and finale treatments into the [M3 campaign plan](<STARSTEP M3 Complete Campaign.md>) under the [art contract](preproduction/STARSTEP-Art-Production-Contract-v0.4.md). Check future effects against the approved asset scope, camera and control decisions before production.

Keep the signed toon-versus-matte trial unchanged. The [owner record](preproduction/stage7/owner-decisions.md) leaves four physical phone exports and material selection open. A changed lighting or gradient recipe needs its own evidence. The earlier Skykeep verdict covers its identified build. New Meadow production, changes beyond the Skykeep exception, qualification of the illustrated opening, final M1–M3 visual acceptance and release remain separate decisions.

**Implementation reference.** Phase 1 uses [Three.js 0.187.0](../package-lock.json). See the [Phase 1 verification record](verification/graphics-phase1.md), [art toolchain](preproduction/art-toolchain.md), [M2 gameplay notes](verification/m2-gameplay-polish.md) and [camera and HUD review](verification/m2-camera-hud-review.md).
