# Campaign overlap disposition — simulation only

Baseline replay: the 5,460-tick eight-crest fixture. Measured by [src/game/collision.test.ts](../../src/game/collision.test.ts) on the candidate that contains this report. This is not a rendered-frame review, and it does not record an internal resolver-branch trace. Physics tuning was not changed.

Rule, applied to every body/solid intersection whose minimum overlap exceeded 0.05 world units while in play:

- The body center inside a solid is embedding.
- More than two consecutive ticks is a persistent overlap.
- A peak deeper than 0.25 is a deep overlap.
- Anything else is a harmless numerical contact.

Result: 13 episodes. All 13 are harmless numerical contacts. None embedded the center. The longest was two ticks, about 33 ms. The deepest was 0.212 world units, Meadow solid 6, one tick. The positions of the deepest episodes are the `longest` list in [alpha-replay-trace.json](alpha-replay-trace.json).

## Adversarial fixtures

| ID | Where it is proven | Disposition |
|---|---|---|
| COL-01 | `collision.test.ts` dive into the Skykeep fountain | Stops short of the far side, bonks, center stays outside |
| COL-02 | `collision.test.ts` pound onto the Skykeep floor | Grounded, overlap at or under 0.05. Not a thin platform |
| COL-03 | `collision.test.ts` diagonal velocity into the fountain corner | No embedding, no far-side tunnel, at most two axis reversals |
| COL-04 | `collision.test.ts` jump into the Ember vault lip | Upward velocity terminates and the center stays below the lip |
| COL-07 | `movement.test.ts` ledge departure and coyote window | Existing suite |
| COL-08 | `phase2.test.ts` same-wall re-kick | Existing suite; not an infinite climb |
| COL-09 | `phase2.test.ts` alternating Ember walls | Existing suite; the vault remains reachable |
| COL-11 | `collision.test.ts` and `movement.test.ts` fatal fall | Health, velocity, and crest recovery reset |
| COL-12 | `collision.test.ts` restart from inside the fountain | Velocity and action clear; center is outside |

Not claimed: COL-05 overlapping-solid traversal, COL-06 a moving platform beside a wall, and COL-10 an authored checkpoint that itself sits inside geometry. The Ring Isles rider test still covers carrying, pause, and resume. Braking, half-stick, diagonal run speed, the long-jump chord, and one jump per stalled frame are in `movement.test.ts`. Rendered inspection of the 13 ticks is still open.
