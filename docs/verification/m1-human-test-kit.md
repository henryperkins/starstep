# M1 human test kit — candidate `c06ff71`

This kit covers the M1 checks that need people and physical hardware: the eight-crest playthroughs, the audible background-audio check, and mobile frame-time measurements for budget ratification. Record results in the [device matrix](m1-device-matrix.md). Emulated or scripted runs do not count here.

Status on December 11: the owner accepted a short iPhone Safari session as the M1 touch evidence and waived the Android row for M1. Later on December 11 the owner also waived the physical keyboard/mouse and physical controller eight-crest runs and the audible background-audio check for M1, and explicitly accepted M1 on `c06ff71` (see the [device matrix](m1-device-matrix.md#december-11-owner-decisions-independent-review-and-hudcpu-review)). The steps below remain the protocol for later milestones; for M1 they are waived rows, not passes.

## Serving the candidate

Run the harness from this repository on the Windows reference PC, with phones on the same private Wi-Fi network:

```
& "C:\Users\htper\AppData\Local\nodejs\node.exe" scripts/device-harness/server.mjs --candidate C:\Users\htper\starstep-worktrees\m1-candidate-c06ff71
```

Use that Node install on this PC: it already has a Windows Firewall allow rule for private networks, while the `node` first on `PATH` (`AppData\Local\studio\bin\node.exe`) has an inbound block rule, so phones could not connect through `npm run device:serve`. Elsewhere, `npm run device:serve -- --candidate <checkout>` is equivalent.

It builds `c06ff71` with the gate's build environment, serves the production output, and prints the device URLs. Open `http://<PC address>:8095/?device=<short label>` on a phone, for example `?device=pixel7-portrait`. On the PC itself use `http://127.0.0.1:8095/`; gamepads only work there, because browsers expose them only to secure origins. The live session table is at `/__m1-harness/`. The game server stays on loopback; only the proxy listens on the network, and it serves the game read-only. The harness stops after 12 hours or on Ctrl+C.

The harness injects a read-only recorder into the page. It reads the game's production snapshot and does not send input or change state. It uploads, every 15 seconds and on hide:

- the device's user agent, screen, pixel ratio and GPU name
- cold-load timing: title, Start press and first playable frame
- frame intervals during play, per course
- crest, course, health and save-warning changes
- input types used, gamepad name and mapping, connects and disconnects
- orientation changes and tab visibility

It stores no IP address or tester identity. Uploads go to `artifacts/game-qa/c06ff71…-device-sessions-<timestamp>/sessions/`. The recorder does not judge pass or fail; the tester does.

## Before every session

- Use a private or incognito tab so the save starts empty, and keep that tab open until the reload check is done.
- Note the device model, OS and browser versions, orientation, controller model if any, network (home Wi-Fi), settings changed, date, and tester initials.
- Capture screenshots or video only with the tester's permission. Don't record private saves or personal identifiers.

## Playthrough checklist (each input row)

Gate thresholds are Meadow Rise 0, Ring Isles 1 and Ember Stair 3 crests. The eight crests are:

| Course | Crests |
|---|---|
| Meadow Rise | Top of the Rise, Behind the Hedge, Meadow Reds (8 red coins) |
| Skykeep | Over the Gate |
| Ring Isles | Last Isle, Isle Reds (8 red coins) |
| Ember Stair | The Vault, Ember Reds (8 red coins) |

1. Press Start from the title.
2. Try the Ring Isles gate with 0 crests and the Ember Stair gate with fewer than 3; both must refuse. Each must admit you once you reach its threshold.
3. Earn all eight crests by normal play, collecting all 8 red coins where required. Note deaths, retries, camera clipping, and any stuck or lost input.
4. Return to Skykeep through the pause menu after each course, and use pause, restart and return at least once.
5. While holding a movement input, interrupt the game: switch tabs or apps, or lock the screen. Come back, confirm the game waits for a deliberate resume, and that Pip does not keep moving afterwards.
6. Check camera control (mouse drag, right stick or touch drag) and that landing spots are readable in mid-air.
7. Reload the page and confirm the same eight crests are shown.

Extra steps per row:

- **Keyboard and mouse:** use a physical keyboard and mouse on the PC.
- **Controller:** use a physical Xbox or PlayStation pad. The session table must show the pad with mapping `standard`. Disconnect and reconnect it once during play and check that input recovers.
- **iOS Safari and Android Chrome:** play in portrait and in landscape, rotating at least once mid-course. Check multitouch cancellation: hold the move control, add a second finger, then lift both, or slide off the control. Nothing should stay held.

A **P0** is launch-stopping, loses durable progress, or softlocks. A **P1** breaks gameplay correctness or the mandatory journey (see the [roadmap](../STARSTEP-Roadmap.md)). Record every defect with severity, device, steps and a screenshot or video. Any P0 or P1 blocks M1. A fix creates a new candidate that needs the automated gate, soak and the affected human runs again.

## Audible background-audio check

Do this on the PC with speakers or headphones, and repeat steps 2–4 on one phone.

1. Start the game and confirm you hear the jump and coin sounds.
2. Trigger a sound and switch to another tab (on a phone, switch apps) while it plays. The output must go silent at once.
3. Wait about 5 seconds and come back. There must be no sound, and the game must wait for you to resume.
4. Resume and jump. Sound returns.
5. Pause, select Sound off, resume and jump: silence. Hide the tab and return, resume, and jump: still silent. Select Sound on: sound returns.

## Recording results

Fill one row per device in the device matrix and attach this record:

| Field | Value |
|---|---|
| Candidate | `c06ff71c94387912557a25b7dfbd367e0e76e365` |
| Device, OS, browser and versions | |
| GPU (from the session table) | |
| Viewport and orientations | |
| Controller model and mapping | |
| Network and settings | |
| Date and tester initials | |
| Session IDs (from `/__m1-harness/`) | |
| Title/start | Pass / fail and notes |
| All 8 crests, gates, return, reload | Pass / fail; deaths and retries |
| Camera and landing readability | Pass / fail and notes |
| Pause, restart, hub, interruption, storage | Pass / fail and notes |
| Audible background check | Pass / fail / not run |
| Defects | ID, severity, steps |

On phones, the per-course frame p95 values in the session table are the mobile frame-time measurements the budget needs (target p95 at most 40 ms). Phone cold-load times over home Wi-Fi are not the GDD's 10 Mbps / 100 ms profile; record them as measured.
