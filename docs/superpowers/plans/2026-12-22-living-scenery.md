# Living Scenery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ring, Ember, the Crown and the ending move with the breeze that Skykeep and Meadow already have, and hold still when it does.

**Architecture:** One comparison choice, `living`, on top of `breeze`. `World` gets `living`, true only when both are selected. Everything new reads `presentation.air`. Painted art moves in its own vertex shader; far instruments and village flags are rebuilt on the CPU at absolute time, as `turnSails` does; one small `InstancedMesh` per course carries the flecks.

**Tech Stack:** TypeScript, three.js r187, zustand, `node --test`, Playwright with software WebGL.

**Spec:** `docs/superpowers/specs/2026-12-22-living-scenery-design.md`

## Global Constraints

- With `living` false, every changed function draws exactly what it draws at `f4666da`. The ordinary build never selects it.
- `air` is the only clock. `air === 0` is a complete, still picture and `breath(air)` eases motion in over the first second.
- The wind blows toward `(0.83, 0.42)` in x and z. Gusts are `breezeAt` on the CPU and `gustField` in shaders.
- The see-through variants made by `CameraCover` replace a material's shader patch. Patch a covered mesh after `cover.update`, on the material it has then.
- No change to levels, collision, saves, controls, camera or Pip. No new textures or dependencies.
- Single test file: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test <file>`.
- Commit by path. End messages with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. A course's art arrives late or fails to load: shade, fires and clouds must join when it appears, and its absence is not an error. (Tasks 2, 4, 6)
2. Switching Before and After while the wind is held, or behind an ending card: Before shows no leftover pose. (Tasks 2, 4, 5, 8)
3. Leaving a course and coming back: nothing is patched twice and nothing leaks. (Tasks 3, 6)
4. An ending with reduced motion on, or with the wind off: the breeze stays held, and the ending still finishes. (Task 8)
5. A fleck beside a coin, a gem, a moving carriage or the lens. (Task 3)

---

### Task 1: The switch

**Files:** Modify `src/game/production.ts`, `src/game/render.ts`. Test `src/game/production.test.ts`.

**Produces:** `worldArt.living`; in `World`, `private get living(): boolean`, which is `produced("breeze") && produced("living")`.

- [ ] Failing test: with `?p5=living`, After selects everything and Before selects everything but `living`; another artwork's study leaves `living` out of both views; `?p5=breeze` still differs only in `breeze`.
- [ ] Implement. `living: ["Living scenery", "Look for flames, embers, ice flecks and petals, rolling cloud seas, and a courtyard that stays alive behind the ending."]`
- [ ] Run the file. Commit.

### Task 2: Ember's fires and smoke

**Files:** Create `src/game/art/hearth-fire.ts`. Modify `src/game/art/bellows.ts`, `src/game/art/forge-finish.ts`, `src/game/render.ts`. Test `src/game/art/hearth-fire.test.ts`, `src/game/art/forge-finish.test.ts`.

**Produces:** `kindle(geometry: T.BufferGeometry): number`, which weights flame vertices in a `flame` attribute and returns how many; `hearthFire(mesh: T.Mesh): (air: number | undefined) => void`; `forgeFinish().burn(air: number | undefined)`; `bellows()`'s third argument `tall: boolean`.

- [ ] Failing tests: only painted flame inks get a weight, and every furnace mouth and grate has some; copper, brick, pale treads and kick plates have none; the lava-line stains have none; `air === undefined` gives strength 0 and never patches a material that was not burning; the same `air` gives the same uniforms; a new see-through material is patched once; tall smoke leans downwind for all four chimneys and `tall === false` keeps today's numbers.
- [ ] Implement, look at it, commit.

### Task 3: Something in the air

**Files:** Create `src/game/art/airborne.ts`. Modify `src/game/render.ts`. Test `src/game/art/airborne.test.ts`.

**Produces:** `airborne(root: T.Group, level: Level, preset: Preset): ((air: number, visible: boolean, pip: Vec3, eye: Vec3) => void) | undefined`, defined for `ember`, `clouds` and `crown`.

- [ ] Failing tests: over ten minutes of air and a walk along the course, no fleck is drawn within 0.9 of Pip or 1.2 of the lens; no ember is over a floor, including a carriage's whole sweep; no ice fleck or petal is lower than 2.2 above a floor under it; size never jumps by more than a tenth of its full size in a sixtieth of a second while Pip stands still; the mean drift is downwind; the largest fleck is under a sixth of a gem; hidden when `visible` is false; one draw, no shadow.
- [ ] Implement, look at it, commit.

### Task 4: Cloud seas

**Files:** Create `src/game/art/cloud-roll.ts`. Modify `src/game/art/skyline.ts`, `src/game/art/billows.ts`, `src/game/art/observatory.ts`, `src/game/art/isle-finish.ts`, `src/game/art/crown-mist.ts`, `src/game/art/crown-finish.ts`, `src/game/render.ts`. Test `src/game/art/cloud-roll.test.ts`, `src/game/art/crown-mist.test.ts`, `src/game/art/skyline.test.ts`.

**Produces:** `rolling(material: T.Material, sea: "painted" | "banks" | "dawn"): (air: number | undefined) => void`; `streaming(material: T.Material): (air: number | undefined) => void`; vertex attributes `heave` (weight, 0 at a cloud's foot) and `stream` (phase of one stroke); `skyline().drift(seconds, limit, downwind, alive)`.

- [ ] Failing tests: only the Ring's and the Crown's painted clouds have weight, mountains and instruments have none, and each cloud's foot stays put; the sky's culling blocks allow for the widest roll; the dawn banks keep 1.44 clear of every floor and sweep and stay under the fall height at the widest roll; every mist stroke is invisible where its path wraps; `undefined` leaves strength 0 and today's slide.
- [ ] Implement, look at it, commit.

### Task 5: Crown pennants

**Files:** Modify `src/game/art/crown-finish.ts`, `src/game/render.ts`. Test `src/game/art/crown-finish.test.ts`.

**Produces:** the `show` function's last parameter `air?: number`.

- [ ] Failing tests: with `air` the old beat is off and the gust uniform is `(air, breath(air))`; without it the numbers are today's; the sewn edge has weight 0, so nothing moves there.
- [ ] Implement, look at it, commit.

### Task 6: Cloud shade on stone

**Files:** Modify `src/game/art/daylight.ts`, `src/game/render.ts`. Test `src/game/art/breeze.test.ts`.

**Produces:** `daylight()`'s last parameter `stone = false`.

- [ ] Failing tests: Ring's and the Crown's flat stone takes the shade when its art arrives; rims, laurels and carriages' marks do not; the tint is fainter than on grass; it holds with the clouds, and the Cloud shadows switch removes it; without `stone` neither course is patched.
- [ ] Implement, look at it, commit.

### Task 7: Instruments, village flags and ivy

**Files:** Create `src/game/art/slow-turns.ts`. Modify `src/game/art/observatory.ts`, `src/game/art/hilltown.ts`, `src/game/art/skyline.ts`, `src/game/art/wind.ts`. Test `src/game/art/slow-turns.test.ts`, `src/game/art/breeze.test.ts`.

**Produces:** `turnRings(mesh: T.Mesh, rings: Ring[]): (air: number | undefined) => void`; `stirFlags(mesh: T.Mesh, flags: Flag[]): (air: number | undefined) => void`; `orreries()` returns `Ring[]` and `hilltown()` returns `Flag[]`.

- [ ] Failing tests: `undefined` gives back the painted vertices byte for byte; a ring keeps its long axis and its center; a flag stays on its pole and flies downwind on both sides of the valley; equal `air` uploads nothing; only their own vertices change; the culling blocks allow for the travel; ivy leans about twice as far, still 0 at its root.
- [ ] Implement, look at it, commit.

### Task 8: The living ending

**Files:** Modify `src/game/view-director.ts`, `src/game/render.ts`. Test `src/game/tests/runtime/` beside the present view tests.

**Produces:** `World.linger(sim: Sim, elapsed: number): void`, called for each ending frame.

- [ ] Failing tests: an ending frame plays the scenery on; a photo and an introduction do not; Before holds it; the simulation is not stepped; the reveal still ends on time.
- [ ] Implement, look at it, commit.

### Task 9: Evidence and records

- [ ] Repeat the 339-view survey, the hold on three graphics levels, Before against `f4666da`, and the ordinary game against `f4666da`.
- [ ] `npm run typecheck`, `npm run lint`, `npm run test:game`, `npm run test:lib`, `npm run test:scripts`, both builds, the smoke check and a play check at both sizes.
- [ ] Write `docs/verification/m3-living-scenery.md`. Update the zone notes and the motion section of `Outstanding-production.md`.
- [ ] Final review by a fresh reviewer, one fix pass, then hand over.
