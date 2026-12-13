# STARSTEP — M2 Stages 2–5 Implementation Plan

> **Historical plan.** The paths below refer to the original checkout. To repeat a focused check today, find the filename in the [current test groups](../../../scripts/README.md#choosing-a-game-test) or use a quoted pattern such as `"src/game/**/save.test.ts"` after `--test`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver M2 Stages 2–5 (append-only Skykeep/Meadow graybox geometry, 11-ID V1 persistence + preferences + shared course-rule contracts, Skykeep B1 objectives/practice/restoration, and Meadow B1 checkpoints/mastery/celebration/return portal) without weakening WP3 camera invariants, movement tuning, or existing verification evidence.

**Architecture:** Establish geometry invariance first (Stage 2), then build pure, deterministic persistence, preferences, and course-rule contracts (`catalog.ts`, `save.ts`, `prefs.ts`, `course-rules.ts`) in Stage 3 before introducing new objectives, facade restoration, ranked checkpoints, mastery qualification, and explicit Continue/Return flows in Stages 4–5. Keep Three.js rendering (`render.ts`) strictly read-only over authoritative `Sim` state, keep auth/database off (`localStorage` only), and keep historical M1 replays tick-exact through V1 replay compatibility while adding versioned M2 replays for the Stage 5 celebration and lifecycle changes.

**Tech Stack:** TypeScript 5.7, Three.js 0.187, React 19, Zustand 5, TanStack Start / Vite 8, Node built-in test runner (`node --experimental-strip-types --test`), Playwright (Chromium software WebGL camera gate).

**Spec:** [docs/superpowers/specs/2026-12-10-m2-stage1-handoff.md](../specs/2026-12-10-m2-stage1-handoff.md) (Stage 1 locked `D1`–`D8`), backed by [docs/preproduction/blueprints-v0.3/data/interaction-contracts.proposed.json](../../preproduction/blueprints-v0.3/data/interaction-contracts.proposed.json) and `docs/preproduction/blueprints-v0.3/data/{skykeep,meadow}-solids.csv`, `{skykeep,meadow}-markers.csv`, `camera-sightline-evidence.json`, and `route-matrix.csv`.

---

## Entry Gate (Hard Prerequisite)

**Implementation exception (December 10, 2026):** Proceed with M2 Stages 2–5 without waiting for M1 formal acceptance. M1 acceptance remains pending in its own records; the M2 exit gates and scope exclusions still apply.

- **DO NOT START STAGE 2** until formal M1 acceptance is signed off in [docs/verification/m1-device-matrix.md](../../verification/m1-device-matrix.md) and [docs/verification/roadmap-status.md](../../verification/roadmap-status.md) (completed warmed 30-minute desktop soak, background-tab `AudioContext.suspend()` fix, human 8-crest playthroughs across physical KBM / physical controller / iOS Safari / Android Chrome, ratified GDD §11 mobile budgets, and an immutable M1 recovery tag/commit).
- **Reconcile tooling first:** Before Task 1 begins on a dedicated M2 feature worktree, confirm the accepted M1 commit SHA and verify whether `tooling/replay-diagnostics` (`7f29a07`) is merged or cherry-picked so `npm run course:check` and V2 replay verification are available locally.
- **Hard exclusions for Stages 2–5:** No GitHub Actions / hosted CI, no Stage 7 GLB art/Pip production integration, no `SaveV2` migration (M3 `C2`), no route-gated hub graph (M3 `C1`), no merge to `main`, and no deployment without separate approval.

---

## Global Constraints

- **Simulation invariants:** Fixed 60 Hz (`dt = 1/60`); `TUNE` in `src/game/sim.ts` is immutable (`halfX = 0.32`, `halfY = 0.58`, `step = 0.55`, `longSpeed = 12.2`, `longV = 7.5`, `run = 6.5`). Do not alter global collision tolerances to accommodate checkpoints or platforms.
- **Pinned baseline content:** Keep `keep.solids[0..7]` (`K00..K07`), `meadow.solids[0..14]` (`M00..M14`), all 8 original crest IDs (`keep-roof`, `meadow-summit`, `meadow-secret`, `meadow-reds`, `clouds-far`, `clouds-reds`, `ember-vault`, `ember-reds`), all original coins, enemies, spawns, and `0 / 1 / 3` gate thresholds untouched.
- **WP3 camera & landing invariants:** Preserve `visualSolidBoxes`, 10-axis SAT `nearRectIntersectsAabb === false`, `< 0.55` close-wall hero hide, and collider-only airborne `this.blob` projection (`landingSurface`) in `src/game/view-clip.ts` and `src/game/render.ts`.
- **Platform & storage contract:** Auth and database stay OFF (`localStorage` only; never import `@/lib/db` or auth routes; never create `.env`; never remove `<PreviewHostBridge />`, `grokPwaPlugin()`, `public/__grok/`, or `server/`).
- **Same-origin rollback protection (`D6`):** Keep `starstep-save-v1` (expanded 8 → 11 known IDs) and add separate `starstep-prefs-v1`. Never run an older 8-ID writer against the same storage origin after M2 writes new IDs; validate downgrade/restore on an isolated origin from exact raw backups.
- **Historical replay policy:** Never edit or weaken `src/game/alpha-route.ts`, `meadow-route.ts`, `ring-route.ts`, `ember-route.ts`, or `roof-route.ts` (which `meadow-route.ts` builds on). Through Stage 5, the four route tests, `collision.test.ts` (exactly `13` contact episodes) and the M1 camera campaign audit (`4,902` of `5,460` play ticks) stay tick-exact, with `emberRoute` acquisitions at `[583, 1463, 1941, 2682, 3809, 4200, 5077, 5389]` and every M1 celebration lasting `69` ticks. Stage 5 achieves this through **V1 replay compatibility** in `runReplay()` (Task 11), because the paused celebration would otherwise freeze every historical replay at its first crest. New M2 behavior is proven by `manifestVersion: 2` replays with explicit commands. Never change an expected value (ticks, visits, episode count, play-tick count) to make a gate pass.
- **Launch attribution (`D1`/`D2`):** A `long` jump launched within the `0.1 s` coyote window (`TUNE.coyote`) after leaving a solid counts as launched from that solid.
- **Run progress (`D5` row 6):** Return to Skykeep and Restart confirm before discarding only (a) red coins held (`1`–`8`) toward the current course's reds crest while that crest is unearned, or (b) Timber Trail qualification while `meadow-mastery` is uncollected. Regular coins, defeated enemies and checkpoint rank never prompt.
- **Code locations:** Tasks name the function, type or field to change instead of line numbers, because `sim.ts`, `levels.ts` and `render.ts` change in most tasks.
- **Commit gate:** Every commit step runs only after `npm run typecheck`, `npm run lint`, and `npm test` all exit `0`, in addition to the task's focused checks.
- **Resource disposal:** Every new geometry/material/texture added to `World` in `src/game/render.ts` must be tracked and disposed via `src/game/resources.ts` (`disposeOwned`), keeping `resources.test.ts` leak-free.

---

## Review Focus

The five edge-case failure modes most likely to bite a player across Stages 2–5 — each pinned by an explicit test in its owning task:

1. **Same-tick crest collection + return portal interact on `M03`:** Crest acquisition and its save attempt must win, clear held/queued interaction input, and never auto-return to Skykeep *(pinned in Tasks 5 & 11)*.
2. **Held interaction input across mode/course transitions & repeated confirmation clicks:** Holding `KeyG`/`Enter`/touch `Interact` across crest celebration or confirmation cannot trigger a second transition on the following tick, and clicking Confirm/Return twice executes the transition at most once *(pinned in Tasks 5, 6 & 11)*.
3. **Return with active `saveWarning` (storage denied / quota / corrupt / unsupported):** Choosing Return with warning preserves earned crests in session `found`, keeps `durableFound` strictly limited to confirmed read-back IDs, leaves Skykeep seals in `pending` state (never `lit`), keeps `saveWarning` visible without implying reload durability, and leaves raw storage untouched *(pinned in Tasks 3, 6, 8 & 11)*.
4. **Launch attribution, pre-`onLand()` action capture & midair `dive`/`pound` override on `KP04→KP05` and `MP03→MP04`:** A `long` launched within the `0.1 s` coyote window after running off `KP04`/`MP03` must count, credited to the solid just left (`moveY()` has already set `support = -1`); because `Sim.onLand()` resets `player.action` to `"idle"`, landing qualification must read the pre-land action (`"long"`) before reset; overriding flight with `dive` or `pound`, or touching another solid first, must cancel the attempt immediately *(pinned in Tasks 5, 8 & 10)*.
5. **Checkpoint contact tolerance (`0.08 u`), support mismatch, and monotonic rank:** Standing beneath an elevated deck, passing airborne through `C1`/`C2`, or revisiting `C1` (`rank 1`) after activating `C2` (`rank 2`) must neither activate nor downgrade the checkpoint, verified against actual simulation `feetY - supportTopY` without modifying global collision tolerances *(pinned in Tasks 5 & 9)*.

---

## File Structure & Stage Ownership

| Stage | Task(s) | File | Action | Single Responsibility |
|---:|---|---|---|---|
| **2** | 1 | `src/game/levels.ts` | Modify | Append `KP01..KP07` (`keep.solids[8..14]`) and `MP00, MP00B, MP01..MP04` (`meadow.solids[15..20]`); move the Skykeep tree that `KP05` covers from `(20, 0, 12)` to `(22.5, 0, 8)` |
| **2** | 1 | `src/game/geometry-m2.test.ts` | Create | Pin 23+13 solids, 0 new intersections, `0.75` walk-on rejection, `M00/MP00` & `MP00B` seams, `KP04→KP05` & `MP03→MP04` crossing+brake, static spawn/patrol clearance, props clear of appended solids |
| **2** | 2 | `scripts/m2-camera-check.mjs` | Create | Real Three.js + Playwright 26-case camera audit (13 named sightlines incl. `SK-V01B` × landscape & portrait) + WP3 SAT checks |
| **3** | 3 | `src/game/catalog.ts` | Create | Canonical 11-ID `M2_CREST_MANIFEST`, 8-ID `LEGACY_M1_CREST_IDS`, `RESTORE_FACADE` constants (`facadeZ = -11.88`), and `hasM2OnlyCrests` |
| **3** | 3 | `src/game/save.ts`, `src/game/save.test.ts` | Modify | 11-ID V1 round-trip, raw backup/isolated-origin restore helpers (`readRaw`, `restoreRaw`), strict read-back confirmation, catalog coverage test |
| **3** | 3 | `docs/verification/m2-rollback-procedure.md` | Create | Operational same-origin rollback prohibition and isolated-origin restore checklist (`D6`) |
| **3** | 4 | `src/game/prefs.ts`, `src/game/prefs.test.ts`, `src/game/audio.ts` | Create / Modify | Separately versioned `starstep-prefs-v1` (`volume`, `reducedMotion`, `sensitivity`) + audio master gain |
| **3** | 5 | `src/game/course-rules.ts`, `src/game/course-rules.test.ts` | Create | Pure contracts: `evaluateCheckpoint`, `createLongJumpState` / `beginLongJumpAttempt` / `cancelLongJumpAttempt` / `landLongJumpAttempt`, `recordWallKick`, `resolveTickInteraction`, `hasRunProgress`, `projectRestoreSeals` |
| **3** | 6 | `src/game/sim.ts`, `src/game/store.ts`, `src/game/bridge.ts`, `src/game/game.ts`, `src/game/session.test.ts` | Modify | Wire `durableFound`, `PrefsRepository`, transition idempotency lock, `cancelAll()` guards, and remove death coin-halving |
| **4** | 7, 8 | `src/game/levels.ts`, `src/game/sim.ts`, `src/game/render.ts`, `src/game/skykeep-b1.test.ts`, `src/game/resources.test.ts`, `src/game/replay.test.ts` | Modify / Create | `keep-courtyard`, `keep-lookout`, cue `N`, non-durable `KP04→KP05` / `KP06/KP07` feedback, 11-seal facade rendering, `SK-R01..SK-R06` tests |
| **5** | 9–11 | `src/game/levels.ts`, `src/game/sim.ts`, `src/game/render.ts`, `src/game/diagnostics.ts`, `src/components/game-overlay.tsx`, `src/game/meadow-b1.test.ts`, `src/game/m2-routes.ts`, `src/game/m2-replay.test.ts`, `src/game/replay.test.ts` | Modify / Create | Ranked `0/C1/C2` checkpoints, `meadow-mastery` qualification (`MP03→MP04`), paused crest celebration Continue/Return, return portal `P`, V1 replay compatibility, `MR-R01..MR-R05` & 11-crest versioned M2 replays |
| **2–5** | 1, 2, 4, 5, 7, 9, 11 | `package.json` | Modify | Register new test files in `test:game` and `camera:m2` script |

---

## Stage Dependency & Exit-Gate Flow

```text
[M1 Formal Acceptance + Recovery Tag]
                │
                ▼
Stage 2: Geometry Only (Tasks 1–2)
  Gate: 23 original + 13 appended solids; untouched 5,460-tick emberRoute exact 8 ticks;
        13 collision episodes unchanged; 26-case WebGL camera check (0 SAT hits)
                │
                ▼
Stage 3: Persistence & Shared Rules (Tasks 3–6)
  Gate: 11-ID V1 round-trip + durableFound + isolated rollback test + starstep-prefs-v1;
        course-rules.ts pure contract suite green; no death coin-halving;
        historical M1 8-crest replay still passes verbatim
                │
                ▼
Stage 4: Skykeep B1 (Tasks 7–8)
  Gate: keep-courtyard + keep-lookout + cue N + non-durable KP04→KP05/KP06↔KP07 cues +
        11-seal facade (inactive/pending/lit) + 0/1/3 gate matrix; SK-R01..SK-R06 green;
        historical M1 8-crest replay still passes verbatim (pinned to LEGACY_M1_CREST_IDS)
                │
                ▼
Stage 5: Meadow B1 & Lifecycle (Tasks 9–11)
  Gate: Ranked C1/C2 (validated 0.08 u tolerance) + meadow-mastery (MP03→MP04) +
        no-coin-halving recovery + paused crest celebration + return portal P (D5 8-row priority);
        MR-R01..MR-R05 & versioned 11/11 M2 legal replays green; historical M1 replays,
        13-episode collision test & M1 camera audit tick-exact via V1 replay compatibility
```

---

## Stage 2 — Geometry Only

### Task 1: Append Skykeep (`KP01..KP07`) and Meadow (`MP00, MP00B, MP01..MP04`) Solids & Geometry Tests

**Files:**
- Modify: `src/game/levels.ts` (`keep.solids`, `keep.props`, `meadow.solids`)
- Create: `src/game/geometry-m2.test.ts`
- Modify: `package.json` (`test:game` script)

**Interfaces:**
- Consumes: `LEVELS`, `plat` from `src/game/levels.ts`; `Sim`, `TUNE` from `src/game/sim.ts`; `Input` from `src/game/input.ts`.
- Produces: Pinned solid indices `keep.solids[8..14]` (`KP01..KP07`) and `meadow.solids[15..20]` (`MP00, MP00B, MP01..MP04`) consumed by Stages 3–5 rules and Stage 2 camera checks.

- [ ] **Step 1: Write the failing geometry test suite in `src/game/geometry-m2.test.ts`**

Create `src/game/geometry-m2.test.ts` covering `BASE-01`, `GEO-01`, `GEO-02`, and focused `KP04→KP05` / `MP03→MP04` crossing+brake fixtures:

```ts
// Required test cases & exact assertions in src/game/geometry-m2.test.ts:
// 1. "pins 8 original keep solids and appends KP01..KP07 at indices 8..14 with 0 new positive-volume intersections"
//    - assert.equal(LEVELS.keep.solids.length, 15)
//    - verify indices 8..14 match skykeep-solids.csv min/max/mat exactly:
//      8:  KP01 plat(14, 0.75, 17, 3, 3, 0.75, "stone")
//      9:  KP02 plat(14, 1.5, 13.8, 3, 3, 1.5, "stone")
//      10: KP03 plat(14, 2.25, 10.6, 3, 3, 2.25, "stone")
//      11: KP04 plat(19.5, 0.75, 17.5, 3.2, 3.2, 0.75, "wood")
//      12: KP05 plat(19.5, 0.75, 12.5, 3.2, 3.2, 0.75, "wood")
//      13: KP06 plat(18, 2.4, 1.5, 0.8, 4, 2.4, "stone")
//      14: KP07 plat(21.6, 2.4, 1.5, 0.8, 4, 2.4, "stone")
//    - assert zero positive-volume AABB intersections involving any solid with index >= 8
// 2. "pins 15 original meadow solids and appends MP00, MP00B, MP01..MP04 at indices 15..20 with 0 new intersections"
//    - assert.equal(LEVELS.meadow.solids.length, 21)
//    - verify indices 15..20 match meadow-solids.csv min/max/mat exactly:
//      15: MP00  plat(14.75, 0, 12.5, 5.5, 17, 4, "grass")
//      16: MP00B plat(15.35, 0, 2, 4.3, 4, 4, "grass")
//      17: MP01  plat(15.3, 0.75, 18, 3, 3, 0.35, "wood")
//      18: MP02  plat(15.3, 1.5, 14.7, 3, 3, 0.35, "wood")
//      19: MP03  plat(15.3, 2.25, 11.4, 3, 3, 0.35, "wood")
//      20: MP04  plat(15.3, 2.25, 5.4, 3, 5, 0.35, "wood")
//    - assert zero positive-volume AABB intersections involving any solid with index >= 15
// 3. "rejects walk-on auto-step onto Y=0.75 Skykeep practice pads KP04/KP05"
//    - run Pip grounded on K00 toward KP04 south face (Z = 20 -> 19.1) holding KeyW with no Space;
//      assert Pip stays blocked at Y=0.58 (support === 0) and never steps onto support === 11
// 4. "crosses M00/MP00 seam (X=12) and MP00/MP00B join (Z=4) smoothly in both directions and diagonally"
//    - walk east/west across X=12 at Z=12 and diagonal NE/SW across (12, 4);
//      assert grounded === true, no embedding, support transitions cleanly across 0 <-> 15 <-> 16
// 5. "completes focused KP04->KP05 and MP03->MP04 long-jump crossing and neutral braking safely"
//    - KP04 start (19.5, 1.33, 17): KeyW 14 ticks -> KeyW+ShiftLeft+Space -> KeyW+Space -> lands on support 12 (KP05)
//      with pre-land action === "long", then 60 neutral ticks ends safe (health === 8, support >= 0)
//    - MP03 start (15.3, 2.83, 11): KeyW 14 ticks -> KeyW+ShiftLeft+Space -> KeyW+Space -> lands on support 20 (MP04)
//      with pre-land action === "long", then 60 neutral ticks stops still on support 20 (Z > 2.9 + TUNE.halfX, health === 8)
//    - missed jump / overshoot lands safely on MP00 (15) or MP00B (16) without hitting killY
// 6. "keeps deck undersides clear of unintended auto-step and S/C1/C2 spawns overlap-free"
//    - walk under MP01..MP04 at Y=0.58; assert Pip never pops onto deck top without jumping
//    - check full body AABB at S (0,2.2,18), C1 (0,0.95,6.8), C2 (0,3.1,-9) has 0 positive overlap with all 21 meadow solids
// 7. "keeps every positioned prop out of the appended solids"
//    - assert LEVELS.keep.props contains { k: "tree", x: 22.5, y: 0, z: 8, s: 1.15 } and no prop at (20, 0, 12)
//    - for every keep/meadow prop that has x/z, assert (x, z) lies outside the XZ footprint of every solid
//      with index >= 8 (keep) / >= 15 (meadow)
```

- [ ] **Step 2: Register `src/game/geometry-m2.test.ts` in `package.json` (`test:game`) and run it to confirm failure**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/geometry-m2.test.ts`
Expected: FAIL (`keep.solids.length` expected `15`, actual `8`; `meadow.solids.length` expected `21`, actual `15`).

- [ ] **Step 3: Append the 7 Skykeep solids and 6 Meadow solids, and move the covered Skykeep tree, in `src/game/levels.ts`**

Append `KP01..KP07` immediately after index `7` in `keep.solids` and `MP00, MP00B, MP01..MP04` immediately after index `14` in `meadow.solids` using exact `plat(...)` values from `skykeep-solids.csv` and `meadow-solids.csv`. Move the `keep.props` tree at `(20, 0, 12)` (`s: 1.15`), which sits inside `KP05`'s footprint, to `(22.5, 0, 8)` per `skykeep-blueprint.json` `proposedPropRelocations` (art-only; trees have no collision, so replays are unaffected). Do **not** add stars, cues, checkpoints, portals, or any other prop change in Stage 2.

- [ ] **Step 4: Run geometry, replay, collision, and full test gates to verify Stage 2 geometry invariance**

Run:
```powershell
npm run typecheck; npm run lint; npm test
```
Expected:
- `src/game/geometry-m2.test.ts`: all 7 tests PASS.
- `src/game/replay.test.ts`: untouched 5,460-tick `emberRoute` PASS with exact acquisition ticks `[583, 1463, 1941, 2682, 3809, 4200, 5077, 5389]`.
- `src/game/collision.test.ts`: PASS with exact 13 harmless numerical contact episodes (`peak <= 0.22`).
- `npm run typecheck` and `npm run lint`: exit `0`.

- [ ] **Step 5: Commit Stage 2 geometry addition**

```powershell
git add src/game/levels.ts src/game/geometry-m2.test.ts package.json
git commit -m "M2 Stage 2: append Skykeep KP01-KP07 and Meadow MP00-MP04 graybox solids"
```

---

### Task 2: 26-Case Rendered WebGL Sightline & WP3 Camera Check (`13 Sightlines × 2 Viewports`)

**Files:**
- Create: `scripts/m2-camera-check.mjs`
- Modify: `package.json` (add `"camera:m2": "node scripts/m2-camera-check.mjs"`)

**Interfaces:**
- Consumes: `docs/preproduction/blueprints-v0.3/data/camera-sightline-evidence.json` (26 scenarios covering `SK-V01`, `SK-V01B`, `SK-V02..SK-V05`, `MR-V01..MR-V07` × landscape & portrait); `World` (`cameraDebug`, `sync`, `render`, `resize`) from `src/game/render.ts`; `visualSolidBoxes`, `nearRectIntersectsAabb` from `src/game/view-clip.ts`; `Sim` from `src/game/sim.ts`.
- Produces: Local QA script emitting `artifacts/game-qa/m2-camera-<sha>/summary.json` + 26 PNG captures + WP3 wall-lane (`KP06`/`KP07`) and `MP03→MP04` airborne landing checks.

- [ ] **Step 1: Write `scripts/m2-camera-check.mjs` reusing the deterministic `World` + `Sim` Playwright harness pattern from `scripts/alpha-camera-check.mjs`**

Mount a headless Chromium page against the local dev server (ephemeral port via `scripts/qa-port.mjs`), load `camera-sightline-evidence.json`, assert exact count `scenarios.length === 26` and exact 13 unique IDs including `SK-V01B`. For every scenario:
- Set the viewport to the scenario's recorded size, `640×360` landscape or `390×844` portrait (the only two sizes in the evidence file; the `1280×800` runtime view stays covered by the M1 campaign audit in `verify:m1`), then pose `Sim` at `playerCenter`, `yawRad`, `pitchRad`, `snapCam: true`.
- Assert WP3 invariants: `eyeInside === false`, `rectHits === 0` (`nearRectIntersectsAabb` over `visualSolidBoxes(sim.solids)`), `heroHideOk === true`, finite coordinates.
- Capture PNG under `artifacts/game-qa/m2-camera-<sha>/`.
- Add 2 dynamic checks: (a) `KP06`/`KP07` wall-lane (`x = 19.8, z = 1.5`) 12-angle yaw sweep in landscape and portrait (`rectHits === 0`), and (b) airborne landing disc (`landingVisible === true`, `Math.abs(landingY - 2.25) < 1e-4`) over `MP04` and (`landingY === 0`) over catch apron `MP00B`.

- [ ] **Step 2: Register `"camera:m2"` in `package.json`, then run it and the commit gate**

Run:
```powershell
npm run camera:m2
npm run typecheck; npm run lint; npm test
```
Expected: All exit `0`; `summary.json` reports `scenariosChecked: 26`, `uniqueSightlines: 13` (including `SK-V01B`), `violations: 0`, `wallLaneViolations: 0`, `mp04LandingOk: true`, `mp00bLandingOk: true`. Manually inspect captured PNGs for `SK-V01`, `SK-V01B`, `SK-V04`, `SK-V05`, `MR-V05`, `MR-V06`, `MR-V07`. In `SK-V05`, confirm no tree trunk or crown sits inside the `KP05` pad (moved in Task 1).

- [ ] **Step 3: Commit Stage 2 camera gate script**

```powershell
git add scripts/m2-camera-check.mjs package.json
git commit -m "M2 Stage 2: add 26-case rendered WebGL sightline and WP3 camera audit"
```

**Stage 2 Exit Gate:** `npm run typecheck`, `npm run lint`, `npm test`, `npm run camera:m2`, and `npm run verify:m1` (or `alpha-camera-check.mjs` on clean checkout) all pass; original 5,460-tick `emberRoute` matches all 8 ticks verbatim.

---

## Stage 3 — Persistence, Preferences & Shared Course-Rule Contracts

### Task 3: 11-ID Objective Registry, `durableFound` Confirmation & Same-Origin Rollback Safeguards

**Files:**
- Create: `src/game/catalog.ts`
- Modify: `src/game/save.ts` (`SaveRepository`)
- Modify: `src/game/save.test.ts`
- Create: `docs/verification/m2-rollback-procedure.md`

**Interfaces:**
- Consumes: `SAVE_KEY`, `SaveV1`, `SaveRepository` in `src/game/save.ts`.
- Produces:
  - `src/game/catalog.ts`:
    - `LEGACY_M1_CREST_IDS: readonly string[]` (the 8 original IDs)
    - `M2_CREST_MANIFEST: readonly string[]` (exact 11-ID order: `["keep-roof", "keep-courtyard", "keep-lookout", "meadow-summit", "meadow-secret", "meadow-reds", "meadow-mastery", "clouds-far", "clouds-reds", "ember-vault", "ember-reds"]`)
    - `RESTORE_FACADE` (`{ facadeZ: -11.88, beacon: [0, 6.3, -11.88], rowY: [5.0, 3.9], spacingX: 1.15, tileSize: [0.78, 0.78] } as const`)
    - `hasM2OnlyCrests(stars: readonly string[]): boolean`
  - `src/game/save.ts`:
    - `SaveRepository.readRaw(): string | null`
    - `SaveRepository.restoreRaw(raw: string): { ok: true; save: SaveV1 } | { ok: false; warning: string }` (validates V1 JSON schema strictly before writing, verifies read-back, refuses corrupt/unsupported payloads without modifying storage)

- [ ] **Step 1: Write failing persistence & rollback tests in `src/game/save.test.ts`**

Add tests to `src/game/save.test.ts`:
1. `"recognizes all 11 M2 crest IDs in starstep-save-v1 without erasing legacy 8-ID saves"` — loads pre-M2 8-ID payload, adds `"keep-courtyard"`, `"keep-lookout"`, `"meadow-mastery"`, verifies all 11 round-trip uniquely.
2. `"proves older 8-ID writer strips new M2 IDs on same origin and validates isolated-origin raw backup/restore"` — constructs an M2 `SaveRepository(M2_CREST_MANIFEST)` and a simulated legacy `SaveRepository(LEGACY_M1_CREST_IDS)` on separate isolated storage ports; exports raw pre-M2 & M2 payloads via `readRaw()`, asserts same-origin legacy write would drop `keep-courtyard` (documenting why same-origin downgrade is prohibited), then asserts `restoreRaw()` on an isolated origin restores exact pre-M2 snapshot and later restores exact M2 snapshot with all 11 IDs intact, while rejecting corrupt/future payloads without touching existing raw data.
3. `"never confirms durable stars when storage write throws or discards"` — confirms failed/discarded `save()` returns `ok: false` and subsequent `load().save.stars` remains strictly at the previously confirmed set.
4. `"catalog covers every legacy and level crest ID"` — `M2_CREST_MANIFEST` holds 11 unique IDs in the exact order above, and every `LEGACY_M1_CREST_IDS` entry and every `ALL_STARS` id is in it (Task 10 tightens this to set equality once `meadow-mastery` exists).

- [ ] **Step 2: Run `src/game/save.test.ts` to confirm failure**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/save.test.ts`
Expected: FAIL (`Cannot find module '@/game/catalog'`, `readRaw`/`restoreRaw` not defined).

- [ ] **Step 3: Implement `src/game/catalog.ts`, extend `src/game/save.ts`, and author `docs/verification/m2-rollback-procedure.md`**

- Create `src/game/catalog.ts` exporting `LEGACY_M1_CREST_IDS`, `M2_CREST_MANIFEST`, `RESTORE_FACADE`, and `hasM2OnlyCrests`.
- Add `readRaw()` and `restoreRaw(raw: string)` to `SaveRepository` in `src/game/save.ts` without changing existing `load()` / `save()` protection semantics.
- Create `docs/verification/m2-rollback-procedure.md` documenting: (a) prohibition against pointing any pre-M2 8-ID build at a live origin containing an M2 `starstep-save-v1`, (b) raw pre-M2 and M2 backup capture before testing/release, (c) isolated-origin restore verification procedure, and (d) forward-compatible known-ID preservation rule if gameplay reverts.

- [ ] **Step 4: Run `src/game/save.test.ts` to verify pass**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/save.test.ts; npm run typecheck; npm run lint; npm test`
Expected: PASS (all existing + 4 new tests green); the commit gate exits `0`.

- [ ] **Step 5: Commit Task 3**

```powershell
git add src/game/catalog.ts src/game/save.ts src/game/save.test.ts docs/verification/m2-rollback-procedure.md
git commit -m "M2 Stage 3: add 11-ID catalog, raw backup/restore helpers, and rollback procedure"
```

---

### Task 4: Separately Versioned Preferences Repository (`starstep-prefs-v1`) & Audio Volume

**Files:**
- Create: `src/game/prefs.ts`
- Create: `src/game/prefs.test.ts`
- Modify: `src/game/audio.ts` (gain paths in `tone`, `call`, `mouth`)
- Modify: `package.json` (`test:game` script)

**Interfaces:**
- Consumes: `Storage` port pattern from `src/game/save.ts`.
- Produces:
  - `PREFS_KEY = "starstep-prefs-v1"`
  - `PrefsV1 = { v: 1; volume: number; reducedMotion: boolean; sensitivity: number }`
  - `DEFAULT_PREFS: Readonly<PrefsV1>` (`{ v: 1, volume: 1, reducedMotion: false, sensitivity: 1 }`)
  - `PrefsRepository` with `load(): { prefs: PrefsV1; status: "empty" | "loaded" | "unavailable" | "corrupt" | "unsupported"; warning: string | null }` and `save(next: PrefsV1): { ok: true; prefs: PrefsV1 } | { ok: false; warning: string }`
  - `setVolume(v: number): void` and `getVolume(): number` in `src/game/audio.ts` (clamped `[0, 1]`, multiplied into the `tone`/`call`/`mouth` gains that every `sfx` cue uses; `muted` still overrides independently).

- [ ] **Step 1: Write failing tests in `src/game/prefs.test.ts`**

Write tests verifying:
1. Empty storage loads `DEFAULT_PREFS` (`status: "empty"`, `warning: null`).
2. Valid round-trip persists and clamps `volume` to `[0, 1]` and `sensitivity` to `[0.4, 2.0]`, preserves `reducedMotion` boolean, and uses `PREFS_KEY` exclusively (never touches `starstep-save-v1`).
3. Corrupt JSON, wrong field types, and future version (`{"v":2,...}`) return `DEFAULT_PREFS` with warning and refuse overwrite (preserving raw payload verbatim).
4. Storage denial and silent discard return `{ ok: false, warning }` without reporting saved.
5. `setVolume(0.5)` / `getVolume()` clamps `[0, 1]` cleanly without altering `isMuted()`.

- [ ] **Step 2: Register `src/game/prefs.test.ts` in `package.json` (`test:game`) and run it to confirm failure**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/prefs.test.ts`
Expected: FAIL (`Cannot find module '@/game/prefs'`).

- [ ] **Step 3: Implement `src/game/prefs.ts` and add `setVolume`/`getVolume` in `src/game/audio.ts`**

Follow the exact re-read-before-write and read-back verification contract from `SaveRepository`. Clamp finite numbers (`volume`: `[0, 1]`, `sensitivity`: `[0.4, 2.0]`; reject `NaN`/`Infinity` as corrupt on load). Scale audio gains in `src/game/audio.ts` by `volume` (short-circuiting at `volume <= 0 || muted`).

- [ ] **Step 4: Run `src/game/prefs.test.ts` and `npm run typecheck` to verify pass**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/prefs.test.ts; npm run typecheck; npm run lint; npm test`
Expected: PASS; the commit gate exits `0`.

- [ ] **Step 5: Commit Task 4**

```powershell
git add src/game/prefs.ts src/game/prefs.test.ts src/game/audio.ts package.json
git commit -m "M2 Stage 3: add starstep-prefs-v1 preferences store and audio volume scaling"
```

---

### Task 5: Shared Pure Course-Rule Contracts (`src/game/course-rules.ts`)

**Files:**
- Create: `src/game/course-rules.ts`
- Create: `src/game/course-rules.test.ts`
- Modify: `package.json` (`test:game` script)

**Interfaces:**
- Consumes: `Aabb`, `Action` from `src/game/sim.ts` (`import type` only, so `sim.ts` can import this module without a runtime cycle); `RESTORE_FACADE` from `src/game/catalog.ts`.
- Produces (pure functions & state machines in `src/game/course-rules.ts`):
  - `CHECKPOINT_FEET_TOLERANCE = 0.08`
  - `RankedCheckpointDef = { id: string; rank: number; supportIndex: number; x: number; y: number; z: number; yaw: number; r: number }`
  - `evaluateCheckpoint(input: { mode: string; grounded: boolean; support: number; pos: { x: number; y: number; z: number }; halfY: number; halfX: number; currentRank: number; checkpoints: readonly RankedCheckpointDef[]; colliders: readonly Aabb[]; enemies?: readonly { x: number; y: number; z: number; alive: boolean }[] }): { activated: RankedCheckpointDef | null; reason: string }`
  - `LongJumpState = { status: "ready" | "attempt" | "qualified"; fromSupport: number; toSupport: number; retainAfterRecovery: boolean }`
  - `createLongJumpState(fromSupport: number, toSupport: number, retainAfterRecovery: boolean): LongJumpState`
  - `beginLongJumpAttempt(state: LongJumpState, launchSupport: number, launchAction: Action): LongJumpState` *(enters `"attempt"` only when `launchAction === "long"` and `launchSupport === state.fromSupport`; `launchSupport` is `p.support` for a grounded launch, the solid Pip just left for a coyote-window launch, and `-1` otherwise)*
  - `cancelLongJumpAttempt(state: LongJumpState, reason: "override" | "damage" | "respawn" | "reset"): LongJumpState` *(retains `"qualified"` on `"damage"`/`"respawn"` when `retainAfterRecovery === true`; always resets to `"ready"` on `"reset"`)*
  - `landLongJumpAttempt(state: LongJumpState, preLandAction: Action, landedSupport: number): { state: LongJumpState; justQualified: boolean }`
  - `WallPracticeState = { lastWall: number; distinctCount: number }` + `recordWallKick(state: WallPracticeState, wallSupport: number, allowedWalls: readonly [number, number]): { state: WallPracticeState; alternatingSuccess: boolean }`
  - `resolveTickInteraction(input: { crestEarnedThisTick: boolean; mode: string; interactPressed: boolean; portalEligible: boolean; doorEligible: boolean; transitionLocked: boolean }): "crest" | "portal" | "door" | "none"`
  - `ConfirmKind = "restart" | "return-hub" | "save-warning-return" | "crest-return"`
  - `PendingConfirm = { kind: ConfirmKind; token: number; hasUnsavedProgress: boolean; hasRunProgress: boolean }`
  - `hasRunProgress(input: { reds: number; redsCrestPending: boolean; masteryQualified: boolean; masteryCrestPending: boolean }): boolean` *(`(reds > 0 && redsCrestPending) || (masteryQualified && masteryCrestPending)`; `redsCrestPending` is `true` when the current course has a crest with `reds > 0` that is not in `found`)*
  - `SealProjection = { id: string; x: number; y: number; z: number; state: "inactive" | "pending" | "lit" }`
  - `projectRestoreSeals(manifest: readonly string[], found: ReadonlySet<string>, durableFound: ReadonlySet<string>): { beacon: "inactive" | "pending" | "lit"; seals: SealProjection[] }`

- [ ] **Step 1: Write failing unit tests in `src/game/course-rules.test.ts` pinning every D1/D2/D4/D5/D6 rule and all 5 Review Focus cases**

Required tests:
1. `evaluateCheckpoint`: activates `C1` (`rank 1`) then `C2` (`rank 2`) when grounded, support matches, `Math.abs(feetY - topY) <= 0.08`, inside radius, AABB clear; rejects `C2 → C1` downgrade, rejects airborne, rejects wrong support beneath deck, rejects `|feetY - topY| = 0.09 > 0.08`, rejects occupied/overlapping spawn AABB.
2. Long-jump attempt functions: `beginLongJumpAttempt(state, fromSupport, "long")` enters `"attempt"`, while `launchSupport === -1`, another support, or a `"run"`/`"jump"` launch stays `"ready"`; first landing on `toSupport` with `preLandAction === "long"` transitions to `"qualified"` (`justQualified: true`); walking around (`"run"`/`"jump"`), midair `"dive"`/`"pound"` override, landing on wrong support, or damage during flight cancels back to `"ready"`; once `"qualified"`, `retainAfterRecovery: true` survives `"damage"`/`"respawn"` and resets only on `"reset"`, whereas `retainAfterRecovery: false` resets on `"respawn"`.
3. `recordWallKick`: kicking `KP06 (13)` then `KP06 (13)` returns `alternatingSuccess: false`; kicking `KP06 (13)` then `KP07 (14)` returns `alternatingSuccess: true`; non-practice walls are ignored.
4. `resolveTickInteraction`: `crestEarnedThisTick: true` + `portalEligible: true` + `interactPressed: true` returns `"crest"` (crest wins same-tick tie); `transitionLocked: true` or `interactPressed: false` or `mode !== "play"` returns `"none"`.
5. `projectRestoreSeals`: generates exact 11 coordinates (`row 0: 6 tiles at Y=5.0, X=(i-2.5)*1.15`; `row 1: 5 tiles at Y=3.9, X=(i-2)*1.15`; all `Z=-11.88`); marks absent IDs `"inactive"`, in `found` only `"pending"`, in `durableFound` `"lit"`, and derives beacon state (`"lit"` if any durable, `"pending"` if only unsaved found, else `"inactive"`).
6. `hasRunProgress`: `{ reds: 3, redsCrestPending: true }` → `true`; `{ reds: 8, redsCrestPending: true }` (all reds held, crest not yet touched) → `true`; `{ reds: 5, redsCrestPending: false }` → `false`; `{ masteryQualified: true, masteryCrestPending: true }` → `true`; `{ masteryQualified: true, masteryCrestPending: false }` → `false`; all-zero input → `false` (unlisted fields are `0` / `false`).

- [ ] **Step 2: Register `src/game/course-rules.test.ts` in `package.json` (`test:game`) and run it to confirm failure**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/course-rules.test.ts`
Expected: FAIL (`Cannot find module '@/game/course-rules'`).

- [ ] **Step 3: Implement `src/game/course-rules.ts`**

Implement the pure deterministic functions above with exact `0.08` tolerance and `RESTORE_FACADE` geometry layout. Keep zero imports from Three.js, DOM, or `store.ts`.

- [ ] **Step 4: Run `src/game/course-rules.test.ts` and `npm run typecheck` to verify pass**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/course-rules.test.ts; npm run typecheck; npm run lint; npm test`
Expected: PASS; the commit gate exits `0`.

- [ ] **Step 5: Commit Task 5**

```powershell
git add src/game/course-rules.ts src/game/course-rules.test.ts package.json
git commit -m "M2 Stage 3: add pure course-rules contracts for checkpoints, mastery, priority, and seals"
```

---

### Task 6: Wire `durableFound`, `PrefsRepository`, Transition Idempotency & No-Coin-Halving into `Sim`, `Store`, `Bridge`, and `Game`

**Files:**
- Modify: `src/game/sim.ts` (`Sim` fields and constructor, `persist()`, `retrySave()`, look handling in `stepPlay()`, `damage()`, `pushHud()`)
- Modify: `src/game/store.ts` (`Hud`, `useHud`)
- Modify: `src/game/bridge.ts` (`GameApi`)
- Modify: `src/game/game.ts` (`Game` API wiring)
- Modify: `src/game/session.test.ts`

**Interfaces:**
- Consumes: `M2_CREST_MANIFEST` from `src/game/catalog.ts`; `PrefsRepository`, `PrefsV1` from `src/game/prefs.ts`; `PendingConfirm`, `ConfirmKind` from `src/game/course-rules.ts`; `setVolume` from `src/game/audio.ts`.
- Produces:
  - On `Sim`:
    - `durableFound: Set<string>` (refreshed ONLY from validated `saves.load()` or `saves.save().ok === true`)
    - `prefs: PrefsV1` + `prefsWarning: string | null` + `updatePrefs(patch: Partial<Omit<PrefsV1, "v">>): boolean`
    - `pendingConfirm: PendingConfirm | null` + `requestConfirm(kind: ConfirmKind): boolean` + `confirmPending(token: number, mode?: "execute" | "retry-save"): boolean` (strictly idempotent: stale or repeated token returns `false` and never executes twice) + `cancelConfirm(): void`
      *(`requestConfirm(kind)` returns `true` when it opened a confirmation and `false` when none is needed, so the caller transitions at once. While `saveWarning !== null`, `"return-hub"` and `"crest-return"` open as `"save-warning-return"`; otherwise a confirmation opens only when `hasRunProgress(...)` is `true`.)*
    - `continueFromCrest(): boolean` & `returnFromCrest(): boolean` (idempotent; wired in Stage 3, enforced as modal pause in Stage 5)
    - `damage()` restores `health = 8` on zero health **without** halving `player.coins` (removing `p.coins = Math.max(0, Math.floor(p.coins * 0.5))`)
    - `reducedMotion` clamps `this.shake = 0`; `sensitivity` scales look drag & stick look deltas
  - On `useHud` (`src/game/store.ts`): `durableFound: string[]`, `prefs: PrefsV1`, `prefsWarning: string | null`, `pendingConfirm: PendingConfirm | null`, `practiceCue: string | null`, `checkpointRank: number`, `masteryQualified: boolean`.
  - On `GameApi` (`src/game/bridge.ts` & `src/game/game.ts`): `continueFromCrest`, `returnFromCrest`, `confirmPending`, `cancelConfirm`, `updatePrefs`.

- [ ] **Step 1: Write failing runtime tests in `src/game/session.test.ts`**

Add tests pinning:
1. `"separates session found from confirmed durableFound across storage denial and retry"` — deny `localStorage.setItem`, collect a crest, assert `sim.found.has(id) === true`, `sim.durableFound.has(id) === false`, `sim.saveWarning !== null`; restore storage, call `sim.retrySave()`, assert `sim.durableFound.has(id) === true` and `sim.saveWarning === null`.
2. `"persists starstep-prefs-v1 independently of save, applies reducedMotion and sensitivity, and tolerates denial"` — update `volume`, `reducedMotion: true`, `sensitivity: 1.5`, reload fresh `Sim`, assert prefs persist while `starstep-save-v1` is untouched and `sim.shake === 0` under `reducedMotion`.
3. `"preserves coins on zero-health death recovery instead of halving"` — set `player.coins = 7`, inflict fatal damage, assert `player.health === 8` and `player.coins === 7`.
4. `"executes pending confirmation at most once (idempotent token guard)"` — in Meadow holding 2 red coins (run progress), `requestConfirm("return-hub")` returns `true`; invoke `confirmPending(token)` twice, assert first returns `true` and transitions to `keep`, second returns `false` with zero extra `load()` calls; holding only regular coins, `requestConfirm("return-hub")` returns `false` and leaves `pendingConfirm === null`.

- [ ] **Step 2: Run `src/game/session.test.ts` to confirm failure**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/session.test.ts`
Expected: FAIL (`durableFound`, `updatePrefs`, `confirmPending` missing; coins halved from `7` to `3`).

- [ ] **Step 3: Implement Stage 3 wiring in `src/game/sim.ts`, `src/game/store.ts`, `src/game/bridge.ts`, and `src/game/game.ts`**

- Pass `M2_CREST_MANIFEST` into `new SaveRepository(M2_CREST_MANIFEST)` in `Sim`.
- Initialize `this.durableFound = new Set(loaded.save.stars)` only when `loaded.warning === null`; update `this.durableFound` inside `persist()` **only** when `result.ok === true`.
- Load `PrefsRepository` in `Sim` constructor; call `setVolume(this.prefs.volume)`; scale look deltas by `this.prefs.sensitivity`; zero `this.shake` when `this.prefs.reducedMotion` is `true`.
- Remove the coin-halving line in `Sim.damage()` (`p.coins = Math.max(0, Math.floor(p.coins * 0.5))`).
- Add `pendingConfirm` with monotonically incrementing `confirmToken` so repeated clicks/presses cannot execute twice; keep Stage 3's timed `crestHold` untouched until Stage 5 so all historical M1 replays remain green at the Stage 3 boundary.
- Compute `hasRunProgress` from `this.reds`, whether the current course's reds crest is still unearned, and `masteryQualified` (always `false` until Task 10). Leave `pauseAction("restart" | "hub")` unconfirmed for now: Task 11 routes it through `requestConfirm()` together with V1 replay compatibility, because the historical replays use those pause-menu actions.

- [ ] **Step 4: Run full Stage 3 test, typecheck, and lint verification**

Run:
```powershell
npm run typecheck; npm run lint; npm test
```
Expected: All unit tests PASS (including `save.test.ts`, `prefs.test.ts`, `course-rules.test.ts`, `session.test.ts`, `geometry-m2.test.ts`, and verbatim 5,460-tick `replay.test.ts`); `typecheck` and `lint` exit `0`.

- [ ] **Step 5: Commit Stage 3 completion**

```powershell
git add src/game/sim.ts src/game/store.ts src/game/bridge.ts src/game/game.ts src/game/session.test.ts
git commit -m "M2 Stage 3: wire durableFound, prefs, idempotent confirmations, and no-coin-halving"
```

**Stage 3 Exit Gate:** All persistence, rollback, preferences, and pure course-rule suites pass; `emberRoute` still passes verbatim; `npm run typecheck`, `npm run lint`, and `npm test` exit `0`.

---

## Stage 4 — Skykeep B1

### Task 7: Skykeep New Objectives (`keep-courtyard`, `keep-lookout`), Cue `N` & `0/1/3` Gate Verification

**Files:**
- Modify: `src/game/levels.ts` (`Prop`, `keep.stars`, `keep.cues`, `keep.props`)
- Modify: `src/game/replay.test.ts` (the all-eight `emberRoute` test's `expected` list: pin it to `LEGACY_M1_CREST_IDS` without weakening any assertion)
- Create: `src/game/skykeep-b1.test.ts`
- Modify: `package.json` (`test:game` script)

**Interfaces:**
- Consumes: `LEGACY_M1_CREST_IDS` from `src/game/catalog.ts`; `Sim`, `Input`, `runReplay` from `src/game/*`.
- Produces: Skykeep stars `keep-courtyard` (`"The Courtyard Trail"`, `(-9.5, 1.5, 14.5)`) and `keep-lookout` (`"Lookout Lesson"`, `(14, 3.55, 10.6)`), cue `N` (`"Meadow Rise · follow the path left of the fountain."` at `(0, 13.6, r: 2.8)`), and non-solid props `{ k: "marker", kind: "direction" | "stripe" | "wall-cue", ... }` in `Prop` union.

- [ ] **Step 1: Write failing Skykeep route & gate tests in `src/game/skykeep-b1.test.ts`**

Required tests covering `SK-R01`, `SK-R02`, `SK-R03`, `SK-R04`, and `SK-05`:
1. `"SK-R01: first arrival triggers cue N and enters Meadow Rise with 0 crests via west fountain bypass"` — walks from spawn `(0, 2.1, 16)` through `N` (`tip` equals `"Meadow Rise · follow the path left of the fountain."`), bypasses `K03` west, presses `KeyG` at `G1 (-8, 1, -9.2)`, asserts `sim.level.id === "meadow"`.
2. `"SK-R02 & SK-R04: fresh-save legal inputs collect keep-courtyard and keep-lookout and survive reload"` — legal key inputs collect `keep-courtyard` at `(-9.5, 1.5, 14.5)` and climb `KP01→KP02→KP03` to collect `keep-lookout` at `(14, 3.55, 10.6)`; fresh `new Sim()` preserves both in `found` and `durableFound`.
3. `"SK-05: preserves 0/1/3 gate thresholds including 3 hub crests unlocking Ember Stair before Meadow"` — with `0` crests only Meadow opens; with `keep-courtyard` (`1`) Ring Isles opens and Ember rejects; with `keep-roof + keep-courtyard + keep-lookout` (`3`, zero Meadow crests) Ember Stair opens (`D3` accepted consequence).

- [ ] **Step 2: Register `src/game/skykeep-b1.test.ts` in `package.json` (`test:game`) and run it to confirm failure**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/skykeep-b1.test.ts`
Expected: FAIL (`keep-courtyard`, `keep-lookout`, and cue `N` not present in `LEVELS.keep`).

- [ ] **Step 3: Add `keep-courtyard`, `keep-lookout`, cue `N`, and non-solid markers to `LEVELS.keep` in `src/game/levels.ts`, and pin the all-eight replay test to `LEGACY_M1_CREST_IDS`**

- Append `keep-courtyard` and `keep-lookout` to `keep.stars` after `keep-roof`.
- Add `keep.cues = [{ id: "keep-meadow-dir", text: "Meadow Rise · follow the path left of the fountain.", x: 0, z: 13.6, r: 2.8 }]`.
- Add non-solid marker props for `N (0, 0.015, 13.6)`, `J0 (19.5, 0.765, 17)`, `J1 (19.5, 0.765, 15.84)`, `J2 (19.5, 0.765, 12)`, `W (19.8, 0.02, 4.1)` (keep the remaining props and the `0/1/3` doors unchanged; Task 1 already moved the tree that `KP05` covers).
- In `src/game/replay.test.ts`, replace `ALL_STARS.map((crest) => crest.id)` in the all-eight replay test with `[...LEGACY_M1_CREST_IDS]` (imported from `@/game/catalog`) so the historical 8-crest `emberRoute` test continues asserting all 8 original IDs and exact ticks `[583, 1463, 1941, 2682, 3809, 4200, 5077, 5389]` without weakening any check.

- [ ] **Step 4: Run Skykeep and historical replay tests to verify pass**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/skykeep-b1.test.ts src/game/replay.test.ts; npm run typecheck; npm run lint; npm test`
Expected: PASS (both suites green; `emberRoute` exact 8 ticks unchanged); the commit gate exits `0`.

- [ ] **Step 5: Commit Task 7**

```powershell
git add src/game/levels.ts src/game/skykeep-b1.test.ts src/game/replay.test.ts package.json
git commit -m "M2 Stage 4: add Skykeep courtyard/lookout crests, directional cue N, and gate tests"
```

---

### Task 8: Skykeep Practice Feedback (`KP04→KP05`, `KP06/KP07`) & Read-Only 11-Seal Restoration Facade

**Files:**
- Modify: `src/game/sim.ts` (`stepPlay()`, `tryJump()`, `damage()`, `respawn()`, `load()`: feed the long-jump attempt functions and `recordWallKick` ahead of `onLand()`, emit non-durable `practiceCue`)
- Modify: `src/game/render.ts` (`World.load()`, `World.addProp()`, `World.sync()`, `World.disposeLevel()`: render non-solid `marker` props and 11-seal facade + beacon on `K01` at `facadeZ = -11.88`)
- Modify: `src/game/skykeep-b1.test.ts`
- Modify: `src/game/resources.test.ts`

**Interfaces:**
- Consumes: `createLongJumpState`, `beginLongJumpAttempt`, `cancelLongJumpAttempt`, `landLongJumpAttempt`, `recordWallKick`, `projectRestoreSeals` from `src/game/course-rules.ts`; `M2_CREST_MANIFEST`, `RESTORE_FACADE` from `src/game/catalog.ts`; `disposeOwned` from `src/game/resources.ts`.
- Produces:
  - Non-durable `sim.practiceCue: string | null` (timed brief visual cue + `sfx.ready()` on valid `KP04→KP05` long jump or `KP06↔KP07` alternating wall kick; zero save writes).
  - `Sim.coyoteSupport: number`, the last grounded support index, used to credit coyote-window launches (reused by Task 10).
  - Read-only `World` facade seal meshes synced from `projectRestoreSeals(M2_CREST_MANIFEST, sim.found, sim.durableFound)` on `keep` load and `sync()`.

- [ ] **Step 1: Write failing tests in `src/game/skykeep-b1.test.ts` and `src/game/resources.test.ts`**

Add to `src/game/skykeep-b1.test.ts`:
1. `"SK-R05: KP04->KP05 long-jump triggers non-durable feedback; walk-around, normal jump, and dive override refuse"` — executes actual grounded `long` launch from `KP04 (11)` to `KP05 (12)` and asserts `practiceCue` fires once, `SaveRepository` receives zero writes, and fresh reload has no practice flag; a second run that launches in the coyote window just past `KP04`'s south edge (launch tick `grounded === false`, `support === -1`, `action` becomes `"long"`) also fires `practiceCue` once; repeats with (a) walking around via `K00`, (b) normal `"jump"`, and (c) `"long"` overridden midair with `"dive"`/`"pound"` — asserting `practiceCue === null` in all three refusal cases.
2. `"SK-R06: KP06/KP07 wall practice fires on alternating wall kicks and refuses same-wall mashing"` — wall kick off `KP06 (13)` then `KP07 (14)` triggers feedback; repeated kicks on `KP06 (13)` only do not.
3. `"SK-06: Skykeep 11-seal restoration reflects inactive, pending (denied save), and lit (confirmed read-back) states"` — verifies `projectRestoreSeals(M2_CREST_MANIFEST, sim.found, sim.durableFound)` transitions `inactive → pending` when storage write fails (warning visible, no lit insert) and `pending → lit` after `retrySave()` succeeds, surviving reload.

Add to `src/game/resources.test.ts`:
- Assert Skykeep facade seals, beacon, and non-solid marker props are created inside owned level resources and leave zero leaked geometries/materials across repeated `keep ↔ meadow` transitions.

- [ ] **Step 2: Run `skykeep-b1.test.ts` and `resources.test.ts` to confirm failure**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/skykeep-b1.test.ts src/game/resources.test.ts`
Expected: FAIL (`practiceCue` stays `null` on `KP04→KP05` / `KP06↔KP07`).

- [ ] **Step 3: Wire practice trackers in `src/game/sim.ts` and render markers + 11-seal facade in `src/game/render.ts`**

- In `Sim.stepPlay()`, where `p.coyote` is refreshed while grounded, also record `this.coyoteSupport = p.support`. In `Sim.tryJump()`, when `p.action` becomes `"long"`, call `beginLongJumpAttempt(state, p.grounded ? p.support : this.coyoteSupport, "long")` before `tryJump()` clears grounding and `p.coyote`; on a `"wall"` kick in `keep`, feed `recordWallKick(state, this.contactWall, [13, 14])`.
- In `Sim.stepPlay()`: feed `cancelLongJumpAttempt(..., "override")` when `"dive"` or `"pound"` triggers; feed `landLongJumpAttempt` **immediately before** `this.onLand()` resets `p.action`!
- In `Sim.damage()` / `respawn()` / `load()`: call `cancelLongJumpAttempt` (`"damage"`, `"respawn"`, `"reset"`).
- In `World.load()` / `sync()` (`src/game/render.ts`): mount 11 non-solid tiles (`0.78 × 0.78`) and beacon (`(0, 6.3, -11.88)`) on `K01` at `Z = -11.88` with distinct matte stone (`inactive`), amber outline (`pending`), and brass (`lit`) materials derived solely from `projectRestoreSeals`; render non-solid `marker` props (`N`, `J0..J2`, `W`); ensure all meshes attach to `this.levelRoot` and reuse cached materials or dispose cleanly via `disposeLevel()`.

- [ ] **Step 4: Run full Stage 4 test, typecheck, and lint verification**

Run:
```powershell
npm run typecheck; npm run lint; npm test
```
Expected: All tests PASS (`skykeep-b1.test.ts`, `resources.test.ts`, `replay.test.ts` verbatim 8 ticks, `geometry-m2.test.ts`, `save.test.ts`, `prefs.test.ts`, `course-rules.test.ts`); `typecheck` and `lint` exit `0`.

- [ ] **Step 5: Commit Stage 4 completion**

```powershell
git add src/game/sim.ts src/game/render.ts src/game/skykeep-b1.test.ts src/game/resources.test.ts
git commit -m "M2 Stage 4: add Skykeep practice feedback and read-only 11-seal facade restoration"
```

**Stage 4 Exit Gate:** `SK-R01..SK-R06`, `SK-05`, `SK-06`, resource disposal, and historical M1 8-crest replay all pass; `npm run typecheck`, `npm run lint`, and `npm test` exit `0`.

---

## Stage 5 — Meadow Rise B1 & Course Lifecycle

### Task 9: Ranked Monotonic Checkpoints (`0/C1/C2`), `0.08 u` Tolerance Validation & Run-State Recovery

**Files:**
- Modify: `src/game/levels.ts` (`CheckpointDef` adds `id`, `rank`, `supportIndex`; `meadow.checkpoints` adds `C1` rank `1` + `C2` rank `2`; `clouds.checkpoints` and `ember.checkpoints` get rank `1`)
- Modify: `src/game/sim.ts` (`checkpoint` field, `load()`, `touchCheckpoints()`: `checkpointRank`, `evaluateCheckpoint`, safe fallback, single run-only cue)
- Create: `src/game/meadow-b1.test.ts`
- Modify: `package.json` (`test:game` script)

**Interfaces:**
- Consumes: `evaluateCheckpoint`, `CHECKPOINT_FEET_TOLERANCE`, `RankedCheckpointDef` from `src/game/course-rules.ts`.
- Produces: Ranked checkpoints on Meadow (`C1` rank `1`, support `0`, `(0, 0.95, 6.8)`, `r: 2.0`; `C2` rank `2`, support `2`, `(0, 3.1, -9)`, `r: 3.2`), Ring Isles (`rank: 1`, support `3`), and Ember Stair (`rank: 1`, support `7`); `sim.checkpointRank` (`0 | 1 | 2`).

- [ ] **Step 1: Write failing Meadow checkpoint & recovery tests in `src/game/meadow-b1.test.ts`**

Required tests covering `MR-05` and `MR-06`:
1. `"MR-05: activates C1 (rank 1) then C2 (rank 2) monotonically and never downgrades on revisiting C1"` — walks grounded on `M00` into `C1` → `checkpointRank === 1`, cue emitted once; ascends to `M02` grounded into `C2` → `checkpointRank === 2`, cue emitted once; returns grounded to `C1` → `checkpointRank` stays `2` and `checkpoint` remains `C2`.
2. `"MR-05: validates 0.08 u feet tolerance against actual simulation without changing global collision tolerances"` — settles Pip naturally via `sim.step()` on `M00` (`top = 0`) and `M02` (`top = 2.15`), asserts `Math.abs((pos.y - TUNE.halfY) - topY) <= 0.08` and activates cleanly; lifts Pip airborne (`y = topY + TUNE.halfY + 0.15`, `!grounded`) or places Pip on wrong support inside horizontal radius and asserts zero activation.
3. `"MR-05: S, C1, and C2 spawns stay clear of enemy patrols across full patrol period"` — steps Meadow across full patrol cycle of `me1..me4` (`300` ticks) and verifies `S`, `C1`, and `C2` never overlap any enemy AABB at respawn.
4. `"MR-06: fall and zero-health recovery preserve regular coins, red coins, defeated enemies, checkpoint rank, and earned crests; restart/leave reset run state only"` — collects coins + red coins, defeats `me1`, activates `C1`, falls below `killY` and also drops health to `0`; asserts `coins`, `reds`, `!me1.alive`, `checkpointRank === 1`, and `found` are all preserved; then calls `restart()` and asserts `coins === 0`, `reds === 0`, `me1.alive === true`, `checkpointRank === 0`, while `found` remains intact.

- [ ] **Step 2: Register `src/game/meadow-b1.test.ts` in `package.json` (`test:game`) and run it to confirm failure**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/meadow-b1.test.ts`
Expected: FAIL (`C1` missing, `checkpointRank` not tracked, airborne/unranked checkpoints overwrite).

- [ ] **Step 3: Update `CheckpointDef` in `src/game/levels.ts` and wire `evaluateCheckpoint` in `src/game/sim.ts`**

- Add `C1` (`{ id: "meadow-c1", rank: 1, supportIndex: 0, x: 0, y: 0.95, z: 6.8, yaw: 0, r: 2.0 }`) and update `C2` (`{ id: "meadow-c2", rank: 2, supportIndex: 2, x: 0, y: 3.1, z: -9, yaw: 0, r: 3.2 }`) in `meadow.checkpoints`; add `id`, `rank: 1`, `supportIndex` to `clouds` (`3`) and `ember` (`7`) checkpoints.
- In `Sim`: track `checkpointRank = 0`, reset to `0` in `load()`, replace `touchCheckpoints()` with `evaluateCheckpoint(...)`, emit one non-durable cue (`"Checkpoint reached"`) + `sfx.ready()` on rank advance, never persist checkpoint to `SaveRepository`, and fall back to last safe checkpoint / course spawn if a runtime spawn safety check ever fails.

- [ ] **Step 4: Run `src/game/meadow-b1.test.ts` and the commit gate to verify pass**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/meadow-b1.test.ts; npm run typecheck; npm run lint; npm test`
Expected: PASS (all 4 tests green); the commit gate exits `0` with the four historical route tests, `collision.test.ts` (`13` episodes) and the `emberRoute` ticks unchanged. No historical route respawns after reaching a checkpoint, so the stricter activation rule must not move any tick.

- [ ] **Step 5: Commit Task 9**

```powershell
git add src/game/levels.ts src/game/sim.ts src/game/meadow-b1.test.ts package.json
git commit -m "M2 Stage 5: wire monotonic ranked checkpoints and run-state recovery"
```

---

### Task 10: Meadow Timber Trail Mastery (`meadow-mastery` Qualification `MP03 → MP04`)

**Files:**
- Modify: `src/game/levels.ts` (`StarDef` optional `requiresMastery?: boolean; requiredSupportIndex?: number`, add `meadow-mastery`, mastery stripes `J0..J3`, and mastery cue)
- Modify: `src/game/sim.ts` (`load()`, `stepPlay()`, `touchStars()`: Meadow long-jump state `createLongJumpState(19, 20, true)`, resolved before `onLand()` and before `touchStars()`, enforcing grounded `support === 20` + `masteryQualified`)
- Modify: `src/game/render.ts` (star meshes in `World.load()`, star visibility in `World.sync()`: hide `meadow-mastery` until qualified or already found; render `J0..J3` stripes)
- Modify: `src/game/meadow-b1.test.ts`

**Interfaces:**
- Consumes: `createLongJumpState`, `beginLongJumpAttempt`, `cancelLongJumpAttempt`, `landLongJumpAttempt` from `src/game/course-rules.ts`; `Sim.coyoteSupport` launch attribution from Task 8; `MP03` (`19`) & `MP04` (`20`) from Task 1; `M2_CREST_MANIFEST` from `src/game/catalog.ts`.
- Produces: `meadow-mastery` (`"Timber Trail"`, `(15.3, 3.55, 6.4)`) with `sim.masteryQualified: boolean` exposed to `useHud` and `World`.

- [ ] **Step 1: Write failing Meadow mastery tests in `src/game/meadow-b1.test.ts`**

Required tests covering `MR-02`, `MR-03`, and `MR-04`:
1. `"MR-02: legal fresh-save Timber Trail route crosses MP03->MP04 via long jump, qualifies, collects meadow-mastery once, and reloads"` — from fresh save in Meadow, traverses `M00→MP00→MP01→MP02→MP03`, performs grounded `long` jump landing first on `MP04 (20)`, asserts `masteryQualified === true`, `found.has("meadow-mastery") === true`, `durableFound.has("meadow-mastery") === true`, and reload retains it.
2. `"MR-03: rejects shortcuts (M14 direct, ground bypass, normal jump, dive/pound override, midair damage, airborne hover, stale flag after restart)"` — tests all 7 refusal cases and confirms `meadow-mastery` stays uncollected; then performs a clean retry from `MP03` and confirms acquisition succeeds.
3. `"MR-04: varied run-up/takeoff timings, missed-jump catch apron recovery, and qualification survival across ordinary recovery"` — tests early/late takeoff (including a coyote-window launch just past `MP03`'s edge, launch tick `grounded === false`, `support === -1`, which qualifies) and partial stick, verifies missed jump lands safely on `MP00`/`MP00B`; verifies once `masteryQualified === true` (before pickup), falling/recovering preserves `masteryQualified === true`, while `restart()` or leaving clears it to `false`.
4. `"keeps the crest catalog and level crests in sync"` — `new Set(M2_CREST_MANIFEST)` deep-equals `new Set(ALL_STARS.map((s) => s.id))`, both of size `11`.

- [ ] **Step 2: Run `src/game/meadow-b1.test.ts` to confirm failure**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/meadow-b1.test.ts`
Expected: FAIL (`meadow-mastery` missing, `masteryQualified` not implemented).

- [ ] **Step 3: Add `meadow-mastery` & `J0..J3` in `src/game/levels.ts`, wire Meadow mastery tracker in `src/game/sim.ts`, and gate star visibility in `src/game/render.ts`**

- Append `{ id: "meadow-mastery", name: "Timber Trail", x: 15.3, y: 3.55, z: 6.4, requiresMastery: true, requiredSupportIndex: 20 }` to `meadow.stars`, plus cue `{ id: "meadow-mastery-cue", text: "Long jump from the launch stripe to the marked deck.", x: 15.3, z: 11.4, r: 2.2 }` and non-solid stripe props `J0 (15.3, 2.265, 11)`, `J1 (15.3, 2.265, 9.84)`, `J2 (15.3, 2.265, 5.97)`, `J3 (15.3, 2.265, 3.6)`.
- In `Sim`: create `createLongJumpState(19, 20, true)` in `load()` when `level.id === "meadow"`, and start attempts with Task 8's launch attribution (`p.grounded ? p.support : this.coyoteSupport`); resolve `landLongJumpAttempt` **before** `this.onLand()` resets `p.action` and **before** `this.touchStars()` runs, so a qualified landing already within `1.12 u` collects cleanly in the same tick; in `touchStars()`, skip a `requiresMastery` star unless `this.masteryQualified && p.grounded && p.support === s.requiredSupportIndex`.
- In `World.sync()`: hide a `requiresMastery` star mesh until `sim.masteryQualified || s.got`.

- [ ] **Step 4: Run `src/game/meadow-b1.test.ts` and `npm run typecheck` to verify pass**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/meadow-b1.test.ts; npm run typecheck; npm run lint; npm test`
Expected: PASS; the commit gate exits `0`.

- [ ] **Step 5: Commit Task 10**

```powershell
git add src/game/levels.ts src/game/sim.ts src/game/render.ts src/game/meadow-b1.test.ts
git commit -m "M2 Stage 5: add Meadow Timber Trail mastery qualification and gating"
```

---

### Task 11: Paused Crest Celebration, Return Portal `P`, Interaction Priority & Versioned M2 Legal Replays

**Files:**
- Modify: `src/game/levels.ts` (`Level` gains optional `returnPortal`; configure Meadow `P` at anchor `[3.5, 4.35, -17]`, base `[3.5, 3.4, -17]`, `supportIndex: 3`, `requiredCrest: "meadow-summit"`)
- Modify: `src/game/sim.ts` (`resume()`, `pause()`, `pauseAction()`, `restart()`, `hub()`, `step()`, `stepPlay()`, `touchStars()`, `touchDoors()`, `pushHud()`: paused `"crest"` mode with explicit Continue/Return, return portal `P`, `resolveTickInteraction`, confirmation & `saveWarning` Stay/Retry/Return-with-warning flow, `cancelAll()` on transitions)
- Modify: `src/game/render.ts` (`World.load()`, `World.sync()`: render non-solid return portal marker `P` on `M03` once `meadow-summit` is earned)
- Modify: `src/game/diagnostics.ts` (`Replay`, `runReplay()`: accept `manifestVersion: 2` replays with explicit commands, and add V1 replay compatibility so every `manifestVersion: 1` replay stays tick-exact)
- Modify: `src/components/game-overlay.tsx` (`CrestCard`, `PauseCard`, `SaveNotice` — Stage 5 functional graybox buttons on `CrestCard` Continue/Return, Pause Restart/Return confirm dialog, and `saveWarning` Stay/Retry/Return-with-warning choices; full B3 polish stays in Stage 6)
- Create: `src/game/m2-routes.ts` (versioned M2 legal replay fixtures covering `SK-R01..SK-R06`, `MR-R01..MR-R05`, and full 11/11 campaign with explicit `continue` / `return` commands)
- Create: `src/game/m2-replay.test.ts`
- Modify: `src/game/meadow-b1.test.ts`, `src/game/replay.test.ts` (new tests only), `package.json` (`test:game` script)

**Interfaces:**
- Consumes: `resolveTickInteraction`, `PendingConfirm` from `src/game/course-rules.ts`; `requestConfirm`, `confirmPending`, `cancelConfirm`, `continueFromCrest`, `returnFromCrest` on `Sim` (Task 6); `GameApi` from `src/game/bridge.ts`.
- Produces:
  - `ReturnPortalDef = { anchor: [number, number, number]; base: [number, number, number]; requiredCrest: string; supportIndex: number; radius: number; verticalTol: number; destination: CourseId }` on `Level`.
  - `Replay = ReplayV1 | ReplayV2` in `src/game/diagnostics.ts`: `ReplayV1` is today's type unchanged (`manifestVersion: 1`, per-tick `menu?: "resume" | "restart" | "hub"`); `ReplayV2` has `manifestVersion: 2` and per-tick `menu?` plus `command?: "continue" | "return" | "confirm" | "stay" | "retry-save"`. Versioned M2 fixtures live in `src/game/m2-routes.ts`, tested by `src/game/m2-replay.test.ts`.
  - V1 replay compatibility in `runReplay()`, for `manifestVersion: 1` only: (a) when a tick moves `sim.mode` from `"play"` to `"crest"`, start a shadow hold at `1.15` and subtract `1 / 60` after each later `sim.step()` taken in `"crest"` mode (the M1 `crestHold` loop); on the tick it reaches `<= 0`, call `sim.continueFromCrest()` right after `sim.step()` and before the runner's existing mode-change `input.cancelAll()` check. M1 celebrations last exactly `69` ticks (`emberRoute`: crest at tick `583`, play again at `652`). (b) When a recorded pause-menu `"hub"` or `"restart"` opens `sim.pendingConfirm`, call `sim.confirmPending(token, "execute")` in the same tick. Recorded keys still reach `Input` unchanged, and gameplay code gets no replay-only branches.
  - Held-input protection (`D5` row 7) reuses the existing cancel on mode or course change in `Game` (`cancelContext()`) and `runReplay()` (`input.cancelAll()`): Continue, Return and confirmed transitions must change `sim.mode` or the course in the same call so that protection fires. Do not add a separate input latch to `Sim`.

- [ ] **Step 1: Write failing tests in `src/game/meadow-b1.test.ts` and `src/game/m2-replay.test.ts` covering every D5 row**

Add to `src/game/meadow-b1.test.ts` (`MR-07` — all 8 D5 rows):
1. `"same-tick crest + portal interaction: crest wins and pauses gameplay without returning"` — places Pip touching a collectible crest inside portal `P` radius with `interactPressed: true` on the same tick; asserts `mode === "crest"`, `level.id === "meadow"`, and held interact cannot fire on next tick.
2. `"crest celebration keeps gameplay paused until explicit Continue or Return"` — steps 180 ticks after crest pickup without input; asserts `mode === "crest"` and `sim.time` / moving platforms stay frozen; `continueFromCrest()` resumes `"play"` in Meadow; `returnFromCrest()` transitions to `"keep"` at `(0, 2.1, 16)`, `yaw: 0`.
3. `"return portal P requires meadow-summit, play mode, grounded M03, distance <1.85, |y-4.35|<0.75, and fresh interact edge"` — verifies inactive before `meadow-summit`, rejects airborne, rejects held `KeyG`, accepts fresh `KeyG` once eligible, transitions to Skykeep spawn `(0, 2.1, 16)`, `yaw: 0`, resetting run state only.
4. `"run progress requires confirmation and repeated confirmation is idempotent"` — holding 3 of 8 Meadow red coins (reds crest unearned), portal `P`, pause Return and Restart each open `pendingConfirm`, and so does Timber Trail qualified with `meadow-mastery` uncollected; holding only regular coins with `me1` defeated and `C1` reached, each transitions immediately with no confirmation; cancelling preserves the run; confirming twice executes once.
5. `"saveWarning offers Stay / Retry / Return with warning, preserving unsaved session progress in memory without claiming durability"` — denies storage, collects `meadow-summit`, triggers return; asserts `pendingConfirm.kind === "save-warning-return"`; `cancelConfirm()` (Stay) keeps player in Meadow; failed `confirmPending(token, "retry-save")` keeps warning and token active; `confirmPending(token, "execute")` (Return with warning) loads Skykeep with `found.has("meadow-summit") === true`, `durableFound.has("meadow-summit") === false`, `saveWarning !== null`, and Skykeep facade seal in `"pending"` state.

Create `src/game/m2-replay.test.ts`:
- Legal deterministic M2 replays from empty save collecting all 7 slice crests (`keep-roof`, `keep-courtyard`, `keep-lookout`, `meadow-summit`, `meadow-secret`, `meadow-reds`, `meadow-mastery`) + 4 inherited crests (`clouds-far`, `clouds-reds`, `ember-vault`, `ember-reds`) = **11/11 unique crests**, verifying gate counts, red counts (`8/8`), explicit Continue/Return commands, Skykeep return spawn `(0, 2.1, 16)`, `saveWarning === null`, and full reload preservation.

Add to `src/game/replay.test.ts` (leave every existing assertion unchanged):
- `"V1 compatibility resumes play on the M1 expiry tick"` — observe `emberRoute`: the first `"play"`→`"crest"` change is at tick `583` and the next `"crest"`→`"play"` change at tick `652`; over the whole run there are `552` crest ticks (8 × 69) and `4,902` play ticks.
- `"M2 celebration stays paused without the V1 runner"` — a directly driven `Sim` that collects a crest stays in `"crest"` for `600` ticks with `sim.time` frozen, until `continueFromCrest()`.

- [ ] **Step 2: Register `src/game/m2-replay.test.ts` in `package.json` (`test:game`) and run tests to confirm failure**

Run: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/meadow-b1.test.ts src/game/m2-replay.test.ts src/game/replay.test.ts`
Expected: FAIL (`crest` auto-exits after 1.15 s, portal `P` missing, `m2-routes.ts` missing, `manifestVersion: 2` rejected). The new V1-compatibility test already passes because it records M1 behavior; it must still pass after Step 3.

- [ ] **Step 3: Implement return portal `P`, paused crest celebration, D5 priority/confirm flow, graybox overlay wiring, and versioned M2 replays**

- Add `returnPortal` to `Level` and `meadow` in `src/game/levels.ts`.
- In `src/game/sim.ts`:
  - Remove timed `crestHold` auto-resume in `step()`; keep `mode === "crest"` paused until explicit `continueFromCrest()` or `returnFromCrest()` (or `pause()`).
  - In `stepPlay()`: keep `touchStars()` ahead of portal/door checks and pass `crestEarnedThisTick` into `resolveTickInteraction(...)`; when `"portal"` fires, call `requestConfirm("return-hub")`, and when it returns `false` transition at once to `keep` `(0, 2.1, 16)`, `yaw: 0`, resetting run state.
  - Route `pauseAction("restart" | "hub")` through `requestConfirm()` too (`D5` row 6 covers the pause menu).
  - In `src/game/diagnostics.ts`, add `ReplayV2` command dispatch and the V1 replay compatibility from Interfaces, without modifying the historical fixture files (`alpha-route.ts`, `meadow-route.ts`, `ring-route.ts`, `ember-route.ts`, `roof-route.ts`).
- In `src/game/replay.test.ts`: keep every existing assertion unchanged; the four route tests and the all-eight test must pass through V1 replay compatibility, next to the two new tests from Step 1. `src/game/m2-replay.test.ts` proves all 11/11 crests end-to-end with explicit Continue/Return commands.
- In `src/game/render.ts`: mount non-solid return portal beacon/ring at `(3.5, 3.4, -17)` visible when `sim.found.has("meadow-summit")`.
- In `src/components/game-overlay.tsx`: add functional `Continue` / `Return to Skykeep` buttons to `CrestCard`, explicit confirmation buttons when `hud.pendingConfirm !== null`, and `Stay` / `Retry save` / `Return with warning` actions when `saveWarning` is active.

- [ ] **Step 4: Run full Stage 5 verification gate**

Run:
```powershell
npm run typecheck; npm run lint; npm test; npm run asset:check; npm run camera:m2; npm run verify:m1
```
Expected:
- `npm run typecheck`: exit `0`.
- `npm run lint`: exit `0`.
- `npm test`: exit `0` (all script, lib, and game suites green, including `geometry-m2`, `save`, `prefs`, `course-rules`, `session`, `skykeep-b1`, `meadow-b1`, `m2-replay`, `replay`, `resources`, `collision`, `camera`), with the historical route tests and `collision.test.ts` (exactly `13` episodes) unchanged.
- `npm run asset:check`: exit `0` (`ok: true`).
- `npm run camera:m2`: exit `0` (26/26 viewport cases pass with `0` WP3 violations).
- `npm run verify:m1`: exit `0`; the camera summary covers the same `4,902` of `5,460` play ticks as the M1 baseline, with `0` near-plane violations.

- [ ] **Step 5: Commit Stage 5 completion**

```powershell
git add src/game/levels.ts src/game/sim.ts src/game/render.ts src/game/diagnostics.ts src/components/game-overlay.tsx src/game/meadow-b1.test.ts src/game/m2-routes.ts src/game/m2-replay.test.ts src/game/replay.test.ts package.json
git commit -m "M2 Stage 5: add paused crest celebration, Meadow return portal P, and versioned M2 replays"
```

**Stage 5 Exit Gate:** All 7 Skykeep + Meadow slice objectives and 4 inherited Ring/Ember objectives (11/11) are proven through deterministic legal replays; all D1–D8 contracts, WP3 camera invariants, and rollback/persistence safeguards are test-pinned; historical M1 replays, the 13-episode collision test and the M1 camera campaign audit are unchanged; ready to enter **Stage 6 (UI & graybox sign-off)**.
