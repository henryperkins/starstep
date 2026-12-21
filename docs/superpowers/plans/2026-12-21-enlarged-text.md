# Enlarged Text Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep every word and button on the journal, reward card, prompts and credits within reach when a player enlarges their text.

**Architecture:** When one of these cards opens, resizes or changes its words, a small hook measures it. If nothing is cut, the card is left exactly as it is. Otherwise the hook sets `data-crowded` on the dialog, first `"art"` (pictures give way), then `"words"` (buttons stay put, words scroll), and one stylesheet holds the compact arrangements for those two values.

**Tech Stack:** React 19, plain CSS next to the components, `node --test`, Playwright with the preinstalled Chromium.

**Spec:** `docs/superpowers/specs/2026-12-21-enlarged-text-design.md`

## Global Constraints

- Only the 16-crest game's "After" cards change. The 11-crest game and the "Before" comparison side keep their markup, look and key handling. The gates are the existing treatments: `prize` (reward), `panels` (prompts), `book` (journal), `credits` (credits).
- Normal text looks exactly as it does now on 844×390, 667×375, 640×360, 640×400, 390×844, 360×800, 320×568 and 1280×800. The other-tab reward card on the four sideways screens is the one exception.
- At 20 and 24 px text on those screens, and at 16 px on 649×300, 300×649 (130% zoom), 563×260 and 260×563 (150% zoom): nothing is cut, and the reward, prompt and credits buttons are on screen, Retry save included.
- At 32 px text on those screens: every word and button is reachable by touch, wheel, keys and an emulated controller.
- Never cap the text size, widen the reward card, or nest one scrolling area in another.
- Buttons stay at least 44×44 px.
- No new dependencies. Files live in `src/components/game/` unless a path is given.

## Review Focus

1. Rotating the phone, or changing the text size, while a card is open: the card fits the new room at once. (Task 3)
2. A retry succeeds while the card is crowded, so the warning disappears: the card returns to its usual arrangement and a button still has focus. (Task 3)
3. The long other-tab warning on the reward card and prompt. (Task 3)
4. The Timber Trail reward card, which has its own width and 14 px buttons: its text still grows, and nothing is cut. (Task 3)
5. Switching to "Before" while a card is crowded: no compact styles are left behind. (Task 4)

---

### Task 1: Scroll first, then move

**Files:**
- Modify: `src/game/menu.ts`, `dialog-menu.ts`
- Test: `src/game/tests/interface/menu.test.ts`

**Interfaces:**
- Produces: `scrollStep(box: { scrollTop: number; scrollHeight: number; clientHeight: number }, dir: -1 | 1, covered = 0): number`. Pixels one press should scroll, signed by direction, or 0 when nothing more lies that way.
- Produces: `data-menu-scroll="then-move"` on a text region. Up, Down, Page keys and the D-pad scroll it while there is more that way, then move between buttons.

- [ ] **Step 1: Write the failing test** in `menu.test.ts`

```ts
it("scrolls a card's text while there is more that way, then lets the arrows move on", () => {
  const words = { scrollTop: 0, scrollHeight: 300, clientHeight: 100 };
  assert.equal(scrollStep(words, 1), 80);
  assert.equal(scrollStep(words, -1), 0);
  assert.equal(scrollStep({ ...words, scrollTop: 200 }, 1), 0);
  assert.equal(scrollStep({ ...words, scrollTop: 199.4 }, 1), 0, "a fraction of a pixel is not more to read");
  assert.equal(scrollStep({ ...words, scrollTop: 200 }, -1), -80);
  assert.equal(scrollStep(words, 1, 40), 48, "a button resting on the text covers part of the window");
  assert.equal(scrollStep({ scrollTop: 0, scrollHeight: 100, clientHeight: 100 }, 1), 0);
});
```

- [ ] **Step 2: Run it.** `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test src/game/tests/interface/menu.test.ts` fails: `scrollStep` is not exported.
- [ ] **Step 3: Implement `scrollStep`.** One press moves `Math.ceil((clientHeight - covered) * 0.8)`. One pixel or less left counts as the end, as `scrollPanel` does today.
- [ ] **Step 4: Use it in `scrollPanel(root, dir)`.** Pick the first `[data-menu-scroll]` in `root` that `scrollStep` can move in either direction, else the first one, because a crowded card scrolls in a different place. `covered` is the region's computed `scroll-padding-bottom`. Return `false` at the end of the text for a `"then-move"` region, and for the journal under its existing rules, including the Back exception. Every other panel keeps returning `true`.
- [ ] **Step 5: Run the test and `npm run typecheck`.** Both pass.
- [ ] **Step 6: Commit** `Let arrow keys scroll a card's text before moving on`

