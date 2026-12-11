# STARSTEP Preproduction Packages (v0.3)

Unpacked M2 preproduction reference packages indexed for Stage 0 validation and Stage 1 design lock. All packages are **proposals (`proposal_not_runtime` / `proposed_not_authored`)**; none modify M1 runtime behavior or constitute M1/M2 acceptance.

Machine-readable index: [index.json](index.json).

| Package | Revision | Archive SHA-256 | Bytes | Files | Pinned Source Revision | Unpacked Directory |
|---|---:|---|---:|---:|---|---|
| Visual Production Bible | 0.3 | `49c4f8e547dec397b227fa6051bf8d18209a723dd40829abfc894ff6db984c1a` | 3,703,772 | 22 | `f402edb65b494533f80edca6b19a6d811c4b10f7` | [visual-bible-v0.3/](visual-bible-v0.3/README.md) |
| Pip Character Package | 0.3 | `4690bf8c0e58a16c4c8e505113ca763c23ff625356f647972ef772b83a35ba72` | 1,073,512 | 23 | `f402edb65b494533f80edca6b19a6d811c4b10f7` | [pip-v0.3/](pip-v0.3/README.md) |
| Skykeep & Meadow Rise Blueprints | 0.3 | `977bbdc2b5c558a948cff233a2e21d519cea6d91159a75aa54c976a3ad86d7d3` | 1,930,044 | 31 | `e50d04c6688f9ff3266243e9a24cc8b002cf8a60` *(baseline `939c03f`)* | [blueprints-v0.3/](blueprints-v0.3/README.md) |

## Integrity notes

- All 30 content files in `blueprints-v0.3/package-index.json` matched their recorded SHA-256 digests and byte lengths upon extraction (excluding `package-index.json`'s self-entry).
- All 14 visual boards in `visual-bible-v0.3/data/visual-provenance.json` matched their recorded SHA-256 digests.
- Reference copies `blueprints-v0.3/references/visual-bible-asset-order-v0.3.csv` and `visual-bible-transfer-budgets-v0.3.json` are byte-for-byte identical to `visual-bible-v0.3/data/`.
- `pip-v0.3/data/visual-provenance.json` records hashes of upstream source PNGs prior to JPEG export/cropping; generated boards are non-authoritative relative to the CSV/JSON technical contracts.

## Validation commands

- Asset-contract validator (Stage 0): `npm run asset:check` (`node scripts/asset-contract-check.mjs`)
- Combined blueprint geometry screening: `npm run course:check -- keep docs/preproduction/blueprints-v0.3/data/skykeep-blueprint.json meadow docs/preproduction/blueprints-v0.3/data/meadow-blueprint.json` (on `tooling/replay-diagnostics`)
