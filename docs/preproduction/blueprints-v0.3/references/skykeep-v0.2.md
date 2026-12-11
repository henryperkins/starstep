# 03 / Skykeep level blueprint

**Drawing SK–01 / SK–02 · Revision 0.2 · Proposed M2 graybox**  
Gameplay intent: establish a safe, readable starting home, intuitive Meadow access, a compact practice playground, three hub objectives and visible restoration. Keep existing collision and eight original crest IDs in the initial art-only pass. New gameplay content requires B1 review.

![Skykeep scaled plan](boards/skykeep-plan.svg)

## Coordinate and evidence convention

X is horizontal in plan; Y is vertical; −Z is forward from yaw 0, shown up on plan. Units are simulation world units, **not meters**. Each solid is described by center X/Z, top Y and full width × depth × height; derive `min = [x−sx/2, top−sy, z−sz/2]`, `max = [x+sx/2, top, z+sz/2]`. Source solid array indices are preserved in the JSON; drawing labels are local review handles, not new stable gameplay IDs. A marker's Y is the world/simulation point from the source, not necessarily a floor height. Dashed blue solids/markers and proposed relocations are **new design candidates**, not part of `939c03f`. Plan arrows are schematic route intentions, not recorded playback. Sections unfold the route for readability; horizontal distances are defined by the schedule, not by section illustration spacing.

The verified native eight-crest route contains 5,460 input ticks at fixed 60 Hz. It proves the original objectives under the existing geometry, not any proposed layout below. M1 physical traversal and camera/collision review remain open. Reconfirm the accepted M1 SHA and actual current source before authoring B1. Do not modify baseline movement or level coordinates in a visual-only B2 change.


## 1. Existing geometry and anchors

The alpha courtyard is a 48 × 42 ground rectangle at top Y=0, X −24…24, Z −19…23. Its high keep block, tower, fountain base, three crate steps and roof ledge are the other seven existing solids. The keep wall actually extends to Z=−20 (one unit beyond the main base); do not quietly change it in art integration. Current arch locations are not solid definitions; they are props plus gate interaction data. Visual fountain/tower/arch dressing does not imply additional collision. No checkpoint or enemies exist in this level. Kill Y=−8.

| Drawing ID | Status | Center X/Z | Top Y | Full width × depth × height | Material |
|---|---|---:|---:|---:|---|
| K00 | existing | (0, 2) | 0 | 48 × 42 × 4 | grass |
| K01 | existing | (0, -16) | 8 | 26 × 8 × 8 | stone |
| K02 | existing | (16.2, -8) | 11 | 5.2 × 5.2 × 11 | stone |
| K03 | existing | (0, 10) | 1 | 3.4 × 3.4 × 1 | stone |
| K04 | existing | (-16, -5.5) | 1.1 | 1.4 × 1.4 × 1.1 | crate |
| K05 | existing | (-16, -6.4) | 2.2 | 1.4 × 1.4 × 1.1 | crate |
| K06 | existing | (-15.1, -7.5) | 3.3 | 1.4 × 1.4 × 1.1 | crate |
| K07 | existing | (-12.2, -11.05) | 4.15 | 4.4 × 2.9 × 0.7 | stone |
| KP01 | proposed | (14, 17) | 0.75 | 3 × 3 × 0.75 | stone |
| KP02 | proposed | (14, 13.8) | 1.5 | 3 × 3 × 1.5 | stone |
| KP03 | proposed | (14, 10.6) | 2.25 | 3 × 3 × 2.25 | stone |
| KP04 | proposed | (19.5, 17.5) | 0.35 | 3.2 × 3.2 × 0.35 | wood |
| KP05 | proposed | (19.5, 12.5) | 0.35 | 3.2 × 3.2 × 0.35 | wood |
| KP06 | proposed | (18, 1.5) | 2.4 | 0.8 × 4 × 2.4 | stone |
| KP07 | proposed | (21.6, 1.5) | 2.4 | 0.8 × 4 × 2.4 | stone |