### Task 2: The check, failing

**Files:**
- Create: `scripts/enlarged-text-check.mjs`, `scripts/enlarged-text/cards.mjs`, `scripts/enlarged-text/read-card.mjs`
- Test: `scripts/enlarged-text-check.test.mjs`
- Modify: `package.json` (`"check:text": "node scripts/enlarged-text-check.mjs"`), `scripts/README.md`

**Interfaces:**
- Produces: `faults(reading, rule): string[]` from `enlarged-text-check.mjs`. `rule` is `"normal" | "held" | "reach"`. A reading is `{ crowded: string | null, title: boolean, lost: string[], spilled: string[], overlaps: string[], buttons: { action: string, shown: number, width: number, height: number }[], pinned: boolean }`, where `shown` is the percentage on screen as opened and `pinned` is true for reward, prompt and credits.
- Produces: `npm run check:text -- [--url <running game>] [--only <card>] [--shots]`. Without `--url` it starts its own development server on a free port and stops it. It writes `report.json` under `artifacts/game-qa/enlarged-text/<time>/` and exits 1 on any fault.

- [ ] **Step 1: Write the failing tests** for `faults`

```js
const good = { crowded: null, title: true, lost: [], spilled: [], overlaps: [], pinned: true,
  buttons: [{ action: "continue", shown: 100, width: 200, height: 48 }] };
test("a card with everything in place has no faults", () => {
  for (const rule of ["normal", "held", "reach"]) assert.deepEqual(faults(good, rule), []);
});
test("normal text must leave the card in its usual arrangement", () => {
  assert.match(faults({ ...good, crowded: "words" }, "normal").join(), /compact at normal text/);
  assert.deepEqual(faults({ ...good, crowded: "words" }, "held"), []);
});
test("enlarged text keeps the title and the pinned buttons on screen", () => {
  const below = { ...good, buttons: [{ ...good.buttons[0], shown: 60 }] };
  assert.match(faults(below, "held").join(), /continue is 60% on screen/);
  assert.deepEqual(faults({ ...below, pinned: false }, "held"), [], "journal buttons may scroll");
  assert.deepEqual(faults(below, "reach"), [], "at 200% it only has to be reachable");
  assert.match(faults({ ...good, title: false }, "held").join(), /opens past its title/);
});
test("words lost, outside their button or on top of each other are faults at every size", () => {
  for (const rule of ["normal", "held", "reach"]) {
    assert.match(faults({ ...good, lost: ["Try next"] }, rule).join(), /lost: Try next/);
    assert.match(faults({ ...good, spilled: ["Meadow"] }, rule).join(), /outside its button: Meadow/);
    assert.match(faults({ ...good, overlaps: ["a x b"] }, rule).join(), /overlap: a x b/);
  }
});
test("buttons stay big enough to tap", () => {
  assert.match(faults({ ...good, buttons: [{ ...good.buttons[0], height: 40 }] }, "held").join(), /continue is 200x40/);
});
```

- [ ] **Step 2: Run** `node --test scripts/enlarged-text-check.test.mjs`. It fails: no such module.
- [ ] **Step 3: Implement `faults`** and the runner. `cards.mjs` opens each card by playing, never by injecting state, except Timber Trail, whose crest needs a qualifying run: its attribute is set on an open reward card.

  | Card | States |
  |---|---|
  | reward | failed save, final crest with failed save, saved, unconfirmed, other tab, Timber Trail |
  | prompt | failed save, unconfirmed, other tab, "Restart course?" |
  | journal | failed save, unconfirmed, fresh, Crown page, Left to find |
  | credits | both pages |

  `read-card.mjs` takes the reading in the page. A word is lost when less than 90% of its line can be brought on screen by scrolling.
