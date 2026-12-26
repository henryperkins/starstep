# One Breeze Implementation Plan

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../../scripts/README.md) for all development and testing.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One gust and one wind clock drive the lawn, cloth, sky and title meadow in M3, and switching the wind off holds everything exactly where it is.

**Architecture:** `PresentationClock` gains a second reading, `air`, that advances only while the wind is on and motion is allowed. Every wind-moved object takes `air` in place of its own reset, behind one comparison choice, `breeze`. Plants and hanging banners share the gust already in `wind.ts`; the tower flag and gate banners evaluate the same gust on the CPU through `breezeAt`.

**Tech Stack:** TypeScript, three.js r187, zustand, `node --test`, Playwright with software WebGL.

**Spec:** `docs/superpowers/specs/2026-12-21-environmental-motion-design.md`

## Global Constraints

- `produced("breeze")` is false in the ordinary M2 build. With it false, every changed function draws exactly what it draws at `c27e2f9`.
- `air === 0` is every object's present rest pose. `breath(air)` eases motion in over the first second.
- Off means still: no reset, no jump, no object removed. Ceremonies (banner unfurl, finale light) still finish.
- Cloud speed stays `0.004` radians per second. Performance strength stays `0.66`.
- No new draw calls, textures, dependencies or settings. No change to levels, collision, saves, controls, camera or Pip's model.
- Cloth stays pinned at its rail or pole, in front of its wall, and clear of nameplates.
- Single test file: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test <file>`.
- Commit by path. End messages with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. Leaving Skykeep and coming back: the flag's cloth material is cached, so it must ripple once, not twice, and release its extra geometry. (Task 3)
2. Flipping Before and After while the wind is held: Before must show no leftover lean. (Tasks 2, 3)
3. The finale saved with the wind off: the Sunwing light must finish, not freeze at its first frame. (Task 4)
4. Courtyard art that arrives late or never: the lawn joins the breeze when it appears, and its absence is not an error. (Task 2)
5. A banner earned under reduced motion: it appears fully unfurled and still. (Task 3)

---

### Task 1: The wind clock and the comparison choice

**Files:** Modify `src/game/presentation.ts`, `src/game/production.ts`, `src/game/render.ts`. Test `src/game/tests/simulation/contacts.test.ts`.

**Interfaces — Produces:** `PresentationClock.air: number`; `step(sim, elapsed, windy = true)`; `breath(air: number): number` (smoothstep from 0 to 1 over one second); `worldArt.breeze`; in `World`, `private windy: boolean` and `private air(): number`.

- **Step 1: Failing test** — `the wind holds its place while it is off, separately on the title and the course`: after 40 steps of 0.05 `air === time`; 60 steps with `windy = false` leave `air` unchanged while `time` advances; one windy step adds exactly 0.05; a title step reads its own total; returning to play reads the held course total; `enter("meadow")` gives 0. Also `breath(0) === 0`, `breath(1) === 1`, `breath(900) === 1`.
- **Step 2:** Run the file. Expected: FAIL, `air` is undefined.
- **Step 3:** Implement the clock and `breath`. Add `breeze: ["One breeze", "Watch a gust cross the lawn, the banners and the tower flag, then settle. Turn the wind off and everything stays where it is."]` to `worldArt`. In `World.sync` set `this.windy` from the wind switch and `!sim.reducedMotion`, and pass it to `step`. `air()` returns `presentation.air` with `produced("breeze")`, otherwise `presentation.time` when windy and 0 when not.
- **Step 4:** Run the file and `src/game/production.test.ts`. Expected: PASS.
- **Step 5:** Commit.

### Task 2: Lawn, ivy and loose grass

**Files:** Modify `src/game/art/wind.ts`, `src/game/render.ts`. Create `src/game/art/breeze.test.ts`.

**Interfaces — Consumes:** `breath`, `World.air()`. **Produces:** `windField().show(options, time, still, air?: number)`; `gustField: string`, the shared GLSL that turns a world position `field` and `breeze.x` into `wave` and `push`. `air === undefined` is the earlier view.

- **Step 1: Failing tests** (compile a material by calling `onBeforeCompile` on a stub shader and read its uniforms and text)
  - `the lawn joins the breeze when its art arrives`: a `courtyard-plants` mesh added later inside a `skykeep-spring` group gains the gust; blades at `y = 0` have no lean.
  - `ivy leans on every preset, and only with the new breeze below High`: on `balanced`, `freshWind` is 1 with `air` and 0 without.
  - `no switch removes grass that is already drawn`: visible through wind off, footprints off and reduced motion; the earlier view still hides it under reduced motion.
  - `off holds the lean`: turning the wind off changes neither value of `breeze`; `air === 0` gives strength 0.
  - `the earlier view leaves the lawn, banners and lower-preset ivy untouched`: their program keys are unchanged when `air` was never passed.
- **Step 2:** Run. Expected: FAIL.
- **Step 3:** Implement. Lawn amount scales with height, so a 0.08 m blade and a 0.7 m frond both read. Scan the children of `skykeep-spring` as well as the root. Declare `freshWind` only in shaders that use it. Wire `World.render`.
- **Step 4:** Run the file, `effects.test.ts` and `scenery.test.ts`. Expected: PASS.
- **Step 5:** Commit.

### Task 3: Star banners, gate banners and the tower flag

**Files:** Modify `src/game/art/court-trim.ts`, `src/game/art/wind.ts`, `src/game/art/court-banner.ts`, `src/game/art/skykeep-finish.ts`, `src/game/art/skykeep.ts`, `src/game/render.ts`. Create `src/game/art/tower-flag.ts`. Test `src/game/art/breeze.test.ts`, `src/game/art/skykeep-finish.test.ts`.

**Interfaces — Consumes:** `breezeAt`, `breath`, `gustField`. **Produces:** `towerFlag(flag: T.Mesh, x: number, z: number): { show(air: number | undefined): void; dispose(): void }`; `archSilk().wave(time, tailored?, gusts?)`; the `courtFinish` frame's last parameter `air?: number`; `addSkykeep().sync(sim, elapsed, air?: number)`.

- **Step 1: Failing tests**
  - `star banners bend along even bands and keep their flat drawing`: with a frame, no triangle spans more than 0.25 of height, the area per color equals the unframed cloth, and bounds are equal.
  - `star banners stay pinned, clear of the wall and the seals`: the rail does not move; the hem stays in front of the wall and outside `frame.half`.
  - `the tower flag is pinned, follows the gust and holds`: the hoist never moves; the fly travels further in a gust than between gusts; equal `air` gives equal vertices and no upload; `show(0)` matches the flat outline; `show(undefined)` restores the original geometry.
  - `a second visit starts from the original flag`: two flags sharing one material ripple independently, and `dispose` releases the extra geometry.
  - In `skykeep-finish.test.ts`, extend `compareFabric` with gusts on: the same tablet clearance, a larger swing in a gust, and `wave(0)` equal to today's still pose.
- **Step 2:** Run. Expected: FAIL.
- **Step 3:** Implement. Slice only the framed (M3) cloth, at even heights through every layer, so stitching stays on the fabric. The hem follows the gust late. The flag streams along the wind, sags between gusts, and swaps geometry so the earlier view keeps its own.
- **Step 4:** Run both files, `restoration.test.ts` and `victory.test.ts`. Expected: PASS.
- **Step 5:** Commit.

### Task 4: Sky, far scenery, seeds and sound

**Files:** Modify `src/game/art/skyline.ts`, `src/game/art/crown-finish.ts`, `src/game/art/wildlife.ts`, `src/game/render.ts`. Test `src/game/art/skyline.test.ts`, `src/game/art/crown-finish.test.ts`.

**Interfaces — Produces:** `skyline().drift(seconds, limit?, downwind?)`; `coronation`'s show takes a last parameter `live = true`; the wildlife function takes a last parameter `air = time` for seeds.

- **Step 1: Failing tests**
  - `clouds ahead of Pip travel with the wind at the same speed`: `drift(19, false, true)` is the negative of `drift(19)`; a point ahead (−z) moves toward +x.
  - `the finale light finishes while the wind is held`: show with `time = 40, live = false`, save the finale, show again at 40: illumination is 1 and `flagTime` is still 40.
- **Step 2:** Run. Expected: FAIL.
- **Step 3:** Implement and wire: forge smoke stays drawn (pass a number, never `null`), Ring wisps and vapor and Crown clouds take `air`, Crown flags take `air || null` so zero is their rest pose. The scarf and seeds read `air`. `sceneryTime` returns `air` while windy and `presentation.time` otherwise.
- **Step 4:** Run the skyline, steeples, gatehouse, horizon-batch, forge, isle, crown and effects tests. Expected: PASS.
- **Step 5:** Commit.

### Task 5: The title meadow

**Files:** Modify `src/game/art/title-garden.ts`, `src/game/render.ts`. Test `src/game/art/title-garden.test.ts`.

**Interfaces — Consumes:** `gustField`, `breath`. **Produces:** `titleGarden().update(hero, width, height, t, hills, breeze = false)`.

- **Step 1: Failing test** — `the greeting meadow leans with the same gust and stands still without it`: the meadow's shader carries `gustField`; strength is 0 with `breeze` false or `t = 0` and above 0 at `t = 2` with it true; still six meshes and no vertex upload.
- **Step 2:** Run. Expected: FAIL.
- **Step 3:** Implement with one small shader addition on the meadow only. Roots stay fixed.
- **Step 4:** Run the file. Expected: PASS.
- **Step 5:** Commit.

### Task 6: Verify, and record the missing motion samples

**Files:** Create `docs/verification/m3-environmental-motion.md` and `docs/verification/evidence/m3-environmental-motion/`. Modify `docs/STARSTEP-Graphics-Update.md`, `docs/zones/Full-course-production.md`, `docs/zones/Shared-assets.md`, the design's status line.

- **Step 1:** Capture script `motion.mjs`: for each preset and course, count changed pixels per object with wind on, held by the switch, and held by reduced motion; compare Before against `c27e2f9`; save strips for the lawn, banners, flag, sky and title.
- **Step 2:** Run it. Expected: every item in the spec's findings table moves with wind on; 0 changed pixels while held and across the switch; 0 changed pixels between Before and `c27e2f9`.
- **Step 3:** Look at every strip. Adjust sway amounts where motion is invisible, crowded or covers a sign, then repeat Step 2.
- **Step 4:** Run type check, lint, script, library and game tests, the integrated M3 build and the ordinary build in parallel where independent. Render both builds on desktop and 390×844 with a clean console.
- **Step 5:** Write the record with exact results and limits. Correct the High-only ivy line. Close the pending cirrus and foliage samples.
- **Step 6:** Commit.

### Task 7: The owner's look

- **Step 1:** Find the simplest way for the owner to open this version on a phone and a PC without changing the live site, and check it from here.
- **Step 2:** Tell the owner what to open, what to look at, and which switch flips Before and After.
