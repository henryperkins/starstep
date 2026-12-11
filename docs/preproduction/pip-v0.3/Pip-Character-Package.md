# Pip — Character Production Package

**STARSTEP / The Handcrafted Sky Kingdoms**  
Revision **0.3** · 10 December 2026 · **Proposed character design lock candidate**  
Scope: visual development, model and rig handoff, animation direction, runtime integration and acceptance for M2. Companion: Visual Production Bible v0.3. Reusable for the selected M3 campaign.

![Pip four-view character concept](boards/pip-concept-turnaround.jpg)

*Original generated visual development study. Four-view composition establishes the material and silhouette target; it is not an exact orthographic projection of a mesh. The warm tail stripes, inconsistent boot color, fabric detail and slight view-to-view anatomy discrepancies are not canonical. Follow the dimensioned contract and palette below, not image measurements.*

## 01 / Character identity

**A little explorer with an outsized sense of curiosity.** Pip is the player’s expressive, capable woodland courier. He is not a warrior, pet or realistic animal. The proposed species impression is a **fox-like, anthropomorphic storybook woodland creature**: soft rounded cheeks, short broad muzzle, two pointed ears, large alert eyes, compact torso, short agile limbs and a short upturned, banded tail. This resolves the earlier species ambiguity as a creative proposal, not a claim of user approval. No new story role or species-dependent mechanic is implied.

| Signature | Direction | Reject |
|---|---|---|
| Silhouette | Large head, compact body, two visible feet, pointed ears rising beside the cap | Long realistic snout, large hands/feet, oversized head that hides landing, borrowed franchise designs |
| Cap | Round terracotta rib-knit beanie, cream cuff, ochre/brass-colored pom | Visor, broad brim, armor, giant pom or ear-covering helmet |
| Scarf | Short ochre wrap, compact front end and controlled twin rear tails, cream edging | Long trailing cloth, rigid cape, cloth simulation required for traversal |
| Clothing | Teal stitched expedition coat, cream cuffs and hem, one small compass clasp | Backpacks or equipment that hide limbs, extra ornate gold, straps/pouches in the generated reference |
| Tail | Continuous taper and slight upturn; teal–cream–teal–ochre bands from base to tip | Orange/red-panda stripe redesign, disconnected floating segments, long counterweight tail |
| Footwear | Matching dark matte brown boots with pale cuffs and distinct soles | Different boot colors, feet that appear sunk into surfaces, large glossy trim |
| Personality | Curious, optimistic, agile; glance, recoil and relief expressed with pose | Constant exaggerated grin, aggressive fighting posture, slow acting beats that impede control |

Primary silhouette identifiers must survive at a 48–96 pixel illustrative screen-height stress test and in actual gameplay. Refined material detail is a secondary read. The character should feel made from cloth, matte sculpted fur and leather, not a photorealistic animal or a shiny plastic figure. The design deliberately retains the procedural source's teal body, cap, scarf, ears, boots and segmented tail color language. The color and shape refinements are proposals for approval.

### Approval target

Approve the character's identity, head-to-body proportions, tail treatment, costume construction, facial language, and neutral visual envelope as a single design before modeling. The four-view concept is a look target. Resolve inconsistencies by comparing a single sculpt from orthographic cameras and a three-quarter turntable; do not model each generated view as a different character.

## 02 / Proportion and model-space contract

![Model-space orthographic reference](boards/pip-orthographic-contract.svg)

*Editable vector proxy from one proposed scale convention and dimensional schedule. The same projection scale is used for front, profile and rear. This is a modeling guide, not an exported mesh, cross-section proof or rigged asset.*

The existing simulation remains the authority. `TUNE.halfX = 0.32`, `TUNE.halfY = 0.58`. The game uses an **axis-aligned bounding box**, not a capsule; collision and supported position are independent of visual anatomy. A body-centered root at local origin uses **+Y up, +Z local front, +X character-left, −X character-right**. Existing renderer applies simulation `yaw + Math.PI`; apply that conversion exactly once. Blender/DCC conversion must be verified at export, not assumed from a viewport orientation.