- [ ] **Step 4: Add the 200% walk.** For each card at 32 px, record which words come on screen while pressing ArrowDown, ArrowUp and ArrowRight, then again with a stubbed `navigator.getGamepads`. Then drive the wheel and a touch drag over the text. Any word never seen is a fault named with its input.
- [ ] **Step 5: Run** the unit tests: pass. Run `npm run check:text`: it exits 1 and lists the faults in the spec's table. Keep that report as the "before" evidence.
- [ ] **Step 6: Commit** `Add a check for enlarged text on the game's cards`

### Task 3: Reward card and prompts

**Files:**
- Create: `card-fit.ts`, `card-fit.css`
- Modify: `src/game/menu.ts`, `game-menu.tsx`, `rewards.tsx`, `production.css` (lines 253, 343, 378, 688), `comparison.css` (lines 116, 124, 134, 211)
- Test: `src/game/tests/interface/menu.test.ts`, `scripts/enlarged-text/cards.mjs`

**Interfaces:**
- Produces: `crowded(card, rem): boolean` in `menu.ts`, with `card: { right: number; bottom: number; buttons: { right: number; bottom: number; spills: boolean }[]; lists: { clientHeight: number; scrollHeight: number }[] }`.
- Produces: `useCardFit(ref: RefObject<HTMLElement | null>, active: boolean): void` in `card-fit.ts`. It imports `card-fit.css`.
- Produces: `.card-words`, a wrapper around a card's text that has no box (`display: contents`) unless the card is crowded.

- [ ] **Step 1: Write the failing test** in `menu.test.ts`

```ts
it("crowds a card only when a button is cut, a label leaves its button, or its list is a few lines", () => {
  const button = { right: 300, bottom: 200, spills: false };
  const card = { right: 320, bottom: 220, buttons: [button], lists: [] };
  assert.equal(crowded(card, 16), false);
  assert.equal(crowded({ ...card, buttons: [{ ...button, bottom: 221 }] }, 16), false, "one pixel is rounding");
  assert.equal(crowded({ ...card, buttons: [{ ...button, bottom: 222 }] }, 16), true);
  assert.equal(crowded({ ...card, buttons: [{ ...button, right: 322 }] }, 16), true);
  assert.equal(crowded({ ...card, buttons: [{ ...button, spills: true }] }, 16), true);
  assert.equal(crowded({ ...card, lists: [{ clientHeight: 95, scrollHeight: 400 }] }, 16), true);
  assert.equal(crowded({ ...card, lists: [{ clientHeight: 95, scrollHeight: 95 }] }, 16), false, "a short list needs no more");
  assert.equal(crowded({ ...card, lists: [{ clientHeight: 146, scrollHeight: 400 }] }, 16), false, "the least room at normal text today");
  assert.equal(crowded({ ...card, lists: [{ clientHeight: 146, scrollHeight: 400 }] }, 32), true, "room is counted in the player's text");
});
```

- [ ] **Step 2: Run it.** It fails: `crowded` is not exported. Implement it with a list floor of 6 rem, and run it again: pass.
- [ ] **Step 3: Implement `useCardFit`.** After every render, and when the room changes size, try no attribute, then `data-crowded="art"`, then `"words"`, and stop at the first that is not `crowded`. Decisions the tests do not show:
  - Watch the room (`.game-menu-position` or `.ending-view`) with a `ResizeObserver`, never the card, whose size this changes.
  - Skip buttons inside a region that is scrolling at that moment.
  - Keep each region's scroll position. Reset the dialog's own to 0, because opening focus may have scrolled it past the title.
  - If `"words"` is still crowded, bring the focused button into view.
  - Remove the attribute when `active` becomes false.
- [ ] **Step 4: Add the markup.** In `rewards.tsx`, for `engraved` only, wrap the plate and the save notice in `<div className="card-words" data-menu-scroll="then-move">`. A long warning (`!named && hud.saveWarning`) goes inside too, with `data-below` on the wrapper, and is drawn under the buttons as now by `order`. `data-menu-default` then also marks the first button, so focus still opens there. The button row gets `data-menu-row`. `ConfirmCard` does the same around its heading and paragraphs when `panels` is on. Change the listed `>` selectors so they still match inside the wrapper.
- [ ] **Step 5: Write the compact styles** in `card-fit.css`, all under `[data-crowded]`:
  - `art`: the crest shrinks to no less than 1.25 rem high.
  - `words`: the crest is hidden, `.card-words` scrolls, and the button row stays. Buttons are at least 44 px, and sit two across, or one when a column would be under 4.75 rem.
  - `words`, reward: the save words get the notice's frame, and Retry save rests at the bottom of the text window at full width.
  - `words`, prompt: the choices share a row and wrap when they must.
