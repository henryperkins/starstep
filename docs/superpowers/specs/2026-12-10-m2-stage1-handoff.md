# STARSTEP — M2 Vertical Slice Stage 1 Handoff & Design Lock

**Date:** 2026-12-10  
**Status:** Stage 0 complete (clean-checkout integration verified on `tooling/replay-diagnostics` at `7f29a07` reconciled with `main` `4336a44`, original dirty-checkout evidence retained separately); **Stage 1 design locked (`D1`–`D8` approved with explicit return-interaction and same-origin rollback safeguards)**. The Stages 2–5 entry gate was waived for implementation; formal M1 acceptance remains pending.\
**Spec lineage:** [STARSTEP-Roadmap.md](../../STARSTEP-Roadmap.md) (B1–B3), [STARSTEP-GDD.md](../../STARSTEP-GDD.md), [STARSTEP — M2 Vertical Slice.md](../../obsidian/STARSTEP%20%E2%80%94%20M2%20Vertical%20Slice.md), and the three indexed v0.3 preproduction packages in [docs/preproduction/index.json](../../preproduction/index.json).  
**Implementation plan (Stages 2–5):** [2026-12-10-m2-stage2-5-implementation-plan.md](../plans/2026-12-10-m2-stage2-5-implementation-plan.md).\
**Stage 1 lock record:** `D1`–`D8` approved by Henry Perkins on 2026-12-10. Review amendments approved the same day: coyote-window long-jump launches count (`D1`, `D2`); the run progress that Return or Restart must confirm is limited to red coins toward an unearned reds crest and uncollected Timber Trail qualification (`D5` row 6); Stage 2 moves the Skykeep tree that `KP05` covers; Stage 5 keeps historical replays tick-exact through V1 replay compatibility.

---