| Property | Value | Authority |
|---|---|---|
| Collision AABB | min (−0.32, −0.58, −0.32), max (+0.32, +0.58, +0.32) u | Pinned simulation |
| AABB size | 0.64 × 1.16 × 0.64 u | Pinned simulation |
| Model datum | (0, 0, 0) body center | Proposed visual contract compatible with source |
| Neutral boot contact | Y = −0.58 u, both soles planted | Proposed visual contact contract |
| Neutral outer visual envelope | X ±0.39; Y −0.58 to +0.80; Z −0.56 to +0.37 u | Proposed approximate target; not actual mesh bounds |
| Overall visual target | 0.78 W × 1.38 H × 0.93 D u | Derived from proposed envelope |
| Skull | Center (0, .285, .008); half extents (.30, .265, .25) u | Proposed sculpt landmark proxy |
| Muzzle | Center (0, .225, .255); half extents (.17, .09, .103) u | Proposed sculpt landmark proxy |
| Boot L/R | Centers (±.115, −.522, .066), half extents (.092, .058, .137) u | Proposed neutral contact proxy |
| Camera | 52° perspective, 5.7 u intended chase distance, target Y +.42, near .12 | Pinned renderer; clipping changes actual distance |

All dimensions are game-world units, not literal meters or measured production bounds. Decorative cap/ears/arms/tail may extend beyond the AABB. Outer bounds are an art review envelope, not a promise of collision-free decorative geometry. Approve silhouette clearance against low ceilings, narrow walls, wall kicks, moving supports and the roof crate route. If an art part repeatedly clips, simplify or reposition the visual part first; do not enlarge collision or retune movement to fit a costume.

**Important correction to v0.2:** the source primitive boot center is positioned below a leg pivot; nominal unscaled boot bottom from those values is approximately −.455 u, not −.58 u (outline/pose can vary). The target here is the actual supported sole plane at −.58. Do not carry over a second arbitrary offset to compensate. In the replacement path, keep the gameplay body transform, set bind geometry soles to the target plane, and express bob/compression on a visual child with preserved contact. Verify old vs new art at actual support and after course load. Do not change the existing simulation half-height.

Editable model-space targets: [proportion schedule](data/pip-proportion-targets.csv), [rig and envelope JSON](data/pip-rig-targets.proposed.json). The numeric schedule supersedes approximations in the generated artwork. DCC author verifies actual mesh bounds, symmetry and sole plane, and supplies a dimensioned export report.

## 03 / Sculpt, costume and surface construction

![Canonical color and costume construction board](boards/pip-material-contract.svg)

The palette follows the Visual Production Bible v0.3. These are proposed sRGB base colors, not measurements of display contrast or calibration to the generated concept. Follow the canonical tail bands even though the generated art shows warm stripes. Keep the silhouette more economical than the close-up inspiration.

![Cloth and fastening material detail](boards/pip-costume-detail.jpg)

*Material study only: knit cuff, woven scarf and teal cloth. Reject extra cross-body strap, large belt and pouch shown here.*

| Component | Model construction and topology | Texture / lighting / deformation |
|---|---|---|
| Skull and cheeks | Single cohesive head volume, symmetric neutral topology, deliberate cheek breaks; keep muzzle short | Broad warm-peach fur and cream cheek/muzzle mask; no individual hair meshes; painted subtle cheek and brow gradients |
| Eyes and brows | Large separate eye whites and dark pupils, controlled lids/brow shape | Small glint; pupils/lids readable in side view; optional morphs; no dependence on texture microdetail |
| Ears | Soft pointed tips, clearly attached outer and inner forms; mirrored base and flexible tip | Muted inner-ear tone; optional ear motion; test cap intersection and wall/ceiling contact |
| Cap | Rib-knit broad dome with soft cuff, small pom, consistent silhouette across turns | Broad baked/painted rib suggestion, not modeled individual threads; cap follows head |
| Coat | Single rounded body shell over body with short hem, simple overlap and seam | Teal broad color groups, cream cuff/hem, subtle worn edges; do not add unique material per trim |
| Compass clasp | One restrained four-point fastening on front coat, not a collected crest | Matte warm metal, no emissive pickup signal; shares atlas |
| Arms and hands | Mitten-like hands with thumb suggestion, wrist clearance; shoulder/elbow deformation loops | Preserve individual arm arc; avoid body intersections in tuck, kick and celebration |
| Legs and boots | Hip/knee/ankle loops, separate readable boots, flat soles and light cuff | Identical dark boot colors; ankle/boot placement obeys contact plane; no root motion |
| Scarf | Neck wrap, short front segment and two short rear ends; attach each to spine | Two-bone chains per end; constrained keyframed motion, no physics solver; does not cover face or feet |
| Tail | Continuous tapered tube from pelvis with upturned tip, four canonical bands | Three deform joints; blend bands without disconnected spheres; no additional collider, no wag into nearby platform during landing |

