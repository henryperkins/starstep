# STARSTEP development handoff

Integrated M3 is the only playable, buildable and testable game. The same entry serves local play, previews, CI and hosted builds. The five areas use production Pip, illustrated environments and Save V2. Continue work from the intended working tree, including any uncommitted changes. Keep parallel Skykeep work on its existing branch.

1. Use `npm run qa:quick` while iterating and `npm run qa:standard` for feature completion. See [commands](scripts/README.md) and [evidence](docs/verification/README.md). Reuse successful work on matching inputs. Investigate the failing check first.
2. Keep focused checks for affected gameplay, camera, accessibility, progression, graphics and saves. Inspect the paired smoke captures once. Use the Windows tooling preflight only for setup and troubleshooting.
3. Use a clean isolated candidate for the complete Chrome matrix, paired visual measurements, recovery drills or device and performance work. Preserve distinct browser restart, fresh storage and cold-load scenarios.
4. Formal campaign comparison, artistic approval, owner decisions and device sign-off belong to explicit release certification. Keep all approval records intact. A technical result cannot authorize publication.

Earlier handoffs and dated project notes are historical. Git retains removed material.
