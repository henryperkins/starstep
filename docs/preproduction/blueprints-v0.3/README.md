# STARSTEP / Skykeep & Meadow Rise — Level blueprints

**The Handcrafted Sky Kingdoms · Revision 0.3**

This revision corrects the two level packages following the preproduction audit. It is a **reviewable graybox design**, not production terrain, shipped gameplay, or acceptance of M1/M2.

The new Meadow route is a materially different proposal, not a reskin: the optional mastery course moves onto a purpose-built eastern annex with a catch apron and a longer landing deck. The former east-courtyard design disrupted the existing recorded campaign and is explicitly rejected. Skykeep's optional practice pads are raised above the nominal grounded step allowance, intending to require a jump onto them; proposed success feedback occurs only when a real long-jump landing is observed. Both keep all original crests, source geometry and gate thresholds unchanged.

## What changed

| Issue | Revision | Evidence / remaining |
|---|---|---|
| SK-01: walkable “long jump” lesson | Raise both pads to Y=.75; marked start, launch and landing; optional action-confirmed feedback | Focused crossing passes in adapted execution; practice event not implemented |
| SK-02: early unlock consequence | Keep 0/1/3 counts; explicitly surface possibility of opening Ember through hub-only crests | Product decision pending; gate graph change reserved for M3 |
| SK-03: restoration | Manifest-derived inactive/pending/confirmed-durable seals on existing facade | State contract and visual sheet; runtime projection pending |
| MR-01: trivial mastery shortcut | Shift lane outboard; first grounded `long` landing from MP03 to MP04 qualifies crest; widen terminal deck for braking | Geometry regression and isolated crossing pass adapted execution; qualifier and acquisition unimplemented |
| MR-02: checkpoint ambiguity | Rank-based, grounded/support-matched activation with safe spawn; no downgrade | Static spawn clearance checked; native policy tests pending |
| MR-03: return portal ambiguity | Exact anchor, activation conditions, fresh interact, crest priority and save-warning choices | Proposed state contract; not implemented |
| MR-04: sightlines | 13 source-camera static compositions × two aspect ratios | One known portrait framing issue; west bypass recovers target in study; human and actual renderer review pending |

## Evidence at a glance

| Metric | Result |
|---|---|
| Existing solids preserved | Skykeep 8/8; Meadow 15/15 |
| Candidate additions | Skykeep 7; Meadow 6 (four decks, annex and apron) |
| New positive-volume solid overlaps | 0 in static box-pair check; baseline overlaps not changed |
| Original campaign replay | 8/8 at original acquisition ticks, matching final snapshot, adapted execution |
| Focused crossing fixtures | Both reached intended supports on tick 19; Meadow stopped safely on MP04 |
| New crest legal replays / interactions | Not implemented or verified |
| Native candidate, real browser and device acceptance | Pending |

A source-adapted run executes fetched simulation, input, save and level logic after stripping TypeScript annotations; storage is in memory and HUD/audio are no-ops. Candidate solids were appended before the run, original replay keys and menus were unchanged, and the final eight IDs matched. No live app, npm runner, WebGL or physical devices were used. Focused fixtures begin at controlled player positions on the start deck; they are not proof of acquisition or full human traversal. See [geometry-evidence.json](data/geometry-evidence.json) for exact records.

## Review materials

| Document | Contents |
|---|---|
| [Skykeep](Skykeep-Blueprint.md) | Scaled plan, true-axis sections, optional exercises, restoration and gate communication |
| [Meadow Rise](Meadow-Rise-Blueprint.md) | Scaled plan, ascent, original red/secret routes, redesigned mastery, checkpoint and portal contracts |
| [Implementation & acceptance](Implementation-and-Acceptance.md) | Shared B1 behavior, task sequence, regression matrix, art handoff and decision gates |
| [Data schedules](data/) | JSON, CSV, interaction contract, measured adapted-run observations, static camera results |
| [References](references/) | v0.2 input specs and data, unchanged visual bible asset/budget references |

**Approval needed:** annex footprint and optional mastery qualification, raised Skykeep training pads, checkpoint rank policy, return confirmation and save semantics, expanded hub gate consequence, and restoration placement. Preserve original M1 recovery point. No GitHub Actions, no new campaign scope, no repo changes or integration. Final artwork follows graybox and hardware acceptance.