Use a shared atlas with a clear UV and material role schedule. Texture direction: base color sRGB; any normal/roughness/metallic data linear. Start with one 1024 px atlas and one shared body material, with optional second for eyes/face if needed. Three slots maximum as a proposal. Candidate material look should match the approved Skykeep and Meadow light profiles; compare current toon treatment versus compatible GLB material in a bounded render prototype. Prefer broad texture shapes, restrained roughness and soft shadow detail. No required custom cloth simulation, fur strands, transmission, separate per-accessory lights or expensive screen-space effects.

### Facial expression language

![Expression study](boards/pip-expression-reference.jpg)

*Generated face exploration, not a morph target sheet or mathematically identical head. Use for emotional range only.*

| Expression | Pose and cue | When to show |
|---|---|---|
| Neutral | Soft alert eyes, tiny mouth curve, open ears | Idle / travel |
| Delighted | Eyes brighten, cheek lift, smile | Actual crest presentation; not an assumed save success |
| Focused | Slight brow angle, gaze forward, lower chin | Committed jump, wall kick, dive |
| Surprised | Rounded mouth, lifted brows | Optional abrupt damage/bonk visual cue |
| Concern / hurt | Compressed brows, closed mouth or wince | Damage state; never hide the hero via full-character flicker |
| Blink / relief | Brief lids closed; neutral returns | Low-frequency idle and recovery; avoid full-body flash |
| Playful acknowledgement | Short grin or wink, no required gesture | Optional title/idle/celebration; not gameplay condition |

Optional morph names in the rig JSON are proposed. Limit face controls to what is readable at play distance; no need for lip-sync, complex dialogue rig or facial animation system. Keep eyes readable against bright clouds, green terrain, pale stone and darker hazard areas. For hurt/invulnerability, test a stable pose and restrained color/outline cue instead of the baseline's rapid visibility flicker; authoritative invulnerability remains unchanged. Ensure visual equivalents of important audio feedback and reduced-motion options are reviewed with B3.

## 04 / Rig and model authoring

![Model-space skeletal target](boards/pip-rig-contract.svg)

The **27 proposed named transforms** comprise one fixed non-deforming model root and 26 deform joints: pelvis, spine, head, two ears, three per arm, three per leg, three tail joints, and six scarf joints across the front and two rear ends. These are model-space neutral/rest targets, not computed local bind matrices or a finished skin. Establish a relaxed A-pose bind if preferred; document conversion from these standing landmarks and validate actual neutral pose. Left/right names are always character-local. Root stays identity within every clip, while authoritative outer hero node follows simulation.

| Rig area | Requirement |
|---|---|
| `root` | Fixed, non-deforming; no animated translation, rotation or scale in clips |
| `pelvis` / `spine` / `head` | Pelvis compresses and rotates visually; spine provides body lean; head counters orientation where helpful |
| `ear.L/R` | Independent restrained secondary motion; no collision authority |
| `upperArm` / `forearm` / `hand` | Paired joints with elbow bend; weight paint for tuck, extension, celebration |
| `thigh` / `shin` / `foot` | Independent hip/knee/ankle, heel and toe contact poses; feet align with actual support |
| `tail.01–03` | Tapered connected form; visual-only arc, no gameplay weight |
| `scarf.front.01–02`, `scarf.back.L/R.01–02` | Short secondary chains; optional motion simplification allowed if approved without losing shape |
| Face | Optional named morphs for blink/focus/smile/surprise/hurt; no new gameplay state |

