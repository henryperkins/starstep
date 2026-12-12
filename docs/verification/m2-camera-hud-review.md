# M2 Stage 6 camera recheck with the real HUD

**Candidate:** `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`, the signed freeze SHA. **Status:** automated pass, and an agent eye review of all 64 captures. **The owner's confirmation was waived** when the [graybox freeze](m2-graybox-freeze.md) was signed on December 11, 2026. The waiver is not a confirmation.

## What ran

`npm run camera:m2` ran on the candidate on December 12, 2026 (UTC), with software WebGL, Playwright Chromium, and touch contexts at both blueprint sizes. It ran inside the clean `verify:m2` gate; the captures are under `m2-camera/` in that run's local artifacts ([readiness record](m2-candidate-readiness.md)).

- **Fixture pass:** 26 cases for 13 locked sightlines at 640 × 360 and 390 × 844, with **0 near-plane violations**, 0 wall-lane violations, and the MP04/MP00B landing checks and restoration lifecycle unchanged. The 26 fixture frames are byte-identical to the `eda59bf` and `453b4e4` runs.
- **Real-HUD pass:** each of the 26 scenarios was opened in the real app with the HUD, cue lane and touch controls. It was posed, captured still, then captured again after 20 frames moving forward: **52 captures**.
- **Landing captures,** added by the review remediation (`3196351`): the MP04 and MP00B landings airborne and on contact, and the Timber Trail crossing airborne and after braking, at both sizes: **12 captures**. The total is **64**.

| Measure | Result |
| --- | --- |
| Live still projection vs. locked pixel | All 26 within 0.006 px (gate: 0.5 px) |
| Locked in-frame targets visible when still | 25 of 25 |
| Locked out-of-frame target | SK-V01 at 390 × 844 (Meadow gate center) stays outside, as locked in the [sightline evidence](../preproduction/blueprints-v0.3/data/camera-sightline-evidence.json) |
| Target or disc center behind a HUD surface, touch control or cue lane | 0 of 64 captures |
| Target lost while moving | 0 of the 25 in-frame cases |
| Landing and contact disc centers on screen | 8 of 8 landing captures and 4 of 4 Timber Trail captures |

The check fails any capture whose locked target is in or out of the viewport against its expected framing. It projects points, not footprints, so landing footprints rest on the eye review below.

## Eye review of all 64 captures

An agent read all 64 captures on December 11, 2026 (local time), from the `453b4e4` gate run of 16:39 UTC. The Stage 6 source is the same at the signed SHA: the merge to `61adf95` changes no game, route or check file. HUD captures are not byte-reproducible between runs, because animation and walk timing differ, so four portrait captures from the signed SHA's own run were read again: MR-V04 moving, MP04 airborne, Timber Trail airborne, and MP00B on contact. They agree with these notes. This review replaces the earlier one, which covered 52 frames on `eda59bf`.

No capture hides a mandatory landing behind the HUD, the stick, or the action buttons. No gap reads as continuous ground, and no tree, pine, or hedge-side prop reads as the landing. Each sightline row covers the still and the 20-frame walk at 640 × 360 and 390 × 844.

