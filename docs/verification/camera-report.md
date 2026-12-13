# Rendered camera and overlap visual review — WP3 (software WebGL)

Scope: automated Playwright Chromium (`--use-angle=swiftshader`, software WebGL) rendered review and unit regression suite for Milestone M1 Work Package 3 (Roadmap A4) plus visual inspection of all 13 WP2 campaign overlap sequences. This is **not** physical-device evidence, does not measure real GPU frame times or human camera ergonomics, and does not accept M1. Physics, movement tuning (`TUNE`), level geometry, crest/gate thresholds, and the 5,460-tick legal campaign fixture (`emberRoute`) were not changed.

## Camera and readability changes verified

- **Near-plane frustum clipping (`src/game/view-clip.ts`, `src/game/render.ts`):** `clipView` and `cameraFrame` sweep the camera's near-plane footprint (`PerspectiveCamera(52, aspect, 0.12, 240)`, `pad = 0.03`) against `visualSolidBoxes(sim.solids)`, covering both the physics solid body and the `1.012×` (static) / `1.02×` (moving) rendered top cap. Exact 10-axis SAT (`nearRectIntersectsAabb`) verifies the full near-plane rectangle (not only the four corners).
- **No-clear-ray fallback:** Walls within `(0, 1e-4]` of `from` trigger `escapeOrigin` instead of tunneling; close walls down to `0.003` stay strictly in front of the hit (`0 < place < bestCenter`); a parallel side wall spanning the full chase ray resolves via bounded axial push-out with sightline and `dist(eye, from) >= 1e-3` collapse guards (retrying with exact unpadded frustum bounds in tight solvable corridors such as a `0.28`-wide landscape gap); an impossible slit narrower than `2 × halfW` falls back deterministically to a finite, eye-safe position outside every solid.
- **Close-wall hero visibility:** When close-wall compression places the camera within `0.55` world units of `look` (post-shake `camera.position.distanceTo(look)`), `this.hero` is hidden so Pip's head (`r = 0.34`) and `THREE.BackSide` outline shell do not block the viewport.
- **Airborne landing indicator:** `landingSurface` projects strictly onto `sim.colliders` (ignoring `1.012×`/`1.02×` visual caps, solids above feet, void, decorative props, cloud halos/wisps, and Ember's lava prop) and reuses the single persistent `this.blob` mesh. Resource budget: **0 new geometries, 0 new materials, 0 new textures** (A7 20-transition / 5-remount resource plateau preserved); showing the indicator on an airborne frame over a safe collider adds **+1 draw call** on that airborne frame (0 extra draw calls when grounded, in title mode, or over void/lava).
- **Input/camera coupling ([camera tests](../../src/game/tests/controls/camera.test.ts)):** Pitch clamps to `[-0.15, 1.05]` across mouse/touch look-drag and gamepad right stick; active look-drag (`input.looking === true`) keeps `moveYaw` fixed until drag release; `KeyR` resets `camYaw`/`moveYaw` to `player.yaw`, `camPitch` to `0.32`, and `camManual` to `0` without snapping (`snapCam` unchanged); `sim.load`, `sim.restart`, and fall respawn reset yaw/pitch and set `snapCam = true`.

## Representative obstacle rendered suite (`scripts/alpha-camera-check.mjs`)

Every frame derives its near-plane rectangle directly from Three.js's updated projection and world matrices (`World.cameraDebug()`), asserts `eye` outside every visual solid box, `nearRectIntersectsAabb === false`, `look` within NDC `[-1, 1]` and `z ∈ (-1, 1)` when `eyeDist >= near + 0.02`, and `heroVisible === false` when `eyeDist < 0.55`. Presentation shake is deterministically seeded (`mulberry32(0x53544152)`).

| Scenario | Course | Viewport | Frames / check | Visual & assertion verdict |
|---|---|---|---|---|
| `title-no-blob` | `keep` | `1280×800` | Title orbit | Pass; `landingVisible === false` |
| `keep-fountain-corner` | `keep` | `1280×800` | 12-angle yaw sweep (`minClearance 1.522`) | Pass; clean corner framing, no clip |
| `keep-flush-wall-hide` | `keep` | `1280×800` | Flush against `solid[1]` (`eyeDist 0.061`) | Pass; `heroVisible === false`, clear view ahead, no dark outline |
| `keep-roof-overhang` | `keep` | `1280×800` | Airborne over `solid[7]` (`y = 4.15`) | Pass; crisp landing disc on stone roof ledge |
| `meadow-terrace-cap` | `meadow` | `1280×800` | 12 `(yaw, pitch)` sweep (`minClearance 0.039`) | Pass; `1.012×` grass cap unclipped |
| `meadow-airborne-landing` | `meadow` | `1280×800` | Airborne over `solid[1]` (`1.05`) vs void | Pass; visible on grass step, hidden over void |
| `clouds-mover-airborne` | `clouds` | `1280×800` | Shifted mover `solid[6]` (`cx = 3.2`, `y = 1.3`) vs gap | Pass; disc tracks live moving stone collider, hidden over gap |
| `clouds-portrait` | `clouds` | `390×844` | 8-angle sweep (`minClearance 3.031`) | Pass; clean framing and landing disc |
| `clouds-landscape` | `clouds` | `844×390` | 8-angle sweep (`minClearance 3.031`) | Pass; clean framing and landing disc |
| `ember-vault-desktop` | `ember` | `1280×800` | 16 `(yaw, pitch)` sweep (`minClearance 0.039`) | Pass; 3.4-unit corridor walls & `5.9` overhang clear |
| `ember-vault-landscape` | `ember` | `844×390` | 16 `(yaw, pitch)` sweep (`minClearance 0.037`) | Pass; wide near-plane clears both corridor walls & overhang |
| `ember-vault-aspect-flip` | `ember` | `390×844 → 844×390` | `(-1.25, 3.78, -34.2)`, `yaw -0.065`, `pitch 0.2`, `snapCam === false` | Pass; portrait (`0.067`) and first landscape frame (`0.031`) both clear `solid[8]` |
| `ember-lava-gap` | `ember` | `1280×800` | Airborne at `(0, 3.8, -5.5)` over lava | Pass; `landingVisible === false` (never projects onto lava) |
| `ember-shake-hero-hide` | `ember` | `1280×800` | Calm `baseDist 0.600` (`heroVisible: true`) → shaken `baseDist 0.600`, `eyeDist 0.498` | Pass; `heroVisible === false` on exact shaken frame with zero near-plane clips |

## Full campaign camera audit and 13 WP2 overlap sequences

Replayed the unmodified 5,460-tick eight-crest campaign (`emberRoute`) through `runReplay` with real `World` (`1280×800`, seeded shake):

- **Total ticks stepped:** `5,460`
- **`mode === "play"` ticks checked:** `4,902` (exact clearance denominator)
- **Three.js matrix near-plane / eye violations across all `4,902` play ticks:** `0`
- **Minimum observed eye/corner clearance to visual solids:** `0.0289` world units
- **Overlap sequences captured & visually inspected:** all `13` episodes across full spans plus neighboring `[first - 1 .. last + 1]` ticks (`40` PNG frames total).

Disposition rule (approved for WP3): brief 1–2 tick limb/boot edge contacts are acceptable documented contacts closing WP2's open visual check provided there is no body-center embedding, no camera clipping, and no multi-frame visual popping.

| # | Course | Solid | Span (ticks) | Peak tick / depth | Axis / action | Visual sequence verdict (`pre` → `peak/span` → `post`) |
|---:|---|---:|---|---|---|---|
| 1 | `meadow` | 4 | `1208..1209` (2) | `1209` / `0.150` | `y` / `run` | Acceptable; smooth stride onto `0.15`-unit grass lip across `1207..1210`, no pop or clip |
| 2 | `meadow` | 6 | `1427` (1) | `1427` / `0.212` | `z` / `idle` | Acceptable; single-frame boot/edge touch at sand lip during landing squash (`1427`), steps cleanly onto sand top on `1428`, no center embedding or pop |
| 3 | `keep` | 6 | `1908` (1) | `1908` / `0.065` | `y` / `triple` | Acceptable; clean triple-jump descent onto top crate (`1907..1909`), no visible clip |
| 4 | `meadow` | 12 | `2489` (1) | `2489` / `0.106` | `y` / `long` | Acceptable; single-frame boot/edge touch in long-jump pose (`2489`), stands cleanly on wood deck on `2490`, no pop |
| 5 | `meadow` | 12 | `2503` (1) | `2503` / `0.063` | `z` / `run` | Acceptable; clean run-off at wood platform edge (`2502..2504`), no visible clip |
| 6 | `meadow` | 14 | `2617` (1) | `2617` / `0.148` | `y` / `jump` | Acceptable; single-frame boot sole graze on wood deck corner (`2617`), clean landing dust and disc on `2618` |
| 7 | `clouds` | 6 | `3752` (1) | `3752` / `0.052` | `y` / `dive` | Acceptable; continuous forward dive past moving stone platform edge (`3751..3753`), visually clear |
| 8 | `clouds` | 6 | `3756` (1) | `3756` / `0.065` | `y` / `dive` | Acceptable; continuous forward dive past moving stone platform edge (`3755..3757`), visually clear |
| 9 | `clouds` | 7 | `3911` (1) | `3911` / `0.064` | `y` / `double` | Acceptable; clean double-jump pass over far cloud island edge (`3910..3912`), visually clear |
| 10 | `clouds` | 7 | `3923` (1) | `3923` / `0.065` | `y` / `double` | Acceptable; clean descent toward far cloud island edge (`3922..3924`), visually clear |
| 11 | `clouds` | 7 | `3927` (1) | `3927` / `0.065` | `y` / `double` | Acceptable; clean touchdown with dust puffs on `3928` (`3926..3928`), visually clear |
| 12 | `ember` | 4 | `4851` (1) | `4851` / `0.097` | `x` / `jump` | Acceptable; crisp corner brush past sand pillar over lava (`4850..4852`), landing disc properly absent over lava |
| 13 | `ember` | 10 | `5076` (1) | `5076` / `0.065` | `y` / `wall` | Acceptable; wall-kick brush at vault lip right before crest acquisition (`5075..5077`), corridor walls stay solid and unclipped |

## Known remaining camera limitations

- **Non-colliding decorative props:** Camera clipping uses `visualSolidBoxes(sim.solids)` (solid bodies plus `1.012×`/`1.02×` top caps) and does not clip against non-colliding decorative props such as Skykeep arches, tower roof cone, trees, bushes, rocks, or cloud wisps.
- **Close-wall hero hiding:** Below `0.55` world units between camera eye and `look`, Pip's mesh is intentionally hidden rather than laterally deflected so the `THREE.BackSide` outline never fills the screen.
- **Conservative embedded-origin recovery:** If `look` ever begins inside a solid, `escapeOrigin` finds the closest clear axial exit outside every solid; it is a recovery guarantee, not a guarantee of unobstructed target visibility.
- **Impossible slits:** In synthetic geometry narrower than `2 × halfW`, the fallback preserves an eye-safe position outside every solid rather than claiming full near-plane clearance.
- **Emulated environment only:** Software WebGL in headless Chromium; physical desktop/mobile/controller camera comfort and real GPU performance remain open in [m1-device-matrix.md](m1-device-matrix.md).
