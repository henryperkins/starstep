# STARSTEP — M2 Vertical Slice Stage 1 Handoff & Design Lock

**Date:** 2026-12-10  
**Status:** Stage 0 complete (automated evidence recorded below); **Stage 1 ready for decision lock**; **Stage 2 remains blocked pending M1 formal acceptance and Stage 1 gameplay-decision sign-off.**  
**Spec lineage:** [STARSTEP-Roadmap.md](../../STARSTEP-Roadmap.md) (B1–B3), [STARSTEP-GDD.md](../../STARSTEP-GDD.md), [STARSTEP — M2 Vertical Slice.md](../../obsidian/STARSTEP%20%E2%80%94%20M2%20Vertical%20Slice.md), and the three indexed v0.3 preproduction packages in [docs/preproduction/index.json](../../preproduction/index.json).

---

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

Reusing the replay/blueprint tooling on `tooling/replay-diagnostics` (base `25843a1`, extended with `validateBlueprintOverlays` in `src/game/course-validation.ts` and multi-overlay CLI handling in `scripts/course-check.mjs`), both v0.3 collision overlays were applied **simultaneously** against the unmodified 5,460-tick eight-crest legal replay (`emberRoute`):

- **Overlays applied together:**
  - `keep`: 8 existing solids pinned (`K00..K07`) + 7 proposed solids (`KP01..KP07`), 0 new intersections.
  - `meadow`: 15 existing solids pinned (`M00..M14`) + 6 proposed solids (`MP00, MP00B, MP01..MP04`), 0 new intersections.
- **Comparison result:** `ok: true`, `originalReplayUnchanged: true`, `acquisitionsMatch: true`, `terminalSnapshotMatch: true`, `reloadFoundMatch: true`.
- **All 8 acquisition ticks matched baseline verbatim:** `meadow-summit` (583), `meadow-secret` (1463), `keep-roof` (1941), `meadow-reds` (2682), `clouds-far` (3809), `clouds-reds` (4200), `ember-vault` (5077), `ember-reds` (5389).
- **Terminal & reloaded state:** `Skykeep / play / health 8 / saveWarning null` at tick 5,460; fresh `Sim` reload preserved all 8 unique crest IDs.
- **Evidence artifact:** `C:/Users/htper/starstep-replay-diagnostics/artifacts/game-qa/stage0-combined-overlay-report.json`.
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

Derived from `docs/preproduction/blueprints-v0.3/data/camera-sightline-evidence.json` (`FOV 52°`, `near 0.12`, `far 240`). Stage 2/6 must reproduce all **26 viewport cases** in the real Three.js renderer with WP3 near-plane SAT checks (`nearRectIntersectsAabb === false`), HUD overlay clearance, and active mobile touch controls:

| # | Sightline ID | Scene | Target | Landscape (`640×360` study / `1280×800` runtime) | Portrait (`390×844`) | Stage 2 / Stage 6 Runtime Review Action |
|---:|---|---|---|---|---|---|
| 1 | `SK-V01` | Skykeep / arrival | Meadow gate center | Clear (`inFrame: true`) | **Outside viewport** (`inFrame: false`) | Verify directional cue `N` at `(0, 0.015, 13.6)` guides players west around fountain `K03` |
| 2 | `SK-V01B` | Skykeep / west bypass | Meadow gate center | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify real renderer + HUD + fountain/arch props keep gate readable on west approach |
| 3 | `SK-V02` | Skykeep / crate approach | `K05` top center | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify crate stack silhouette & landing disc readability |
| 4 | `SK-V03` | Skykeep / roof approach | `K07` landing center | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify overhang clearance & roof landing disc |
| 5 | `SK-V04` | Skykeep / wall lesson | Wall-lane floor (`KP06`/`KP07`) | Clear (`inFrame: true`) | Clear (`inFrame: true`) | Verify `3.6 u` wall gap clears WP3 near-plane in landscape & portrait |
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
  - Append `KP01..KP07` and `MP00, MP00B, MP01..MP04` without altering the 23 pinned solids.
  - Add 3 new crests (`keep-courtyard`, `keep-lookout`, `meadow-mastery`) for an 11-crest M2 development catalog (7 in the polished Skykeep + Meadow slice; Ring Isles & Ember Stair preserved as playable regression courses).
  - Remove death coin-halving (`sim.ts`), enforce monotonic checkpoints (`0 → C1 → C2`), ground-launch `long` mastery qualifier (`MP03 → MP04`), practice cues (`KP04→KP05`, `KP06/KP07`), return portal `P` with crest-over-portal tie priority, and read-only `durableFound` projection for the 11 Skykeep facade seals (`facadeZ = -11.88`).
  - Keep crest saves in `starstep-save-v1` (expanded 8 → 11 known IDs, preserving corrupt/future protection); defer `SaveV2` migration to M3 `C2`.
- **B2 — Asset Pipeline, Pip & Visual/Audio Production (`public/assets/manifest.json`, `src/game/assets.ts`, `src/game/pip-anim.ts`, `src/game/art-profiles.ts`, `src/game/render.ts`, `src/game/audio.ts`):**
  - Validate every authored GLB against `scripts/asset-contract-check.mjs` (`asset-order.csv`, `transfer-budgets.proposed.json`, `pip-asset-order.proposed.json`, `pip-rig-targets.proposed.json`, `pip-animation-contract.csv`).
  - Drive all 18 Pip clips strictly from authoritative `Sim` state/events; retain procedural `buildHero()` and procedural geometry fallbacks; dispose owned GPU resources via `src/game/resources.ts`.
  - Apply `art-profiles.proposed.json` (`keep`/`meadow` lighting, fog, shadow map, DPR caps) and shared SFX + optional area ambience.
  - **Stage 7 Environment Art Dependency:** Produce and approve the missing **standalone full-resolution Meadow Rise gameplay-scale concept keyframe** (Visual Bible v0.3 currently contains only small crop `boards/meadow-concept-02.jpg`) before authoring final Meadow environment kits in Stage 7. This does **not** block Stage 2–6 grayboxing.
