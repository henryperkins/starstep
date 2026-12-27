# STARSTEP project instructions

Use the [current verification guide](docs/verification/README.md) and [command reference](scripts/README.md). This checkout contains one playable campaign, integrated M3. Keep the five courses, all 16 crest identities, illustrated scenery, production Pip and Save V2 together across every target. A course-specific inspection must explicitly select a diagnostic inside that game.

## Visual work

Use the [STARSTEP Art Production Contract v0.5](docs/preproduction/STARSTEP-Art-Production-Contract-v0.5.md) and [starstep-art](.agents/skills/starstep-art/SKILL.md) for Build 3 and later work. Henry selects major directions and asset families. Implement routine changes within a chosen direction without a new vote. Keep the production Pip and Toon A foundation. Verify play at chase distance with the real HUD. Correct hard failures before acceptance, profile and record performance exceptions, and continue technical work while resolving misses.

## Development checks

- Use `npm run qa:quick` during iteration. Use `npm run qa:standard` once when completing a normal feature. `verify:game` and `verify:m3` select Standard. Reuse matching checks after a localized fix and add tests covering affected systems. Escalate for changes to saves, progression, rendering or input.
- Inspect the relevant diff and results. Reuse installed locked dependencies, tool discovery, compatible verified outputs and screenshots. Skip repeated host audits, hardware discovery and separate migration, replay, build or smoke runs already covered. Briefly record technical outcomes and gaps. A small change needs no additional report. For endurance setup only, use `soak:desktop -- --candidate . --init-only` on an isolated candidate.
- Use the STARSTEP harness on Windows when needed. Tooling preflight is for setup or troubleshooting. Candidate checks and physical testing belong to tasks needing that evidence. Keep fresh storage, browser restart and cold-load scenarios independent.
- Only an explicit release request or authorized release workflow calls `npm run verify:release`. Reserve formal campaign comparison, owner ratification, inventory approval, production artwork and character certification for that process or a specifically requested review. Preserve approved references. Never block ordinary work on a review or report a release decision from technical checks. Publication and deployment require successful certification and separate explicit authorization.

For browser or device evidence, identify the working tree, actual loaded campaign, asset readiness, hero digest, save format and built output. Use a disposable profile. Never run archived game versions, old builds, old test programs or cross-version comparisons. Only synthetic earlier save records belong in compatibility tests. Never seed, clear, repair or restore personal browser storage.

Preserve other checkouts, local changes, recovery materials and approved input hashes. Historical plans, signed preproduction records and dated screenshots document earlier decisions. They cannot override current commands, change a release requirement or establish current acceptance. Keep failed checks and hardware gaps explicit. Publishing, merging and deployment require separate authorization.
