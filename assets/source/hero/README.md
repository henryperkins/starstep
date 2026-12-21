# Pip · source and use

This is original STARSTEP character work prepared with Codex for the owner’s local M3 production request on 20 December 2026. Credit the STARSTEP project. The scope of use recorded here is creation, modification, local gameplay and review within this project. No public license, distribution clearance, visual acceptance or transfer of rights is recorded.

The project supplied the [fox courier study](../../../docs/preproduction/specimens/pip-craft/README.md), [palette, target skeleton and action order](../../../docs/preproduction/pip-v0.3/data/) and the author disposition for `hero.pip` on December 12. The owner opened production on December 20. The original files remain available for comparison. No third-party character, downloaded model, stock texture, motion capture, generated concept image or reference-board pixels are embedded in the GLB.

- [Sculpt](sculpt.mjs) and [atlas](atlas.mjs) derive from the project’s editable `pip-craft/sculpt.mjs` and `pip-craft/atlas.mjs`. The revised rings, paint functions, knit, fur, coat, expression islands, clasp and sole details generate the geometry, UVs and texture.
- [Skin](skin.mjs) defines the production weight regions, inverse binds and four expression targets. [Animation](animation.mjs) contains the poses and curves. These are project-authored data. [Exporter](export.mjs) converts them to standard glTF 2.0. The output contains the model and its own art data. Three.js and jpeg-js run as tools. Their code is not packed into the GLB.
- [Runtime](../../../src/game/art/courier.ts) uses the integrated M3 actor and support state. The loader checks the selected file and owns both meshes, atlas and skeleton. Title and comparison choices live in the current visit. The original game remains the authority for movement, camera, contact, accessibility, rewards and saves.

## Reproduce

With the repository dependencies and the separate locked packages in `scripts/stage7-assets` installed, run `node assets/source/hero/export.mjs --check` from the project root. Omitting `--check` re-exports the runtime file. Refresh the linked digest and repeat the cold browser measurement after any change. Run `node scripts/asset-contract-check.mjs --production --manifest qa/pip-import.json` and `npm run test:game`.

The planning split remains 100,000 / 140,000 / 85,000 / 25,000 bytes for geometry with container, image, animation and reserve. This export uses 272,034 / 65,142 / 11,032 bytes, including alignment. Geometry and container exceed their planning share by 172,034 bytes. The full file and measured cold transfer each remain under 350,000 bytes. The [import receipt](../../../qa/pip-import.json) identifies the exact files. Its approval field records the prior **order to author**, separate from physical and visual qualification.