Skinning: four weights per vertex maximum as starting constraint, normalized weights, no unweighted vertices or invalid joints. Keep joints finite and parent relationships acyclic. Joint coordinates in [rig-target JSON](data/pip-rig-targets.proposed.json) are model space; compute parent-local transforms after deciding bone axes. Optional attachment sockets: `attach.crest`, `attach.head`, `attach.foot.L`, `attach.foot.R`. They are visual-only sockets. Separate static accessories (cap, clasp) can be rigidly skinned to corresponding joints. Do not attach pickup physics, collision or save logic to bones. No custom runtime IK solver is necessary for first implementation; if authored foot locking is inadequate, a bounded cosmetic correction may be tested against actual contact and performance.

Review A-pose, neutral, walk contacts, knee/elbow full bend, torso lean, full tuck, inverted backflip, wall contact, scarf tail extreme and recovery. Check skin deformation before authoring the whole clip set. Model source `.blend` and texture source stay outside runtime; shipping path `public/assets/hero/pip.glb` and ID `hero.pip` follow the bible. Use a single approved source mesh/rig across views and poses.

## 05 / Animation direction — articulated pose lab

![Movement pictorial reference](boards/pip-movement-inspiration.jpg)

*Small generated pose inspiration. The illustrations communicate broad stretch/tuck and contact; ignore image labels and use the authored pose lab, current game actions and animation contract as authority.*

The new pose lab contains **14 sequences and 56 independently articulated side-view key-pose studies**. Unlike the earlier silhouette sheet, upper/lower arms and legs, torso angle, head counter-angle, tail and scarf are posed separately. They stage contact, silhouette and intent; they are not a fully accurate 3D pose, rig weights, physical trajectory, or baked keyframes. The editable [pose studies JSON](data/pip-pose-studies.proposed.json) records illustrative angles and screen-space staging offsets, not runtime data. Authoring should use the real rig and actual motion traces. Front/rear/three-quarter action review still requires the authored rig; the side sheets alone cannot establish 3D clearance or a spin about the vertical axis.

![Locomotion and basic jump key poses](boards/pip-pose-lab-01.svg)

**Locomotion:** alternate load-bearing feet, distinct passing phase, shoulder counter-swing, compact run lean. Grounded cycle phase follows speed and distance; hold a stable plant at near-zero speed. Jump anticipation is allowed only during already valid crouch/buffer preparation or visual blending; never delay accepted input. Feet and ground contact, not a predetermined frame, govern landing.

![Chained jumps, long jump and backflip key poses](boards/pip-pose-lab-02.svg)

**Advanced jumps:** distinguish second-chain reach, third-chain tuck/spin and open pose, forward long-jump stretch and feet-led landing, and a visibly inverted backflip. Third-jump spin is a cosmetic rotation under the visual root, not a change to the move basis. Long jump is not a dive: deliberate extension and feet-first recovery rather than head-first momentum. Backflip rotation must settle immediately to gameplay yaw at actual contact, even if the full authored clip cannot finish.

![Wall kick, dive, slide and ground pound key poses](boards/pip-pose-lab-03.svg)

**Contact and momentum:** wall kick must stage a leg toward the actual contact normal and then depart; use a mirrored pose for the opposite side. Contact is not a new grab/hang/climb mechanic. Dive leads with a compact forward shape, then low slide only after landing; bonk interrupts if actual collision occurs. Pound has tight airborne preparation, clear downward posture and compression only on actual impact. No new friction, velocity or damage effect is authored into animation.

![Idle, damage, recovery and crest key poses](boards/pip-pose-lab-04.svg)

**Character feedback:** use low-amplitude idle movement, readable recoil, stable invulnerable silhouette, recovery at the actual new position and a brief distinctive crest arm lift. Celebration means the crest was earned, not that persistence succeeded; respect the authoritative save warning. No required animation delay, cutscene, extra jump, camera change or state transition. Skip/continue/return presentation follows the approved B1/B3 gameplay contract; M1 currently has an automatic 1.15 s crest hold.

