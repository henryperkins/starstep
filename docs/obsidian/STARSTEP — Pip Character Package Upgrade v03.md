# STARSTEP — Pip Character Package v0.3

Version 0.3 defines Pip as a **fox-like woodland courier** and addresses four issues from the v0.2 review: inconsistent proportions, unresolved anatomy, missing costume details, and overly simple animation references.

**Current reference.** On December 12 the owner accepted the [static model and sheets 1–2](../preproduction/specimens/pip-craft/README.md#accepted-reference-files) for ART-01, including four expression studies. Page 3 shows framing. Use the [canonical palette](../preproduction/pip-v0.3/data/pip-palette.json), a small ochre pom, one clasp, matching dark boots and teal, cream, teal, ochre tail bands from the pelvis. Disregard the illustrated turnaround’s costume changes.

The package summary below describes v0.3. Its species and proportions are settled. Production sculpt, rig, weights, 18 usable clips and rendered colors still require [in-game review](../preproduction/stage7/owner-decisions.md#playable-art-acceptance) and import checks.

## Package contents

| Deliverable | Contents |
| --- | --- |
| Illustrated character package | 10 chapters, 12 illustrated reference boards, and technical production specifications |
| Editable source package | 23 files, including artwork, editable SVGs, Markdown, rig targets, pose data, and animation contracts |

## Design revisions since v0.2

| Area | Revision |
| --- | --- |
| Character identity | Defined Pip’s fox-like features and woodland courier design. |
| Turnaround | Added detailed 3D-style front, profile, rear, and three-quarter views. |
| Proportions | Added a dimensioned model-space reference with a collision overlay. |
| Costume | Specified garment construction, materials, fastenings, and canonical colors. |
| Expressions | Defined seven facial-expression directions. |
| Readability | Added silhouette studies at gameplay scale and contrast studies against environmental backgrounds. |

> [!important] Reference precedence
> The generated artwork varies in its depiction of Pip’s tail color and footwear. Use the **canonical material and dimension specifications** wherever the illustrations disagree. Concept art does not override the technical contracts.

## Technical production specifications

| Area | Target or contract |
| --- | --- |
| Visual height | Proposed height of **1.38 u**; the existing collision body is unchanged. |
| Primary mesh | Target of **8,000 triangles**, with a **12,000-triangle ceiling**. |
| Size limits | Check the **350,000-byte raw GLB** ceiling and **350 kB network transfer** allocation separately. |
| Skeleton | **27 named transforms** comprising a fixed unweighted root and 26 deform targets. |
| Pose studies | **56 articulated poses across 14 sequences**, with independent limb positioning. |
| Animation clips | All [18 required clips](../preproduction/pip-v0.3/data/pip-animation-contract.csv) follow simulation state without root motion. |
| Integration | Explicit contracts for contact, orientation, interruption, and fallback behavior. |

The specification preserves STARSTEP’s **axis-aligned collision box**, **body-centered model origin**, **fixed 60 Hz simulation**, and existing movement vocabulary.

## Validation and scope

- **Package validation:** Archive integrity, rig hierarchy, animation inventory, budget calculations, and embedded illustrations were checked.
- **Display validation:** The illustrated review book passed desktop, mobile portrait, and mobile landscape viewport checks.
- **Scope:** Only Pip’s character package was revised. The visual production bible and both course blueprints remain unchanged. No game code, repository files, or production assets were modified.