- [ ] **Step 6: Call `useCardFit(menu.ref, …)`** in `GameMenu` for the reward card (`prize`) and prompts (`panels`).
- [ ] **Step 7: Add the open-card checks** to the script: rotate 844×390 to 390×844 at 24 px, change text from 16 to 24 px, and let a retry succeed. Each must match a freshly opened card's reading and keep a focused button.
- [ ] **Step 8: Run** `npm run check:text -- --only reward,prompt`: no faults. `npm run test:game` and `npm run typecheck`: pass.
- [ ] **Step 9: Commit** `Fit the reward card and prompts to enlarged text`

### Task 4: Journal

**Files:**
- Modify: `game-menu.tsx`, `campaign-journal.tsx`, `card-fit.css`, `scripts/enlarged-text/cards.mjs`

**Interfaces:**
- Consumes: `useCardFit`, `data-crowded`, `data-menu-scroll`.
- Produces: `.journal-body[data-menu-scroll]` around the save notice and `<CampaignJournal>`, with no box unless crowded. It is always rendered for the 16-crest journal, so switching Before/After keeps the chosen page.

- [ ] **Step 1: Run** `npm run check:text -- --only journal`. It fails on the course names, "Try next" and the list.
- [ ] **Step 2: Add the wrapper,** and include the journal (`book`) in the `useCardFit` call.
- [ ] **Step 3: Write the compact styles.** The title row stays and may wrap. `.journal-body` is the only scrolling part. Map and list sit side by side when there is 22 rem or more, otherwise one above the other. The five courses share one row when each has room for its name, otherwise three and two, or two across under 9.75 rem. The notice's Retry drops below its words when they have under 8 rem.
- [ ] **Step 4: Bring the heading into view when a course is chosen** (`scrollIntoView({ block: "nearest" })`), for `book` only and never on opening.
- [ ] **Step 5: Add a check** that switches to "Before" while the journal is crowded and expects no `data-crowded`.
- [ ] **Step 6: Run** the journal check: no faults.
- [ ] **Step 7: Commit** `Fit the journal to enlarged text`

### Task 5: Credits

**Files:**
- Modify: `victory.tsx`, `card-fit.css`

**Interfaces:**
- Consumes: `useCardFit`, `data-menu-scroll="then-move"` on `.ending-sheet` when `printed`.

- [ ] **Step 1: Run** `npm run check:text -- --only credits`. It fails on the buttons.
- [ ] **Step 2: Implement.** `art`: the logo shrinks to no less than 1.25 rem, then the landmarks to no less than 1.25 rem. `words`: both are hidden, the names scroll and the buttons stay.
- [ ] **Step 3: Run** the credits check: no faults.
- [ ] **Step 4: Commit** `Fit the credits to enlarged text`

### Task 6: Prove normal text is unchanged, and record it

**Files:**
- Create: `docs/verification/m3-enlarged-text.md`, `docs/verification/evidence/m3-enlarged-text/`
- Modify: `docs/zones/Full-course-production.md:147`, `docs/verification/README.md`, the spec's status line

- [ ] **Step 1: Compare pictures** of every card at normal text, scene hidden, between `c27e2f9` and this branch: 16-crest "After", "Before", the older comparison, the comparison switch, and the 11-crest game. Expected: identical, except the other-tab reward card on the four sideways screens.
- [ ] **Step 2: Run** `npm run check:text`, `npm run check:game`, `npm run test:lib`, and `npm run test:scripts`. The script suite already fails 20 tests on an untouched checkout; expect the same 20 and no others.
- [ ] **Step 3: Build** the 16-crest game in an isolated copy and run the check against the built files.
- [ ] **Step 4: Write the record** with before and after pictures, the numbers, and what still needs a real phone and controller. Update the open finding. Leave the archived `Browser-checks.json` as it was recorded.
- [ ] **Step 5: Commit** `Record the enlarged-text results`
