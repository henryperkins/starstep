# D17 · Full local campaign

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

20 December 2026 UTC · `handoff/m3-ember` · working tree based on
`7130959aff5cce6d3caff2212d0718426533bfb0` with the local
[D15 Crown and D16 ending](m3-skykeep-delta.md). The
[campaign plan](../superpowers/plans/2026-12-15-integrated-campaign-history.md#campaign-and-saves)
defines the milestone. The implementation is local. Campaign proof, content lock
and release decisions remain open.

## Entry and save ownership

| Selection | Entry | Persistence |
| --- | --- | --- |
| Plain `npm run dev`, workspace startup or `npm run dev:m3` | Integrated illustrated M3, 5 areas and 16 crests | Save V2 |
| `npm run dev:m2` | Signed four-area M2 with 11 crests on loopback port 8082 | V1 on an isolated origin |
| `npm run dev:ember` | Illustrated four-area Ember with 15 crests on loopback port 8083 | Save V2 on an isolated origin |
| Paired review stage and treatment | Selected Ring, Ember or Crown study | Save V2 with the study's visible objectives |
| Ordinary unflagged local build | M2 | V1 |
| Named M3 build and publishing | Illustrated Ember pin | Save V2 |

[Entry selection](../../scripts/game-entry.mjs) rejects unknown and conflicting
selections, incomplete study flags and integrated build overrides. The
[release pin](../../scripts/game-build.mjs) is unchanged. Keep legacy clients
on a different origin from active V2 saves. See the [rollback notes](m2-rollback-procedure.md#m3-save-v2-addendum-december-16-2026).

[Integrated boot](../../src/game/review-boot.ts) creates fresh levels from the
illustrated bindings, checks the objectives, gates, returns and asset declarations,
then awaits the existing V2 adapter before constructing Game. A failed startup
uses the recovery screen. Stale mounts release their campaign subscription.
The full context uses the existing `m3-16-proposal-2026-12-16` revision.
It adds no new save version, keys or migration flags. The observed local hero
was the study Pip model, `craft`.

## Play and progression

| From Skykeep | Threshold | Required route crests |
| --- | ---: | --- |
| Meadow Rise, left arch | 0 | None |
| Ring Isles, middle arch | 3 | Top of the Rise |
| Ember Stair, right arch | 6 | Last Isle |
| Crown of Skykeep, east tower | 12 | Top of the Rise, Last Isle and The Vault |

A required crest also counts toward the threshold. Only Ring and Ember honor
validated legacy access. The finale cannot open its own gate. The simulation
shares decisions across prompts, interactions, tablets, reward cards and the
Journal. The snapshot tracks the identities of both earned and confirmed crests,
so exchanging two IDs at equal totals or confirming a write updates the display.

Pending awards can open gates during a session. Only a confirmed finale restores
the beacon. A 13-crest victory leaves three objectives to discover. The Journal
opens on **Left to find** after a win with unfinished objectives. Selecting a route
on Crown's checklist goes to its course hints. The HUD and pause menu identify
pending saves. The existing credits and separate full-collection acknowledgement
remain available.

## Art

[The Blender recipe](../../scripts/skykeep/journal.py) renders five miniatures
in one 1600 × 320 transparent [WebP atlas](../../src/game/art/assets/course-journal.webp).
Blender 5.3.1 produced the 78,716-byte atlas with Cycles in a separate background
session. The gatehouse, two flowers, cloud ring, flame steps and Sunwing tower
follow the campaign order. The miniature sweeps the feathers up around a larger
dial. The D15 and D16 world models and course geometry are unchanged by this art.
The editable scene is `artifacts/game-qa/campaign/Course Journal.blend`.
The [inventory](../preproduction/m3/asset-inventory.json) records its runtime file
and digest.

## Focused evidence

- **Static campaign check passed.** The new `--campaign m3` mode reported five
  reachable areas, 16 crests, 24 reds, four returns, minimum victory 13, maximum
  collection 16 and no findings. Fourteen course and shared files were inspected
  for presence, format and hashes. The report is
  `artifacts/game-qa/campaign/d17-catalog.json`. These checks cover static
  clearances and prerequisites. They cannot establish full movement or rendering.
- **Nine new interface cases passed.** Node 24.15.0 ran seven new cases in
  [campaign.test.ts](../../src/game/tests/interface/campaign.test.ts), then
  only the two newly added carryover cases. Local logs are
  `artifacts/game-qa/campaign/d17-interface.txt` and `d17-carryover.txt`.
  Cases included a refused G4 interaction, a same-total Vault exchange, the
  sign's drawing calls, HUD, Journal, one successful entry, legacy access,
  denied storage, retry, reopen, restored Continue and the remaining goals.
  An in-memory Ember record with 15 crests, settings and confirmed legacy
  grants opened Crown with zero writes. Its V1 and V2 bytes remained equal.
- **Focused visual checks passed.** An isolated local Chrome profile opened
  the unflagged game. The canvas reported `integrated`, illustrated art, all
  five course IDs and 16 objective IDs. With a disposable 12-crest fixture
  missing The Vault, the east tower tablet and HUD named The Vault. A different
  12-crest record with all required routes showed Open. Activating Enter loaded
  the illustrated Ascent with 12 confirmed crests. The developer position control
  placed Pip at the gate for both views. This does not establish the approach
  from spawn. The Journal kept its map in place while opening the Vault hint
  from Crown. A 13-crest fixture listed the three missing mastery objectives.
  Portrait was emulated at 390 × 844. At 844 × 390 the last hint was reachable
  by scrolling with the keyboard.
- **Source diagnostics.** The selected game, UI and test files and entry helper
  had no remaining file-level TypeScript diagnostics. The eight selected
  JavaScript files parsed. Including `vite.config.ts` separately, outside the
  project's `src` and `server` include list, reported two unused suppression
  directives and a Nitro public asset type requiring `maxAge`. Those unrelated
  lines were left intact. No project-wide typecheck was run.

Local captures are in `screenshots/d17-campaign/`. The comparison pair is
`11-g4-needs-vault.png` and `12-g4-open.png`. Other useful frames are
`05-missing-vault.png`, `06-find-vault.png`, `09-postgame.png` and
`13-integrated-ascent.png`.

## D18 handoff

The [authored route](../../src/game/m3-routes.ts) includes the earlier trips
and a bounded input sequence for the east tower, moving decks, shaft and summit
portal. Its timing depends on platform phase. The
[mounted driver](../../src/game/campaign-tour.ts) is restricted to the explicit
development diagnostics on the disposable loopback soak origin. It uses the
mounted simulation, menu actions and real V2 queue. The [runner](../../scripts/desktop-soak/run.mjs)
expects verified writes, a reload with the same complete record, matching heroes
and illustrations, two warm tours per renderer, and camera-matched samples.
It records accelerated Crown traversal separately from transition timing.

**Unexecuted.** The provisional route, soak, updated existing test suites, broad
regression checks, production builds, publishing rehearsals and physical-device
checks were excluded from D17 execution. No candidate was frozen, committed,
pushed, merged or deployed. There is no new mixed-client or release-readiness
claim. D18 still needs a qualified full trace, ordered persistence evidence,
interruption and resource evidence, device review and the planned content-lock
decision. Existing restrictions continue until explicitly changed.
