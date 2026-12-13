# STARSTEP — M2 Stage 6 Implementation Plan (Interface & Graybox Sign-off)

> **Historical plan.** See the [signed Stage 6 record](../../verification/m2-graybox-freeze.md) for the outcome. The paths below refer to the original checkout. The [current test groups](../../../scripts/README.md#choosing-a-game-test) use automatic discovery.

> **Execution approved December 11, 2026:** implement natively in task-sized commits, with replay and browser checkpoints and one independent review of the exact candidate before sign-off.

**Goal:** Deliver M2 Stage 6: production interface over the accepted Stage 2–5 graybox (title/Continue/loading, HUD and movement lessons, Course Journal, Settings, pause/crest/confirmation polish, accessible input and layout). Then produce the automated, rendered and human evidence that freezes graybox geometry for Stage 7.

**Architecture:** Put every presentation decision in pure, node-testable modules: `hud-model.ts`, `journal.ts`, `lessons.ts`, and the binding table in `input.ts`. The Sim adds only presentation fields to the existing `useHud` projection and keeps them out of `replayState()`, so historical and M2 replays stay tick-exact. Split the React overlay into `src/components/game/*` and drive it from those models. Panels are overlay state inside title or pause, not new Sim modes. Browser gates (`scripts/m2-ui-check.mjs`, and the HUD pass added to `camera:m2`) and a `verify:m2` runner produce the evidence on one candidate SHA. A checked-in freeze manifest pins geometry after human sign-off.

**Tech Stack:** TypeScript 5.7, React 19, Zustand 5, Tailwind v4, Three.js 0.187, TanStack Start / Vite 8, Node built-in test runner (`node --experimental-strip-types --test`), Playwright Chromium (software WebGL).

**Spec:** [docs/superpowers/specs/2026-12-10-m2-stage6-interface-graybox.md](../specs/2026-12-10-m2-stage6-interface-graybox.md). It builds on the [Stage 1 lock](../specs/2026-12-10-m2-stage1-handoff.md) (D1–D8), the [Stage 2–5 plan](2026-12-10-m2-stage2-5-implementation-plan.md), and the [art contract v0.4](../../preproduction/STARSTEP-Art-Production-Contract-v0.4.md) GEOM/ART crosswalk.

---

## Entry Gate

- **M1:** Owner acceptance of `c06ff71` is recorded in [roadmap-status.md](../../verification/roadmap-status.md) and [m1-device-matrix.md](../../verification/m1-device-matrix.md). Open evidence is not a pass or a new waiver.
- **Spec approval:** The owner approved Stage 6 implementation on December 11, 2026. Commit the spec and ledger updates before Task 1.
- **Baseline:** Branch from `main` at `9f1528e`. Gameplay source is identical to the M2 candidate `397e2d2`. Re-run `npm run test:game` (139 tests) and `npm run course:check` (no findings) before Task 1.
- **Hard exclusions:** No Stage 7 GLB/Pip/kit integration. No remapping, handedness, dead-zone or quality presets. No new storage keys or versions (`starstep-save-v1` and `starstep-prefs-v1` only). No `SaveV2`. No geometry, collider, movement or camera-tuning change (a geometry change reopens its row; see 6H). No GitHub Actions, deployment, or merge to `main` without separate approval.

## Approved Interface Decisions

| ID | Decision | Reason |
|---|---|---|
| S6-1 | **Sound on/off stays in Pause** as the last action. Settings holds Volume, Camera sensitivity and Reduced motion. | The M1 storage scenario and the human audible check press "Sound on/off" in Pause. Volume 0 never rewrites `muted`. |
| S6-2 | Pause order follows the spec: Resume, Course Journal, Settings, Controls, Restart course, Return to Skykeep (outside the hub), Sound. The M1 controller scenario's "D-pad down from Resume" expectation changes from `Restart course` to `Course Journal`. | This is a deliberate UI change, not a weakened assertion. The ledger in Task 15 records it. |
| S6-3 | The save warning gets its own persistent HUD chip with **Retry save** (play mode only). The single cue lane shows prompt over success cue over lesson. | A persistent warning must not hide gate prompts. A hint never replaces the warning because they live in separate slots. |
| S6-4 | Course transitions stay synchronous (`World.load` runs in the transition frame), so boot is the only loading surface. Any async loader added in Stage 7 must reuse the boot status line ("Opening <course>"). | The spec says no fake progress. |
| S6-5 | Three palette tokens are added for contrast: `keep-coral-deep #a93a2a`, `keep-teal #176a63`, `keep-bronze #7a4f10`. Text on `keep-coral`, `keep-leaf` or `keep-gold` over paper is removed. | Measured today: paper on coral 3.19, leaf on paper 3.50, gold on paper 1.93 (all below 4.5:1). |
| S6-6 | Subpanels capture raw start/resume input. The title primary handles controller activation through only one path, and held activation is not carried through UI transitions. Menu-only input is not recorded as gameplay. | A controller press must not start or resume beneath a panel, or activate both the title button and the simulation. Historical replays do not enter overlay panels. |

---

## Global Constraints

- **Replay invariance:** Every Stage 2–5 constraint carries forward. Never edit `alpha/meadow/ring/ember/roof-route.ts` or `m2-routes.ts`. `emberRoute` acquisitions stay `[583, 1463, 1941, 2682, 3809, 4200, 5077, 5389]`, `collision.test.ts` keeps exactly `13` episodes, and the M1 camera audit stays `4,902` of `5,460` play ticks. New Sim fields (`uiCaptured`, `systemReducedMotion`, `tipLesson`, `announcement`, `crestId`, `crestFoundBefore`) never enter `replayState()` or `contentFingerprint()`.
- **Authority:** `Game`/`Sim` stay authoritative for pause, resume, transitions, rewards and saves. Components call only `src/game/bridge.ts` `request*` functions, never write `localStorage`, and read only `useHud`.
- **Storage:** Settings writes go only through `requestUpdatePrefs()` → `PrefsRepository` (`starstep-prefs-v1`, schema unchanged). `starstep-save-v1.muted` stays the only mute flag.
- **Gate-relied accessible names (keep exact):** buttons `Start`, `Pause`, `Resume`, `Sound on`, `Sound off`, `Retry save`, `Restart course`, `Return to Skykeep`, `Stay`, `Jump`; group `Move joystick`; dialogs `Paused`, `Progress not saved`, and the crest dialog named by the crest. The primary title button's text content is exactly its label (no count inside the button) because `scripts/device-harness/recorder.js` matches on `textContent`.
- **Copy (exact):** title primary action `Start` | `Continue` | `Play this session`; HUD `Not saved yet`; journal statuses `Not earned`, `Earned this session - not saved`, `Saved`, and the course label `Locked`; crest card `Continue exploring` and `Return to Skykeep`; save-warning confirmation `Stay` / `Retry save` / `Return with warning`. No percentages for indeterminate work.
- **Layout and access:** At 1280×800 and 1280×720 the union of `[data-hud-surface]` rectangles is at most **20%** of the viewport. At 390×844, 844×390 and 640×360 every touch target is at least **44×44 CSS px**, no targets overlap, and there is no horizontal overflow. Text contrast is at least **4.5:1** (3:1 for large text). Control boundaries and focus indicators are at least **3:1** against their actual backgrounds.
- **Pad mapping (standard):** south `0` jump/activate, east `1` attack/back, west `2` crouch, north `3` interact, `8` cam reset (View), `9` pause (Menu), D-pad `12–15`.
- **Commit gate:** Each commit runs after `npm run typecheck`, `npm run lint` and `npm test` all exit `0`. From Task 4 on, any task that touches `src/components/**` or `scripts/alpha-*.mjs` also needs `node scripts/alpha-browser.mjs` and `node scripts/alpha-browser.mjs --m1-only` to pass. From Task 12 on, it also needs `node scripts/alpha-browser.mjs --m2-ui`.
- **Code locations:** Tasks name functions and fields, not line numbers.

---

## Review Focus

These are failure modes the spec implies but its evidence list does not exercise. Each is pinned by a test in the task named.

1. **Controller press under an open panel:** With Journal or Settings open from Pause or Title, pad Menu (`9`) or south (`0`) must neither resume nor start the game underneath. East (`1`) returns to the parent panel. *(Task 3 Sim test; Task 12 browser test.)*
2. **Double activation before React re-renders:** Two clicks or presses on Start/Continue, Confirm or Return within one frame produce exactly one `start`/`confirm`/transition command in the dev recording. *(Task 3 bridge test; Task 12 browser test.)*
3. **Device switch while a lesson is showing:** Switching from keyboard to pad mid-cue updates the lesson and prompt binding labels on the next HUD push. It does not re-trigger the cue, reset its timer, or add an announcement. *(Task 3.)*
4. **Slider drag with denied prefs storage:** Exactly one prefs write attempt per commit. The value applies for the session, the warning appears once, and the save key stays byte-identical. *(Task 9 unit test; Task 12 browser test.)*
5. **Orientation change or resize with a dialog open:** Focus stays inside the dialog, every action stays reachable through internal scroll, and held touch input is released. *(Task 13.)*

---

## File Structure & Task Ownership

| Task | File | Action | Responsibility |
|---:|---|---|---|
| 1 | `src/game/input.ts`, `src/game/input.test.ts` | Modify | Single binding table (`KEY_BINDINGS`, `PAD_BUTTONS`, `BINDING_LABELS`, `bindingLabel`) that drives both input and labels |
| 1 | `src/game/lessons.ts`, `src/game/lessons.test.ts` | Create | `LESSON_IDS`, `LessonId`, `lessonText(id, device)` |
| 2 | `src/game/hud-model.ts`, `src/game/hud-model.test.ts` | Create | Title action, crest tally, red tracker, cue lane, run-loss copy, crest card model |
| 2 | `src/game/journal.ts`, `src/game/journal.test.ts` | Create | Presentation-only category/hint map and `buildJournal` |
| 2 | `src/game/menu.ts`, `src/game/menu.test.ts`, `src/game/prefs.ts`, `src/game/prefs.test.ts` | Modify | Pad menu state with back/left/right, `sliderStep`, `PREF_RANGES`, `effectiveReducedMotion` |
| 3 | `src/game/sim.ts`, `store.ts`, `bridge.ts`, `game.ts`, `levels.ts`, `src/game/stage6-sim.test.ts`, `src/game/bridge.test.ts` | Modify / Create | Presentation projection: lessons, announcements, `uiCaptured`, `systemReducedMotion`, `crestId`, `crestFoundBefore`, `redsRelevant`, boot error kind |
| 4 | `src/components/game-overlay.tsx`, `src/components/game/*.tsx` | Modify / Create | Split the overlay with no behavior change |
| 5 | `src/components/game/title-screen.tsx`, `error-screen.tsx`, `src/components/game-canvas.tsx`; gate start helpers in `scripts/alpha-m1-checks.mjs`, `scripts/desktop-soak/run.mjs`, `scripts/device-harness/recorder.js` | Modify | 6A |
| 6 | `src/components/game/hud-bar.tsx`, `cue-lane.tsx`, `announcer.tsx`, `touch-layer.tsx` | Create / Modify | 6B |
| 7 | `src/components/game/dialog-menu.ts`, `panel-frame.tsx`, `pause-menu.tsx`, `controls-panel.tsx`; `scripts/alpha-m1-checks.mjs` (S6-2 only) | Create / Modify | 6E/6F dialog helper, Pause, Controls |
| 8 | `src/components/game/journal-panel.tsx` | Create | 6C |
| 9 | `src/components/game/settings-panel.tsx` | Create | 6D |
| 10 | `src/components/game/crest-card.tsx`, `confirm-card.tsx` | Modify | 6E |
| 11 | `src/styles.css`, `src/game/palette.test.ts` | Modify / Create | 6F tokens, contrast, focus rings, touch-dock layout, reduced-motion CSS |
| 12 | `scripts/m2-ui-check.mjs`, `scripts/alpha-browser.mjs`, `package.json` | Create / Modify | Interface browser gate (dev and production) |
| 13 | `scripts/ui-geometry.mjs`, `scripts/ui-geometry.test.mjs`, `scripts/m2-ui-check.mjs`, `src/game/game.ts` | Create / Modify | Layout, touch, area and announcement checks; dev-only `pose`/`project` hooks |
| 14 | `scripts/m2-camera-check.mjs` | Modify | 26 sightlines with the real HUD and touch controls, stationary and moving |
| 15 | `scripts/alpha-verify.mjs`, `package.json`, `docs/verification/m2-candidate-readiness.md` | Modify | `verify:m2` single-candidate evidence |
| 16 | `docs/verification/m2-graybox-test-kit.md`, `docs/verification/m2-graybox-matrix.md` | Create | Human graybox procedure and record |
| 17 | `src/game/camera-lens.ts`, `src/game/graybox-freeze.ts`, `graybox-freeze.test.ts`, `scripts/graybox-freeze.mjs`, `docs/verification/m2-graybox-freeze.{json,md}` | Create | 6H freeze and Stage 7 handoff |
| 1–3, 17 | `package.json` | Modify | Register new test files in `test:game` |

## Task Dependency Flow

```text
Tasks 1-2 (pure models) -> Task 3 (Sim/store projection) -> Task 4 (overlay split, no behavior change)
  -> Tasks 5-11 (surfaces 6A-6F; 8, 9 and 11 can run in parallel after 7)
  -> Tasks 12-14 (browser evidence) -> Task 15 (verify:m2 on one SHA)
  -> Task 16 (human graybox, owner review) -> Task 17 (freeze + Stage 7 handoff)
```

---

## Phase A — Shared Contracts

### Task 1: Binding table and device-aware lesson text

**Files:**
- Modify: `src/game/input.ts`, `src/game/input.test.ts`
- Create: `src/game/lessons.ts`, `src/game/lessons.test.ts`

**Interfaces:**
- Produces:
  - `type BindingAction = "jump" | "crouch" | "attack" | "interact" | "pause" | "camReset"`
  - `KEY_BINDINGS: Record<BindingAction, readonly string[]>`: jump `["Space"]`, crouch `["ShiftLeft","ShiftRight","KeyC"]`, attack `["KeyF","KeyK"]`, interact `["Enter","KeyG"]`, pause `["Escape","KeyP"]`, camReset `["KeyR"]`
  - `PAD_BUTTONS: Record<BindingAction, number>`: jump 0, attack 1, crouch 2, interact 3, camReset 8, pause 9
  - `BINDING_LABELS: Record<BindingAction, Record<InputDevice, string>>`: key `Space/Shift/F/G/Esc/R`; pad `A (✕)/X (□)/B (○)/Y (△)/Menu/View`; touch `Jump/Crouch/Dive/Enter/Pause/Cam`
  - `bindingLabel(action: BindingAction, device: InputDevice): string`
  - `LESSON_IDS = ["move-look", "jump-hold", "chain", "long-jump", "backflip", "wall-kick", "pound", "dive", "timber-trail", "recovery"] as const` and `type LessonId = (typeof LESSON_IDS)[number]`
  - `lessonText(id: LessonId, device: InputDevice): string`

- [ ] **Step 1: Write the failing tests**

```ts
// input.test.ts
test("every KEY_BINDINGS code drives its action through the physical key path", () => {
  for (const [action, codes] of Object.entries(KEY_BINDINGS) as [BindingAction, readonly string[]][]) for (const code of codes) {
    const input = new Input(); input.applyReplayKeys([code]); input.beginFrame();
    assert.equal(input.sample()[action], true, code); // Actions has one hold field per BindingAction
    input.dispose();
  }
});
test("pad labels follow PAD_BUTTONS and touch labels match the touch dock", () => {
  assert.equal(bindingLabel("interact", "pad"), "Y (△)");
  assert.equal(bindingLabel("interact", "key"), "G");
  assert.equal(bindingLabel("attack", "touch"), "Dive");
});
// lessons.test.ts
test("lesson copy names the current device's binding", () => {
  assert.equal(lessonText("long-jump", "key"), "Run, hold Shift, then press Space to long jump.");
  assert.equal(lessonText("long-jump", "pad"), "Run, hold X (□), then press A (✕) to long jump.");
  assert.equal(lessonText("long-jump", "touch"), "Run, hold Crouch, then press Jump to long jump.");
  assert.equal(lessonText("move-look", "touch"), "Move with the stick. Drag the screen to look.");
});
test("no lesson text contains an unreplaced placeholder", () => {
  for (const id of LESSON_IDS) for (const device of ["key", "pad", "touch"] as const)
    assert.doesNotMatch(lessonText(id, device), /[{}]/, `${id}/${device}`);
});
```

- [ ] **Step 2: Run to verify failure:** `npm run test:game`. Expected: FAIL (`KEY_BINDINGS` and `lessons.ts` missing).
- [ ] **Step 3: Implement the table in `input.ts`.** Refactor `Input` hold computation, `bindingDown()` and `pollPads()` to read `KEY_BINDINGS`/`PAD_BUTTONS`, so labels and behavior cannot drift. `GAME_KEYS` keeps its current members.
- [ ] **Step 4: Implement `lessons.ts`.** `move-look` uses fixed per-device copy:
  - key: "Move with WASD. Drag the mouse or press Q and E to look."
  - pad: "Move with the left stick. Look with the right stick."
  - touch: "Move with the stick. Drag the screen to look."

  The others are templates whose `{action}` placeholders `lessonText` replaces with `bindingLabel`:
  - jump-hold: "Tap {jump} to hop. Hold {jump} to jump higher."
  - chain: "Press {jump} again the moment you land."
  - long-jump: "Run, hold {crouch}, then press {jump} to long jump."
  - backflip: "Stand still, hold {crouch}, then press {jump} to backflip."
  - wall-kick: "Jump into the wall, then press {jump} again."
  - pound: "In the air, press {crouch} to pound."
  - dive: "Run, then press {attack} to dive."
  - timber-trail: "From the launch stripe, run, hold {crouch}, then press {jump}. Land on the marked deck."
  - recovery: "If you fall, you return to the last checkpoint."
- [ ] **Step 5: Run** `npm run test:game` (existing `input.test.ts` cases stay green) and register `lessons.test.ts` in `test:game`. Expected: PASS.
- [ ] **Step 6: Commit** `M2 Stage 6: single binding table and device-aware lesson text`.

### Task 2: Pure presentation models

**Files:**
- Create: `src/game/hud-model.ts`, `hud-model.test.ts`, `journal.ts`, `journal.test.ts`
- Modify: `src/game/menu.ts`, `menu.test.ts`, `prefs.ts`, `prefs.test.ts`

**Interfaces:**
- Consumes: `bindingLabel` (Task 1); `ALL_STARS`, `STAR_MAX`, `LEVELS`, `COURSE_ORDER` (`levels.ts`); `M2_CREST_MANIFEST` (`catalog.ts`).
- Produces (`hud-model.ts`):
  - `titleAction(h: { ready: boolean; durableFound: readonly string[]; saveWarning: string | null }): { label: "Start" | "Continue" | "Play this session"; detail: string | null; disabled: boolean }`
  - `crestTally(found, durableFound): { text: string; unsaved: "Not saved yet" | null }`
  - `redTracker(h: { redsRelevant: boolean; reds: number; redNeed: number }): string | null`
  - `contextCue(h: { prompt: string | null; promptLocked: boolean; promptDevice: InputDevice; practiceCue: string | null; tip: string | null }): { kind: "prompt" | "success" | "lesson"; text: string; glyph: string | null } | null`
  - `runLossLines(h: { reds: number; redNeed: number; redsRelevant: boolean; masteryQualified: boolean; masteryPending: boolean }): string[]`
  - `crestCard(h: { crestId: string | null; foundBefore: number; found: readonly string[]; durableFound: readonly string[] }): { countText: string; saved: boolean; opened: string[] }`
- Produces (`journal.ts`):
  - `type CrestCategory = "main" | "exploration" | "collection" | "lesson" | "mastery"`
  - `CREST_PRESENTATION: Record<string, { category: CrestCategory; hint: string }>`
  - `STATUS_LABEL = { "not-earned": "Not earned", pending: "Earned this session - not saved", saved: "Saved" }`
  - `buildJournal(h: { courseId: CourseId; found: readonly string[]; durableFound: readonly string[]; reds: number; redNeed: number }): JournalCourse[]`, where `JournalCourse = { courseId; name; active: boolean; locked: boolean; need: number; rows: JournalRow[] }` and `JournalRow = { id; name; category; status: keyof typeof STATUS_LABEL; hint: string | null; runReds: string | null }`
- Produces (`menu.ts`): `PadMenuState = { up; down; left; right; use; back: boolean }`, `readPadMenu(gp: Pick<Gamepad, "buttons" | "axes">): PadMenuState`, generic `menuEdges`, `sliderStep(value: number, dir: -1 | 1, range: { min: number; max: number; step: number }): number`
- Produces (`prefs.ts`): `PREF_RANGES = { volume: { min: 0, max: 1, step: 0.05 }, sensitivity: { min: 0.4, max: 2, step: 0.1 } }`, `effectiveReducedMotion(prefs: PrefsV1, system: boolean): boolean`

- [ ] **Step 1: Write the failing tests** (key assertions):

```ts
assert.deepEqual(titleAction({ ready: false, durableFound: [], saveWarning: null }), { label: "Start", detail: null, disabled: true });
assert.deepEqual(titleAction({ ready: true, durableFound: ["keep-roof", "meadow-summit"], saveWarning: null }), { label: "Continue", detail: "2 of 11 crests saved", disabled: false });
assert.equal(titleAction({ ready: true, durableFound: [], saveWarning: "x" }).label, "Play this session");
assert.deepEqual(crestTally(["keep-roof", "keep-lookout"], ["keep-roof"]), { text: "2/11", unsaved: "Not saved yet" });
assert.equal(redTracker({ redsRelevant: true, reds: 0, redNeed: 8 }), "0/8");
assert.equal(redTracker({ redsRelevant: false, reds: 3, redNeed: 8 }), null);
// cue lane priority: prompt > success > lesson; locked prompt has no glyph
assert.deepEqual(contextCue({ prompt: "Enter Ring Isles", promptLocked: false, promptDevice: "pad", practiceCue: "Checkpoint reached", tip: "t" }), { kind: "prompt", text: "Enter Ring Isles", glyph: "Y (△)" });
assert.equal(contextCue({ prompt: "Need 3 crests", promptLocked: true, promptDevice: "key", practiceCue: null, tip: null })?.glyph, null);
assert.deepEqual(runLossLines({ reds: 5, redNeed: 8, redsRelevant: true, masteryQualified: true, masteryPending: true }),
  ["You’ll lose 5 of 8 red coins collected this run.", "You’ll lose your Timber Trail qualification for this run."]);
assert.deepEqual(crestCard({ crestId: "keep-roof", foundBefore: 0, found: ["keep-roof"], durableFound: ["keep-roof"] }), { countText: "1 of 11 crests", saved: true, opened: ["Ring Isles"] });
assert.deepEqual(crestCard({ crestId: "meadow-reds", foundBefore: 2, found: ["keep-roof", "meadow-summit", "meadow-reds"], durableFound: [] }).opened, ["Ember Stair"]);
// a save merged from another tab can cross two gates in one acquisition
assert.deepEqual(crestCard({ crestId: "keep-roof", foundBefore: 0, found: ["meadow-summit", "meadow-secret", "keep-roof"], durableFound: [] }).opened, ["Ring Isles", "Ember Stair"]);
// gates that were already open are not announced again
assert.deepEqual(crestCard({ crestId: "clouds-far", foundBefore: 3, found: ["keep-roof", "meadow-summit", "meadow-reds", "clouds-far"], durableFound: [] }).opened, []);
// journal
assert.deepEqual(Object.keys(CREST_PRESENTATION).sort(), [...M2_CREST_MANIFEST].sort());
const j = buildJournal({ courseId: "meadow", found: ["meadow-summit"], durableFound: [], reds: 3, redNeed: 8 });
assert.equal(j[0].courseId, "meadow");
assert.equal(j.find((c) => c.courseId === "ember")?.locked, true);
assert.equal(j[0].rows.find((r) => r.id === "meadow-summit")?.status, "pending");
assert.equal(j[0].rows.find((r) => r.id === "meadow-reds")?.runReds, "3/8 this run");
assert.equal(j[0].rows.find((r) => r.id === "meadow-secret")?.hint, "Look beyond the main route");
assert.equal(j[0].rows.find((r) => r.id === "meadow-summit")?.hint, null); // hints only for not-earned rows
// menu / prefs
assert.deepEqual(menuEdges(null, { up: false, down: false, left: false, right: false, use: true, back: true }), { up: false, down: false, left: false, right: false, use: false, back: false });
assert.equal(sliderStep(0.98, 1, PREF_RANGES.volume), 1);
assert.equal(sliderStep(0.4, -1, PREF_RANGES.sensitivity), 0.4);
assert.equal(sliderStep(1, 1, PREF_RANGES.sensitivity), 1.1); // no float drift
assert.equal(effectiveReducedMotion({ ...DEFAULT_PREFS }, true), true);
```

- [ ] **Step 2: Run to verify failure:** `npm run test:game`. Expected: FAIL (modules or exports missing).
- [ ] **Step 3: Implement.**
  - `crestCard.opened` lists `LEVELS.keep.doors` labels, in door order, whose `need > 0 && foundBefore < need && need <= found.length`. It is `[]` when `crestId` is null. `foundBefore` comes from the Sim, not from `found`: a successful save re-reads storage and merges crests another tab saved (`SaveRepository.save`), so `found` can grow by more than one in a single acquisition.
  - `buildJournal` takes gate `need` from `LEVELS.keep.doors` (Skykeep is never locked), compares it with `found.length`, puts the active course first and then follows `COURSE_ORDER`. `runReds` appears only on the active course's unearned collection row.
  - Hints, keyed by crest ID: keep-roof "Climb above the courtyard gate."; keep-courtyard and meadow-secret "Look beyond the main route"; keep-lookout "Climb the stone steps on the courtyard's east side."; meadow-summit "Follow the terraces to the top."; meadow-mastery "Long jump from the launch stripe to the marked deck."; clouds-far "Cross to the last isle."; ember-vault "Climb to the vault."; all `*-reds` "Collect all eight red coins, then visit the altar."
  - `sliderStep` rounds to the step's decimal places.
- [ ] **Step 4: Run** `npm run test:game` with the new files registered. Expected: PASS.
- [ ] **Step 5: Commit** `M2 Stage 6: pure HUD, journal, menu and prefs presentation models`.

### Task 3: Sim, store, bridge and Game presentation wiring

**Files:**
- Modify: `src/game/sim.ts`, `store.ts`, `bridge.ts`, `game.ts`, `levels.ts`, `src/components/game-canvas.tsx`
- Create: `src/game/stage6-sim.test.ts`, `src/game/bridge.test.ts`

**Interfaces:**
- Consumes: `LessonId`, `lessonText` (Task 1); `effectiveReducedMotion` and `crestCard` (Task 2).
- Produces:
  - `Cue = { id: string; x: number; z: number; r: number } & ({ text: string; lesson?: never } | { lesson: LessonId; text?: never })`
  - `Level.arrivalLesson?: LessonId`
  - `Sim.uiCaptured: boolean`, `Sim.systemReducedMotion: boolean`, `Sim.crestId: string | null`, `Sim.crestFoundBefore: number`, `Sim.announcement: { id: number; text: string } | null`, `get Sim.redsCrestPending(): boolean`
  - `Hud` gains `crestId`, `crestFoundBefore`, `redsRelevant`, `announcement`, `systemReducedMotion`, `errorKind: "boot" | "graphics" | null`, `bootAttempt: number`. `tip` becomes the device-resolved text.
  - `GameApi.setUiCapture(on: boolean)` and `requestUiCapture(on: boolean)`

- [ ] **Step 1: Write failing tests in `stage6-sim.test.ts`** (reuse the storage and `Input` stubs from `session.test.ts`):
  - `"uiCaptured blocks raw title start and pause resume"`: in title with `uiCaptured = true`, a jump press keeps `mode === "title"`. With `false`, it reaches `"play"`. The same holds in pause for the pause key.
  - `"lesson text follows the active device without re-triggering"`: walk the Meadow fixture into `meadow-long` with keys, so `useHud.getState().tip` equals `lessonText("long-jump","key")`. Then set the device to pad: `tip` equals the pad text, `tipT` does not increase, and `announcement.id` is unchanged.
  - `"arrival lesson teaches move and look"`: after `start()`, `tip === lessonText("move-look", device)`.
  - `"first checkpoint per load queues the recovery lesson after the success cue"`: `practiceCue === "Checkpoint reached"` and, once it clears, `tip === lessonText("recovery", …)`.
  - `"meaningful events announce once"`: crest earned gives `announcement.text === "Crest earned: The Courtyard Trail. Saved."` (with denied storage: `"… Not saved yet."`). Checkpoint gives `"Checkpoint reached"`. Interacting at a locked gate gives `"Ring Isles needs 1 crest"`. A new save failure gives the warning text. Lessons and tips never announce.
  - `"system reduced motion zeroes shake without touching prefs"`: `systemReducedMotion = true`, then a pound landing leaves `shake === 0` and `prefs` deep-equal to the loaded prefs.
  - `"a crest card counts gates from before the acquisition when another tab's save merges in"`: with an empty stub store, `start()`, then write `{ v: 1, stars: ["meadow-summit"], muted: false }` to `SAVE_KEY` as another tab would. Touch `keep-roof` at `(-12.2, 5.7, -11)`, the pose `session.test.ts` uses. Expect `crestId === "keep-roof"`, `crestFoundBefore === 0`, `found.size === 2`, and `crestCard({ crestId, foundBefore: crestFoundBefore, found: [...found], durableFound: [...durableFound] }).opened` deep-equal to `["Ring Isles"]`.
  - `"stage 6 fields never enter replayState"`: `Object.keys(sim.replayState())` contains none of the new field names.
  - `bridge.test.ts`: `"queued start runs once on bind"` (three `requestStart()` before `bindGame` → `start` called once), and `"requestUiCapture forwards to the bound game"`.
- [ ] **Step 2: Run to verify failure:** `npm run test:game`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `levels.ts`:
    - Skykeep gets `arrivalLesson: "move-look"`. Its `tip` becomes `""`.
    - New Skykeep cues: `{ id: "keep-pad-long", lesson: "long-jump", x: 19.5, z: 17.5, r: 1.8 }` and `{ id: "keep-wall-kick", lesson: "wall-kick", x: 19.8, z: 4.1, r: 2.2 }`.
    - Meadow cue conversions: `meadow-hop`→`jump-hold`, `meadow-chain`→`chain`, `meadow-long`→`long-jump`, `meadow-back`→`backflip`, `meadow-mastery-cue`→`timber-trail`.
    - Ring Isles and Ember: `clouds-pound`→`pound`, `clouds-dive`→`dive`, `ember-wall`→`wall-kick`.
    - Keep `keep-meadow-dir` and `clouds-gap` text unchanged.
  - `sim.ts`:
    - Add `tipLesson`. `touchCues`, `start()` and `load()` set either `tipLesson` or `tipText`. `pushHud` resolves `tip` with `lessonText(tipLesson, promptDevice)`.
    - On the first checkpoint activation per load, set `tipLesson = "recovery"` and `tipT = 7`.
    - Add `announce(text)`. Call it from `touchStars` after `persist()`, from `touchCheckpoints`, from a locked-door `interactPressed`, and from `persist()` when `saveWarning` goes from null to a value. The locked-door copy is `` `${label} needs ${need} crest${need === 1 ? "" : "s"}` ``.
    - Set `crestId` wherever `crestName` is set or cleared. In `touchStars`, set `crestFoundBefore = this.found.size` before `this.found.add(s.id)`.
    - `redsCrestPending` replaces the inline expression in `requestConfirm`.
    - `step()` skips raw title-start and pause-resume while `uiCaptured`.
    - Shake suppression uses `this.prefs.reducedMotion || this.systemReducedMotion`.
  - `game.ts`:
    - `bindGame` adds `setUiCapture`.
    - Mirror `matchMedia("(prefers-reduced-motion: reduce)")` into `sim.systemReducedMotion` and `useHud`, with a change listener removed in `disposeExtras`.
    - Constructor failure sets `errorKind: "boot"`. `onContextLost` sets `errorKind: "graphics"` and `onContextRestored` clears it.
  - `game-canvas.tsx`: render `<canvas key={bootAttempt}>` and add `bootAttempt` to the effect dependencies.
- [ ] **Step 4: Run** `npm run test:game`. Expected: PASS, including every existing replay test unchanged (SK-R01 still sees "Meadow Rise · follow the path left of the fountain."). Then run `npm run course:check`. Expected: no findings.
- [ ] **Step 5: Commit** `M2 Stage 6: presentation projection for lessons, announcements, capture and boot errors`.

## Phase B — Surfaces

### Task 4: Split the overlay with no behavior change

**Files:** Modify `src/components/game-overlay.tsx` so it composes only. Create in `src/components/game/`: `dialog-menu.ts` (`useDialogMenu`, moved verbatim), `title-screen.tsx`, `hud-bar.tsx`, `cue-lane.tsx` (from `DoorPrompt`), `pause-menu.tsx`, `crest-card.tsx`, `confirm-card.tsx`, `save-notice.tsx`, `touch-layer.tsx` (`TouchLayer`, `HoldButton`, `Stick`), and `error-screen.tsx`.

- [ ] **Step 1: Move each component unchanged.** Markup, classes and labels stay identical.
- [ ] **Step 2: Verify no behavior change:** `npm run typecheck && npm run lint && npm test`, then `node scripts/alpha-browser.mjs` and `node scripts/alpha-browser.mjs --m1-only`. Expected: both browser runs print `passed: true`, and the screenshots match the pre-split captures on visual review.
- [ ] **Step 3: Commit** `M2 Stage 6: split game overlay into components (no behavior change)`.

### Task 5: 6A Title, Continue, loading and boot recovery

**Files:** Modify `title-screen.tsx`, `error-screen.tsx`, `scripts/alpha-m1-checks.mjs` (`storageCheck` start only), `scripts/desktop-soak/run.mjs` (`startGame`), and `scripts/device-harness/recorder.js` (`isStart`/`startVisible`).

**Interfaces:** Consumes `titleAction` (Task 2), `requestUiCapture` (Task 3), and `Hud.errorKind`/`bootAttempt` (Task 3).

- [ ] **Step 1: Update gate expectations first (they will fail).**
  - In `storageCheck`, add an `expected` parameter to the `start()` helper. The seeded `["keep-roof"]` save expects `"Continue"`, and the check asserts the text `1 of 11 crests saved` next to the button.
  - Desktop soak `startGame()` clicks `Continue` after a remount and `Start` on first entry.
  - In the recorder, `isStart` accepts `Start | Continue | Play this session`.
- [ ] **Step 2: Run** `node scripts/alpha-browser.mjs --m1-only`. Expected: FAIL (no `Continue` button yet).
- [ ] **Step 3: Implement the title.**
  - Layout: `STARSTEP` heading, one sentence, then the primary button whose text is exactly `titleAction().label`. `detail` sits outside the button, linked with `aria-describedby`.
  - Secondary actions: `Controls` and `Settings`. They open panels from Tasks 7 and 9; until then they are disabled.
  - The save warning shows through `SaveNotice` (Retry save).
  - While `!ready`, the primary button is disabled and a `role="status"` line reads `Opening Skykeep…`.
  - The primary button disables itself after one activation until `mode` changes.
  - Title uses the moved `useDialogMenu` (Task 7 later replaces its signature). The primary button is the first action, so it gets first focus. A south press on the primary is consumed once, not dispatched both as a dialog click and a raw start. Capture title subpanels and other focused title controls.
- [ ] **Step 4: Implement the error screen.**
  - For `errorKind === "boot"`: show the real `error` text and a `Try again` button that sets `{ error: null, errorKind: null, bootAttempt: bootAttempt + 1 }`. Storage is never touched.
  - For `"graphics"`: keep the existing wait message and the `Reload game` button.
- [ ] **Step 5: Run** `node scripts/alpha-browser.mjs --m1-only` and `node scripts/alpha-browser.mjs`. Expected: PASS.
- [ ] **Step 6: Commit** `M2 Stage 6: title Start/Continue/Play this session, boot status and retry`.

### Task 6: 6B HUD bar, cue lane, save chip, announcer and touch labels

**Files:** Modify `hud-bar.tsx`, `cue-lane.tsx` and `touch-layer.tsx`. Create `announcer.tsx`.

**Interfaces:** Consumes `crestTally`, `redTracker`, `contextCue` (Task 2), `BINDING_LABELS` (Task 1), and `Hud.announcement` (Task 3).

- [ ] **Step 1: Implement the HUD bar.**
  - Course and health sit at the upper left. Health is `role="meter"` with `aria-label="Health"`, `aria-valuemin=0`, `aria-valuemax=8` and `aria-valuenow`.
  - Crests (`crestTally().text`, plus the `Not saved yet` chip when set), coins, `redTracker()` and Pause sit at the upper right.
  - In play mode, a `saveWarning` renders a chip with a 44 px `Retry save` button (S6-3).
  - Every persistent surface gets `data-hud-surface`.
  - Remove `role="status"` from tips.
- [ ] **Step 2: Implement the cue lane.** It renders one `contextCue()` item, centered at the bottom, with `aria-live="off"`. On touch layouts it sits above the controls (`bottom: max(9.5rem, safe inset)`).
- [ ] **Step 3: Implement the announcer.** A single visually hidden `role="status" aria-live="polite"` region renders `announcement.text` whenever `announcement.id` changes.
- [ ] **Step 4: Update touch labels.** `TouchLayer` labels come from `BINDING_LABELS[*].touch`, so `Jump` and the `Move joystick` group names are unchanged.
- [ ] **Step 5: Verify:** `npm test`, `node scripts/alpha-browser.mjs` and `--m1-only` pass. Then review the desktop, portrait and landscape play screenshots to confirm one cue at a time and no cue over the screen center.
- [ ] **Step 6: Commit** `M2 Stage 6: HUD projection, single cue lane, save chip and announcer`.

### Task 7: 6E/6F Dialog helper, panel frame, Pause and Controls

**Files:** Modify `dialog-menu.ts`, `pause-menu.tsx` and `scripts/alpha-m1-checks.mjs` (S6-2: one expected focus label). Create `panel-frame.tsx` and `controls-panel.tsx`.

**Interfaces:**
- Consumes `readPadMenu`, `menuEdges`, `sliderStep` (Task 2), `requestUiCapture` (Task 3) and `BINDING_LABELS` (Task 1).
- Produces:
  - `useDialogMenu(opts: { onBack?: () => void; restore: "previous" | "playfield"; focusKey?: string; initialFocus?: string })` returns `{ ref, onKeyDown }`
  - `PanelFrame({ title, onBack, children })`, which renders a heading, a `Back` button (`data-pause-action="back"`) and a scrolling body
  - `type OverlayPanel = "main" | "journal" | "settings" | "controls"`

- [ ] **Step 1: Write the failing expectation.** In the M1 gamepad check, change the D-pad-down target from `Restart course` to `Course Journal` (S6-2). Run `node scripts/alpha-browser.mjs --m1-only`. Expected: FAIL.
- [ ] **Step 2: Extend `useDialogMenu`.**
  - One poller per mounted dialog, using `readPadMenu` and `menuEdges`. East (`back`) and Escape call `onBack` (`stopPropagation` on Escape).
  - Left and right on a focused `input[type=range]` step it with `sliderStep`, using the native value setter plus a bubbling `input` event.
  - The action list stays `[data-pause-action]`; range inputs and switches carry the attribute too. ArrowUp, ArrowDown and Tab move focus inside the dialog only.
  - When `focusKey` changes, focus `initialFocus` or else the first action.
  - On unmount, restore focus to the opener (`previous`) or to the canvas (`playfield`).
- [ ] **Step 3: Rebuild Pause.**
  - Action order per S6-2. `Return to Skykeep` appears only outside `keep`. Pause keeps `aria-label="Paused"`.
  - `panel` is local state. Opening a panel calls `requestUiCapture(true)` and renders `PanelFrame` in place. `Back` returns to `main` with `initialFocus` set to the opener.
  - The main view's `onBack` is `requestResume`, with `restore: "playfield"`.
  - Remove the inline crest list (the Journal replaces it).
- [ ] **Step 4: Build the Controls panel.** One row per action (move, look, jump, crouch, attack, interact, pause, camera reset) with key, pad and touch columns from `BINDING_LABELS`, plus the move and look copy from `lessonText("move-look", device)` for each device. Make it reachable from Title as well. Title panels use the same `OverlayPanel` state, `PanelFrame` and `requestUiCapture(true)` as Pause. The title's main view has no `onBack`.
- [ ] **Step 5: Run** `node scripts/alpha-browser.mjs --m1-only` and `node scripts/alpha-browser.mjs`. Expected: PASS.
- [ ] **Step 6: Commit** `M2 Stage 6: dialog helper with back/slider pad input, Pause order and Controls panel`.

### Task 8: 6C Course Journal panel

**Files:** Create `src/components/game/journal-panel.tsx`, opened from Pause.

**Interfaces:** Consumes `buildJournal`, `STATUS_LABEL` and `CREST_PRESENTATION` (Task 2).

- [ ] **Step 1: Implement.**
  - Phones: a single stack. At `min-width: 768px`: the course summary beside the objectives.
  - Each course shows `Locked · needs N crests` when locked.
  - Each row shows the name, a category label (`Main route`, `Exploration`, `Collection`, `Movement lesson`, `Mastery`), an icon plus the status text, the `runReds` text when present, and the hint for not-earned rows.
  - Status icons differ in shape, not only color: outline star, half star, filled star.
  - Nothing in the panel calls a bridge request except `Back`.
- [ ] **Step 2: Verify:** `npm test` and `node scripts/alpha-browser.mjs` pass. Review a portrait and a desktop Journal screenshot taken with one pending crest and one saved crest.
- [ ] **Step 3: Commit** `M2 Stage 6: Course Journal panel`.

### Task 9: 6D Settings panel

**Files:** Create `src/components/game/settings-panel.tsx`, opened from Title and Pause. Create `src/game/settings-commit.ts` and `settings-commit.test.ts`.

**Interfaces:**
- Consumes `PREF_RANGES`, `effectiveReducedMotion` (Task 2) and `requestUpdatePrefs` (bridge).
- Produces `createSliderCommit(commit: (value: number) => void): { input(value: number, dragging: boolean): void; release(): void; blur(): void }`. It commits keyboard and controller changes immediately, holds the value while a drag is in progress, and commits once on release or blur, only if the value changed.

- [ ] **Step 1: Write failing test `"a drag commits once; keyboard steps commit each"`.** Ten `input(v, true)` calls followed by `release()` produce exactly one `commit` with the last value. Two `input(v, false)` calls produce two commits. `release()` with no change produces zero.
- [ ] **Step 2: Run** `npm run test:game`. Expected: FAIL.
- [ ] **Step 3: Implement the helper and the panel.**
  - `Volume`: a range 0–1 in steps of 0.05, shown as `NN%` with matching `aria-valuetext`.
  - `Camera sensitivity`: 0.4–2 in steps of 0.1, shown as `1.0×`.
  - `Reduced motion`: a `role="switch"` button with `aria-checked`. When `systemReducedMotion` is on, add the note "Your device already asks for reduced motion."
  - `prefsWarning` renders as `role="status"` with the suffix "Changes apply for this session only." Settings never touches the save key.
- [ ] **Step 4: Run** `npm run test:game` and `node scripts/alpha-browser.mjs`. Expected: PASS.
- [ ] **Step 5: Commit** `M2 Stage 6: Settings panel with commit-on-release sliders`.

### Task 10: 6E Crest card and confirmation copy

**Files:** Modify `crest-card.tsx` and `confirm-card.tsx`.

**Interfaces:** Consumes `crestCard` and `runLossLines` (Task 2), and `Hud.crestId` and `Hud.crestFoundBefore` (Task 3).

- [ ] **Step 1: Implement the crest card.**
  - Content: the name, `countText`, then `Saved` (bronze, with a filled-star icon) or `Not saved yet` plus the warning and `Retry save`.
  - One line per `opened` course ("Ring Isles is now open.").
  - Buttons in order: `Continue exploring` (first focus), then `Return to Skykeep`.
  - The scale animation is suppressed when `effectiveReducedMotion` is true.
  - The dialog stays named by the crest.
- [ ] **Step 2: Implement the confirm card.**
  - The consequence comes first: `runLossLines()` and, for save warnings, the existing session-only sentence. `Stay` stays first. Pass `masteryPending: courseId === "meadow" && !found.includes("meadow-mastery")`, which matches `Sim.requestConfirm`.
  - For `restart` add "Saved crests are kept." For `return-hub` add "Saved crests are kept; unsaved progress stays for this session."
- [ ] **Step 3: Run** `node scripts/alpha-browser.mjs --m2-camera` (its crest and confirmation flow) and `--m1-only`. Expected: PASS.
- [ ] **Step 4: Commit** `M2 Stage 6: crest card save state, gate unlock and exact confirmation consequences`.

### Task 11: 6F Palette, contrast, focus rings, touch-dock layout and reduced motion

**Files:** Modify `src/styles.css` and component classes. Create `src/game/palette.test.ts`.

- [ ] **Step 1: Write failing test `palette.test.ts`.** Parse the `@theme` tokens from `src/styles.css` and assert WCAG ratios:
  - Text pairs at 4.5 or more: ink/paper, paper/ink, muted/paper, paper/coral-deep, paper/teal, bronze/paper, gold/ink, and ink on `paper@90%` composited over `#000000` and over `#ffffff`.
  - UI pairs at 3 or more: ink focus ring on paper, gold focus ring on ink, ink control border on sky, ink control border on paper.
- [ ] **Step 2: Run** `npm run test:game`. Expected: FAIL (the tokens do not exist yet).
- [ ] **Step 3: Implement.**
  - Add the S6-5 tokens. Filled primary buttons become `bg-keep-coral-deep`, the eyebrow becomes `text-keep-teal`, and the red tracker becomes `text-keep-coral-deep`.
  - Dialogs on `keep-ink` use `focus-visible:outline-keep-gold`.
  - Touch buttons and the joystick get a 2 px `keep-ink` border.
  - Under `@media (max-height: 420px)` the `.touch-dock` becomes a two-column grid with `Jump` spanning both columns.
  - Add `@media (prefers-reduced-motion: reduce) { .crest-pop { animation: none } }`.
- [ ] **Step 4: Run** `npm run test:game` and `node scripts/alpha-browser.mjs`. Expected: PASS. Visually review the landscape and portrait captures.
- [ ] **Step 5: Commit** `M2 Stage 6: contrast-safe tokens, dark-surface focus rings, landscape dock`.

## Phase C — Evidence

### Task 12: Interface browser gate (dev and production)

**Files:** Create `scripts/m2-ui-check.mjs`. Modify `scripts/alpha-browser.mjs` (`--m2-ui` flag, allowed in both modes) and `package.json` (`"ui:m2": "node scripts/alpha-browser.mjs --m2-ui && node scripts/alpha-browser.mjs --m2-ui --production"`).

**Interfaces:** Produces `runM2UiChecks({ browser, origin, dir, mode }): Promise<object>`, which writes `m2-ui-summary.json` and screenshots to `dir`. It uses only real input, storage seeding and `__controlsTest.snapshot()`, so it runs unchanged in production.

- [ ] **Step 1: Write the scenarios.** Each one asserts no page or console errors:
  0. **Loading:** with the client entry module delayed by 1 s (`page.route`), the server-rendered title shows `Opening Skykeep…` with a disabled primary button and no percentage. The button is enabled once `ready`.
  1. **New save:** the title shows `Start` and no count. Controls and Settings open from the title, and `Back` returns focus to their opener. Double-clicking `Start` reaches `play` (dev: the recording holds exactly one `start`).
  2. **Returning save** (seeded `keep-roof` and `meadow-summit`): `Continue` plus `2 of 11 crests saved`. After continuing, the snapshot is at the Skykeep spawn with `found` preserved.
  3. **Protected saves** (corrupt string; `{"v":7}`): `Play this session` plus the warning. The raw save is byte-identical after Play and after `Retry save`.
  4. **Boot failure** (init script makes the first `getContext("webgl2"|"webgl")` return `null`): the error shows `Try again`. Clicking it reaches title with storage unchanged.
  5. **Menus:** Pause → Course Journal (active course first, 11 rows, status text) → Back focuses `Course Journal`. The same for Settings and Controls. From Title and Pause, test fresh and held south/Menu while subpanels are open: no start/resume below the panel and no held activation on return (Review Focus 1).
  6. **Prefs:**
     - A volume drag makes one prefs `setItem` call (counted in an init script). ArrowRight makes one write per step.
     - Reload reads the values back with the save key untouched.
     - With prefs writes denied: a warning appears, the value applies for the session, the save key is unchanged, and there is one write attempt per commit (Review Focus 4).
  7. **Crest retry:**
     - With save writes denied, walk to `keep-courtyard` with the same keyboard path as `m2CrestBrowserCheck`.
     - The card shows `Not saved yet`, then `Retry save` with storage allowed changes it to `Saved`.
     - The Journal row moves from `Earned this session - not saved` to `Saved`.
     - A reload with a still-pending crest shows `Not earned`.
  8. **Stay and fresh confirmation:** Return with a denied save opens `Progress not saved`. `Stay` returns to the crest card with focus on `Return to Skykeep`. Holding Enter across the dialog produces no second transition. `Return with warning` produces exactly one hub load.
  9. **Muted and reduced motion:** the cue lane, crest card and save chip still show all their text with `muted: true` and `reducedMotion: true`.
- [ ] **Step 2: Run** `npm run ui:m2`. Expected: it fails where a surface is incomplete. Fix the owning task's surface, not the assertion.
- [ ] **Step 3: Run until green.** Expected: `{ mode: "dev", m2Ui: true }` and `{ mode: "production", m2Ui: true }`, with screenshots for title/hud/pause/journal/settings/controls/crest/confirm at desktop, portrait and landscape.
- [ ] **Step 4: Commit** `M2 Stage 6: interface browser gate for saves, menus, prefs, crest and confirmation`.

### Task 13: Layout, touch, area and announcement checks

**Files:** Create `scripts/ui-geometry.mjs` and `scripts/ui-geometry.test.mjs`. Modify `scripts/m2-ui-check.mjs` and `src/game/game.ts`.

**Interfaces:**
- Produces `unionArea(rects: {x,y,width,height}[]): number`, `overlapping(rects): [number, number][]` and `undersized(rects, min = 44): number[]`.
- In dev only, `window.__controlsTest` gains `pose(setup: { course; pos; camYaw?; camPitch? }): Snapshot` (same semantics as the camera fixture's `pose`, including `world.load` on a course change, and it calls `recorder?.invalidate("QA pose")`) and `project(point: [number, number, number]): { x: number; y: number; visible: boolean }` in CSS px. Production asserts both are absent.

- [ ] **Step 1: Write failing tests** `"unionArea does not double-count overlap"` (two 10×10 squares overlapping by 5×10 have area 150), `"overlapping finds touching targets"` and `"undersized flags 43 px"`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL. Then implement `ui-geometry.mjs`. Expected: PASS.
- [ ] **Step 3: Add the dev hooks to `game.ts`** behind `import.meta.env.DEV`, and add a production assertion to `alpha-browser.mjs`.
- [ ] **Step 4: Add scenarios to `m2-ui-check.mjs`** (dev for posed states, both modes otherwise):
  - **Area:** at 1280×800 and 1280×720, with Meadow posed, the reds tracker visible, a save warning, `Not saved yet`, and a lesson shown, the union of `[data-hud-surface]` is at most `0.20` of the viewport. Record the ratio.
  - **Touch:** at 390×844, 844×390 and 640×360 (`hasTouch`, `isMobile`), check every visible control in the overlay and every action in every dialog (title, pause and each panel, crest card, confirm card): `undersized` is empty, `overlapping` is empty, `scrollWidth <= innerWidth`, and each action scrolled into view sits inside both the viewport and its dialog.
  - **Orientation:** hold the joystick, then rotate from 390×844 to 844×390 mid-play. The snapshot stops moving within 3 frames. Rotating with the Pause dialog open keeps focus inside it (Review Focus 5).
  - **Focus:** tap Pause, then Resume, and `document.activeElement` is the canvas.
  - **Announcements:** posed at the Ring Isles gate with 0 crests, pressing `G` makes the live region read `Ring Isles needs 1 crest`. Crest and checkpoint events each announce once, and lesson changes announce nothing.
- [ ] **Step 5: Run** `npm run ui:m2`. Expected: PASS in both modes, with the area ratios and touch results in `m2-ui-summary.json`.
- [ ] **Step 6: Commit** `M2 Stage 6: HUD area, touch target, orientation and announcement gates`.

### Task 14: Rendered camera recheck with the real HUD

**Files:** Modify `scripts/m2-camera-check.mjs` (new export `m2CameraHudCheck`, called from the `--m2-camera` branch in `alpha-browser.mjs`).

**Interfaces:** Consumes `pose` and `project` (Task 13) and `camera-sightline-evidence.json` `scenarios[].target`.

- [ ] **Step 1: Implement.**
  - For each of the 26 scenarios, open the real app at the scenario viewport (a touch context for both sizes), press Start, `pose` to `playerCenter`/`yawRad`/`pitchRad`, wait 2 frames, and screenshot `<id>-<w>x<h>-hud-still.png`.
  - Then hold `W` for 20 frames and screenshot `-hud-moving.png`.
  - Require the mandatory targets to be visible at their locked still poses, and assert that visible targets lie outside every HUD, touch control and cue lane rectangle. Record any intentional loss of visibility during the moving frame and review it against the shot's intent; a missing mandatory landing is a failure.
  - Keep the existing 26 fixture cases and WP3 assertions unchanged.
  - Add named captures for review: `SK-V01`/`SK-V01B` (west-bypass cue), `SK-V05` (KP05 tree clearance), `MR-V02` (landing disc), `MR-V05` (enabled portal and prompt), `MR-V06` (launch edge, first landing, brake margin, missed-jump catch).
- [ ] **Step 2: Run** `npm run camera:m2`. Expected: the original 26 cases pass with zero near-plane violations, and 52 HUD captures show no hidden target. Record the results in `m2-camera-hud.json`.
- [ ] **Step 3: Review all 52 HUD frames and the six named captures by eye.** Record the verdicts (including any misleading support silhouette) in `docs/verification/m2-camera-hud-review.md`.
- [ ] **Step 4: Commit** `M2 Stage 6: sightline recheck with real HUD and touch controls`.

### Task 15: `verify:m2` single-candidate runner

**Files:** Modify `scripts/alpha-verify.mjs` (`--m2` implies `--m1`) and `package.json` (`"verify:m2": "node scripts/alpha-verify.mjs --m2"`). Update `docs/verification/m2-candidate-readiness.md` and `roadmap-status.md`.

- [ ] **Step 1: Implement.**
  - After the existing checks, `--m2` runs `course-check` (`npm run course:check`), `browser-m2-camera` (`alpha-browser.mjs --m2-camera`), `browser-m2-ui-dev` and `browser-m2-ui-production` (when built).
  - `summary.milestoneM2Stage6` reads "automated Stage 6 checks passed; human graybox and owner review still required" only when everything passes.
  - The summary lists the replay test names covering the 11-crest replay with reload and the preserved 5,460-tick replay.
- [ ] **Step 2: Commit** the verifier and prepare the executable freeze changes (Task 17, steps 1–3) before pinning the runtime candidate.
- [ ] **Step 3: Run** `npm run verify:m2` on a clean, isolated checkout of the candidate SHA. Expected: `passed: true` and `checkoutUnchanged: true`. Logs and screenshots go under `artifacts/game-qa/<sha>-<timestamp>/`.
- [ ] **Step 4: Record** the SHA, environment and check table in `m2-candidate-readiness.md`. Note the S6-2 controller expectation change in `roadmap-status.md`. Record these results separately from executable changes.

### Task 16: Human graybox test kit and record

**Files:** Create `docs/verification/m2-graybox-test-kit.md` (it reuses the device harness from [m1-human-test-kit.md](../../verification/m1-human-test-kit.md)) and `docs/verification/m2-graybox-matrix.md`.

- [ ] **Step 1: Write the kit.**
  - Modalities: keyboard and mouse, a physical standard controller, physical iOS Safari, and physical Android Chrome, each phone in both orientations. Every modality starts from a fresh disposable save.
  - The checklist covers:
    - all 11 objectives with legal input
    - refusal and admission at gates 0/1/3
    - red counts, both Meadow checkpoints, a mastery retry, and portal/return
    - durable restoration and reload
    - one denied-storage run using Safari private mode where it applies
  - Each session records SHA, device/browser, viewport, input, save outcome, retries, blockers and captures. Defects use the P0/P1 definitions.
  - Uncoached measures: time to first movement, gate discovery and first summit.
  - Rules: no tuning from a single outlier and no fixture injection.
  - Recruitment for Stage 8 and the 24-vs-16 decision are out of scope.
- [ ] **Step 2: Write the matrix.** One row per modality and orientation, with the fields above and a link to the device-harness session upload.
- [ ] **Step 3: Commit** `M2 Stage 6: human graybox kit and record matrix`.
- [ ] **Step 4 (human):** Run the four modalities on the Task 15 SHA, fill the matrix, and close every P0/P1 control, save, camera or traversal defect. A fix produces a new SHA, which means re-running Task 15 and the affected rows. Owner review of the matrix, `m2-camera-hud-review.md` and the verify summary is the exit for this task.

### Task 17: 6H Graybox freeze and Stage 7 handoff

**Files:**
- Create: `src/game/camera-lens.ts` (`CAMERA_LENS = { fov: 52, near: 0.12, far: 240 } as const`, used by `render.ts`), `src/game/graybox-freeze.ts`, `src/game/graybox-freeze.test.ts`, `scripts/graybox-freeze.mjs`, `docs/verification/m2-graybox-freeze.json`, `docs/verification/m2-graybox-freeze.md`
- Modify: `src/game/render.ts` (use `CAMERA_LENS`), `package.json` (`"freeze:graybox"`, and register the test)

**Interfaces:** Produces `freezeManifest(): GrayboxFreeze`, where `GrayboxFreeze` holds:
- `version: 1`
- `camera: { ...CAMERA_LENS, restPitch: 0.32 }`
- `courses`, in `COURSE_ORDER`, each with: `spawn`, `killY`, `solids` (`{ index, min, max, move }` in order), `stars`, `doors`, `checkpoints`, `returnPortal`, `cues` (`{ id, x, z, r }`), and `markers` (the `k: "marker"` props)
- `restoration: RESTORE_FACADE`
- `crestManifest: M2_CREST_MANIFEST`
- `legalReplays: { name, digest }[]`, using `replayDigest(route.tickInputs)` for `alphaRoute`, `meadowRoute`, `ringRoute`, `emberRoute`, `roofRoute` and each `m2-routes.ts` export

- [ ] **Step 1: Write failing tests.** `"the committed freeze matches the live graybox"` deep-equals `freezeManifest()` against the JSON file. `"rest pitch is the Sim's spawn pitch"` asserts `new Sim().camPitch === 0.32`.
- [ ] **Step 2: Run** `npm run test:game`. Expected: FAIL (no JSON yet).
- [ ] **Step 3: Implement and commit before the Task 15 candidate is pinned.** `scripts/graybox-freeze.mjs --write` writes the JSON. Without `--write` it diffs and exits 1 on any difference. The candidate can verify a proposed baseline file before owner sign-off; it is not yet an accepted freeze.
- [ ] **Step 4: Only after the Task 16 owner sign-off,** run `npm run freeze:graybox -- --write`. Then write `m2-graybox-freeze.md`, which records:
  - the signed-off SHA and its approver and date
  - camera settings and known limits (decorative props without colliders)
  - the legal replay IDs
  - the before/after Skykeep seal-state captures (`ART/SK-V05` cases 1–4 from graybox renders)
  - the rollback recovery point per [m2-rollback-procedure.md](../../verification/m2-rollback-procedure.md)
  - the Stage 7 handoff list:
    - accepted graybox and ordered extents (this JSON)
    - the D8 status (still open until an approved rest-pitch 0.32 Meadow reference with canonical Pip exists)
    - the v0.4 art contract and v0.3 technical schedules
    - target budgets
    - representative screenshots with and without the HUD from Task 14
    - the statement that four-proxy specimen review and production import certification are reviewed separately
- [ ] **Step 5: Commit records only** as `M2 Stage 6: freeze graybox geometry and record Stage 7 handoff`. Keep the evidence linked to the reviewed runtime SHA. An executable change requires a new candidate and the affected checks.
- [ ] **Step 6: Run** `npm run test:game` and `npm run verify:m2` on the final records commit. Expected: PASS.

**Reopening rule (from 6H):** A later geometry change fails `graybox-freeze.test.ts`. To proceed, reopen the affected row in `m2-graybox-freeze.md` with a justified diff, rerun the relevant fixtures and human rows, and regenerate with `--write`. Never edit the JSON by hand to make a gate pass.

---

**Stage 6 Exit Gate:**
- `npm run verify:m2` passes on one clean SHA.
- `ui:m2` passes in dev and production.
- `camera:m2` covers 26 fixture cases plus 52 HUD frames, reviewed.
- Human graybox rows are complete for keyboard/mouse, physical controller, iOS Safari and Android Chrome (both orientations), with no open P0/P1.
- Historical replays, the 13 collision episodes and the 4,902-tick camera audit are unchanged.
- The owner has signed off the freeze SHA, and `m2-graybox-freeze.json` is committed.
- Stage 7 may then start under the art contract's release order. D8 stays a separate Stage 7 prerequisite.
