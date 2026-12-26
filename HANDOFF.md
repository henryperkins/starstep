# STARSTEP development handoff

Integrated M3 is the only playable, buildable and testable game. The same entry serves local play, previews, CI and hosted builds. The five areas use production Pip, illustrated environments and Save V2. Continue work from the intended working tree, including any uncommitted changes. Keep parallel Skykeep work on its existing branch.

1. Check the [current commands](scripts/README.md) and [proof requirements](docs/verification/README.md). Use the STARSTEP preflight skill on Windows. A tools-only report cannot verify runtime identity.
2. Run `npm run verify:game` for source, replay, build and browser smoke. Use an isolated copy for hardware measurements, save recovery, comparison screenshots and the full Chrome matrix. Check all four title images and the actual gameplay frames.
3. Follow the [production priorities](docs/verification/priority-5-production.md). Preserve geometry, camera modes, controls, accessibility, earned crests, settings, legacy access, restoration, letters, credits and postgame. Recheck the gate and return flow, first crest, Course Journal, all supported save failures and the full journey.
4. Keep the approved files and campaign proposal intact. The stored proposal still identifies a study actor. Review the production import and changed implementation bindings before approving any new freeze. Passing rendering or a matching hero digest does not grant that approval.
5. Recheck physical devices on the exact verified build. Keep human material, controller, listening and sustained performance observations separate from automated browser results. No publication is implied.

Earlier handoffs and dated project notes are historical. Git retains removed material.
