# Pip Wall Climb and Ledge Grab Implementation Plan

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../../scripts/README.md) for all development and testing.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In M3 campaign contexts only, let Pip catch any ledge a jump falls slightly short of and climb faces marked climbable, while the signed M2 game stays byte-identical.

**Architecture:** Four attached actions (`ledge`, `mantle`, `climb`, `lower`) run inside the existing fixed-step controller in `sim.ts`, switched on by an optional `moves` on the campaign context. The geometry lives in a new pure module, `climb.ts`. `Sim` gains two private fields that are hashed only when the context has `moves`, and presentation reads `player.action`.

**Tech Stack:** TypeScript, React 19 with TanStack Start, Three.js, `node:test` through `--experimental-strip-types`.

**Spec:** [`docs/superpowers/specs/2026-12-19-pip-wall-climb-ledge-grab-design.md`](../specs/2026-12-19-pip-wall-climb-ledge-grab-design.md), approved by the owner on 2026-12-19. Read it first. Line numbers below are as of `db63b5e`; unless a longer path is given, files are under `src/game/`.

## Global Constraints

- The signed M2 game stays byte-identical: "content fingerprints, graybox freeze, the 14 signed routes, the pinned capture digest and all 502 current game tests (`npm run test:game`), with no M2 expectation edited". `contentFingerprint(true, m2Context)` stays `2d720900` and `contentFingerprint(false, m2Context)` stays `8b36028d`.
- Exactly two existing expectations may change: `tests/interface/lessons.test.ts:27` (10 to 13) and `tests/simulation/review-context.test.ts:31` (M3 Skykeep's solids). Any other existing test that fails is a regression. Stop and fix the code, never the expectation.
- Both moves run only when `context.moves` is set. `m2Context` never gets it.
- Nothing is added to `Sim.player`. New `Sim` state is private and enters `replayState()` only when the context has `moves`.
- New gameplay numbers live in `CLIMB_TUNE` only. Do not edit `TUNE`, `MOVEMENT_RULES` or `CONTACT_TUNE`.
- No new button on any device.
- Procedural art and sound only. Never call image-generation tools.
- Never create a `.env` file. Never touch `public/__grok/`, `server/` or `scripts/grok-pwa-*`.
- Commit only when the owner asks ("Checkpoint locally and commit only on request"). Work on a branch, never directly on `main`. Each task ends with a checkpoint and names the message to use if commits were requested; commit by path.
- `T <file>` below means `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test <file>`. The whole game suite is `npm run test:game`.
- With the camera at yaw 0, `KeyW` moves −z, `KeyS` +z, `KeyA` −x and `KeyD` +x. Jump is `Space`; Crouch is `ShiftLeft` or `KeyC`; Dive is `KeyF` or `KeyK`.

## Review Focus

Five inputs the spec implies but does not spell out. Each has a test in the task that owns the code.

1. **Jump still held when the edge is caught, then released.** Pip stays hanging; a release is never a kick or a pull-up. (Task 5)
2. **Crouch still held from a long jump when the edge is caught.** Pip stays hanging; only a new press lets go. (Task 5)
3. **Pause, resume and course reload while attached.** A pause keeps the hang; a reload drops it and clears the grip. (Task 5)
4. **A diagonal stick at the threshold.** 45° into the wall counts as pushing in, 60° does not; sideways with Jump pulls up and never kicks. (Task 6)
5. **The camera turned while the stick is held on the wall.** The held direction keeps climbing the same way until released. (Task 7)

## Decisions made in this plan

The spec left these to the builder. The owner can change any of them before or during execution.

| Decision | Reason |
| --- | --- |
| Lowering from the top is a fourth action, `lower`. | The rig, camera and touch layer then read everything from `player.action`, and no stored direction is needed. |
| The hold-to-pull-up timer reuses `actionT`, reset on any tick the stick is not pushing in. | No new hashed state. |
| `CLIMB_TUNE` gains three values the spec's table lacks: `mantleRise` 0.6, `lowerReach` 0.6 and `minClimbDepth` 0.7. | The first two are needed to derive the pull-up path and the lowering reach; the third is the 0.7 in the spec's validation rule. |
| Climb speed scales with stick tilt. | It matches how running already works on a gamepad and touch stick. |
| After a kick from a hang or a climb, normal motion resumes on the next tick. | The attached step and the ordinary step never both run in one tick, which keeps the M2 path untouched. |
| A pull-up or a climb down to the floor arrives without an impact contact, thud or shake. | The spec asks for no thud and no shake; the contact event would add dust. |
| Catch block at x −21.4 to −19.0, z 18.4 to 20.8, top 3.2. Trellis at x −22.5 to −19.5, z 2.6 to 5.0, top 6.4, climbable on its south face. | See Task 9. They are 13.4 apart because a triple jump with a late dive from the block top can land on a 6.4 top up to 9.7 away. |
| Touch glyphs follow the action alone: hang shows pull-up and let-go, climb shows kick and let-go. | The HUD carries the action and not the stick. A hang with the stick pushed away still shows pull-up. |
| Three lessons, `ledge-hang`, `wall-climb` and `climb-down`, each shown for the first three times its state occurs per course visit. | Short enough not to nag; the count is presentation state and is not hashed. |
| `validateIntegratedContext` reports a context without both moves. | The spec says later M3 context builders must set them. |

## File Structure

| File | Responsibility |
| --- | --- |
| `climb.ts` (new) | `CLIMB_TUNE`, face names, and pure grip geometry. Imports no runtime module. |
| `levels.ts`, `progression.ts` | `Solid.climb` and `CampaignContext.moves`. |
| `content/review-context.ts`, `content/keep-m3.ts` | Switch the moves on for review builds; the two practice pieces. |
| `replay-recording.ts`, `course-validation.ts` | Fingerprint binding; authoring checks. |
| `sim.ts` | The four actions, the attached step, hashing, lessons. |
| `art/pip-motion.ts`, `camera-visibility.ts`, `art/climb-lattice.ts` (new), `render.ts`, `art/terrain.ts`, `cues.ts` | Poses, framing, the lattice marking, the practice pieces' illustrated paint, two sounds. |
| `touch-moves.ts`, `src/components/game/touch-{layer,icon}.tsx`, `lessons.ts` | Glyph choice and drawings; lesson text. |
| `m3-routes.ts` | The practice-corner input route. |
| `tests/climb-fixture.ts` (new) | Shared test level and helpers. |

---

### Task 1: Pin today's M3 routes

Do this before any other change. The values below were measured on `db63b5e`.

**Files:**
- Test: `src/game/tests/simulation/m3-baseline.test.ts` (create)

**Interfaces:**
- Consumes: `playFresh(route, observe)` from `tests/m3-play.ts`; `replayDigest` from `replay-recording.ts`.
- Produces: the regression gate every later task runs.

- [x] **Step 1: Write the test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { emberRoutes, otherVaultExit, ringRetry, ringRoutes, sectionRoute, type SectionRoute } from "@/game/m3-routes";
import { replayDigest } from "@/game/replay-recording";
import { playFresh } from "@/game/tests/m3-play";

const trip = (routes: SectionRoute[], id: string) => routes.find((route) => route.target === id)!;
// Measured on db63b5e, before wall climb and ledge grab: total ticks, the tick of the last
// award, and a digest of course, position and action on every tick.
const BASELINE: [string, () => SectionRoute, number, number, string][] = [
  ["clouds-far", () => trip(ringRoutes, "clouds-far"), 2104, 2025, "2ca4660f"],
  ["clouds-secret", () => trip(ringRoutes, "clouds-secret"), 2045, 1993, "c53e9f27"],
  ["clouds-reds", () => trip(ringRoutes, "clouds-reds"), 2743, 2708, "18c5219c"],
  ["clouds-mastery", () => trip(ringRoutes, "clouds-mastery"), 2048, 2013, "5c8b0763"],
  ["ring retry", () => ringRetry, 2404, 2324, "ebc4ee35"],
  ["ember-vault", () => trip(emberRoutes, "ember-vault"), 5222, 5128, "301fc28d"],
  ["ember-secret", () => trip(emberRoutes, "ember-secret"), 4976, 4928, "7fb3b91d"],
  ["ember-reds", () => trip(emberRoutes, "ember-reds"), 5142, 5107, "624f7dbf"],
  ["ember-mastery", () => trip(emberRoutes, "ember-mastery"), 5251, 5209, "befd89a1"],
  ["other vault exit", () => otherVaultExit, 5222, 5128, "6cff29d1"],
  ["ring section", () => sectionRoute("ring"), 8884, 8848, "e39ce85a"],
  ["ember section", () => sectionRoute("ember"), 13111, 13076, "dc2540a0"],
];

test("every recorded M3 route plays tick for tick as it did before the new moves", async () => {
  for (const [name, route, ticks, lastAward, digest] of BASELINE) {
    const trace: unknown[] = [];
    const result = await playFresh(route(), (sim) => {
      const p = sim.player;
      trace.push([sim.level.id, p.pos.x, p.pos.y, p.pos.z, p.action]);
    });
    assert.equal(result.ticks, ticks, name);
    assert.equal(result.awards.at(-1)?.tick, lastAward, name);
    assert.equal(replayDigest(trace), digest, name);
  }
});
```

- [x] **Step 2: Run it on the untouched tree**

Run: `T src/game/tests/simulation/m3-baseline.test.ts`
Expected: PASS. If a value differs, the tree is not `db63b5e`; stop and report.

- [x] **Step 3: Checkpoint**

`npm run test:game` passes with 503 tests. Commit message if requested: `Pin M3 route timings before wall climb and ledge grab`.

---

### Task 2: Scope switch, authoring type and fingerprint

**Files:**
- Create: `src/game/climb.ts`
- Modify: `src/game/levels.ts:14-19`, `src/game/progression.ts:18-26`, `src/game/content/review-context.ts:139,142-156`, `src/game/replay-recording.ts:66-88`
- Test: `src/game/tests/simulation/climb-scope.test.ts` (create)

**Interfaces:**
- Produces, from `climb.ts`:
  - `export const CLIMB_TUNE = { grabMaxRise: 1.65, hangFeet: 1.4, grabMinDrop: 0.6, hangHoldSeconds: 0.18, mantleSeconds: 0.24, mantleRise: 0.6, standInset: 0.05, regripSeconds: 0.22, climbUp: 3, climbDown: 3.6, climbSide: 2.4, pushThreshold: 0.6, axisDeadband: 0.35, lowerReach: 0.6, minClimbHeight: 2.4, minClimbDepth: 0.7 }` (a plain mutable object, like `TUNE`)
  - `export type Face = "+x" | "-x" | "+z" | "-z"` and `export const FACES: readonly Face[]`
  - `export type Moves = Readonly<{ ledgeGrab: boolean; climb: boolean }>`
  - `export const isAttached = (action: string): boolean` — true for `climb`, `ledge`, `mantle`, `lower`
- Produces elsewhere: `Solid.climb?: readonly Face[]`; `CampaignContext.moves?: Moves`.

`climb.ts` may import types only (`import type { Solid } from "@/game/levels"`), so `sim.ts`, `levels.ts` and `replay-recording.ts` can all import it without a cycle.

- [x] **Step 1: Write the failing test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { CLIMB_TUNE } from "@/game/climb";
import { m3Campaign } from "@/game/content/campaign";
import { m2Context } from "@/game/content/m2-context";
import { buildReviewContext, validateIntegratedContext } from "@/game/content/review-context";
import { contentFingerprint } from "@/game/replay-recording";
import { fixtureBindings } from "@/game/tests/m3-fixtures";

const both = { ledgeGrab: true, climb: true };

test("the signed game has no moves and every review build has both", () => {
  assert.equal(m2Context.moves, undefined);
  for (const stage of ["ring", "ember"] as const) for (const art of ["graybox", "illustrated"] as const) {
    assert.deepEqual(buildReviewContext(stage, art).moves, both);
  }
  assert.deepEqual(buildReviewContext("crown", "graybox", fixtureBindings).moves, both);
});

test("M2 fingerprints hold; an M3 fingerprint binds the moves, their tuning, practice walls and climbable faces", (t) => {
  assert.equal(contentFingerprint(true, m2Context), "2d720900");
  assert.equal(contentFingerprint(false, m2Context), "8b36028d");
  const ring = buildReviewContext("ring", "graybox");
  const base = contentFingerprint(false, ring);
  assert.notEqual(base, "0811c974", "the ring fingerprint before the moves were bound");
  assert.notEqual(contentFingerprint(false, { ...ring, moves: { ledgeGrab: true, climb: false } }), base);
  const was = CLIMB_TUNE.grabMaxRise;
  t.after(() => { CLIMB_TUNE.grabMaxRise = was; });
  CLIMB_TUNE.grabMaxRise = was + 0.01;
  assert.notEqual(contentFingerprint(false, ring), base);
  CLIMB_TUNE.grabMaxRise = was;
  const keep = ring.levels.keep!;
  const walls = { ...ring, levels: { ...ring.levels, keep: { ...keep, wallPracticeSupports: [12, 14] as const } } };
  assert.notEqual(contentFingerprint(false, walls), base);
  const solids = keep.solids.map((s, i) => i === 1 ? { ...s, climb: ["+z" as const] } : s);
  assert.notEqual(contentFingerprint(false, { ...ring, levels: { ...ring.levels, keep: { ...keep, solids } } }), base);
});

test("an integrated candidate must switch the moves on", () => {
  const crown = buildReviewContext("crown", "graybox", fixtureBindings);
  const complete = { ...crown, stage: "integrated" as const, campaign: m3Campaign };
  assert.deepEqual(validateIntegratedContext(complete), []);
  assert.ok(validateIntegratedContext({ ...complete, moves: undefined }).some((f) => f.includes("moves")));
});
```

- [x] **Step 2: Run it to see it fail**

Run: `T src/game/tests/simulation/climb-scope.test.ts`
Expected: FAIL, cannot find module `@/game/climb`.

- [x] **Step 3: Implement**

- Create `climb.ts` with the exports above.
- `levels.ts`: add `climb?: readonly Face[]` to `Solid`.
- `progression.ts`: add `moves?: Moves` to `CampaignContext`.
- `review-context.ts`: `buildReviewContext` returns `moves: { ledgeGrab: true, climb: true }`. `validateIntegratedContext` pushes `"moves must enable ledgeGrab and climb"` when either is missing.
- `replay-recording.ts`, in `contentFingerprint`: after the `steering` spread add `...(context.moves ? { moves: context.moves, climbTune: CLIMB_TUNE, wallPractice: context.boundOrder.map((id) => levelFor(context, id).wallPracticeSupports ?? null) } : {})`, and map solids as `({ min, max, move, climb }) => ({ min, max, move, ...(climb ? { climb } : {}) })`. An M2 solid has no `climb`, so its object keeps the same keys in the same order.

- [x] **Step 4: Run the tests**

Run: `T src/game/tests/simulation/climb-scope.test.ts`, then `npm run test:game` and `npm run typecheck`.
Expected: all pass. `tests/runtime/replay-recording.test.ts:266-267` still pins both M2 fingerprints.

- [x] **Step 5: Checkpoint**

Commit message if requested: `Add the M3 moves switch, climbable faces and their fingerprint binding`.

---

### Task 3: Validate climbable faces

**Files:**
- Modify: `src/game/climb.ts`, `src/game/course-validation.ts:46-51`
- Test: `src/game/tests/simulation/course-validation.test.ts` (add one test)

**Interfaces:**
- Consumes: `CLIMB_TUNE`, `FACES`, `Face` from Task 2.
- Produces: `export type Body = Readonly<{ halfX: number; halfY: number; gap: number; lift: number }>` and `export function exposedHeight(index: number, solids: readonly Pick<Solid, "min" | "max" | "move">[], face: Face, body: Body): number` in `climb.ts`. `gap` is the distance kept from a face (`CONTACT_TUNE.separation`); `lift` is the height of the feet above a surface after a pull-up (`CONTACT_TUNE.ledgeSeparation`).

- [x] **Step 1: Write the failing test**

Change the file's `levels` import to `import { LEVELS, plat, type Level, type Solid } from "@/game/levels";`, add `import { buildReviewContext } from "@/game/content/review-context";` and `import type { CampaignContext } from "@/game/progression";`, and append:

```ts
const withKeep = (extra: Solid[], patch: Partial<Level> = {}): CampaignContext => ({
  ...m2Context, moves: { ledgeGrab: true, climb: true },
  levels: { ...m2Context.levels, keep: { ...LEVELS.keep, solids: [...LEVELS.keep.solids, ...extra], ...patch } },
});
const climbError = (context: CampaignContext, pattern: RegExp) =>
  validateCatalog(context).findings.some((f) => f.severity === "error" && pattern.test(f.message));

test("a climbable face must be named, static, thick, tall and never a wall that is kicked", () => {
  const wall = (patch: Partial<Solid> = {}): Solid => ({ ...plat(-21, 6.4, 3.8, 3, 2.4, 6.4, "wood"), climb: ["+z"], ...patch });
  assert.equal(climbError(withKeep([wall()]), /climb/), false);
  assert.ok(climbError(withKeep([wall({ climb: ["up"] as unknown as Solid["climb"] })]), /unknown climb face: up/));
  assert.ok(climbError(withKeep([wall({ climb: ["+z", "+z"] })]), /duplicate climb face: \+z/));
  assert.ok(climbError(withKeep([wall({ move: { axis: "x", amp: 1, period: 4 } })]), /climbable solid cannot move/));
  assert.ok(climbError(withKeep([{ ...plat(-21, 6.4, 3.8, 3, 0.6, 6.4, "wood"), climb: ["+z"] }]), /climb face \+z is thinner than 0\.7/));
  assert.ok(climbError(withKeep([{ ...plat(-21, 2.3, 3.8, 3, 2.4, 2.3, "wood"), climb: ["+z"] }]), /climb face \+z is exposed for less than 2\.4/));
  // A terrace against the face hides its lower 4.2. A slab that starts above the top hides nothing.
  assert.ok(climbError(withKeep([wall(), plat(-21, 4.2, 6.1, 3, 2.2, 4.2, "stone")]), /exposed for less than 2\.4/));
  assert.equal(climbError(withKeep([wall(), plat(-21, 8, 6.1, 3, 2.2, 1, "stone")]), /climb/), false);
  const practice = LEVELS.keep.solids.map((s, i) => i === 13 ? { ...s, climb: ["+x" as const] } : s);
  assert.ok(climbError(withKeep([], { solids: practice }), /practice wall/));
  const ember = buildReviewContext("ember", "graybox");
  ember.levels.ember!.solids[17].climb = ["+x"];
  assert.ok(climbError(ember, /kicked by an attempt rule/));
});
```

- [x] **Step 2: Run it to see it fail**

Run: `T src/game/tests/simulation/course-validation.test.ts`
Expected: FAIL. No finding mentions an unknown climb face.

- [x] **Step 3: Implement**

`exposedHeight` returns the solid's top minus the higher of its own bottom and the highest top, at or below its own top, among other static solids whose plan overlaps the strip in front of the face. The strip runs the face's full width and extends `2 * body.halfX + body.gap` outward. A static solid in that strip that starts below the top and ends above it hides the face, so return 0. One that starts at or above the top hides nothing.

In `validateCatalog`, inside the solids loop, for a solid with `climb` add an error for each rule, with these exact messages. Skip the two size rules for a name that is unknown or repeated.

| Rule | Message |
| --- | --- |
| A name outside `FACES` | `"unknown climb face: " + name` |
| A name listed twice | `"duplicate climb face: " + name` |
| `solid.move` is set | `"climbable solid cannot move"` |
| Extent along the face's normal below `CLIMB_TUNE.minClimbDepth` | `"climb face " + name + " is thinner than 0.7"` |
| `exposedHeight` below `CLIMB_TUNE.minClimbHeight` | `"climb face " + name + " is exposed for less than 2.4"` |
| The index is in `level.wallPracticeSupports` | `"climb face on a wall-kick practice wall"` |
| A `kick` step of `context.attempts[id]` names the index | `"climb face on a wall kicked by an attempt rule"` |

Build the two numbers in the messages from `CLIMB_TUNE`. Pass `{ halfX: TUNE.halfX, halfY: TUNE.halfY, gap: CONTACT_TUNE.separation, lift: CONTACT_TUNE.ledgeSeparation }` as the body; both tuning objects come from `sim.ts`, which this file already imports.

- [x] **Step 4: Run the tests**

Run: `T src/game/tests/simulation/course-validation.test.ts`, then `npm run test:game`.
Expected: all pass.

- [x] **Step 5: Checkpoint**

Commit message if requested: `Validate climbable faces`.

---

### Task 4: Grip geometry

**Files:**
- Modify: `src/game/climb.ts`
- Test: `src/game/tests/simulation/climb-geometry.test.ts` (create)

**Interfaces:**
- Produces, all pure and exported from `climb.ts`:
  - `type Box = { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number }` (the shape of `sim.ts`'s `Aabb`) and `type Vec = { x: number; y: number; z: number }`
  - `faceOf(nx: number, nz: number): Face` and `normalOf(face: Face): { nx: number; nz: number }`
  - `climbs(solid: { climb?: readonly Face[] }, nx: number, nz: number): boolean`
  - `hangPose(box: Box, nx: number, nz: number, along: number, body: Body): Vec` — Pip's centre while hanging on the face with outward normal `(nx, nz)`: feet `hangFeet` below the top, `halfX + gap` out from the face, at `along` on the other horizontal axis
  - `standPose(box, nx, nz, along, body): Vec` — his centre after the pull-up: feet `lift` above the top, body `standInset` inside the edge
  - `mantlePose(hang: Vec, stand: Vec, t: number): Vec` — for `t` up to `mantleRise`, rise from `hang.y` to `stand.y` at `hang`'s x and z; after it, move level from `hang`'s x and z to `stand`'s. Return a copy of `hang` itself for `t <= 0` and of `stand` itself for `t >= 1`: the test compares with `deepEqual`, and interpolating to the end point can miss it by a rounding error
  - `fits(at: Vec, boxes: readonly Box[], body: Body): boolean` — a body centred at `at` overlaps no box
  - `canMantle(boxes: readonly Box[], hang: Vec, stand: Vec, body: Body): boolean` — the column from the hang pose up to standing height is clear, the level move to the stand pose is clear, and some box whose top is within 0.05 below the standing feet contains the stand centre in plan
  - `grabPose(box: Box, boxes: readonly Box[], nx: number, nz: number, at: Vec, minRise: number, body: Body): { hang: Vec; stand: Vec } | null` — the spec's conditions 6 to 9
  - `faceSpan(box: Box, nx: number, nz: number, body: Body): { min: number; max: number }` — where Pip's centre may sit along the face: its extent inset by `halfX` at each side
  - `climbFeet(box: Box): { min: number; max: number }` — the legal feet heights on a face: `minY - hangFeet` to `maxY - hangFeet`

- [x] **Step 1: Write the failing tests**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { canMantle, climbFeet, climbs, faceOf, faceSpan, fits, grabPose, hangPose, mantlePose, normalOf, standPose, type Box } from "@/game/climb";

const body = { halfX: 0.32, halfY: 0.58, gap: 0.001, lift: 0.002 };
const box = (minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): Box => ({ minX, minY, minZ, maxX, maxY, maxZ });
const floor = box(-20, -2, -20, 20, 0, 20);
const block = (top = 3.2) => box(-2, 0, -8, 2, top, -4);                       // south face at z -4
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const at = (feet: number, x = 0) => ({ x, y: feet + 0.58, z: -4 + 0.321 });
const grab = (boxes: Box[], feet: number, x = 0) => grabPose(boxes[1], boxes, 0, 1, at(feet, x), 1.15, body);

test("faces and normals agree", () => {
  for (const face of ["+x", "-x", "+z", "-z"] as const) {
    const { nx, nz } = normalOf(face);
    assert.equal(faceOf(nx, nz), face);
    assert.equal(climbs({ climb: [face] }, nx, nz), true);
    assert.equal(climbs({ climb: [face] }, -nx, -nz), false);
  }
  assert.equal(climbs({}, 0, 1), false);
});

test("hang, stand and pull-up poses sit on the gripped face", () => {
  const hang = hangPose(block(), 0, 1, 0.5, body), stand = standPose(block(), 0, 1, 0.5, body);
  assert.ok(near(hang.x, 0.5) && near(hang.y, 3.2 - 1.4 + 0.58) && near(hang.z, -4 + 0.321));
  assert.ok(near(stand.x, 0.5) && near(stand.y, 3.2 + 0.58 + 0.002) && near(stand.z, -4 - 0.37));
  const west = hangPose(block(), -1, 0, -6, body);
  assert.ok(near(west.x, -2 - 0.321) && near(west.z, -6));
  assert.deepEqual(mantlePose(hang, stand, 0), hang);
  const turn = mantlePose(hang, stand, 0.6);
  assert.ok(near(turn.y, stand.y) && near(turn.z, hang.z));
  assert.deepEqual(mantlePose(hang, stand, 1), stand);
  assert.deepEqual(faceSpan(block(), 0, 1, body), { min: -2 + 0.32, max: 2 - 0.32 });
  assert.deepEqual(climbFeet(block()), { min: 0 - 1.4, max: 3.2 - 1.4 });
});

test("an edge is caught only between 1.15 and 1.65 above the feet", () => {
  const boxes = [floor, block()];
  assert.ok(grab(boxes, 1.8));
  assert.ok(grab(boxes, 3.2 - 1.65));
  assert.equal(grab(boxes, 3.2 - 1.66), null);
  assert.equal(grab(boxes, 3.2 - 1.15), null);
  assert.equal(grab(boxes, 1.8, 2.1), null, "past the corner there is nothing to stand on");
});

test("Pip never hangs with his boots near the ground: the edge must be 2.0 up", () => {
  assert.ok(grab([floor, block(2.0)], 0.6));
  assert.equal(grab([floor, block(1.99)], 0.6), null);
});

test("no catch where the pull-up is blocked or the ledge is too thin to stand on", () => {
  assert.equal(grab([floor, block(), box(-2, 3.2, -5, 2, 4.2, -4)], 1.8), null, "a crate on the edge");
  assert.equal(grab([floor, block(), box(-2, 3.0, -4, 2, 3.5, -3)], 1.8), null, "a slab over the hang");
  assert.equal(grab([floor, box(-2, 2.9, -4.3, 2, 3.2, -4)], 1.8), null, "a shelf 0.3 deep");
  assert.ok(grab([floor, box(-2, 2.9, -4.4, 2, 3.2, -4)], 1.8), "a shelf 0.4 deep");
  const hang = hangPose(block(), 0, 1, 0, body), stand = standPose(block(), 0, 1, 0, body);
  assert.equal(canMantle([floor, block()], hang, stand, body), true);
  assert.equal(fits(hang, [floor, block()], body), true);
  assert.equal(fits({ ...hang, z: -4 }, [floor, block()], body), false);
});
```

- [x] **Step 2: Run them to see them fail**

Run: `T src/game/tests/simulation/climb-geometry.test.ts`
Expected: FAIL, `grabPose` is not exported.

- [x] **Step 3: Implement the functions**

`grabPose` takes `along` from `at` (z for an x face, x for a z face) and returns the two poses when all of these hold, else `null`:

1. `minRise < box.maxY - feet <= CLIMB_TUNE.grabMaxRise`, where `feet = at.y - body.halfY`.
2. `fits(hang, boxes, body)`.
3. The body's footprint at the hang pose, from `grabMinDrop` below the hanging feet up to them, overlaps no box.
4. `canMantle(boxes, hang, stand, body)`.

Use the same strict overlap test as `sim.ts:176`, so touching faces do not count.

- [x] **Step 4: Run the tests**

Run: `T src/game/tests/simulation/climb-geometry.test.ts`
Expected: PASS.

- [x] **Step 5: Checkpoint**

Commit message if requested: `Add pure grip geometry`.

---

## The attached step (reference for Tasks 5 to 8)

Tasks 5 to 8 build this in stages. It is given once here because the tests and signatures do not determine its order.

**New module constants in `sim.ts`:**

```ts
const BODY = { halfX: TUNE.halfX, halfY: TUNE.halfY, gap: CONTACT_TUNE.separation, lift: CONTACT_TUNE.ledgeSeparation };
const CATCHES: ReadonlySet<Action> = new Set(["jump", "double", "triple", "long", "back"]);
```

**New private members of `Sim`:** `grip = -1` (gripped collider index), `regrip = 0` (seconds), `steerX = 0` and `steerZ = 0` (this tick's stick direction in the world, zero below `runDeadzone`; set each tick, so not hashed), `moveLessons = { hang: 0, climb: 0, lower: 0 }` (presentation only), and `private get moves() { return this.context.moves; }`. A field initializer cannot read the context (`sim.ts:183`), hence the getter.

**Invariant:** `grip >= 0` exactly while `player.action` is `climb`, `ledge`, `mantle` or `lower`.

**Changes to `stepPlay` (`sim.ts:903`):**

1. Carry (`:906`): apply the platform delta from `p.support` when it is set, else from `grip` when it is set.
2. After the timers (`:974`): `this.regrip = Math.max(0, this.regrip - dt)`, and `if (this.grip >= 0 && !isAttached(p.action)) this.grip = -1`. Damage, a stomp bounce or anything else that changes the action therefore lets go.
3. After `wx` and `wz` are known (`:987`): store `steerX` and `steerZ`.
4. Replace the `const prevG`, `vx`, `vy`, `vz` and `incomingY` declarations with `let prevG = p.grounded, vx = 0, vy = 0, vz = 0, incomingY = 0;` before the branch below.
5. Branch. Everything from the slide timer (`:997`) through `snapGround()` (`:1078`) becomes the `else`:

```ts
if (this.grip < 0 && this.moves?.climb) this.tryLower();          // Task 8
if (this.grip >= 0) {
  prevG = false;
  this.stepAttached(dt, a, wx, wz, mag);
} else {
  // ...the existing block, unchanged except for these lines:
  prevG = p.grounded; vx = p.vel.x; vy = p.vel.y; vz = p.vel.z;
  this.moveAxis("x", p.vel.x * dt);
  if (this.grip < 0) this.moveAxis("z", p.vel.z * dt);
  this.settleWall(dt);
  incomingY = !prevG && p.grounded ? vy : p.vel.y;
  if (this.grip < 0) { this.moveY(p.vel.y * dt); this.snapGround(); }
}
```

6. Landing block (`:1084`): skip the `impact` contact when `p.action` is `mantle` or `climb`. `onLand()` (`:1324`) skips the shake and `sfx.land` for those two and otherwise treats them like a plain landing, which resets the chain and sets `idle`.
7. `moveAxis` (`:1462`): after `this.contactWall = hit;` add `if (this.tryAttach(hit)) return;`.
8. `placeAt` (`:716`): `this.grip = -1; this.regrip = 0;`. `load` (`:634`): reset `moveLessons`.
9. `replayState` (`:611`): after the `attempts` spread add `...(this.moves ? { grip: this.grip, regrip: this.regrip } : {})`.

Every new branch needs `this.moves` or `grip >= 0`, and `grip` is only ever set where `this.moves` exists. In the signed game the tick therefore runs the same arithmetic in the same order as today.

**`private tryAttach(hit: number): boolean`** — called once a wall contact with collider `hit` is resolved, so `p.wallX` and `p.wallZ` already hold the face's outward normal.

```
return false unless this.moves, grip < 0, regrip <= 0 and p.stun <= 0
box = colliders[hit]; solid = solids[hit]; along = Pip's coordinate along the face

CLIMB (Task 7), tested first: moves.climb, solid static, climbs(solid, wallX, wallZ),
  action not dive, pound or hurt, and
  - in the air: nothing more
  - on the ground: action idle or run, and -(steerX*wallX + steerZ*wallZ) >= pushThreshold
  pose: feet clamped into climbFeet(box), along clamped into faceSpan(box), flush to the face
  attach as "climb" if fits(pose); count moveLessons.climb

LEDGE (Task 5): moves.ledgeGrab, not grounded, CATCHES.has(action), vel.y <= 0, buffer <= 0,
  hit not in level.wallPracticeSupports
  pose = grabPose(box, colliders, wallX, wallZ, p.pos, CONTACT_TUNE.ledgeAirMaxRise, BODY)
  attach as "ledge" at pose.hang if pose; count moveLessons.hang

on attach: grip = hit; pos = pose; vel = 0; yaw = atan2(wallX, wallZ); grounded = false;
  support = -1; coyote = 0; buffer = 0; action set; actionT = 0;
  cancel the long-jump attempt and emit { kind: "override" } as the pound does (:1004); sfx.grab()
```

**`private stepAttached(dt: number, a: Actions, wx: number, wz: number, mag: number): void`**

```
box = colliders[grip]; nx = wallX; nz = wallZ; along = Pip's coordinate along the face
hang = hangPose(...); stand = standPose(...)
push = mag > runDeadzone ? -(wx*nx + wz*nz) : 0        // +1 into the wall, -1 away
side = mag > runDeadzone ? the stick's component along the face : 0
jump = a.jumpSeq.includes(true)
yaw = atan2(nx, nz); vel = 0; buffer = 0
settleWall(dt); contactWall = grip       // today's re-arm rule decides whether a kick is available:
if (wallReady) wallT = wallContactSeconds   // Pip sits 0.001 off the face, so the latch re-arms after 0.16 s

mantle or lower (Tasks 6 and 8):
  t = min(1, actionT / mantleSeconds)
  pos = mantlePose(hang, stand, action === "mantle" ? t : 1 - t)
  if the body overlaps anything: release()
  else if t >= 1 and mantle: pos = stand; grounded = true; support = grip; grip = -1
       (the action stays "mantle" so the landing block sees it)
  else if t >= 1 and lower: action = "climb"; actionT = 0
  return

if overlapsAny() >= 0: release(); return                // squeezed by a moving solid
if a.attackPressed || a.crouchPressed: release(); return

ledge:
  if jump and push <= -pushThreshold: kickOff(); return                          // Task 6
  if (jump or (push >= pushThreshold and actionT >= hangHoldSeconds)) and canMantle(...):
    action = "mantle"; actionT = 0; sfx.mantle(); return                          // Task 6
  if push < pushThreshold: actionT = 0
  pos = hang

climb (Task 7):
  if jump and kickOff(): return
  vy = push >= axisDeadband ? climbUp*push*mag : push <= -axisDeadband ? climbDown*push*mag : 0
  vt = |side| >= axisDeadband ? climbSide*side*mag : 0
  move along the face by vt*dt, clamped into faceSpan(box); undo it if the body then overlaps
  this.moveY(vy*dt); clamp the feet to climbFeet(box).max
  if p.grounded: grip = -1; return          // the floor; the action stays "climb" for the landing block
  if feet + hangFeet < box.minY: release(); return        // past the bottom of the face
  if at the top, push >= pushThreshold and canMantle(...): action = "mantle"; actionT = 0; sfx.mantle()
  runPhase += (|vy| + |vt|) * dt * 2.1; when floor(runPhase / PI) changes: sfx.step(solids[grip].mat)
```

**`private release()`**: `grip = -1; regrip = regripSeconds; action = "idle"; actionT = 0; vel = 0`.

**`private kickOff(wx: number, wz: number): boolean`**: `buffer = TUNE.buffer; this.tryJump(wx, wz)`. If the action is now `wall`, set `grip = -1` and `regrip = regripSeconds` and return true; else `buffer = 0` and return false. `tryJump`'s wall branch (`:1251`) then emits `kick`, gives practice credit and sets `wallLatch`, exactly as today.

---

### Task 5: Catch and hang

**Files:**
- Create: `src/game/tests/climb-fixture.ts`
- Modify: `src/game/sim.ts` (`:115-128` `Action`, plus reference changes 1 to 9 above, the `ledge` branch of `tryAttach`, and `stepAttached` for a resting hang), `src/game/cues.ts` (a silent `grab()` stub that Task 12 fills in)
- Test: `src/game/tests/simulation/ledge-grab.test.ts` (create)

**Interfaces:**
- Consumes: `grabPose`, `hangPose`, `standPose`, `isAttached`, `CLIMB_TUNE` from `climb.ts`.
- Produces: `Action` gains `"climb" | "ledge" | "mantle" | "lower"`. `sim.replayState()` gains `grip` and `regrip` when the context has `moves`. The fixture below.

- [x] **Step 1: Write the fixture**

```ts
// src/game/tests/climb-fixture.ts — test only.
import assert from "node:assert/strict";
import { m2Context } from "@/game/content/m2-context";
import type { AttemptRule } from "@/game/course-rules";
import { LEVELS, plat, type Level, type Solid } from "@/game/levels";
import { courseFixture } from "@/game/m2-test-fixture";
import type { CampaignContext } from "@/game/progression";

export const MOVES = { ledgeGrab: true, climb: true } as const;
/** The signed levels with both moves on and a test level in place of Ring Isles. Solid 0 is a floor whose top is y 0. */
export function climbContext(solids: Solid[], patch: Partial<Level> = {}, rules: AttemptRule[] = []): CampaignContext {
  const clouds: Level = {
    ...LEVELS.clouds, solids: [plat(0, 0, 0, 40, 40, 2, "cloud"), ...solids],
    stars: [], coins: [], enemies: [], cues: [], checkpoints: [], ...patch,
  };
  return { ...m2Context, moves: MOVES, levels: { ...m2Context.levels, clouds }, attempts: { clouds: rules } };
}
export function climbFixture(
  solids: Solid[], pos: { x: number; y: number; z: number }, patch: Partial<Level> = {}, rules: AttemptRule[] = [],
) {
  const game = courseFixture("clouds", pos, climbContext(solids, patch, rules));
  const p = game.sim.player;
  /** Tick `keys` until `done()`, at most `limit` times. Returns the ticks run. */
  const until = (keys: string[], done: () => boolean, limit = 120) => {
    let n = 0;
    while (!done() && n < limit) { game.tick(keys); n++; }
    return n;
  };
  /** Put Pip in the air, mid-move, with no coyote time left from the ground he stood on. */
  const airborne = (at: { x: number; y: number; z: number }, vel: { x: number; y: number; z: number }, action = p.action) => {
    Object.assign(p.pos, at);
    Object.assign(p.vel, vel);
    p.grounded = false; p.support = -1; p.coyote = 0; p.action = action;
  };
  return { ...game, p, until, airborne, grip: () => game.sim.replayState().grip };
}

export const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
/** A stone block 4 by 4 whose south face is at z -4. */
export const block = (top = 3.2): Solid => plat(0, top, -6, 4, 4, top, "stone");
/** On the floor, just south of the block. */
export const BLOCK_START = { x: 0, y: 0.58, z: -3 };
/** Jump at the block from the floor beside it and catch its edge. */
export function hanging(solids: Solid[] = [block()], patch: Partial<Level> = {}) {
  const game = climbFixture(solids, BLOCK_START, patch);
  game.tick([], 3);
  game.until(["KeyW", "Space"], () => game.p.action === "ledge", 60);
  assert.equal(game.p.action, "ledge");
  return game;
}
```

- [x] **Step 2: Write the failing tests**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReviewContext } from "@/game/content/review-context";
import { plat, type Level, type Solid } from "@/game/levels";
import { courseFixture, memoryCampaign } from "@/game/m2-test-fixture";
import { Sim, TUNE, type Action } from "@/game/sim";
import { block, BLOCK_START as START, climbFixture, hanging, near } from "@/game/tests/climb-fixture";

const HANG = { x: 0, y: 3.2 - 1.4 + 0.58, z: -4 + 0.32 + 0.001 };
/** Drop Pip against the block in a given action and report whether he ever hangs. */
function falling(action: Action, top: number, feet: number, solids: Solid[] = [block(top)], patch: Partial<Level> = {}) {
  const game = climbFixture(solids, START, patch);
  game.tick([], 3);
  game.airborne({ x: 0, y: feet + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 }, action);
  let caught = false;
  for (let n = 0; n < 30 && !game.p.grounded; n++) { game.tick(["KeyW"]); caught ||= game.p.action === "ledge"; }
  game.input.dispose();
  return caught;
}

test("a jump that falls short catches the edge at the top of its arc, never while rising", () => {
  const game = climbFixture([block()], START);
  game.tick([], 3);
  const { p } = game;
  let rising = false, speedBefore = 0;
  for (let n = 0; n < 60 && p.action !== "ledge"; n++) {
    speedBefore = p.vel.y;
    game.tick(["KeyW", "Space"]);
    rising ||= p.vel.y > 0;
  }
  assert.ok(rising, "he was pressed against the block on the way up");
  assert.equal(p.action, "ledge");
  assert.ok(speedBefore <= TUNE.gRise / 60, "caught on the tick his rise ended, not earlier");
  assert.ok(near(p.pos.x, HANG.x) && near(p.pos.y, HANG.y) && near(p.pos.z, HANG.z));
  assert.deepEqual(p.vel, { x: 0, y: 0, z: 0 });
  assert.equal(p.yaw, 0);
  assert.equal(p.grounded, false);
  assert.equal(game.grip(), 1);
  game.tick([], 120);
  assert.equal(p.action, "ledge");
  assert.ok(near(p.pos.y, HANG.y));
  game.input.dispose();
});

test("only a plain jump catches, and only where Pip can hang and stand", () => {
  for (const action of ["jump", "double", "triple", "long", "back"] as const) assert.equal(falling(action, 3.2, 1.8), true, action);
  for (const action of ["idle", "run", "wall", "dive", "pound", "hurt", "bonk"] as const) assert.equal(falling(action, 3.2, 1.8), false, action);
  assert.equal(falling("jump", 1.9, 0.5), false, "boots just above the ground");
  assert.equal(falling("jump", 3.2, 1.8, [block(), plat(0, 4.2, -4.5, 4, 1, 1, "crate")]), false, "top blocked");
  assert.equal(falling("jump", 3.2, 1.8, [block(), plat(12, 3.2, -6, 4, 4, 3.2, "stone")], { wallPracticeSupports: [1, 2] }), false, "practice wall");
});

test("a buffered Jump press is today's wall kick, not a catch", () => {
  const game = climbFixture([block()], START);
  game.tick([], 3);
  game.airborne({ x: 0, y: 1.8 + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 }, "jump");
  game.tick(["KeyW"]);
  const seen = new Set<string>();
  for (let n = 0; n < 4; n++) { game.tick(["KeyW", "Space"]); seen.add(game.p.action); }
  assert.equal(seen.has("ledge"), false);
  assert.equal(seen.has("wall"), true);
  game.input.dispose();
});

test("the 1.15 step-up still wins", () => {
  const game = climbFixture([block(2.85)], START);
  game.tick([], 3);
  let hung = false;
  for (let n = 0; n < 60 && game.p.support !== 1; n++) { game.tick(["KeyW", "Space"]); hung ||= game.p.action === "ledge"; }
  assert.equal(hung, false);
  assert.equal(game.p.support, 1);
  game.input.dispose();
});

test("Dive or Crouch lets go without a pound or a dive, and no edge is caught again before landing", () => {
  for (const key of ["KeyF", "KeyK", "ShiftLeft", "KeyC"]) {
    const game = hanging();
    game.tick([]);
    game.tick([key]);
    assert.equal(game.p.action, "idle", key);
    assert.equal(game.grip(), -1);
    const seen = new Set<string>();
    game.until(["KeyW"], () => { seen.add(game.p.action); return game.p.grounded; }, 90);
    assert.equal(game.p.support, 0, key);
    for (const never of ["ledge", "pound", "dive"]) assert.equal(seen.has(never), false, `${key} ${never}`);
    game.input.dispose();
  }
});

test("Jump or Crouch still held from the jump does nothing at the catch", () => {
  const jump = hanging();                              // caught with Space held
  jump.tick(["Space"], 20);
  jump.tick([], 20);                                   // the release is not a press
  assert.equal(jump.p.action, "ledge");
  jump.input.dispose();
  const long = climbFixture([block()], START);         // a long jump holds Crouch through the air
  long.tick(["ShiftLeft"], 3);
  long.airborne({ x: 0, y: 1.8 + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 }, "long");
  long.until(["KeyW", "ShiftLeft"], () => long.p.action === "ledge", 10);
  long.tick(["ShiftLeft"], 30);
  assert.equal(long.p.action, "ledge");
  long.tick([]);
  long.tick(["ShiftLeft"]);                            // a new press lets go
  assert.equal(long.p.action, "idle");
  long.input.dispose();
});

test("getting hurt lets go", () => {
  // Lava reaches feet below 0.42. This edge hangs Pip's feet at 0.4.
  const solids = [plat(0, -2, 0, 40, 40, 2, "cloud"), plat(0, 1.8, -6, 4, 4, 3.8, "stone")];
  const game = climbFixture([], { x: 0, y: 0.6 + 0.58, z: -3.6 }, { lava: true, solids });
  game.airborne({ x: 0, y: 0.6 + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 }, "jump");
  game.until(["KeyW"], () => game.p.action === "hurt", 10);
  assert.equal(game.p.action, "hurt");
  assert.equal(game.p.health, 6);
  game.tick([]);
  assert.equal(game.grip(), -1);
  game.input.dispose();
});

test("a moving platform carries a hanging Pip, and a squeeze makes him let go", () => {
  const mover: Solid = { ...block(), move: { axis: "x", amp: 2, period: 6 } };
  const pillars = [plat(1.8, 6, -3.2, 1, 1, 6, "stone"), plat(-1.8, 6, -3.2, 1, 1, 6, "stone")];
  const game = hanging([mover, ...pillars]);
  const { p, sim } = game;
  const offset = p.pos.x - sim.solids[1].ox;
  let carried = 0;
  for (let n = 0; n < 400 && p.action === "ledge"; n++) {
    game.tick([]);
    if (p.action === "ledge") { carried++; assert.ok(near(p.pos.x - sim.solids[1].ox, offset)); }
  }
  assert.ok(carried > 5);
  assert.equal(p.action, "idle");
  assert.equal(game.grip(), -1);
  game.input.dispose();
});

test("a pause keeps the hang and a course reload drops it", () => {
  const game = hanging();
  game.sim.pause();
  game.sim.resume();
  game.tick([], 5);
  assert.equal(game.p.action, "ledge");
  game.sim.load("clouds", false);
  assert.equal(game.grip(), -1);
  assert.equal(game.p.action, "idle");
  game.input.dispose();
});

test("grip state is hashed only where the moves exist", () => {
  const m2 = courseFixture("keep");
  assert.equal("grip" in m2.sim.replayState(), false);
  assert.equal("regrip" in m2.sim.replayState(), false);
  m2.input.dispose();
  const m3 = new Sim(memoryCampaign(), "smart", buildReviewContext("ring", "graybox"));
  assert.equal(m3.replayState().grip, -1);
  assert.equal(m3.replayState().regrip, 0);
});
```

- [x] **Step 3: Run them to see them fail**

Run: `T src/game/tests/simulation/ledge-grab.test.ts`
Expected: FAIL. Pip never reaches `ledge`, and `grip` is not in `replayState()`.

- [x] **Step 4: Implement**

Apply reference changes 1 to 9, the `ledge` branch of `tryAttach`, `release()`, and `stepAttached` with the shared head, the squeeze and let-go checks and the resting `ledge` branch. A Jump press and a held stick do nothing yet; Task 6 adds them. Add `grab() {}` to the object `createCues` returns in `cues.ts`.

- [x] **Step 5: Run the tests**

Run: `T src/game/tests/simulation/ledge-grab.test.ts`, then `npm run test:game` and `npm run typecheck`.
Expected: all pass, including `m3-baseline.test.ts`, `m2-replay.test.ts`, `graybox-freeze.test.ts` and `tests/runtime/replay-recording.test.ts`.

- [x] **Step 6: Checkpoint**

Commit message if requested: `Catch and hang from ledges in M3 contexts`.

---

### Task 6: Pull-up, kick and course rules

**Files:**
- Modify: `src/game/sim.ts` (`stepAttached` `mantle` branch, `kickOff`, the Jump and hold lines of the `ledge` branch), `src/game/cues.ts` (a silent `mantle()` stub)
- Test: `src/game/tests/simulation/ledge-pull-up.test.ts`, `src/game/tests/simulation/wall-kicks-unchanged.test.ts` (create both)

**Interfaces:**
- Consumes: `mantlePose`, `canMantle`; the Task 5 fixture.
- Produces: `sim.ts` now leaves a hang by pull-up or kick.

- [x] **Step 1: Write the failing pull-up tests** (`ledge-pull-up.test.ts`)

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReviewContext } from "@/game/content/review-context";
import type { AttemptRule } from "@/game/course-rules";
import { releaseTouch, setTouchMove } from "@/game/input";
import { plat } from "@/game/levels";
import { courseFixture } from "@/game/m2-test-fixture";
import { TUNE } from "@/game/sim";
import { climbFixture, hanging, near } from "@/game/tests/climb-fixture";

test("pushing in for 0.18 s pulls Pip up in 0.24 s to stand 0.05 inside the edge", () => {
  const game = hanging();
  const { p } = game;
  assert.equal(game.until(["KeyW"], () => p.action === "mantle", 30), 11);
  let last = p.pos.y, rose = 0;
  while (!p.grounded && rose < 30) { game.tick(["KeyW"]); rose++; assert.ok(p.pos.y >= last); last = p.pos.y; }
  assert.equal(rose, 15);
  assert.equal(p.support, 1);
  assert.equal(p.action, "idle");
  assert.ok(near(p.pos.y, 3.2 + 0.58 + 0.002) && near(p.pos.z, -4 - 0.37));
  assert.equal(game.grip(), -1);
  game.input.dispose();
});

test("Jump pulls up at once, also with the stick sideways, and nothing cancels a pull-up", () => {
  for (const keys of [["Space"], ["KeyD", "Space"]]) {
    const game = hanging();
    game.tick([]);
    game.tick(keys);
    assert.equal(game.p.action, "mantle", keys.join());
    game.tick([]);
    for (const cancel of [["KeyF"], ["ShiftLeft"], ["KeyS", "Space"]]) { game.tick(cancel); game.tick([]); }
    assert.equal(game.p.action, "mantle");
    game.until([], () => game.p.grounded, 20);
    assert.equal(game.p.support, 1);
    game.input.dispose();
  }
});

test("away and Jump is today's wall kick", () => {
  for (const keys of [["KeyS", "Space"], ["KeyS", "KeyD", "Space"]]) {
    const game = hanging();
    game.tick([]);
    game.tick(keys);
    const { p, sim } = game;
    assert.equal(p.action, "wall", keys.join());
    assert.deepEqual([p.vel.x, p.vel.y, p.vel.z], [0, TUNE.wallV, TUNE.wallSpeed]);
    assert.equal(game.grip(), -1);
    assert.equal(sim.replayState().wallLatch, 1);
    assert.equal(sim.replayState().wallReady, false);
    game.input.dispose();
  }
});

test("45 degrees into the wall counts as pushing in; 60 degrees does not", (t) => {
  t.after(() => releaseTouch());
  for (const [degrees, pulls] of [[45, true], [60, false]] as const) {
    const game = hanging();
    game.tick([]);
    setTouchMove(Math.sin(degrees * Math.PI / 180), Math.cos(degrees * Math.PI / 180));
    game.tick([], 20);
    assert.equal(game.p.action !== "ledge", pulls, String(degrees));
    setTouchMove(0, 0);
    game.input.dispose();
  }
});

test("a grab cancels a mastery attempt and a pull-up never completes one", () => {
  const runway = plat(0, 2, 8, 4, 6, 2, "stone");                     // solid 1, top 2
  const deck = plat(0, 3.2, -6, 4, 4, 3.2, "stone");                  // solid 2, south face z -4
  const rule: AttemptRule = { crestId: "test-mastery", retainAfterRecovery: false, steps: [
    { kind: "launch", support: 1, action: "long" }, { kind: "land", support: 2, preLandAction: "long" },
  ] };
  const star = { id: "test-mastery", name: "Test", x: 0, y: 4.2, z: -6.5, requiresMastery: true, requiredSupportIndex: 2 };
  const launch = () => {
    const game = climbFixture([runway, deck], { x: 0, y: 2.58, z: 10 }, { stars: [star] }, [rule]);
    game.tick([], 3);
    game.tick(["KeyW"], 8);
    game.tick(["KeyW", "ShiftLeft", "Space"]);
    assert.equal(game.p.action, "long");
    assert.equal(game.sim.attemptState("test-mastery")!.next, 1);
    return game;
  };
  const clean = launch();                                             // control: a long jump that lands on the deck earns the crest
  clean.airborne({ x: 0, y: 3.2 + 0.58 + 0.4, z: -5 }, { x: 0, y: -1, z: 0 });
  clean.until([], () => clean.p.grounded, 20);
  assert.equal(clean.sim.attemptState("test-mastery")!.qualified, true);
  clean.tick(["KeyW"], 28);
  assert.equal(clean.sim.stars[0].got, true);
  assert.equal(clean.sim.mode, "crest");
  clean.input.dispose();
  const short = launch();
  short.airborne({ x: 0, y: 1.8 + 0.58, z: -3.6 }, { x: 0, y: -1, z: -3 });
  short.until([], () => short.p.action === "ledge", 10);
  assert.equal(short.p.action, "ledge");
  assert.equal(short.sim.attemptState("test-mastery")!.next, 0);
  short.tick(["Space"]);
  short.until([], () => short.p.grounded, 20);
  assert.equal(short.p.support, 2);
  short.tick(["KeyW"], 28);                                           // walk through the crest
  assert.equal(short.p.support, 2);
  assert.equal(short.sim.attemptState("test-mastery")!.qualified, false);
  assert.equal(short.sim.stars[0].got, false);
  assert.equal(short.sim.mode, "play");
  short.input.dispose();
});

test("the Timber Trail deck and the Ring mastery landing stay locked after a grab", () => {
  const context = buildReviewContext("ring", "graybox");
  /** Tick with no keys until `done()`, at most `limit` times. A callback also keeps TypeScript from narrowing the action. */
  const tickUntil = (game: ReturnType<typeof courseFixture>, done: () => boolean, limit: number) => {
    for (let n = 0; n < limit && !done(); n++) game.tick([]);
  };
  // Meadow: runway 19, deck 20 (x 13.8..16.8, top 2.25, south face z 7.9). The crest is at (15.3, 3.55, 6.4).
  const timber = courseFixture("meadow", { x: 15.3, y: 2.25 + 0.58, z: 12 }, context);
  const m = timber.sim.player;
  timber.tick([], 3);
  timber.tick(["KeyW"], 6);
  timber.tick(["KeyW", "ShiftLeft", "Space"]);
  assert.equal(m.action, "long");
  Object.assign(m.pos, { x: 15.3, y: 2.25 - 1.4 + 0.58, z: 8.3 });
  Object.assign(m.vel, { x: 0, y: -1, z: -3 });
  tickUntil(timber, () => m.action === "ledge", 10);
  assert.equal(m.action, "ledge");
  timber.tick(["Space"]);
  tickUntil(timber, () => m.grounded, 20);
  assert.equal(m.support, 20);
  assert.equal(timber.sim.masteryQualified, false);
  Object.assign(m.pos, { x: 15.3, z: 6.4 });                          // stand under the crest
  timber.tick([], 3);
  assert.equal(m.support, 20);
  assert.equal(timber.sim.found.has("meadow-mastery"), false);
  timber.input.dispose();
  // Ring: launch 9, land 10, launch 10, land 11, each by long jump. Islands 10 and 11 have their tops at 0.5.
  // The crest is at (12.6, 1.8, -56.4).
  const ring = courseFixture("clouds", { x: 12.6, y: 0.5 + 0.58, z: -33 }, context);
  const r = ring.sim.player;
  const state = () => ring.sim.attemptState("clouds-mastery")!;
  const long = () => { ring.tick([], 3); ring.tick(["KeyW"], 8); ring.tick(["KeyW", "ShiftLeft", "Space"]); };
  long();
  assert.equal(state().next, 1);
  Object.assign(r.pos, { x: 12.6, y: 0.5 + 0.58 + 0.4, z: -44 });     // land the first jump cleanly
  Object.assign(r.vel, { x: 0, y: -1, z: 0 });
  tickUntil(ring, () => r.grounded, 20);
  assert.equal(state().next, 2);
  long();
  assert.equal(state().next, 3);
  Object.assign(r.pos, { x: 12.6, y: 0.5 - 1.4 + 0.58, z: -51.35 + 0.4 });
  Object.assign(r.vel, { x: 0, y: -1, z: -3 });
  tickUntil(ring, () => r.action === "ledge", 10);
  assert.equal(r.action, "ledge");
  assert.equal(state().next, 0);
  ring.tick(["Space"]);
  tickUntil(ring, () => r.grounded, 20);
  assert.equal(r.support, 11);
  assert.equal(state().qualified, false);
  Object.assign(r.pos, { x: 12.6, z: -56.4 });                        // stand under the crest
  ring.tick([], 3);
  assert.equal(r.support, 11);
  assert.equal(ring.sim.found.has("clouds-mastery"), false);
  ring.input.dispose();
});
```

- [x] **Step 2: Write the wall-kick comparison** (`wall-kicks-unchanged.test.ts`). It should pass as soon as it is written; it guards the two exclusions.

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildReviewContext } from "@/game/content/review-context";
import { Input } from "@/game/input";
import type { CourseId } from "@/game/levels";
import { m2WallPractice } from "@/game/m2-routes";
import { courseFixture, memoryCampaign } from "@/game/m2-test-fixture";
import { stepSection } from "@/game/m3-route-runner";
import { chimneyApproach, sectionTicks, type SectionTick } from "@/game/m3-routes";
import { Sim } from "@/game/sim";

const W = "KeyW", A = "KeyA", D = "KeyD", jump = "Space", crouch = "ShiftLeft";
type At = { x: number; y: number; z: number };

function play(moves: boolean, stage: "ring" | "ember", course: CourseId, at: At | undefined, ticks: SectionTick[]) {
  const context = buildReviewContext(stage, "graybox");
  const { sim, input } = courseFixture(course, at, moves ? context : { ...context, moves: undefined });
  try {
    const trace = ticks.map((frame, i) => {
      stepSection(sim, input, frame, i);
      const p = sim.player;
      return [p.pos.x, p.pos.y, p.pos.z, p.action].join();
    });
    return { trace, qualified: sim.attemptState("ember-mastery")?.qualified ?? false };
  } finally { input.dispose(); }
}
/** The same inputs with the moves on and off must match on every tick. Returns how many ticks were mid-kick. */
function same(stage: "ring" | "ember", course: CourseId, at: At | undefined, ticks: SectionTick[], label: string) {
  const on = play(true, stage, course, at, ticks), off = play(false, stage, course, at, ticks);
  assert.deepEqual(on.trace, off.trace, label);
  return on.trace.filter((row) => row.endsWith("wall")).length;
}

test("the signed wall-practice inputs finish the drill at M3 Skykeep exactly as they do without the moves", () => {
  const context = buildReviewContext("ring", "graybox");
  const run = (moves: boolean) => {
    // runReplay's loop. runReplay itself takes M2 storage, which an M3 context refuses; the signed routes predate steady steering.
    const sim = new Sim(memoryCampaign(), "legacy", moves ? context : { ...context, moves: undefined });
    const input = new Input();
    try {
      const trace = m2WallPractice.tickInputs.map(({ keys }) => {
        const mode = sim.mode, course = sim.level.id;
        input.applyReplayKeys(keys);
        input.beginFrame();
        sim.step(1 / 60, true, input);
        if (sim.mode !== mode || sim.level.id !== course) input.cancelAll();
        input.clearEdges();
        const p = sim.player;
        return [sim.level.id, p.pos.x, p.pos.y, p.pos.z, p.action].join();
      });
      return { trace, end: sim.snapshot() };
    } finally { input.dispose(); }
  };
  const on = run(true), off = run(false);
  assert.deepEqual(on.trace, off.trace);
  assert.equal(on.end.course, "keep");
  assert.equal(on.end.wall, 14);                                      // the route's signed ending
  assert.equal(on.end.action, "wall");
});

test("Skykeep's practice walls kick exactly as they do without the moves", () => {
  let kicks = 0;
  for (const hold of [2, 4, 6, 9, 14]) for (const first of [6, 10, 14, 18, 24, 30]) for (const second of [8, 14, 22]) {
    kicks += same("ring", "keep", { x: 19.8, y: 0.58, z: 1.5 },
      sectionTicks([3], [hold, A, jump], [first, A], [1, A, jump], [second, D], [1, D, jump], [40, A]), `${hold}/${first}/${second}`);
  }
  assert.ok(kicks > 0);
});

test("Ember's practice pair kicks exactly as it does without the moves", () => {
  let kicks = 0;
  for (const hold of [6, 10, 14]) for (const first of [8, 14, 20]) for (const second of [16, 24, 32]) for (const third of [16, 24, 32]) {
    kicks += same("ember", "ember", { x: 0, y: 2.58, z: 1.5 }, sectionTicks(
      [3], [hold, A, jump], [first, A], [1, A, jump], [second, D], [1, D, jump], [third, A], [1, A, jump], [40, A],
    ), `${hold}/${first}/${second}/${third}`);
  }
  assert.ok(kicks > 0);
});

test("early, on-time and late kicks at the Twin Chimneys are unchanged, and the recorded timing still qualifies", () => {
  const climb = (t1: number, t2: number) => [...sectionTicks([25]), ...chimneyApproach, ...sectionTicks(
    [1, W, crouch, jump], [70, W], [25], [7, A], [t1 - 1, A, jump], [1, A], [t2 - 1, D, jump], [1, D], [34, A, jump], [5, A], [40],
  )];
  assert.equal(play(true, "ember", "ember", undefined, climb(11, 26)).qualified, true);
  for (const t1 of [4, 8, 11, 16, 20, 24]) for (const t2 of [18, 26, 30, 38, 46, 60]) {
    same("ember", "ember", undefined, climb(t1, t2), `chimneys ${t1}/${t2}`);
  }
});
```

- [x] **Step 3: Run both files**

Run: `T src/game/tests/simulation/ledge-pull-up.test.ts src/game/tests/simulation/wall-kicks-unchanged.test.ts`
Expected: the pull-up tests FAIL (Pip never reaches `mantle` or `wall` from a hang). The four comparisons PASS. If the recorded timing does not qualify, the `[25]` settling prefix is wrong for this fixture; fix the test's approach, not the game.

- [x] **Step 4: Implement**

Add the `mantle` branch, `kickOff`, and the Jump and hold lines of the `ledge` branch from the reference. Add `mantle() {}` to `createCues`'s object.

- [x] **Step 5: Run the tests**

Run: the two files, then `npm run test:game` and `npm run typecheck`.
Expected: all pass.

- [x] **Step 6: Checkpoint**

Commit message if requested: `Pull up and kick from a hang`.

---

### Task 7: Wall climb

**Files:**
- Modify: `src/game/sim.ts` (the `climb` branches of `tryAttach` and `stepAttached`)
- Test: `src/game/tests/simulation/wall-climb.test.ts` (create)

**Interfaces:**
- Consumes: `climbs`, `faceSpan`, `climbFeet`, `canMantle`; `kickOff` and the `mantle` branch from Task 6.
- Produces: the `climb` action.

- [x] **Step 1: Write the failing tests**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { CLIMB_TUNE } from "@/game/climb";
import { releaseTouch, setTouchMove } from "@/game/input";
import { plat, type Solid } from "@/game/levels";
import { TUNE } from "@/game/sim";
import { climbFixture } from "@/game/tests/climb-fixture";

// 3 wide, 1.2 thick, 6 tall; the south face at z -5.4 is climbable.
const wall = (patch: Partial<Solid> = {}): Solid => ({ ...plat(0, 6, -6, 3, 1.2, 6, "wood"), climb: ["+z"], ...patch });
const FACE_Z = -5.4 + 0.32 + 0.001, TOP_Y = 6 - 1.4 + 0.58, BEFORE = { x: 0, y: 0.58, z: -4 };
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
function onWall(solids: Solid[] = [wall()], up = 40) {
  const game = climbFixture(solids, BEFORE);
  game.tick([], 3);
  game.until(["KeyW"], () => game.p.action === "climb", 30);
  assert.equal(game.p.action, "climb");
  game.tick(["KeyW"], up);
  return game;
}

test("running into a marked face climbs it at 3.0 a second, tops out and stands on it", () => {
  const game = onWall([wall()], 0);
  const { p } = game;
  assert.ok(near(p.pos.z, FACE_Z) && near(p.pos.y, 0.58));
  assert.equal(p.yaw, 0);
  assert.equal(game.grip(), 1);
  game.tick(["KeyW"], 60);
  assert.ok(near(p.pos.y, 0.58 + CLIMB_TUNE.climbUp));
  game.until(["KeyW"], () => p.action === "mantle", 60);
  assert.ok(near(p.pos.y, TOP_Y));
  game.until(["KeyW"], () => p.grounded, 20);
  assert.equal(p.support, 1);
  assert.ok(near(p.pos.z, -5.4 - 0.37));
  game.input.dispose();
});

test("touching the face in the air takes hold; near the top the step-up wins", () => {
  const jump = climbFixture([wall()], BEFORE);
  jump.tick([], 3);
  jump.until(["KeyW", "Space"], () => jump.p.action === "climb", 30);
  assert.equal(jump.p.action, "climb");
  assert.ok(jump.p.pos.y > 0.58 + 0.2, "caught on the way up");
  jump.input.dispose();
  for (const [below, climbs] of [[1.3, true], [1.0, false]] as const) {
    const game = climbFixture([wall()], BEFORE);
    game.tick([], 3);
    game.airborne({ x: 0, y: 6 - below + 0.58, z: -5 }, { x: 0, y: -1, z: -3 }, "jump");
    game.until(["KeyW"], () => game.p.action === "climb" || game.p.grounded, 10);
    assert.equal(game.p.action === "climb", climbs, String(below));
    if (climbs) assert.ok(near(game.p.pos.y, TOP_Y), "set down to the top of the face");
    else assert.equal(game.p.support, 1);
    game.input.dispose();
  }
});

test("the sides stop Pip, a released stick rests, and the floor stands him up", () => {
  const game = onWall();
  const { p } = game;
  game.tick(["KeyD"], 60);
  assert.ok(near(p.pos.x, 1.5 - 0.32));
  game.tick(["KeyA"], 120);
  assert.ok(near(p.pos.x, -1.5 + 0.32));
  const y = p.pos.y;
  game.tick([], 30);
  assert.ok(near(p.pos.y, y));
  assert.equal(p.action, "climb");
  game.until(["KeyS"], () => p.grounded, 60);
  assert.equal(p.support, 0);
  assert.equal(game.grip(), -1);
  game.input.dispose();
});

test("on the ground only a push within about 50 degrees of straight in takes hold", (t) => {
  t.after(() => releaseTouch());
  for (const [degrees, holds] of [[45, true], [60, false]] as const) {
    const game = climbFixture([wall()], { x: 0, y: 0.58, z: -4.8 });
    game.tick([], 3);
    setTouchMove(Math.sin(degrees * Math.PI / 180), Math.cos(degrees * Math.PI / 180));
    let held = false;
    for (let n = 0; n < 25; n++) { game.tick([]); held ||= game.p.action === "climb"; }
    assert.equal(held, holds, String(degrees));
    setTouchMove(0, 0);
    game.input.dispose();
  }
});

test("Jump kicks away; Dive lets go and the face cannot be taken again for 0.22 s", () => {
  const kick = onWall();
  kick.tick(["Space"]);
  assert.equal(kick.p.action, "wall");
  assert.deepEqual([kick.p.vel.x, kick.p.vel.z], [0, TUNE.wallSpeed]);
  assert.equal(kick.grip(), -1);
  kick.input.dispose();
  const quick = onWall([wall()], 0);                       // Jump on the tick after taking hold from the ground
  quick.tick(["KeyW", "Space"]);
  assert.equal(quick.p.action, "wall");
  quick.input.dispose();
  const drop = onWall();
  drop.tick(["KeyW", "KeyF"]);
  assert.equal(drop.p.action, "idle");
  drop.tick(["KeyW"], 12);
  assert.notEqual(drop.p.action, "climb");
  drop.until(["KeyW"], () => drop.p.action === "climb" || drop.p.grounded, 10);
  assert.equal(drop.p.action, "climb");
  drop.input.dispose();
});

test("past the bottom of a floating face Pip drops; under a blocked top he stops", () => {
  const floating = climbFixture([wall({ min: [-1.5, 2, -6.6] })], BEFORE);
  floating.tick([], 3);
  floating.until(["KeyW", "Space"], () => floating.p.action === "climb", 40);
  floating.until(["KeyS"], () => floating.p.action !== "climb", 60);
  assert.equal(floating.p.action, "idle");
  assert.equal(floating.p.grounded, false);
  assert.ok(floating.p.pos.y - 0.58 < 2 - 1.4);
  floating.input.dispose();
  const blocked = onWall([wall(), plat(0, 7, -6, 3, 1.2, 1, "stone")], 0);
  blocked.until(["KeyW"], () => near(blocked.p.pos.y, TOP_Y), 200);
  blocked.tick(["KeyW"], 30);
  assert.equal(blocked.p.action, "climb");
  assert.ok(near(blocked.p.pos.y, TOP_Y));
  blocked.input.dispose();
});

test("a held climb keeps its meaning while the camera turns", () => {
  const game = onWall([wall()], 0);
  const y = game.p.pos.y;
  game.tick(["KeyW", "KeyE"], 45);
  assert.ok(Math.abs(game.sim.camYaw) > 0.5, "the camera did turn");
  assert.ok(near(game.p.pos.y, y + 45 * CLIMB_TUNE.climbUp / 60));
  assert.ok(near(game.p.pos.x, 0));
  game.input.dispose();
});
```

- [x] **Step 2: Run them to see them fail**

Run: `T src/game/tests/simulation/wall-climb.test.ts`
Expected: FAIL. Pip never reaches `climb`.

- [x] **Step 3: Implement**

Add the `CLIMB` part of `tryAttach` and the `climb` branch of `stepAttached` from the reference.

- [x] **Step 4: Run the tests**

Run: `T src/game/tests/simulation/wall-climb.test.ts`, then `npm run test:game` and `npm run typecheck`.
Expected: all pass.

- [x] **Step 5: Checkpoint**

Commit message if requested: `Climb marked faces`.

---

### Task 8: Lowering from the top

**Files:**
- Modify: `src/game/sim.ts` (`tryLower`, the `lower` half of the `mantle` branch)
- Test: `src/game/tests/simulation/wall-climb.test.ts` (add one test)

**Interfaces:**
- Consumes: `normalOf`, `hangPose`, `standPose`, `faceSpan`, `fits`, `canMantle` from `climb.ts`.
- Produces: `private tryLower(): boolean` and the `lower` action.

- [x] **Step 1: Write the failing test**

```ts
test("holding Crouch and pushing over the edge lowers Pip onto the face; without Crouch he falls", () => {
  const ON_TOP = { x: 0, y: 6.58, z: -6 };
  const game = climbFixture([wall()], ON_TOP);
  const { p } = game;
  game.tick([], 3);
  assert.equal(p.support, 1);
  game.until(["ShiftLeft", "KeyS"], () => p.action === "lower", 30);
  assert.equal(p.action, "lower");
  assert.equal(game.grip(), 1);
  assert.equal(p.yaw, 0);
  assert.equal(game.until(["ShiftLeft", "KeyS"], () => p.action === "climb", 30), 15);
  assert.ok(near(p.pos.y, TOP_Y) && near(p.pos.z, FACE_Z));
  game.tick(["KeyS"], 5);                                   // releasing Crouch does not drop him
  assert.equal(p.action, "climb");
  game.until(["KeyS"], () => p.grounded, 120);
  assert.equal(p.support, 0);
  game.input.dispose();
  for (const keys of [["KeyS"], ["ShiftLeft", "KeyA"]]) {   // no Crouch; an edge that is not climbable
    const fall = climbFixture([wall()], ON_TOP);
    fall.tick([], 3);
    const seen = new Set<string>();
    fall.until(keys, () => { seen.add(fall.p.action); return fall.p.grounded && fall.p.support === 0; }, 120);
    assert.equal(fall.p.support, 0, keys.join());
    assert.equal(seen.has("lower") || seen.has("climb"), false, keys.join());
    fall.input.dispose();
  }
});
```

- [x] **Step 2: Run it to see it fail**

Run: `T src/game/tests/simulation/wall-climb.test.ts`
Expected: FAIL. Pip walks off the edge and never reaches `lower`.

- [x] **Step 3: Implement `tryLower`**

It starts a lowering and returns true when all of these hold: Pip is grounded with action `idle` or `run`, `endlag <= 0`, `regrip <= 0`, `p.crouch` is set, and the support solid is static and has a climbable face whose outward normal `n` satisfies `steerX*nx + steerZ*nz >= pushThreshold`, with Pip's centre over the top within `lowerReach` of that edge, and, for `along` clamped into `faceSpan`, both `fits(hang)` and `canMantle(colliders, hang, stand, BODY)` hold, where `hang` and `stand` are `hangPose` and `standPose` at `along`. Without the `canMantle` check a lowering could start over a blocked path, and the overlap check in the `mantle` branch would then drop Pip partway down. On start: `grip = support`, `wallX = nx`, `wallZ = nz`, Pip's coordinate along the face set to `along`, `yaw = atan2(nx, nz)`, `action = "lower"`, `actionT = 0`, `grounded = false`, `support = -1`, `coyote = 0`, `buffer = 0`, `vel = 0`; cancel the long-jump attempt and emit `{ kind: "override" }`; `sfx.mantle()`; count `moveLessons.lower`. Add the `lower` half of the `mantle` branch from the reference.

- [x] **Step 4: Run the tests**

Run: `T src/game/tests/simulation/wall-climb.test.ts`, then `npm run test:game` and `npm run typecheck`.
Expected: all pass.

- [x] **Step 5: Checkpoint**

Commit message if requested: `Lower from the top of a climbable face`.

---

### Task 9: Practice corner and its route

**Files:**
- Modify: `src/game/content/keep-m3.ts`, `src/game/m3-routes.ts`, `src/game/tests/simulation/review-context.test.ts:31`
- Test: `src/game/tests/simulation/keep-practice.test.ts` (create)

**Interfaces:**
- Consumes: the four actions; `validateCatalog`.
- Produces: `export const PRACTICE = { catch: 15, trellis: 16 } as const` from `keep-m3.ts`; `export const practiceCorner: SectionTick[]` from `m3-routes.ts`.

The two pieces, appended after the cloned solids in `buildM3Keep`:

```ts
plat(-20.2, 3.2, 19.6, 2.4, 2.4, 3.2, "stone"),                         // catch block: x -21.4..-19.0, z 18.4..20.8
{ ...plat(-21, 6.4, 3.8, 3, 2.4, 6.4, "wood"), climb: ["+z"] },         // trellis: x -22.5..-19.5, z 2.6..5.0
```

The trellis's climbable face looks south, so running over the top continues north onto open lawn and never toward the map edge.

- [x] **Step 1: Write the failing limits test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { buildM3Keep, PRACTICE } from "@/game/content/keep-m3";
import { buildReviewContext } from "@/game/content/review-context";
import { validateCatalog } from "@/game/course-validation";
import { LEVELS, type Solid } from "@/game/levels";
import { practiceCorner } from "@/game/m3-routes";
import { playBranch } from "@/game/tests/m3-play";

/** Plan distance between two solids, or from a solid to a point. */
const apart = (a: Pick<Solid, "min" | "max">, b: Pick<Solid, "min" | "max">) => Math.hypot(
  Math.max(0, a.min[0] - b.max[0], b.min[0] - a.max[0]), Math.max(0, a.min[2] - b.max[2], b.min[2] - a.max[2]));
const point = (x: number, z: number) => ({ min: [x, 0, z] as Solid["min"], max: [x, 0, z] as Solid["max"] });

test("the practice pieces follow M2's 15 solids and stay inside the design's limits", () => {
  const keep = buildM3Keep(LEVELS.keep, m3Campaign);
  assert.equal(keep.solids.length, 17);
  assert.deepEqual(keep.solids.slice(0, 15), LEVELS.keep.solids);
  assert.equal(LEVELS.keep.solids.length, 15, "the signed level is untouched");
  const block = keep.solids[PRACTICE.catch], trellis = keep.solids[PRACTICE.trellis];
  assert.equal(block.climb, undefined);
  assert.deepEqual(trellis.climb, ["+z"]);
  assert.ok(block.max[1] >= 3.0 && block.max[1] <= 3.4, "a held jump leaves the edge about 1.4 above the feet");
  assert.ok(trellis.max[1] >= 6 && trellis.max[0] - trellis.min[0] >= 3 && trellis.max[2] - trellis.min[2] >= 1.2);
  for (const piece of [block, trellis]) {
    assert.equal(piece.min[1], 0, "stands on the lawn");
    assert.ok(piece.max[0] <= -17, "west of every recorded route");
    assert.ok(piece.min[0] >= -23 && piece.min[2] >= -4 && piece.max[2] <= 22, "on the lawn, off its rim");
    for (const [x, z] of [[-18, 8], [-18, 16]]) assert.ok(apart(piece, point(x, z)) >= 2.5, "clear of both trees");
    for (const other of LEVELS.keep.solids.slice(1)) assert.ok(apart(piece, other) > 0);
  }
  // A triple jump with a late dive from the block top can land on a 6.4 top up to 9.7 away.
  assert.ok(apart(block, trellis) >= 10.8, "the block is not a step to the trellis top");
  // A long jump from the trellis top reaches 7.9; keep the crate stack and the roof ledge beyond it.
  assert.ok(apart(trellis, LEVELS.keep.solids[6]) >= 9 && apart(trellis, LEVELS.keep.solids[7]) >= 12);
  for (const stage of ["ring", "ember"] as const) {
    assert.deepEqual(validateCatalog(buildReviewContext(stage, "graybox")).findings, []);
  }
});

test("legal inputs catch the block, pull up, climb the trellis, lower back onto it and climb down", () => {
  const seen: string[] = [];
  const stood = new Set<number>();
  const { sim } = playBranch("ring", practiceCorner, (game) => {
    const { action, grounded, support } = game.player;
    if (seen.at(-1) !== action) seen.push(action);
    if (grounded) stood.add(support);
  });
  let from = -1;
  for (const action of ["ledge", "mantle", "climb", "mantle", "lower", "climb"]) {
    from = seen.indexOf(action, from + 1);
    assert.ok(from >= 0, `${action} missing after step ${from} of ${seen.join(" ")}`);
  }
  assert.ok(stood.has(PRACTICE.catch) && stood.has(PRACTICE.trellis));
  assert.equal(sim.level.id, "keep");
  assert.equal(sim.player.support, 0);
  assert.equal(sim.player.health, 8);
  assert.equal(sim.found.size, 0);
});
```

- [x] **Step 2: Run it to see it fail**

Run: `T src/game/tests/simulation/keep-practice.test.ts`
Expected: FAIL, `PRACTICE` and `practiceCorner` are not exported.

- [x] **Step 3: Add the two pieces and update the one M3 expectation**

Append the two solids in `buildM3Keep` and export `PRACTICE`. In `review-context.test.ts:31` replace `assert.deepEqual(keep.solids, LEVELS.keep.solids);` with:

```ts
assert.deepEqual(keep.solids.slice(0, LEVELS.keep.solids.length), LEVELS.keep.solids);
assert.equal(keep.solids.length, LEVELS.keep.solids.length + 2);
```

Run: `T src/game/tests/simulation/keep-practice.test.ts src/game/tests/simulation/review-context.test.ts src/game/tests/simulation/m3-baseline.test.ts`
Expected: the limits test, the review-context file and the baseline PASS. The route test still fails.

- [x] **Step 4: Add `practiceCorner`**

In `m3-routes.ts`, after `chimneyApproach`, add:

```ts
// The M3 Skykeep practice corner, from the title: pass south of the catch block, jump a little short of it and
// pull up, run north over it to the trellis, climb to the top, then lower back over the edge and climb down.
export const practiceCorner = sectionTicks(
  [1, "Enter"], [25], [52, S], [20], [185, A], [20],
  [40, D, jump], [269, D], [20], [110, S, crouch], [25],
);
```

It is 767 ticks and uses only keys the file already names. Smart Follow turns the camera while Pip runs west, so `D` then pushes north, and turns it back before the lowering. Played against a prototype of Tasks 5 to 8, it ran like this:

| Ticks | Keys | What happens |
| --- | --- | --- |
| 1–26 | Enter, then none | The keep loads and Pip lands at x 0, z 16. |
| 27–98 | `S` | He runs south to z 21.9, past the block's south side. |
| 99–303 | `A` | He runs west to x −20.3. The camera turns to yaw 1.57. |
| 304–343 | `D` and Jump | He jumps north at the block, catches its edge (tick 327) and, still pushing in, pulls up (tick 338). |
| 344–612 | `D` | He stands on the block (solid 15), runs north off it and across the lawn, takes hold of the trellis (tick 496), climbs and pulls onto its top (solid 16, tick 612). The camera is back at yaw 0. |
| 613–632 | none | He rests on the trellis. |
| 633–742 | `S` and Crouch | He lowers over the south edge (tick 633), climbs down and stands on the lawn (tick 732). |
| 743–767 | none | He rests. |

If the route test fails, the implementation differs from the prototype in a tick-level detail. Print position, action, support and `camYaw` for every tick with `playBranch("ring", practiceCorner, observe)` in a scratch script outside the repo, and re-time the leg that goes wrong. Change the route, not the game.

- [x] **Step 5: Run the tests**

Run: `T src/game/tests/simulation/keep-practice.test.ts`, then `npm run test:game` and `npm run typecheck`.
Expected: all pass, including `m3-baseline.test.ts` with its digests unchanged.

- [x] **Step 6: Checkpoint**

Commit message if requested: `Add the M3 Skykeep practice corner and its input route`.

---

### Task 10: Recording determinism

**Files:**
- Test: `src/game/tests/runtime/climb-recording.test.ts` (create)

**Interfaces:**
- Consumes: `practiceCorner`, `buildM3Keep`, `createRecorder`, `captureTick`, `checkRecording`, `memoryStorage`.

The recorder accepts only the `m2` campaign id (`replay-recording.ts:140`), so this runs on a copy of `m2Context` with the moves on and M3 Skykeep's solids.

- [x] **Step 1: Write the test**

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { CLIMB_TUNE } from "@/game/climb";
import { m3Campaign } from "@/game/content/campaign";
import { buildM3Keep } from "@/game/content/keep-m3";
import { m2Context } from "@/game/content/m2-context";
import { Input } from "@/game/input";
import { LEVELS } from "@/game/levels";
import { memoryStorage } from "@/game/m2-test-fixture";
import { practiceCorner } from "@/game/m3-routes";
import type { CampaignContext } from "@/game/progression";
import { captureTick, checkRecording, createRecorder } from "@/game/replay-recording";
import { Sim } from "@/game/sim";

const context: CampaignContext = {
  ...m2Context, moves: { ledgeGrab: true, climb: true },
  levels: { ...m2Context.levels, keep: { ...LEVELS.keep, solids: buildM3Keep(LEVELS.keep, m3Campaign).solids } },
};

test("a recording with a catch, a pull-up, a climb and a lowering verifies, and breaks when its tuning changes", (t) => {
  const storage = memoryStorage();
  const sim = new Sim(storage, "smart", context);
  const input = new Input();
  t.after(() => input.dispose());
  const recorder = createRecorder(sim, storage);
  for (const { keys } of practiceCorner) {
    input.applyReplayKeys(keys);
    input.beginFrame();
    const captured = captureTick(input, true);
    sim.step(1 / 60, true, input);
    recorder.tick(captured);
    input.clearEdges();
  }
  const recording = recorder.finish();
  assert.equal(recording.invalidReason, null);
  const seen = new Set<string>();
  const result = checkRecording(recording, (replayed) => { seen.add(replayed.player.action); }, context);
  assert.equal(result.ok, true, JSON.stringify(result));
  for (const action of ["ledge", "mantle", "climb", "lower"]) assert.ok(seen.has(action), action);
  const was = CLIMB_TUNE.climbUp;
  t.after(() => { CLIMB_TUNE.climbUp = was; });
  CLIMB_TUNE.climbUp = was + 0.5;
  assert.equal(checkRecording(recording, undefined, context).ok, false);
});
```

- [x] **Step 2: Run it**

Run: `T src/game/tests/runtime/climb-recording.test.ts`
Expected: PASS. A failure here is a determinism bug in Tasks 5 to 8: some state that affects later ticks is neither derived nor hashed. Fix the simulation.

- [x] **Step 3: Checkpoint**

Commit message if requested: `Verify a recording with grabs and climbs`.

---

### Task 11: Poses and camera framing

**Files:**
- Modify: `src/game/art/pip-motion.ts:9-37,107-177`, `src/game/camera-visibility.ts:9-11,266-317`
- Test: `src/game/art/pip-rig.test.ts`, `src/game/tests/controls/camera.test.ts` (add one test to each)

**Interfaces:**
- Consumes: `player.action`, `actionT`, `runPhase`; `CLIMB_TUNE.mantleSeconds`; `isAttached`.
- Produces: poses `ledge_hang`, `wall_climb`, `ledge_mantle`. The chase subject's `player` accepts an optional `action`.

- [x] **Step 1: Write the failing tests**

In `pip-rig.test.ts`:

```ts
test("Pip shows a hang, a climb and a pull-up from the action alone", (t) => {
  const rig = createRig(), animate = animatePip(rig);
  const { sim, input } = courseFixture("keep");
  t.after(() => input.dispose());
  const p = sim.player;
  animate(sim, 0.2);
  p.grounded = false;
  for (const [action, pose] of [["ledge", "ledge_hang"], ["climb", "wall_climb"], ["mantle", "ledge_mantle"], ["lower", "ledge_mantle"]] as const) {
    p.action = action;
    p.actionT = 0.1;
    const before = sim.replayState();
    animate(sim, 1 / 60);
    assert.deepEqual(sim.replayState(), before);
    assert.equal(rig.mesh.userData.pose, pose);
  }
  p.action = "ledge";
  animate(sim, 1 / 60);
  for (const limb of rig.limbs) assert.ok(limb.upper.rotation.x < -2, "both arms reach overhead");
  p.action = "mantle"; p.actionT = 0;
  animate(sim, 1 / 60);
  const start = rig.limbs[0].upper.rotation.x;
  p.actionT = 0.24;
  animate(sim, 1 / 60);
  const pressed = rig.limbs[0].upper.rotation.x;
  assert.ok(pressed > start + 1, "the arms press down through the pull-up");
  p.action = "lower"; p.actionT = 0;
  animate(sim, 1 / 60);
  assert.equal(rig.limbs[0].upper.rotation.x, pressed, "lowering is the pull-up in reverse");
});
```

In `camera.test.ts`:

```ts
test("an attached Pip is framed as if standing: no jump lift and no fall look-ahead", () => {
  const looks = (speed: number, player: { grounded: boolean; action?: "climb" }) => {
    const camera = new ChaseView();
    let look = still;
    for (let tick = 0; tick < 60; tick++) {
      ({ look } = camera.frame({
        player: { pos: { x: 0, y: 4 + tick * speed / 60, z: 0 }, vel: { x: 0, y: speed, z: 0 }, ...player },
        colliders: [], camYaw: 0, camPitch: 0.32, snapCam: tick === 0, camManual: 0, cameraMode: "smart",
      }, [], DESKTOP, still, 1 / 60));
    }
    return look;
  };
  for (const speed of [3, -3.6]) {
    assert.deepEqual(looks(speed, { grounded: false, action: "climb" }), looks(speed, { grounded: true }));
  }
  assert.notDeepEqual(looks(3, { grounded: false }), looks(3, { grounded: true }), "a plain jump still lifts the view");
});
```

- [x] **Step 2: Run them to see them fail**

Run: `T src/game/art/pip-rig.test.ts src/game/tests/controls/camera.test.ts`
Expected: FAIL. The pose is `jump_air`, and the attached look differs from the standing one.

- [x] **Step 3: Implement**

- `pip-motion.ts`: import `CLIMB_TUNE` from `@/game/climb`. The file's other relative imports are type-only; the test loader resolves only `@/` paths, so an extensionless `../climb` fails under `npm run test:game`. Add the three names to `Pose`. In `selectPose`, after the `slide` line, return `ledge_hang` for `ledge`, `ledge_mantle` for `mantle` and `lower`, and `wall_climb` for `climb`. Add three `switch` cases with these starting values, where `m` is `clamp(p.actionT / CLIMB_TUNE.mantleSeconds, 0, 1)`, reversed for `lower`, and `reach` is `s * sin(p.runPhase)`:

  | Pose | arm | elbow | spread | hip | knee |
  | --- | --- | --- | --- | --- | --- |
  | `ledge_hang` | −2.6 | −0.1 | 0.25 | 0.08 | 0.2 |
  | `wall_climb` | −2.1 − 0.5·reach | −0.5 + 0.3·reach | 0.3 | −0.5 + 0.45·reach | 0.9 − 0.4·reach |
  | `ledge_mantle` | −2.6 + 2.9·m | −0.1 − 0.5·sin(πm) | 0.3 | −0.9·sin(πm) | 1.1·sin(πm) |

  Exclude the three poses from `airborne`'s scarf and tail lift. The exact shapes are the builder's to tune by eye.
- `camera-visibility.ts`: import `isAttached` from `@/game/climb` and add `& Partial<Pick<Sim["player"], "action">>` to the subject's `player`. The renderer already passes the whole `Sim` (`render.ts:1603`), so the action reaches the camera with no other change. In `frame`, set `const settled = grounded || isAttached(subject.player.action ?? "")` and use `settled` wherever `grounded` is read (`:269`, `:288`, `:293`, `:317`).

- [x] **Step 4: Run the tests**

Run: the two files, then `npm run test:game` and `npm run typecheck`.
Expected: all pass. The existing "all 18 presentation states" test is unchanged.

- [x] **Step 5: Checkpoint**

Commit message if requested: `Pose and frame an attached Pip`.

---

### Task 12: Lattice and sounds

**Files:**
- Create: `src/game/art/climb-lattice.ts`
- Modify: `src/game/render.ts:788-834`, `src/game/cues.ts:97-168`, `src/game/art/terrain.ts:210`
- Test: `src/game/art/climb-lattice.test.ts`, `src/game/tests/runtime/climb-cues.test.ts` (create both), `src/game/art/terrain-geometry.test.ts` (add one test)

**Interfaces:**
- Produces: `export function latticeGeometry(solids: readonly Pick<Solid, "min" | "max" | "climb">[]): THREE.BufferGeometry | null`; `grab()` and `mantle()` with real sound on the cue object.

- [x] **Step 1: Write the failing tests**

```ts
// src/game/art/climb-lattice.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { latticeGeometry } from "@/game/art/climb-lattice";
import { plat, type Solid } from "@/game/levels";

test("a lattice covers each climbable face, stands just proud of it and marks nothing else", () => {
  const plain = plat(0, 3, 0, 4, 4, 3, "stone");
  assert.equal(latticeGeometry([plain]), null);
  const trellis: Solid = { ...plat(-21, 6.4, 3.8, 3, 2.4, 6.4, "wood"), climb: ["+z"] };
  const geometry = latticeGeometry([plain, trellis])!;
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const e = 1e-4;                                                     // geometry stores 32-bit floats
  assert.ok(min.z >= 5 - e && max.z <= 5 + 0.12, "on the south face");
  assert.ok(min.x >= -22.5 - e && max.x <= -19.5 + e && min.y >= -e && max.y <= 6.4 + e, "inside the face");
  assert.ok(max.x - min.x > 2.4 && max.y - min.y > 5.4, "it spans the face");
  const two = latticeGeometry([{ ...trellis, climb: ["+z", "-x"] }])!;
  two.computeBoundingBox();
  assert.ok(two.boundingBox!.min.x < -22.5 && two.boundingBox!.min.x >= -22.62);
});
```

```ts
// src/game/tests/runtime/climb-cues.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createCues } from "@/game/cues";

test("the catch and the pull-up have cues that stay silent without an output", () => {
  const cues = createCues(() => null, () => false);
  assert.doesNotThrow(() => { cues.grab(); cues.mantle(); });
});
```

In `terrain-geometry.test.ts`, import `buildReviewContext` from `@/game/content/review-context` and add:

```ts
test("in the illustrated keep only the two practice walls take the practice paint", () => {
  const { sim, input } = courseFixture("keep", undefined, buildReviewContext("ring", "graybox"));
  input.dispose();
  const grey = new T.Color(0x9fa8ad);                                 // the practice walls' shaded side (terrain.ts:211)
  const tinted = (index: number) => {
    const { min, max } = sim.solids[index];
    for (const geo of terrainGeometry("keep", sim.solids, true).values()) {
      const pos = geo.getAttribute("position"), col = geo.getAttribute("color");
      for (let j = 0; j < pos.count; j++) {
        const inside = [pos.getX(j), pos.getY(j), pos.getZ(j)].every((v, k) => v >= min[k] - 1e-3 && v <= max[k] + 1e-3);
        if (inside && near(col.getX(j), grey.r) && near(col.getY(j), grey.g) && near(col.getZ(j), grey.b)) return true;
      }
    }
    return false;
  };
  assert.equal(tinted(13), true);
  assert.equal(tinted(15), false, "the catch block is ordinary stone");
  assert.equal(tinted(16), false, "the trellis top is an ordinary wood pad");
});
```

- [x] **Step 2: Run them to see the lattice and paint tests fail**

Run: `T src/game/art/climb-lattice.test.ts src/game/tests/runtime/climb-cues.test.ts src/game/art/terrain-geometry.test.ts`
Expected: the lattice test FAILS (module missing) and the paint test FAILS on the catch block. The cue test and the existing terrain tests pass.

- [x] **Step 3: Implement**

- `climb-lattice.ts`: for each climbable face merge thin boxes into one geometry: uprights every 0.75 across the face, starting 0.2 in from each side, and rungs every 0.6 from 0.4 above the bottom to 0.2 below the top. Bars are 0.07 thick and stand 0.04 off the face. Return `null` when no solid has `climb`.
- `render.ts`, in `load()` before `flush(true)`: build `latticeGeometry(sim.solids)`; when it is not null add one mesh named `climb-lattice` with `this.toon("#f3d27a")`, casting shadows, to `this.levelRoot`, and to `this.cover` unless `fallback` is set. It must be added in both treatments, so place it outside the `artEnabled` early return at `:789`.
- `cues.ts`: give the two stubs sound with the existing helpers. Starting values: `grab() { contact("wood", 0.5); call(520, 700, 0.01, 0.09); }` and `mantle() { air(900, 0.12, 0.09, 0, 1400); call(430, 760, 0.03, 0.16); }`.

- `terrain.ts:210`: change `i >= 13` to `(i === 13 || i === 14)`. In the illustrated treatment that line gives every Skykeep solid from 13 up the practice walls' grey-blue paint, so the catch block would look like a wall-kick wall and the trellis top would turn grey-blue. M2's Skykeep has no solid above 14, so its art does not change.

- [x] **Step 4: Run the tests**

Run: the three files, then `npm run test:game` and `npm run typecheck`.
Expected: all pass.

- [x] **Step 5: Checkpoint**

Commit message if requested: `Mark climbable faces, paint the practice pieces and add catch and pull-up sounds`.

---

### Task 13: Touch glyphs and lessons

**Files:**
- Modify: `src/game/touch-moves.ts`, `src/components/game/touch-layer.tsx:44-51`, `src/components/game/touch-icon.tsx:62-88`, `src/game/lessons.ts:66-89`, `src/game/sim.ts` (`playTip` at `:1801`, new `moveLesson`)
- Test: `src/game/tests/controls/touch-moves.test.ts`, `src/game/tests/interface/lessons.test.ts` (add to both); `src/game/tests/interface/climb-lessons.test.ts` (create)

**Interfaces:**
- Produces:
  - `export type MoveGlyph = "jump" | "leap" | "long" | "back" | "attack" | "crouch" | "pound" | "pullUp" | "kick" | "letGo"` and `export function moveGlyph(name: MoveButton, state: MoveFeedback, action: Action): MoveGlyph` in `touch-moves.ts`
  - Lessons `ledge-hang`, `wall-climb`, `climb-down`
  - `private moveLesson(): LessonId | null` in `sim.ts`

- [x] **Step 1: Write the failing tests**

In `touch-moves.test.ts`, add `moveGlyph` to the file's `@/game/touch-moves` import, then add:

```ts
test("while Pip is attached the buttons show what they will do", () => {
  assert.equal(moveGlyph("jump", "idle", "ledge"), "pullUp");
  assert.equal(moveGlyph("jump", "idle", "climb"), "kick");
  assert.equal(moveGlyph("attack", "idle", "ledge"), "letGo");
  assert.equal(moveGlyph("attack", "hold", "climb"), "letGo");
  for (const action of ["mantle", "lower"] as const) {
    assert.equal(moveGlyph("jump", "idle", action), "jump");
    assert.equal(moveGlyph("attack", "idle", action), "attack");
  }
  assert.equal(moveGlyph("jump", "hold", "jump"), "leap");               // unattached glyphs are as before
  assert.equal(moveGlyph("jump", "combo", "long"), "long");
  assert.equal(moveGlyph("jump", "slide", "back"), "back");
  assert.equal(moveGlyph("attack", "hold", "pound"), "pound");
  assert.equal(moveGlyph("attack", "hold", "idle"), "crouch");
  assert.equal(moveGlyph("attack", "press", "run"), "attack");
});
```

In `lessons.test.ts`, change `assert.equal(LESSON_IDS.length, 10);` to `13` and add:

```ts
test("the three attached lessons name the right buttons on each device", () => {
  assert.equal(lessonText("ledge-hang", "key"), "Press Space to pull up. Press Shift to let go.");
  assert.equal(lessonText("ledge-hang", "pad"), "Press A (✕) to pull up. Press X (□) to let go.");
  assert.equal(lessonText("ledge-hang", "touch"), "Tap Jump to pull up. Tap Dive to let go.");
  for (const device of ["key", "pad", "touch"] as const) {
    assert.equal(lessonText("wall-climb", device), "Push toward the lattice to climb. Pull away to climb down.");
  }
  assert.equal(lessonText("climb-down", "key"), "Hold Shift and walk off the edge to climb down.");
  assert.equal(lessonText("climb-down", "pad"), "Hold X (□) and walk off the edge to climb down.");
  assert.equal(lessonText("climb-down", "touch"), "Hold Dive and push off the edge to climb down.");
});
```

`climb-lessons.test.ts`:

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { lessonText } from "@/game/lessons";
import { plat, type Solid } from "@/game/levels";
import { courseFixture } from "@/game/m2-test-fixture";
import { useHud } from "@/game/store";
import { climbFixture } from "@/game/tests/climb-fixture";

const tip = () => useHud.getState().tip;
const hang = lessonText("ledge-hang", "key"), climb = lessonText("wall-climb", "key"), down = lessonText("climb-down", "key");

test("the hang lesson shows while Pip hangs, for his first three catches", () => {
  const game = climbFixture([plat(0, 3.2, -6, 4, 4, 3.2, "stone")], { x: 0, y: 0.58, z: -3 });
  for (let round = 1; round <= 4; round++) {
    game.tick([], 3);
    game.until(["KeyW", "Space"], () => game.p.action === "ledge", 60);
    assert.equal(tip() === hang, round <= 3, `round ${round}`);
    game.tick([]);
    game.tick(["KeyF"]);
    game.until([], () => game.p.grounded, 60);
    assert.notEqual(tip(), hang);
  }
  game.input.dispose();
});

test("the climb lessons follow the lattice: beside it, on it and on top of it", () => {
  const wall: Solid = { ...plat(0, 6, -6, 3, 1.2, 6, "wood"), climb: ["+z"] };
  const game = climbFixture([wall], { x: 0, y: 0.58, z: -4.4 });
  game.tick([], 3);
  assert.equal(tip(), climb, "within 1.6 of the face");
  game.until(["KeyW"], () => game.p.action === "climb", 30);
  game.tick(["KeyW"], 10);
  assert.equal(tip(), climb);
  game.until(["KeyW"], () => game.p.grounded, 200);
  game.tick([], 2);
  assert.equal(tip(), down);
  game.input.dispose();
  const far = climbFixture([wall], { x: 0, y: 0.58, z: 4 });
  far.tick([], 3);
  assert.notEqual(tip(), climb);
  far.input.dispose();
  const signed = courseFixture("keep");
  signed.tick([], 3);
  for (const lesson of [hang, climb, down]) assert.notEqual(tip(), lesson);
  signed.input.dispose();
});
```

- [x] **Step 2: Run them to see them fail**

Run: `T src/game/tests/controls/touch-moves.test.ts src/game/tests/interface/lessons.test.ts src/game/tests/interface/climb-lessons.test.ts`
Expected: FAIL. `moveGlyph` is not exported, there are 10 lessons, and the tips are absent.

- [x] **Step 3: Implement**

- `touch-moves.ts`: move `moveIcon`'s logic (`touch-layer.tsx:44-51`) into `moveGlyph` with two rules first: on Jump, `ledge` gives `pullUp` and `climb` gives `kick`; on Dive, `ledge` and `climb` give `letGo`. `touch-layer.tsx` calls `moveGlyph` and drops `moveIcon`.
- `touch-icon.tsx`: add `pullUp`, `kick` and `letGo` to `glyphs`, composed like `leap` and `long`: a scaled `icons.jump` or `icons.crouch` plus one `touch-ink` mark (an up chevron over a ledge line; a sideways arrow away from a wall line; a down arrow). They must read at 64 by 64 and each carries its own `data-icon`.
- `lessons.ts`: append the three lessons after `recovery`, with the texts in the test, so the existing ids keep their order. `ledge-hang` and `climb-down` use `bindingLabel("jump" | "crouch", d)` on keyboard and gamepad and fixed text on touch.
- `sim.ts`: `moveLesson()` returns null without `this.moves`. Otherwise it returns `ledge-hang` while the action is `ledge` and `moveLessons.hang <= 3`; `wall-climb` while `moveLessons.climb <= 3` and either the action is `climb` or `lower`, or Pip is grounded within 1.6 in front of a climbable face, inside its span, with his feet between its bottom and top; and `climb-down` while Pip is grounded on a solid that has a climbable face and `moveLessons.lower <= 3`. At the top of `playTip` add `const move = this.moveLesson(); if (move) return lessonText(move, promptDevice);`.

- [x] **Step 4: Run the tests**

Run: the three files, then `npm run test:game` and `npm run typecheck`.
Expected: all pass. `lessons.test.ts:27` is the second and last existing expectation this work changes.

- [x] **Step 5: Checkpoint**

Commit message if requested: `Add attached touch glyphs and lessons`.

---

### Task 14: Gates, browser check, documents and record

**Files:**
- Modify: `docs/superpowers/plans/2026-12-15-integrated-campaign-history.md#campaign-and-saves` (`:15`, `:23`, D15 at `:519-520`), `docs/STARSTEP-GDD.md` (`:71`, `:77`, `:263`), `docs/STARSTEP M3 Complete Campaign.md:732`, `docs/STARSTEP-Roadmap.md:247`
- Create: `docs/verification/m3-climb-ledge-grab.md`
- Modify: `scripts/stage7-assets/playable-art.json` (execution ruling: the current reviewed-playable inventory requires new hashes for changed reviewed source files and the new lattice art module; signed pins and existing test expectations are preserved).
- Modify: `src/components/game/hud.tsx`, `src/game/hud-model.ts` (execution ruling: browser play established that the cue lane suppressed lessons during the attached actions. The three move lessons now follow the approved visibility and priority rules).

- [x] **Step 1: Run the code gates**

Run: `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`.
Expected: all succeed. `npm run test:game` reports the 502 original tests plus the new ones, with no failures.

- [x] **Step 2: Run the M2 compatibility commands** (from the M3 plan, `:365-370`)

```sh
git diff --exit-code 61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961 -- src/game/alpha-route.ts src/game/roof-route.ts src/game/meadow-route.ts src/game/ring-route.ts src/game/ember-route.ts src/game/m2-routes.ts
npm run course:check
npm run freeze:graybox
node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/graybox-freeze.test.ts src/game/m2-replay.test.ts src/game/camera-campaign.test.ts src/game/tests/runtime/replay.test.ts src/game/tests/runtime/replay-recording.test.ts
git status --short docs/verification/m2-graybox-freeze.json
```

Expected: no route diff, a clean course check, all tests pass, and the freeze file is unmodified.

- [x] **Step 3: Check the review build in a browser**

Start a review build with `VITE_STARSTEP_REVIEW_STAGE=ring VITE_STARSTEP_REVIEW_ART=graybox npm run dev`, then run `node scripts/browser-smoke.mjs` and read both screenshots. Drive the page as `AGENTS.md` step 7 describes and save screenshots under `screenshots/`. Repeat with `VITE_STARSTEP_REVIEW_ART=illustrated`. At desktop size and at 390 by 844, confirm each of these with a screenshot:

- The lattice is visible on the trellis's south face from the chase camera, in both treatments.
- Pip hangs from the catch block facing it, with a landing shadow below him.
- Pip climbs the trellis, pulls onto the top, lowers himself and climbs down.
- At 390 by 844, Jump shows the pull-up glyph and Dive the let-go glyph while he hangs, and the kick and let-go glyphs while he climbs. The lesson text fits without overflow.
- The console has no uncaught error.

In the illustrated treatment, check that the catch block reads as ordinary Skykeep stone and the trellis as wood, not as the grey-blue practice walls, and that no Skykeep scenery pokes through either piece. If scenery does, move the piece along the west lawn; Task 9's limits test must stay green.

- [x] **Step 4: Check the built output and the ordinary build**

Run the same review flags with `npm run build`, then `npm run preview:restart` and the smoke script with the dev verdict as `--baseline`. Then build without the flags, run the smoke script again, and play the ordinary build to Skykeep's west lawn: there is no block, no trellis, no catch and no new glyph.

- [x] **Step 5: Update the four documents**

- M3 plan, a new paragraph after the O07 note at `:15`:

  > **Wall climb and ledge grab exception on December 19, 2026** — The owner approved two new movement abilities for M3 campaign contexts only: wall climb on faces marked climbable, and a ledge grab on any ledge when a jump falls slightly short. No crest requires either move, and a mastery crest cannot be earned through one. The signed M2 game is unchanged and byte-identical. This is the one exception to "No new movement verb" below. See the [design](../specs/2026-12-19-pip-wall-climb-ledge-grab-design.md), the [plan](2026-12-19-pip-wall-climb-ledge-grab.md) and the [verification record](../../verification/m3-climb-ledge-grab.md).

- M3 plan `:23`: after "No new movement verb" add " (except the December 19 wall climb and ledge grab noted under Status)".
- M3 plan, D15 `:520`: change `[15,3,7,6,3,4,7]` to `[17,3,7,6,3,4,7]` and add "M3's 17 solids are M2's 15 in order, then the two December 19 practice pieces." In the delta-record step at `:519` add "List the two practice pieces, solids 15 and 16, with their bounds and the trellis's climbable face."
- GDD `:71`, two rows after "Wall jump":

  ```
  | Wall climb (M3 only) | Climb marked faces up, down and sideways | Faces marked climbable only; taken by pushing in; Jump kicks away; December 19, 2026 exception |
  | Ledge grab (M3 only) | Catch an edge a jump falls slightly short of | Plain jumps only, while falling; not after a wall kick or on practice walls; December 19, 2026 exception |
  ```

- GDD `:77`: after "No new core verb is required for 1.0." add "The one exception is the wall climb and ledge grab the owner approved for M3 contexts on December 19, 2026 ([note](superpowers/plans/2026-12-15-integrated-campaign-history.md#campaign-and-saves))."
- GDD `:263`: after "no new major mechanics" add " (one approved exception: the December 19, 2026 wall climb and ledge grab, M3 only)".
- M3 brief `:732`: after "new core movement mechanics" add " (except the wall climb and ledge grab approved on December 19, 2026; see the M3 plan's dated note)".
- Roadmap `:247`: after "No boss/new mechanics" add " (the December 19, 2026 wall climb and ledge grab are an approved M3-wide exception; Crown requires neither)".

- [x] **Step 6: Write the verification record**

Create `docs/verification/m3-climb-ledge-grab.md` with: the commit or working-tree state verified; each command from Steps 1 and 2 with its result; the two M2 fingerprints (unchanged) and the new ring and ember graybox fingerprints beside the old `0811c974` and `00c9167e`; a statement that the twelve baseline routes kept their ticks and digests; the two existing expectations that changed; the browser checks with screenshot paths, per treatment and viewport; the final `CLIMB_TUNE` values; and the spec's "Known consequences" list. State plainly anything that was not run.

- [x] **Step 7: Checkpoint**

`git status --short` lists only files this plan names. Commit message if requested: `Record the wall climb and ledge grab exception and its verification`.