## 06 / Required clip inventory and playback contracts

The original 18-clip contract is retained exactly. Walk is a visual low-speed blend, not a new movement action; `land`, `recover` and `celebrate_crest` correspond to observed contact/lifecycle/mode events, not existing `Action` strings. Pinned `Action` values are `idle`, `run`, `jump`, `double`, `triple`, `long`, `back`, `wall`, `pound`, `dive`, `slide`, `bonk`, `hurt`. Do not add `ledge_grab`, `ledge_climb`, swimming or other actions from generated imagery. Authoring labels and suggested clip durations are preview seeds only. Real jump durations vary with release timing, terrain, collisions and support.

| Clip | Selection / trigger | Playback and timing reference | Pose/exit requirement |
|---|---|---|---|
| `idle` | idle and grounded / negligible speed | loop; 1.5–2.5 s | Breathing; both soles planted; subtle ear/tail motion. |
| `walk` | grounded idle/run and low speed | loop; 0.70 s seed; scale from speed | Alternate contact/pass; scale phase by travelled distance. |
| `run` | grounded run and moving | loop; 0.55 s seed; scale from speed | Contact/down/push/flight; avoid skating. |
| `jump_takeoff` | accepted jump transition; not key press | one-shot; 2–4 ticks visual lead | Compress then extend; no anticipation delay or additional lock. |
| `jump_air` | jump while airborne; velocity rise/apex/fall | phase; variable; event-driven | Separate rise and fall pose; cut on early release, landing or damage. |
| `land` | actual support contact with prior airborne state | one-shot; 3–6 ticks blend seed | Foot contact exact; interrupt on new jump. |
| `jump_chain_2` | double | phase; 50-tick measured fixture, not fixed | Reach, clear apex; actual support ends. |
| `jump_chain_3` | triple | phase; 60-tick measured fixture, not fixed | Controlled spin beneath root; return to yaw on landing. |
| `jump_long` | long | phase; 19-tick measured fixture, not fixed | Forward stretch, then feet ahead; distinct from dive. |
| `jump_backflip` | back | phase; 56-tick measured fixture, not fixed | Controlled backward rotation and tuck, unfold on contact. |
| `wall_kick` | wall launch / latched wall normal | phase; contact and release event; variable | Foot toward real wall; never hang or climb; mirror to normal. |
| `ground_pound` | pound while airborne; then contact event | phase; variable; actual impact / endlag | Tuck then vertical descent; no fake impact before ground. |
| `dive` | dive | phase; variable; real slide or bonk | Forward streamlined body, arms independent. |
| `slide` | slide grounded | phase; 0.55 s source slide timer; may interrupt | Low contact then regain; no added friction. |
| `bonk` | bonk | one-shot; 0.22 s source stun; not required clip length | Recoils only on actual bonk; no false wall hit. |
| `hurt` | hurt / damage event | one-shot; 0.32 s source stun; invulnerability separate | Readable tint/pose rather than whole-hero flicker; accessible review. |
| `recover` | respawn / placeAt or checkpoint recovery | one-shot; 4–8 ticks visual settle seed | Clear old mixer tracks, reset visual root to new authoritative position immediately. |
| `celebrate_crest` | mode=crest with actual acquired crest | one-shot; 1.15 s baseline crest hold; M2 skip contract pending | Signature lift/cheer; cannot change mode, counts or saves. |


### Timing and state authority

M1 movement ledger records normal held jump 40 ticks, short 13, double 50, triple 60, long 19, backflip 56 in the measured fixed-60 Hz fixtures. These are envelope samples, not animation durations to force on every route. Wall/dive/pound timing must follow state, velocity and contacts. Author clips at a consistent sampling rate (30 fps authoring seed; export validated interpolation); game simulation remains 60 Hz, rendering variable. Retarget clip phase with `actionT`, `grounded`, vertical velocity and authoritative transition history; do not make `AnimationMixer.time`, an animation callback or elapsed wall time authoritative.

