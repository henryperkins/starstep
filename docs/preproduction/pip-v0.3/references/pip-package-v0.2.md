# 02 / Pip character production package

**Revision 0.2 · Proposed design / modeling handoff**  
Character: Pip, compact acrobatic explorer. The prior art brief proposes a fox-like woodland courier; exact species remains a creative approval decision. Do not replace his recognizable cap, ears, short scarf, boots, compact body or segmented tail.

![Pip turnaround with collider overlay](boards/pip-turnaround.svg)

## 1. Character design lock candidate

Pip is a practical little adventurer rather than an armored combat hero. The large head and distinctive ears read at normal chase distance. Use a terracotta expedition cap with brass pom, warm cream brim, ochre scarf with pale edging, teal stitched coat, small crest-shaped buckle and dark boots with cream cuffs. Preserve the existing banded tail vocabulary (teal/cream/brass); the sheet proposes a broad connected form rather than the source's individual segmented spheres. Warm peach fur and cream muzzle; expressive large eyes, gentle mouth shape. Avoid excessive metallic trim, long scarf that obscures landing, bulky weapons or oversized feet.

The turnaround is an original editable vector design proposal. It specifies silhouette intent and coordinate datum; it is not a mathematically exact cross-section of a sculpt or a 3D mesh. The source renderer's `buildHero()` uses primitives, a blue sweater and segmented tail; the proposed teal/cap palette follows the existing art direction. Preserve the live representation as a fallback until an authored model is validated.

## 2. Hard spatial and technical contract

| Property | Value / requirement | Status |
|---|---|---|
| Simulation half extents | X/Z 0.32, Y 0.58; total body 0.64 × 1.16 × 0.64 world units | Source `TUNE` |
| Root / pivot | Model root at body center, neutral boot contact y = −0.58 | Contract proposed in art brief |
| Axes | Y up, local front +Z; current renderer applies gameplay yaw + π | Source convention / preserve or adapt exactly once |
| Neutral boot plane | At −0.58 relative to render root; both planted boots align | Acceptance requirement |
| Decorative extent | Ears/cap may rise above body envelope; muzzle, arms, scarf and tail may extend beyond it | Review contacts, no collider enlargement in visual-only change |
| Chase camera | 5.7 units follow distance; source art brief 52° FOV | Source/brief baseline; use exact runtime configuration in review |
| Skeleton/animation | In-place baked clips; no gameplay root translation, yaw or scaling | Required |
| Shipping model | GLB/glTF 2.0, normalized transforms, stable hierarchy and node names | Proposed runtime format |
| Primary mesh budget | 6–12k triangles, at most 2–3 material slots; initial 1024px base-color atlas | Provisional art-brief ceiling |

Treat body collision as independent authority, not a mesh-fitting problem. Neutral drawing outer dimensions may exceed AABB; inspect side, wall, ceiling, overhang, narrow tunnel and moving support in actual game. Art mesh feet must visually agree with actual supported position after renderer offset. If source renderer offsets the root, document and test the new adapter instead of silently adding a second offset. No physics retuning to fit the character.

## 3. Modeling brief and material zones

| Component | Modeling instruction | Review |
|---|---|---|
| Head | Broad cheeks, simple muzzle, large eye shapes; no fine fur strands | Direction readable in silhouette, eye contrast in bright cloud and warm lighting |
| Ears | Two pointed triangular silhouettes, soft edges and warm inner fur | Ear/cap contact remains honest; cheap independent motion optional |
| Cap | Rounded expedition cap, cream band, brass pom | Retain distinctive silhouette at thumbnail/chase scale |
| Coat | Broad teal body, stitched hem/trim and cuffs, crest buckle | Readable body rotation; not huge armor |
| Scarf | Short ochre front fall, compact two tails; pale edge | No uncontrolled physics, no hiding boots or collision edge |
| Legs and boots | Distinct two legs, chunky dark boot, pale cuff, flat neutral sole | No skating, feet at y −0.58 |
| Tail | Broad segmented/banded silhouette, cream and brass accents; controlled arc | Avoid intersecting mandatory walls; no collision authority |
| Face | Neutral alert, determined, strained/hurt, delighted | Use eye/brow/mouth poses or minimal shape keys; no frame-perfect UI dependency |

Suggested atlas zones: head/fur, eyes/muzzle, cap/brim, coat/cuffs, scarf, boots and tail. Use flat shapes and broad color blocks; selective stitched marks at readable scale. Avoid an extra unique texture/material per accessory. Skinning quality is more important than pushing the provisional triangle ceiling.

## 4. Proposed skeletal hierarchy

```text
root                       # model datum; no animated translation
└─ pelvis
   ├─ spine
   │  ├─ head
   │  │  ├─ ear.L
   │  │  └─ ear.R
   │  ├─ upperArm.L → forearm.L → hand.L
   │  ├─ upperArm.R → forearm.R → hand.R
   │  └─ scarf.01 → scarf.02
   ├─ thigh.L → shin.L → foot.L
   ├─ thigh.R → shin.R → foot.R
   └─ tail.01 → tail.02 → tail.03
```