**Art-production supplement (2026-12-11):** [v0.4 ART-01–ART-06](../../preproduction/STARSTEP-Art-Production-Contract-v0.4.md) is approved direction, preserving D7/D8 and the historical Stage 2–5 waiver only. The current MR-KF01 is staging-only at pitch 0.22 with non-canonical Pip; D8 requires a corrected rest-pitch 0.32 canonical-proxy reference and explicit approval. The paired four-proxy specimen is distinct from actual production import certification. Use the [live crosswalk](../../preproduction/README.md#live-shot-id-crosswalk) for GEOM/ART evidence.

## 1. Stage 0 Verification Baseline (Executed Evidence)

No gameplay source files on `main` (`src/game/`, `src/components/`) were modified in Stage 0, and the full M1 gate remains unrun on this pass.

### 1.1 Indexed v0.3 Preproduction Archives

All three v0.3 archives are unpacked under `docs/preproduction/` and indexed with archive SHA-256 digests and pinned source revisions in [docs/preproduction/index.json](../../preproduction/index.json) ([README.md](../../preproduction/README.md)):

| Package | Revision | Archive SHA-256 | Bytes | Files | Pinned Source Revision | Unpacked Path |
|---|---:|---|---:|---:|---|---|
| Visual Production Bible | 0.3 | `49c4f8e547dec397b227fa6051bf8d18209a723dd40829abfc894ff6db984c1a` | 3,703,772 | 22 | `f402edb65b494533f80edca6b19a6d811c4b10f7` | `docs/preproduction/visual-bible-v0.3/` |
| Pip Character Package | 0.3 | `4690bf8c0e58a16c4c8e505113ca763c23ff625356f647972ef772b83a35ba72` | 1,073,512 | 23 | `f402edb65b494533f80edca6b19a6d811c4b10f7` | `docs/preproduction/pip-v0.3/` |
| Skykeep & Meadow Blueprints | 0.3 | `977bbdc2b5c558a948cff233a2e21d519cea6d91159a75aa54c976a3ad86d7d3` | 1,930,044 | 31 | `e50d04c6688f9ff3266243e9a24cc8b002cf8a60` *(baseline `939c03f`)* | `docs/preproduction/blueprints-v0.3/` |

> **Rebase requirement for Stage 2:** All three proposals predate WP3 (`8cca79b`). Stage 2 must preserve WP3's near-plane SAT frustum clipping (`visualSolidBoxes`), `< 0.55` close-wall hero hiding, and collider-only airborne `this.blob` landing indicator in `src/game/view-clip.ts` and `src/game/render.ts`.

### 1.2 Combined Dual-Overlay Geometry Check (`tooling/replay-diagnostics`)

Reusing the replay/blueprint tooling on `tooling/replay-diagnostics` (dual-overlay commit `9ecf5fa`, reconciled with `main` `4336a44` at `7f29a07c0bc19de19a4b2cb7b6a1063ff94fd209` and pushed to `origin/tooling/replay-diagnostics`), both v0.3 collision overlays were applied **simultaneously** against the unmodified 5,460-tick eight-crest legal replay (`emberRoute`) from a clean checkout (`checkoutDirty: false`):

- **Clean-checkout verification (`7f29a07`, `checkoutDirty: false`):**
  - `npm run typecheck` (exit `0`), `npm run lint` (exit `0`), `npm run asset:check` (exit `0`, `ok: true`, `findings: []`), `npm test` (exit `0`, **363/363 pass**: 211 scripts including `asset-contract-check.test.mjs`, 59 lib, 93 game including `course-validation.test.ts` and `replay-recording.test.ts`).
  - `npm run course:check` (0-arg catalog), single-overlay `keep`, single-overlay `meadow`, and combined `keep` + `meadow` all exited `0` with `checkoutDirty: false` and `ok: true`.
- **Overlays applied together:**
  - `keep`: 8 existing solids pinned (`K00..K07`) + 7 proposed solids (`KP01..KP07`), 0 new intersections.
  - `meadow`: 15 existing solids pinned (`M00..M14`) + 6 proposed solids (`MP00, MP00B, MP01..MP04`), 0 new intersections.
- **Comparison result:** `ok: true`, `originalReplayUnchanged: true`, `acquisitionsMatch: true`, `terminalSnapshotMatch: true`, `reloadFoundMatch: true`.
- **All 8 acquisition ticks matched baseline verbatim:** `meadow-summit` (583), `meadow-secret` (1463), `keep-roof` (1941), `meadow-reds` (2682), `clouds-far` (3809), `clouds-reds` (4200), `ember-vault` (5077), `ember-reds` (5389).
- **Terminal & reloaded state:** `Skykeep / play / health 8 / saveWarning null` at tick 5,460; fresh `Sim` reload preserved all 8 unique crest IDs.
- **Clean-checkout evidence artifacts (`7f29a07`):**
  - `../../../artifacts/game-qa/clean-7f29a07/combined-overlay-report.json` (`catalog-report.json`, `skykeep-report.json`, `meadow-report.json` alongside).
- **Retained original Stage 0 dirty-checkout evidence (`25843a1`, `checkoutDirty: true`):**
  - Preserved untouched at `../../../artifacts/game-qa/stage0-combined-overlay-report.json`.
- **Limitation:** Screens additive static collision geometry only. Does not verify new crests, mastery qualifiers, ranked checkpoints, return portals, rendered WebGL sightlines, or physical devices.

### 1.3 Asset-Contract Validation (`npm run asset:check`)

Implemented in [scripts/asset-contract-check.mjs](../../../scripts/asset-contract-check.mjs) with TDD unit coverage in [scripts/asset-contract-check.test.mjs](../../../scripts/asset-contract-check.test.mjs):

- **Inventory:** 63 total rows = **57 M2 IDs** (including `hero.pip`) + **6 deferred M3 IDs** (`terrain.cloud.crown`, `prop.cloud.wisp`, `prop.cloud.mover.rim`, `terrain.ember.basalt`, `prop.ember.lava.surface`, `prop.ember.wall.chevron`, all `stage = "M3 after scope lock"`, `budget_group = "future"`).
- **M2 ownership & budget groups:** `shared: 32`, `keep: 12`, `meadow: 11`, `area: 2`; every M2 `budget_group` maps to a positive allowance in `transfer-budgets.proposed.json`.
- **Transfer budgets:** Initial total = **3,000 kB** (≤ 3,000 kB GDD ceiling); Meadow uncached total = **4,000 kB** (≤ 4,000 kB GDD ceiling); `hero.pip` = **350 kB** across both Visual Bible and Pip contracts (`100 + 140 + 85 + 25 = 350`).
- **Pip contract agreement:** `hero.pip` (`public/assets/hero/pip.glb`), 27 acyclic named joints rooted at `root`, collider `[-0.32, -0.58, -0.32]..[0.32, 0.58, 0.32]`, `sole_y = -0.58`, 18 required clips matching `pip-animation-contract.csv` 1-to-1, 8,000 target / 12,000 ceiling triangles, 2 target / 3 ceiling material slots, ≤ 4 bone weights.
- **Cross-archive sync:** `blueprints-v0.3/references/visual-bible-asset-order-v0.3.csv` and `visual-bible-transfer-budgets-v0.3.json` match `visual-bible-v0.3/data/` byte-for-byte.
- **GLB measurements:** `status: "not_authored_yet"` for `public/assets/hero/pip.glb`. Binary glTF 2.0 inspection (`size`, `triangles`, `materials`, `joints`, `clips`) is wired and unit-tested against synthetic GLBs and becomes measurable once Stage 7 produces an authored `.glb`.

---

## 2. Camera Sightline Verification Matrix (13 Named Sightlines · 26 Viewport Cases)

Derived from `docs/preproduction/blueprints-v0.3/data/camera-sightline-evidence.json` (`FOV 52°`, `near 0.12`, `far 240`). Stage 2/6 must reproduce all **26 viewport cases** at the recorded `640×360` and `390×844` sizes in the real Three.js renderer (the `1280×800` runtime view stays covered by the M1 campaign camera audit) with WP3 near-plane SAT checks (`nearRectIntersectsAabb === false`), HUD overlay clearance, and active mobile touch controls:

| # | Sightline ID | Scene | Target | Landscape (`640×360`) | Portrait (`390×844`) | Stage 2 / Stage 6 Runtime Review Action |
|---:|---|---|---|---|---|---|
| 1 | `SK-V01` | Skykeep / arrival | Meadow gate center | Clear (`inFrame: true`) | **Outside viewport** (`inFrame: false`) | Verify directional cue `N` at `(0, 0.015, 13.6)` guides players west around fountain `K03` |
| 2 | `SK-V01B` | Skykeep / west bypass | Meadow gate center | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify real renderer + HUD + fountain/arch props keep gate readable on west approach |
| 3 | `SK-V02` | Skykeep / crate approach | `K05` top center | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify crate stack silhouette & landing disc readability |
| 4 | `SK-V03` | Skykeep / roof approach | `K07` landing center | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify overhang clearance & roof landing disc |
| 5 | `SK-V04` | Skykeep / wall lesson | Wall-lane floor (`KP06`/`KP07`) | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify the `2.8 u` inner wall gap (`3.6 u` center spacing) clears WP3 near-plane in landscape & portrait |
| 6 | `SK-V05` | Skykeep / long-jump start | `KP05` landing | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify `Y = 0.75` raised pads & start/takeoff/landing markings (`J0..J2`) |
| 7 | `MR-V01` | Meadow / arrival | First terrace top | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify arrival orientation & `C1` early checkpoint visibility |
| 8 | `MR-V02` | Meadow / first terrace | First safe landing | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify terrace step readability & airborne landing disc |
| 9 | `MR-V03` | Meadow / red ascent | `M08` landing | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify timber red-coin loop spacing & depth cue |
| 10 | `MR-V04` | Meadow / hedge branch | `M06` safe shelf | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify hedge secret path framing & non-solid foliage separation |
| 11 | `MR-V05` | Meadow / summit return | Return interaction (`P`) | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify summit return portal `(3.5, 4.35, -17)` prompt & HUD separation |
| 12 | `MR-V06` | Meadow / mastery launch | `MP04` landing center | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify east annex seam, `MP03→MP04` `2.0 u` gap, `5.0 u` brake deck & catch apron `MP00B` |
| 13 | `MR-V07` | Meadow / recovery checkpoint | Summit terrace | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify `C2` respawn framing & immediate forward orientation |

---

## 3. Scoped M2 Architecture & Execution Boundaries (`B1 → B2 → B3`)

### 3.1 Subsystem Ownership

- **B1 — World, Gameplay & Lifecycle (`src/game/levels.ts`, `src/game/course-rules.ts`, `src/game/sim.ts`, `src/game/save.ts`):**
  - Append `KP01..KP07` and `MP00, MP00B, MP01..MP04` without altering the 23 pinned solids, and move the Skykeep tree at `(20, 0, 12)`, which `KP05` now covers, to `(22.5, 0, 8)` per the blueprint's `proposedPropRelocations` (art-only; trees have no collision).
  - Add 3 new crests (`keep-courtyard`, `keep-lookout`, `meadow-mastery`) for an 11-crest M2 development catalog (7 in the polished Skykeep + Meadow slice; Ring Isles & Ember Stair preserved as playable regression courses).
  - Remove death coin-halving (`sim.ts`), enforce monotonic checkpoints (`0 → C1 → C2`), ground-launch `long` mastery qualifier (`MP03 → MP04`), practice cues (`KP04→KP05`, `KP06/KP07`), return portal `P` with crest-over-portal tie priority, and read-only `durableFound` projection for the 11 Skykeep facade seals (`facadeZ = -11.88`).
  - Keep crest saves in `starstep-save-v1` (expanded 8 → 11 known IDs, preserving corrupt/future protection); defer `SaveV2` migration to M3 `C2`.
- **B2 — Asset Pipeline, Pip & Visual/Audio Production (`public/assets/manifest.json`, `src/game/assets.ts`, `src/game/pip-anim.ts`, `src/game/art-profiles.ts`, `src/game/render.ts`, `src/game/audio.ts`):**
  - Validate every authored GLB against `scripts/asset-contract-check.mjs` (`asset-order.csv`, `transfer-budgets.proposed.json`, `pip-asset-order.proposed.json`, `pip-rig-targets.proposed.json`, `pip-animation-contract.csv`).
  - Drive all 18 Pip clips strictly from authoritative `Sim` state/events; retain procedural `buildHero()` and procedural geometry fallbacks; dispose owned GPU resources via `src/game/resources.ts`.
  - Apply `art-profiles.proposed.json` (`keep`/`meadow` lighting, fog, shadow map, DPR caps) and shared SFX + optional area ambience.
  - **Stage 7 Environment Art Dependency:** Produce and approve the corrected **standalone Meadow Rise gameplay-scale reference** at rest pitch 0.32 with canonical Pip, actual clipped camera and permitted material treatment. MR-KF01 exists as staging only (pitch 0.22, non-canonical Pip); D8 remains open before final Meadow environment kits in Stage 7. This does **not** block Stage 2–6 grayboxing.
- **B3 — UI, Preferences & Onboarding (`src/game/prefs.ts`, `src/components/game-overlay.tsx`, `src/components/game/*`):**
  - Store basic settings (`volume`, `reducedMotion`, `sensitivity`) in a separately versioned `starstep-prefs-v1` key.
  - Ship Start/Continue title, ≤ 20% desktop HUD, Course Journal, skippable crest celebration + Continue/Return modal, restart/return confirmation (with Stay / Retry / Return when `saveWarning` is active), ≥ 44 CSS px touch targets, and color-independent cues.

### 3.2 Revised Stage 2–8 Gate Sequence

Persistence, objective registration, and shared course-rule contracts are established in **Stage 3** before adding new objectives, restoration states, or course lifecycle interactions in Stages 4–5:

| Stage | Package | Gate to Advance |
|---:|---|---|
| **2** | B1 — Geometry only | Append all 13 solids (`KP01..KP07`, `MP00, MP00B, MP01..MP04`) in order; untouched original 5,460-tick replay (`emberRoute`) matches all 8 acquisition ticks verbatim; seam/clearance & focused `KP04→KP05` / `MP03→MP04` crossing+brake fixtures pass; 26-case WebGL camera checks (`13 sightlines × 2 viewports`) reviewed with WP3 invariants intact; Skykeep tree moved from `(20, 0, 12)` to `(22.5, 0, 8)` and the `SK-V05` capture shows `KP05` clear |
| **3** | B1/B3 — Persistence & shared rules | Expand `starstep-save-v1` known-ID registry (8 → 11 IDs), add confirmed read-back `durableFound`, enforce same-origin rollback policy + isolated-origin raw backup/restore proof, add separately versioned `starstep-prefs-v1` (`volume`, `reducedMotion`, `sensitivity`), and implement shared `src/game/course-rules.ts` contracts (monotonic ranked checkpoints, grounded `long`-jump attempt/qualification, crest-over-portal tie priority, idempotent transition/confirm state, and no death coin-halving) |
| **4** | B1 — Skykeep | Add `keep-courtyard` and `keep-lookout`, directional cue `N`, optional non-durable practice feedback (`KP04→KP05`, `KP06/KP07`), read-only 11-seal facade restoration (`facadeZ = -11.88`) derived from `found` vs `durableFound`, and `0/1/3` gate presentation; legal routes `SK-R01..SK-R06` pass |
| **5** | B1 — Meadow | Wire ranked checkpoints (`0/C1/C2` with validated `0.08 u` contact tolerance), `meadow-mastery` qualification (`MP03→MP04`), no-coin-halving recovery, paused crest celebration with explicit Continue/Return, and return portal `P` with crest-over-portal priority, held-input rejection, idempotent confirmation, and Stay/Retry/Return-with-warning save-denial handling; legal routes `MR-R01..MR-R05` pass; historical M1 replays, the 13-episode collision test and the M1 camera campaign audit stay tick-exact |
| **6** | B3 — UI & graybox sign-off | Journal, Settings, Crest/Return/Confirm flows; all 11 crests (7 slice + 4 inherited Ring Isles/Ember Stair) playable on keyboard, controller, and touch; **graybox geometry frozen** |
| **7** | B2 — Art, Pip & audio *(requires Meadow keyframe)* | Approved four-proxy A/B specimen and D8 reference, 57 M2 order IDs dispositioned, required production assets including `pip.glb` pass import certification and all v0.4 ART shots; 20-transition/5-remount resource plateau; hardware benchmarks within ratified GDD §11 budgets |
| **8** | B3/Exit — Playtest & scope lock | ≥ 15 uncoached first-time players (≥ 5/modality, ≥ 80% first route in ≤ 15 min target); lock **24-crest vs. 16-crest** M3 scope; tag recovery point |

> **Regression replay policy (Stages 2–5):** The historical M1 replay fixtures (`alphaRoute`, `meadowRoute`, `ringRoute`, `emberRoute`, and `roofRoute`, which `meadowRoute` builds on) stay untouched. Their tests, `collision.test.ts` (exactly 13 contact episodes) and the M1 camera campaign audit (4,902 of 5,460 play ticks) stay tick-exact through Stage 5, with `emberRoute` acquisitions at `[583, 1463, 1941, 2682, 3809, 4200, 5077, 5389]`. Stage 5's paused crest celebration and run-progress confirmations would otherwise freeze every historical replay at its first crest, and all 13 collision episodes occur after tick 583. The replay runner therefore applies **V1 replay compatibility** to `manifestVersion: 1` replays only: it continues each celebration on the tick the M1 1.15 s hold expired (69 ticks after the crest) and auto-confirms confirmations raised by recorded pause-menu actions. New M2 behavior is proven by `manifestVersion: 2` replays with explicit Continue, Return and confirm commands. Expected values are never edited to make a gate pass.

---

## 4. Stage 1 Design Lock & Prerequisites for Stage 2

Stage 1 decisions (`D1`–`D8`) are **locked** below. Section 4.1 is the default entry gate. The [Stage 2–5 implementation plan](../plans/2026-12-10-m2-stage2-5-implementation-plan.md#entry-gate-hard-prerequisite) records the exception for this M2 implementation; it is not M1 sign-off.

### 4.1 M1 Formal Acceptance (Still Pending)

- [ ] **M1 formal acceptance signed off** in [docs/verification/m1-device-matrix.md](../../verification/m1-device-matrix.md) and [docs/verification/roadmap-status.md](../../verification/roadmap-status.md) — remains open: original 31m desktop soak failed resource assertion (`fail-resource-growth`), corrected warmed soak repeat is incomplete, background-tab `AudioContext.suspend()` is unresolved, human 8-crest playthroughs across physical KBM / physical controller / iOS Safari / Android Chrome and mobile GDD §11 budget ratification are still required, and an immutable M1 recovery commit/tag must be retained.

### 4.2 Locked Gameplay, Persistence & Art-Direction Decisions (`D1`–`D8`)

| ID | Decision | Locked Contract & Safeguards | Disposition |
|---|---|---|---|
| **D1** | Meadow east annex & mastery (`MR-01`) | Adopt the six annex solids (`MP00`, `MP00B` catch apron, `MP01..MP04` with 5-unit braking deck). Mastery qualification requires actual grounded `long` launch from `MP03` (a launch within the `0.1 s` coyote window after leaving `MP03` counts as launched from `MP03`) and first grounded landing on `MP04` with no intervening damage, respawn, alternative landing, dive, or pound; survives ordinary recovery once earned and resets on course restart or departure; pickup requires qualification and grounded contact on `MP04`. Creative approaches to `MP03` are permitted; no timer or mandatory preliminary platform sequence. | **[x] Approved** *(amended 2026-12-10: coyote launches)* |
| **D2** | Skykeep practice pads (`SK-01`) | Retain `Y = 0.75` pad height (`KP04`/`KP05`) and optional, non-durable, action-confirmed training feedback (`KP04→KP05`, `KP06/KP07`). Walking around the exercise is permitted and must not trigger long-jump success feedback. A `long` launched within the `0.1 s` coyote window after leaving `KP04` counts as launched from `KP04`. | **[x] Approved** *(amended 2026-12-10: coyote launches)* |
| **D3** | Temporary `0/1/3` gate thresholds (`SK-02`) | Retain `0 / 1 / 3` count thresholds throughout M2. Three hub crests unlocking Ember Stair before Meadow Rise is an explicitly accepted temporary consequence. Do not introduce intermediate gate rules that would require another migration; final route-dependent gate graph and legacy access migration belong to M3 (`C1`). | **[x] Approved** |
| **D4** | Monotonic checkpoints (`MR-02`) | Run-scoped monotonic ranks: `Rank 0 (Spawn) < Rank 1 (C1) < Rank 2 (C2)`. Grounded, support-matched activation only; ordinary recovery preserves rank; restarting or leaving resets it. Validate the `0.08 u` contact tolerance against the actual simulation without modifying global collision tolerances. | **[x] Approved** |
| **D5** | Return portal & celebration (`MR-03`) | Enforce explicit interaction priority: (1) same-tick crest + portal → **crest wins**; (2) during crest celebration → **gameplay stays paused**; (3) **Continue** → resumes exploration; (4) **Return** → explicit transition to Skykeep; (5) unsaved durable progress → **Stay / Retry / Return with warning** (returning with warning preserves earned session progress in memory and must never imply it survives reload/close); (6) unfinished course-run progress → **confirmation before discarding** (run progress means red coins held toward the course's unearned reds crest, or Timber Trail qualification while `meadow-mastery` is uncollected; regular coins, defeated enemies and checkpoint rank never prompt); (7) held interaction input → **cannot trigger a subsequent transition**; (8) repeated confirmation → **idempotent (cannot execute transition twice)**. | **[x] Approved with clarifications** *(amended 2026-12-10: run progress)* |
| **D6** | Persistence & rollback | Retain `starstep-save-v1` (expanded 8 → 11 known crest IDs + existing `muted` compatibility) and add separate `starstep-prefs-v1` (`volume`, `reducedMotion`, `sensitivity`). Track `found` (earned session progression) separately from `durableFound` (confirmed through storage read-back). **Same-origin rollback safeguard:** an older STARSTEP writer must **never** operate on the same storage origin after M2 introduces new crest IDs; retain exact pre-M2 and M2 raw backups, validate restoration on an isolated origin, and prohibit unsafe same-origin downgrade. `SaveV2` belongs to M3 (`C2`). | **[x] Approved with safeguards** |
| **D7** | Pip canonical specification precedence | Canonical Pip v0.3 rig, palette, proportions, animation, and collision schedules supersede generated concept artwork (visual reference only, never technical dimensions). Preserve procedural `buildHero()` fallback, simulation-authoritative movement, and WP3 camera behavior. | **[x] Approved** |
| **D8** | Meadow concept keyframe dependency | Missing standalone full-resolution Meadow gameplay-scale concept keyframe is a **Stage 7 prerequisite only**; complete during preproduction without blocking Stage 2–6 geometry, course rules, persistence, or interface work. | **[x] Approved** |