### Visual adapter rules

1. Keep an outer hero anchor at the authoritative player body center and yaw + π. Place the skinned model under a visual-only child. No root translation/rotation/scale tracks. Do not double-apply yaw or old pose offsets. Reconcile the old primitive squash/bob path with actual new sole contact; allow a controlled pelvis/child compression instead of a collider change.
2. Capture mode, level, sim tick, `Action`, `actionT`, position, velocity, grounded/support, yaw, wall normal/contact data, invulnerability and explicit lifecycle events. A snapshot after multiple ticks may miss a jump or landing; if necessary add a read-only ordered presentation-event stream consumed once per sim tick. Do not use generic `fx.kind === "land"` alone as landing evidence: the source jump `burst()` also pushes `land`. Distinguish actual contact transition from jump effects.
3. Priority: mode/level and recovery reset > actual damage/bonk > crest presentation while mode allows > accepted airborne action/contact > locomotion. Interrupt obsolete tracks immediately. Use a 50–100 ms initial blend experiment only if it remains responsive; clamp or snap during short actions and abrupt recovery. Do not add blocking animation transitions. No gameplay state writes from animation.
4. Use actual wall normal to mirror the kick; transform normal to visual-local orientation exactly once. The existing simulation latches and clears contact state; if a launch normal is unavailable at render time, capture it at accepted wall launch in a read-only presentation event. Never infer a new wall kick solely from nearby visual geometry.
5. Grounded foot planting must survive slopes of authored costume, high-speed slide, moving supports and restart. Actual AABB support position stays authoritative. Pause, hidden document and context loss freeze or cancel the appropriate presentation; resume intentionally without a stale jump/land or queued celebration. On course transition, checkpoint respawn and remount, reset mixer/secondary motion to the authoritative new state and clear stale event IDs.
6. Audio, particles, shake and crest feedback follow existing simulation/presentation events, not duplicate animation notify events. A reduced-motion branch may reduce tail/scarf secondary motion, spin/flash/celebration and nonessential shake while retaining directional and contact information. B3 settings and save contract remain separate.

Proposed visual adapter consumes a serializable projection of state, not an exposed mutable `Sim` reference in production. The existing `World.sync` currently directly updates procedural `parts`; isolate that path behind a fallback adapter before switching models. Use `AnimationMixer` or equivalent Three.js animation support solely for the model. Preserve the current procedural fallback on missing/malformed asset or unsupported required clip, and ensure model and fallback are mutually exclusive. Missing required clip is a production acceptance failure even if fallback keeps the alpha playable.

## 07 / Readability and in-engine review

![Small-scale character silhouette reference](boards/pip-readability.svg)

*Illustrative size and background stress test; not device screenshots, measured viewport occupancy or a contrast certification.*

Pip’s cap, ears, scarf and feet must remain identifiable at the actual camera in Skykeep, Meadow Rise, Ring Isles and Ember Stair. The first production scene remains Skykeep/Meadow only, but the shared hero must not break older regression areas. Match the art bible’s warm surface/cool-air direction. Under the nominal follow distance and FOV, a rough perpendicular 1.38 u height projects to about one quarter of viewport height; actual pitch, near clipping, elevation, viewport and camera recovery alter this. Do not resize the hero solely to match a cinematic keyframe. Verify gameplay at actual devices and camera settings, including portrait/landscape touch.

| Shot | Required evidence |
|---|---|
| PIP-V01 / neutral | Single sculpt, front/profile/rear/3/4, consistent proportions, exact soles and palette |
| PIP-V02 / camera | Same candidate and location, near/normal/far camera, actual 52° camera and readback of final clipped position |
| PIP-V03 / movement | Run, short/full jump, double/triple, long, back, wall, dive/slide and pound captured at action/contact frames |
| PIP-V04 / contact | Roof crates, low ceiling, narrow wall, alternating-wall vault, moving platform and edge landing; no visual obstruction suggesting false support |
| PIP-V05 / feedback | Damage, bonk, invulnerability, fall/respawn, crest and denied-save warning; stable orientation and readable feedback |
| PIP-V06 / devices | Actual desktop GPU, iOS Safari and Android Chrome, portrait/landscape; UI doesn't hide legs/landing |
| PIP-V07 / lighting | Bright cloud, green terrain, limestone shade and dark Ember; color and grayscale, sound-off, reduced motion when available |

