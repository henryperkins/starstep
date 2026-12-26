# Original 16-crest campaign plan · December 15, 2026

This historical excerpt preserves the integrated campaign decisions, physical play standards and owner reviews. The superseded implementation plan is archived in Git. Follow the [current verification guide](../../verification/README.md) for all execution and [the current command reference](../../../scripts/README.md) for tooling.

## Campaign and saves

The December 16 override allowed the complete campaign to proceed. Its [manifest](../../../src/game/content/campaign.ts) combines three objectives in Skykeep, four in each of Meadow Rise, Ring Isles and Ember Stair, and the finale in Crown. The four paths preserve a minimum win at 13 and full collection at 16. Return home after the finale, resume without forcing credits, and finish the optional objectives.

The [Save V2 reader](../../../src/game/save-v2.ts) recognizes the original identifiers, carries forward confirmed access and reconciles late writes. The original settings inputs and progress bytes are read-only. Use [synthetic records](../../../src/game/tests/runtime/save-v2.test.ts) to model first load, interruptions and concurrent writes.

## Physical testing and player studies

### P04 · Measure each integrated build on reference hardware

- Use the discrete reference desktop, lower-end integrated graphics, iPhone Safari and Android Chrome. Log actual acceleration, conditions, competing load and free space. Compare default and lowest supported profiles, then check optional High and each proposed graphics change against the same playable control.

- Record raw samples, p50/p95/p99 intervals, sustained fps, CPU submission, GPU timing where available, stalls, network, decoded memory, upload cost, triangles, draw calls and retention. Do a 30-minute soak and compare warmed counts through 20 transitions and five remounts. Test repeated load interruption and context recovery.

| Measurement | Inherited target |
| --- | --- |
| Compressed transfer at 10 Mbps and 100 ms | Startup ≤3,000,000 bytes, each uncached course ≤4,000,000. Track Keep 500,000, shared 450,000 and hero 350,000 within startup. |
| Latency | Title/hub p75 ≤3/5 s. Warm/cold transition p95 ≤2/5 s. Median checkpoint recovery <3 s. |
| Traversal | Desktop p95 ≤20 ms. Phone p95 ≤40 ms and sustained ≥30 fps. Include both Timber jumps and every selected course. |
| Stability | Stable warmed geometry, texture and program counts. No accumulating listeners, stale level objects, double audio, crashes or lost control. |

- Report each miss separately. Recheck comparable cold/warm conditions after optimization. Simplify optional detail before proposing an allocation change. Do not pool results across builds or silently omit timeouts.

### P06 · Play the whole M3 campaign

#### Secure phone setup · Also required for M3 P03–P04

[Web Locks require a secure context](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/locks). Use the same trusted HTTPS origin for same-profile upgrades because [browser storage is origin-specific](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage). A V1 save made over plain HTTP will not appear automatically on HTTPS.

- Start the [existing device harness](../../../scripts/device-harness/server.mjs) on loopback with `npm run device:serve -- --candidate <clean-checkout> --host 127.0.0.1 --port 8095`. For the authorized physical session, map one access-controlled HTTPS QA hostname with a trusted certificate to that loopback server. Keep operator reports private. Supply the reachable link, candidate SHA, build digest and expiry in the test record. Do not expose an unauthenticated collector. The harness's ordinary LAN HTTP links cannot qualify Web Locks.
- Establish migrated progress with synthetic legacy records in a disposable profile on the intended origin. Confirm Save V2 through readback and reopen.
- Exercise absent `navigator.locks`, denied lock requests and interrupted coordination in the test adapter. Require no uncoordinated write, preserved prior data, session-only progress, a clear warning and working retry after coordination returns. Test this path separately from successful HTTPS persistence. Record an unavailable secure origin as blocked for this check.

#### Full journeys

- Complete fresh campaigns through recovery, victory, credits, reload and postgame with keyboard/mouse, physical controller, iPhone Safari and Android Chrome. Include both phone orientations. Exercise migration, failed writes and optional cleanup separately. Check all 16 objectives across the recorded runs.
- Record time, deaths, retries, backtracking, misunderstandings, camera discomfort and save interruptions. Compare first victory with the 2–3 hour hypothesis and completion with 3–5 hours. Preserve shorter successful routes. Retest affected sections after fixes and repeat the integrated journey when progression changes.

## Owner decisions and authorizations

### O08 · Review each M3 area independently under ART-06

Repeat the following sequence for **Ring Isles**, **Ember Stair** and **Crown of Skykeep**. Give each its own entry, including the finale's victory and restoration work.

First review the course brief, legal graybox, human traversal and geometry changes. Freeze validated extents. Review the gameplay keyframe, material specimen, asset changes, reuse, rights and budget. Record separate authoring and integration authority.
Then review the production imports, P03–P04 evidence and complete playable area. Record each verdict and any required revisions before content lock.

- **Ring Isles** — D13–D14, four objectives and ART/RI-V01–05.
- **Ember Stair** — D13–D14, four objectives and ART/EM-V01–05.
- **Crown of Skykeep** — D15–D17, approved G4 and 16-seal delta, finale, victory, restoration and ART/FN-V01–03.

### O09 · Accept M3 and preserve the M4 handoff

- Review D11–D18, all three O08 entries, P04 and P06 on the integrated build. Require legal 13-crest victories, 16/16, migration and rollback, credits, postgame, resolved performance findings and zero outstanding P0/P1 defects. Freeze the selected world layout, objective IDs, gate graph, mechanics and required assets. Record the M3 verdict and M4 handoff.

### O10 · Record final visual acceptance separately

- Apply the [whole-game condition](../../README.md#final-visual-acceptance) only once all planned M1–M3 software and playable features for this scope are implemented. Review the actual game from a fresh save through victory, credits, reload and continued exploration. Record the final visual verdict independently of course reviews and milestone acceptance. Deployment and release remain separate.
