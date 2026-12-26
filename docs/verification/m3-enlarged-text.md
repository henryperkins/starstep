# M3 · Enlarged text

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

December 22, 2026 · branch `enlarged-text` from `c27e2f9e8c0a801104bf1007b8eb7d1e5bae50fb`, with main merged in at `72c8f0c31e35891d25e5312a1d5a0528c597726f`. The checks below name the commit they ran on. [Approved design](../superpowers/specs/2026-12-21-enlarged-text-design.md) · [Plan](../superpowers/plans/2026-12-21-enlarged-text.md) · [Production scope](../zones/Outstanding-production.md#1-accessible-presentation) · [Browser check record](../zones/Records/74a1c21-f38bd5cb/Browser-checks.json)

The journal, crest reward card, prompts, credits, victory and collection screens keep every word and button within reach when a player enlarges the browser's text or zooms a phone. This closes the first open finding in the browser check record (`Browser-checks.json:974`) for the emulated screens below. Real phones and a real controller have not been tried.

The change belongs to the After path of the 16-crest game. The 11-crest game and the Before comparison side keep their markup, look and key handling.

![Before and after on a sideways phone](evidence/m3-enlarged-text/sideways.jpg)

![Before and after on a small upright phone](evidence/m3-enlarged-text/upright.jpg)

Before is `c27e2f9`. After is this branch at `eba4547`.

## How it works

An open card is measured when it opens, when its words change, and when its room changes: rotation, resizing, page zoom or a new text size. If no word or button is cut, no label leaves its button, and the journal's list has room for about four lines (6 rem), nothing is touched. Otherwise `data-crowded` is set on the dialog, first `art`, then `words`, stopping at the first that fits.

| Card | `art` | `words` |
| --- | --- | --- |
| Reward | The winged crest shrinks, down to 1 rem. | The crest is hidden and the words scroll. Continue, Return and Retry save stay in place. |
| Prompt | No pictures to shrink. | The choices share a row where they fit. The words scroll if they still need to. |
| Journal | No change. | The title and Back stay, and the rest is one page. Course names wrap to three and two, or two across on the narrowest screens. |
| Credits | The logo and landmarks shrink. | Both are hidden and the names scroll. Next and Skip stay in place. |
| Victory | The shade behind the words grows with them. | The medal is hidden, and screen readers keep its description. The screen scrolls if it still needs to. |

The collection screen wraps by itself and is not measured. On a narrow page the sixteen seals wrap into two rows when they no longer fit in one. The arrow keys and controller scroll the ending when it is taller than the display. If Continue has scrolled out of sight, the first activation brings it back into view.

| File | Change |
| --- | --- |
| `src/components/game/card-fit.ts`, `card-fit.css` (new) | The measuring hook and every compact style. |
| `src/game/menu.ts` | `crowded()` decides whether something is lost. `scrollStep()` decides how far a key press scrolls. |
| `src/components/game/dialog-menu.ts` | Up, Down, Page keys and the D-pad scroll these cards while there is more that way, then move between buttons. On a crowded card, a press on a button that has scrolled out of sight only brings it back. The next press acts. |
| `src/components/game/rewards.tsx`, `game-menu.tsx`, `campaign-journal.tsx`, `victory.tsx` | Wrappers without a box of their own until a card is crowded. Choosing a course in a crowded journal brings its list into view. |
| `src/components/game/production.css`, `comparison.css` | Selectors that named direct children also match inside the wrappers. The narrowest the crest rule makes the reward card is 232 px instead of 14.5 rem, which is the same at normal text. |

## Results

`npm run check:text` opens the cards by playing and reads what a player could see and reach. It covers 844×390, 667×375, 640×360, 640×400, 390×844, 360×800, 360×640, 320×568 and 1280×800 at 100%, 125%, 150% and 200% of Chrome's text size setting, phones at 130% and 150% page zoom, and three sizes in between. At 200% it also walks through every card with the arrow keys, an emulated controller, the wheel and a touch drag.

Readings with something lost, out of readings taken. The rows marked before are from `c27e2f9` and the last row is from the review fixes at `d24c753`, both on the eight screens the check had then:

| Card | 100% | 125% | 150% | 200% | Phone zoom |
| --- | ---: | ---: | ---: | ---: | ---: |
| Reward, before | 4 of 48 | 10 of 48 | 24 of 48 | 23 of 48 | 8 of 24 |
| Prompt, before | 0 of 40 | 12 of 40 | 19 of 40 | 11 of 40 | 6 of 20 |
| Journal, before | 0 of 40 | 22 of 40 | 32 of 40 | 37 of 40 | 12 of 20 |
| Credits, before | 0 of 16 | 0 of 16 | 4 of 16 | 8 of 16 | 0 of 8 |
| **All four, after** | **0 of 144** | **0 of 144** | **0 of 144** | **0 of 144** | **0 of 72** |

The four at 100% are one state: a reward card whose save another tab has changed. Its longer warning needs 400 to 414 px, and sideways phones have 328 to 368. That card is compact at normal text too.

After that run, main was merged, and the victory and collection screens, the 360×640 display and the three sizes in between were added. A full run on the finished code at `46ea659` was stopped after 29 minutes on a busy machine, with no fault reported. So 125%, 150% and 200% on the nine displays have not had one complete run since the merge. Two shorter sweeps did finish on the same code:

- Normal text on 20 displays, 420 readings. Nothing was lost. The other-tab reward card was the only one in its compact arrangement, on six sideways phones.
- 18, 22, 26 and 28 px text on ten other displays, 840 readings. Nothing was lost.

## The production scope's evidence list

| Asked for | Result |
| --- | --- |
| The two stopped cases first | The pending-save journal and the credits lose nothing at 24 px on 640×360. The earlier failed captures stay in the browser check record. |
| 16, 20 and 24 px on the five display fixtures | All five are among the nine screens above. |
| Fresh progress, a pending crest, a saved crest, the locked Crown, thirteen crests, all sixteen, Pause credits | Each is opened by playing on from a prepared save. |
| Visible labels, reachable scroll regions and actions, horizontal fit | Part of every reading. |
| Keyboard focus return | Closing a prompt, the journal or the credits returns to the button that opened it, in sight. |
| Touch target sizes | None of the 1,245 buttons read on the five fixtures at 16, 20 and 24 px is under 44 px in either direction. |
| The live Before/After switch | Switched to Before and back on the open reward card, journal, credits, victory and collection screens. The compact arrangement and the chosen button came back each time. Prompts never show the switch. |
| Matching save bytes and game poses | The save and the game's own snapshot, with Pip's position, were the same on both sides of every switch. |

## Normal text

Every card on the player's side was photographed at 100% text on the nine screens, with the scene hidden, on main at `924e900` and on this branch at `46ea659`. Of 225 pictures, 215 are identical. Four are the other-tab reward card on sideways phones, which is the intended change. The other six differ in fewer than 100 pixels each, by at most 8 levels in 255.

The comparison was stopped there. 95 pictures of the Before side had matched too. The rest of the Before side and the 11-crest game were last compared at `b36b83f`, before main was merged. There, 797 of 808 pictures were identical, including all 40 of the 11-crest game. Eight were the intended change and three differed by 1 level in 255.

## Checks

| Command | Result |
| --- | --- |
| `npm run check:text` | The last complete run, on the review fixes at `d24c753`, passed 671 of 672. The one failure was the check's own, described below. A run on the finished code at `46ea659` was stopped after 29 minutes on a busy machine, with no fault reported. |
| `npm run check:text -- --moments` | Passed. 32 of 32, with the live switch on every screen that shows it, before the last three size fixes. |
| A finished 16-crest build | It builds from the merged code at `eba4547`. The browser check was not run against it. |
| `npm run check:game` | Passed on the merged code at `eba4547`. 818 of 818 game tests. Lint is clean there too. |
| `npm run test:lib` | Passed. 59 of 59. |
| `npm run test:scripts` | Failed as before this change. 639 of 659 passed. The same 20 tests fail on an untouched checkout of `c27e2f9`. |

New unit tests cover when a card counts as crowded and when a key press scrolls or moves on (`src/game/tests/interface/menu.test.ts`), and what the check counts as a fault (`scripts/enlarged-text-check.test.mjs`).

## Faults found on the way

A fresh review of `b36b83f` found five. Each was reproduced by the check before it was fixed.

1. Closing a compact prompt or journal could leave the pause menu's chosen button off screen. A card is now arranged before focus lands on it.
2. Arrow keys could scroll the journal's chosen button away, and Enter still pressed it. The first press now only brings it back.
3. Reopening the journal, or turning the phone, could hide the chosen button. A button that was in sight stays in sight.
4. "Save unconfirmed" lost its last letters at 150% on 360×800. A word wider than its card now counts as crowded, and the check no longer lets a line lose its end.
5. The check could not see the first three. It now fails when the button that has the focus is hidden.

"Try next" also did nothing visible when its course was already open, and Timber Trail's Retry label did not grow with the text. Both are fixed.

Merging main and adding the production scope's screens turned up four more.

1. Main's crest rule limited the reward card's width in rem, so larger text brought the card up to 44 px further over Pip. The limit is now in px.
2. At 200% on upright phones the victory screen ran off the side, and the arrow keys could not scroll it.
3. At 125% and 150% the victory label sat on the golden seals with a contrast of 1.5. The shade now follows the words, and the check asks for at least 4.5. That reading was wrong until [this correction](#victory-contrast-corrected).
4. Three sizes in between lost something: the Meadow tab at 412×915 and 22 px, the credits' names at 320×480 and 28 px, and the victory title at 568×320 and 26 px. The check keeps all three.

The check also failed once through its own fault. It held a simulated controller press for 80 ms, and a machine without a graphics card can go longer than that without drawing, so the game never saw the press. It now waits for frames.

## Pull request review

An independent review of `c0e4b4c` reproduced two collection-screen faults. At 24 px text on 360 × 640, the row of seals caused 17 px of horizontal overflow. On 320 × 568 it caused 37 px of overflow at 24 px and 103 px at 32 px. At 32 px on the latter display, Continue was completely out of sight after scrolling to the top of the card, but Enter still dismissed the screen.

Reviewed source `1cfc51d375b414d67c44aa1a5341baf704ba303d` wraps the seals according to the available width and applies the first-press focus protection to scrollable printed endings. The browser checker also measures horizontal overflow and treats missing action buttons as a fault. A visit that fails twice is recorded as a failure and the other visits can finish.

![All sixteen seals and Continue on the integrated built game at 150% text, 360 × 640](evidence/m3-enlarged-text/collection-built-360x640-150.png)

| Review check | Result |
| --- | --- |
| `npm run check:game` | 818/818 game tests, typecheck and lint passed on the review fix. |
| `node --test scripts/enlarged-text-check.test.mjs` | 8/8 passed, including missing actions and horizontal overflow. |
| `npm run check:text -- --visit "all sixteen"` | 44/44 passed, including all 43 display and text combinations and the new 200% keyboard and emulated-controller activation regression. |
| `npm run check:text -- --visit "thirteen crests"` | 89/89 passed, including enlarged-text victory with and without reduced motion, contrast and the transition to credits. The contrast part did not count, see [the correction](#victory-contrast-corrected). The first attempt was terminated externally and the retry completed. |
| `npm run build:study -- integrated` | Passed in an isolated, unlinked checkout. Built-output digest `c0ef68a71602426789b35d32180ec1d42073b341817d9e6f3a505f393144ddd3`. |
| Focused check against that integrated build | 114/114 readings passed. Checked 640 × 360, 390 × 844, 360 × 640 and 320 × 568 at 16 and 24 px. Included failed and saved rewards, the other-tab warning, prompts, fresh and pending journals, the Crown page, both credits pages, collection, rotations and focus return. Continue also passed the offscreen activation test at 32 px. Every button measured at least 44 px in both dimensions. |

The built-output check used the new checker's five visits (failed save, saved in another tab, first visit, credits and all sixteen), with its display sweep narrowed to the four fixtures above. It exercised the integrated game in Chromium, using normal game input to collect the courtyard crest from prepared saves and reading the rendered cards. The reward, journal and collection screenshots were inspected. No page or console errors were reported during the card checks.

## Victory contrast, corrected

Added on December 22, 2026 and measured on commit `fcb6315`. [PR #20](https://github.com/henryperkins/starstep/pull/20) gave each arrangement its own limit, 24% for wide windows. The fixes that followed it lowered that one to 23.4% and corrected how the check reads the count.

The victory contrast recorded above did not count. The check hides the scene to save time, so it had compared the crest count with the empty page. With the castle showing, the count was too faint at larger text in wide windows and on large upright screens. One limit, 35% of the screen's height, had stood in for shades that fade out at different heights. Each arrangement in `victory.css` now states its own:

| Arrangement | The words get their dark backing when they reach past |
| --- | --- |
| Wide, more than 520 px tall | 23.4% of the height |
| Upright | 31% |
| Sideways up to 520 px tall, and upright up to 539×745 | 35% |

Contrast right behind the count's letters with motion on, against a target of 4.5:

| Screen and text size | Old limit | Now |
| --- | ---: | ---: |
| 960×540 at 125% | 3.82 | 9.56 |
| 960×540 at 150% | 2.42 | 9.01 |
| 1024×600 at 150% | 3.66 | 9.50 |
| 1024×768 at 150% | 4.15 | 9.60 |
| 1024×804 at 150% | 4.29 | 9.65 |
| 768×1024 at 200% | 3.70 | 9.53 |

The check now averages every pixel right behind the letters. It used to squeeze the whole row into one pixel, which took in only the middle third. It reads ten screens with motion on and off, and the lowest is 8.76. It fails if a limit is set too high: 24% for wide windows, 35% for upright screens, or 45% for the two phone arrangements.

The victory, comparison and collection visits passed 155 of 155 checks. The victory visit was cut in two so that its halves could run side by side.

At normal text, the nine screens above look as they did. A comparison of 540 window sizes at normal text, with motion on and off, found the backing in these as well:

- About 540 to 960 px wide and 521 to 532 px tall.
- Squarish windows of about 540 to 630 px.
- Pages about 300 px wide and 746 to 800 px tall, and phone pages near 390×750 with a 34 px inset at the bottom.
- With reduced motion, also about 560 to 640 px wide and up to 550 px tall, and about 960 to 990 px wide and 800 to 930 px tall.

## Choices made along the way

- At 200% on the shortest sideways displays, Retry save scrolls with its warning. Continue and Return stay in place.
- The credits' pictures shrink to one small size and then hide, so there is one visible step.
- When a card opens at 200% on 480×320, 568×320 or 427×240, its title can be partly covered. It scrolls into view, and the buttons are on screen.
- Only the cut line and the thin scrollbar show that the words scroll. Watch for this in play tests.
- At larger text the victory shade dims the seals behind the words. The medal gives way when the words lack room, also for players with reduced motion.
- Under 18 em the credits put each role above its name.
- Course buttons are 41 to 42 px wide on 277 to 280 px displays at normal text, as they were before.
- Switching only "The restored court" in the comparison tool does not measure the victory screen again until it reopens.
- Main was merged into the branch instead of rebasing, because these records name commits.

## Still to check by hand

- The remainder of the full enlarged-text matrix on the integrated built game, including the thirteen-crest victory. The focused built-output checks in the pull request review passed.

- Real phones, with the browser's own text size and page zoom, and a real controller. Everything here ran in emulated Chromium.
- Safari and Firefox.
- The title screen, settings and in-play display at enlarged text. They were outside this change.