| Drawing marker | Feature | X, Y, Z | Status |
|---|---|---|---|
| S | spawn | (0, 2.1, 16) | existing |
| G1 | gate / Meadow (0) | (-8, 1, -9.2) | existing |
| G2 | gate / Ring (1) | (0, 1, -9.2) | existing |
| G3 | gate / Ember (3) | (8, 1, -9.2) | existing |
| R | keep-roof | (-12.2, 5.7, -11) | existing |
| C | keep-courtyard | (-9.5, 1.5, 14.5) | proposed |
| L | keep-lookout | (14, 3.55, 10.6) | proposed |

Source gate requirements are **Meadow 0, Ring Isles 1, Ember Stair 3**. Preserve them throughout M2. No final campaign rule or placeholder destination is authorized. On new objectives, count valid unique crest IDs under the existing rules; test existing saves and all gate transitions explicitly. The three planned additions across Skykeep/Meadow raise the development catalog to eleven if approved; no claim that this manifest already exists.

## 2. Hub layout and experience

| Zone | Proposed implementation | Review condition |
|---|---|---|
| Arrival | Keep spawn (0, 2.1, 16), yaw 0. Frame the courtyard and Meadow arch; do not move the authoritative spawn until tested. | First action within 30 s of title; player identifies the open gate without coaching. |
| Gate approach | Retain clear path from arrival around fountain toward X=−8, Z=−9.2; landmark and device-aware prompt, exact requirement on each arch. | No training objective blocks Meadow; clear Ring/Ember lock reason and unlock state. |
| Courtyard trail | Proposed `keep-courtyard` near (−9.5, 1.5, 14.5), reached by exploring the safe western courtyard. Reuse existing coin k1 and low visual trail markers rather than compulsory new coins. | Visible cue encourages exploration; acquisition/reload via legal inputs; no collision with props. |
| Roof route | Preserve K04→K05→K06→K07 and `keep-roof` at (−12.2, 5.7, −11); visual crate steps and ledge match real support. | Original native replay retained or replaced with legally rerecorded trace only after approved geometry change; human traversal all modalities. |
| Lookout training | KP01–KP03 on east courtyard, 0.75 rise per pad; `keep-lookout` at (14, 3.55, 10.6). | Safe failure to underlying ground; training possible without chain timing, more expressive chain route optional. |
| Long jump | KP04/KP05 equal-height practice lane (not a mandatory crest), 1.8 nominal edge gap; safe ground underneath. | Chord learned through input-specific prompt; ordinary alternative permitted. |
| Wall practice | KP06/KP07 two parallel low walls; safe floor below; no forced advanced move before Meadow. | Alternating-wall contact, readable camera and safe retry; no unintended climb. |
| Restoration | Place visual beacon/medallion landmark on existing keep facade outside landing footprints. Derive lit marks and gate state from durable progression, not renderer-owned counts. | Earn first course crest → return → visible state change, persistent after reload. |

**Proposed physical changes.** KP01–KP03 are solid training stones 3×3, their centers separated by 3.2 along Z; 0.2 nominal edge gap. KP04–KP05 are 3.2×3.2, top 0.35, center spacing 5.0. KP06/KP07 are 0.8 wide and 4 deep, tops 2.4 with inner X clearance 2.8. For KP04→KP05, the source-adapted long-jump reference travel 3.863 u on flat supports only a preliminary 1.8 gap design, not a guaranteed reach. Wall width/clearance is an unverified trial dimension. Keep wall lesson outside the gate plaza and test camera near plane. No new collision mesh is inferred from decorative arches or stones. Propose relocating the existing non-solid tree at (20, 12) to (22.5, 8) in X/Z; review crown clearance and edge aesthetics, adjust only through B1/B2 review. Keep other props outside approach cones. No new enemy.

![Skykeep elevation sections](boards/skykeep-sections.svg)

## 3. Traversal and onboarding contract