Bone hierarchy and clips are a proposed production contract. Normalize bind transforms; document whether scarf back tails need a second chain, whether eye expressions use bones or morph targets, and any optional rig simplification. Define stable attachment nodes `attach.crest`, `attach.head`, `attach.foot.L/R` only if used; keep optional sockets out of gameplay logic. Check left/right naming and local axis before export. No animation-driven collider. Root stays at origin in all exported clips; movement, jump arcs, wall normal and time remain simulation-owned.

![Pose direction library](boards/pip-pose-direction.svg)

The small action drawings communicate broad action direction, not actual articulated keyframes. Production pose work must author independent arms/legs, compression, foot planting, anticipation and recovery. Approve representative key poses in the rig before completing all clips.

## 5. Required animation clip specification

Animation controller consumes authoritative simulation action, `actionT`, grounded/support state, velocity, and discrete landing/hurt/crest events. A clip may never hold gameplay in a state or alter the duration of a jump. Durations below are **authoring suggestions** for preview, not new movement timing. Normalize or interrupt clips against the simulation events. `idle`/`run` speed blend; visual phases of airborne actions can transition based on vertical velocity. Preserve readable foot direction at all times.

| Required clip name | Trigger / loop | Key visual phases / constraints |
|---|---|---|
| `idle` | Idle grounded, looping 1.5–2.5 s | Soft breathing, alert ears, planted feet |
| `walk` | Low ground speed, looping ~0.7 s | Alternate steps; use speed scaling if walk added visually |
| `run` | Moving grounded, looping ~0.5–0.7 s | Alternating clear boot plant; no pose drift when stopped |
| `jump_takeoff` | Jump event, non-loop | Compress/extend quickly; never delays actual takeoff |
| `jump_air` | Normal airborne, loop/held | Distinguish rise/fall by phase; avoid long landing assumption |
| `land` | Actual support/contact event | Small settle; short visual blend, interruptible |
| `jump_chain_2` | `double` | Higher reach, anticipation visible, no added rotation control |
| `jump_chain_3` | `triple` | Deliberate controlled spin; exit facing actual heading |
| `jump_long` | `long` | Body elongated forward, scarf trailing, feet lead safe landing |
| `jump_backflip` | `back` | Compact rotation; end orientation follows authoritative yaw |
| `wall_kick` | `wall` contact/kick | Plant foot toward recorded wall normal, turn away after launch |
| `ground_pound` | `pound` | Tight vertical body, read impending impact; effect on actual land |
| `dive` | `dive` | Streamlined forward posture, legs clear terrain |
| `slide` | `slide` | Low center silhouette; visual friction, then recover |
| `bonk` | `bonk` | Brief interruption, readable face/pose, no action delay |
| `hurt` | Damage / invulnerability | Clear non-flashing treatment; retain usable silhouette |
| `recover` | Respawn/recovery event | Reset pose/camera with gameplay, no extra lock |
| `celebrate_crest` | Crest presentation | Brief signature arm lift/turn, supports skip/restart |

Current baseline action labels and numeric movement values are source evidence, not clip lengths. The movement ledger reports fixed-tick envelope examples: normal 40 ticks, double 50, triple 60, long 19, backflip 56; durations depend on actual support/geometry/input. Blend 50–100 ms as an initial visual tuning range only; interrupt immediately on new action/contact. Do not hide a valid action with a mandatory animation. The runtime must still use fallback animation if an optional clip is missing; a required clip absent blocks production acceptance.

## 6. Export and integration handoff

- Deliver `.blend` (source outside runtime), `pip.glb` (shipping), texture source and atlas, rig/naming manifest, license/provenance record, front/side/back and 3/4 screenshots at neutral and chase camera, and action preview captures. Proposed runtime `public/assets/hero/pip.glb`; registry ID `hero.pip`.
- Validate world units, Y-up/local +Z, root at body center, sole plane, applied scale, skin weights/vertex counts, required clip set, no animated root motion, finite bounds, material and texture counts. Test malformed asset and procedural fallback without losing durable state.
- Add a visual-only adapter around current `World` hero update; preserve sim action and `hero` root transforms. Do not make AnimationMixer time authoritative. Reset on course load, recovery and remount; dispose owned resources, not shared atlas, and verify WebGL context loss/reload.
- Capture three-quarter neutral view, front/side/back, actual 5.7-unit chase view, portrait/landscape, light and dark backgrounds, every movement action, landing, damage, wall touch, overhead geometry and crest. Compare art-off vs art-on simulation/replay traces. Use human control to inspect collisions; screenshots created with fixtures are visual evidence only.

## 7. Production acceptance gate

| ID | Evidence required |
|---|---|
| PIP-01 | Approved silhouette and material sheet; species impression explicitly decided |
| PIP-02 | Rigged GLB imports with documented pivot/scale/axis and actual neutral boot contact |
| PIP-03 | Required clips present, mapped to real simulation events, no root-motion physics |
| PIP-04 | Character direction, safe landing and wall/ceiling contact remain readable on reference devices |
| PIP-05 | Full original movement, all-eight and then all-seven slice replay suite pass; exact art-only traces unchanged |
| PIP-06 | Asset licensing/provenance, measured transfer and GPU budgets, fallback, transitions and remounts pass |

**Not included:** a sculpt, GLB, rig file, production texture atlas or authored motion clips. The vector sheets are review references. M1 acceptance and B1 gameplay/collider approval precede integration.
