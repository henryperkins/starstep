# M2 Stage 6 human graybox matrix

**Status: closed by owner waiver on December 11, 2026. Not completed.** One partial keyboard-and-mouse session ran, on the earlier candidate `31c085f`. No session ran on the signed SHA `61adf95`. The owner waived every remaining row, the uncoached measures and the denied-storage session when signing the [graybox freeze](m2-graybox-freeze.md). The waivers are not passes of the [test kit](m2-graybox-test-kit.md) checklist.

The original exit condition was every row complete with no open P0/P1 control, save, camera, or traversal defect, followed by the owner's review of this matrix, [`m2-camera-hud-review.md`](m2-camera-hud-review.md), and the verify summary. That condition was not met. The freeze was signed on the automated gate, the agent review of the HUD captures, and the waivers below.

| Modality | Orientation | SHA | Device, OS, browser | Viewport | Input / controller mapping | Save outcome | Retries / deaths | Blockers | Captures | Harness session | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Keyboard and mouse | Desktop | `31c085f` | Windows x64 desktop, GTX 1070, Chrome 158 (session labelled `desktop-keyboard-mouse-incognito`) | 1250 × 903, then 1920 × 911 | Keyboard and mouse: 149 key and 23 pointer events | No save warning | None recorded; health 8 at every recorded mode change | None recorded | None | `d8cd2b4f-bffe-46fe-85f5-dc6e48133bd4` | **Partial.** About 90 seconds in Skykeep from Start on December 11, 16:16–16:17 UTC, including two pauses: one crest (`keep-courtyard`). No gate, course entry, checkpoint, mastery, portal, Journal, reload or menu-key check. The rest is waived. |
| Physical standard controller | Desktop | | | | | | | | | | Not run. Waived by the owner. |
| iOS Safari | Portrait | | | | | | | | | | Not run. Waived by the owner. |
| iOS Safari | Landscape | | | | | | | | | | Not run. Waived by the owner. |
| Android Chrome | Portrait | | | | | | | | | | Not run. Waived by the owner. |
| Android Chrome | Landscape | | | | | | | | | | Not run. Waived by the owner. |
| Denied storage (one modality) | Any | | | | | | | | | | Not run. Waived by the owner. |

The session record is a local, git-ignored artifact under `artifacts/game-qa/31c085f05aaaeebd6386be3768e9067a08f80afe-device-sessions-2026-12-11T15-52-56.679Z/sessions/` in `C:\Users\htper\starstep-worktrees\m2-stage6-remediation`. The recorder is read-only and does not judge pass or fail.

The same harness recorded five other page loads on `31c085f`. None is a session: an automated preflight, one desktop load with no input, and three iPhone Safari loads that were hidden after 0.7, 3.1 and 3.3 seconds with no input and before the title appeared. A harness served `453b4e4` for twelve hours on December 11 and recorded nothing.

## Uncoached measures

Not measured. Waived by the owner. The one session above did not time them, and the recorder does not identify the tester.

| Modality | First movement | Gate discovery | First summit | Stuck points |
| --- | --- | --- | --- | --- |
| Keyboard and mouse | Not measured | Not measured | Not measured | Not recorded |
| Physical controller | Not measured | Not measured | Not measured | Not recorded |
| iOS Safari | Not measured | Not measured | Not measured | Not recorded |
| Android Chrome | Not measured | Not measured | Not measured | Not recorded |

## Defects

No defect was reported from the partial session.

| ID | Severity | Modality | Steps | Capture | Status |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## Checks that still need a person

The waivers leave these open. They are not closed by the freeze.

- Whether the gate-direction cue appears early enough for an uncoached player.
- Timber Trail braking after Continue, and recovery from a missed jump.
- HUD and touch-control visibility on real devices, including the items the [camera review](m2-camera-hud-review.md) marks as not confirmed on a device.
- Start-up and play on iOS Safari and Android Chrome, in both orientations.
- A physical controller in every menu, with a disconnect and reconnect during play.
- A denied-storage session on a real browser.