| Shot | Verdict | What the frames show |
| --- | --- | --- |
| GEOM/SK-V01 | Pass, with note | At 640 × 360 the three gate arches are clear of the course card, the stick, and the buttons. At 390 × 844 the Meadow gate stays outside the frame, as locked, and the Isles arch is the only gate in view. The moving frames show the ground arrow at Pip's feet, pointing left. The arrival lesson fills the cue lane, so the west text cue does not appear in these frames. Not confirmed on a device. |
| GEOM/SK-V01B | Pass | The Meadow arch and its plaque stay readable at both sizes. In portrait the Isles plaque is also in view. The fountain and the right-hand buttons sit off the gate. |
| GEOM/SK-V02 | Pass, with note | The crate stair reads at both sizes: the crate Pip stands on, the next rim, and the higher crate. In landscape Pip's body covers the middle of the next top. In portrait the lesson line crosses the front of the crate he is already on, below his feet. |
| GEOM/SK-V03 | Pass, with note | The roof lip and the crest on its post are open at both sizes, with the crate as the step in front. Feet stay above the stick and Jump. In the moving frames Pip is in the air toward the ledge, and a landing disc on the slab is hard to pick out. The ledge itself stays clear. |
| GEOM/SK-V04 | Pass, with note | The grass lane between the two walls stays open at both sizes, and the stick and buttons sit off it. In the portrait moving frame the yellow ground marker lies under the stick and the action buttons; Pip has already passed it. That frame also shows the west text cue carried from an earlier scenario. |
| GEOM/SK-V05 | Pass | The KP05 pad mark and the near deck with its launch stripes stay clear of the tree at both sizes. The tree stands on the grass to the right. The long-jump lesson sits on the near deck, below Pip's feet. |
| GEOM/MR-V01 | Pass, with note | The first terrace reads as separate grass tops and dirt faces. A yellow post and ring stand on the path ahead. In the moving frames Pip has walked into them, and the ring sits around his head. His feet stay on the grass, above the stick and Jump. The reds tracker reads `0/8`. |
| GEOM/MR-V02 | Pass, with note | The terrace steps stay separate, and the HUD leaves the next top clear. These poses stay on the ground, so no airborne disc appears here; the MP04 and MP00B rows cover it. At 640 × 360 a coin and a critter sit under the stick at the lower left, beside Pip and not ahead of him. Not confirmed on a device. |
| GEOM/MR-V03 | Pass, with note | The timber decks and red coins keep their depth, and the landing ahead stays clear of the HUD. In portrait the long-jump lesson covers part of the near deck edge. In the 640 × 360 moving frame a critter beside the near deck is partly behind the end of the cue lane and the Jump button. Not confirmed on a device. |
| GEOM/MR-V04 | Pass, with note | The M06 shelf is a tan top, clear of the stick, Jump, and the cue lane, with the crest above it. The pine beside the path does not read as a platform. Hedge foliage is outside this locked frame, so this pose does not show foliage against the shelf. |
| GEOM/MR-V05 | Pass, with note | The portal rings and the gem are visible at both sizes. The locked still is outside the prompt radius, so `G · Return to Skykeep` and the `Enter` button appear only in the moving frames, clear of the portal. In the portrait moving frame the orange ring is clipped at the left edge. |
| GEOM/MR-V06 | Pass, with note | The launch stripes, the open gap, the marked landing deck, and the tan deck with the crest beyond it are visible at both sizes. The lower grass reads as the miss catch: broad in landscape, and beside the decks in portrait. In the still frames the Timber Trail lesson covers the near deck, below Pip's feet. |
| GEOM/MR-V07 | Pass, with note | The summit terrace is ahead of Pip and its edge stays clear of the HUD. `Checkpoint reached` sits on the grass below his feet. A coin floats at the posed position and covers Pip's body in the still frames, because the pose placed him inside it. Portrait crops the distant portal gem. |
| MP04 landing | Pass | In the air, the landing disc is visible on the deck below Pip at both sizes, clear of the stick and the buttons. On contact the ring sits at his feet on the deck. |
| MP00B landing | Pass, with note | On contact Pip stands on the lower grass with the ring at his feet. In the air, the disc cannot be picked out by eye at either size; the automated check places its center on screen and clear of the HUD. At 390 × 844 the contact frame shows the camera pulled in close: Pip fills the lower half of the frame, and the ring lies partly under the stick and the action buttons. Not confirmed on a device. |
| Timber Trail crossing | Pass, with note | In the air, the launch lesson is hidden (`b28c3ae`) and the landing ring is visible on the marked deck at both sizes. After braking, `Timber Trail qualified` shows, the count reads `2/11`, and Pip stands on the marked deck. In the portrait airborne frame the catch grass shows only through the gap at the bottom of the frame, where the stick and Jump cover part of it. Not confirmed on a device. |

## Limits and open items

- **The owner's confirmation was waived, not given.** The agent read all 64 captures. That reading is the only eye review behind the signed freeze.
- **Not confirmed on a device:** the portrait arrival arrow in SK-V01, the critters and markers that sit under touch controls at the frame corners (SK-V04, MR-V02, MR-V03), the close camera at the MP00B catch in portrait, and the Timber Trail catch grass in portrait. None was judged a P0 or P1 from these frames.
- The checker moves Pip with the keyboard inside touch contexts, so several frames show keyboard wording, such as `Move with WASD…`, `Space`, or `G ·`. Touch wording is covered by the `ui:m2` layout scenarios.
- Cue-lane text carries between posed scenarios, because posing does not reset lessons. These are camera fixtures, not routes or human evidence.
- Software WebGL only. No physical-device framing evidence exists for Stage 6.
