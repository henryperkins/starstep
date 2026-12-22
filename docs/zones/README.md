# STARSTEP · Zone production records

[Project guide](../README.md) · [M3 art direction](../preproduction/Stage7-Art-Direction.md) · [Graphics and effects](../STARSTEP-Graphics-Update.md) · [Priority 5 scope](../verification/priority-5-production.md) · [Alignment report](Priority-5-Alignment.md)

**Integrated M3 · 16 crests · 21 December 2026 UTC.** Start with a zone for its art direction, route requirements, decisions and open work. Each page separates implementation from verification and owner acceptance. Campaign qualification remains paused.

| Zone | Crests | What to look for |
| --- | ---: | --- |
| [Skykeep](Skykeep.md) | 3 | Courtyard, gates and restoration |
| [Meadow Rise](Meadow-Rise.md) | 4 | Terraces, orchard and summit |
| [Ring Isles](Ring-Isles.md) | 4 | Cloudstone, moving shuttle and landing views |
| [Ember Stair](Ember-Stair.md) | 4 | Forge, wall kicks, lava and vault |
| [Crown of Skykeep](Crown-of-Skykeep.md) | 1 | Final ascent, Sunwing and the saved return home |

## Production and review

- [Full-course production](Full-course-production.md) gives the current order, all 66 zone recommendations and the 22 shared families. [A tour of the illustrated kingdom](World-views.md) shows the matched frames and measurements.
- [Outstanding production work](Outstanding-production.md) tracks the remaining pickups, restoration captures, finish and physical review after the crest, enlarged-text and motion updates.
- [Shared assets](Shared-assets.md) and [inventory crosswalk](Inventory-crosswalk.md) trace the production inventory across all five zones.
- [Visibility, camera and gestures](Refinements.md) pairs seven changes with [ten illustrated comparisons](Illustrated-comparisons.md).
- [Course and presentation gallery](Comparisons.md) and [41 individual comparisons](Switches.md) show the [earlier treatments](Treatments.md).
- [Controls and accessibility](Interaction.md), [save recovery](Save-recovery.md), [performance](Performance.md) and [qualification](Qualification.md) separate software checks from the outstanding device and player reviews.

## Play

Use the [M3 setup instructions](../../README.md) for this branch. With Node 22 and npm 11, install the locked packages with `npm ci` and start M3 with `npm run dev:m3`.

In **Settings → Compare changes → Production**, default **All production changes → After** shows the integrated finish. Choose **Illustrated kingdom** for the world-art group, or a specific change such as **One breeze**, **Living scenery** or **Crest celebration**. Enable **Switch during play** and use **B** or tap the switch to compare the same route. The archived playable shortcuts and galleries describe their original builds.

## Versions

| Source | Evidence boundary |
| --- | --- |
| 74a1c21 / f38bd5cb | [Local illustrated edition](Records/74a1c21-f38bd5cb/Edition.json) on the work merged through 4189c24. New recordings and earlier comparisons keep their individual source and output identities. |
| [9d41e95](https://github.com/henryperkins/starstep/commit/9d41e9591d94a3c4e2b85c6b69e9ccfda22b3ed0) | [Integrated build](Records/9d41e95-cc9a37cf/Integration.json) with the texture worker. The build and focused checks passed. Startup and sustained performance still need measurement on this source. |
| [186b5d1](Records/084ea9b-e919bfa0/Source-publication.json) | Published source tree matching `084ea9b`. The five lead images and ten recent pairs come from [this comparison](Records/084ea9b-e919bfa0/Refinements.json). |
| `dd75404` | [Earlier M3 campaign](Records/dd75404-d5d4474f/Campaign.json), route and presentation pairs, and individual art switches. The original zone drafts and their earlier images remain linked as history. |

The image labels refer to the builds that produced them. A newer source commit does not refresh prior measurements or establish visual approval. M2 serves only as a historical regression reference.

## Evidence

This Git edition mirrors the five living zone records and their supporting documents. [Checks by test](Checks.md) links observations to evidence. The five lead PNGs and five original reference PNGs are preserved byte for byte. Other views use WebP previews. The [image index](Evidence/Images.json) maps each original to its repository file with both dimensions and checksums.

Historical JSON and archived draft text retain local filenames as provenance. Machine-specific home paths in the identity record are abbreviated. The downloadable game packages, browser profiles, raw run output and full-resolution archive remain local. These indexes identify local evidence by path, size and SHA-256 digest.

[Diagnostic captures](Evidence/captures.md) · [Test runs](Evidence/runs.md) · [Tools and snapshots](Evidence/sources.md)

When a zone changes, update its living record and refresh the corresponding Git pages, receipts and image references together. Keep earlier comparisons labeled with their source and output identities.
