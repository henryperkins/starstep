# The Rest of the Opening Implementation Plan

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../../scripts/README.md) for all development and testing.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quince, Handsel, Gran Russet and Burr stand in the first two lands and talk, Pip refuses Handsel's bag, and the title line, six parcel notes and one letter are in, so the owner can play the whole opening.

**Architecture:** Everything stays in the layer that Pell uses. The layer reads `Sim` after each step and never writes to it. It tells the scene who has news, who is talking and when Pip answers, through `Stage`. The scene decides who is in a land from the crests alone. The written words are React on the cards the game already has.

**Tech Stack:** TypeScript, React 19, zustand, three.js r187, `node --test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-story-opening-part-2-design.md`. Its last section says what trying the kit on `main` turned up, and how each thing was settled.

**Starting point:** `main` at `a7a9686`, with the kit's `people.patch` and `cards.patch` merged by hand. Line numbers are for `a7a9686`.

## Global Constraints

- The words and recordings don't change. The fingerprints in `script.test.ts` stay as the kit gives them.
- Nothing pauses while somebody talks. Walking away ends it. People aren't solid.
- Don't edit `sim.ts`, `input.ts`, `camera-control.ts`, `camera-lens.ts`, `save-v2.ts`, `save-events.ts`, the levels, the campaign or `review-context.ts`. `freeze-diff.mjs` must keep listing the same 8 lines. Don't update a pinned copy to make a check pass.
- The story never writes to `Sim`. The test "the game ends every tick in the same state with the story on and off" stays as it is and passes.
- Everything is behind `story` in `src/game/production.ts`, the title line, the notes and the letter included. Before is today's game.
- Everybody keeps their shadows and their detail on every setting. If something is slow, find out why and tell the owner before trading anything away.
- M2 stays at 62 files and Ember at 71, none from the story. Keep asset URLs out of any module a test imports. No new dependency.
- One test file: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test <file>`.
- Commit on `story-opening-2` only. Never push, merge, open a pull request or deploy. Never run `npm run deploy:m3`.

## What already fails

On `a7a9686`, before any change: `test:scripts` fails 20 of 673 tests, the same 20 as in the kit's `failing-before.txt`. `asset:check` and `freeze:m3` fail as the kit says. Typecheck, lint, 59 library tests, 971 game tests, both `course:check` runs and `freeze:graybox` pass.

## Files

| File | Change |
|---|---|
| `src/game/story/script.ts` | Everybody's words and places, from the kit. A button label and Pip's answer on a line. Two more introductions |
| `src/game/story/talk-rule.ts` | A talk without a repeat line |
| `src/game/story/layer.ts` | The label, the answer, everybody's recordings, what has been heard |
| `src/game/story/people.ts` | Who is in this land, the strap, Gran looking up, the height of the sign, one arrival at a time |
| `src/game/story/talk-view.ts` | Checks the way round before it turns |
| `src/game/art/courier.ts`, `courier-follow.ts`, `pip.ts` | Pip shakes his head |
| `src/game/story/open.ts`, `src/game/render.ts` | Join them up |
| `src/game/content/story-words.ts` | The written words, from the kit, and which of them a crest has |
| `src/game/story/letter.ts` (new) | Whether a letter is still to be read |
| `src/components/game/letter.tsx` (new), `story-cards.css` | The letter's page |
| `rewards.tsx`, `game-menu.tsx`, `game-overlay.tsx` | The note, the title line, and opening the letter |
| `scripts/story-check.mjs` (new), `package.json` | `npm run check:story` walks up to everybody in a real browser |

## Review Focus

1. A phone that locks, or a player who presses Escape, while the crest card or the letter is open. The letter still comes, once. (Task 6)
2. "Shake head", then running off, pausing, jumping or pressing again at once. Pip finishes or stops cleanly, and his pose doesn't stick or jump. (Task 3)
3. A crest that couldn't be saved. The warning replaces the note, the letter still comes, and choosing Stay doesn't show it twice. (Task 6)
4. One person's file is slow or fails. Everybody else still comes, and nobody waits for it. (Task 4)
5. Turning the camera, walking off or switching to Before while the picture is going the long way round. The player's move wins and nothing jumps. (Task 5)

---

### Task 1: The head start

**Files:** the kit's `models/` and `voices/`; `script.ts`, `talk-rule.ts`, `files.ts`, `people.ts`, `layer.ts`. Tests: `script.test.ts`, `talk-rule.test.ts`, `layer.test.ts`, `people.test.ts`, `shelf.test.ts`.

**Produces:** `Who = "pell" | "quince" | "handsel" | "gran" | "burr"`; `Line` with `button?: string` and `pip?: "shake-head"`; `Talk.again?`; `bubbles(talk): readonly Line[]`; six `PLACES`; ten `TALKS`.

- [x] Extend the six tests that expect Pell alone. `people.test.ts` gets a cast of its own for each land, checks where everybody stands and which way they face, and runs the shadow, finish, culling, failure and clean-up checks for all of them. `shelf.test.ts` expects 52 files. In `layer.test.ts` the stage keeps each person's news apart.
- [x] New tests: a land with two people, each with their own sign. Nobody stands close enough to somebody else for one button to mean both. Every recorded line can be reached by playing: walk each person through start, first crest and Top of the Rise, and compare what was said with the files.
- [x] Run the story tests and `npm run typecheck`. Commit.

### Task 2: What everybody says and when

**Files:** `script.ts`, `layer.ts`. Tests: `talk-rule.test.ts`, `layer.test.ts`.

**Produces:** `Stage.shake(): void` and `Stage.heard(talks: ReadonlySet<string>): void`. `heard` is called with every `news`.

- [x] Failing tests, in the real game:
  - Handsel's third line in Skykeep has "Shake head" on the button. Pressing it calls `shake` once and shows "No? And such good manners." In Meadow Rise it calls `shake` once and closes. Walking away from that bubble, or pausing on it, shakes nothing.
  - With Top of the Rise found and Gran unheard, she says her first two lines, then the crate, then the plate. Burr says "Halt." first. With a crest from beyond Meadow Rise both go straight to the newest.
  - At the spot where Pip lands in Meadow Rise, both Gran's and Handsel's recordings are asked for, each once. A line that's left out isn't asked for. A repeat line comes with its talk.
  - The sign goes while `sim.pendingConfirm` is set.
  - From the ledge above Burr, at 2.15, there's nothing to press. On Burr's own step there is.
- [x] Mark `gran/start` and `burr/start` as introductions. Give "The crest’s at the top of the Rise…" `until: "meadow-summit"`. The test about a talk's last line becomes: whatever has been found, a talk always has something left to say.
- [x] Implement in `layer.ts`. `step` is 1. Commit.

### Task 3: Pip shakes his head

**Files:** `courier.ts`, `courier-follow.ts`, `pip.ts`, `render.ts`, `open.ts`. Test: `courier.test.ts`.

**Produces:** `perform(...)` returns `play` with `{ paw, shake(): void }`; `mountPip(...)` has `shake(): void`; `World.shake(): void`.

- [x] Failing tests on the real Pip: his head goes about 30° each way (between 25 and 35) and is back where it was in under a second. Both ears swing after it, no more than 0.1 s behind. No joint below the neck moves differently. `sim.replayState()` is the same before and after. Neither idle glance adds to it: over a whole idle cycle, a shake started at any moment never turns his head past 35°, and never by more than 8° in one frame at 60 frames a second. With reduced motion it's one turn, one way, of 8 to 15°, and his ears stay still. A pause holds it. Changing land ends it. Pressing twice starts it once.
- [x] Implement as a last step in `play`, after the follow-through, with its own clock.
- [x] Join `shake` to the layer through `open.ts`. Commit.

### Task 4: People in the scene

**Files:** `people.ts`, `render.ts`, `open.ts`. Test: `people.test.ts`.

**Produces:** `sync(on: boolean, sim: Subject, time: number, yaw: number): void`, where `Subject` has the `mode`, `found`, `reducedMotion` and `player.pos` of `Sim`; `heard(talks: ReadonlySet<string>): void`; `World.heard`.

- [x] Failing tests, with the real models:
  - With `ember-vault` found, Handsel isn't in either land, none of his files are read, and he isn't standing. Everybody else is there.
  - In Meadow Rise `Strap` is hidden until `handsel/meadow-rise` has been heard, and shows from then on. In Skykeep it never shows.
  - With Pip 6 away, Gran's pose at a time is the plain `peel`. With Pip 4 away and the fade over, her head and ears are `look_up` and her hands are still `peel`. Half way through the fade her head is between the two. With reduced motion she changes at once, and stopped time holds her still.
  - The sign's tail clears the top of everybody's head by 0.08 to 0.25, through their whole movement. Pell's stays at 1.6.
  - Everybody's files are asked for together. People are added one at a time, never two in one frame. With one person's file held back for ever, the others still come.
- [x] Implement. Join `heard` through `open.ts` and `render.ts`, and pass the `Sim` to `sync`. Commit.

### Task 5: The picture never jumps

**Files:** `talk-view.ts`. Test: `talk-view.test.ts`.

**Produces:** `compose(yaw, pitch, reach, aperture, dx, dz, free, other = false)`. `other` asks for the way round that isn't the shorter one.

- [x] Failing test: Pip stands around each of the six places, at 1.2 and 2.1 units and every 30°, on a tall phone and a computer, on that person's own level. From the first bubble to a second after the last, the picture never turns more than 2.7° in a frame. Somebody the game's own view can see is never hidden by a wall afterward.
- [x] Extend the test with a wall: with one side blocked it goes the other way and shows them both. With both sides blocked it turns less, and never loses Pip.
- [x] As a bubble opens, follow the turn ahead in steps of 1/30 s with the same easing the picture uses. Take the first way that's clear all the way and can see the person at 0.35 and 0.75 up. If neither is, take the one that gets furthest, seeing the person first, and stop where it stops being clear. Measure the cost: it runs once for each bubble. Commit.

### Task 6: The title line, the notes and the letter

**Files:** `story-words.ts`, `letter.ts`, `letter.tsx`, `story-cards.css`, `rewards.tsx`, `game-menu.tsx`, `game-overlay.tsx`, `production.ts`. Tests: `src/game/story/letter.test.ts`, `src/game/content/story-words.test.ts`.

**Produces:** `parcel(on: boolean, crest: string | null): { note?: string; letter?: Letter }`; `type Post = { crest: string | null; read: boolean }`; `nextPost(post: Post, hud: Pick<Hud, "mode" | "crestId">): Post`; `<LetterPage letter paused close />`.

- [x] Failing tests: the six notes and the letter belong to real crests in the first two lands, and `meadow-summit` has a letter and no note. With `on` false there's neither. A post starts unread as a crest card opens, stays through a pause and a confirmation, stays read after Stay, and is forgotten in play and on the title.
- [x] The title line, the note and the letter show only with `useTreatment("story")` in the integrated campaign. A save warning replaces the note.
- [x] `LetterPage` is a page of its own with its own `useDialogMenu`, a name and a description. The card's buttons open it first and then do what they say. If the card closes any other way, it opens over Pause, and holds the pause button back while it's up.
- [x] Reword the `story` entry in `production.ts` for everybody. Commit.

### Task 7: A check that it's plugged in

**Files:** `scripts/story-check.mjs`, `package.json`.

- [x] Start from the kit's `walk-up.mjs`, but read `TALKS` and `PLACES` from the game, and let `nextTalk` say what should come next. It starts its own server on a free port, as the other checks do, or takes `--url`.
- [x] On each screen it plays three saves: a new game, after Top of the Rise, and after the Vault. It walks up to everybody, presses through every bubble, and checks the words, the label, that every word fits, that nothing covers Pip or a control, and that the recordings came. It also checks the sign, the strap's bubble, Handsel's absence, the title line, a note, the letter, and that Before has none of it.
- [x] Break each join in turn in a scratch copy (`game.ts`, `render.ts`, `open.ts`, the overlay) and see that it fails. Commit.

### Task 8: Check it, then stop

- [x] Everything in "What already fails", again, against the lists taken before. The files in M2 and Ember.
- [x] In a browser: the seven screens (390×844, 360×640, 320×568, 844×390, 667×375, 640×360, 1280×800), larger text, keyboard, controller and touch, reduced motion, sound off, a late save with 15 crests, a reload. Chromium, Firefox and WebKit, with a clean console.
- [x] Before against `a7a9686` in the same poses, pixel for pixel, on each setting. Four round trips between the two lands leave geometries, textures and programs unchanged. Arriving in either land has no late frame that `a7a9686` doesn't have.
- [x] `docs/verification/m3-story-opening.md`, the approval in `docs/preproduction/stage7/owner-decisions.md`, and the exception in the GDD's scope row.
- [x] A review by a fresh reviewer. Fix what is real.
- **Stop.** The owner plays it from a fresh save, on a computer and a phone. Nothing after Meadow Rise starts before that.

## For the owner to judge

A real phone's speed, the balance of voices and music, and whether the buttons are in reach of a thumb. Then: after the letter, do you go and find Gran?

## Where the work ended up different

[`docs/verification/m3-story-opening.md`](../../verification/m3-story-opening.md) has the results. These are the places where the steps above don't say what was built.

- **The height limit counts for talking and staying, not for fetching recordings.** With it, Burr's were only fetched once Pip was already up on Burr's step.
- **"Loses nobody" means never worse than the game's own view.** From one spot behind Burr the game's view can't see Pip either.
- **The overlay shows the letter's page, not the menu.** The menu starts again whenever the game's mode changes, so it can't remember a letter from the crest card to Pause.
- **A screen reader hears "A letter from Pell"** as the page's heading. Those are the only words that aren't from the kit, and nobody sees them.
- **At 640×360, four of the notes make the crest card use its own smaller arrangement** when the crest also opens a gate. The card already does that for long warnings.
- **The older save and Before are played on two of the seven screens,** 1280×800 and 390×844. The other two saves show the same bubbles on all seven.
- **The browser check collects four of the six notes.** The other two have to be earned first.
- **The letter takes no press in its first second,** or until whoever is tapping jump stops.
- **A letter outlasts the page until it has been read.** Task 6 forgets it on the title. The playtest of December 24 asked for it to be kept, so Start opens it first on the next visit.
- **On its way home the picture goes past a wall** instead of jumping to the nearest place with room.
- **A phone gets a secure address to play on.** The plain one that `npm run dev:m3` gives it can't save, so it never shows a note.

## Decisions made while building

They're all open to correction. The last column says what it costs if one is wrong.

### What a player could notice

| Decision | Why | If it's wrong |
|---|---|---|
| A letter left unread opens with Start on the next visit, before the game begins | Nothing has to pause for it, and the crest card can't open twice. It's the way the card's own buttons open it | One more page after Start, once |
| Back and Escape count as having read the letter | They close it, as its button does, and only once it has been open for a second | Whoever closes it without reading never sees it again |
| A save that already has Top of the Rise never gets the letter | The design's own call | An older save misses it. Gran still tells the crate story |
| Tapping through a crest card still closes it | Those are the card's own keys, as today | A note can be missed. Nothing depends on one |
| The letter comes even when a save warning replaces the notes | It's a page of its own, so it hides no warning | Nothing |
| Where the short way round is blocked, the picture goes the long way, up to 120° | Otherwise it stops short, or loses the person | A big swing at Burr from 57 of 560 spots, at Handsel in Skykeep from 44 of 960, and in Meadow Rise from 2. With the camera behind Pip it's 4 of 228 at Burr, and none at Handsel |
| With reduced motion or the Free camera the picture doesn't turn | The first design says so, and the owner approved it for Pell | Pip can hide somebody straight ahead until the player moves the camera |
| Walking off in the middle of a turn, the stick goes by the game's own camera | That camera is off limits, and it's the same with Pell | Pip can set off up to 60° from where the picture points, for part of a second |
| Pressing again right after the last bubble starts the short line | It's the same with Pell | A surprise at most |
| A phone locked while the letter is up, after "Return to Skykeep", comes back to Pause in Meadow Rise | Pause is where every locked game ends | One more press to go home |
| Pip can stand inside people, and a moss guard passes 3.2 units from Handsel in Meadow Rise | People aren't solid, and levels are off limits | A guard can end that talk |

### What the checks don't see

| Decision | Why | If it's wrong |
|---|---|---|
| The browser check doesn't collect the notes for Meadow Reds and Timber Trail | They have to be earned first. A unit test holds which crest has which note, and all six were looked at on nine screens | A fault in only those two goes unseen |
| The older save and Before are played on two screens | The other two saves show the same bubbles on all seven | A layout fault that only those two would show, on another screen, goes unseen |
| Before on Balanced and High, on a computer, is judged by how far `a7a9686` differs from itself | Its finer textures finish at different times in each load | A difference smaller than that goes unseen |
| Under ten frames a second, the check says it's too slow to see Pip shake his head | Without a graphics card the test computer draws two or three | A missing shake is only noticed with one |
| Signs, the strap and who can be seen are read through three.js's own inspection hook | The game has no way in for a test, and shouldn't get one for this | The check breaks if three.js drops the hook |

### Small things left as they are

- On a tall phone with the camera turned 60 to 105° aside, 8 of 560 spots leave Burr half behind the step, though the game's own view shows all of Burr.
- While Pip shakes his head, it's up to 15° off as a jump starts, and 10° in a crouch. The game's own poses play over it.
- The review address `?p4-art=graybox` shows the title line, the notes and the letter, with nobody to talk to.
- A sign floats up to 0.26 over Gran's head, not 0.25, because she bows it while she peels. The tests for a sign's height don't try her looking up.
- `World`'s method is called `shakeHead`, because `shake` there means the camera's.

## For the parts after this one

- **A new person needs four things:** a place in `PLACES`, talks in `TALKS` with their fingerprints in `script.test.ts`, parts in `PARTS` in `people.ts`, and files in `files.ts`. Most of the tests and `npm run check:story` read the first two, so they cover somebody new without being told. The script only visits Skykeep and Meadow Rise so far.
- **Who is in a land is settled as it's first played,** from the crests alone. If a talk's `until` names a crest in the same land, its owner stands there with nothing to say until Pip comes back.
- **Nobody may stand within reach of two people.** The layer offers the first one it finds, and a test holds them apart.
- **Stand people away from walls.** The picture checks the way round before it turns, but it can't make room. The test in `talk-view.test.ts` walks round everybody in `PLACES`.
- **A sign hangs from the top of the last model with a skeleton.** Somebody made of two would need their height worked out another way.
- **A letter opens from its crest card,** or with Start if it was left unread. One that comes some other way needs its own way in, and older saves need somewhere to find the letters they missed.
- **Start brings back one letter for each visit.** With a second letter in the game, somebody could have two waiting.
- **A note longer than the lookout's** has to take over the "longest note" visit in `scripts/enlarged-text/cards.mjs`.
