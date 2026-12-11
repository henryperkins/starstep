# M2 Stage 6 camera recheck with the real HUD

**Candidate:** `eda59bf0fb8b2b41f54caaf6cf87fdb9a8c5d1ed`. **Status:** automated pass, and an agent eye review of all 52 frames. **Owner confirmation is still pending.** This record does not sign off the freeze.

## What ran

`npm run camera:m2` ran on the candidate on December 11, 2026, with software WebGL, Playwright Chromium, and touch contexts at both blueprint sizes. It ran inside the clean `verify:m2` gate; the captures are under `m2-camera/` in that run's local artifacts ([readiness record](m2-candidate-readiness.md)). A standalone run on the same SHA produced the same figures.

- **Fixture pass:** 26 cases for 13 locked sightlines at 640 × 360 and 390 × 844, with **0 near-plane violations**, 0 wall-lane violations, and the MP04/MP00B landing checks and restoration lifecycle unchanged.
- **Real-HUD pass:** each of the 26 scenarios was opened in the real app with the HUD, cue lane and touch controls. It was posed, captured still, then captured again after 20 frames moving forward: **52 captures**.

| Measure | Result |
| --- | --- |
| Live still projection vs. locked pixel | All 26 within 0.006 px (gate: 0.5 px) |
| Locked in-frame targets visible when still | 25 of 25 |
| Locked out-of-frame target | SK-V01 at 390 × 844 (Meadow gate center) stays outside, as locked in the [sightline evidence](../preproduction/blueprints-v0.3/data/camera-sightline-evidence.json) |
| Target behind a HUD surface, touch control or cue lane | 0 of 52 captures |
| Target lost while moving | 0 of the 25 in-frame cases |

The first run on this candidate failed only because the checker treated every target as mandatory. It now follows the locked disposition. The camera and geometry were not changed.

## Eye review of all 52 frames

Reviewed on December 11, 2026, from `artifacts/game-qa/m2-camera-eda59bf/`. Each row covers the still and the 20-frame walk at 640 × 360 and 390 × 844. No frame hides a mandatory landing behind the HUD, the stick, or Jump. No gap reads as continuous ground, and no tree, pine, or hedge-side prop reads as the landing.

| Shot | Verdict | What the frames show |
| --- | --- | --- |
| GEOM/SK-V01 | Pass, with note | At 640 × 360 the Meadow arch is clear of the card, the stick, and Jump. At 390 × 844 the Meadow gate stays outside the frame, as locked. In that portrait still the ground arrow sits under Pip, so the Isles arch is the only gate in view. The moving frame shows the arrow at the feet, pointing left toward the open grass beside the fountain. The west text cue stays queued behind the arrival lesson. Confirm that arrow on a device. |
| GEOM/SK-V01B | Pass | The Meadow arch and its plaque stay readable at both sizes. The fountain and the right-hand buttons sit off the gate. |
| GEOM/SK-V02 | Pass, with note | The crate stair reads at both sizes: the top Pip stands on, the next rim, and the higher crate. Pip's body covers the middle of the next top. In portrait the carried Meadow Rise line crosses the front of the crate he is already on, below his feet. |
| GEOM/SK-V03 | Pass, with note | The roof lip is open, with grass under the overhang and the crate as the step in front. Feet stay above the stick and Jump. In the landscape moving frame Pip is in the air toward the ledge, and a landing disc on the slab is not distinguishable. The ledge itself stays clear. |
| GEOM/SK-V04 | Pass, with note | The grass floor between the two walls stays open at both sizes. The stick and Jump sit off the lane. The lesson says `Space` because this harness drives the touch context with the keyboard. |
| GEOM/SK-V05 | Pass | The KP05 pad, its yellow mark, and the near pad stay clear of the tree at both sizes. The tree stands on the grass to the right. The long-jump lesson stays on the near deck. |
| GEOM/MR-V01 | Pass, with note | The first terrace reads as separate grass tops and dirt faces. A small yellow post and ring sit on the path ahead. In the portrait moving frame that post overlaps Pip's body. His feet stay on the grass, above the stick and Jump. |
| GEOM/MR-V02 | Pass, with note | The terrace steps stay separate, and the HUD leaves the next top clear. These poses stay on the ground through the 20-frame walk, so the airborne landing disc is absent here. The dark squares on the terrace are shade. An earlier note called the contact shadow under Pip a landing disc. The airborne disc check remains the MP04 and MP00B fixture, which passed. |
| GEOM/MR-V03 | Pass, with note | The timber decks and red coins keep their depth, and the ahead landing stays clear of the HUD. In the portrait moving frame the long-jump line covers part of the near deck edge. |
| GEOM/MR-V04 | Pass, with note | The M06 shelf is a tan top, clear of the stick, Jump, and the cue. The pine beside the path does not read as a platform. Hedge foliage is outside this locked frame, so this pose does not show foliage against the shelf. |
| GEOM/MR-V05 | Pass, with note | The portal, its rings, and the gem are visible at both sizes. The locked still is outside the prompt radius, so `G · Return to Skykeep` and `Enter` appear only in the moving frames, clear of the portal. In the portrait moving frame the orange ring is clipped at the left edge. |
| GEOM/MR-V06 | Pass, with note | The launch lip, the open gap, the striped landing, and the deck beyond it are visible at both sizes. The lower grass reads as the miss catch: broad in landscape, and beside the decks in portrait. The Timber Trail lesson covers only the near deck, below Pip's feet. |
| GEOM/MR-V07 | Pass, with note | The summit terrace is ahead of Pip and its edge stays clear of the HUD. `Checkpoint reached` sits on the grass below his feet. Portrait crops the distant portal gem. The terrace and the checkpoint line remain. |

## Limits and open items

- **Owner confirmation is still required.** The agent has now looked at all 52 frames. That look does not sign the freeze. The owner confirms these notes with the [human graybox matrix](m2-graybox-matrix.md) and the verify summary.
- The checker moves Pip with the keyboard inside touch contexts, so several frames show keyboard wording, such as `Move with WASD…`, `Space`, or `G ·`. Touch wording is covered by the `ui:m2` layout scenarios.
- Cue-lane text carries between posed scenarios, because posing does not reset lessons. These are camera fixtures, not routes or human evidence.
- Software WebGL only. Physical-device framing belongs to the human graybox matrix.
