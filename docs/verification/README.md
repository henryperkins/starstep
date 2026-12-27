# Integrated campaign verification

Use [Quick during iteration and Standard for ordinary completion](../../scripts/README.md). Identify the source revision and working changes. For measured browser evidence include the candidate and output digest, a fresh test profile or an identified disposable profile being reopened, and any failed attempts. Reuse matching technical evidence. Keep reports proportional to the task.

## Evidence identity

The sole entry is `m3-16`, stage `integrated`, treatment `illustrated`. In order, the courses are `keep`, `meadow`, `clouds`, `ember` and `crown`. Compare actual course and crest sequences, content and asset fingerprints against the [current integrated context](../../scripts/campaign-data.mjs). [Independent expectations](../../scripts/build-proof.mjs) protect the saved IDs. The campaign has all 16 unique objectives from [the definition](../../src/game/content/campaign.ts), 24 red coins and four returns. Check each illustrated course as it loads. A failed illustration or procedural actor cannot qualify a capture.

The build checks the served root's module graph, gameplay chunks, save key and [production Pip](../../qa/pip-import.json). The browser must load the correct actor, digest and V2 marker. The public stamp covers the payload excluding that stamp. The local receipt covers the whole output including the stamp. Before preview, recompute both digests. For isolated candidate evidence, verify in a real browser with the receipt, the matching stamp, and hashes of the loaded entry files. A matching subset on a remote device does not attest the entire remote filesystem.

## Progress and recovery

Use synthetic records for the four read-only inputs `starstep-save-v1`, `starstep-prefs-v1`, `starstep-prefs-v1-mix` and `starstep-graphics-v1`. Preserve the raw strings byte for byte. Only `starstep-save-v2` is the campaign progress writer. Confirmed legacy progress can carry access to Ring Isles and Ember Stair. Crown and victory still require the current campaign rules. Respect a valid V2, verify writes by reading back, and fail closed on unverifiable data. Test partial and malformed records, newer schemas, concurrent writers, interrupted write or readback, retries and repeated opens. A pending seal cannot establish durability.

For an authorized disposable recovery exercise, record a private `starstep-raw-1` snapshot with its build ID and the five raw records, including nulls for absent keys. Keep it off the game origin and out of logs and commits. Never overwrite or clear player saves. A rollback on a V2 origin must still use an integrated, V2-aware build.

## Gameplay and accessibility

Standard covers the paired smoke checks and legal simulated journeys. Select additional interactive checks below for the affected systems and use the full browser matrix for release or broad changes to persistence and gameplay.

Inspect development and production desktop and phone-sized smoke images in pairs. Check Start, movement with both cameras, pause, keyboard focus, course journal, Resume, touch rotation, a confirmed crest, the return gate and persistence after closing and reopening the browser. Verify all four legal input journeys through Crown, credits, optional collection and postgame. The early victory paths reach 13 crests. Complete the remaining three and recheck 16/16 after reload. Cover save denial, stale replies, write ambiguity, focus changes and graphics recovery.

Run the text, keyboard, zoom and accessibility checks. Inspect incomplete contrast results and listen with assistive technology on supported hardware. Use matched capture pairs from the same campaign with comparable settings, camera, renderer, motion and state. Human judgments stay separate from pixel counts.

## Physical hardware and budgets

Measure whenever relevant. No release review is needed to gather or debug these results. Require full qualification for release.

Use the [interaction plan](priority-4-m3.md) and [production criteria](priority-5-production.md). Rehearse on loopback. For Android prefer an authorized, non-replacing USB reverse mapping. For iPhone use an approved private HTTPS build and a dedicated Safari test tab. Check secure context, Web Locks, SubtleCrypto, loaded identity and Save V2. Record revision, browser, device class, orientation, input, graphics, warnings and readback. Test simultaneous movement, jump and camera, interruption, rotation, sound, controller comfort and repeat visits. Never infer these from a desktop simulation.

Preserve the inherited performance targets on discrete and integrated desktop graphics and both phone platforms.

| Measurement | Target |
| --- | --- |
| Compressed transfer at 10 Mbps and 100 ms | Startup ≤5,000,000 bytes and each uncached course ≤4,000,000. Include all opening downloads. Track shared 450,000 and hero 350,000 within startup. |
| Skykeep opening artwork | Up to **1,000,000 bytes** of unique exported artwork, including embedded images. Extra art downloads are allowed within both limits. |
| Latency | Title and hub p75 ≤3 and ≤5 seconds. Warm and cold transitions p95 ≤2 and ≤5 seconds. Median checkpoint recovery under 3 seconds. |
| Traversal | Desktop p95 ≤20 ms. Phone p95 ≤40 ms with sustained ≥30 fps. Cover both Timber jumps and every course. |
| Skykeep returns | Each pause-menu and portal return must take **under 150 ms** from the last displayed frame to the first playable rendered frame. Measure first and warmed returns separately. |
| Stability | A 30-minute soak, 20 transitions and five remounts. Check stable warmed resource counts, listener and audio ownership, interruptions and recovery. |

Henry increased the Skykeep artwork allowance from 500,000 to 1,000,000 bytes on 26 December 2026. The older Stage 7 planning split remains a historical record. Run `node scripts/skykeep/pack.mjs --check` for the current artwork total. Count each exported file by content once. Include the actual transfer cost of embedded art in the bundle, and measure the whole cold start separately with `npm run budget:measure` on the verified candidate. Henry raised the total compressed startup budget from 3 MB to **5 MB (5,000,000 bytes)** on 26 December 2026. The 1 MB artwork allowance sits inside this total. The browser check covers the bytes observed at art readiness. For the full opening, include outstanding requests and dedicated workers that the page session can miss. Count each transfer once.

Retain raw distributions, long frames, transfer, memory and GPU evidence where available, and report each miss. Tracing and mirroring can perturb timing. Passing automation cannot replace physical validation, owner acceptance or release authorization.

## Release only

Use `npm run verify:release` on a clean isolated candidate only with explicit release intent. It includes the complete browser matrix, formal comparison with the [retained proposal](m3-campaign-freeze.json), production inventory, Pip import approval and release evidence. Leave prior approval records intact. Individual `freeze:m3` and `release:art` reviews require explicit intent. Certification grants no publication or deployment permission.

The command covers automated checks only. Review the existing owner decisions, physical Android and iOS results, performance budgets and full endurance evidence on the same candidate before certification. The development-only tour and initialization report cannot qualify a production build. Keep the original reports and waivers. No additional approval file is needed.

## Earlier records

Dated reports, original preproduction materials, the zone reviews and archived captures preserve decisions for their recorded revisions. Their commands, selectors and verdicts are historical. Refer to the current guide for all work.
