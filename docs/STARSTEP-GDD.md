# STARSTEP — Game design document

**Version:** 0.1, proposed product specification  
**Date:** 2026-12-10  
**Source baseline:** [`6df91e7c8daa2c9c484f44ee5e376aae62a4aaab`](https://github.com/henryperkins/starstep/commit/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab), `main`  
**Companion:** [STARSTEP-Roadmap.md](STARSTEP-Roadmap.md)  
**Status.** This document proposes the game design. The selected [integrated M3 campaign](#65-scope-fallback) and its [art and audio direction](#8-art-and-audio-direction) reflect current play. The approved [Art Production Contract v0.4](preproduction/STARSTEP-Art-Production-Contract-v0.4.md), [v0.4.1 amendment](preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) and [dated owner decisions](preproduction/stage7/owner-decisions.md) govern production and review.

## 1. Product definition

**Working tagline:** Small hero. A world worth climbing.

Starstep is a third-person, single-player, browser-native 3D collectathon platformer. Pip, a small acrobatic adventurer, explores floating miniature fantasy kingdoms and restores the light of Skykeep by discovering lost crests. The player learns to read space, choose a movement technique and chain actions together. Combat supports traversal and exploration rather than dominating them. The story is conveyed through the world and its restoration, with little mandatory text.

**Target player:** people who enjoy approachable 3D platformers and short browser-game sessions; beginners should be able to finish the campaign and experienced players should find optional skill routes. Target first-session length 10–20 minutes; proposed first campaign completion 2–3 hours; completionist 3–5 hours. These are targets to validate with playtesting, not measured durations. Desktop keyboard/mouse, standard gamepad and mobile touch are equal gameplay targets. Portrait and landscape should be usable; prefer landscape for precision without requiring it. No login, paid content, multiplayer, procedural generation, open-world streaming, combat skill tree, mandatory timers, cloud saves or online leaderboard for 1.0. No unlicensed third-party game assets or copied character designs.

### Design pillars

1. **Movement is intrinsically rewarding:** predictable acceleration, meaningful jumps, responsive control and expressive animations.
2. **Curiosity pays:** readable landmarks and optional paths lead to distinct discoveries.
3. **Teach, practice, test, combine:** every required advanced technique gets a safe introduction and a later challenge.
4. **Fair failure:** fast recovery and a known safe checkpoint; no long punitive replay or unavoidable hazards.
5. **Visible progress:** every crest contributes to restoring the hub, and the player understands what remains.

### Success measures (proposed)

- A first-time participant starts moving within 30 seconds of reaching the title screen and discovers how to enter Meadow Rise without external instructions.
- At least 80% of a small formative sample (minimum 5 new players per input modality; report counts and limitations) completes the first route crest without coaching within 15 minutes.
- All 16 crests in the selected campaign are reachable through recorded legal input sequences; every mandatory route can be completed by a human using each supported modality.
- Median checkpoint recovery after a fall is under 3 seconds on reference devices. No progress-losing save or softlock defects in release acceptance.
- Campaign and completionist duration are measured, not inferred from level count. Performance budgets appear in §11.

## 2. Baseline and evidence

**Original December 10 baseline.** The game at the source baseline above is an imperative Three.js world driven by a TypeScript simulation, React/TanStack Start shell, Zustand HUD and a fixed 60 Hz loop. It had Skykeep, Meadow Rise, Ring Isles and Ember Stair; 8 crests, 53 coins (24 red) and 8 enemies. The doors unlocked at 0, 1 and 3 crests. The three external courses had no return portals, and the pause menu returned to Skykeep. Completion was a message. See [§6](#6-world-and-progression) for the current integrated campaign.

| Area | Current implementation | Release delta |
|---|---|---|
| Input | `input.ts`, ordered per-action streams in latest commit; keyboard, touch, gamepad | Mixed-device semantics, context transitions, menu access and real-device verification |
| Simulation | `sim.ts`, custom AABB collision, 60 Hz, platform carrying, pause freeze | Explicit state lifecycle, movement and hazard contracts, deterministic replay |
| Camera | `render.ts`, `view-clip.ts`, obstruction clip before and after shake | Rendered wall/corner, close obstruction, camera lag and accessibility tests |
| Content | `levels.ts`, four typed area definitions | Content schema/validator, tutorial hub, four objectives per course, 2 new courses, finale |
| HUD | `game-overlay.tsx`, `store.ts` | Device-aware help, accessible pause/settings/journal, completion |
| Save | `starstep-save-v1`, validated crest IDs and mute | Versioned repository, migration, explicit persistence errors, settings and legacy gates |
| Audio and art | Procedural geometry, generated textures, synthesized SFX | Coherent asset/animation pipeline, music and readable feedback |
| QA | `phase1.test.ts` and `phase2.test.ts`, 12 test callbacks in current source, wired into `npm test`; generic browser smoke | Full project build/tests, real browser/device QA, legal full progression replay and CI |

Changes after the earlier re-audit: [6df91e7](https://github.com/henryperkins/starstep/commit/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab) implements event streams for keyboard/touch, ordered jump sequences, additional camera clipping, wall-latch logic and contextual door glyphs. The original fixes should not be reimplemented blindly. Adapted JS checks exercised the current logic, including a tap wholly between polls; mixed-source input still produced a release/repress sequence while keyboard jump remained held. These are isolated checks, not browser or full npm execution. Existing traversal tests prove only partial routes; the Ember test relocates Pip and checks height rather than collecting the vault crest. No current successful GitHub Actions gameplay run was observed. Baseline full build, screenshots, device performance and all-eight completion are unverified.

## 3. Player loop and game states

**Moment-to-moment:** see opportunity → orient camera → choose movement → commit → land or recover → receive clear feedback.

**Course loop:** enter → discover a safe lesson → complete route or explore optional branches → collect crest → choose continue exploring or return → unlock next opportunity.

**Campaign loop:** Skykeep → course → collect and immediately save crest → Skykeep restoration milestone → next gate → finale → credits → postgame exploration. Crests count immediately; no manual deposit chore. Return portals remain available after unlock. Route-crest success offers a short celebration and a choice to continue or return, without forcing an exit. Optional objectives can be completed in any order within a course.

State contract (proposed): `boot → title → play`; `play ↔ pause`, `play → crest → play/transition`, `play → recover → play`, `play → transition → play`, `finale crest → victory → postgame/play`. A WebGL/load/save error is an explicit recoverable presentation state where feasible. Gameplay time freezes in pause, crest celebration and transition; cosmetic presentation time may advance independently. Do not accept gameplay commands while a menu owns focus. A restart/return that discards active-run progress needs clear confirmation. A tab hidden or app backgrounded pauses gameplay and clears held controls; user resumes intentionally. A mode transition cannot execute stale actions from the old context.

## 4. Player mechanics specification

Keep the current tuning as the starting baseline. Do not change gravity, input mapping or collision behavior wholesale to fit level art; first record movement envelopes and test them. Existing tuning: run speed 6.5, ground acceleration 52, air acceleration 16, friction 30, rising gravity 24, falling gravity 40, player half extents X/Z 0.32 and Y 0.58. Initial vertical speeds: jump 9.7, chain second 11.8, third 14, long 7.5, back 13.2, wall 11.4. Long jump horizontal speed 12.2, dive speed 12.6. Coyote 100 ms, buffer 120 ms, chain landing window 280 ms. Units are game-world units, not measured meters.

| Verb | Design intent | Required behavior / feedback |
|---|---|---|
| Move | Explore at controllable speeds | Analog magnitude respected on ground and in air; normalize diagonal; camera-relative input; acceleration and braking consistent |
| Jump | Reliable basic traversal | Press initiates or buffers; release shortens ascent; support/coyote rules prevent double-fire; jump has readable takeoff/landing |
| Chain jump | Expressive rhythm | Second/third jumps occur only after valid landings within window; distinct animation/SFX; chain status available in tutorial |
| Long jump | Cross wide gaps | Crouch + run then jump; velocity/steering contract explicit; forgiving landing; safe teaching area |
| Backflip | Gain height with short horizontal reach | Crouch + jump from low speed; visual distinction and safe landing route |
| Wall jump | Climb using geometry | Recent valid wall contact; alternating walls supported; same-wall policy requires real separation or a different wall, not collision solver separation alone |
| Wall climb (M3 only) | Climb marked faces up, down and sideways | Faces marked climbable only; taken by pushing in; Jump kicks away; December 19, 2026 exception |
| Ledge grab (M3 only) | Catch an edge a jump falls slightly short of | Plain jumps only, while falling; not after a wall kick or on practice walls; December 19, 2026 exception |
| Dive / slide | Build momentum and attack | Requires forward speed; predictable direction, landing slide and recovery; wall bonk is readable |
| Pound | Rapid descent and enemy area attack | Air crouch; predictable landing; no unintended activation during ordinary long-jump chord |
| Interact | Enter, return, inspect | Explicit contextual action; never accidental activation by camera drag |
| Look/reset | Read traversal | Chase camera, drag/right stick, rotate/reset; no unsafe position through walls |

Mechanics already exist except changes explicitly called out as proposed. No new core verb is required for 1.0. The one exception is the wall climb and ledge grab the owner approved for M3 contexts on December 19, 2026 ([note](superpowers/plans/2026-12-15-m2-and-16-crest-m3.md)). Avoid adding grappling, swimming, stamina, weapons or double jump in midair. Optional settings may increase input timing tolerance or reduce camera motion; they must not invalidate campaign progress. Any mastery metric should state which assist settings were used, but no content is locked behind assist settings.

### Input contract

Keyboard defaults remain WASD/arrows, Space, Shift/C, F/K, G/Enter, Escape/P, Q/E and R. Mouse drag rotates view; click attack may remain if unambiguous (do not fire on cancel or UI drag). Standard gamepad uses left/right sticks, south face jump, east dive, west crouch/pound, north interact, menu pause; only show Xbox-style glyphs on that mapping or use neutral labels. Touch uses left joystick, right jump/dive/crouch, contextual enter, camera reset and playfield drag; labels use actions rather than keyboard keys. Support simultaneous move+jump+look. Every modality can start, pause, resume, restart, return, navigate settings and complete all mandatory challenges.

Retain event transitions in order until a simulation tick consumes them. Aggregate holds by source and physical binding before deriving logical transitions; releasing one input while another holds it must not emit a logical release. Gamepad polling cannot recover presses that were never sampled; document and measure that limitation. Gate modes and focus, clear queues on blur/unmount/visibility changes, assign pointer ownership, handle lost capture, remove subscriptions. No repeated action on OS key repeat. Test 30/60/120/144 Hz presentation cadence and long frame stalls against the fixed simulation. Provide remapping for keyboard/controller, invert look, camera sensitivity, dead zone and touch layout/sizing; retain sensible defaults.

### Camera and collision contract

Third-person follow, player-relative target and explicit look control. Clip intended and final smoothed/shaken camera against solids; handle target inside collider and near-plane clearance. Smooth recovery outward without abrupt jumps, prevent unwanted recenter while looking, provide reset and reduced-shake options. Use camera collision proxies distinct from visual decoration when appropriate. Landing shadow/marker remains readable in air; do not render a marker on an unsafe surface. Keep AABB character controller until evidence identifies a requirement it cannot satisfy; use swept vertical/horizontal resolution or substeps as needed, not a wholesale physics-engine switch. Define surface support, ledge tolerance, moving-platform rider transport, wall contact identity and terminal velocity. Validate spawn and checkpoint clearance and reachable safe geometry.

## 5. Health, collectibles and recovery

- Eight health units; existing coin pickup heals one up to maximum. Regular coins are local-course health pickups and exploration breadcrumbs, not a spendable economy in 1.0.
- Red coins are a set of eight for each course's optional collection crest. Display 0/8 when the objective is relevant. Collecting the eighth reveals the crest at a clearly marked safe altar reachable without needless full-course backtracking. Each course has exactly one red objective. Distinguish coins by shape/mark and color, not color alone.
- Damage normally costs two health units; allow invulnerability feedback without flashing at unsafe rates. Falling below course bounds immediately recovers at checkpoint, with two-health cost; zero health refills to eight and recovers at checkpoint. Avoid repeated damage while recovering; lava bounce only where a safe recovery landing is plausible, otherwise recover. Do not halve coin counts on death in the proposed design.
- Keep collected run coins, red count and defeated enemies through ordinary checkpoint recovery. Explicit course restart or leaving course resets run state; collected crests always persist. A restart cannot erase durable crests. Course entry resets health and run counters. Checkpoints announce activation and have safe spawn/camera orientation.
- Enemy behavior is readable and low-complexity. Existing patrol/stomp interaction remains; add at most two enemy archetypes (guard with telegraphed turn, slow moving traversal nuisance) only if they serve the course lesson. No mandatory boss combat in 1.0.

## 6. World and progression

### 6.1 Content scope and gate rules

Integrated M3 uses the [selected 16-crest manifest](../src/game/content/campaign.ts): three hub crests, four crests in each of the three regular courses, and one finale crest. Each regular course has a route, exploration, red-coin and movement mastery crest. Mastery challenges are skill routes, not mandatory speedruns.

| Destination | Unlock in integrated M3 | Skill / theme | Crests |
|---|---|---|---:|
| Skykeep | Start | Safe practice and restoration | 3 |
| Meadow Rise | 0 | Fundamentals, chain jumps, secrets | 4 |
| Ring Isles | 3, including Top of the Rise | Long jumps and moving platforms | 4 |
| Ember Stair | 6, including Last Isle | Wall jumps, precision and hazards | 4 |
| Crown of Skykeep | 12 pre-finale crests, including Top of the Rise, Last Isle and The Vault | Capstone combining learned skills | 1 |

A player can win with 13 crests; all 16 are required for the separate collection award. Gate prompts show the count and required route crests. Route objectives reveal a safe return portal; Pause also offers Return to Skykeep away from home. Legacy V1 migration can preserve earlier Ring and Ember access; Crown still requires the M3 count and named route crests. A player can skip all course mastery objectives by using the red objectives, or skip all red objectives by using mastery. The hub Lookout Lesson is independent of course mastery.

### 6.2 Complete crest inventory (stable IDs)

Preserve these identifiers in saves even if geometry or presentation is refined.

| Area | Route / hub | Exploration | Red objective | Mastery / hub lesson |
|---|---|---|---|---|
| Skykeep (3) | Over the Gate (`keep-roof`) | The Courtyard Trail (`keep-courtyard`) | — | Lookout Lesson (`keep-lookout`) |
| Meadow Rise (4) | Top of the Rise (`meadow-summit`) | Behind the Hedge (`meadow-secret`) | Meadow Reds (`meadow-reds`) | Timber Trail (`meadow-mastery`) |
| Ring Isles (4) | Last Isle (`clouds-far`) | Hidden Nimbus (`clouds-secret`) | Isle Reds (`clouds-reds`) | Across the Wind (`clouds-mastery`) |
| Ember Stair (4) | The Vault (`ember-vault`) | Cinder Alcove (`ember-secret`) | Ember Reds (`ember-reds`) | The Twin Chimneys (`ember-mastery`) |
| Crown of Skykeep (1) | Skykeep Restored (`crown-finale`) | — | — | — |

### 6.3 Course design briefs

**Skykeep — hub and teaching playground.** The courtyard, fountain, archways, towers and crate path already establish a useful base. Create a low-risk, readable loop: first jump steps, three landing platforms for chain rhythm, marked long-jump lane, a low wall-jump pair, camera/reset marker and recovery practice. Show the next destination from spawn. Gate labels expose crest requirement and required route. Three hub crests reward the original roof route, a courtyard exploration trail and completing a safe lookout technique. Each crest updates one manifest-bound seal on the hub facade: inactive, earned but not yet durable, or durably confirmed. The beacon lights once any seal is durable. Restoration does not open an arch, add collision, or add a light per seal. No intrusive tutorial walls.

**Meadow Rise — first-course vertical slice.** Preserve grassy terraces, wood-platform red route and summit. Teach move/camera and jump on forgiving ground; introduce short step chains; offer an optional elevated timber trail for long jump/backflip/chain practice. Use coins to mark landings. Place a checkpoint before the first difficult sequence; route crest has a clear approach and safe return. Secret hedge path is discoverable via silhouette and coin breadcrumbs. The same course demonstrates art, audio, HUD, saving, recovery and performance for production.

**Ring Isles — precision above the clouds.** Keep the island chain and moving platform. Add safe long-jump practice before the first high-consequence gap, then predictable moving-platform rhythm, a visible next landing and optional branch. Add checkpoints before demanding gaps, not after them. Use distinct platform edges and airborne shadow. Secret route is an elevated side island; mastery is a sequence of long jumps on a separate bounded route. No wind-force mechanic required. Place red altar near safe central island with return path.

**Ember Stair — vertical hazards.** Preserve brick/sand route, lava and the twin-wall vault. Add a safe low wall-jump lesson before vertical hazard corridor; give distinct wall normals/edges and clear checkpoint. Teach alternate-wall jumps without same-wall exploit. Route crest is actual vault arrival, not height threshold. Secret alcove is discoverable along a lateral safe route; optional mastery combines wall kicks and long jumps. Lava and safe stone must differ in texture and luminance as well as hue.

**Crown of Skykeep — finale.** A separate tower course with a rising step chain, moving carriages and alternating wall kicks. The saved finale crest restores Sunwing and the courtyard. Returning home offers a skippable reveal, victory, credits and continued exploration. The all-sixteen award can follow victory or appear later when the last optional crest is saved. Reopening a completed save offers Continue without replaying credits.

### 6.4 Content quality rules

Measure actual jump reach and height from the tuned simulation under each input modality. Use normalized difficulty: mandatory gaps/vertical rises should begin at ≤70% of the reliably repeatable movement envelope, harder mandatory sections ≤85%, optional mastery can approach measured limit with safe retry. These percentages are design starting points; verify via replays and human playtesting, not purely geometric inference. Every mandatory obstacle has a visible takeoff and landing, a tutorial precedent, no one-way red-coin trap and a recoverable failure. Use static geometry validation plus replay tests. Ensure route goals and checkpoint spawns are not embedded in solids; moving surfaces have safe timing windows; decoration must not masquerade as usable terrain.

### 6.5 Scope fallback

The [original campaign proposal](<STARSTEP M3 Complete Campaign.md>) included a 24-crest option with Tideglass Harbor and Moonwood Grove. The selected M3 game omits both areas and their objectives.

**Selected: the 16-crest scope (December 16, 2026).** Under the owner's [December 16 override of the O07 start-order gate](superpowers/plans/2026-12-15-m2-and-16-crest-m3.md#m3-development-o07-gate-overridden), M3 development (D11–D18) proceeds on the 16-crest campaign: Skykeep's 3 hub crests, 4 crests in each of Meadow Rise, Ring Isles and Ember Stair, and the Crown of Skykeep finale (`crown-finale`). Ring opens at 3 crests including `meadow-summit`, Ember at 6 including `clouds-far`, and Crown at 12 pre-finale crests including `meadow-summit`, `clouds-far` and `ember-vault`. A player wins with 13 and collects 100% at 16, and skipping every red objective or every course mastery still reaches Crown. Tideglass Harbor and Moonwood Grove are excluded entirely. The executable definition is `m3Campaign` in `src/game/content/campaign.ts`, checked by `src/game/tests/simulation/campaign.test.ts`. Formal O07 ratification of this selection remains open until M2 exit.

## 7. UI, onboarding and accessibility

### Surfaces

| Surface | Content and behavior |
|---|---|
| Boot/title | Start or Continue, resume saved progress in hub, compact controls/settings, loading/error retry; no authentication wall |
| Gameplay HUD | Health, total crests, relevant run coins/red progress, small pause control; compact contextual current objective; no dashboard |
| Prompt | Device-specific glyph/action, locked conditions, touch action accessible in reach; visible within playfield safe area |
| Pause | Resume (initial focus), Course restart, Return to Skykeep, Controls/Settings, crest journal; focus trap and restoration, controller and touch navigation |
| Course journal | Area name, locked/unlocked, route/secret/red/mastery found; unknown secret shows hint without revealing exact location by default |
| Settings | Master, music and effects volume, mute, camera mode and sensitivity, reduced motion, and [Performance, Balanced and High with scenery options](STARSTEP-Graphics-Update.md#graphics-choices). |
| Crest celebration | Play holds while Pip catches the crest and the card shows the reward and save status. Continue or Return immediately; no auto-return. |
| Victory/postgame | Skippable restoration, victory and credits after the confirmed finale; optional objectives remain available for the separate 16-crest collection award. |

Persistent desktop HUD target ≤20% of viewport outside touch controls, clear central/lower-middle region. Responsive safe-area and orientation tests on small portrait/landscape screens, tablets and desktop. Input contexts and ARIA labels/roles/live regions for meaningful state changes; no every-frame announcements. Focus visible, native button semantics, accessible contrast, readable text, visual equivalents for audio, color-independent hazards and collectibles; touch targets aim ≥44 CSS px. Scroll/zoom affordances remain usable in menus rather than globally disabling browser gestures. This is a platforming game with spatial/visual demands; do not claim full accessibility compliance without evaluation.

## 8. Art and audio direction

**Art direction.** Build a handcrafted storybook miniature with warm painted surfaces, recognizable silhouettes and distinct course palettes. Round the forms inside the signed support edges. At chase distance the player should read Pip and the next safe landing before the scenery.

**Pip.** The [production GLB](../assets/source/hero/README.md) uses the [accepted ART-01 direction](preproduction/specimens/pip-craft/README.md#accepted-reference-files) and [canonical palette](preproduction/pip-v0.3/data/pip-palette.json). Keep the teal coat, terracotta cap with a small ochre pom, short ochre scarf, single clasp, matching dark boots with pale cuffs and teal/cream/teal/ochre tail. Review the skinned export in play; the original reference-model approval covers shape and costume.

| Area | Palette / motifs | Readability requirement |
|---|---|---|
| Skykeep | Parchment stone, grass, warm brass, blue sky | Arches distinct by icon and name. They stay destination markers. Seal and beacon states read without a light per seal. |
| Meadow | Leaf green, honey wood, soft cream | Platforms separate from background grass |
| Ring Isles | Pale matte cloudstone, cool slate, restrained brass rims | Decorative wisps never read as safe landings. Airborne depth stays clear. |
| Ember Stair | Storybook forge masonry, warm painted lava, dark basalt | Hazard and safe tread differ in texture and luminance, not hue alone. |
| Crown of Skykeep | Carved blue slate, timber, cyan guides, stained glass and Sunwing against violet and warm cloud | Keep the true carriage rims, wall contacts and summit legible against the ceremonial sky. |

**Animation and feedback.** M3 uses the 18 contracted clips and adds wall-climb and ledge contact poses on the existing rig. Locomotion blends with speed; contacts, pickups and recovery follow simulation events. Keep body and foot anchors aligned, the landing cue independent of dust, and optional motion clear of the route. See the [effects table](STARSTEP-Graphics-Update.md#effects-in-play) for the implemented timings and still cues.

**Audio.** The [original Skykeep and Meadow scores and shared sound bank](../scripts/audio/README.md) accompany procedural movement, reward and environmental sounds. Keep music and effects independently adjustable, unlock audio on a direct gesture and suspend it on backgrounding. Visual cues must work with sound off.

**Asset pipeline.** Keep high-resolution sources in a documented art workspace or `assets/source/` under the agreed binary policy. Use [Blender 5.3](preproduction/art-toolchain.md) for new Blender work. Export game models as GLB/glTF with normalized transforms, Y-up coordinates, explicit origins and scale, collision metadata and stable clip names. The production target is `public/assets/` with stable manifest IDs. Record version, path, source, license, credit, size, collision policy, LOD and animation names. Validate exports, reuse geometry and atlases, and measure decode and transfer costs on actual devices before adopting compression. Keep a procedural fallback for loading failures.

**Rendering and review.** [Toon A and the Meadow R2 reference](preproduction/stage7/production-material.json) are effective as of December 20. The [implemented M3 recipes](STARSTEP-Graphics-Update.md#phase-2-sky-distance-and-light) use one hemisphere fill, one directional key, painted or vertex shading and local effects. Both ART-02 gates remain open: material qualification and the illustrated Skykeep opening on the selected profile with accepted camera and controls. Review each remaining phase in the fully illustrated game with the real HUD, in motion on desktop and in both phone orientations. The [M3 art guide](preproduction/Stage7-Art-Direction.md) links the zone evidence and review criteria.

## 9. Technical architecture and contracts

Retain imperative Three.js + TypeScript, React DOM overlays, Zustand projection, Vite/TanStack Start initially. Do not migrate to R3F, Phaser or Rapier without a measured need and a bounded experiment. Remove irrelevant inherited auth/database/multiplayer/deployment scaffold only after dependency graph and preview/PWA behavior are verified; a separate cleanup PR. Keep fixed 60 Hz simulation and interpolation for rendering where useful. The simulation owns authoritative time, player, course, progression and recovery; renderer is a consumer, not owner. Audio and persistence execute side effects through injected adapters. A test fixture can start from a supplied seed/save, never use privileged state injection in legal completion replays.

Suggested interfaces (proposed; introduce incrementally, keep current file layout until a task benefits from extraction):

```ts
type Action = 'jump' | 'crouch' | 'attack' | 'interact' | 'pause' | 'camReset';
type Transition = { action: Action; down: boolean; sequence: number };
type TickInput = { moveX: number; moveY: number; lookX: number; lookY: number;
  held: ReadonlySet<Action>; transitions: readonly Transition[] };
type FrameResult = { snapshot: GameSnapshot; events: readonly GameEvent[] };
interface GameSimulation { step(input: TickInput, dt: number): FrameResult; }
interface SaveRepository { load(): LoadResult; save(state: SaveV2): SaveResult; }
```

`GameSnapshot` is readonly, contains serializable world/player/gameplay state; renderer interpolates view state independently; no renderer meshes, WebAudio or DOM objects in simulation. `GameEvent` discriminated union includes crest earned, damage, landing, checkpoint, transition, sound/effect cues, completion and save request; apply effects once using sequence/ID. HUD subscribes to projection changes rather than polling every component. Input adapter consumes only when simulation can process the tick, and emits ordered aggregate transitions. Camera consumes player and collider snapshots and maintains presentation state; gameplay orientation uses an explicit movement basis. Lifecycle controller owns boot, mode changes, cancellation and cleanup. QA records deterministic input ticks, versioned level manifest ID, seed, starting save and end-state assertions. Real time does not drive game state; use controlled RNG for gameplay if introduced.

### Proposed file ownership (incremental)

| Existing path | Future responsibility / potential extraction |
|---|---|
| `src/game/game.ts`, `bridge.ts` | Lifecycle, tick clock, command dispatch, event adapters; `clock.ts`, `replay.ts` when required |
| `src/game/input.ts` | Physical mappings + aggregate streams; `input-context.ts`, `bindings.ts` if useful |
| `src/game/sim.ts` | Keep controller orchestration; extract `movement.ts`, `collision.ts`, `progression.ts` only under test coverage |
| `src/game/levels.ts` | Catalog and stable IDs; `content/schema.ts`, `content/validate.ts`, `content/courses/*.ts` as content expands |
| `src/game/view-clip.ts`, `render.ts` | Camera geometry, Three.js world; split `camera.ts`, `assets.ts`, `render-resources.ts` by ownership |
| `src/game/store.ts`, `src/components/game-overlay.tsx`, `src/styles.css` | Projection, UI contexts, separate menu/settings/journal components |
| `src/game/audio.ts` | Audio adapter, SFX/music lifecycle and volume |
| New `src/game/save.ts` | Save V1/V2 parsing, validation, migration, durable writes |
| New `src/game/diagnostics.ts`, `tests/game/` | Replay, timing and resource metrics, browser acceptance artifacts |

### Save contract (proposed)

Use existing storage key `starstep-save-v1` for migration only; write validated V2 under `starstep-save-v2`. Save only after durable changes (crest earned, settings committed, finale), not every tick. V2 includes version, known unique crest IDs, validated legacy unlocked course IDs, settings (mute/music/SFX, look, input, motion, quality), completion flag derived from valid finale crest and optional best mastery records if implemented. Preserve unknown future-version data and report unsupported format; never silently overwrite it. Parse errors / storage quota / private-mode denial show persistent “Progress cannot be saved on this device” with retry/export option; current run remains usable. Export/import only if safe parsing, overwrite confirmation and validation exist; core release does not require cloud or accounts. V1 migration filters known IDs, maps mute, preserves previous valid gate access, writes V2 before removing anything; retain V1 backup for rollback. Persisted durable progress excludes coins, health, position, active course and checkpoints: continue starts in Skykeep and UI explains course-run reset. Do not display a success indicator until storage write succeeded. Replay tests include malformed/duplicate/unknown IDs, version migration, failure injection and reload.

## 10. Playtest and verification strategy

1. **Headless deterministic:** reuse and expand gameplay unit tests; clock and input events under multiple render frequencies, mixed device transitions, blur, all movement techniques, collision, moving platform, damage, save/migration, gate logic. Keep partial traversal fixtures but name assertions honestly.
2. **Legal progression replay:** start at title/new save; enter gates using input, collect every crest by legal movement, return using actual action/portal, reload/save; no mutation of position or `found` during acceptance replay. Use internal fixtures only for targeted unit tests. Capture inputs and terminal proof (`found` IDs, course/mode, save round-trip); verify no gate bypass or softlock. For current alpha, prove all 8 first; expand to chosen 16/24 manifest.
3. **Browser smoke and interaction:** Playwright starts app, confirms real WebGL render and ready state, clicks/taps start, exercises movement/camera/HUD/pause/restart/transition/collect/reload; screenshots from title, hub, course, crest, pause, locked gate and mobile orientation. No console/page errors, no silent render failure. CI run actual `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and browser tests with documented environment. Do not call a mock-adapted pass a full project pass.
4. **Human playtest:** desktop keyboard/mouse, physical controller, iOS Safari and Android Chrome touch (portrait/landscape, interruption, background, multi-touch), desktop Chrome/Firefox/Safari/Edge where supported. Observe without coaching; record time-to-first-action, discovery, failure points, course completion, camera complaints and input responsiveness. Capture screenshot/video and build ID. Accessibility review focus/navigation, text, reduced motion, color-independent markers and settings.
5. **Release discipline:** exact commit and asset manifest, logs, replay artifacts, device matrix, performance report, save migration results, unresolved defects and owner, release notes and rollback. No P0/P1 known defects, all required gates passed. Prioritize fixing correctness over adding scope.

## 11. Performance and operational targets

These are provisional acceptance budgets, to lock after baseline measurement on explicitly recorded reference hardware/browser/network at M0. Do not report them as measured performance.

| Metric | Proposed target |
|---|---|
| First interactive title | ≤3 s p75 cold load on a documented representative midrange mobile + 10 Mbps / 100 ms test network |
| First playable hub | ≤5 s p75 cold load on same profile (includes start interaction measured separately) |
| Desktop frame time | p95 ≤20 ms during representative course traversal, target 60 fps |
| Mobile frame time | p95 ≤40 ms, minimum sustained 30 fps, target 60 on capable devices |
| Course transition | ≤2 s p95 warm; ≤5 s p95 cold on reference profile, responsive loading UI |
| Initial compressed transfer | ≤3 MB excluding intentionally deferred courses; measure actual bytes |
| Per-course compressed assets | ≤4 MB per course as planning budget; shared assets cached |
| Stability | 30-minute session, 20 repeated course transitions and 5 unmount/remount cycles; no growing live GPU-resource counts after warmup, no crash, no lost progress |
| HUD / CPU | No unnecessary per-tick full React renders; profile render/physics time and input-to-visible response |

Measure with browser performance timeline, Three.js renderer.info (draw calls/triangles/geometries/textures), resource timing, WebGL tools where available, and actual hardware. Software WebGL CI is correctness evidence, not device-performance evidence. Capture median/p95/p99 and device/build conditions. Quality modes are later settings work. Until that package exists, measure the current mobile pixel-ratio cap and shadow-map size, and lower effects or LOD rather than the simulation rate. Keep current batching, instancing, cached materials and pooled particles; fix ownership/disposal and WebGL recovery before expensive art. Avoid required network services; game should run on ordinary static/browser hosting if the runtime allows; do not change deployment until preview/PWA contracts are tested.

## 12. Risks, decision gates and exclusions

| Risk | Mitigation / decision |
|---|---|
| Input regressions across devices | Aggregate per-source transitions, focus contexts, replay cadence tests and physical devices |
| Unreachable content or hidden gate dependencies | Catalog validation, route graph and legal all-crest replay |
| Camera/collision mismatches | Profile camera and collision geometry, near-plane and corners, human traversal |
| Art increases draw calls and download size | One vertical-slice style kit, measured GLB/texture budgets, defer unused courses |
| Scope creep | Five-area, 16-crest scope for integrated M3 development; no new major mechanics beyond the December 19 wall climb and ledge grab exception. Formal O07 ratification remains separate. |
| Fragile save migration | Retain V1, explicit validation and write failure, migration tests |
| Browser/platform variance | Real Safari and Android test matrix; adaptive quality; pause on background |
| Existing build scaffold | Verify actual dependencies before pruning, separate PR, build/preview regression checks |

ART-01–ART-06 are approved art direction. Story framing, target playtime, course names and counts, the 16-versus-24 scope, quality budgets, and the later settings scope in this document remain proposals until their own gates. The sentence that once listed art direction among the unapproved proposals described the original drafting pass. No runtime screenshots or device performance were verified for this alignment. See the companion roadmap for priorities, tasks, and exit criteria.

## Primary source index

All links are pinned to the audited source revision, except the GitHub Actions run.

- [Latest commit / changes](https://github.com/henryperkins/starstep/commit/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab)
- [Prior input stabilization](https://github.com/henryperkins/starstep/commit/9ee58e602b40c5a5dae38397d930677a4dc1a31d), [movement and camera](https://github.com/henryperkins/starstep/commit/efded882a058e8c6fa33d6c6d68e2995fbc2f693)
- [README](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/README.md), [package/test command](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/package.json), [levels](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/levels.ts)
- [Simulation](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/sim.ts), [input](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/input.ts), [controller](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/game.ts)
- [Renderer](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/render.ts), [camera clipping](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/view-clip.ts), [HUD](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/components/game-overlay.tsx), [audio](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/audio.ts)
- [Phase 1 tests](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/phase1.test.ts), [Phase 2 tests](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/phase2.test.ts), [browser smoke](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/scripts/browser-smoke.mjs), [observed Dependabot startup failure](https://github.com/henryperkins/starstep/actions/runs/48298963438)
