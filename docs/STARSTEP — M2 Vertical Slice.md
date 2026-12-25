# **STARSTEP — M2: Vertical Slice**

**M2 should deliver a polished, production-quality first chapter of STARSTEP, consisting of Skykeep and Meadow Rise.** It should establish the gameplay experience, artistic identity, asset production pipeline, onboarding, interface and performance standards that every subsequent course will inherit.

M2 is not simply a visual overhaul. It is the milestone at which STARSTEP should begin to feel like a cohesive game rather than a functioning platformer prototype.

This scope expands B1–B3 of the uploaded roadmap and the corresponding sections of the [Game Design Document](https://github.com/henryperkins/starstep/blob/f402edb/docs/STARSTEP-GDD.md?utm_source=chatgpt.com).

Fully polished areas

# **2**

Skykeep and Meadow Rise

Vertical slice crests

# **7**

Three new, four existing

Target first session

# **10–20 min**

Subject to playtesting

Supported input modalities

# **3**

Keyboard, controller, touch

**Entry condition:** M1 must be formally accepted before M2 implementation and asset integration begin. I verified that the current alpha branch remains at `f402edb`, with physical-device and rendered acceptance still outstanding. Scope definition can proceed now.

## **1. Target player experience**

The vertical slice must demonstrate the complete intended gameplay loop, from opening the game for the first time to returning to an visibly changed Skykeep after earning a course crest.

The first-time experience should be understandable without a manual or external coaching. Experienced players should discover optional paths that reward more expressive movement.

# **B1 — World design and gameplay**

## **2. Skykeep — The central hub**

Skykeep becomes the game's recognizable home, movement playground and visual representation of player progression.

Proposed functional hub layout, not a surveyed representation of the current level geometry.

### **Required development**

| Area                | Scope                                                                   |
| ------------------- | ----------------------------------------------------------------------- |
| Arrival             | Clear orientation, visible destinations and immediate movement          |
| Courtyard           | Safe exploration loop with collectible breadcrumbs                      |
| Movement playground | Jumping, chain jumps, long jumps, backflips and introductory wall kicks |
| Gate plaza          | Recognizable course entrances and readable unlock requirements          |
| Roof route          | Refine the existing traversal route without losing its identity         |
| Lookout             | Safe elevated movement challenge                                        |
| Restoration         | Visible environmental feedback as crests are collected                  |
| Return point        | Consistent arrival location after completing a course                   |

Avoid intrusive tutorial panels. Teach movement through geometry, landmarks, collectible placement and short contextual prompts.

### **Skykeep crest inventory**

| Crest               | ID               | Scope                         |
| ------------------- | ---------------- | ----------------------------- |
| Over the Gate       | `keep-roof`      | Refine existing route         |
| The Courtyard Trail | `keep-courtyard` | New exploration objective     |
| Lookout Lesson      | `keep-lookout`   | New movement lesson objective |

**Acceptance:** A new player can orient themselves, discover Meadow Rise, understand locked gates and recognize meaningful restoration after returning.

## **3. Meadow Rise — First complete course**

Meadow Rise becomes the reference implementation for future STARSTEP courses. It must demonstrate how the game teaches, rewards exploration, manages failure and delivers satisfying completion.

Main route

Exploration

Collection

Mastery

Proposed route structure. Exact geometry is established and tested during grayboxing.

### **Course structure**

| Section               | Purpose                                  |
| --------------------- | ---------------------------------------- |
| Arrival meadow        | Safe movement and camera orientation     |
| First terraces        | Basic jumps and readable landings        |
| Stepped ascent        | Chain-jump introduction                  |
| Checkpoint            | Recovery before more demanding traversal |
| Summit                | Main route completion                    |
| Hedge path            | Optional exploration                     |
| Elevated timber trail | Optional movement mastery                |
| Red-coin loop         | Eight collectibles and accessible altar  |
| Return portal         | Safe return to Skykeep                   |

### **Meadow crest inventory**

| Crest            | ID               | Type             |
| ---------------- | ---------------- | ---------------- |
| Top of the Rise  | `meadow-summit`  | Main route       |
| Behind the Hedge | `meadow-secret`  | Exploration      |
| Meadow Reds      | `meadow-reds`    | Collection       |
| Timber Trail     | `meadow-mastery` | Movement mastery |

Mastery must reward skill, not require a mandatory timer or introduce a new movement mechanic.

### **Level design standards**

Use the verified M1 movement envelopes as the initial geometry constraints.

- Mandatory introductory obstacles should use approximately 70% or less of the reliably repeatable movement envelope.
- More demanding mandatory obstacles should initially remain within 85%.
- Optional mastery routes may approach measured limits, provided retries are safe.
- Every mandatory landing must be visible, understandable and reachable through supported controls.

These percentages are GDD design starting points, not substitutes for playtesting.

## **4. Course lifecycle and progression**

M2 introduces the first complete course lifecycle.

| System            | Required change                                     |
| ----------------- | --------------------------------------------------- |
| Course entry      | Clear arrival, restored health and reset run state  |
| Checkpoint        | Visible activation and safe recovery position       |
| Damage            | Readable feedback and temporary invulnerability     |
| Fall recovery     | Fast checkpoint return                              |
| Death             | Restore health without halving collected coins      |
| Red coins         | Preserve collection through checkpoint recovery     |
| Crest acquisition | Immediate persistence and readable celebration      |
| Route success     | Continue exploring or return to Skykeep             |
| Return portal     | Physical, contextual return action                  |
| Restart           | Confirmation before discarding current-run progress |
| Hub restoration   | Derive visible state from acquired crests           |

**Progression inventory after M2:** eleven crests across the complete playable development build, of which seven belong to the polished vertical slice.

**Skykeep**

3 crests

**Meadow Rise**

4 crests

**Ring Isles**

2 crests

**Ember Stair**

2 crests

8 existing

3 new

Ring Isles and Ember Stair remain playable regression areas, but are not polished content-production targets in M2.

Preserve the existing 0/1/3 gate thresholds. Explicitly test how the three new crests contribute to those counts; the final campaign gate graph belongs to M3.

# **B2 — Art, animation and audio**

**Art standard.** Follow the [v0.4 contract](preproduction/STARSTEP-Art-Production-Contract-v0.4.md) and [current art direction](preproduction/Stage7-Art-Direction.md). Use the [accepted Pip model and sheets 1–2](preproduction/specimens/pip-craft/README.md#accepted-reference-files) for silhouette, costume and expression. The [palette](preproduction/pip-v0.3/data/pip-palette.json), proportions, rig targets and [18-clip schedule](preproduction/pip-v0.3/data/pip-animation-contract.csv) govern production. The static reference and the procedural fallback cannot certify the production hero.

**Approved ART-02 sequence · Both gates open.** The [v0.4.1 amendment](preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) requires both a paired material decision (ART-02A) and owner acceptance of the illustrated Skykeep opening in play (ART-02B). Keep the [December 13 Skykeep verdict](verification/art-02-reconciliation.md#decision-evidence) specific to its build. Qualify camera and controls separately, then repeat affected views on the accepted configuration. Keep ART-05 authorization, M2-06 hero certification, the playable verdict for each of M2-06 through M2-09, Stage 8 and final M2 acceptance separate. [Phase ledger](preproduction/stage7/phase-acceptance.json)

## **5. Artistic identity**

The GDD establishes a handcrafted storybook-miniature direction: rounded landforms, painted surfaces, warm materials, recognizable silhouettes and distinct environmental palettes.

**Skykeep**

Parchment limestone, warm brass, grassy courtyards and blue skies.

**Meadow Rise**

Leaf greens, honey-colored timber, soft cream and natural textures.

The Skykeep and Meadow lines above are environment mood. Pip's costume is the approved `pip-palette.json` direction in the art contract. Rendered course color still needs the material specimen and a visual check.

The visual identity must support navigation and movement. Decorative geometry must not be mistaken for collision surfaces, collectibles or safe landings.

## **6. Pip — Production character**

M2 should establish the final character-production standard while retaining Pip's existing identity, including the scarf, cap and adventurous silhouette.

### **Character deliverables**

| Asset                     | Requirement                                                                 |
| ------------------------- | --------------------------------------------------------------------------- |
| Character reference sheet | Approved proportions, silhouette, materials and expressions                 |
| Production model          | Original optimized 3D mesh                                                  |
| Skeleton                  | Reusable animation rig                                                      |
| Materials                 | Consistent handcrafted finish                                               |
| Scale and pivot           | Aligned to existing simulation body and feet                                |
| Runtime integration       | Animation driven by authoritative simulation state                          |
| Fallback                  | Procedural representation for failure recovery only; fallback does not satisfy production hero acceptance |

### **Animation inventory**

**Locomotion**

Idle, walk, run

**Jumping**

Takeoff, fall, land

**Chained jumps**

Double and triple

**Long jump**

Extended forward motion

**Backflip**

Rotation and recovery

**Wall kick**

Contact and departure

**Dive and slide**

Momentum and recovery

**Pound**

Descent and impact

**Character feedback**

Bonk, hurt, recovery, celebration

Animation must never become the source of movement or collision behavior.

## **7. Environment production kits**

Use the [approved inventory](preproduction/stage7/README.md) for scope. The 57 M2 decisions cover 50 active orders, six deferrals and one removal. The five additional bindings reuse existing systems. Fit each piece to the signed Stage 6 supports and markers.

| Kit                  | Required assets                                                                |
| -------------------- | ------------------------------------------------------------------------------ |
| Shared terrain | Ground sections, clear support edges and platform faces |
| Skykeep architecture | Walls, sealed destination arches, towers, stairs, roofs and crates |
| Skykeep landmarks | Walkable square K03 with inset spring, beacon and save-state seals |
| Meadow terrain | Grass crowns, soil banks and a distinct M06 sand shelf |
| Meadow structures | Timber decks with inset paint, supports and the 0.58-unit M00 post |
| Vegetation | Trees, hedges and shrubs. Omit both trees west of M05 and check the M03 trunk in place. |
| Collectibles | Compass crests, stamped gold coins and distinct red pickups |
| Enemies              | Refined existing enemy archetype and readable movement                         |
| Effects              | Landing dust, pickup effects, manifest-driven seal/beacon state accents (no per-object lights) and restrained motion feedback |

The exact number of models, material sets and texture resolutions should be established after the first approved assets are integrated and profiled. Avoid arbitrary asset-count targets.

## **8. Asset pipeline**

Concept

[Blender 5.3](preproduction/art-toolchain.md)

GLB

Profile

Three.js

Validate

Follow the [ART-02 review order](preproduction/stage7/owner-decisions.md#art-02-amendment-approval). Compare toon A and matte B on the same four subjects on the reference desktop and phone in both orientations. Toon A was [selected on December 20, 2026](preproduction/stage7/owner-decisions.md#priority-5-material-and-meadow-reference), and the [four standalone phone trials were waived](preproduction/stage7/owner-decisions.md#priority-4-and-subsequent-development). At hero import, verify the fixed unweighted root, 26 deform targets, skin weights and all 18 usable clips without root motion.

[Meadow D8](preproduction/stage7/owner-decisions.md#priority-5-material-and-meadow-reference) took effect on December 20, 2026 with the exact R2 reference. A different file or treatment needs a new owner decision. MR-KF01 is staging only.

Required production capabilities include stable asset IDs, normalized transforms, collision proxy metadata, animation clip conventions, manifest validation, license tracking, measured compression and runtime resource disposal.

Retain imperative Three.js rendering, the existing TypeScript simulation and the React-based UI. M2 does not require an engine migration.

## **9. Audio direction**

Deliver a cohesive audio sample of the intended game experience: distinct movement cues, landing impacts, damage and recovery feedback, collectible sounds, restoration feedback and an original or appropriately licensed musical identity.

The scope is a shared sound library and representative Skykeep/Meadow audio, not a complete campaign soundtrack.

# **B3 — UI, onboarding and accessibility**

## **10. Interface production scope**

Proposed HUD information architecture. Persistent UI stays at the edges; the center and landing area remain clear.

| Surface           | M2 deliverable                                                    |
| ----------------- | ----------------------------------------------------------------- |
| Title             | Thematic Start/Continue experience, controls and settings access  |
| Loading           | Clear progress and recoverable error presentation                 |
| HUD               | Health, crests, relevant coins and concise contextual information |
| Gate prompt       | Device-aware interaction and explicit unlock conditions           |
| Pause             | Resume, restart, return, controls, journal and settings           |
| Course journal    | Objective categories, earned crests and exploration hints         |
| Crest celebration | Short, skippable reward sequence                                  |
| Course success    | Continue exploring or return                                      |
| Save feedback     | Persistent, actionable warnings and retry                         |
| Settings          | Volume, reduced motion/shake and camera sensitivity               |
| Mobile controls   | Responsive action-based buttons and safe-area positioning         |

### **Accessibility acceptance**

Preserve native keyboard and controller menu navigation, visible focus, meaningful screen-reader status announcements, color-independent collectible identification and visual equivalents for important audio cues. Touch targets should aim for at least 44 CSS pixels.

The desktop persistent HUD should occupy no more than approximately 20% of the viewport, excluding transient overlays.

Advanced remapping, controller dead-zone configuration, touch handedness and comprehensive quality settings remain M4/D1 work.

## **11. Persistence architecture**

There is one important scope dependency in the roadmap: B3 requires persistent settings, but C2 schedules the V2 save migration for M3.

**Proposed resolution:** retain V1 crest progression during M2 and introduce a separately versioned preferences record for new settings. Do not prematurely implement the complete campaign save migration.

New crest IDs must be recognized without erasing existing progress. Establish an explicit backup and rollback procedure, since reverting to an older build that does not recognize the new IDs could otherwise lose newly earned crests on a subsequent save.

# **12. Implementation work packages**

I recommend dividing B1–B3 into smaller, independently reviewable packages.

| ID    | Package                      | Primary deliverable                                                      |
| ----- | ---------------------------- | ------------------------------------------------------------------------ |
| M2-01 | Experience specification     | Approved slice layout, objectives, art direction and acceptance criteria |
| M2-02 | Course lifecycle             | Return portals, success choices, recovery and run-state contracts        |
| M2-03 | Skykeep graybox              | Practice playground, three legal crest routes                            |
| M2-04 | Meadow graybox               | Four legal crest routes and first-course onboarding                      |
| M2-05 | Asset production foundation  | ART-02A four-proxy trial and material decision, ART-02B playable Skykeep qualification, manifest/loader and independent validator readiness |
| M2-06 | Pip production               | Canonical single-model reference, production hero import/rig/18 usable clips and ART/PIP-V01–07 |
| M2-07 | Skykeep visual production    | Accepted geometry-bound Skykeep kit, ART/SK-V01–07 including V07a/b, state-safe restoration |
| M2-08 | Meadow visual production     | D8-approved rest-camera reference, Meadow kit and ART/MR-V01–08 on frozen extents |
| M2-09 | Audio and effects            | Shared licensed feedback/audio library, motion/audio-off checks and restoration state contract |
| M2-10 | Interface production         | HUD, menus, journal, settings and celebrations                           |
| M2-11 | Integration and optimization | Performance, accessibility and regression evidence                       |
| M2-12 | Playtest and scope decision  | Accepted slice and frozen campaign direction                             |

### **Production dependency structure**

Obtain separate owner authorization for production authoring and integration. Keep assignments and release pending. Final Meadow production also requires D8.

Do not produce final environment assets before validating the geometry they are intended to represent.

# **13. Performance and playtest acceptance**

## **Performance budgets**

M2 must demonstrate that production-quality assets can coexist with the browser-native runtime.

| Metric                             | Existing provisional GDD target |
| ---------------------------------- | ------------------------------- |
| First interactive title, p75       | ≤3 seconds                      |
| First playable hub, p75            | ≤5 seconds                      |
| Desktop traversal, p95 frame time  | ≤20 ms                          |
| Mobile traversal, p95 frame time   | ≤40 ms                          |
| Warm transition, p95               | ≤2 seconds                      |
| Cold transition, p95               | ≤5 seconds                      |
| Initial compressed transfer        | ≤3 MB                           |
| Per-course compressed asset budget | ≤4 MB                           |
| Median checkpoint recovery         | Under 3 seconds                 |

These targets must be ratified using the M1 hardware baseline, rather than treating software WebGL measurements as reference-device performance.

## **First-time player study**

The GDD proposes a minimum of five new players per input modality, for at least 15 participants across keyboard/mouse, physical controller and mobile touch.

First movement target

# **30 sec**

First route completion

# **15 min**

### **Target completion rate per modality**

Keyboard and mouse

4 / 5

Physical controller

4 / 5

Mobile touch

4 / 5

Proposed 80% formative success threshold per modality, not observed results or a statistically representative population estimate.

Observe players without coaching. Record time to first movement, gate discovery, successful jumps, failures, recovery, camera complaints, route completion and whether returning to Skykeep communicates progress.

# **14. M2 definition of done**

# **0 / 20**

M2 acceptance requirements

**Gameplay**

All seven Skykeep and Meadow crests legally reachable

All eight original alpha crests remain reachable

Course entry, checkpoint, recovery and return verified

New player onboarding and visible restoration complete

**Art and audio**

Require separate owner decisions on ART-02A and ART-02B, plus [visual acceptance of the fully illustrated playable build](preproduction/stage7/owner-decisions.md#playable-art-acceptance). All 22 art-shot groups, including ART/SK-V07a and ART/SK-V07b, pass in the game.

Canonical Pip passes production import, 27-transform/26-deform-target rig, skin weights, 18 usable clips/no root motion, in-engine contact and fallback regression; fallback alone does not pass

D8 reference and Stage 6 geometry freeze approved; all 57 M2 order IDs dispositioned and required kits integrated without collision changes

Required production assets pass import validation, measured transfer/lifecycle evidence and manifest/license/provenance checks

Movement, reward and recovery feedback complete

**Interface**

Title, HUD, pause and journal complete

Course celebration and return choices complete

Basic settings persist

Keyboard, controller and mobile UI accepted

**Verification**

Native regression and legal replay suites pass

Reference-device performance budgets satisfied or explicitly revised

First-time player study completed

No outstanding P0/P1 defects

**Campaign decision**

16- or 24-crest campaign scope approved

Objective manifest and gate plan frozen

Verified vertical-slice recovery point retained

Copy acceptance checklistPlanning checklist only; actual acceptance requires repository evidence at an exact candidate SHA.

# **15. M2 exit decision: campaign scope**

The vertical slice must provide sufficient evidence to decide how much content STARSTEP can realistically support.

**Full campaign**

# **24 crests**

3 hub crests · 5 courses × 4 · 1 finale · 19 minimum for campaign completion

**Reduced campaign**

# **16 crests**

3 hub crests · 3 courses × 4 · 1 finale · 13 minimum for campaign completion

Skykeep

Meadow

Other courses

Finale

Make this decision using measured asset production effort, device performance, player feedback and the complexity of creating another polished course.

Do not commit to both campaigns simultaneously.

# **16. Explicit exclusions**

M2 does not include Tideglass Harbor, Moonwood Grove, the finale, full Ring Isles or Ember redesigns, V2 campaign migration, multiplayer, cloud saves, new core movement mechanics, a commercial release or a renderer rewrite. GitHub Actions remains excluded.

## **Recommended M2 strategy**

Treat **Skykeep and Meadow Rise as the first complete chapter of the eventual game**, not disposable demonstration levels.

The most important output is a repeatable production standard: a proven course design process, character rig, environment kit, interface system, asset pipeline and measurable quality baseline. M3 should primarily apply those established standards to additional content rather than reinventing them.

This is proposed scope, not approved implementation. The additional work-package boundaries, conceptual layouts, palette choices and separate preferences-record approach are my recommendations. No repository changes or asset production were initiated, and M1 acceptance remains a prerequisite.
