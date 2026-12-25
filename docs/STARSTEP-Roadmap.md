# STARSTEP — Game development implementation plan

**Date:** 2026-12-10  
**Goal:** Ship a complete, reliable single-player 3D browser platformer, starting with a verified eight-crest alpha and progressing through a polished vertical slice, complete campaign, beta and release.  
**Architecture:** Preserve the current imperative Three.js renderer, custom fixed-step character simulation, React overlay and typed levels. Extract ownership boundaries incrementally around verified behavior; add authored assets and campaign content only after proving the core.  
**Tech stack:** TypeScript, Three.js, React, Zustand, TanStack Start/Vite, Node test, Playwright, GLB/glTF, local browser storage.  
**Spec:** [STARSTEP-GDD.md](STARSTEP-GDD.md). Approved art direction: [Art Production Contract v0.4](preproduction/STARSTEP-Art-Production-Contract-v0.4.md).  
**Baseline:** [`6df91e7`](https://github.com/henryperkins/starstep/commit/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab), current `main` at review time.  
**Status:** Proposed backlog. ART-01–ART-06 are approved art direction. This file does not authorize implementation, issue creation, deployment, or release. The GDD, this roadmap, and the art contract should be read together.

> Execution handoff: implement one reviewable work package at a time with regression-first testing. Use subagent-driven development or native execution with independent review, according to the execution environment. For each package, establish a failing reproduction where applicable, implement the smallest change, run focused and full relevant tests, record results and review before merging. Do not treat a proposed checklist item as an accomplished task.

## 1. Baseline and prioritization

Latest commit already implements ordered button streams, close-wall camera clipping after shake, wall latch, device-specific door glyphs, and expanded phase tests. Previous fixes include pause invariance, invalid crest filtering, reset fields, touch capture cleanup, analog air steering, and entrance positioning. Verify them; do not open duplicate implementation work. Current catalog is four areas, eight crests, 53 coins, eight enemies. Current gameplay suite contains 12 test callbacks across two files. Adapted headless checks exercised those callbacks across runs; harness mistakes were corrected for the affected tests, not a clean end-to-end `npm test` run. One additional isolated check reproduced a false logical release/repress when a touch tap occurs while the keyboard jump remains held. Full build, current native test runner, GPU performance, device/browser screenshots and legal completion of all eight crests remain unverified. GitHub Actions evidence is limited to an earlier Dependabot startup failure.

**P0** = launch-stopping or durable progress loss/softlock. **P1** = gameplay correctness, mandatory journey or verification gate. **P2** = release quality, maintainability, optional content. **P3** = stretch or post-release. Work packages have dependencies; priority is not a license to skip a dependency. The milestone names are sequential decision gates, not calendar deadlines. No credible staffing/asset effort estimate is available from source alone. Estimate each package after M0; do not equate AI-generated code volume with delivery time.

## 2. Milestones and dependency graph

| Milestone | Deliverable | Gate to next stage |
|---|---|---|
| M0 — Reproducible baseline | Runnable, pinned checkout, actual full test/build outputs, browser smoke, instrumentation and issue list | Repeatable clean run; failures classified and reproduction evidence attached |
| M1 — Verified core alpha | Original eight crests reachable, controls/camera/recovery reliable, saves durable | All 8 legal replays; human traversal on desktop/controller/touch; no P0/P1 core defects |
| M2 — Vertical slice | Polished Skykeep and Meadow Rise, art/audio/UI/content pipeline | First-time user and device acceptance; select 24- or 16-crest scope |
| M3 — Campaign content complete | All selected course routes, objectives and finale implemented; save migration and gate rules | Chosen manifest reachable and replay-proven; all art/audio assets licensed and validated |
| M4 — Feature-complete beta | Settings, accessibility, UI, performance, error handling, content lock | Browser/device matrix, p95 budgets, soak, no known P0/P1; no new scope |
| M5 — Release candidate / 1.0 | Signed-off evidence, versioned artifact, release/rollback runbook | Exact candidate build passes release checklist; approve deployment separately |
| M6 — Post-release | Feedback-driven fixes and bounded improvements | Reproducible issues, versioned migrations and regression tests |

Default dependency graph: **M0 → M1 → M2 → scope decision → M3 → M4 → M5 → M6.** Design/art concept work and replay/diagnostics may proceed in parallel after M0, but campaign expansion normally waits for M2 acceptance. Do not implement a finale for an undecided manifest. A content-complete beta means no new mechanics or courses unless a blocking defect requires redesign.

The [December 16 O07 override](superpowers/plans/2026-12-15-m2-and-16-crest-m3.md#m3-development-o07-gate-overridden) allows D11–D18 development and local verification on the 16-crest study-Pip campaign before M2 exit. It does not waive formal scope ratification, production, device, or owner acceptance gates.

### Global constraints

- Keep fixed 60 Hz gameplay and current physics initially; no engine migration without a measured, approved spike.
- All mandatory routes support desktop keyboard/mouse, standard controller and mobile touch; orientation and assist settings do not lock progress.
- Preserve all eight existing crest IDs; all durable changes survive reload; v1 data is retained through migration.
- No login, paid mechanics, multiplayer, mandatory timers, external game services, or unlicensed assets required for release.
- Browser UI is DOM, rendering is Three.js, authoritative state is simulation. No renderer object in save or deterministic replay.
- No privileged position/crest injection in legal progression acceptance. Fixtures allowed in focused unit tests only.
- Proposed final manifest 24 crests, or approved fallback 16; both require finale route and credits. No inaccessible placeholder gates.
- No claims of implementation, test success, FPS, deployment or completion without corresponding evidence.

### Review focus (highest-risk failure modes)

1. Simultaneous keyboard, touch and pad holds/release; focus moves to menus or tab hides mid-jump → A1/A2.
2. Moving support, walls, corners, camera target already inside a collider; rapid transition or death during celebration → A3/A4.
3. Storage disabled, corrupted/unknown-version save, existing gate access, failure during migration → A5/C2.
4. Legal run becomes impossible because a red coin is on a one-way route, a checkpoint spawns inside terrain, or the gate count has no feasible path → A6/B1/C1/C3–C6.
5. GPU context loss, remount or long mobile session after repeated course loads; device-specific UI obstruction → A7/B3/D1/D2/D3.

## 3. M0 — Establish executable baseline (start here)

### Z1 · P1 — Reproduce the actual project and record provenance

**Files:** `package.json`, `package-lock.json`, `vite.config.ts`, `scripts/with-app-env.mjs`, `scripts/browser-smoke.mjs`; proposed `docs/verification/baseline.md` and ignored output directory `artifacts/game-qa/`.

- [ ] Acquire a runnable checkout of exact `main` SHA using authorized GitHub access; record OS, Node/npm versions, available browser versions, GPU and deployment/preview configuration. Do not invent build credentials. Confirm the lockfile matches.
- [ ] Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`; retain exit codes/logs. Build invokes database migration; use a safe isolated development database/env, never production credentials. Identify any inherited scaffold prerequisites instead of bypassing checks silently.
- [ ] Start `npm run dev` (current port 8080), run browser smoke per script usage. Add a minimal manual/Playwright interaction confirming title → start → movement → pause → resume. Capture desktop 1280×800 and mobile portrait 390×844 plus landscape screenshots and page errors.
- [ ] Document pass/fail/unavailable separately. If blocked by checkout or environment, stop claiming runtime readiness; resolve access/setup first.

**Acceptance:** same baseline commands reproducible from clean checkout; logs identify the exact commit. If an existing test fails, preserve failure and classify it before changing source. No production changes.

### Z2 · P1 — Establish gameplay diagnostics and CI

**Depends:** Z1. **Files:** `src/game/game.ts`, `src/game/input.ts`, new `src/game/diagnostics.ts`, `scripts/game-test-register.mjs`, `package.json`, proposed `tests/game/`, `.github/workflows/game-ci.yml` (or approved CI equivalent).

- [ ] Add test-only, read-only snapshot interface: mode, course, tick, pose, velocity, grounded, action, health, red/coin count, known crest IDs, checkpoint and collision IDs. Existing `window.__controlsTest` is a useful starting point, but mutation methods must not be present in production or used for legal acceptance. Add optional debug metrics only under explicit dev/test configuration.
- [ ] Implement a replay runner with versioned `{manifestVersion, startSave, seed?, tickInputs, expected}` format. Begin with an existing deterministic phase test. Test same input sequence twice from same initial state; final deterministic fields identical. Use read-only traces and explicit end assertions.
- [ ] Add CI command for unit/game tests and browser correctness. Upload logs/screenshots/replay artifacts. Pin compatible Node/browser versions. Do not represent software rendering timing as real device performance.
- [ ] Capture baseline frame-time distribution, resource counts, scene draw calls/triangles, first load, transition and memory under 20 transitions. Record actual hardware and browser; ratify or revise GDD §11 budgets with evidence.

**Acceptance:** failed movement or save test blocks the verification gate; CI reports run SHA; diagnostics absent or inert in production; device baseline clearly distinguished from CI.

## 4. M1 — Complete the verified eight-crest alpha

### A1 · P1 — Finish aggregate input semantics

**Depends:** Z2. **Files:** `src/game/input.ts`, [phase 1 tests](../src/game/tests/simulation/phase1.test.ts), [input tests](../src/game/tests/controls/input.test.ts), `src/game/game.ts` as needed.

**Consumes/produces:** preserve existing `Actions` during migration; introduce the logical `Transition`/`TickInput` contract from GDD §9 as needed. Map physical bindings to per-source hold states; derive logical transitions only when OR of holds changes. Preserve keyboard/touch event order within observed event stream and poll pad once per frame.

- [ ] Reproduce `Space` held → touch jump down/up → poll; expected no aggregate release and no re-press. Current adapted result `[false,true]` while held is a defect. Test two keyboard bindings for crouch, keyboard+pad, quick tap wholly between polls, release→repress and repeated OS keydown.
- [ ] Test 30/60/120/144 Hz, long frame stall, multiple ticks/frame, unconsumed queue and blur/visibility/unmount. Focus cancellation discards unseen presses and emits only necessary releases. Test direct pointer/click cancel; gamepad disconnect neutralizes its source. Document unsampled pad tap limit.
- [ ] Implement source ownership and aggregate transitions; avoid reordering by processing all touch pulses after keyboard pulses. Separate movement axis aggregation from action edges. Ensure release order controls variable-height jump correctly.
- [ ] Verify every focused case and existing phase tests. Run actual test command; attach input trace on failure.

**Acceptance:** no phantom or duplicate logical edges; all previously observed taps delivered once; no stuck input, and correct jump height on release/repress.

### A2 · P1 — Explicit input contexts and menu navigation

**Depends:** A1. **Files:** `game.ts`, `input.ts`, `bridge.ts`, `game-overlay.tsx`, `store.ts`, `styles.css`, browser tests. Proposed `input-context.ts` only if needed.

- [ ] Define title/play/pause/crest/transition/recovery context ownership. In pause, keyboard/controller can select all menu actions and resume; DOM controls handle native Enter/Space, focus restored after close. Verify pointer cancel does not attack, touch pointers do not steal each other, modal scroll works, held camera deltas clear on mode change.
- [ ] Verify device prompt glyph and locked conditions; fix mobile prompt/action overlap if screenshots show it. Title hint teaches stand at arch + interact. Ensure correct active device detection; neutral gamepad glyphs for unknown layouts.
- [ ] Pause on hidden document, freeze authoritative timers, clear physical inputs and require intentional resume. Test quick mode toggle, restart and return during movement; no stale commands.

**Acceptance:** start, pause, resume, restart and hub return achievable by all three devices; no unintended action from focused UI or cancelled gesture; mobile controls reachable and game stays paused after interruption.

### A3 · P1 — Movement, wall and collision contracts

**Depends:** A1; can develop alongside A2 with coordinated input interface. **Files:** `sim.ts`, `levels.ts`, `phase1.test.ts`, `phase2.test.ts`, proposed `movement.test.ts`, `collision.test.ts`.

- [ ] Record movement envelopes (apex, duration, horizontal distance, braking) for full/short normal, chained, long, back, wall, dive/slide and pound. Test coyote 100 ms, buffer 120 ms, chain 280 ms boundaries in fixed ticks. Treat values in `TUNE` as baseline; do not globally retune yet.
- [ ] Test analog partial/diagonal input, ground-to-air transition, long-jump chord, buffered landing, wall jump with same wall vs alternating wall. Existing wall latch checks post-resolution overlap; verify contact identity and meaningful clearance using collision trace, not just a timing threshold. Preserve alternating-wall vault reachability.
- [ ] Test high-speed narrow wall/floor collisions, corner approaches, overhangs, overlapping solids, thin surfaces, support edges and moving platforms under pause/crest/resume. Validate normal collision resolution does not tunnel or create embedded player.
- [ ] Test death/respawn/restart/return state invariants (buffer, coyote, crouch, support, wall contact, invulnerability, camera, prompts); use deterministic checkpoints. Implement bounded fixes and only split movement/collision helpers when tests isolate behavior.

**Acceptance:** every verb deterministic under tested frame cadences; no same-wall unintended climb, alternate-wall route proven; no stuck/tunnel/unsafe spawn in fixture and recorded route tests. Preserve existing game feel pending M2 human tuning.

### A4 · P1 — Camera and render/input coupling

**Depends:** A2, A3. **Files:** `view-clip.ts`, `render.ts`, `sim.ts`, `phase2.test.ts`, proposed `camera.test.ts`, browser tests.

- [ ] Verify latest `clipView` cases (0.05, 0.15, 0.20, 0.21 and 0.45 world-unit walls), camera origin inside/at solid, near-plane grazing, corner and moving collider; test final post-smoothing/shake position, not just ray helper.
- [ ] Separate camera's unshaken base position from presentation shake to prevent accumulated drift. Test smooth recovery and reset after course/respawn/drag; movement basis does not unexpectedly rotate while looking. Preserve full-pitch bounds and provide no-shake baseline.
- [ ] Capture playable screenshots/videos at representative Meadow, Ring and Ember obstacles. Add airborne landing indicator if needed for depth readability; ensure actual safe surface, not decorative mesh.

**Acceptance:** no observed camera through terrain on mandatory routes; final view stable, player/landing readable, controls remain consistent. Record tested scenarios and remaining camera limitations.

### A5 · P0/P1 — Harden existing save and recovery behavior

**Depends:** Z2, A3. **Files:** `sim.ts`, proposed `save.ts` and `save.test.ts`, `game-overlay.tsx`, `store.ts`.

- [ ] Extract v1 parser/writer behind `SaveRepository` with explicit status. Test malformed JSON, unknown IDs, duplicates, wrong versions, disabled storage, quota error, reload and mute. Retain known crests and do not overwrite unsupported future data.
- [ ] Crest acquired triggers one durable save request; distinguish successful save from in-memory progress. Add warning/retry when persistence fails. No durable progress erased on death/restart/hub.
- [ ] Test health damage, fall recovery, checkpoint, lava and invulnerability. Record current course-run coin policy; proposed no-halving policy implemented in B1 to avoid unintentionally changing baseline acceptance.

**Acceptance:** original v1 save remains compatible; all 8 identifiers round-trip; failure explicitly communicated and cannot masquerade as success. No P0 save-loss defects.

### A6 · P1 — Prove every existing crest and gate

**Depends:** A1–A5. **Files:** `levels.ts`, `sim.ts`, `phase2.test.ts`, `tests/game/replays/`, proposed `progression-alpha.test.ts`.

- [ ] Build a deterministic legal input route for each original crest: `keep-roof`, `meadow-summit`, `meadow-secret`, `meadow-reds`, `clouds-far`, `clouds-reds`, `ember-vault`, `ember-reds`. Start from real title/save, walk to gate and interact, satisfy 0/1/3 thresholds, use real return action. Preserve starting geometry except fixes necessary for reachability.
- [ ] Assert actual crest IDs, no duplicates, real red count, gates and persisted progress after reload. Split test names: focused partial traversal vs legal whole-route collection. Include failures/recovery and return from each course.
- [ ] Human test each mandatory route on desktop, controller and physical mobile. Use evidence clips/screenshots; report full route vs partial, assist settings and failures. If a route cannot be completed, adjust geometry/tuning narrowly, rerun all impacted replays.

**Acceptance:** eight unique IDs collected via legal gameplay, all gates proven, reload returns correct progression, no softlock; human completion of mandatory routes for each input modality. End state is alpha, not full campaign.

### A7 · P1/P2 — Resource lifecycle and scaffold boundaries

**Depends:** Z2; parallel with A3–A6 when disjoint. **Files:** `render.ts`, `game.ts`, `game-canvas.tsx`, `audio.ts`, `input.ts`, `vite.config.ts`, inherited libraries only in separate cleanup.

- [ ] Instrument scene resource ownership; ensure level-only instanced buffers, geometries, unique materials/textures and persistent hero/sky/blob/particle/shadow resources are disposed at proper lifetime. Unsubscribe observers/listeners; remove anonymous context menu handler via stable reference. No double disposal of shared resources.
- [ ] Test 20 level transitions, 5 remounts, pause/background, WebGL context loss/recovery (or actionable retry), audio unlock/suspend. Confirm memory plateau after warmup and no listener accumulation.
- [ ] Map inherited auth/db/multiplayer/preview/PWA dependency paths; remove only demonstrated unused code in independent PR with build/preview regression results. Never remove required deployment machinery based solely on filename.

**Acceptance:** no resource count growth across defined soak after warmup; recoverable error UI; unchanged or improved measured frame/load budget. No new architectural dependency required for gameplay.

**M1 sign-off:** Z1/Z2, A1–A6 pass; A7 blocking lifecycle failures resolved. Save baseline and all-eight replay artifacts. Any outstanding P2 resource optimization gets a measured follow-up, not silent deferment of a crash/softlock.

## 5. M2 — Establish one polished vertical slice

### B1 · P1 — Hub onboarding and Meadow gameplay loop

**Depends:** M1. **Files:** `levels.ts`, `sim.ts`, `store.ts`, `game-overlay.tsx`, new content helper if needed.

- [ ] Graybox Skykeep practice zones and Meadow route; add readable gate conditions, action hints, safe checkpoint and return portal. Introduce course success choice and route/exploration/red/mastery schema. Keep original IDs; add `keep-courtyard`, `keep-lookout`, `meadow-mastery` per GDD. No final gate changes until campaign manifest work.
- [ ] Implement GDD §5 run-state contract (coins heal, red progress survives checkpoint, no coin-halving, restart/leave reset run state, fall recovery). Add visible red tracker and safe altar; verify no one-way backtrack trap.
- [ ] Tune jump/landing/camera only using recorded envelope + human feedback, updating all affected replays; prove no baseline crest regression.

**Acceptance:** new player can start, find Meadow, collect its route crest, return and see hub progress; all 7 hub+Meadow crests reachable, checkpoint and save consistent.

### B2 · P2 — Original art/audio vertical slice and asset contract

**Dependencies.** Concept work may proceed alongside B1. Production authoring and integration require the relevant geometry, material and [owner approvals](preproduction/stage7/owner-decisions.md#art-02-amendment-approval). Preserve the limited Skykeep exception. General production release requires both ART-02 gates and separate ART-05 authorization. Proposed production files include `public/assets/`, `assets/manifest.json`, `src/game/assets.ts`, `render.ts`, `audio.ts` and the asset license registry.

- [ ] Follow the [art direction guide](preproduction/Stage7-Art-Direction.md), accepted Pip reference and canonical palette. Use the fox-like proportions, matching dark boots and teal, cream, teal, ochre tail. Disregard the rejected costume details in the generated turnaround. Preserve signed geometry and collision.
- [ ] Build the normalized GLB export pipeline, asset IDs, license and credit manifest, and import validator. Establish animation names, pivots, and scale. Apply measured texture compression or LOD only when a profile shows a benefit. Keep the procedural fallback as load resilience. Certify the production rig, weights, and 18 usable clips at hero import, not at the four-proxy specimen.
- [ ] Implement Pip animation feedback and representative props and terrain, the landing marker, audio levels, and licensed or recreated cues. Provide reduced-motion and visual equivalents. Profile the reference course and compare load, draw calls, and frame time with the baseline.

**Acceptance.** Under [approved v0.4.1](preproduction/STARSTEP-Art-Production-Amendment-v0.4.1.md), complete ART-02A with the paired device results and one owner-selected profile. Apply the [D8 decision](preproduction/stage7/owner-decisions.md#conditional-d8-acceptance). Complete ART-02B with the playable Skykeep opening and separately accepted camera and controls. Obtain the owner’s [visual acceptance of the fully illustrated playable build](preproduction/stage7/owner-decisions.md#playable-art-acceptance) for each remaining art phase. Required production imports must pass the v0.4 checks, stay within the ratified performance budget or an explicit revision, and match gameplay collision. A fallback alone cannot pass.

### B3 · P1/P2 — HUD, controls reference and presentation

**Depends:** B1; coordinate visual language with B2. **Files:** `game-overlay.tsx`, `store.ts`, `styles.css`, proposed `components/game/{Title,Pause,Journal,Settings}.tsx` if extraction justified.

- [ ] Implement compact HUD, device-aware hints, pause focus/controls reference, course objective journal and route success overlay; meaningful health/checkpoint/save feedback; show locked conditions without giant overlay.
- [ ] Basic settings (volume, reduced shake/motion, sensitivity) persist; test native keyboard/controller/touch navigation, screen orientation, safe areas and readable text. Complete configurable bindings/handedness in D1.
- [ ] Run first-time playtest from GDD §1. Measure time to movement, route crest success, failure and confusion. Capture observations with build ID, not self-reported impressions.

**Acceptance:** target ≥80% first-route success within 15 minutes on each modality in formative sample, or iterate and document why target missed. HUD never obscures required landing. B2+B3 meet initial performance and accessibility checks.

### M2 scope decision

- [ ] Approve style, asset production cost, measured movement envelope, mobile performance and user-test results. Decide full 24-crest scope or 16-crest fallback using GDD §6.5. If full campaign threatens stability or cannot be staffed, choose fallback before content authoring.
- [ ] Freeze objective ID/name manifest, gate progression and asset budgets for chosen version. Update GDD and tests together. Retain current alpha branch/tag or immutable commit as recovery point.

## 6. M3 — Complete campaign and progression

### C1 · P1 — Validated content schema and gate graph

**Depends:** M2 decision. **Files:** `levels.ts`, new `content/schema.ts`, `content/validate.ts`, course modules as justified, `progression.ts`, tests.

- [ ] Add course/objective kinds, stable crest IDs, route ID, gates (count and required route IDs), checkpoints/returns, lesson/asset refs and collision metadata. Generate `ALL_STARS` and UI totals from chosen manifest, not duplicated constants. Existing course definitions migrate without lost IDs.
- [ ] Validator rejects duplicate IDs, unknown gate dependencies, invalid red counts (exactly 8 per red objective), unsafe spawn/return, missing assets and impossible/cyclic unlock graph. Prove route-only-required + optional paths with exhaustive crest-subset or equivalent monotone reachability logic. For full scope verify 0/3/6/10/14/18 gates and finale 19 minimum; fallback 0/3/6/12 and 13 minimum.
- [ ] Add legal route fixtures with start save/gate conditions and expected end crest; each fixture recorded via valid input. Keep debug teleport tests separate.

**Acceptance:** catalog has exactly 24 (or 16) unique IDs, all eight originals unchanged, both all-red-skipped and all-course-mastery-skipped campaign paths feasible, no deadlocked gate or invalid return.

### C2 · P0 — V2 migration and campaign state

**Depends:** A5, C1. **Files:** `save.ts`, `progression.ts`, `sim.ts`, `store.ts`, `save.test.ts`.

- [ ] Implement `SaveV2`, new `starstep-save-v2` key, migration preserving v1 crest/mute and previously unlocked Ring/Ember access by valid counts. Retain v1 backup. Validate IDs and settings; unknown-version data remains untouched.
- [ ] Add completion derivation and save transactional failure/retry, optional export/import only with validation and explicit overwrite confirmation. Test empty/partial/complete v1, duplicate unknowns, old access grandfathering, v2 reload and quota failure before write.
- [ ] Ensure finale eligibility requires all selected route IDs + count despite legacy access. Restore start at Skykeep; UI explains run-state reset.

**Acceptance:** migration retains progress and legacy access without unlocking finale prematurely; failing save never erases source backup; final crest persists and postgame state reloads.

### C3 · P1/P2 — Ring Isles and Ember Stair content production

**Depends:** C1 and movement/camera acceptance; parallel course ownership with review of shared helpers. **Files:** course definitions in `levels.ts` or `content/courses/{clouds,ember}.ts`, asset manifest, replay tests.

- [ ] Ring: preserve `clouds-far` and `clouds-reds`; add secret/mastery; teach safe long jump and mover timing; checkpoint/return and red altar; depth readable.
- [ ] Ember: preserve `ember-vault` and `ember-reds`; add secret/mastery; safe alternating-wall lesson, hazard readability, real vault arrival. No new mandatory skill.
- [ ] Author grayboxes, record each legal crest replay, then art/audio integration, device playtest and optimization. Regression-test existing routes before each content commit.

**Acceptance:** four crests per course; all eight across these two courses collected legally, mandatory routes passed by humans on all modalities; red routes and returns safe.

### C4 · P2 — Tideglass Harbor (full scope only)

**Depends:** C1, B2, scope decision. **Files:** `content/courses/tideglass.ts`, manifest/assets/replays; extend `CourseId` and catalog. Do not add if fallback chosen.

- [ ] Build graybox docks, moving platforms and safe timing lesson; water fall hazard uses existing recovery system. Add `tideglass-main`, `tideglass-secret`, `tideglass-reds`, `tideglass-mastery`.
- [ ] Prove legal acquisition and returns. Add an opaque painted sea-glass and timber kit, plus audio, within budget. Test touch on the current mobile render profile. Do not add a quality-mode setting in this package.

**Acceptance:** 4/4 legal crests, main route all modalities, no new physics verb, budget pass. If this package overruns, review scope as a formal change; do not leave incomplete gate.

### C5 · P2 — Moonwood Grove (full scope only)

**Depends:** C1, B2, scope decision; coordinate with C4 for skill progression, can graybox independently. **Files:** `content/courses/moonwood.ts`, manifest/assets/replays, catalog.

- [ ] Build canopy branches, wall/chain jumps and moving-platform combination; light/readability constraints. Add `moonwood-main`, `moonwood-secret`, `moonwood-reds`, `moonwood-mastery`.
- [ ] Prove legal routes. Polish with shared kits, painted lantern accents, and bounded lighting. No violet-gray gloom and no light per lantern. Test visibility on the current mobile render profile.

**Acceptance:** 4/4 legal crests, main route all modalities, clear safe landings, budget pass.

### C6 · P1 — Finale, victory, postgame and complete progression

**Depends:** C2, C3 and C4/C5 if full scope. **Files:** finale content, `progression.ts`, `sim.ts`, `game-overlay.tsx`, `store.ts`, `save.ts`, campaign replays.

- [ ] Implement `crown-finale` and selected manifest gate, three short capstone segments and checkpoints. Complete hub restoration, skippable victory/credits, Continue and 100% feedback. No boss/new mechanics (the December 19, 2026 wall climb and ledge grab are an approved M3-wide exception; Crown requires neither, see the [dated note](superpowers/plans/2026-12-15-m2-and-16-crest-m3.md)). Return to hub is safe and idempotent; replay finale does not duplicate crest.
- [ ] Record one legal new-save full campaign replay: enter each required course, satisfy gates, acquire finale, reload, continue. Add completionist replay(s) proving every crest, including optional courses, and no forced red/course-mastery objective. Test migrated saves, interrupted celebration and already-complete save.
- [ ] Human completion passes for main campaign on three input modalities; measure target campaign duration and completionist sample. Freeze content; only correct defects after this milestone.

**Acceptance:** chosen 24/16 IDs collectible, minimum victory at 19/13, 100% recognized separately, credits skippable, save durable. Full campaign and content completeness evidence at exact SHA.

## 7. M4 — Beta polish, performance and accessibility

### D1 · P1/P2 — Complete settings and accessibility review

**Depends:** B3, C2, C6. **Files:** UI components, bindings/input contexts, save/settings, audio/camera, CSS and browser tests.

- [ ] Add remapping with duplicate/conflict detection/reset, invert/sensitivity/dead-zone, touch size/handedness, separate SFX/music and motion/shake. Persist validated settings without an assist penalty. Test settings changes during pause and reload, gamepad menus and keyboard focus restoration.
- [ ] Qualify the existing [Performance, Balanced and High presets](STARSTEP-Graphics-Update.md#graphics-choices) on target devices, including next-launch changes, capability limits and session-only recovery. Evaluate automatic selection separately if sustained measurements justify it. Keep manual choices available.
- [ ] Verify focus order, keyboard activation, meaningful ARIA status, visible contrast and color-independent hazard/coin differentiation, safe touch target size, mobile portrait/landscape, menu scroll/zoom. Provide visual equivalent of key audio cues. Fix inaccessible control routes; document remaining limitations of spatial platforming.

**Acceptance:** each device independently navigates all mandatory menus and route actions; settings persist; reduced motion changes presentation without changing physics.

### D2 · P1 — Performance, memory and context-loss hardening

**Depends:** A7, B2, C6. **Files:** `render.ts`, resource/asset/camera helpers, `game.ts`, `diagnostics.ts`, assets and performance tests.

- [ ] Measure GDD §11 on actual reference devices: p75 cold load/interactive, p95 frames/transition, transfers, draw calls, memory/resource counts, long session and repeated load/remount. Record baseline vs candidate with same device/browser/network.
- [ ] Optimize measured bottlenecks first, including batching, prop instancing, cached animated nodes, shadows, pixel ratio, LOD/texture size and unnecessary React updates and allocations. Performance retains cues, collision and readability. Never reduce simulation tick rate for graphics quality.
- [ ] Verify context loss/recovery, hidden tab lifecycle and failed asset/load UI; 30-minute soak, 20 transitions, 5 remounts. Capture CPU/GPU profiles and evidence of plateau, not merely memory estimates.

**Acceptance:** locked budgets pass or documented explicit scope/quality decision before release; no crash, unbounded resource growth, UI freeze or lost progress. Real hardware evidence required.

### D3 · P1 — Cross-browser and game QA

**Depends:** D1, D2, C6. **Files:** `tests/game/`, device matrix, QA artifacts, `package.json`, CI.

- [ ] Execute desktop Chrome/Firefox/Safari/Edge where supported, physical iOS Safari/Android Chrome, standard controller, keyboard/mouse, portrait and landscape. Capture title/hub/gate, each course, checkpoint, crest, menu, error and victory screenshots.
- [ ] Regression suite covers all movement, gate thresholds, mixed-source input, pause, focus, interruption, camera, saves, retries, return, every objective and finale; actual full `npm test`, typecheck/lint/build and browser test results logged.
- [ ] Triage defects P0–P3, attach reproduction steps, build/device, expected vs actual, screenshot or replay. Fix P0/P1; P2 defer only with explicit reason and no broken required route. Retest impacted prior courses.

**Acceptance:** complete device matrix and clean candidate evidence, no known P0/P1, content manifest locked, no claims based on mock-only tests.

## 8. M5 — Release and rollback

### E1 · P1 — Reproducible release candidate

**Depends:** M4 acceptance. **Files:** `README.md`, release notes, `docs/verification/release-1.0.md`, deploy configuration, asset/license manifest, version metadata.

- [ ] Build exact candidate from clean lockfile; attach SHA, dependency/asset manifest, test outputs, browser/device screenshots, performance results, all-crest replays, known issues and migration evidence. Confirm target deployment/preview path and public access policy. No account/login required to play.
- [ ] Validate staging/preview with isolated storage and production-like configuration, PWA/update/cache behavior where supported, stale bundle/asset mismatch, first load, reload/continue, rollback. No claim of offline support unless tested.
- [ ] Document rollback to last verified artifact and V2/V1 save compatibility. Retain previous save key; do not downgrade silently. Verify rollback or documented safe recovery strategy with a test save. Obtain explicit release approval before tag/deploy.
- [ ] Release only the approved artifact; post-deployment smoke and monitor regressions through available user-approved channels. If failure affects saves/playability, stop rollout and use rollback plan.

**Acceptance:** all gates signed off, candidate immutable and attributable, deployment separately approved, rollback demonstrated, no P0/P1. Release notes distinguish supported platforms and remaining limitations.

## 9. M6 — Bounded post-release roadmap

P0/P1 defects take priority. Collect voluntary feedback and reproductions rather than intrusive analytics. Consider optional mastery medals/ghost replays, additional courses or cosmetics only after stability evidence; no multiplayer or cloud progression by default. Each extension requires a separate design brief and save/progression compatibility review. Maintain the legal replay suite across content updates; prevent known defects from returning. Do not expand 1.0 during beta.

## 10. Tracking and execution rules

Suggested tracking labels: `gameplay`, `input`, `physics`, `camera`, `content`, `art-audio`, `ui-a11y`, `save`, `performance`, `qa`, `release`; priority P0–P3 and milestone M0–M6. Use one issue/PR per reviewable package or split smaller when the acceptance criteria are independent; keep stable task IDs. Each report includes **implemented / tested / deployed / proposed / unverified** separately. A PR description is not test evidence. Prefer failing reproductions and measured deltas. Do not merge unrelated refactors with bug fixes. All PRs include impacted replay IDs, actual commands and outcomes, known gaps, rollback. Existing source should be checked again before starting any package.

### First execution sequence (recommended)

1. Z1: obtain and run pinned checkout; no feature code.
2. Z2: baseline diagnostics + replay + CI verification.
3. A1: mixed-device input regression and mode boundary; A2 alongside after interfaces stable.
4. A3/A4: physics and camera verification/fixes; A5 save reliability; A7 lifecycle in disjoint work.
5. A6: legal 8/8 crest proof and real device alpha sign-off.
6. B1–B3: Skykeep + Meadow vertical slice and scope decision.

### Spec coverage matrix

| GDD requirement | Responsible packages |
|---|---|
| Movement, input and camera | A1, A2, A3, A4, D1, D3 |
| Course loop, health, recovery | A3, A5, A6, B1, C3–C6 |
| Gate graph, stable IDs and complete content | A6, B1, C1, C3–C6 |
| Durable progress / migration | A5, C2, C6, E1 |
| UI, tutorial, accessibility and settings | A2, B1, B3, D1, D3 |
| Art, animation, audio and assets | B2, C3–C5, D2 |
| Architecture, replay and testability | Z2, A1–A7, C1, D3 |
| Resource lifecycle, device budgets | Z2, A7, B2, D2 |
| Victory/postgame and release | C6, D3, E1 |

### Known limitations and approval decisions

- The GitHub source and three intervening commits were reviewed. Current full checkout/build, native runner, browser screenshots, all-eight legal completion and GPU/device profiling have not been verified. Adapted headless checks are limited evidence, not a release gate pass.
- ART-01–ART-06 establish the approved direction. The owner accepted the [static Pip reference](preproduction/specimens/pip-craft/README.md) and [M2 asset dispositions and bindings](preproduction/stage7/owner-decisions.md#asset-scope) on December 12, 2026. On December 20, 2026, [Toon A was selected and D8 took effect](preproduction/stage7/owner-decisions.md#priority-5-material-and-meadow-reference), and the [four phone material trials were waived](preproduction/stage7/owner-decisions.md#priority-4-and-subsequent-development). The [phase ledger](preproduction/stage7/phase-acceptance.json) keeps ART-02A and ART-02B open. The playable verdict, production hero certification and general release remain pending. Select campaign scope at M2. Ratify budgets and performance targets on reference hardware. Assist policies remain open.
- The original planning pass initiated no implementation. Later documentation, including the art contract, has been added. Suggested paths that are not in the tree remain illustrative. This file does not authorize a merge or a release.
- Primary evidence: [latest commit](https://github.com/henryperkins/starstep/commit/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab), [input](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/input.ts), [simulation](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/sim.ts), [levels](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/levels.ts), [phase1 tests](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/phase1.test.ts), [phase2 tests](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/src/game/phase2.test.ts), [package commands](https://github.com/henryperkins/starstep/blob/6df91e7c8daa2c9c484f44ee5e376aae62a4aaab/package.json), [earlier Actions run](https://github.com/henryperkins/starstep/actions/runs/48298963438).