- First route: Title → Start → move past fountain, approach Meadow arch → explicit interact → Meadow. No forced tutorial or mandatory hub crest. The route cue teaches stand within interaction range and interact; keyboard G/Enter, mapped controller button and contextual touch action. Respect existing mode/focus ownership.
- Exploration: start → k1 cue → `keep-courtyard` → gate or return to practice. Exploration crest belongs to persistent progression once actually collected, not a tutorial completion flag.
- Roof: use source step sequence and actual body/support clearance. Approximate rises 1.1, 1.1, 1.1, 0.85; K06→K07 nominal footprint separation 1.4 along Z, with X edges touching. Existing replay proves one legal input route; not all technique combinations. Do not extend crate tops visually.
- Practice: walk to east lane → jump onto KP01, KP02, KP03 → `keep-lookout`. Keep unobstructed camera and ground recovery. Teach coyote/buffer and chain visually, not by forcing specific button count. Provide explicit wall kick and run+crouch+jump cues at the respective practice lane without altering bindings. Clear hints when context changes.
- Return: normal hub arrival after Meadow return; preserve durable progress and reset current course run state. Restore actual next gate/marker state after save reload. In M2 no finale behavior or final campaign gate migration.

## 4. Coin reference schedule

Retain existing seven coin IDs and positions in the initial pass; changes only via separately reviewed gameplay task.

| ID | Position X, Y, Z |
|---|---|
| `k1` | (-4, 1, 12) |
| `k2` | (4, 1, 12) |
| `k3` | (0, 1.9, 10) |
| `k4` | (6, 1, 4) |
| `k5` | (-6, 1, 3) |
| `k6` | (-16, 2.5, -5.5) |
| `k7` | (-15.1, 4.1, -7.5) |

## 5. Skykeep production asset handoff

| Kit | Binding / design constraint |
|---|---|
| Ground crown | K00 top footprint and edge seam, vertical soil/stone below, non-traversable skirts distinct |
| Keep / tower shells | K01/K02 collision extents; keep top boundary visually honest; additional roof ornament decorative |
| Fountain | K03 source solid, fountain prop at (0,1,10); basin and water should not imply invisible support |
| Crates and ledge | K04–K07 exact caps, contrasting pale edge and honey timber; no overhanging playable crown |
| Arch set | Existing G1–G3 anchors, distinct icon + name; require prompt independent of hue |
| Practice modules | KP01–KP07 only after B1 graybox validation; shared stone and timber kits |
| Restoration beacon | Cosmetic facade landmark; derived from actual found IDs, no geometry blocking routes |
| Trees and bushes | Existing non-solid positions, one proposed move; preserve required sightlines |

## 6. Acceptance tests and review evidence

| ID | Scenario | Required proof |
|---|---|---|
| SK-01 | Clean title and entry | Native/browser and first-time physical entry; no forced hub requirement |
| SK-02 | Three gate thresholds | Locked/unlocked for 0/1/3 valid crests, actual transition and labels, reload retains state |
| SK-03 | Roof route | Legal original `keep-roof` acquisition, no geometry/visual mismatch, return/reload |
| SK-04 | Courtyard exploration | Legal `keep-courtyard` acquisition, no duplicate or saved loss |
| SK-05 | Lookout route | Legal `keep-lookout`, repeatable keyboard/controller/touch, camera/landing visible |
| SK-06 | Practice and failure | KP01–07 approaches, safe fall/recovery, wall/corner and long-jump contract; no route obstruction |
| SK-07 | Return and restoration | Actual Meadow crest/save → return → visibly updated hub; reload same durable state; denial warning truthful |
| SK-08 | Art/profile acceptance | Same geometry visual before/after, lighting state per course, device screenshots and budget report |

**Decision before implementation:** approve exact training geometry and crest placements, validate props/camera clearance with accepted M1 movement, confirm no baseline replay obstruction. Source-derived extents are copied into `data/skykeep-blueprint.json` and CSV schedule; proposals are drafts. No legal replays were executed for these new coordinates.
