# STARSTEP — M3: Campaign Content Complete

> [!note] Later decisions
> This note keeps the original proposal. The maintained version is [STARSTEP M3 Complete Campaign](../STARSTEP%20M3%20Complete%20Campaign.md). On December 16, 2026, the [16-crest campaign](../STARSTEP-GDD.md#65-scope-fallback) was selected for development and [production](../verification/priority-5-production.md); formal ratification is still due at M2 exit.

**M3 delivers a complete playable campaign:** a player can start with a fresh save, progress through the selected courses, restore Skykeep, view the credits, and return to finish optional objectives. M2 establishes the production standard; M3 applies it to every selected course, crest, gate, environment, animation, and required interaction.

This scope expands C1–C6 of the roadmap and the [STARSTEP Game Design Document (GDD)](https://github.com/henryperkins/starstep/blob/f402edb/docs/STARSTEP-GDD.md).

> [!important] Entry requirements
> Begin M3 only after M1 is formally accepted, [[STARSTEP — M2 Vertical Slice]] is approved, reference-device performance budgets are established, and **one campaign scope—16 or 24 crests—has been selected**. Both options deliver a complete game.

## Campaign scope at a glance

| Measure | Full campaign | Reduced campaign |
| --- | ---: | ---: |
| Ordinary courses | 5 | 3 |
| Playable areas, including Skykeep and the finale | 7 | 5 |
| Polished courses inherited from M2 | 1 | 1 |
| Existing courses requiring a production overhaul | 2 | 2 |
| Entirely new ordinary courses | 2 | 0 |
| Finales | 1 | 1 |
| New crests in M3 | 13 | 5 |
| Total crests | 24 | 16 |
| Red coins across ordinary courses | 40 | 24 |
| **Minimum crests for victory, including the finale crest** | **19** | **13** |

The new-crest counts assume M2 delivers the proposed **11-crest development build**. Both scopes retain Skykeep, Meadow Rise, Ring Isles, Ember Stair, and the Crown of Skykeep finale. Only the full campaign includes Tideglass Harbor and Moonwood Grove.

## C1 — Content architecture and progression

### Campaign progression

Each course introduces a technique in a safe setting, tests it, then combines it with skills the player already knows. The finale tests those skills without introducing a new movement mechanic.

| Area | Movement or design focus | Entry requirement | Crests |
| --- | --- | --- | ---: |
| Skykeep | Hub, training, restoration | Starting area | 3 |
| Meadow Rise | Movement fundamentals | Open from the start | 4 |
| Ring Isles | Precision and moving platforms | 3 crests + Meadow route crest | 4 |
| Ember Stair | Wall jumps and hazards | 6 crests + Ring route crest | 4 |
| Tideglass Harbor · full only | Momentum and platform timing | 10 crests + Ember route crest | 4 |
| Moonwood Grove · full only | Combined movement mastery | 14 crests + Tideglass route crest | 4 |
| Crown of Skykeep | Finale and restoration | Selected campaign’s crest threshold + every selected course route crest | 1 |

| Finale requirement | Full campaign | Reduced campaign |
| --- | ---: | ---: |
| Pre-finale crest threshold | 18 | 12 |
| Required route crests | All 5 | All 3 |
| Minimum victory after earning `crown-finale` | 19 | 13 |
| Completionist total | 24 | 16 |

### Content schema

Replace the current level catalog with a validated content system before integrating additional courses. The **campaign manifest** is the authoritative source for the selected content, objective totals, and progression rules.

| Component | Responsibility |
| --- | --- |
| Campaign manifest | Identify the selected 16- or 24-crest configuration and its version. |
| Course schema | Define geometry, objectives, gates, spawns, checkpoints, and returns. |
| Objective registry | Assign stable IDs, names, categories, and completion rules. |
| Progression service | Evaluate gate eligibility, unlocks, victory, and collection completion. |
| Content validator | Reject invalid definitions before runtime. |
| Asset manifest | Track models, textures, animations, audio, and provenance. |
| Replay catalog | Tie legal input sequences to specific content revisions. |

Every ordinary course has **exactly four objectives**. Skykeep and the finale use separate objective categories.

| Objective | Completion condition |
| --- | --- |
| Route | Complete the course’s required progression challenge. |
| Exploration | Discover a hidden or alternative path. |
| Collection | Collect all eight red coins. |
| Mastery | Complete an optional advanced movement route. |

The validator must reject duplicate crest IDs, unknown gate dependencies, missing assets, unsafe spawns, invalid return destinations, incorrect red-coin counts, and unreachable campaign states.

### Progression proofs

Verify **three victory paths and one completionist path** for the selected manifest. An abstract gate graph can prove that enough crests exist; legal gameplay replays must also prove that players can reach them.

| Path | Required proof |
| --- | --- |
| Minimum victory | Finish with exactly 19 crests in the full campaign or 13 in the reduced campaign. |
| No red objectives | Finish without earning any red-coin objective crest. |
| No course mastery | Finish without earning any course mastery crest. |
| Completionist | Acquire all 24 or 16 selected crests. |

The gate thresholds require some optional objectives, but **no individual red-coin or mastery challenge may be mandatory**. For example, the full campaign offers exactly 18 pre-finale crests without red objectives: 3 hub crests plus 3 non-red crests in each of 5 courses.

## C2 — Persistent campaign state

### Save V2 and migration

Migrate `starstep-save-v1` (known crest IDs and mute preference) to `starstep-save-v2` (crests, validated settings, legacy course access, and completion state). Retain a V1 backup.

| State | Persistence rule |
| --- | --- |
| Earned crests | Preserve valid, unique IDs. |
| Course access | Preserve previously earned legacy access. |
| Settings | Validate and persist supported preferences. |
| Campaign victory | Derive from valid acquisition of `crown-finale`. |
| Collection completion | Derive from possession of every selected crest ID. |
| Active position, health, and run coins | Do not persist across sessions. |
| Checkpoints | Reset on reopening. |
| V1 data | Retain a backup; a failed V2 write must not destroy it. |

### Compatibility and failure handling

- **Save precedence:** An existing valid V2 save takes precedence over V1. If M2 introduced a separate preferences record, define which settings take precedence when migrating it into V2.
- **Legacy access:** Preserve Ring Isles access earned at 1 crest and Ember Stair access earned at 3 crests under the old rules. Grandfathered access must **not** bypass finale prerequisites.
- **Version protection:** An older application version must not silently discard M3 progress.
- **Migration fixtures:** Test empty, partial, and completed alpha saves; duplicate and unknown IDs; malformed data; and unsupported versions.
- **Recovery fixtures:** Test denied writes, interrupted migration, and reopening an already-completed campaign.

**Acceptance:** Migration preserves valid progress and legacy access, survives write failure, protects future-version data, and correctly restores completed campaigns.

## C3 — Existing course production

### Ring Isles

**Required in both scopes.** Ring Isles moves the player from forgiving grounded traversal to aerial precision, long jumps, and moving-platform timing.

| Section | Design requirement |
| --- | --- |
| Entry island and first crossing | Introduce long jumps safely, followed by a forgiving gap with a readable landing. |
| Island chain | Increase precision demands gradually. |
| Moving-platform route | Make the platform’s timing predictable and its movement range visible. |
| Checkpoints | Place recovery points before difficult crossings. |
| Secret island | Offer an elevated exploration route. |
| Mastery branch | Link consecutive advanced jumps. |
| Red altar | Provide a safe central location with an accessible return. |
| Route completion | Place the **Last Isle** crest and return portal at the end of the route. |

**Production.** Use pale matte cloudstone tops, cool slate sides and restrained brass rims. Keep moving rims aligned with their platforms. Check landing contrast across the longest jump. Decorative wisps must stay distinct from solid ground. Use original environmental audio.

**Acceptance:** Verify all four crest acquisitions through legal play. Human players must complete the main route on keyboard/mouse, controller, and touch. Check airborne depth perception, safe recovery, and performance against the approved M2 budget.

### Ember Stair

**Required in both scopes.** Ember Stair teaches advanced vertical movement, hazard management, and alternating wall kicks. Set distances using accepted movement envelopes and human playtesting.

| Section | Design requirement |
| --- | --- |
| Introductory walls | Teach wall jumping in a safe setting. |
| Vertical ascent | Increase difficulty while keeping wall boundaries and hazards legible. |
| Lava sections | Provide reliable recovery. Distinguish lava from safe terrain through texture and luminance, not color alone. |
| Vault approach | Place a checkpoint before the vault and build a traversable route to the crest. |
| Optional branches | Reward lateral exploration and combinations of long jumps and wall kicks. |

**Production.** Build storybook forge masonry with matte basalt, pale safe treads and engraved wall chevrons. Give lava a stable painted or emissive pattern that reads without extra lights. Keep wall contacts legible in grayscale.

**Acceptance:** Verify acquisition of **The Vault** through actual traversal; reaching a target height is not sufficient. Verify all four legal crests, reliable wall jumps, safe recovery, and human completion on keyboard/mouse, controller, and touch.

## C4 — Tideglass Harbor

**Full campaign only.** Tideglass Harbor uses moving architecture to teach momentum, controlled braking, and coordinated platform timing. Its movement vocabulary is limited to existing mechanics: moving platforms, long jumps, dives, and slides.

| Section | Gameplay purpose |
| --- | --- |
| Arrival docks | Introduce platform timing safely. |
| Cargo lanes | Teach momentum and controlled braking. |
| Moving pier | Test predictable platform timing. |
| Harbor crossing | Connect docks with long jumps. |
| Bell platform | Offer optional vertical exploration. |
| Crane route | Test advanced moving-platform alignment. |
| Beacon | Mark main-route completion. |

**Production.** Reuse M2 timber and stone for docks, ropes and crane structures. Use opaque matte teal sea-glass with worn painted edges. Keep the water boundary clear without transmission or refraction.

**Water behavior:** Water is a clearly signaled fall-and-recovery hazard. Do not add swimming, buoyancy, or water physics.

**Acceptance:** Verify four legal crests, human main-route completion on each supported input method, safe timing windows, consistent recovery, and assets within the approved budget.

## C5 — Moonwood Grove

**Full campaign only.** The final ordinary course combines vertical exploration with techniques taught earlier in the campaign.

| Section | Gameplay purpose |
| --- | --- |
| Woodland arrival | Give players a low-risk space to reacquaint themselves with movement. |
| Branch ascent | Chain jumps between broad platforms. |
| Lantern crossing | Time moving-platform crossings. |
| Canopy walls | Use alternating wall kicks. |
| Hidden hollow | Reward optional exploration. |
| Elevated circuit | Combine advanced movement techniques. |
| Grove crown | Mark main-route completion. |

**Production:** Use deep evergreen foliage, painted amber lanterns, and cool lifted shadow. No violet-gray gloom and no light per lantern. Every mandatory landing must remain visible at the actual documented lowest supported rendering profile (not an assumed future quality setting).

**Acceptance:** Verify four legal crests, readable canopy traversal, and human completion on all supported input methods. The course must not depend on new enemy AI or movement mechanics.

## C6 — Finale, victory, and postgame

### Crown of Skykeep

The proposed finale is a **separate, bounded tower course accessed from Skykeep**. Keeping it separate from the persistent hub simplifies checkpoint ownership, resets, resource loading, and replay verification.

| Stage | Segment | Challenge or outcome |
| ---: | --- | --- |
| 1 | The Ascent | Chained jumps and vertical traversal |
| 2 | The Crossing | Precision jumps and moving platforms |
| 3 | The Crown | Alternating wall kicks and the final ascent |
| 4 | Skykeep Restored | Acquire `crown-finale`, return to the hub, and trigger final restoration |

Provide a safe checkpoint between challenge segments. The finale introduces no mandatory boss fight, combat system, or new movement mechanic.

### Restoration and victory

Use the manifest-driven pending/durable state table and proposed reduced-motion/skippable finale storyboard in [Art Production Contract v0.4](../preproduction/STARSTEP-Art-Production-Contract-v0.4.md) §6. Gate access remains gameplay-owned; never depict an unsaved finale as durable restoration. No new collision, per-object lights, or replay of completed credits.

Crests gradually restore Skykeep throughout the campaign. The final crest unlocks the last restoration sequence, using the art and lighting standards approved in M2.

1. Award **Skykeep Restored** and confirm that progression was durably saved.
2. Return the player safely to Skykeep.
3. Play a **skippable** final restoration sequence.
4. Let the player view credits or continue exploring.

**Postgame:** Keep unfinished objectives and normal course revisits available. Allow finale replays without duplicate rewards, acknowledge 100% collection separately from campaign victory, and never force credits or the victory sequence on reload.

**Acceptance:** Victory, restoration, credits, continued exploration, and persisted completion work without duplicate rewards or softlocks.

## Complete objective manifest

The proposed full manifest contains 24 crests. For the reduced campaign, omit **all eight Tideglass Harbor and Moonwood Grove entries**. Preserve all eight original alpha IDs unchanged.

| Area | Category | Objective | Stable ID |
| --- | --- | --- | --- |
| Skykeep | Hub | Over the Gate | `keep-roof` |
| Skykeep | Hub | The Courtyard Trail | `keep-courtyard` |
| Skykeep | Hub | Lookout Lesson | `keep-lookout` |
| Meadow Rise | Route | Top of the Rise | `meadow-summit` |
| Meadow Rise | Exploration | Behind the Hedge | `meadow-secret` |
| Meadow Rise | Collection | Meadow Reds | `meadow-reds` |
| Meadow Rise | Mastery | Timber Trail | `meadow-mastery` |
| Ring Isles | Route | Last Isle | `clouds-far` |
| Ring Isles | Exploration | Hidden Nimbus | `clouds-secret` |
| Ring Isles | Collection | Isle Reds | `clouds-reds` |
| Ring Isles | Mastery | Across the Wind | `clouds-mastery` |
| Ember Stair | Route | The Vault | `ember-vault` |
| Ember Stair | Exploration | Cinder Alcove | `ember-secret` |
| Ember Stair | Collection | Ember Reds | `ember-reds` |
| Ember Stair | Mastery | The Twin Chimneys | `ember-mastery` |
| Tideglass Harbor | Route | Harbor Beacon | `tideglass-main` |
| Tideglass Harbor | Exploration | The Sunken Bell | `tideglass-secret` |
| Tideglass Harbor | Collection | Harbor Reds | `tideglass-reds` |
| Tideglass Harbor | Mastery | Running the Tide | `tideglass-mastery` |
| Moonwood Grove | Route | Crown of the Grove | `moonwood-main` |
| Moonwood Grove | Exploration | Lantern Hollow | `moonwood-secret` |
| Moonwood Grove | Collection | Grove Reds | `moonwood-reds` |
| Moonwood Grove | Mastery | Canopy Circuit | `moonwood-mastery` |
| Crown of Skykeep | Finale | Skykeep Restored | `crown-finale` |

## Course production standard

**Art standard.** Follow the [v0.4 contract](../preproduction/STARSTEP-Art-Production-Contract-v0.4.md) §§5–7 and the [playable art review](../preproduction/stage7/owner-decisions.md#playable-art-acceptance). After M2 acceptance and the 16/24 scope decision, inherit the approved M2 treatment, Pip, asset checks and budgets. Each selected course needs frozen gameplay extents, a gameplay keyframe, a profiled material specimen, an explicit list of asset changes, licensed and certified assets, the course’s ART shots at the required profiles, legal replays and physical device checks. Include the actual lowest supported profile. Keep conditional courses on hold until selected. The six deferred Ring and Ember orders cover only part of their kits.

**Inherited art review.** The [approved v0.4.1 amendment](../preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md) requires a [separate playable record](../preproduction/stage7/phase-acceptance.json) for each selected course and for the finale. Include the accepted material, camera and controls, source-to-screen evidence, technical findings and an explicit visual verdict. A Skykeep verdict, an M2 waiver or a profiled specimen cannot close an M3 phase. The 16/24 decision and deferred orders stay open.

Each new or revised course follows the process established in M2. **Validate traversal before producing final course art.**

| Step | Required output |
| ---: | --- |
| 1. Course brief | Define player lessons, objectives, routes, and hazards. |
| 2. Graybox | Implement geometry, collision, checkpoints, and returns. |
| 3. Traversal proof | Record legal replays and validate progression. |
| 4. Visual production | Apply approved modular assets, lighting, and audio. |
| 5. Human playtest | Verify readability, difficulty, and controls on supported devices. |
| 6. Optimization | Measure performance and resource use. |
| 7. Content lock | Accept the course and retain its regression evidence. |

Reuse the M2 Pip rig, animation system, HUD components, materials, props, and audio library. Every course requires original or appropriately licensed assets, stable manifest IDs, validated collision proxies, and resource disposal that respects ownership of shared assets.

## Implementation work packages

| ID | Package | Deliverable |
| --- | --- | --- |
| M3-01 | Campaign scope lock | Approved manifest and progression rules |
| M3-02 | Content schema | Typed course and objective definitions |
| M3-03 | Validation | Catalog integrity and gate reachability checks |
| M3-04 | Save V2 | Migration, persistence, and completion state |
| M3-05 | Ring Isles graybox | Four proven crest routes |
| M3-06 | Ember Stair graybox | Four proven crest routes |
| M3-07 | Existing course production | Ring/Ember geometry-bound asset deltas, specimens, ART/RI-V01–05 and ART/EM-V01–05, import and device proof |
| M3-08 | Tideglass Harbor | 24-crest only: opaque painted sea-glass/timber kit, ART/TG-V01–04, validated imports and device proof |
| M3-09 | Moonwood Grove | 24-crest only: canopy and painted amber lantern kit, ART/MW-V01–04, lowest-supported-profile proof |
| M3-10 | Finale | Capstone traversal, checkpoints, and return |
| M3-11 | Victory and postgame | Manifest-driven restoration, ART/FN-V02–03, skippable/reduced-motion credits, continue and reload |
| M3-12 | Campaign integration | UI, journal, gates, and persistence |
| M3-13 | Campaign verification | Legal replays, human playtests, and performance evidence |
| M3-14 | Content freeze | Accepted campaign and M4 handoff |

**Dependency order:** Establish the shared content schema and gate graph first. Ring Isles and Ember Stair grayboxes can then proceed in parallel against the same contracts. Complete those courses using M2 standards before expanding production to the full-campaign courses. Do not build separate progression systems for individual courses.

## Campaign verification

### Automated evidence

| Suite | Required proof |
| --- | --- |
| M1 regression | Original eight crests and existing movement, input, and collision contracts still work. |
| M2 regression | All seven polished Skykeep and Meadow Rise objectives remain obtainable. |
| Content validation | The selected manifest is exact; IDs are unique and dependencies valid. |
| Save migration | V1 compatibility, V2 durability, and recovery pass. |
| Individual course replays | Every selected objective can be collected through legal input. |
| Minimum victory replay | The campaign finishes at exactly 19 or 13 crests. |
| Red-skipping replay | Victory is possible without red-objective crests. |
| Mastery-skipping replay | Victory is possible without course mastery crests. |
| Completionist replay | All 24 or 16 crests can be acquired. |
| Postgame replay | Reload, continuation, revisits, and duplicate-reward prevention work. |
| Browser regression | Rendering, menus, recovery, and the production build pass. |
| Resource regression | Course transitions, remounts, and disposal behave correctly. |

**Proposed local gate:** `npm run verify:m3` should include all prior milestone checks and retain evidence tied to the candidate commit. GitHub Actions remains excluded.

### Human campaign testing

| Input or device | Required coverage |
| --- | --- |
| Keyboard and mouse | Campaign, recovery, victory, postgame |
| Physical controller | Campaign, recovery, victory, postgame |
| Physical iOS touch device | Campaign, recovery, victory, postgame |
| Physical Android touch device | Campaign, recovery, victory, postgame |

Record completion time, deaths, retries, route confusion, difficulty spikes, input problems, camera issues, and progression interruptions. This is **planned coverage**, not completed testing.

The GDD proposes **2–3 hours for first victory** and **3–5 hours for completionist play**. Evaluate those estimates against observed play; do not lengthen the campaign merely to hit a time target.

### Performance requirements

M3 inherits the reference-device budgets ratified during M1 and M2. The figures below are provisional GDD targets.

| Metric | Provisional target |
| --- | ---: |
| Desktop traversal frame time, p95 | ≤ 20 ms |
| Mobile traversal frame time, p95 | ≤ 40 ms |
| Warm course transition, p95 | ≤ 2 s |
| Cold course transition, p95 | ≤ 5 s |
| Initial compressed transfer | ≤ 3 MB |
| Per-course compressed assets | ≤ 4 MB |
| Median checkpoint recovery | < 3 s |

Measure **every selected course** on representative hardware. Load assets by course rather than loading the entire campaign at startup. Reuse shared assets and release resources no longer needed after a transition.

Broader optimization and compatibility work can continue in M4. Do not defer crashes, memory leaks, input responsiveness defects, or progression blockers.

## M3 definition of done

**Planning status: 0 / 23 accepted.** Each checked item requires evidence tied to the final candidate commit.

### Content architecture

- [ ] Selected campaign manifest is frozen.
- [ ] Content schema and validator pass.
- [ ] Gate reachability is mechanically proven.
- [ ] All original crest IDs are preserved.

### Persistence

- [ ] V2 migration is verified.
- [ ] Legacy course access is preserved.
- [ ] Save denial and recovery are verified.
- [ ] Campaign victory and collection completion persist.

### Course production

- [ ] Ring Isles is fully implemented and accepted.
- [ ] Ember Stair is fully implemented and accepted.
- [ ] Tideglass Harbor and Moonwood Grove are complete or formally excluded by scope.
- [ ] All selected assets are validated and licensed. Course specimens, material and asset changes, ART shots and lowest supported profile checks pass. The owner has reviewed and accepted each phase in the fully illustrated playable game, including the finale.

### Campaign

- [ ] Finale and restoration pass ART/FN-V01–03, including pending/durable, skip/reduced motion, credits and reload.
- [ ] All selected crests are legally reachable.
- [ ] Minimum-victory replay passes.
- [ ] Red-skipping and mastery-skipping replays both pass.
- [ ] Completionist replay passes.
- [ ] Credits and postgame continuation are verified.

### Acceptance

- [ ] Human players have completed the campaign on all supported input methods.
- [ ] All selected courses meet agreed performance requirements.
- [ ] Full native and browser regression checks pass.
- [ ] No P0 or P1 defects remain open.
- [ ] Campaign content is frozen for M4.

## Scope exclusions

| Area | Outside M3 |
| --- | --- |
| Online services and business model | Multiplayer, cloud saves, account requirements, monetization |
| World and mechanics | Procedural generation, additional courses beyond the selected manifest, mandatory speedruns, new core movement mechanics |
| Architecture | Physics-engine migration, open-world streaming |
| Later milestones | Advanced accessibility customization, broad browser compatibility refinement, comprehensive quality settings, release packaging |

## M3 exit and M4 handoff

| Milestone | Outcome |
| --- | --- |
| M2 | Production-quality first chapter |
| **M3** | **Complete playable campaign** |
| M4 | Feature-complete, optimized, accessible beta |
| M5 | Release candidate and version 1.0 |
| M6 | Bounded post-release improvements |

At M3 exit, freeze the **world layout, crest inventory, gate graph, core mechanics, and required assets**. M4 may correct defects and improve accessibility, performance, and usability without reopening campaign scope.

**Status:** This is a production plan, not an implementation or acceptance report. The course layouts, palettes, work-package boundaries, local verification command, and separate finale course are proposals. No repository changes, asset production, or new testing were performed for this scope.
