# STARSTEP — Pip Character Package v0.3

Version 0.3 defines Pip as a **fox-like woodland courier** and addresses four issues from the v0.2 review: inconsistent proportions, unresolved anatomy, missing costume details, and overly simple animation references.

**Status:** ART-01 approves the fox-like proportions and the `pip-palette.json` colors as direction. The generated turnaround is inspiration only: reject its orange tail, mismatched boots, oversized pom, and extra belt. The sculpt, single-model sheet, rigged GLB, texture atlas, and baked clips are still unauthored. The archive's line "Not yet approved: species/proportions" is historical and loses to ART-01 for that direction. Skin, clips, and the in-engine palette check remain open.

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
| Transfer budget | Detailed allocation within the existing **350 kB** hero transfer budget. |
| Skeleton | **27 proposed named transforms** with rest-position coordinates. |
| Pose studies | **56 articulated poses across 14 sequences**, with independent limb positioning. |
| Animation clips | All **18 required clips** mapped to simulation behavior. |
| Integration | Explicit contracts for contact, orientation, interruption, and fallback behavior. |

The specification preserves STARSTEP’s **axis-aligned collision box**, **body-centered model origin**, **fixed 60 Hz simulation**, and existing movement vocabulary.

## Validation and scope

- **Package validation:** Archive integrity, rig hierarchy, animation inventory, budget calculations, and embedded illustrations were checked.
- **Display validation:** The illustrated review book passed desktop, mobile portrait, and mobile landscape viewport checks.
- **Scope:** Only Pip’s character package was revised. The visual production bible and both course blueprints remain unchanged. No game code, repository files, or production assets were modified.