# STARSTEP · Crest celebration: the crest lands in Pip's paw

**Status** · Approved by the owner on 2026-12-21, with the instruction to implement it now. Implemented on branch `crest-celebration`. See the [verification record](../../verification/m3-crest-celebration.md) for results. Amended after the review of `2051f6c`, see [After the review](#after-the-review). Line numbers are as of `c27e2f9`. Unless a longer path is given, files are under `src/game/`.

**Size** · A small change: runtime code on top of Pip's existing salute, its tests, and new comparison captures. Pip's model file does not change.

## Why

Two records leave the crest celebration open. The browser check record lists "The crest pickup flash can remain above Pip on the held award frame" (`docs/zones/Records/74a1c21-f38bd5cb/Browser-checks.json:976`), and the full-course production note says the same (`docs/zones/Full-course-production.md:147`). Crest pickups use the same pickup sparkle as coins (`render.ts:1852-1854`). That sparkle is timed by the presentation clock, which stops while the crest card is up (`presentation.ts:41`). So the sparkle freezes on its first frame above Pip for as long as the card is up, then plays its flight after Continue, over the next foothold.

The owner chose to finish the celebration rather than only fix the sparkle: the crest Pip earned becomes the celebration. No reason was stated. This design assumes the aim is to make earning a crest feel like a moment of its own.

## Decided by the owner

1. **The crest moment.** The touched crest flies into Pip's paw and is held up through the salute. Chosen over fixing only the frozen sparkle.
2. **One paw, the left.** Pip's paws reach only cheek height, so a two-paw hold leaves the crest floating above the hat.
3. **Keep it up.** While the crest card is up, Pip holds the raised crest, turned to the player, until the player picks Continue or Return. Chosen over lowering the crest to Pip's side or stowing it in the coat's compass.
4. **Built in the game's code** on top of the existing salute (see Approaches).

The [storyboard](https://new.express.adobe.com/id/urn:aaid:sc:US:4c15b4c4-39b8-48f3-b2c1-612c57adedfb) shows each beat and the options. Its frames come from a throwaway render of Pip's production model and salute, not from the game.

## What the player sees

| Beat | When | What happens |
|---|---|---|
| Touch | 0 s | The crest Pip touched is replaced by an identical crest at the same spot. The crest card appears as today. |
| Catch | about 0.25 s | The crest hops into Pip's rising left paw and shrinks to paw size. |
| Hold it up | from about 0.7 s | The salute plays through both lifts and stops on the second. Pip stays turned to the player with the crest raised. The streamers play as today. |
| Card closes | first frame of play | The crest is gone. Pip faces the path at once, as Pip does today when Continue cuts the salute short. The arms blend down over the existing tenth of a second. |

With reduced motion there is no flight, no sparkle and no turn (Pip never turns under reduced motion, `art/courier.ts:305`). Pip shows the existing still raised pose, seen from behind, with the crest already in the left paw. Where Pip would hide the crest, the arm and the crest lean to the side ([After the review](#after-the-review)).

The moment is the same whether the save is pending, failed or done. The crest is earned on touch, and the card reports the save as it does today.

## Goals

- The four beats above, in the new ("After") path.
- No crest sparkle frozen over Pip, and nothing replays after the card closes.
- Every frame reads as a still, including the held frame.

## Non-goals

- The original ("Before") path, which stays as recorded, frozen sparks included.
- Pip's model file (`public/assets/hero/pip.glb`: 348,208 bytes, 27 joints, 18 clips).
- The far cirrus and foliage motion samples listed with the same finding.
- The crest card itself, the camera and the streamers. The review made one exception, the card's width in landscape.
- Review combinations with the crest moment switched off. Crest pickups there keep today's sparkle.
- The enlarged-text findings, which get their own design.

## Anti-goals

The change fails, even if it works, if it delays input or the card's buttons, moves the camera, leaves anything over the next foothold after the card closes, or looks like "saved" while a save is pending or has failed.

## Constraints

- No input delay and no camera change. Continue and Return work on the first frame, as today.
- The crest and the paw must stay in step. The catch is timed by the salute's own clock (the frame time capped at 0.05 s that drives Pip while the card is up, `render.ts:1612`), not by the stopped presentation clock.
- Reduced motion stays still.
- Review in play at all reward heights, including with a pending write (row A16 in `docs/zones/Shared-assets.md`).

## Approaches

1. **Runtime code on top of the existing salute** (chosen). A copy of the crest model flies into Pip's left paw and follows it. Pip's salute holds on its second lift while the card is up. Pip's model file is untouched.
2. **New animation data in Pip's model file**: a held salute plus a point to attach the crest. Ruled out. The file has 1,792 bytes left of its 350,000-byte budget, and the recorded decision keeps its current size, joints and clips.
3. **A flat picture of the crest pinned over the paw.** Ruled out. It would not match the scene's lighting and shadows, and it could not pass behind Pip's head or hat.

## Calls made in this design

| Call | Reason |
|---|---|
| The crest moment belongs to the existing "Crest celebration" switch (`salute`). The held turn applies only when "Pip's salute" (`turn`) is also on. With `turn` off, Pip holds the raised crest facing the path. The descriptions of both switches (`production.ts:105-106`) are updated to match. | Each switch keeps one meaning in the comparison. |
| Crest pickups add no pickup sparkle while the crest moment is on. Coin sparkles are unchanged. | The crest's own flight is the pickup effect. Dropping the sparkle removes both the freeze and the replay. |
| Hold on the second lift of the salute, at clip phase about 0.61 (about 0.7 s in). | The whole gesture plays, and the turn is still at full there. It starts easing back only after phase 0.713. |
| The held crest is about 0.62 of the world crest's size, centred just past the left paw. | Taken from the storyboard, where it reads from both the player's view and the play camera. |
| The crest disappears however the card closes: Continue, Return, Pause or a lost graphics context. It also goes with any course change. | Nothing may be left over the next foothold. |
| While Return waits for confirmation, Pip keeps holding the crest. | The card's choice is still open. |

## Left to the builder

- The flight path and easing, and whether a small gleam marks the catch. A gleam must finish within the flight.
- How the crest follows the paw (as a child of the paw bone, or copied each frame) and which module owns it.
- The exact hold frame and crest offset, if a nearby value reads better from the play camera.
- Crests taken in the air, the finale crest, and crests that turn to face the camera (`render.ts:1715-1716`) must all be caught cleanly.

## How we will know it works

- Unit tests next to `art/accents.test.ts` cover:
  - the held pose and full turn while the card is up;
  - the crest's life from touch to catch, and its removal however the card closes;
  - reduced motion placing the crest with no flight;
  - no crest sparkle while the crest moment is on, with coin sparkles unchanged.
- New paired captures for the crest celebration comparison show touch, catch, hold and the first frame after Continue. They cover landscape, portrait and desktop, at all reward heights including a pending write, plus the reduced-motion still.
- The results are recorded against the open finding in the browser check record and the production note.

## After the review

The review of `2051f6c` reproduced four faults ([results](../../verification/m3-crest-celebration.md#the-review-of-2051f6c)) and asked for each outcome below. How each is reached is a call made in the fix. The last row, and the limit on the first, come from the [check before the merge](../../verification/m3-crest-celebration.md#before-the-merge).

| Call | Reason |
|---|---|
| In landscape the crest card stops 18% of the view's height short of the middle of the picture, whatever its message or safe area, but this limit never takes it below 14.5rem. On the smallest phones the receipt and the pending notice use slightly smaller type, so the narrower card still fits. | The hold and the camera are fixed, so the card gives way. The raised crest reaches 12% of the view's height from the middle, and 18% when a 20 fps frame draws Pip three ticks past it. With a tighter limit more of the card's buttons drop below the fold, so on views under about 640 px wide, and with enlarged text, it covers part of the crest instead. |
| In the reduced-motion still, the raised arm swings to the nearer side of the picture and the crest tips 50° outward about the paw. Both follow from Pip's heading, which is fixed while the card is up, so nothing moves. With motion on and Pip turned, the hold is unchanged. | Pip never turns there, so the paw is behind the hat when Pip runs away and to the right. At the worst heading and camera pitch the crest was completely hidden. Swinging only the arm shows 17% of it, tipping only the crest 14%, and both together 74%. |
| Switching from Before to After with the card up takes back the crest's own sparkle, or its particles when "Pickup glints" is off. Coins keep theirs. | The catch claims only effects that have not been drawn yet, so the switch would bring the original fault back. |
| Turning reduced motion on during the flight puts the crest in the paw on the next frame. Turning it off again does not replay the flight. | "No flight" holds from the moment the preference is on. |
| With "Pip's salute" off, the raised crest gets the same lean with motion on, and the hold stops on the still's pose, clip phase 0.41. | Pip faces the path there too, so the hat hid the crest on the same headings. The lean is fitted to that pose. |
