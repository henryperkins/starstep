# **STARSTEP — M3: Campaign Content Complete**

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../scripts/README.md) for all development and testing.

> **December 16, 2026 · 16-crest scope selected.** Development and [production](verification/priority-5-production.md) use the [16-crest campaign](STARSTEP-GDD.md#65-scope-fallback). Formal ratification is still due at M2 exit. The proposal below keeps both options as written.

**M3 delivers the entire playable STARSTEP campaign, from a fresh save through the final restoration of Skykeep, credits and postgame exploration.** Every selected course, crest, progression gate, environment, animation and required gameplay interaction must be implemented and verified.

Unlike M2, which establishes the production standard, M3 applies that standard consistently across the game.

This scope expands C1–C6 of the uploaded roadmap and the [STARSTEP Game Design Document](https://github.com/henryperkins/starstep/blob/f402edb/docs/STARSTEP-GDD.md?utm_source=chatgpt.com).

**Entry requirements:** M1 formally accepted, M2 vertical slice approved, reference-device performance budgets established, and the 16- or 24-crest campaign selected.

## **1. Campaign scope**

**Full campaign**

# **24 crests**

Courses

## **5**

New M3 crests

## **13**

Minimum victory

## **19**

**Reduced campaign**

# **16 crests**

Courses

## **3**

New M3 crests

## **5**

Minimum victory

## **13**

Skykeep

Meadow

Remaining courses

Finale

Assumes M2 delivers the proposed eleven-crest development build. The campaign selection remains an M2 exit decision.

| Deliverable                                    | Full scope | Reduced scope |
| ---------------------------------------------- | ---------- | ------------- |
| Total playable areas, including hub and finale | 7          | 5             |
| Polished courses inherited from M2             | 1          | 1             |
| Existing courses requiring production overhaul | 2          | 2             |
| Entirely new courses                           | 2          | 0             |
| Finale                                         | 1          | 1             |
| Total crests                                   | 24         | 16            |
| Red coins across courses                       | 40         | 24            |
| Minimum crests for victory                     | 19         | 13            |

Both options must produce a complete game. The reduced campaign is not an unfinished version of the full campaign.

# **C1 — Content architecture and progression**

## **2. Campaign progression**

24-crest campaign16-crest campaign

**Skykeep**

Hub, training and restoration

Starting area

## **3**

crests

**Meadow Rise**

Movement fundamentals

Open from start

## **4**

crests

**Ring Isles**

Precision and moving platforms

3 crests + Meadow route

## **4**

crests

**Ember Stair**

Wall jumps and hazards

6 crests + Ring route

## **4**

crests

**Tideglass Harbor**

Momentum and timing

10 crests + Ember route

## **4**

crests

**Moonwood Grove**

Combined movement mastery

14 crests + Tideglass route

## **4**

crests

**Crown of Skykeep**

Finale and restoration

18 crests + all 5 route crests

## **1**

crest

Minimum campaign victory

# **19 crests**

Completionist victory

# **24 crests**

The campaign should introduce skills in a deliberate sequence. Each course teaches a technique, tests it in a controlled environment, and combines it with previously learned movement.

The finale demonstrates mastery of the campaign's existing mechanics.

## **3. Validated content schema**

The current level catalog must evolve into a scalable content system before additional courses are integrated.

### **Proposed architecture**

The manifest becomes the authoritative source for content, objective totals and progression rules.

| Component           | Responsibility                                               |
| ------------------- | ------------------------------------------------------------ |
| Campaign manifest   | Selected 16/24-crest configuration and version               |
| Course schema       | Geometry, objectives, gates, spawns, checkpoints and returns |
| Objective registry  | Stable IDs, names, objective categories and completion rules |
| Progression service | Gate eligibility, unlocks, victory and completion            |
| Content validator   | Detect invalid definitions before runtime                    |
| Asset manifest      | Models, textures, animations, audio and provenance           |
| Replay catalog      | Legal input sequences tied to content revisions              |

### **Mandatory validation**

The content validator must reject duplicate crest IDs, unknown gate dependencies, missing assets, unsafe spawns, invalid return destinations, incorrect red-coin counts and unreachable campaign states.

Every playable course must contain exactly four objectives:

**Route**

Required progression challenge

**Exploration**

Discover a hidden or alternative path

**Collection**

Collect eight red coins

**Mastery**

Optional advanced movement route

Skykeep and the finale have separate objective categories.

### **Progression graph verification**

For either campaign, prove three independent completion paths:

| Path              | Requirement                                          |
| ----------------- | ---------------------------------------------------- |
| Main campaign     | Victory using the minimum required crest count       |
| No red objectives | Victory without collecting any red-objective crests  |
| No course mastery | Victory without collecting any course mastery crests |
| Completionist     | Every selected crest acquired                        |

The existing gate design requires some optional objectives to reach the finale. However, it must never force an individual red-coin challenge or course mastery challenge.

For example, the full campaign permits eighteen pre-finale crests without completing any red objectives: three hub crests plus three non-red crests from each of five courses.

**Acceptance:** Mechanically proven reachability for the selected manifest, with legal gameplay replays confirming actual traversal rather than relying solely on the abstract gate graph.

# **C2 — Persistent campaign state**

## **4. Save V2 and migration**

M3 introduces the permanent campaign save format.

**Existing V1 save**

`starstep-save-v1`

Known crest IDs and mute preference

**Migration and validation**

Preserve progress, validate settings, retain backup and legacy access

**Campaign V2 save**

`starstep-save-v2`

Crests, settings, legacy access and completion state

### **Persistence requirements**

| Durable state         | Save behavior                              |
| --------------------- | ------------------------------------------ |
| Earned crests         | Preserve valid unique IDs                  |
| Course access         | Preserve previously earned legacy access   |
| Settings              | Validate and persist supported preferences |
| Campaign completion   | Derive from valid finale acquisition       |
| Collection completion | Derive from all selected crest IDs         |
| Active position       | Do not persist                             |
| Health and run coins  | Do not persist                             |
| Checkpoints           | Reset on reopening                         |
| V1 data               | Retain backup                              |

If M2 implements the separately versioned preferences record proposed in its scope, migrate those preferences into V2 under an explicit precedence rule.

### **Migration cases**

Verify empty, partial and completed alpha saves; duplicate or unknown crest IDs; malformed data; unsupported versions; write denial; interrupted migration; and reopening an already-completed campaign.

A particularly important compatibility requirement is preserving Ring Isles access previously earned at one crest and Ember access earned at three crests. Grandfathered access must **not** bypass the new finale prerequisites.

An existing valid V2 save must take precedence over V1. A failed V2 write must never destroy V1 data, and an older application version must not silently discard M3 progress.

**Acceptance:** Migration preserves existing progress, respects future-version protection, survives write failure and correctly restores completed campaigns.

# **C3 — Existing course production**

## **5. Ring Isles**

Required in both campaign scopes

The second course shifts STARSTEP from forgiving grounded movement to aerial precision, long jumps and moving-platform timing.

Proposed route composition illustrating safe practice, increasingly demanding gaps, moving-platform timing and optional exploration.

### **Gameplay requirements**

| Section               | Scope                                         |
| --------------------- | --------------------------------------------- |
| Entry island          | Safe introduction to long jumps               |
| Initial crossing      | Forgiving, readable gap                       |
| Island chain          | Increasing precision requirements             |
| Moving-platform route | Predictable timing and visible movement range |
| Checkpoints           | Positioned before difficult crossings         |
| Secret island         | Elevated optional exploration route           |
| Mastery branch        | Consecutive advanced jumps                    |
| Red altar             | Safe central location with accessible return  |
| Route completion      | Last Isle crest and return portal             |

### **Objective inventory**

| Crest           | Stable ID        |
| --------------- | ---------------- |
| Last Isle       | `clouds-far`     |
| Hidden Nimbus   | `clouds-secret`  |
| Isle Reds       | `clouds-reds`    |
| Across the Wind | `clouds-mastery` |

### **Production requirements**

Use pale matte cloudstone tops, cool slate sides and restrained brass rims. Keep moving rims aligned with their platforms. Check landing contrast across the longest jump. Decorative wisps must stay distinct from solid ground. Use original environmental audio.

**Acceptance:** Four legal crest acquisitions, human completion of the main route on all three input modalities, clear airborne depth perception, safe recovery and performance within the approved M2 budget.

## **6. Ember Stair**

Required in both campaign scopes

Ember Stair establishes advanced vertical movement, hazard management and alternating-wall techniques.

Conceptual vertical progression. Exact distances must derive from accepted movement envelopes and human playtesting.

### **Gameplay requirements**

Ember must provide a safe introductory wall-jump lesson, increasingly demanding vertical sections, clearly identifiable hazards, reliable lava recovery, a checkpoint before the vault and a genuine traversal route to the vault crest.

Optional routes introduce lateral exploration and combinations of long jumps and wall kicks.

| Crest             | Stable ID       |
| ----------------- | --------------- |
| The Vault         | `ember-vault`   |
| Cinder Alcove     | `ember-secret`  |
| Ember Reds        | `ember-reds`    |
| The Twin Chimneys | `ember-mastery` |

### **Production requirements**

Build storybook forge masonry with matte basalt, pale safe treads and engraved wall chevrons. Give lava a stable painted or emissive pattern that reads without extra lights. Keep wall contacts legible in grayscale.

Lava must differ from safe terrain in texture and luminance, not color alone.

**Acceptance:** Actual vault acquisition rather than a height-only assertion; four legal crests; reliable wall-jump behavior, safe recovery and completion by humans using keyboard, controller and touch.

# **C4 — Tideglass Harbor**

Full 24-crest campaign only

## **7. Course identity**

Tideglass Harbor introduces moving architecture, momentum and coordinated platform timing using the existing movement system.

**Material direction**

Reuse M2 timber and stone for docks, ropes and crane structures. Use opaque matte teal sea-glass with worn painted edges. Keep the water boundary clear without transmission or refraction.

**Movement focus**

Moving platforms, long jumps, dive and slide

### **Course sequence**

| Section         | Gameplay                             |
| --------------- | ------------------------------------ |
| Arrival docks   | Safe introduction to platform timing |
| Cargo lanes     | Momentum and controlled braking      |
| Moving pier     | Predictable timing challenge         |
| Harbor crossing | Long jumps between docks             |
| Bell platform   | Optional vertical exploration        |
| Crane route     | Advanced moving-platform alignment   |
| Beacon          | Main route completion                |

### **Objectives**

| Crest            | Stable ID           |
| ---------------- | ------------------- |
| Harbor Beacon    | `tideglass-main`    |
| The Sunken Bell  | `tideglass-secret`  |
| Harbor Reds      | `tideglass-reds`    |
| Running the Tide | `tideglass-mastery` |

Reuse the M2 timber and structural kits wherever practical. Add only the necessary maritime assets: docks, ropes, cranes, dock mechanisms, opaque painted sea-glass, and beacon structures.

Water remains a clearly communicated fall/recovery hazard. Do not add swimming, buoyancy or water physics.

**Acceptance:** Four legal crests, main route completion on every supported input modality, safe timing windows, consistent recovery and budget-compliant assets.

# **C5 — Moonwood Grove**

Full 24-crest campaign only

## **8. Course identity**

Moonwood Grove is the final ordinary course and should combine the techniques taught throughout the campaign.

**Material direction**

Deep evergreen foliage, painted amber lanterns, and cool lifted shadow. No violet-gray gloom and no light per lantern.

**Movement focus**

Vertical exploration and combined movement

### **Course sequence**

| Section          | Gameplay                              |
| ---------------- | ------------------------------------- |
| Woodland arrival | Low-risk movement reacclimation       |
| Branch ascent    | Chained jumps between broad platforms |
| Lantern crossing | Moving-platform timing                |
| Canopy walls     | Alternating wall kicks                |
| Hidden hollow    | Optional exploration                  |
| Elevated circuit | Advanced combined techniques          |
| Grove crown      | Main route completion                 |

### **Objectives**

| Crest              | Stable ID          |
| ------------------ | ------------------ |
| Crown of the Grove | `moonwood-main`    |
| Lantern Hollow     | `moonwood-secret`  |
| Grove Reds         | `moonwood-reds`    |
| Canopy Circuit     | `moonwood-mastery` |

Cool lifted fill may set the atmosphere. It must not hide platform boundaries or turn the grove violet-gray. Every mandatory landing must remain visible at the actual documented lowest supported rendering profile (not an assumed future quality setting).

**Acceptance:** Four legal crests, readable canopy traversal, human completion on all modalities and no reliance on new enemy AI or movement mechanics.

# **C6 — Finale, victory and postgame**

## **9. Crown of Skykeep**

The finale should be a short capstone that validates the player's accumulated movement skills.

I recommend a separate bounded tower course accessed from Skykeep, rather than integrating the entire finale into the persistent hub. This simplifies checkpoint ownership, course resets, resource loading and replay verification.

Stage 1

**The Ascent**

Chained jumping and vertical traversal

Stage 2

**The Crossing**

Precision jumps and moving platforms

Stage 3

**The Crown**

Alternating wall kicks and final ascent

Stage 4

**Skykeep Restored**

Final crest, return and restoration

Each challenge stage must have a safe checkpoint before the next segment. The finale should introduce no mandatory boss fight, combat system or new movement mechanic.

### **Final objective**

| Crest            | Stable ID      |
| ---------------- | -------------- |
| Skykeep Restored | `crown-finale` |

The finale gate requires all selected ordinary course route crests and the appropriate total crest count.

## **10. Restoration and victory**

Use the manifest-driven pending/durable state table and proposed reduced-motion/skippable finale storyboard in [Art Production Contract v0.4](preproduction/STARSTEP-Art-Production-Contract-v0.4.md) §6. Gate access remains gameplay-owned; never depict an unsaved finale as durable restoration. No new collision, per-object lights, or replay of completed credits.

Conceptual restoration states. The exact restoration model and lighting treatment should inherit M2's approved art system.

Crest acquisitions should gradually restore the hub throughout the campaign. Acquiring the finale crest unlocks the final restoration sequence.

### **Victory experience**

The player acquires the finale crest, receives durable progression confirmation, returns safely to Skykeep, experiences a skippable restoration sequence and can view credits or continue exploring.

Postgame must support unfinished optional objectives, normal course revisits, replaying the finale without duplicate rewards and a separate acknowledgement for 100% completion.

Reopening a completed save must not force the player through the credits or victory sequence again.

**Acceptance:** Victory, restoration, credits, continued exploration and persisted campaign completion all work without duplicate rewards or softlocks.

# **11. Complete objective manifest**

The following is the proposed full campaign manifest from the GDD. Tideglass and Moonwood are entirely omitted if the reduced campaign is selected.

| Area             | Objective           | ID                  |
| ---------------- | ------------------- | ------------------- |
| Skykeep          | Over the Gate       | `keep-roof`         |
|                  | The Courtyard Trail | `keep-courtyard`    |
|                  | Lookout Lesson      | `keep-lookout`      |
| Meadow Rise      | Top of the Rise     | `meadow-summit`     |
|                  | Behind the Hedge    | `meadow-secret`     |
|                  | Meadow Reds         | `meadow-reds`       |
|                  | Timber Trail        | `meadow-mastery`    |
| Ring Isles       | Last Isle           | `clouds-far`        |
|                  | Hidden Nimbus       | `clouds-secret`     |
|                  | Isle Reds           | `clouds-reds`       |
|                  | Across the Wind     | `clouds-mastery`    |
| Ember Stair      | The Vault           | `ember-vault`       |
|                  | Cinder Alcove       | `ember-secret`      |
|                  | Ember Reds          | `ember-reds`        |
|                  | The Twin Chimneys   | `ember-mastery`     |
| Tideglass Harbor | Harbor Beacon       | `tideglass-main`    |
|                  | The Sunken Bell     | `tideglass-secret`  |
|                  | Harbor Reds         | `tideglass-reds`    |
|                  | Running the Tide    | `tideglass-mastery` |
| Moonwood Grove   | Crown of the Grove  | `moonwood-main`     |
|                  | Lantern Hollow      | `moonwood-secret`   |
|                  | Grove Reds          | `moonwood-reds`     |
|                  | Canopy Circuit      | `moonwood-mastery`  |
| Finale           | Skykeep Restored    | `crown-finale`      |

All eight original alpha identifiers must remain unchanged.

# **12. Content production standards**

**Art standard.** Follow the [v0.4 contract](preproduction/STARSTEP-Art-Production-Contract-v0.4.md) §§5–7 and the [playable art review](preproduction/stage7/owner-decisions.md#playable-art-acceptance). After M2 acceptance and the 16/24 scope decision, inherit the approved M2 treatment, Pip, asset checks and budgets. Each selected course needs frozen gameplay extents, a gameplay keyframe, a profiled material specimen, an explicit list of asset changes, licensed and certified assets, the course’s ART shots at the required profiles, legal replays and physical device checks. Include the actual lowest supported profile. Keep conditional courses on hold until selected. The six deferred Ring and Ember orders cover only part of their kits.

**Inherited art review.** The [approved v0.4.1 amendment](preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) requires a [separate playable record](preproduction/stage7/phase-acceptance.json) for each selected course and for the finale. Include the accepted material, camera and controls, source-to-screen evidence, technical findings and an explicit visual verdict. A Skykeep verdict, an M2 waiver or a profiled specimen cannot close an M3 phase. The 16/24 decision and deferred orders stay open.

Every new or revised course follows the same production process established in M2.

**Course brief**

Define player lessons, objectives, routes and hazards.

**Graybox**

Implement geometry, collision, checkpoints and returns.

**Traversal proof**

Record legal replays and validate progression.

**Visual production**

Apply approved modular assets, lighting and audio.

**Human playtest**

Verify readability, difficulty and device controls.

**Optimization**

Measure performance and resource usage.

**Content lock**

Accept the course and preserve its regression evidence.

Art production must not precede validated gameplay geometry. Every course requires original or properly licensed assets, stable manifest identifiers, validated collision proxies and ownership-aware disposal.

The M2 Pip rig, animation system, HUD components, materials, reusable props and audio library should be inherited rather than independently recreated for each environment.

# **13. Implementation work packages**

| ID    | Package                    | Deliverable                                        |
| ----- | -------------------------- | -------------------------------------------------- |
| M3-01 | Campaign scope lock        | Approved manifest and progression rules            |
| M3-02 | Content schema             | Typed course/objective definitions                 |
| M3-03 | Validation                 | Catalog integrity and gate reachability            |
| M3-04 | Save V2                    | Migration, persistence and completion state        |
| M3-05 | Ring Isles graybox         | Four proven crest routes                           |
| M3-06 | Ember Stair graybox        | Four proven crest routes                           |
| M3-07 | Existing course production | Ring/Ember geometry-bound asset deltas, specimens, ART/RI-V01–05 and ART/EM-V01–05, import and device proof |
| M3-08 | Tideglass Harbor           | 24-crest only: opaque painted sea-glass/timber kit, ART/TG-V01–04, validated imports and device proof |
| M3-09 | Moonwood Grove             | 24-crest only: canopy and painted amber lantern kit, ART/MW-V01–04, lowest-supported-profile proof |
| M3-10 | Finale                     | Capstone traversal, checkpoints and return         |
| M3-11 | Victory and postgame       | Manifest-driven restoration, ART/FN-V02–03, skippable/reduced-motion credits, continue and reload |
| M3-12 | Campaign integration       | Complete UI, journal, gates and persistence        |
| M3-13 | Campaign verification      | Legal replays, human playtests and performance     |
| M3-14 | Content freeze             | Accepted campaign and M4 handoff                   |

## **Dependency structure**

\*Tideglass and Moonwood are included only if the full campaign is selected. Independent course grayboxes can proceed in parallel under coordinated shared contracts.

The content schema and gate graph are the critical first dependency. Avoid implementing independent course-specific progression systems that later have to be reconciled.

# **14. Campaign verification**

M3 requires significantly more than passing individual course tests.

## **Automated verification matrix**

| Suite                     | Required proof                                                 |
| ------------------------- | -------------------------------------------------------------- |
| M1 regressions            | Original eight crests, movement, input and collision contracts |
| M2 regressions            | All seven polished hub/Meadow objectives                       |
| Content validation        | Exact manifest, unique IDs and valid dependencies              |
| Save migration            | V1 compatibility, V2 durability and recovery                   |
| Individual course replays | Every objective collected legally                              |
| Minimum victory replay    | Complete at exactly 19 or 13 crests                            |
| Red-skipping replay       | Victory without red-objective crests                           |
| Mastery-skipping replay   | Victory without course mastery crests                          |
| Completionist replay      | All 24 or 16 crests                                            |
| Postgame replay           | Reload, continue, revisit and avoid duplicate rewards          |
| Browser regression        | Rendering, menus, recovery and production build                |
| Resource regression       | Course transitions, remounts and disposal                      |

Extend the existing local verification architecture with a proposed `npm run verify:m3` gate. It must include all previous milestone checks and retain commit-specific evidence.

GitHub Actions remains excluded.

## **Human campaign testing**

### **Campaign playability coverage**

**Keyboard and mouse**

Campaign

Recovery

Victory

Postgame

**Physical controller**

Campaign

Recovery

Victory

Postgame

**Physical iOS touch**

Campaign

Recovery

Victory

Postgame

**Physical Android touch**

Campaign

Recovery

Victory

Postgame

Proposed human acceptance coverage, not completed testing.

Record actual completion time, deaths, retries, route confusion, difficulty spikes, input problems, camera issues and progression interruptions.

The original GDD targets a first campaign completion of two to three hours and a completionist experience of three to five hours. These are design hypotheses to evaluate, not requirements to artificially lengthen gameplay to satisfy.

# **15. Performance requirements**

M3 inherits the device budgets ratified during M1 and M2.

| Metric                           | Provisional GDD target |
| -------------------------------- | ---------------------- |
| Desktop traversal p95 frame time | ≤20 ms                 |
| Mobile traversal p95 frame time  | ≤40 ms                 |
| Warm course transition p95       | ≤2 seconds             |
| Cold course transition p95       | ≤5 seconds             |
| Initial compressed transfer      | ≤3 MB                  |
| Per-course compressed assets     | ≤4 MB                  |
| Median checkpoint recovery       | Under 3 seconds        |

The larger campaign must not require loading all environments at startup. Assets should load according to course requirements, shared assets should be reused, and unused course resources must be released.

Run representative hardware measurements for every selected course. Reserve M4 for broader performance and compatibility refinement, but do not defer crash, memory leak, input responsiveness or progression-blocking defects.

# **16. M3 definition of done**

# **0 / 23**

M3 acceptance requirements

**Content architecture**

Selected campaign manifest frozen

Content schema and validator pass

Gate reachability mechanically proven

All original crest IDs preserved

**Persistence**

V2 migration verified

Legacy course access preserved

Save denial and recovery verified

Victory and completion persist

**Course production**

Ring Isles fully implemented and accepted

Ember Stair fully implemented and accepted

Selected optional courses completed or formally excluded

All selected assets are validated and licensed. Course specimens, material and asset changes, ART shots and lowest supported profile checks pass. The owner has reviewed and accepted each phase in the fully illustrated playable game, including the finale.

**Campaign**

Finale and restoration pass ART/FN-V01–03, including pending/durable, skip/reduced motion, credits and reload

All selected crests legally reachable

Minimum victory replay passes

Red-skipping and mastery-skipping paths pass

Completionist replay passes

Credits and postgame continuation verified

**Acceptance**

Human campaign completed on supported input modalities

All selected courses meet agreed performance requirements

Full native and browser regression gate passes

No outstanding P0/P1 defects

Content frozen for M4

Copy M3 acceptance checklistPlanning checklist only. Actual acceptance requires evidence tied to the final candidate commit.

# **17. Explicit exclusions**

M3 does not introduce multiplayer, cloud saves, account requirements, procedural generation, a physics-engine migration, an open-world streaming architecture, mandatory speedruns, new core movement mechanics (except the wall climb and ledge grab approved on December 19, 2026; see the [M3 plan’s dated note](superpowers/plans/2026-12-15-integrated-campaign-history.md#campaign-and-saves)), monetization or additional courses beyond the selected manifest.

Advanced accessibility customization, broad browser compatibility refinement, comprehensive quality settings and release packaging belong to M4 and M5.

## **18. M3 exit and M4 handoff**

| Milestone | Result                                          |
| --------- | ----------------------------------------------- |
| M2        | Production-quality first chapter                |
| **M3**    | **Complete playable campaign**                  |
| M4        | Feature-complete, optimized and accessible beta |
| M5        | Release candidate and version 1.0               |
| M6        | Bounded post-release improvements               |

At the end of M3, freeze the world layout, crest inventory, campaign gate graph, core mechanics and required assets. M4 may correct defects and improve accessibility, performance and usability, but should not reopen campaign scope.

**My recommendation is to treat M3 as a content-production pipeline, not another architectural development phase.** Ring Isles and Ember Stair should be completed first, using the accepted M2 standards. The full campaign adds Tideglass and Moonwood only after the 24-crest commitment is approved.

The course layouts, palettes, additional work-package boundaries, proposed local verification command and separate finale-course approach are planning recommendations, not approved implementation decisions. No repository changes, asset production or new testing were performed for this scope.
