# M2 Stage 6 camera recheck with the real HUD

**Candidate:** `eda59bf0fb8b2b41f54caaf6cf87fdb9a8c5d1ed`. **Status:** automated pass and agent pre-review complete; **owner review pending**. This record does not sign off the freeze.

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

## Named captures (agent pre-review)

| Shot | Verdict | Notes |
| --- | --- | --- |
| GEOM/SK-V01 | Pass, with note | Meadow and Isles gates are clear of the HUD at 640 × 360. In portrait the Meadow gate is outside the frame, as locked. The text cue `Meadow Rise · follow the path left of the fountain.` is queued behind the 2 s arrival lesson, so it is not in these stills. The direction marker is not distinguishable at graybox scale; confirm it on a device. |
| GEOM/SK-V01B | Pass | The Meadow gate is visible and unobstructed at both sizes. The two-line arrival lesson at 640 × 360 sits between the stick and `Jump` without overlap. |
| GEOM/SK-V05 | Pass | The KP05 tree stands clear of the marked landing at both sizes. The long-jump lesson sits below the decks. |
| GEOM/MR-V02 | Pass | The landing disc under Pip is readable. The terrace edges and the next terrace are unobstructed. |
| GEOM/MR-V05 | Pass, with note | The still shows the enabled portal, with halo rings and a gem. The locked pose is about 3.5 units from the portal anchor, outside its 1.85 radius, so the prompt appears only in the moving frame: `G · Return to Skykeep`, plus the `Enter` touch button, with no overlap. |
| GEOM/MR-V06 | Pass | The launch stripe, the deck separation, the first landing deck, the marked deck and the lower missed-jump catch are all visible. In portrait, the two-line Timber Trail lesson covers only the near launch deck, below Pip's feet. |

No misleading support silhouette was seen in these frames.

## Limits and open items

- **Owner review required.** The agent reviewed the 12 named still frames and the MR-V05 moving frame by eye. All 52 frames were checked by metrics. The remaining 39 frames still need the owner's eye review.
- The checker moves Pip with the keyboard inside touch contexts, so frames after the first moving capture show keyboard wording, such as `Move with WASD…` or `G ·`. Touch wording is covered by the `ui:m2` layout scenarios.
- Cue-lane text is carried over between posed scenarios, because posing does not reset lessons. These are camera fixtures, not routes or human evidence.
- Software WebGL only. Physical-device framing belongs to the [human graybox matrix](m2-graybox-matrix.md).
