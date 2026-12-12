# M2 Stage 6 human graybox test kit

This kit covers the Stage 6 checks that need people and physical hardware: keyboard and mouse, a physical standard controller, physical iOS Safari, and physical Android Chrome, with each phone in both orientations. Record results in the [graybox matrix](m2-graybox-matrix.md). Emulated, scripted, or fixture-posed runs do not count here.

**Candidate** — use the remediated SHA from the passing local `npm run verify:m2` summary. A defect fix creates a new SHA, so it requires the automated gate and the affected rows again. [M2 candidate readiness](m2-candidate-readiness.md)

Out of scope: Stage 8 recruitment, the 24-vs-16 campaign decision, audio sign-off, and budget ratification.

## Serving the candidate

Use the device harness exactly as described in the [M1 kit](m1-human-test-kit.md#serving-the-candidate). Pass the clean, `npm ci`-installed checkout of the candidate SHA:

```
npm run device:serve -- --candidate <clean checkout of the candidate SHA>
```

On the Windows reference PC, run the harness with the firewall-allowed Node noted in the M1 kit. Open `http://<PC address>:8095/?device=<short label>` on phones, for example `?device=iphone15-landscape`. Use `http://127.0.0.1:8095/` on the PC, because gamepads are only exposed on secure origins. The live session table is at `/__m1-harness/`. Uploads go to `artifacts/game-qa/<sha>-device-sessions-<timestamp>/sessions/`. The recorder is read-only and does not judge pass or fail.

## Before every session

- Start from a **fresh disposable save:** a private or incognito tab, kept open until the reload step is done.
- Record the SHA, device model, OS, browser and versions, viewport and orientation, controller model and mapping, settings changed, date, and tester initials.
- Capture screenshots or video only with the tester's permission. Do not record personal identifiers.
- Do not coach the tester. The facilitator stays silent until the three uncoached measures below are captured, or until the tester has been stuck for five minutes.

## Uncoached measures

Time each from the first press of `Start`:

1. **First movement:** the first deliberate move of Pip.
2. **Gate discovery:** the first time the tester reaches a gate prompt (`Enter Meadow Rise` or a `Need N crest` refusal).
3. **First summit:** the `Top of the Rise` crest card.

Note every place a tester hesitates for more than about 20 seconds, and what they were looking at.

## Playthrough checklist (each modality)

Gate thresholds are Meadow Rise 0, Ring Isles 1, and Ember Stair 3 crests. The eleven objectives:

| Course | Crests |
| --- | --- |
| Skykeep | Over the Gate · The Courtyard Trail · Lookout Lesson |
| Meadow Rise | Top of the Rise · Behind the Hedge · Meadow Reds (8 red coins) · Timber Trail (mastery) |
| Ring Isles | Last Isle · Isle Reds (8 red coins) |
| Ember Stair | The Vault · Ember Reds (8 red coins) |

1. **Title:** a fresh save shows `Start` with no crest count. Open Controls and Settings from the title, then go `Back`.
2. **Gates:** with 0 crests, interact at the Ring Isles gate. It must refuse, and the prompt reads `Need 1 crest`. With fewer than 3 crests, Ember Stair must refuse. On touch, use the `Enter` button to attempt both locked gates. Each gate must admit the tester once its threshold is met.
3. **All eleven objectives with legal input**, with no injected fixtures. The red counter must show `n/8` while a red objective is pursued, including `0/8`.
4. **Meadow checkpoints:** reach both C1 and C2 (`Checkpoint reached`). Fall once after each and confirm recovery at the most recent checkpoint.
5. **Mastery retry:** fail the Timber Trail crossing at least once, then earn it from the launch stripe.
6. **Portal and return:** use the Meadow return portal after `Top of the Rise`. Use `Return to Skykeep` from Pause and from a crest card at least once each. Use `Restart course` once.
7. **Course Journal:** open it from Pause in each course. It must open on the current course, list all eleven crests, and show `Not earned`, `Earned this session - not saved`, or `Saved` in text.
8. **Durable restoration and reload:** after several crests, reload. The title must show `Continue` with the saved count, and Skykeep's facade seals must match the saved crests.
9. **Denied storage (one session):** use Safari private mode where it blocks storage, or a browser setting that blocks site data. Earn a crest. The card must say `Not saved yet`, the HUD must show the save chip with `Retry save`, and `Return to Skykeep` must offer `Stay / Retry save / Return with warning`. Never label a pending crest saved.

Extra steps per modality:

- **Keyboard and mouse:** physical keyboard and mouse. Use Tab, Enter, Escape and the arrow keys in every menu. In the denied-storage session, click `Retry save` while exploring, then move and jump immediately with the keyboard.
- **Controller:** a physical Xbox or PlayStation pad, shown with mapping `standard` in the session table. Use the D-pad, south (select) and east (back) in every menu. Scroll the Journal through `Ember Reds` and Controls through `Reset camera` with the D-pad. Press east and verify focus returns to the action that opened the panel. Hold south through a menu close and confirm nothing else activates. Disconnect and reconnect once during play.
- **iOS Safari and Android Chrome:** play in portrait and landscape, rotating at least once mid-course and once with Pause open. Hold the stick while adding a second finger to jump, then lift both. Nothing may stay held. Every control must be reachable without stretching.

## Defects

A **P0** is launch-stopping, loses durable progress, or softlocks. A **P1** breaks gameplay correctness, a control, save, camera or traversal requirement, or the mandatory journey. Record every defect with severity, modality, steps, and a capture. Any open P0 or P1 in controls, saves, camera, or traversal blocks the freeze.

Rules: never tune from a single outlier, and never inject fixtures, poses, or debug input during a counted session.