- **B3 — UI, Preferences & Onboarding (`src/game/prefs.ts`, `src/components/game-overlay.tsx`, `src/components/game/*`):**
  - Store basic settings (`volume`, `reducedMotion`, `sensitivity`) in a separately versioned `starstep-prefs-v1` key.
  - Ship Start/Continue title, ≤ 20% desktop HUD, Course Journal, skippable crest celebration + Continue/Return modal, restart/return confirmation (with Stay / Retry / Return when `saveWarning` is active), ≥ 44 CSS px touch targets, and color-independent cues.

### 3.2 Stage 2–8 Gate Sequence

| Stage | Package | Gate to Advance |
|---:|---|---|
| **2** | B1 — Geometry only | Append 13 solids (`KP01..KP07`, `MP00..MP04`); untouched 5,460-tick replay matches all 8 ticks; focused `KP04→KP05` & `MP03→MP04` crossing+brake tests pass; 26-case camera captures reviewed |
| **3** | B1 — Skykeep objectives | `keep-courtyard`, `keep-lookout`, cue `N`, practice cues, 11 facade seals; legal replays `SK-R01..SK-R06` pass; `0/1/3` gate tests pass |
| **4** | B1 — Meadow & lifecycle | `course-rules.ts` (no coin halving, monotonic `C1`/`C2`, `meadow-mastery` qualifier, return portal `P`); legal replays `MR-R01..MR-R05` pass |
| **5** | B1/B3 — Persistence & prefs | 11-ID V1 round-trip + `durableFound` + isolated rollback test + `starstep-prefs-v1` reload/denial tests pass |
| **6** | B3 — UI & graybox sign-off | Journal, Settings, Crest/Return/Confirm flows; all 7 slice + 8 original crests playable on keyboard, controller, and touch; **graybox geometry frozen** |
| **7** | B2 — Art, Pip & audio *(requires Meadow keyframe)* | Authored `pip.glb` & 57 M2 assets pass `npm run asset:check --glb ...`; 20-transition/5-remount resource plateau; hardware benchmarks within ratified GDD §11 budgets |
| **8** | B3/Exit — Playtest & scope lock | ≥ 15 uncoached first-time players (≥ 5/modality, ≥ 80% first route in ≤ 15 min target); lock **24-crest vs. 16-crest** M3 scope; tag recovery point |

---

## 4. Stage 1 Decision Lock Checklist (Prerequisites for Stage 2)

Stage 2 cannot start until **both** sections below are explicitly checked off:

### 4.1 Hard Milestone Gate

- [ ] **M1 formal acceptance signed off** in [docs/verification/m1-device-matrix.md](../../verification/m1-device-matrix.md) and [docs/verification/roadmap-status.md](../../verification/roadmap-status.md) (physical KBM, physical controller, iOS Safari, Android Chrome human 8-crest runs; completed warmed 30-minute soak; hidden-tab audio suspend resolved; GDD §11 performance budgets ratified; immutable M1 recovery commit/tag retained).

### 4.2 Gameplay, Persistence & Art-Direction Decisions

| ID | Decision | Proposed Default (from v0.3 archives) | Disposition |
|---|---|---|---|
| **D1** | Meadow east annex & mastery rule (`MR-01`) | Approve outboard annex (`MP00..MP04` + catch apron `MP00B`) and require one grounded `long`-jump landing `MP03 → MP04` to qualify `meadow-mastery` | [ ] Approved / [ ] Revise |
| **D2** | Skykeep practice pads (`SK-01`) | Approve `Y = 0.75` pad height (`KP04`/`KP05`) and non-durable action-confirmed practice feedback (`KP04→KP05`, `KP06/KP07`) | [ ] Approved / [ ] Revise |
| **D3** | Hub gate consequence (`SK-02`) | Preserve `0 / 1 / 3` count thresholds in M2 (explicitly accepting that 3 Skykeep crests can unlock Ember Stair before Meadow Rise; defer route-gated graph to M3 `C1`) | [ ] Approved / [ ] Revise |
| **D4** | Monotonic checkpoint policy (`MR-02`) | Rank `0 (spawn) < C1 (1) < C2 (2)`, grounded + support-matched within `0.08 u`, no downgrade on revisit, reset on restart/leave | [ ] Approved / [ ] Revise |
| **D5** | Return portal & celebration priority (`MR-03`) | `crest` event wins same-tick tie over portal `P`; explicit Continue/Return choice; confirmation before losing run progress; Stay / Retry / Return when `saveWarning` is active | [ ] Approved / [ ] Revise |
| **D6** | Persistence & rollback policy | Keep `starstep-save-v1` (expanded 8 → 11 known IDs + `durableFound` read-back), add separate `starstep-prefs-v1`, retain raw pre-M2/M2 save backups and isolate downgrade testing; defer `SaveV2` to M3 | [ ] Approved / [ ] Revise |
| **D7** | Pip v0.3 canonical-spec precedence | Technical schedules (`pip-proportion-targets.csv`, `pip-rig-targets.proposed.json`, `pip-palette.json`) supersede concept-art discrepancies (`visual-provenance.json`); keep `buildHero()` fallback | [ ] Approved / [ ] Revise |
| **D8** | Stage 7 environment art dependency | Track standalone full-resolution Meadow Rise gameplay-scale concept keyframe as a **Stage 7 prerequisite** (not blocking Stage 2–6 grayboxing) | [ ] Approved / [ ] Revise |
