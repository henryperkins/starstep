# STARSTEP · D18 campaign study

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

20 December 2026 UTC · Windows local study · [active plan](../superpowers/plans/2026-12-15-integrated-campaign-history.md#campaign-and-saves)

**The win survived restart. The simulated phone missed the title target.** The resumed pass covered only the 16-crest game. This record separates playable results, timing targets and deferred acceptance.

| Priority | Outcome | Evidence |
| --- | --- | --- |
| 1 · Keep a failed crest recoverable | **Passed** | 23 recovery tests plus visible menu, interruption and readback checks in both browser modes. |
| 2 · Win at 13 and return at 14 | **Passed** | The watched restoration took 2.679 s in development and 2.674 s in the integrated preview. Both profiles reopened with the exact 13- and 14-crest saves. |
| 3 · D18 study | **Functional checks passed. Timing target missed.** | 65 focused checks, 26 browser cases, eight fresh-profile journeys and a 39.20-minute desktop soak. The simulated phone missed the title target. |

The final pass skipped older versions and mixed-version upgrades by request. Production Pip, phone performance and player acceptance remain open.

## Which game ran

The December 16 [O07 exception](../superpowers/plans/2026-12-15-integrated-campaign-history.md#campaign-and-saves) permits development with **study Pip** (`craft`). The [M3 manifest](m3-campaign-freeze.json) is a proposal. D06 production import was **skipped (study-pip override)**. The production profile stays blocked pending production bindings and an O06 recovery revision. This review grants no production, publishing or content approval.

| Identity | Value |
| --- | --- |
| Working copy | `handoff/m3-ember` at `7130959aff5cce6d3caff2212d0718426533bfb0`, matching its remote tip at intake. Remote `main` was `1dc4c08678d89ff18cd052a32bbf8e4ab35388ec`. |
| Starting files | 1,026 files including the existing D15–D17 changes (52 modified, 28 untracked). SHA-256 of `logs/initial.sha256` is `3365ffd3779dbfc2ed365819830c4be13b287fe69c7d06277bc88017deb8f7fb`. Neither Git tip alone contains that campaign. |
| Isolated study | `51b4b36a7dd109ee7544edd98f394def32af4f0e` · tree `dc122e1a0f3f2eaa924e645fa1a17cd69a7fcfac`. A local QA commit in a separate repository with no remote. |
| Tested inputs | `1058` files. SHA-256 of the raw file manifest `logs/p3-qualification4.sha256` is `23155cabbcb9f2700e1bf528aea496cfe311d129d495347f86d622181448e1bd`. Runner source digest `e0c0c747861a0aac2879f0822676fd5b812ab4555f19f66bf87bd38e2acd1b0e`. The handoff itself is outside the tested inputs. |
| Signed M2 | [Signed record](m2-graybox-freeze.md) and [unchanged manifest](m2-graybox-freeze.json) at `61adf95f9bf7c6c6c80cf6e3b5e6a6dd52a79961`. SHA-256 `7e2a8e7300d42bd709ac1f6d880debfcf3a3b969608959cabf751ec378f61704` after LF normalization. Original working-copy bytes `8d4eda6c2e00e5dd0907a9845128848c59f62979b7829ada5764e0a025da7d19`. |
| Measured integrated output | SHA-256 `8eccea6450bf862aef94df0384bb8798c8a314a99f0778e1780bf560058d671f`. The browser driver checks this value before and after both modes. |

Local evidence below is relative to `C:\Users\htper\starstep-worktrees\d18-20261220-0225`. `S` means `candidate/artifacts/game-qa/51b4b36a7dd109ee7544edd98f394def32af4f0e-d18-current16`. `S/verify/current-summary.json` links the tested inputs, results and evidence hashes. `current16-evidence.html` is a local gallery with screenshots, restart hashes and links to original results. Keep these files with their relative paths intact.

- `logs/starting-status.txt`, `logs/remote-tips.txt`, `logs/initial.patch`, `original/` and `logs/initial.sha256` document intake. `logs/final-attestation.{json,sha256,tsv}` check the original backup, index, signed reference, every tested input, unexpected changes and the exact file list against intake.
- `logs/versions.txt` records resolved dependencies. The tests used Node 22.24.0, npm 11.13.0, Vite 8.4.2, TypeScript 5.9.3, Three 0.187.0 and Playwright 1.64.0. Interactive runs used agent-browser 0.45.0 and Chrome 159.0.8154.112. The installed system Node was 24.15.0. The metric runs recorded the graphics renderer independently. Only the accelerated cases count as GPU evidence.

### Check the evidence without starting the game

Open `current16-evidence.html` in the local evidence folder to see the failed save, the retry, the restoration, credits and both restarts. All 17 screenshots loaded at 1280 and 390 px. The index links to the raw observations. Its display check is in `candidate/screenshots/current16-evidence-check/checked.json`.

The 26 browser cases used separate empty profiles. Across the eight journeys, **all 24 restarts** reopened the exact save string present at shutdown, with the ordered IDs expected at that point. `current16-receipts.json` lists those restart hashes and SHA-256 digests for 498 files, including the original browser traces and captures. Its own SHA-256 is `48802e2c863978ca07f0111178dc477db2500a1eaffb0aec8286c4a5ccc20387`. From the evidence folder, `node ./current16-receipts.mjs --verify` checks the saved evidence without running a client or changing any files.

## 1 · Save recovery

**Reproduction.** A failed award and a successful unrelated operation could leave a pending ID with no actionable error. The original controls passed 87/87. `logs/01-red-events.log` exposed four queue regressions. `01-red-recovery-3.log` failed 16 of 20 integration cases after two fixture corrections. `01-red-departure`, `01-red-review`, `01-red-run-loss`, `01-red-legacy` and `01-red-overlap` cover additional failures. Log stems in this section refer to `logs/*.log`.

**Repair.** [The save session](../../src/game/save-events.ts) keeps unconfirmed IDs and individual setting failures with the requests they belong to. A later success clears only the changes it confirms. [The writer](../../src/game/save-v2.ts) checks the visible record again before applying confirmation. Removed, damaged, shorter or conflicting records cannot count as confirming a missing award. A failed or unreadable write retains a way to retry. Observed V1 history survives shorter reads. A storage event alone grants nothing.

[The campaign adapter](../../src/game/m3-persistence.ts) registers reconciliation with the active session. [Simulation](../../src/game/sim.ts) keeps earned progress playable while confirmed IDs control lit seals, restoration and completion. Return dialogs track the unresolved award. A delayed denial needs a fresh choice. Confirmation removes its own stale prompt while preserving independent run-loss warnings. The overlay exposes **Retry save** in recovery. Browser departure requests confirmation while progress is at risk.

| Evidence | What it distinguishes |
| --- | --- |
| `01-complete-focus` · 120/120 at `1e0187bb3e715cd651da52bfffe0872af5431be4` | Last Isle 4 earned / 3 stored and Crown 13 / 12 with `completed:false`. Denial alone, focus, page restore, mute and settings across batched and separate updates. Repeated denial, real success, interruptions, unknown readback, stale sessions, retry and reload. |
| `cli-02-last`, `cli-06-crown`, `cli-03-graphics` → `cli-04-graphics` | Actual development reward and pause menus. Recovery from a lost graphics context originally left a stale choice. The corrected path preserved the warning and restored a usable retry. |
| `03-red-callbacks` (five failures out of six) → `03-green-callbacks` and `03-delivery-tests` (138/138) | Independent review prompted a rollback test where stale positive delivery could conceal a failed retry, plus focus immediately before reload. Confirmation now rereads storage and interrupted callbacks stay in their generation. `cli-32-rollback` retested the menu and saved four IDs. |
| `03-current16-recovery`, `03-current16-campaign` and `S/browser/{dev,integrated}-*` | Current integrated tests cover both awards after focus, page restore and mute, in the same update and separate updates. The browser cases check stored bytes, departure, modal state, recovery after graphics interruption, decisions after failed retry and the reopened profile. |

Independent evidence review rechecked the save and replay changes at `d4abd66cec51ff354a46d7b9cb507309808b26f0`. The reviewer exercised both callback orders, superseded bytes, interrupted delivery and five altered recordings. The review found no remaining issue in those cases. The save session, writer, adapter, simulation, HUD and replay sources matched that revision in a direct Git comparison. The final candidate reran the relevant regressions.

**If saving fails.** Keep the current session open and use **Retry save** until the ID is confirmed. A successful reread also clears the warning if the write reached storage. After a true denial only the old confirmed set can survive a forced close. The departure test dispatches a cancelable event and checks prevention while pending and release after verification. A browser may suppress its native prompt, and a killed process cannot save pending memory.

## 2 · A win that survives restart

The first end-to-end run used local QA revision `4d17109b5de6d4d04d9b84b337f3a8b0fe81942f`. See `cli-07-win/{session1,session2,ending,report}.json` and `logs/cli-07-win.log`. `cli-08-skip` and `cli-09-reduced` retained separate fault-free controls.

1. From the empty title, Top of the Rise opened the path to Ring at three. Last Isle was fourth. Ring progress opened Ember at six. The Vault was twelfth, with all three required route IDs. Cinder Alcove remained available.
2. A deliberate Crown miss reached checkpoint one with health down from eight to six. The summit denial left 13 earned and 12 stored, incomplete. A tab switch and return kept the error actionable. Pause → **Retry save** verified 13 and completion. Travel back to Skykeep then allowed the reveal.
3. The first watched reveal took 2.680 s. Credits reached the second page, then focus returned to the canvas and movement resumed. Separate runs skipped immediately and used reduced motion. Closing and reopening the profile resumed restored Skykeep at 13 with no forced credits. The Journal led to Cinder Alcove. A second restart kept all 14 IDs and the saved bytes.
4. `logs/02-red-ring.log` reproduces the summit miss after Continue at X −3.086535, Z −57.122386 across four platform phases. Steering changed in [the recorded route](../../src/game/m3-routes.ts). The reward-card return and the summit ring are independent. `logs/02-ring-test2.log` passed 5/5. A later Free Camera revisit overshot to the other side, fixed and retested in `logs/03-green-free-ring.log`. No trigger or movement envelope changed to fit the script.

### Evidence from the current build

The mixed route combined several objective types and had one controlled summit denial. The other three journeys had no storage fault. In both environments, the app restored focus, returned to normal movement, and kept the same V2 string through each close and reopen. The last two restarts on the mixed route followed full collection and a repeat Crown ascent.

| Mixed-route checkpoint | Count | Integrated raw V2 SHA-256 |
| --- | ---: | --- |
| After credits | 13 | `62c2fd79cb13c2fad2e06f9597b7ac3c520d4391ac4f7636320d6bd5d6581a37` |
| After Cinder Alcove | 14 | `90bc4d60512e2cb7faedd95f0f5be847fbd0e6eac1ab3445b442ec9a096edd4d` |
| Full collection | 16 | `5a0dfac9ab0b73840db99fd2856d69647eb7e63e6b7e16ac17807b55e6595207` |
| Crown replay | 16 | `5a0dfac9ab0b73840db99fd2856d69647eb7e63e6b7e16ac17807b55e6595207` |

`logs/current16-journey-audit.json` compares observed acquisition order, 28 area crossings, red totals and raw save strings with the proposal and restart captures. The development and integrated traces are in `S/browser/{dev,integrated}-mixed/`. Check `recovery.json`, `ending.json`, `win-13-reopen.json`, `cinder-14-reopen.json` and `postgame-reopen.json` for the individual boundaries.

## 3 · Study campaign

### Automated checks for the 16-crest game

| Current check | Result | Evidence under `logs/` |
| --- | --- | --- |
| Recovery entirely on integrated entry | 23/23 | `03-current16-recovery.log` |
| Recording V3, freeze mutations, traversal, shortcut attempts | 28/28 | `03-current16-campaign.log` |
| Mounted sign, gate and Journal checks | 10/10 | `03-current16-signs.log` |
| Delayed recovery input | 4/4 | `03-current16-guard.log` |
| Campaign graph | 5 areas, 16 crests, zero findings | `03-current16-graph.log` |
| New replay catalog and read-only freeze | Exact match | `03-current16-{catalog,freeze}.log` |

The four suites total **65 passes, zero failures and zero skips**. A preliminary 19-case subset is counted only once. In the repository, four Last Isle tests normally select the shorter Ember review. The local `current16-recovery.test.ts` keeps their assertions and selects full integrated entry for every case, with explicit stage and 16-objective checks. The signs command selects the ten integrated fixtures. These are deterministic simulation and scene checks. Browser and hardware measurements follow separately.

### Route and layout register

The selected definition is `m3-16-proposal-2026-12-16`. SHA-256 `a55986c274aa811fcd8d23f203cef948d5e3134f6d2efca5d103bf304de11db8`. [The proposal](m3-campaign-freeze.json) contains the ordered levels, anchors, attempts, rules and bindings. See the [Skykeep delta](m3-skykeep-delta.md) and [integration record](m3-campaign-integration.md) for the preceding work.

| Area | Normal entry from Skykeep (X, Z) | Solids / crests / reds / checkpoints | Return support |
| --- | --- | --- | --- |
| Skykeep | Start or Continue in the courtyard | 17 / 3 / 0 / 0 | 0 in the courtyard |
| Meadow Rise | Open at (−8, −9.2) | 21 / 4 / 8 / 2 | 3 |
| Ring Isles | 3 including `meadow-summit` at (0, −9.2) | 12 / 4 / 8 / 2 | 5 |
| Ember Stair | 6 including `clouds-far` at (8, −9.2) | 19 / 4 / 8 / 2 | 9 |
| Crown of Skykeep | 12 including both above and `ember-vault` at (16.2, −5.4) | 11 / 1 / 0 / 3 | 10 |

- Each regular course has a route, exploration, eight-red and mastery objective. The hub has three crests. The summit awards `crown-finale` once. A valid completed record requires the finale and the full entry proof. One or two original confirmed V1 IDs retain Ring. Three retain Ring and Ember. They never waive Crown prerequisites.
- G4 faces +Z from the east tower on support 0. The facade uses two rows of eight at Y 5 and 3.9, Z −11.88. Pending, saved and unearned remain distinct. [Mounted sign tests](../../scripts/skykeep/campaign-signs.test.mjs) use constructed progress on the actual Three scene and paint functions. They compare the tablets, locks, prompts, rewards, Journal and seals at boundaries, same-count swaps, missing IDs and inherited access. The earlier 6+5 layout is outside the current test scope. These fixtures are separate from empty-profile playthroughs.
- In the inspected definition, the only climb face is the Keep practice trellis (16, +Z) beside catch 15. [Four legal probes](../../src/game/tests/simulation/campaign-shortcuts.test.ts) exercised ledge catch, mantle, climb and lower with no early unlock. Reaching the mastery deck via a catch did not award Timber Trail, Across the Wind or The Twin Chimneys. Two correct wall kicks after a spoiled long jump still failed the Ember objective. The clean route succeeded. This bounds the shortcut check to the tested approaches.
- [Live finale tests](../../src/game/tests/simulation/crown.test.ts) cross G4 with 11 confirmed plus a pending Vault. A denied summit leaves 11 durable. Retry submits both awards together. The uncertain-read case requires evidence of the write before confirming the pair.

### Proposed freeze and replay catalog

`logs/proposed-1.diff` through `proposed-4.diff` retain separate reviews, including the mounted tour and the later rules changes. Each proposal was generated in a fresh directory before inclusion. `logs/03-review-proposal4.log` records the final comparison. Read-only `freeze:m3` and regeneration in `catalog-51b4b36/` agree on SHA-256 `e33bab82fbeaf8fac385ac8adcc92185a10ee3e04181f1c8d55a11e2673998e0`. `8e47ca4a` (content) and `d5733d32` (assets) are diagnostic IDs. Changing copied movers, prerequisites, tiles or recorded input fails the comparison. No M2 expected data was regenerated.

[Recording V3](../../src/game/m3-replay.ts) and its [storage adapter](../../src/game/m3-replay-storage.ts) distinguish transaction effects from callback delivery. The record binds rules, geometry, controls, generation, initial bytes, settings and migration. Sequence, tick, request, parent, submitted changes, external events, reads, write attempts, readbacks and state hashes must match. Reload uses the observed stored bytes. An uncertain result with no resolving observation remains inconclusive. Tests separate committed and lost writes despite the same warning. Missing, duplicate, reordered or altered delivery, fingerprints, inputs, rewards and terminal storage are negative controls. An interrupted request stays with its own generation. The Recording V2 checks remain unchanged.

| Recording in `catalog-51b4b36/` | Ticks | Victory | After victory | Recording digest, first 16 hex |
| --- | ---: | ---: | --- | --- |
| `mixed.json` | 16,459 | 13 | Cinder Alcove, The Twin Chimneys, Ember Reds | `453e8347f7d55377` |
| `no-reds.json` | 16,461 | 13 | All three eight-red objectives | `3b6b2f1a360f2929` |
| `no-mastery.json` | 16,076 | 13 | All three mastery objectives | `4dd2b648c01e0c54` |
| `completionist.json` | 16,509 | 16 | All 15 before the summit | `50070ffbee02c91d` |

`logs/03-current16-catalog.log` and `logs/03-current16-freeze.log` contain both the full recording digests and SHA-256 of serialized files. The proposal includes every individual award, area change, starting state and outcome. Each recording starts at the title with empty progress.

### Browser evidence

The local `current16-browser.mjs` runs only the development and integrated cases of the [browser matrix](../../scripts/m3-browser.mjs). It uses a separate Chrome profile per case, with the same profile retained for actual close and reopen within a case. Journeys drive keyboard events and menu buttons with a controlled game clock. They have no position, award or gate setters. Skip is checked on the first available frame. The watched reveal uses wall time and native paint cadence. The desktop viewport is 1280×800. Mobile is Chrome iPhone 14 emulation (390×844 and rotated 844×390). Full mobile routes use the same legal scripted inputs. Trusted emulated touch is exercised separately.

**26/26 passed.** Each mode completed 13 cases. Eight distinct clean browser profiles ran the four complete routes in both modes. All selected cases used accelerated Chrome. The integrated browser run verified 14 source bindings against the loaded files, including study Pip and foley. See `logs/03-current16-browser.log` and `logs/03-current16-journey-audit.log`.

| Case per environment | What happened |
| --- | --- |
| Mixed · desktop | Victory at 13 with a denied save. Tab switch, Retry, return from Pause, watched reveal and both credits pages. Reopened at 13, 14, 16 and 16. |
| No red objectives · mobile | Victory at 13 using the reward card's return action. Reveal skipped at the first opportunity, credits skipped. Reopened at 13, 16 and 16. |
| No course mastery · desktop | Victory at 13. Reduced motion went directly to the still victory treatment. Reopened at 13, 16 and 16. |
| Completionist · mobile | All 15 other crests first. Continued at the summit and used the ring. Victory at 16. The full-collection card followed credits. Both restarts retained 16. |

Each profile finished all 24 reds and all 16 IDs. Each received a separate **Every crest is home** acknowledgement once. The subsequent Crown replay produced no award, no forced ceremony and no changed bytes. The Journal returned to a complete collection. The no-reds and no-mastery restrictions describe the route to victory, with optional cleanup afterward.

- **Menus and saves.** In both environments Last Isle retained 4 earned / 3 saved across a tab switch, mute and a second denial. A genuine retry confirmed 4 and preserved mute. Crown retained 13 earned / 12 saved and incomplete through a tab switch. Retry confirmed 13 and completion. Other cases distinguish an uncertain read with a real write, a lost write, external replacement before delivery, and termination before retry. V2 storage was inspected directly.
- **Input and accessibility.** Forward plus A moved left and forward plus D moved right. Keyboard pause, Tab containment, Resume, a synthetic standard controller and Journal focus passed. The touch view checked reachable 44 px targets, tap to jump and pause, a pointer drag on the joystick, release, rotation, locks and text overflow. Two trusted touches reset the portrait camera. The touches were 20.6 ms apart in development and 31.4 ms apart in preview. The earlier timing failure is recorded below. This is functional coverage of the tested controls, without screen-reader or uncoached player acceptance.
- **Graphics recovery.** Both modes interrupted the Crown model twice after actual delivery and before final body consumption. Returning to Skykeep did not install the abandoned model. A third visit installed the illustration. WebGL loss at checkpoint one and mid-jump froze the paused state, retained the saved string, recovered checkpoint one with health eight and returned control. The separate Last Isle loss case also kept Retry available.
- **Browser evidence.** `S/browser/browser.json`, the per-case `result.json` files and `S/browser/{dev,integrated}-smoke.log` retain renderer and application checks. Desktop and portrait smoke screenshots are in `candidate/screenshots/51b4b36a7dd109ee7544edd98f394def32af4f0e-d18-current16/`. The smoke checks recorded visible content, a canvas, no horizontal overflow, no uncaught or console errors and no brand warning. The built results matched development. I inspected the desktop and portrait captures in both modes. Each showed the illustrated courtyard, Pip, the full title card and three unobstructed actions.

### Scope change and historical results

The old game, short review editions, mixed-version upgrades and ordinary M2 build were excluded. The full cross-version command would launch excluded clients, so it was not rerun. The [full runner](../../scripts/m3-verify.mjs) still rejects missing and failed stages. This report makes no claim about that separate check.

Before the scope change, `logs/03-q4-{typecheck,lint,test,asset}.log` recorded typecheck, lint, 641 + 59 + 670 passing tests with zero skips, and asset validation at this same SHA. `logs/03-q4-{signed,legacy,graybox}.log` preserve the signed route diff, 67 compatibility checks and the 14-replay comparison. No historical tests count toward the 65 current checks.

The [earlier portrait reset failure](m2-gameplay-controls-2026-12-16.md) remains on record. Before the pause, two runs on `818a15d210df061628972b24aa0c5ea58cad14a0` passed the original double-tap assertion. Both failed the existing lint check at `.agents/skills/web-game-playtest/scripts/playtest.mjs:265`. The first also lost seven reds on two delayed taps after graphics recovery. Faster repeats passed on the second run. See `logs/ref1-legacy-evidence.json` and `logs/ref2-legacy-evidence.json`. This history explains the earlier failure. It imposes no action on the owner for this narrower study.

A separate 750 ms rendering-delay test on this candidate's integrated build preserved all seven reds and Stay focus at 836.4 and 847.5 ms, then accepted deliberate confirmation. See `cli-49-q4-integrated-touch/{390x844,844x390}/{capture,deliberate}.json`. A small transparent child inside the original button let the CLI tap the overlap at fixed coordinates with trusted emulated touch. The [guard](../../src/components/game/recovery-tap.ts) protects a nearby contact against the same restored choice through two animation frames and another 500 ms. This allows a paint opportunity without measuring compositing. Four current guard tests passed.

### Art, audio and rights

[Study Pip](../preproduction/specimens/pip-craft/README.md) is `pip-craft.glb`, 333,756 raw bytes, SHA-256 `86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81`. The proposal pins 12 additional sources. They cover basin, greensward, stonework, course journal, restored sky, medal, Skykeep and Meadow scores, Ring, Ember and Crown code, and the Crown Sunwing. `S/browser/browser.json` joins actual responses to the build inventory and includes foley. Compiled modules have separate source and emitted hashes.

An early check exposed stale [playable study hashes](../../scripts/stage7-assets/playable-art.json) inherited from integration. The reviewed changes are in `logs/playable-*.diff`. Only the affected study sources were repinned. `logs/03-q4-asset.log` checked 163 files with zero verified production assets and `readyForProduction: false`. [Stage 7 register](../preproduction/stage7/asset-inventory.json), [M3 register](../preproduction/m3/asset-inventory.json), [music and effects provenance](../../scripts/audio/README.md) and [displayed credits](../../src/game/content/credits.ts) remain separate. The local credits name Henry Perkins, Pip, both scores, Blender, Three.js, Baloo 2, Outfit and Lucide. Final bylines, effects including ElevenLabs sources, licenses, production imports and permissions still need review.

## P04 · Local measurements

**Scope.** Windows 11 Pro Insider Preview 10.0.26320, Core i7-8700K, 12 logical processors, 31.9 GiB usable RAM, Balanced power, GTX 1070 8 GiB, driver 560.94, Chrome 159.0.8154.112. The measured renderer was ANGLE NVIDIA D3D11. Cold and traversal measurements used a production-mode integrated build. The soak used instrumented development. The cold-start and short traversal samples came from this candidate before the pause. The resumed pass checked their raw data again and completed a new soak on the same 16-crest revision.

- The [cold harness](../../scripts/device-harness/budget.mjs) recorded all 21 measured starts in `candidate/artifacts/game-qa/51b4b36a7dd109ee7544edd98f394def32af4f0e-budget-2026-12-20T06-44-02.303Z/`. Server rendering and OS file cache were warmed first. Each measured run used a fresh browser and empty profile. No measured trial timed out. Each p75 is the sixth sorted sample of seven.
- Build SHA-256 `8eccea6450bf862aef94df0384bb8798c8a314a99f0778e1780bf560058d671f`. `outputs-q4-budget/builds.json` indexes the preserved files. `candidate/artifacts/game-qa/51b4b36a7dd109ee7544edd98f394def32af4f0e-d18-traverse3/traversal/` used the same output before the next build. `logs/q4-p04-audit.json` recomputes the frame intervals, transfer, IDs and targets from the raw samples. `logs/03-q4-{budget,traversal}-{start,during,end}-hardware.json` and `logs/03-resume-soak-{start,during,end}-hardware.json` record system load and disk snapshots. About 84 GiB free at traversal. Chrome and the sampling shell were the busiest measured processes at the two mid-run checks. These are spot observations. Background load and thermal state were uncontrolled.

### Startup and transfer

| Cold profile | Title p50 / p75, ms | Hub p50 / p75, ms | Observed wall time to play p75, ms | Illustrated state observed p75, ms |
| --- | ---: | ---: | ---: | ---: |
| 1280×800, DPR 1, loopback | 2,028 / 2,146 | 2,275 / 2,401 | 3,392 | 3,418 |
| Same, 10 Mbps, 100 ms | 2,236 / 2,293 | 3,124 / 3,151 | 3,462 | 3,506 |
| Pixel 7 emulation, 412×915, DPR 2.625, same link, 4× CPU slowdown | 3,357 / **3,372** | 4,032 / 4,137 | **6,425** | 6,622 |

**Title target missed on the proxy.** All seven emulated starts took 3,220–3,967 ms to title against 3,000. The standard hub measure adds title latency and Start-to-grounded play, excluding time from title detection to the Start event. It passed 5,000 ms in all three sets. Including that interval, observed proxy time to play exceeded five seconds. The interval's own p75 was 2,338 ms. Browser readiness and automation can both contribute. The illustration check runs after observing play and provides an upper bound. These are desktop measurements.

- Maximum received startup including deferred assets was 1,418,958 B against 3,000,000. Basin, greensward and stonework were 491,588 B received (491,074 raw). Study Pip was 333,937 B (333,756 raw). Both met their 500,000 and 350,000 B shares. The [shared allocation](skykeep-visual-review.md) of 450,000 B remains **inconclusive** because the emitted chunks combine code and shared content. All JavaScript together was 391,731 B received. The other 201,519–201,702 B after Keep, Pip and scripts included 97,856 B for the Skykeep score, 22,304 B for effects and 65,345–65,541 B for the fonts. These totals do not isolate the shared artwork.
- First course loads added 88,376 B for Meadow (score), 2,064 for Ring, 2,355 for Ember and 157,371 for Crown (module and Sunwing). All four checkpoint profiles had those same positive transfers, under 4,000,000 B per course. Earlier common downloads remain charged to startup. The legal input setup runs with controlled game time. The setup durations are not normal transition times.

### Traversal and rendering

[The traversal probes](../../scripts/m3-traversal.mjs) used a failed Timber tap, a successful long jump and three deliberate falls at Crown checkpoint one. The tap uses a legal drop if a ledge catches Pip. At Crown, health decreased 8 → 6 → 4 → 2 and control returned on support 3. The table reports native animation-frame intervals after releasing the controlled setup. T / L / C mean tap, long and checkpoint respectively.

| Requested setting | p50 / p95, ms · all three | p99 T / L / C, ms | FPS T / L / C | Median recovery, ms |
| --- | --- | --- | --- | ---: |
| Desktop Balanced | 16.7 / 16.8 | 16.9 / 33.3 / 16.8 | 60.0 / 59.0 / 60.0 | 750.2 |
| Desktop Performance | 16.7 / 16.8 | 16.8 / 33.3 / 16.8 | 60.0 / 59.0 / 60.0 | 734.3 |
| Desktop High | 16.7 / 16.8 | 16.9 / 33.4 / 16.8 | 60.0 / 59.0 / 60.0 | 750.4 |
| iPhone 14 emulation, 4× CPU, High | 16.7 / 16.7–16.8 | 33.3 / 50.0 / 16.8 | 59.4 / 57.1 / 60.0 | 741.8 |

All 12 short samples passed the applicable p95 checks (20 ms desktop, 40 ms proxy) with no interval over 50 ms. Median recovery passed the 3 s target in each condition. Short proxy intervals above 30 fps cannot establish sustained phone behavior.

A separate [WebGL probe](../../scripts/m3-browser/webgl.mjs) used 60 fixed-step callbacks per area. `meters/webgl.json` contains all 300 CPU and GPU samples. The timer extension was available with no disjoint signal. These measure submission and GPU elapsed time, separately from real-time frame intervals. With 60 samples p99 is the maximum.

| Area | CPU p50 / p95 / p99, ms | GPU p50 / p95 / p99, ms | Draws / triangles at p95 |
| --- | --- | --- | ---: |
| Skykeep | 1.50 / 4.70 / 13.50 | 1.55 / 4.67 / 12.57 | 103 / 118,544 |
| Meadow | 1.20 / 2.00 / 7.30 | 1.17 / 3.86 / 5.90 | 61 / 55,988 |
| Ring | 0.60 / 1.20 / 55.80 | 0.58 / 1.46 / 4.28 | 38 / 42,412 |
| Ember | 0.60 / 1.30 / 32.30 | 0.61 / 1.67 / 5.45 | 44 / 59,101 |
| Crown | 0.60 / 1.20 / 154.50 | 0.47 / 1.93 / 166.69 | 30 / 70,812 |

The Crown outlier warrants attention on target devices. Over the whole diagnostic, unique uploaded image sources represented 213,224,112 B at RGBA8. Buffer submissions totaled 92,885,780 B. Tracked allocation and upload calls occupied 654.5 ms of CPU time in aggregate, including 508.1 ms attributed to the Keep. Those are cumulative estimates across visits. They do not measure peak resident memory or GPU transfer duration.

### Desktop soak

**Passed the stability checks.** The raw timestamps covered 39.20 minutes (09:12:44–09:51:56 UTC), 72 visits, 144 transitions, 5 remounts and 6 renderer generations. The run began with empty storage and recorded a complete 16-crest game before the timed tour. The final reload preserved the complete save. The desktop used Balanced, 1280×800 at DPR 1 and Free Camera. The timed interval included 1612.0 s of foreground traversal.

See `candidate/artifacts/game-qa/51b4b36a7dd109ee7544edd98f394def32af4f0e-desktop-soak-2026-12-20T09-11-45.787Z/` for the raw events, thresholds, timestamps, browser evidence and final reload capture. `logs/resume-soak-audit.json` records the checks and the digests of `desktop-soak-summary.json` and `traversals.jsonl`. The GPU temperature snapshots in order were 39 / 41 / 41 °C. At the middle sample the busiest processes by host CPU share were pwsh 3.4%, chrome 1.7%, ChatGPT 1.5%. Available disk at the start was 78.9 GiB. The small simulation and file checks ran during the soak. The full browser matrix ran separately.

| Transition | Count | p50, ms | p95, ms | p99, ms | Max, ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| First load on each renderer | 24 | 165.1 | 563.0 | 564.2 | 564.2 |
| Warm | 102 | 731.9 | 782.2 | 829.7 | 848.2 |
| Summit traversal | 18 | 1664.0 | 1714.1 | 1714.1 | 1714.1 |

The first-load and warm p95 values met the 5,000 and 2,000 ms targets. Summit traversal is reported separately to preserve the route distinction.

| Course | Frames | p50 / p95 / p99, ms | FPS | Stalls over 50 / 100 ms | Profiled p95, ms |
| --- | ---: | --- | ---: | ---: | ---: |
| Meadow Rise | 22680 | 16.7 / 16.8 / 16.8 | 60.0 | 0 / 0 | 16.8 |
| Ring Isles | 22680 | 16.7 / 16.8 / 16.8 | 60.0 | 0 / 0 | 16.8 |
| Ember Stair | 22680 | 16.7 / 16.8 / 16.8 | 60.0 | 0 / 0 | 16.7 |
| Crown of Skykeep | 22680 | 16.7 / 16.8 / 16.8 | 60.0 | 0 / 0 | 16.8 |
| Skykeep | 5101 | 16.7 / 16.8 / 16.8 | 60.0 | 0 / 0 | 16.8 |

The unprofiled samples met the 20 ms desktop p95 target in every measured area. The profiled column uses a separate sample set. It is excluded from the unprofiled intervals.

| Matched warmed scene | Geometries | Textures | Programs |
| --- | ---: | ---: | ---: |
| Meadow Rise | 35 | 23 | 38 |
| Skykeep | 65 | 44 | 44 |
| Ring Isles | 29 | 15 | 26 |
| Ember Stair | 35 | 15 | 28 |
| Crown of Skykeep | 25 | 22 | 26 |

Two tours warmed each renderer before paired observations. Across 96 samples, the check found no growth against either the scene or the renderer reference. Tab suspension and 6 graphics interruptions returned control. The audio checks left one running context and 5 closed contexts. No browser error event was recorded. This covers the measured resources, save state, input and audio lifecycle. A full heap and listener census and physical audio listening remain unverified.

## Earlier failures and retests

| Evidence under `logs/` | Finding and disposition |
| --- | --- |
| `03-matrix1-full.log`, `03-verify-inventory.log`, `03-board1.log` | Early full tests found 19 script failures around study inventory, smoke or validation. Corrected the affected pins and checks. A later gameplay test failed on an unhelpful missing-gate error. A source fix restored the expected error. The board pass ran 37 checks including the new mounted cases. |
| `03-red-runner-env.log`, `03-red-env-guard2.log`, `03-green-env-guard.log` | `study1` at `b61b595e9ddde84b34c612487183128345aea481` passed 25 browser cases and eight mixed-client cases, but failed against the historical build and reproduced four injector test failures (636/640). The initial aggregate runner let the local browser override `VITE_GROK_EXTENSIONS=0` leak into the test process. Isolated reproduction gave 46/50. The runner now uses ordinary injector behavior for tests and builds, with the local preview setting scoped to the browser server. Existing injector tests remained intact. The combined regression passed 56/56. `03-study1.log`, `study1-journey-audit.json` and the QA root’s `outputs-study1/builds.json` preserve that run. The current matrix adds interrupted Crown loads in both modes. |
| `03-rehearsal1.log`, `03-rehearsal2.log`, `03-green-remount.log` | A Free Camera Crown revisit missed the ring. Corrected the steering. A router remount then lost a numeric diagnostic flag during serialization. Corrected the flag and repeated the remount. |
| `03-rehearsal3.log`, `cli-30-sky-resources.log`, `cli-34-programs.log`, `03-green-oldprogram.log`, `cli-37-programs.log`, `03-rehearsal4.log` | The third rehearsal found four extra geometries, four textures and one program on return. On successful illustration install, the renderer now retires replaced basin layers, cover variants and the old ground program. Fallback remains available if installation fails. Menu and ring returns matched at 62 / 40 / 40 in the partial courtyard. Rehearsal four passed 16 visits and one remount, including restored Keep 65 / 44 / 44. One warm return took 2.117 s during competing installation activity. The full soak is reported separately. |
| `03-traverse1.log`, `03-red-timing-entry.log`, `03-audit-old-matched.log` | The first proxy tap caught a ledge. Using the legal drop action gave the intended failed jump. Older matrix traces missed some intermediate Keep returns when a menu click changed courses before the next tick. The probe now captures the button boundary. The audit rejects both an older replay digest and those incomplete crossing logs. |
| `cli-35-boot.log`, `cli-36-boot.log`, `03-timing-*.log` | A timing trace timed out when a synchronous command blocked its proxy. Retested with the proxy in a separate worker. The first 21-start matrix at `b24b336` missed the 3 s title target on the 4× proxy (3.468 s). Isolated trials varied precompilation, tablet painting, cover work and module loading. The fastest combined trial set had title p75 3.227 s. Starting shader compilation after terrain assembly still took 3.145–3.273 s in `03-timing-terrain.log`. Those experimental changes were discarded. No timing samples were pooled across builds. |
| `03-q4-soak.log`, `03-resume-soak.log` | The original run was stopped at the owner's request on visit 32. Its final observation was 1,029.9 s into the timed run. The resumed run began again from an empty profile. The interrupted run contributes no samples to the result. |

## Files changed from intake

`logs/final-attestation.tsv` gives the per-file status and exact before and after hashes, including the handoff. Changes are limited to these groups.

| Area | Files |
| --- | --- |
| Session and game | `src/game/{game,m3-persistence,save-events,save-v2,sim,m3-routes}.ts`, `src/components/game-overlay.tsx`, `src/components/game/{hud.tsx,recovery-tap.ts}` |
| Recovery and route tests | `src/game/tests/runtime/{crest-recovery,m3-persistence,save-events,save-v2}.test.ts`, `src/game/tests/simulation/{campaign-shortcuts,campaign,crown-journey}.test.ts`, `src/game/tests/interface/recovery-tap.test.ts` |
| Replay and identity | `src/game/{m3-replay,m3-replay-storage,m3-replay.test,replay-recording,campaign-freeze,campaign-freeze.test}.ts`, `scripts/{campaign-freeze,campaign-proposal}.mjs`, `docs/verification/m3-campaign-{freeze.json,review.md}` |
| Presentation and resource lifetime | `src/game/{camera-cover,render,art/skykeep,art/skykeep-opening}.ts`, `scripts/skykeep/{campaign-signs.test,opening.test,test-imports}.mjs`, `scripts/stage7-assets/playable-art.json` |
| Entry and verification | `package.json`, `vite.config.ts`, `scripts/{browser-smoke,browser-smoke-verdict.test,game-entry,study-build,study-build.test,qa-port.test,m3-evidence,m3-verify,m3-verify.test,mixed-version-tabs,m3-browser}.mjs` |
| Browser cases | `scripts/m3-browser/{controls,crown-interruption,driver,journey,mixed,origin,recovery,session,webgl}.mjs` and `{probe,legacy-probe}.js` in that directory |
| Measurements | `scripts/m3-traversal.mjs`, `scripts/device-harness/{budget,server}.mjs`, `scripts/desktop-soak/{checks.mjs,checks.test.mjs,probe.js,run.mjs}` |

## Reproduce the study locally

The local evidence folder contains the isolated QA repository and the current-game scripts. Reuse that exact candidate and its measured integrated output for a repeat. The recorded SHA identifies a local QA commit. No branch was published. From a new shell with publishing and preview overrides absent, check the revision and installed tool paths first. The local builds omitted `DATABASE_URL`. The migrator recorded a skip. All browser storage and screen captures came from disposable profiles.

```powershell
$qa = 'C:\Users\htper\starstep-worktrees\d18-20261220-0225'
$can = Join-Path $qa 'candidate'
$env:PATH = "$env:LOCALAPPDATA\npm-cache\_npx\52027bd8fc0022aa\node_modules\node\bin;$env:PATH"
$env:AGENT_BROWSER = Join-Path $env:LOCALAPPDATA 'npm-cache\_npx\4d4106cce4214c52\node_modules\agent-browser\bin\agent-browser-win32-x64.exe'
$env:DATABASE_URL = $null
$env:PLAYWRIGHT_SKIP_BROWSER_GC = '1'
node --version
& $env:AGENT_BROWSER --version
Set-Location $can
git rev-parse HEAD
$flags = @('--experimental-strip-types', '--import', './scripts/game-test-register.mjs')
node @flags --test "$qa/current16-recovery.test.ts"
node @flags --test --test-concurrency=1 src/game/tests/simulation/crown-journey.test.ts src/game/tests/simulation/campaign-shortcuts.test.ts src/game/m3-replay.test.ts src/game/campaign-freeze.test.ts
node --experimental-strip-types --test --test-name-pattern '^D18 (assembled tablet|legacy signs)' scripts/skykeep/campaign-signs.test.mjs
node @flags --test src/game/tests/interface/recovery-tap.test.ts
npm run course:check -- --campaign m3
npm run freeze:m3
$env:STARSTEP_D18_RUN = 'current16-' + (New-Guid).Guid
$env:STARSTEP_STUDY_END = $null
node @flags "$qa/current16-browser.mjs" --preflight
node @flags "$qa/current16-browser.mjs"
$run = "$can/artifacts/game-qa/$(git rev-parse HEAD)-d18-$env:STARSTEP_D18_RUN"
node "$qa/audit-browser.mjs" "$run/browser" "$qa/logs/${env:STARSTEP_D18_RUN}-journeys.json"
```

- The recorded browser label was `current16`. Use a new label on each repeat. The driver imports the candidate's real case functions, serves only integrated development and integrated preview, and fails on a missing case, a changed input or a build that differs from the measured output. `current16-audit.mjs` reads the fixed paths of this run. Its output is specific to this revision and evidence, with exclusive creation to prevent accidental replacement. `current16-gallery.mjs` renders the local photo and trace index.
- The game uses the complete M3 campaign by default in development. Ordinary builds still select M2 and the named M3 publishing pin remains illustrated Ember. Neither belongs in this run. For a fresh isolated rebuild, use `npm ci` and `npm ci --prefix scripts/stage7-assets --ignore-scripts` in a separate clean copy of the same inputs, then `npm run build:study`. [The local helper](../../scripts/study-build.mjs) passes the integrated selection through the npm build and preview wrappers. Output goes under `artifacts/game-qa/study-integrated/.output`. No deployment configuration is needed.
- `node @flags scripts/campaign-proposal.mjs "$qa/review-$(New-Guid)"` writes a new proposal and four recordings outside the source tree. Compare the manifest and each recording with the catalog, review changes and retain the old proposal. The freeze check is read-only.
- Run the timing commands separately on the intended candidate. Budget measurement builds a new integrated output. Preserve the previous output and its receipt before using another copy. Measure traversal before another build replaces that output. The measured copy is indexed in `outputs-q4-budget/builds.json`.

```powershell
$env:STARSTEP_BUDGET_PROFILE = 'integrated'
npm run budget:measure -- --candidate $can --runs 7
$head = git rev-parse HEAD
$latest = Get-ChildItem "$can/artifacts/game-qa" -Directory -Filter "$head-budget-*" |
  Sort-Object LastWriteTime | Select-Object -Last 1
npm run budget:traversal -- --budget "$($latest.FullName)/budget-summary.json"
npm run soak:desktop -- --candidate $can --cli $env:AGENT_BROWSER --profile integrated --hero study --art illustrated
```

### Restore a local copy

Follow the [V2 addendum to the M2 rollback procedure](m2-rollback-procedure.md#m3-save-v2-addendum-december-16-2026). Close legacy writers and verify the last V1 snapshot. Capture the four raw V1 strings plus V2 using `rawRecords()` before and after upgrade. Preserve absence as JSON `null` and keep the private `starstep-raw-1` export off-origin. Do not parse and reserialize the values. Rehearse on a clean disposable profile. Check the five exact strings or absent values before entry and after reload, then compare IDs, settings and grants. The current run did not start any earlier client.

Use only the pre-upgrade copy with a V1 writer. Any gameplay rollback on a V2-bearing origin must retain a V2-aware writer. A separate path on the same host is insufficient isolation. Preserve damaged, future or conflicting records unchanged. Uncoordinated V1 writers can overwrite evidence before any observer sees it. Recovery then needs an independently verified backup.

## Decisions and remaining limits

- **Timing.** The emulated title miss stays open. Keep the 3 s and 5 s targets pending physical measurements. No change to the timing or transfer allocations has been approved. The owner can decide later whether to authorize more work on startup speed and device testing. No historical test waiver is needed for this narrowed study.
- **Production and physical verification remain open.** P01 material exports, P02 input and camera, P03 player traversal, P04 lower-end integrated graphics, iPhone Safari and Android Chrome, P05 Stage 8 and P06 complete M3 play over HTTPS still need the evidence in the [physical plan](../superpowers/plans/2026-12-15-integrated-campaign-history.md#physical-testing-and-player-studies). Chrome emulation, synthetic controller input, automation and the one desktop cannot establish comfort, discoverability or phone behavior. No physical-device or human acceptance is inferred.
- **Owner O01–O09 remain open.** The [decision register](../superpowers/plans/2026-12-15-integrated-campaign-history.md#owner-decisions-and-authorizations) covers materials and D8 (O01), camera and controls (O02), the opening (O03), production batches (O04), M2 production verdicts (O05), M2 exit and recovery SHA (O06), formal campaign ratification (O07), individual M3 areas including the G4 and finale treatment (O08), then the content lock and handoff (O09). Repeat on production Pip against O06 before a production decision. The O07 start-order exception remains the only basis used here.
- Scope ends at local D18 verification. No new worlds, art production, control redesign, content sign-off, beta, release or deployment.
