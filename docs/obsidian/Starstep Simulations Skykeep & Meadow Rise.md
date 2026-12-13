# STARSTEP — Skykeep & Meadow Rise Blueprints v0.3

> **Historical v0.3 study.** The measurements and pending items below describe the blueprint review. Use the [signed Stage 6 geometry](../verification/m2-graybox-freeze.md) for supports and camera comparisons and the [art guide](../preproduction/Stage7-Art-Direction.md) for the current composition.

Both blueprints now include dimensioned geometry, preliminary movement simulations, landing and braking measurements, and camera sightline studies.

**Study result.** Both proposed long jumps reached their intended landing supports in the source-adapted simulation. On Meadow Rise’s revised landing deck, Pip could brake to a complete stop without falling off.

## Review materials

| Deliverable | Contents |
| --- | --- |
| Illustrated blueprint review book | Dimensioned plans, elevation sections, gameplay specifications, and acceptance criteria |
| Editable source package | 31 files, including nine illustrated boards, coordinate schedules, interaction contracts, and verification evidence |

## 1. Skykeep — Hub and training grounds

**Arrival sightline:** From spawn, the Meadow gate center falls outside the default portrait camera view. The blueprint proposes a directional marker and a west-side approach around the fountain. In the static camera study, the gate comes into view along that approach without changing the spawn or camera parameters.

| Area | Blueprint revision |
| --- | --- |
| Long-jump lesson | Raised practice platforms and explicit movement qualification rules |
| Lookout | Dimensioned three-stage practice ascent |
| Wall jumping | Optional training area with parallel walls |
| Restoration | Manifest-driven crest indicators for inactive, pending, and durably saved states |
| Progression | Original **0 / 1 / 3** gate thresholds preserved |

**Production drawings:** Dimensioned overhead plan, true-axis elevation sections, long-jump training specification, restoration state designs, camera sightline studies, and complete implementation specification.

## 2. Meadow Rise — Timber Trail mastery route

**Proposed layout:** Move the optional Timber Trail into an eastern annex. Four placements inside the existing eastern courtyard were rejected because they disrupted the original campaign replay. The annex preserves the original hedge and red-coin routes.

| Area | Blueprint revision |
| --- | --- |
| Mastery jump | Explicit long-jump qualification and a five-unit-long terminal landing deck for braking |
| Checkpoints | Ranked checkpoint activation |
| Return portal | Defined interaction rules |
| Recovery | Save-failure handling and safe recovery areas |

**Production drawings:** Dimensioned overhead plan, true-axis elevation sections, mastery jump and braking study, camera sightline studies, and complete implementation specification. Use the drawings and coordinate schedules for exact dimensions; the simplified layout is for orientation.

## 3. Preliminary verification

| Check | Result | Scope |
| --- | ---: | --- |
| Original collision solids preserved | 23 / 23 | Skykeep and Meadow Rise combined |
| Original crest replay | 8 / 8 | All eight crests acquired on their original ticks |
| New positive-volume solid overlaps | 0 | Static geometry check |
| Camera compositions studied | 26 | 13 scenarios across two aspect ratios |

> [!important] Verification boundary
> The movement results come from a source-adapted simulation, not a native graybox. The new objectives, checkpoint policies, and return interactions have not been implemented or tested natively.

## 4. Status at the v0.3 review

| Deliverable or gate | Revision or status |
| --- | --- |
| Visual production bible | v0.3 · Unchanged in this revision |
| Pip character package | v0.3 · Unchanged in this revision |
| Skykeep blueprint | v0.3 · Revised |
| Meadow Rise blueprint | v0.3 · Revised |
| Native graybox validation | Pending |
| Production asset integration | Blocked pending M1 acceptance |

**Remaining design decisions:** Review the proposed Meadow annex, mastery qualification rules, and checkpoint ranking. The preserved gate thresholds also have a progression consequence: **collecting three hub crests can unlock Ember before Meadow.**

No repository files, production assets, or existing gameplay were modified.