Record commit SHA, asset version/hash, scene, input modality, viewport/DPR, renderer, quality, camera position/yaw/pitch, sim tick/action and captured frame/path. Debug placement may support controlled visual review but is not legal progression evidence. Record actual visual issues and reject inaccurate hero poses before final export. No physical-device result is claimed here.

## 08 / Runtime asset budget and pipeline

Hero asset ID `hero.pip`, runtime `public/assets/hero/pip.glb`, proposed authoring source `assets/source/hero/pip.blend` (or documented art workspace). Use GLB/glTF 2.0 with applied normalized scale, stable node names, valid skin weights, baked named clips and explicit source/license/credit. Author in DCC; export and validate axis and body-center datum against actual game. Do not commit raw Blender assets into runtime or ship generated concept images as model textures. Track original author and generation provenance for any production-derived material; approve usage rights before distribution.

| Budget | Proposed target / ceiling |
|---|---|
| Primary triangles | 8,000 target; 12,000 ceiling; 6k is not a required minimum |
| Materials | 2 target, 3 ceiling |
| Texture | 1024 px base-color atlas initially, optional data textures only if justified |
| Influences | 4 normalized skin weights per vertex maximum |
| Rig | 27 named transforms proposed; simplify secondary joints if measured and approved |
| LOD | Add only after actual hardware need is demonstrated; same anchors, pose semantics and silhouette |
| Initial hero transfer | **350 decimal kB total** allocated in visual bible v0.3, compressed transfer measurement |

| Allocation | Proposed decimal kB |
|---|---:|
| Geometry, skin and container | 100 |
| Atlas and optional data textures | 140 |
| Animation tracks | 85 |
| Reserve | 25 |
| **Total** | **350** |

Component allocations are accounting targets, not a claim that each is independently transferred inside a GLB. Measure actual network compressed bytes, decode and shader compilation, texture memory and draw calls. This budget is part of the bible's 3 MB initial total; if it proves infeasible with adequate silhouette or all clips, record measured trade-off and request explicit budget revision, not unapproved asset truncation. Compare a small prototype before committing to Meshopt, Draco, KTX2 or a new material pipeline. Current GLB/PBR look must be compared against existing toon shading and art-profile seeds. Do not silently stack pipelines. Reuse persistent hero resource across course loads; dispose exactly once on world destruction; release partial loads and ignore stale async responses after disposal. Reference-device baseline and M1 stability remain prerequisites.

### Production handoff order

| Stage | Required output | Stop condition |
|---|---|---|
| H1 Design lock | Approved concept/technical silhouette, palette, dimensions and costume decisions | Unresolved species, tail/cap variation, or conflicting measurements |
| H2 First model | One neutral mesh and atlas, front/profile/rear/turntable and exact bounds | Invalid proportions, root/pivot/foot alignment, actual clipping or licensing gap |
| H3 Rig prototype | Skin and neutral plus idle, run, normal jump/land, wall kick and recovery specimen | Contact/axis or deformation defect; do not author rest of clips yet |
| H4 Full animation | All 18 named clips, pose/action comparison, validated interrupt transitions | Missing clip, root-motion channel, stale transition, hidden landing |
| H5 Import / fallback | Validated GLB, manifest, tested visual-only adapter and procedural fallback | Regression in existing movement/save/replay, failed async cleanup |
| H6 In-game acceptance | Visual shots PIP-V01–07, actual hardware metrics, legal replay comparisons and provenance | P0/P1 defect, budget miss without ratified exception, missing device proof |

M1 acceptance remains a hard integration gate; B1 graybox approval is required before art changes dependent on course geometry. Concept and bounded offline model preparation may proceed as authorized preproduction. No integration or deployment was initiated here.

## 09 / Acceptance and evidence

