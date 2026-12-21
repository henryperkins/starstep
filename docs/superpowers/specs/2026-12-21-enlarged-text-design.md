# STARSTEP · Enlarged text: the journal, reward card and credits fit the room they have

**Status** · Approved by the owner on 2026-12-21, with the instruction to write it up, plan it and build it. Line numbers are as of `c27e2f9`. Unless a longer path is given, files are under `src/components/game/`.

**Size** · Medium: styles for four cards, two small markup wrappers, one change to arrow-key scrolling, and a browser check that stays in the project.

## Why

Two records leave enlarged text open: `docs/zones/Full-course-production.md:147` and `docs/zones/Records/74a1c21-f38bd5cb/Browser-checks.json:974`. Players who raise their browser's text size, or zoom a phone, lose words and buttons on the journal, the crest reward card and the credits.

The owner gave no reason for doing it now. This design assumes the aim is to close the finding before the 16-crest game goes out.

Measured at four text sizes on eight screens, in emulated Chromium:

| Card | What goes wrong |
|---|---|
| Journal | Worst. At 125% on a sideways phone "Try next" is cut and "Meadow" runs outside its button. At 150% the course names are cut too, and neither touch nor the wheel can bring them back, because only the list scrolls. |
| Reward card | At 150% on small sideways phones, Continue and Return drop below the edge. With a failed save it starts at 125% on the smallest. |
| "Progress not saved" prompt | At 125% on every sideways phone the choices no longer fit, and the prompt opens scrolled past its own title. |
| Credits | At 150% on the smallest sideways phone, Next and Skip are partly below the edge. |

At normal text nothing is cut on any of the eight screens.

The cause is shared. The text is sized in `rem`, which grows with the player's setting. The layouts are picked by screen size in pixels, which does not.

## Decided by the owner

The owner approved this as a whole:

1. **Each card responds to the room its text has.** Chosen over more screen-size rules and over capping the text size.
2. **Reward card and prompt.** Buttons stay on screen. The winged crest shrinks first, then the words scroll. The card gets no wider, so Pip stays visible. On short screens the prompt's three choices sit side by side, and it opens at its title.
3. **Journal.** The title and Back stay put, and everything below scrolls as one page. Course names wrap to a second row when needed.
4. **Credits.** The logo and landmark pictures shrink first, so the buttons stay on screen.
5. **Arrow keys and controllers** scroll these cards as well as moving between buttons.

## Goals

- At 125% and 150% text, and at 130% and 150% phone zoom, nothing is cut off, and the reward, prompt and credits buttons are always on screen. That includes Retry save on the reward card.
- At 200%, everything can be reached by touch, mouse, keyboard and controller.
- Normal text looks exactly as it does now.
- A repeatable check stays in the project, and the open finding is updated.

## Non-goals

- The ordinary 11-crest game, which keeps its cards, markup and key handling.
- The "Before" side of the comparisons, which stays as recorded.
- The pause, victory and collection screens. They lose nothing at 150%.
- The title screen, settings and in-play display. They have not been checked.

## Anti-goals

The change fails, even if it works, if it caps or undoes the player's text size, covers more of Pip, puts one scrolling area inside another, or lets a player press a choice they cannot see.

## Approaches

1. **Lay each card out by the room it has, measured in the player's own text size** (chosen). One set of rules covers the browser's text setting, page zoom, split screens and safe areas, because all of them only change how much text fits.
2. **More screen-size rules.** Smallest change to the styles, but each rule covers one combination of screen and text size, and the next combination breaks again.
3. **Cap the text size on these cards.** Ruled out. It overrides the setting the player chose, on the screens they need it for.

## Calls made in this design

| Call | Reason |
|---|---|
| Where a card can simply give way (the crest shrinks, then the words scroll), it does so by its content, with no size threshold. | It then changes nothing until something would be cut, on any screen. |
| Thresholds, in `rem`, are used only where the arrangement changes: the prompt's choices side by side, and the journal as one page. | These cannot be decided by content alone. The thresholds sit below every normal-text measurement. |
| When even that leaves too little space for words, as at 200% on a sideways phone, the whole card scrolls and the buttons go with it. | A two-line reading window above fixed buttons is worse than one page. |
| Every prompt in the 16-crest game gets the prompt layout, including "Restart course?" and "Return to Skykeep?". | They are the same card. |
| Up and Down scroll while there is more to read that way, then move between buttons. | This is how the journal already behaves. |
| A crest that cannot be saved because of another tab, or a damaged save, shows a longer warning under the buttons. That card is covered too. | It is the same card, and it was not in my first measurements. |

## Left to the builder

- The exact thresholds, and how small the crest, logo and landmarks may get before they are hidden.
- Whether choosing a course should bring its list into view when the journal is one page.

## How we will know it works

- A browser check opens each card in the 16-crest game and fails on lost words, words outside their button, or a button off screen, at the sizes in Goals. It fails today.
- The same check reaches everything at 200% by touch, wheel, keys and an emulated controller.
- Screenshots of these cards at normal text match before and after, on all eight screens, in the 16-crest game and the ordinary one.
- Unit tests cover the choice between scrolling and moving.
- The results are recorded against the open finding. Real phones and a real controller remain to be checked by hand.
