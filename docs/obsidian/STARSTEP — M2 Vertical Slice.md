# STARSTEP — M2 Vertical Slice

> [!note] Later decisions
> This note keeps the original proposal. The maintained version is [STARSTEP — M2 Vertical Slice](../STARSTEP%20%E2%80%94%20M2%20Vertical%20Slice.md). On December 20, 2026, Toon A was [selected and D8 took effect](../preproduction/stage7/owner-decisions.md#priority-5-material-and-meadow-reference), and the four standalone phone material trials were [waived](../preproduction/stage7/owner-decisions.md#priority-4-and-subsequent-development).

**M2 should deliver a production-quality first chapter: Skykeep and Meadow Rise.** A first-time player should be able to find Meadow Rise, complete a route, earn a crest, and return to a visibly restored Skykeep without a manual or coaching. Experienced players should find optional routes that reward mastery of the existing movement system.

The milestone expands B1–B3 of the roadmap and the corresponding sections of the [Game Design Document (GDD)](https://github.com/henryperkins/starstep/blob/f402edb/docs/STARSTEP-GDD.md). Its purpose is to establish the course design, art, audio, interface, asset pipeline, and performance standards that later courses will reuse.

> [!important] Entry condition
> **Scope planning can proceed, but M2 implementation and asset integration must wait for formal M1 acceptance.** At the recorded alpha revision, `f402edb`, physical-device and rendered acceptance were still outstanding.

| Slice measure | Proposed M2 scope |
| --- | --- |
| Polished areas | 2 — Skykeep and Meadow Rise |
| Slice crests | 7 — 4 existing and 3 new |
| First session | 10–20 minutes, subject to playtesting |
| Supported inputs | Keyboard/mouse, physical controller, and mobile touch |
| Exit decision | Select a 16- or 24-crest campaign using evidence from the slice |

## B1 — World design and gameplay

### Skykeep: hub and training grounds

Skykeep should orient new players, give them a safe place to practice, and show how their progress changes the world. The layout below describes **design intent**, not surveyed level geometry.

| Area | Required experience |
| --- | --- |
| Arrival | Players can move immediately, identify landmarks, and see where to go. |
| Courtyard | A safe exploration loop uses collectibles to draw players through the space. |
| Movement playground | Geometry teaches jumps, chain jumps, long jumps, backflips, and introductory wall kicks. |
| Gate plaza | Course entrances are recognizable and unlock requirements are readable. |
| Roof route | The existing traversal route is refined without losing its identity. |
| Lookout | An elevated challenge provides safe movement practice. |
| Restoration | The environment visibly changes as players collect crests. |
| Return point | Players arrive at a consistent location after leaving a course. |

**Onboarding:** Teach through geometry, landmarks, collectible placement, and short contextual prompts rather than intrusive tutorial panels.

| Skykeep crest | ID | Scope |
| --- | --- | --- |
| Over the Gate | `keep-roof` | Existing roof route; refine traversal |
| The Courtyard Trail | `keep-courtyard` | New exploration objective |
| Lookout Lesson | `keep-lookout` | New movement lesson |

**Acceptance:** A new player can find Meadow Rise, understand why other gates are locked, and recognize a meaningful change to Skykeep after returning with a crest.

### Meadow Rise: first complete course

Meadow Rise is the reference for future courses. Its main route should teach the controls and provide readable recovery points. Three optional objectives add exploration, collection, and movement mastery.

| Section | Purpose |
| --- | --- |
| Arrival meadow | Provide safe space to move and orient the camera. |
| First terraces | Teach basic jumps with visible landings. |
| Stepped ascent | Introduce chain jumps. |
| Checkpoint | Establish a recovery point before more demanding traversal. |
| Summit | Mark completion of the main route. |
| Hedge path | Reward optional exploration. |
| Elevated timber trail | Test movement mastery. |
| Red-coin loop | Connect eight collectibles to an accessible altar. |
| Return portal | Provide a safe, deliberate return to Skykeep. |

| Meadow Rise crest | ID | Route type | Scope |
| --- | --- | --- | --- |
| Top of the Rise | `meadow-summit` | Main route | Existing |
| Behind the Hedge | `meadow-secret` | Exploration | Existing |
| Meadow Reds | `meadow-reds` | Collection | Existing |
| Timber Trail | `meadow-mastery` | Movement mastery | New |

Timber Trail should reward skill without a mandatory timer or a new movement mechanic. Establish and test exact route geometry during grayboxing.

#### Geometry standards

Use verified M1 movement measurements to size obstacles. The percentages below are **GDD starting points for playtesting**, not proof that a route is playable.

| Obstacle type | Initial design constraint |
| --- | --- |
| Introductory, mandatory | Use approximately 70% or less of the reliably repeatable movement envelope. |
| More demanding, mandatory | Stay within 85% of that envelope initially. |
| Optional mastery | May approach measured limits if retries are safe. |

Every mandatory landing must be visible, understandable, and reachable with each supported input method.

### Course lifecycle

| Event | Required behavior |
| --- | --- |
| Course entry | Provide a clear arrival point, restore health, and reset run state. |
| Checkpoint activation | Show that the checkpoint is active and establish a safe recovery position. |
| Damage | Give readable feedback and temporary invulnerability. |
| Fall recovery | Return the player to the checkpoint quickly. |
| Death | Restore health without halving collected coins. |
| Red-coin recovery | Preserve collected red coins through checkpoint recovery. |
| Crest acquisition | Persist the crest immediately and show a readable celebration. |
| Route completion | Offer a choice: continue exploring or return to Skykeep. |
| Return portal | Require a contextual interaction at a physical portal. |
| Restart | Ask for confirmation before discarding current-run progress. |
| Hub restoration | Derive visible restoration from acquired crests. |

### Progression inventory

| Area | Existing crests | New in M2 | Total | M2 role |
| --- | ---: | ---: | ---: | --- |
| Skykeep | 1 | 2 | 3 | Polished hub |
| Meadow Rise | 3 | 1 | 4 | Polished course |
| Ring Isles | 2 | 0 | 2 | Playable regression area |
| Ember Stair | 2 | 0 | 2 | Playable regression area |
| **Total** | **8** | **3** | **11** | **7 crests in the polished slice** |

Preserve the **0 / 1 / 3 gate thresholds** and test how each new crest contributes to unlocks. Ring Isles and Ember Stair must remain playable, but neither is a visual production target. Final campaign gate-graph implementation belongs to M3.

## B2 — Art, animation, and audio

**Art standard.** Follow the [v0.4 contract](../preproduction/STARSTEP-Art-Production-Contract-v0.4.md) and [current art direction](../preproduction/Stage7-Art-Direction.md). Use the [accepted Pip model and sheets 1–2](../preproduction/specimens/pip-craft/README.md#accepted-reference-files) for silhouette, costume and expression. The [palette](../preproduction/pip-v0.3/data/pip-palette.json), proportions, rig targets and [18-clip schedule](../preproduction/pip-v0.3/data/pip-animation-contract.csv) govern production. The static reference and the procedural fallback cannot certify the production hero.

**Approved ART-02 sequence · Both gates open.** The [v0.4.1 amendment](../preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) requires both material qualification (ART-02A) and owner acceptance of the illustrated Skykeep opening in play (ART-02B). Toon A was [selected on December 20, 2026](../preproduction/stage7/owner-decisions.md#priority-5-material-and-meadow-reference), and the four standalone phone material trials were waived. Keep the [December 13 Skykeep verdict](../verification/art-02-reconciliation.md#decision-evidence) specific to its build. Qualify camera and controls separately, then repeat affected views on the accepted configuration. Keep ART-05 authorization, M2-06 hero certification, the playable verdict for each of M2-06 through M2-09, Stage 8 and final M2 acceptance separate. [Phase ledger](../preproduction/stage7/phase-acceptance.json)

### Art direction

The GDD calls for a handcrafted storybook-miniature look: rounded landforms, painted surfaces, warm materials, and recognizable silhouettes.

| Area | Environment mood |
| --- | --- |
| Skykeep | Parchment limestone, warm brass, grassy courtyards, blue skies |
| Meadow Rise | Leaf greens, honey-colored timber, soft cream, natural textures |

These are environment mood words. Pip's costume is the approved palette in the art contract. Rendered course color still needs the material specimen and a visual check. **Traversal readability takes priority:** players must be able to distinguish decoration from collision surfaces, collectibles, and safe landings.

### Pip: production character

Retain Pip’s cap, scarf, and adventurous silhouette while establishing a reusable character-production standard.

| Deliverable | Requirement |
| --- | --- |
| Character reference sheet | Approved proportions, silhouette, materials, and expressions |
| Production model | Original, optimized 3D mesh |
| Skeleton | Reusable animation rig |
| Materials | Consistent handcrafted finish |
| Scale and pivot | Alignment with the existing simulation body and feet |
| Runtime integration | Animation driven by authoritative simulation state |
| Fallback | Procedural representation for failure recovery only; fallback does not satisfy production hero acceptance |

| Animation group | Required coverage |
| --- | --- |
| Locomotion | Idle, walk, run |
| Jumping | Takeoff, fall, land |
| Chained jumps | Double and triple jumps |
| Long jump | Extended forward motion |
| Backflip | Rotation and recovery |
| Wall kick | Contact and departure |
| Dive and slide | Momentum and recovery |
| Pound | Descent and impact |
| Character feedback | Bonk, hurt, recovery, celebration |

**Simulation owns movement and collision.** Animation represents the resulting state; it must never determine Pip’s trajectory or collision behavior.

### Modular environment kits

Use the [approved inventory](../preproduction/stage7/README.md) for scope. The 57 M2 decisions cover 50 active orders, six deferrals and one removal. The five additional bindings reuse existing systems. Fit each piece to the signed Stage 6 supports and markers.

| Kit | Required assets |
| --- | --- |
| Shared terrain | Ground sections, clear support edges and platform faces |
| Skykeep architecture | Walls, sealed destination arches, towers, stairs, roofs and crates |
| Skykeep landmarks | Walkable square K03 with inset spring, beacon and save-state seals |
| Meadow terrain | Grass crowns, soil banks and a distinct M06 sand shelf |
| Meadow structures | Timber decks with inset paint, supports and the 0.58-unit M00 post |
| Vegetation | Trees, hedges and shrubs. Omit both trees west of M05 and check the M03 trunk in place. |
| Collectibles | Compass crests, stamped gold coins and distinct red pickups |
| Enemies | Refined existing enemy archetype with readable movement |
| Effects | Landing dust, pickup effects, manifest-driven seal/beacon state accents (no per-object lights), restrained motion feedback |

Set model counts, material allocations, and texture resolutions **after integrating and profiling the first approved assets**. The goal is a repeatable process, not an arbitrary asset count.

### Asset pipeline and runtime

**Production path.** Concept → [Blender 5.3](../preproduction/art-toolchain.md) → GLB → profiling → Three.js integration → validation.

Follow the [ART-02 review order](../preproduction/stage7/owner-decisions.md#art-02-amendment-approval). Compare toon A and matte B on the same four subjects on the reference desktop and phone in both orientations. Toon A was [selected on December 20, 2026](../preproduction/stage7/owner-decisions.md#priority-5-material-and-meadow-reference), and the [four standalone phone trials were waived](../preproduction/stage7/owner-decisions.md#priority-4-and-subsequent-development). At hero import, verify the fixed unweighted root, 26 deform targets, skin weights and all 18 usable clips without root motion.

[Meadow D8](../preproduction/stage7/owner-decisions.md#priority-5-material-and-meadow-reference) took effect on December 20, 2026 with the exact R2 reference. A different file or treatment needs a new owner decision. MR-KF01 is staging only.

| Pipeline concern | Required capability |
| --- | --- |
| Asset identity | Stable IDs, validated manifests, license tracking |
| Export conventions | Normalized transforms, collision-proxy metadata, animation clip conventions |
| Runtime behavior | Measured compression and resource disposal |

Retain imperative Three.js rendering, the TypeScript simulation, and the React UI. M2 does not require an engine migration.

### Audio direction

Deliver a shared sound library and representative audio for Skykeep and Meadow Rise:

- **Movement:** Distinct movement cues and landing impacts.
- **Player state:** Damage and recovery feedback.
- **Rewards:** Collectible sounds and hub restoration feedback.
- **Music:** An original or appropriately licensed musical identity.

A full campaign soundtrack is outside the slice.

## B3 — Interface, onboarding, and accessibility

### Interface scope

Keep persistent HUD elements at the edges so the center of the screen and intended landing areas stay clear.

| Surface | M2 deliverable |
| --- | --- |
| Title | Thematic Start/Continue screen with access to controls and settings |
| Loading | Clear progress indication and recoverable errors |
| HUD | Health, crests, relevant coins, concise contextual information |
| Gate prompt | Device-aware interaction prompt and explicit unlock conditions |
| Pause | Resume, restart, return, controls, journal, settings |
| Course journal | Objective categories, earned crests, exploration hints |
| Crest celebration | Short, skippable reward sequence |
| Course success | Choice to continue exploring or return |
| Save feedback | Persistent, actionable warnings with a retry option |
| Settings | Volume, reduced motion/shake, camera sensitivity |
| Mobile controls | Responsive action buttons positioned within safe areas |

### Accessibility acceptance

- Preserve native keyboard and controller menu navigation, with visible focus.
- Provide meaningful screen-reader status announcements.
- Make collectibles distinguishable without relying on color alone.
- Provide visual equivalents for important audio cues.
- Aim for touch targets of at least **44 CSS pixels**.
- Keep the persistent desktop HUD to approximately **20% of the viewport or less**, excluding transient overlays.

Advanced remapping, controller dead-zone configuration, touch handedness, and comprehensive quality settings remain M4/D1 work.

### Persistence and rollback

**Dependency:** B3 requires persistent settings, but C2 schedules the V2 campaign save migration for M3.

**Proposed resolution:** Keep crest progression in V1 and store settings in a separately versioned preferences record. M2 must recognize the new crest IDs without erasing existing progress.

Define a backup and rollback procedure before release of the candidate. An older build may not recognize the new IDs and could discard newly earned crests the next time it saves.

## Implementation plan

The following work packages are proposed as independently reviewable units.

| ID | Work package | Primary deliverable |
| --- | --- | --- |
| M2-01 | Experience specification | Approved slice layout, objectives, art direction, and acceptance criteria |
| M2-02 | Course lifecycle | Return portals, success choices, recovery, and run-state contracts |
| M2-03 | Skykeep graybox | Practice playground and three legal crest routes |
| M2-04 | Meadow Rise graybox | Four legal crest routes and first-course onboarding |
| M2-05 | Asset production foundation | ART-02A four-proxy trial and material decision, ART-02B playable Skykeep qualification, manifest/loader and independent validator readiness |
| M2-06 | Pip production | Canonical single-model reference, production hero import/rig/18 usable clips and ART/PIP-V01–07 |
| M2-07 | Skykeep visual production | Accepted geometry-bound Skykeep kit, ART/SK-V01–07 including V07a/b, state-safe restoration |
| M2-08 | Meadow Rise visual production | D8-approved rest-camera reference, Meadow kit and ART/MR-V01–08 on frozen extents |
| M2-09 | Audio and effects | Shared licensed feedback/audio library, motion/audio-off checks and restoration state contract |
| M2-10 | Interface production | HUD, menus, journal, settings, and celebrations |
| M2-11 | Integration and optimization | Performance, accessibility, and regression evidence |
| M2-12 | Playtest and scope decision | Accepted slice and frozen campaign direction |

**Production dependency.** Obtain separate owner authorization for production authoring and integration. Keep assignments and release pending. Final Meadow production also requires D8.

## Performance and playtest acceptance

### Provisional performance budgets

| Metric | GDD target |
| --- | ---: |
| First interactive title, p75 | ≤ 3 s |
| First playable hub, p75 | ≤ 5 s |
| Desktop traversal frame time, p95 | ≤ 20 ms |
| Mobile traversal frame time, p95 | ≤ 40 ms |
| Warm transition, p95 | ≤ 2 s |
| Cold transition, p95 | ≤ 5 s |
| Initial compressed transfer | ≤ 3 MB |
| Per-course compressed assets | ≤ 4 MB |
| Median checkpoint recovery | < 3 s |

Ratify these budgets against the M1 hardware baseline. Software WebGL measurements are not a substitute for reference-device performance.

### First-time player study

Recruit **at least 15 new players**, with a minimum of five per input method. Observe without coaching. Target first movement within **30 seconds** and first route completion within **15 minutes**.

| Input method | Minimum participants | Target route completions |
| --- | ---: | ---: |
| Keyboard and mouse | 5 | 4 of 5 |
| Physical controller | 5 | 4 of 5 |
| Mobile touch | 5 | 4 of 5 |

The proposed **80% threshold applies separately to each input method**. It is a formative design target, not an observed result or a population estimate.

Record time to first movement, gate discovery, successful jumps, failures, recovery, camera complaints, and route completion. On return to Skykeep, check whether players recognize that earning a crest changed the hub.

## Definition of done

**Planning checklist: 0 / 20 accepted.** Acceptance requires repository evidence tied to an exact candidate SHA.

### Gameplay

- [ ] All seven Skykeep and Meadow Rise crests are reachable through legal play.
- [ ] All eight original alpha crests remain reachable.
- [ ] Course entry, checkpoints, recovery, and return are verified.
- [ ] First-time onboarding and visible hub restoration are complete.

### Art and audio

- [ ] Require separate owner decisions on ART-02A and ART-02B, plus [visual acceptance of the fully illustrated playable build](../preproduction/stage7/owner-decisions.md#playable-art-acceptance). All 22 art-shot groups, including ART/SK-V07a and ART/SK-V07b, pass in the game.
- [ ] Canonical Pip passes production import, 27-transform/26-deform-target rig, weights, all 18 usable clips/no root motion, in-engine contact and fallback regression; fallback alone does not pass.
- [ ] D8 and Stage 6 geometry freeze are approved; all 57 M2 order IDs have accepted dispositions and required kits are integrated without collision changes.
- [ ] All required production assets pass import validation, measured transfer/lifecycle evidence and manifest/license/provenance checks.
- [ ] Movement, reward, and recovery feedback are complete.

### Interface

- [ ] Title screen, HUD, pause menu, and course journal are complete.
- [ ] Crest celebration and post-completion return choices are complete.
- [ ] Basic settings persist.
- [ ] Keyboard, controller, and mobile interfaces are accepted.

### Verification

- [ ] Native regression and legal replay suites pass.
- [ ] Reference-device performance budgets are met or explicitly revised.
- [ ] The first-time player study is complete.
- [ ] No P0 or P1 defects remain open.

### Campaign decision

- [ ] Either the 16-crest or the 24-crest campaign is approved.
- [ ] The objective manifest and gate plan are frozen.
- [ ] A verified vertical-slice recovery point is retained.

## Exit decision: campaign scope

Use measured asset-production effort, device performance, player feedback, and the effort required to build another polished course to choose **one** campaign scope.

| Campaign option | Hub crests | Course crests | Finale crest | Total | Minimum for completion |
| --- | ---: | --- | ---: | ---: | ---: |
| Full campaign | 3 | 5 courses × 4 | 1 | 24 | 19 |
| Reduced campaign | 3 | 3 courses × 4 | 1 | 16 | 13 |

## Scope exclusions

| Area | Outside M2 |
| --- | --- |
| Course production | Tideglass Harbor, Moonwood Grove, the finale, and full redesigns of Ring Isles or Ember Stair |
| Gameplay and services | New core movement mechanics, multiplayer, cloud saves |
| Architecture and tooling | V2 campaign save migration, renderer rewrite, GitHub Actions |
| Release | Commercial launch |

**Recommended strategy:** Build Skykeep and Meadow Rise as permanent first-chapter content, not disposable demonstration levels. M3 should be able to reuse the validated course design process, character rig, environment kits, interface system, asset pipeline, and quality baseline.

**Status:** This is proposed scope, not approved implementation. The work-package boundaries, conceptual layouts, palettes, and separate preferences record are recommendations. This planning pass initiated no repository changes or asset production.