| ID | Acceptance test | Required proof |
|---|---|---|
| PIP-01 | One approved identity and dimensional source | Approved single-mesh reference views, palette and model-space data; tail/boots match canonical target |
| PIP-02 | Exact export contract | GLB validation, finite hierarchy/transforms, root identity, correct skin, neutral foot contact, measured outer bounds, +Z forward with one yaw conversion |
| PIP-03 | Complete animation coverage | All 18 clips named and mapped; no root motion; action/phase/landing tests, interruption, multiple ticks/frame, pause and recovery |
| PIP-04 | Correct and readable contacts | Visual capture matrix at actual camera/devices, clips don't imply new support or conceal body/landings; wall/ceiling and moving platform checks |
| PIP-05 | No gameplay regressions | `npm run verify:m1` from isolated clean local checkout of exact candidate; compare render-off/fallback vs art-on simulation traces and saves, all eight original legal crests and approved M2 seven-objective scope when implemented. Any changed gameplay geometry is separately reviewed and fixtures regenerated with justification. |
| PIP-06 | Durable production integration | Measured transfer and render cost, original rights, fallback errors, resource counts and lifecycle; 20 transitions, 5 remounts, real-device soak and graphics recovery as applicable |

Use the repository's local gate and evidence procedures, not GitHub Actions. Production cannot pass because a reference sheet looks attractive or a file imports once. Document exact candidate, asset hash/version, validation output, errors, and review decisions. Formal M1, M2 and asset acceptance are independent decisions. No new M3 asset work is committed until campaign scope is approved.

### Decisions and remaining work

- **Resolved for proposal:** fox-like woodland courier identity, one coherent costume, canonical tail stripe order, body-centered dimensional contract, 27-transform rig targets, unchanged 18-clip vocabulary, articulated pose direction and budget allocation.
- **Not yet approved:** species/proportions, visual anatomy vs generated references, material/lighting prototype, joint local bind orientations, skin weights, actual rigged motion, optional expression morphs, palette fidelity at actual game camera and final transfer allocation.
- **Not produced in this revision:** `.blend`, rigged GLB, UV atlas, production material textures, actual animation clips, or new runtime code. The technical vector drawings are scale/pose guides, not a calibrated 3D mesh. The generated overview posters contained invented capsule dimensions, extra actions and contradictory anatomy/budget text; those posters and claims are excluded. Only pictorial crops are included and their deviations documented. No repository modifications or playtest claims.

## 10 / Source files and provenance

Editable deliverables: [rig targets](data/pip-rig-targets.proposed.json), [proportion targets](data/pip-proportion-targets.csv), [palette](data/pip-palette.json), [animation contract](data/pip-animation-contract.csv), [pose studies](data/pip-pose-studies.proposed.json), [asset order and budget](data/pip-asset-order.proposed.json), [visual provenance](data/visual-provenance.json). Eight authored SVG boards and four original generated visual references/crops are included; the original v0.2 Markdown is retained for comparison. Every generated artwork is concept-only. SVG/JSON/CSV are editable; generated images are raster reference art, not source mesh geometry.

Reference authority: original Pip package v0.2 (`references/pip-package-v0.2.md`), STARSTEP Visual Production Bible v0.3 (§§7–10), original art direction §2, GDD §§4,8–11, roadmap B2. Pinned repository implementation: [renderer](https://github.com/henryperkins/starstep/blob/f402edb65b494533f80edca6b19a6d811c4b10f7/src/game/render.ts), [simulation](https://github.com/henryperkins/starstep/blob/f402edb65b494533f80edca6b19a6d811c4b10f7/src/game/sim.ts), [fixed-step loop](https://github.com/henryperkins/starstep/blob/f402edb65b494533f80edca6b19a6d811c4b10f7/src/game/game.ts), [M1 ledger](https://github.com/henryperkins/starstep/blob/f402edb65b494533f80edca6b19a6d811c4b10f7/docs/verification/roadmap-status.md). M1 ledger records `verify:m1` passed at `939c03f`; the then-current pinned ledger leaves M1 human/device acceptance open. This is a character package revision only; no Visual Production Bible or course-blueprint changes.
