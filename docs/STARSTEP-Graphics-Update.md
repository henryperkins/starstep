# STARSTEP · M3 graphics and effects

**Integrated 16-crest campaign · All production changes, After.** Use this reference with the [M3 art direction](preproduction/Stage7-Art-Direction.md) and [zone records](zones/README.md). The December 15 [Phase 1](verification/graphics-phase1.md) and [follow-up](verification/graphics-followup.md) records describe their own builds, including the earlier High lighting recipe.

[Graphics choices](#graphics-choices) · [Sky and light recipes](#phase-2-sky-distance-and-light) · [Scenery defaults](#how-effects-scale) · [Effects in play](#effects-in-play) · [Restoration](#phase-5-skykeep-restoration) · [Review checks](#how-to-integrate-and-verify)

## Try this candidate

Open the integrated game with [local playtesting](../README.md#local-playtesting) or the [isolated integrated study build](../scripts/README.md#building-and-publishing-m3). Ordinary `build` selects the 11-crest M2 regression game. `build:m3` and the publisher remain pinned to the illustrated Ember study. The integrated development and study entries show the treatments described here.

- **Compare artwork.** In **Settings → Compare changes → Production**, choose **All production changes**, **Illustrated kingdom**, or a named treatment. Both sides use the 16-crest campaign. Turn on **Switch during play**, then press **B** or tap the switch. **One breeze** and **Living scenery** keep the other illustrated work on both sides; **Living scenery → Before** keeps the shared breeze.
- **Compare scenery.** In **Settings → Graphics → Scenery**, toggle **Distant scenery** to compare a procedural sky alone with the layered horizon. The fifteen switches last for the session. **All effects off** clears them; **Reset scenery** and reopening the game restore the effective preset’s defaults. These switches leave the art comparison, progress and essential gameplay cues in place.
- **Check restoration.** Save a crest in Skykeep, then earn one away and return. Compare brass and outlined pending seals, and look for the first flower bed beside the west path. See [Skykeep restoration](#phase-5-skykeep-restoration) for the difference between winning and completing the collection.

## Graphics choices

**Settings → Graphics** shows the effective tier under **Active**. A saved change applies at the next launch. A fresh Save V2 session requests High on iPhone and Balanced on other devices by default. The [Save V2 settings adapter](../src/game/m3-persistence.ts) stores the preference; scenery switches are session-only. Device limits can reduce quality, and **Try again with Balanced** after a failed boot applies for that session without overwriting High.

The [graphics presets](../src/game/graphics.ts) scale the 3D scene independently of the HUD. Each ratio applies to both width and height. Device limits can reduce the settings shown below.

| Setting | Performance | Balanced | High |
| --- | --- | --- | --- |
| Desktop render ratio | Up to 1× | Up to 1.7× | Up to 2×, with a pixel budget for extra detail |
| Phone render ratio | Up to 1× | Up to 1.35× | Up to 1.6× |
| Sun shadow map, desktop / phone | 1024² / 512² | 2048² / 1024² | 2048² / 1024² with stabilized placement |
| Surface filtering at shallow angles, including newly opened gates | Up to 2× | Up to 4× | Up to 8× |
| Edge smoothing, desktop / phone | Off / off | On / off | On / off |
| Toon A lookup in illustrated M3 After | 8 samples | 8 samples | 16 samples, duplicating the same 8 entries |
| High-specific surface contact shading | Off | Off | On |
| [Surface particle slots / terrain imprint slots](../src/game/presentation.ts) | 12 / 5 | 20 / 9 | 28 / 14 |

High uses a **soft** desktop pixel budget of 3840 × 2160. On a 2560 × 1440 CSS viewport at device pixel ratio 2, the [resolver](../src/game/graphics.ts) keeps Balanced’s 1.7× detail where hardware permits. That produces a 4352 × 2448 buffer, about 28% more pixels than 4K. There is no automatic reduction for slow frames. The [M4 roadmap](STARSTEP-Roadmap.md) keeps the three fixed presets and treats automatic selection as a separate proposal.

High snaps the 36 × 36 shadow area to the light-space texel grid and adds [surface contact shading](../src/game/art/surface-shading.ts). The gameplay shadow and [landing cue](../src/game/landing-cue.ts) stay available across tiers. Compare the requested and effective tiers when checking shadows, filtering and fallbacks.

<a name="phase-2-sky-distance-and-light"></a>
## Sky, distance and light

The [renderer](../src/game/render.ts) uses sRGB output, no tone mapping, PCF shadows, one directional key and one hemisphere fill. **Toon A** uses the [approved nearest-sampled ramp](preproduction/stage7/production-material.json): `62, 62, 108, 148, 196, 228, 255, 255`. In illustrated After, High repeats each entry in a wider texture, yielding the same lookup as Performance and Balanced. When the lighting treatment is off, High restores the earlier 16-sample ramp and light rig. The [signed material specimen](preproduction/stage7/art-02-review.md#art-02a) has its own recorded light and geometry settings.

**Sky and fog.** The base values come from the [M3 level definitions](../src/game/levels.ts) and the [Ring](../src/game/content/ring.ts), [Ember](../src/game/content/ember.ts) and [Crown](../src/game/content/crown.ts) content. **Course colors** applies the [daylight palette](../src/game/art/daylight.ts). **Distant haze** independently sets fog range; with it off the range is 28–78 world units. Both are on by default on Balanced and High and off on Performance.

| Area | Base: upper sky / horizon / fog | Course colors on: upper sky / horizon / fog | Haze on: near–far |
| --- | --- | --- | --- |
| Skykeep | `#6eb6ef` / `#e5f4c4` / `#d3ebbc` | `#629fe0` / `#fde9af` / `#ffeccb` | 25–64 |
| Meadow Rise | `#67b4ee` / `#d7f3b4` / `#c6e7a4` | `#5eafe9` / `#eaf7ae` / `#dcebc6` | 24–60 |
| Ring Isles | `#4e97dc` / `#d7ecff` / `#b9d7f2` | `#6885da` / `#e3ecff` / `#dedfff` | 32–72 |
| Ember Stair | `#715272` / `#f8b277` / `#e99065` | `#c36b78` / `#ffd294` / `#e19372` | 26–66 |
| Crown of Skykeep | `#69459c` / `#ffda94` / `#fdd4bf` | `#69459c` / `#ffda94` / `#fdd4bf` | 19–63 |

These are renderer inputs, before paint, illumination and any distant haze layer. The title garden has its own blue and cream sky (`#498ad8` and `#ffedb9`). The [painted skyline](../src/game/art/skyline.ts) adds batched geometry over the procedural sky with **Distant scenery** on; it uses simpler forms on Performance. The restored constellations are separate from the sky palette.

**Lights.** These are the [course recipes](../src/game/art/course-light.ts) with **Light and shade** and **Light and footing** both active, as in All production changes → After. All three presets use these values. Switching **Course colors** or **Distant haze** leaves them intact. With only **Light and shade**, use the original course grade in `course-light.ts`; **Light and footing** changes the fill colors and sometimes its intensity, plus some key colors, while keeping key intensity and direction.

| Area | Key color / intensity | Hemisphere sky / ground / intensity |
| --- | --- | --- |
| Skykeep | `#ffefd7` / 2.58 | `#b8e1ff` / `#9794ae` / 1.09 |
| Meadow Rise | `#fff6e4` / 2.35 | `#caedff` / `#8d8560` / 1.15 |
| Ring Isles | `#fff4e1` / 2.46 | `#bddbff` / `#adb0f6` / 1.11 |
| Ember Stair | `#ffeacf` / 2.48 | `#a4acf0` / `#ff7652` / 1.14 |
| Crown of Skykeep | `#ffefd3` / 2.53 | `#d6ddff` / `#c1a4de` / 1.16 |

<a name="course-direction"></a>
For course motifs and landing checks, see the [five areas](preproduction/Stage7-Art-Direction.md#five-areas). The Visual Bible’s light and fog numbers were concept seeds; the two runtime tables above describe integrated M3.

## How effects scale

The [effective preset](../src/game/scenery.ts) supplies the default switch states. Bold names below match the [Scenery panel](../src/components/game/graphics.tsx).

| Defaults | Enabled at launch |
| --- | --- |
| Performance, Balanced and High | **Crest glow**, **Spring ripples**, **Pickup glints**, **Nature sounds**. |
| Balanced and High add | **Distant scenery**, **Cloud shadows**, **Distant haze**, **Course colors**, **Wind and leaves**, **Wildlife**, **Reflections**, **Footprints and dust**. |
| High adds | **Sunbeams** through selected canopies and local **Heat shimmer** over Ember’s lava. Both require active High and motion enabled. |
| Opt-in on every preset | **Course introductions**. |

Wind and ivy can run on Performance when **Wind and leaves** is enabled. Some distant motion also needs **Distant scenery**. The cloud-shade pattern stays stationary on Performance even if **Cloud shadows** is enabled.

Crest glow uses local geometry behind the crest, and spring reflections stay inside the basin. Neither needs a full-screen pass. Every tier retains the same landing information, hazard markings, goals, restoration and controls.

<a name="phase-3-wind-plants-and-wildlife"></a>
## Environmental motion

**One breeze** uses a separate wind time within the [presentation clock](../src/game/presentation.ts). A gust crosses the lawn, rooted foliage, gate and restoration banners, tower flag, forward clouds and title meadow. Ivy moves on every tier with wind enabled. Switching wind off or enabling reduced motion holds the driven scenery at its current pose and resumes it from there. Loose leaves and flecks disappear while wind is off. The switch leaves unrelated effects such as spring water, wildlife, the beacon and lava on their own settings and clocks. Reduced motion also quiets those moving decorations.

**Living scenery** adds Ember’s pulsing fires and downwind smoke; embers over its open lava, ice flecks in Ring and petals in Crown; rolling cloud seas; Crown pennants; and slowly rotating Ring instruments. It deepens Skykeep ivy motion and stirs distant village flags. Cloud shade crosses fixed Ring and Crown stone while sparing walls, brass rims and moving decks. Wind-driven geometry stays decorative; moving gameplay supports keep their simulation timing.

The course clock normally pauses on menus, crest cards, confirmations, hidden tabs and graphics interruption. The title has its own clock. Two exceptions are intentional: the crest salute and streamers use their own reward timing, and **Living scenery** lets the world continue behind the campaign ending cards while Pip and gameplay remain held. Pause and Photo mode still hold the scene. Wind and sound settings are independent. See the [One breeze](verification/m3-environmental-motion.md) and [Living scenery](verification/m3-living-scenery.md) records for matched software captures, limitations and the physical review still needed.

<a name="phase-4-water-and-reactive-terrain"></a>
## Effects in play

Use real [footstep, departure and impact events](../src/game/contact.ts), including support and incoming speed relative to it. Keep marks short and tied to real events. Reserve the largest flourish for crests. The landing shadow and guide remain independent of transient effects. Times below describe the illustrated **After** treatment with the relevant options enabled, except where a fallback is named.

| Trigger | Visual response and timing | Essential or reduced-motion cue |
| --- | --- | --- |
| Fast step, launch, landing, wall kick | [Brush accents](../src/game/art/accents.ts) draw paired strides (up to 0.24 s), short landing rays (about 0.24–0.30 s), and a 0.21 s cut on the actual wall face. **Footprints and dust** enables the material-specific marks. | Pip’s pose, engraved contact marks and the projected support cue remain. |
| Surface contact | [Grass](../src/game/art/wind.ts) bends and can shed leaf tips; [sand](../src/game/art/tracks.ts) leaves dust and footprints up to 2.25 s, wood and crates leave dust and a 0.19 s impact mark, hard stone hits shed chips, and cloud takeoff and contact release mist. Surface bursts share the [bounded particle pool](../src/game/art/surface-bursts.ts). | Keep the true support edge and material contrast. No dust or footprints are needed to read a safe surface. |
| Inside the Skykeep spring | [Ripples](../src/game/art/spring-light.ts) last up to 0.92 s; a hard landing adds droplets. Contact must be on K03 and inside the water circle at X 0, Z 10 (radius 1.2 illustrated, 1.09 fallback). The four-stream basin, reflection and spray stay local. | A still sheen can remain. All four corners of the square support stay walkable and dry. |
| Gold or red pickup | [Pickup glints](../src/game/art/glints.ts) trail toward Pip for up to 0.26 s. Gold cuts and red facets in the illustrated signal finish within 0.24 s. With glints off, the ordinary burst can last 0.45 s. A coin taken just before a crest can still [linger across the held card](zones/Outstanding-production.md#2-pickup-and-crest-flourish). | Coin, ruby and crest have distinct silhouettes; ordinary and red counts update independently of the optional effect. A glint can show as a single stationary mark under reduced motion. |
| Higher-rank checkpoint, hit, stomp or recovery | Tick ring at checkpoint (about 0.60 s); damage cuts and stomp accents (under 0.30 s for the marks); a recovery fan at the new position (0.38 s). Use distinct shapes without repeated bright flashes. | Checkpoint plate and rank, hearts, Pip’s action and stable recovery location. |
| Crest pickup | A copy of the touched crest reaches Pip’s left paw in 0.25 s, shrinks to paw size and stays raised while the card is open. The caught crest replaces its own pickup burst; optional paper streamers finish within about 1.08 s. Closing the card clears the held crest immediately. [Crest celebration evidence](verification/m3-crest-celebration.md) records the timing and narrow-view limits. | With reduced motion Pip holds the crest in a still pose without flight, turn or streamers. The card’s actions are available from the first frame and the card shows save status independently. |

<a name="phase-5-skykeep-restoration"></a>
## Skykeep restoration

The [restoration projection](../src/game/restoration.ts) reads the [16-crest manifest](../src/game/content/campaign.ts) and confirmed IDs (`durableFound`). Pending or denied writes show an outline and a separate warning as applicable. Only a confirmed crest stamps its seal in brass and advances permanent decoration.

| Confirmed state | Visible change |
| --- | --- |
| 1 crest | The beacon lights and the first flower bed opens by the west path. |
| 2 crests | The restoration glow begins; it grows with the saved count. |
| 4, 6, 8, 10, 12, 14 and 16 | One additional flower bed at each threshold. |
| 6, 11 and 16 | One more courtyard pennant at each threshold. |
| `crown-finale` saved | Sunwing activates; the courtyard gains its diadem and constellations. A return to the lawn starts the skippable victory reveal (up to 2.65 s; no sweep in reduced motion). Victory can happen with 13 crests. |
| All 16 saved | An additional laurel collection frame and the separate collection acknowledgment. Completing the collection later leaves the prior victory intact. |

Compare first save in Skykeep and away, a denied write followed by retry, a batch confirmation, and reload. The same confirmed IDs reconstruct the same state without replaying victory or credits. If saving the finale also completes the collection, both moments are available. See [restoration review cases](zones/Outstanding-production.md#4-restoration-and-repeatable-comparison-evidence).

<a name="phase-6-presentation-and-player-features"></a>
## Title, introductions and photo mode

- **Title.** The integrated title uses a separate [garden scene](../src/game/art/title-garden.ts) and Pip’s greeting. Wind can move its lawn and flowers; reduced motion holds a still greeting. Start and Continue stay available as the course artwork loads.
- **Course introductions.** Enable the option before a fresh entry. A [separate lens](../src/game/photo-camera.ts) frames the arrival for up to 2.8 s. **Skip** is available immediately. Review a watched and skipped introduction at the same first playable tick; the timer, platform phase and spawn should match. Checkpoint recovery bypasses the introduction.
- **Photo mode.** Open it from Pause to orbit, pan, zoom or reset a separate constrained camera. **Save photo** exports a PNG of the canvas. **Exit photo mode** returns to Pause.

## What players should be able to see

Play the current build at normal speed. Judge each route from the player’s camera, including takeoff, landing and the return trip. Record the course, preset and device for any issue so the team can reproduce it.

| Play through | Pass condition |
| --- | --- |
| [Skykeep](zones/Skykeep.md) arrival and return | The west path and the full spring edge read with the HUD in place. All four gates remain distinct, and pending and saved seals differ in grayscale. |
| [Meadow](zones/Meadow-Rise.md) first terrace, hedge and Timber Trail | Read the grass lip, critter, fruit versus reds, launch stripe, landing and the grass catch on a miss. Keep the signed [Timber Trail measurement](verification/graphics-phase1.md#timber-trail-marker-visibility) and [later cover treatment](verification/graphics-followup.md#timber-trail) scoped to their original builds. |
| [Ring Isles](zones/Ring-Isles.md) shuttle | Read both turnaround positions, the far landing and the brass rim against the moving cloud sea and stone shade. |
| [Ember Stair](zones/Ember-Stair.md) at Performance and High | Read Pip, safe treads and opposing kick faces in the shaft with optional heat off and on and in grayscale. Smoke and fires stay subordinate to the route. |
| [Crown](zones/Crown-of-Skykeep.md) crossing, summit and return | Distinguish the moving carriage, the cyan edges and the wall contacts from stained glass and pennants. Check a pending and saved finale, then all sixteen. |

## How to integrate and verify

- **Matched play.** Start with illustrated M3 in Smart Follow and Free Camera. Match inputs, camera, HUD, save, pose, platform phase, time, viewport and effective tier before switching a treatment. Check ordinary play, then Performance, effects off, grayscale, muted audio and reduced motion. For a landing cue, compare the region outside the HUD, and still review whether a player can see and use it at speed.
- **Effects and asset lifetime.** Use the [presentation clock](../src/game/presentation.ts) and existing event sources. Keep decorative randomness independent of simulation and camera. In a seeded replay vary the pool size and compare state and camera. Check rapid exits, fallback art, late loads, context loss, pause, rotation, backgrounding and deliberate resume with pending and durable saves. Keep editable sources, usage rights, export settings and measured runtime costs.
- **Exact-output checks.** Use the [isolated integrated build](../scripts/README.md#building-and-publishing-m3) for software and [qualification](zones/Qualification.md) for physical play. Measure first entry separately from warm repeats. Record the browser and GPU, requested and effective quality, drawing-buffer size, frame-time and resource counts. Use the [Priority 5 budgets](verification/priority-5-production.md#matched-play-and-validation): desktop p95 ≤20 ms, mobile p95 ≤40 ms and sustained ≥30 FPS, title/playable p75 ≤3/5 s, compressed initial/uncached course transfer ≤3/4 MB. At the reference 10 Mbps and 100 ms, target warm/cold transitions p95 ≤2/5 s. Include 30 minutes, 20 transitions and five remounts for stability and cleanup. Emulation and software rendering are separate evidence.

## Boundaries and decisions

Keep artwork and effects subordinate to Pip and the next safe contact. Geometry, timing, hazards, camera rules and Save V2 remain authoritative. Use the existing one-key, one-fill renderer, local painted or emissive surfaces and bounded effects. Screen-wide bloom and per-object lights are outside the implemented treatment.

[Toon A and the Meadow R2 shot](preproduction/stage7/owner-decisions.md#priority-5-material-and-meadow-reference) are settled. Both ART-02 gates remain open, with the [four detached P01 trials waived](preproduction/stage7/owner-decisions.md#priority-4-and-subsequent-development). [Integrated qualification is paused](zones/Outstanding-production.md#7-outstanding-qualification-and-owner-decisions). Review the exact output and obtain the separate camera, control, opening and owner decisions before recording acceptance.
