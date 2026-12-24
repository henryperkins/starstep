# The rest of the opening: four more people and the letter

**Status:** Scope approved by the owner on December 23, 2026, for local play. It isn't a release decision. Built on `story-opening-2`, from `main` at `a7a9686`.

**Goes with:** "STARSTEP opening kit 2.zip", which has the models, the voices, `script.json` and the `reference/` files named below.

**Follows:** [`2026-12-22-story-opening-design.md`](2026-12-22-story-opening-design.md). Its rules still hold. This covers steps 2, 3 and 4 of its order of work.

**Size:** Six models, 34 voice clips and one small patch, on top of Pell's code. No change to `Sim`, levels, collision, control bindings, the camera, the save format or the campaign.

This is the kit's design as the owner approved it. The kit was cut from `90e30e8`, and `main` has moved on since. [What changed before building](#what-changed-before-building) covers that, and comes first where the two differ.

## Why

Pell shows that talking works. This adds everything else the opening needs, so the owner can play from the title to Gran's crate story and decide whether the story earns its place. Nothing past Meadow Rise gets built before that.

## What the player gets

1. A new line under the logo on the title screen.
2. Quince and Handsel in Skykeep. Gran Russet, Burr and Handsel again in Meadow Rise. That's 8 conversations and 34 recorded lines.
3. Handsel offers a bag, the button says "Shake head", and Pip does.
4. A parcel note on six crest cards, and a letter after Top of the Rise.
5. Gran's answer to the letter: the crate, the name on it, and the plate.

## Approaches

| Approach | Trade-off | Result |
|---|---|---|
| The four people only, as first planned | Gran's second conversation starts "That crate", and the crate is in the letter. Nobody would have read it | Not chosen |
| **Everything left in the opening, then one stop** | A bigger step. The letter, the notes and the title line are one finished patch, so they add little | **Chosen** |
| A stop after each person | Four stops for something that already works | Not chosen |

## What already works

Tried in a throwaway copy of `90e30e8`, with only the words, places and file names added. `reference/people.patch` is that change. It also lets a talk have no "again" line.

- All four stand where they should and talk, on Pell's code as it is.
- All 34 lines fit the seven screens in the first design. The smallest letters are 14 px, at 320×568.
- They need no shader that Pell didn't, and their movements stay inside the outline used for culling.
- `cards.patch` still applies and type-checks. The title line, the crest card, the letter and Gran's story ran in order.

## What has to be built

Line numbers are for `90e30e8`, before the patches.

| What | Rule | Where |
|---|---|---|
| **Shake head** | A line can carry its own button label. Pressing "Shake head" turns Pip's head both ways in under a second, and his ears follow. In Skykeep Handsel then answers. In Meadow Rise it ends the talk. Tried at about 30° each way, it reads from behind, mostly through the ears. With reduced motion it's one small turn. Pip's idle glance waits for it | Label: `story/layer.ts:91`. Head: `art/courier.ts:258`, glance at 361, reached through `art/pip.ts:161` |
| **Handsel leaves** | Somebody with nothing to say in this land isn't there, and isn't loaded. His bag goes too. `nextTalk` already returns null for this. Without it he stays after the Vault, and nothing happens when Pip walks up | `story/people.ts:126` |
| **The strap** | In Meadow Rise the bag has no strap until the bubble that mentions it. From then on it does. In Skykeep it never does | `story/people.ts:66`, node `Strap` |
| **Gran looks up** | She peels until Pip is within 5 units, then lifts her head, with a short fade. She's 5.4 units from where he lands, so he sees it happen. `look_up` only moves her head and ears | `story/people.ts:71` plays one movement for each model |
| **Recordings** | Get everybody's ready within 8 units, not just the first person's. Gran is 5.4 units from where Pip lands and Handsel is 3.3, and only Gran's load | `story/layer.ts:96` |
| **Title line, notes, letter** | Put `cards.patch` behind the `story` choice, and test it. It already has the letter's new sentence | `reference/cards.patch` |
| **A check that it's plugged in** | A script that walks up to somebody in a real browser and talks. No project test notices today if the story comes unplugged. `reference/walk-up.mjs` does this already, against `script.json`. It's a place to start | `scripts/` |

## Two changes to the words

1. **Gran's "Tillmorrow. It's a funny sort of name. But it's ours." can never play.** It's what she says if Pip talks again after the crate, and by then the plate is always next. Make it the fourth bubble of the crate conversation, which then needs no "again" line. The recording stays the same, and its file keeps its old name. It matters, because it ties TILL … MORROW to Pip's own name.
2. **The letter gets one more written sentence: "Your gran tells it better."** It opens at the top of the Rise, where the card's second button and a portal both go home. Gran is back at the entrance. It fits all seven screens.

The first problem comes back in later lands, for one more of Gran's lines and two of Clinker's. They can be fixed the same way when their turn comes.

## Calls made here

These are open to correction.

- **Older saves miss the letter.** A crest that's already found can't be picked up again. Gran still tells the crate story. The Course Journal can hold the letter later.
- **It stays off `main` until the owner has played it,** because the public site runs `main`. `npm run dev:m3` listens on the local network at port 8080, so a phone on the same Wi-Fi can open it. A private window starts from a fresh save.
- **Nothing gets turned down.** Everybody keeps their shadows on every setting. No slowdown has been measured, and the counts below can't show one. If a real phone shows one, find what's slow first, then fix it where nobody can see it. One way is to cast the same shadows from simpler shapes. That hasn't been tried.

## Not in this step

- Ring Isles, Ember Stair, the Crown, the ending and a Course Journal page.
- The empty bag that Handsel leaves behind after the Vault.
- Pip's nod, holding out a letter, and paw print. Handsel's blink and pencil. Mouths that move.

## Order of work

1. Apply the two patches, copy in the models and voices, and extend the six tests that expect Pell alone.
2. Handsel: refusing him, the strap, and leaving.
3. Gran looking up, and recordings for everybody nearby.
4. The title line, the notes and the letter: behind the `story` choice, with tests.
5. The walk-up script, the full checks, and the records that the first design lists. None of those records are in the repo yet.
6. **Stop.** The owner plays it from a fresh save, on a computer and a phone.

## How we'll know it works

- **Six tests fail with `people.patch` in,** because they expect Pell alone: five in `people.test.ts` and the file list in `shelf.test.ts`. Extend them to everybody. Don't loosen them. The patch already adds the eight fingerprints to `script.test.ts`.
- **The walk-up script.** With only the two patches in, it complains five times on each screen: about the "Shake head" button four times, and about Handsel's recordings in Meadow Rise once. Those go as the parts get built.
- **New tests:** a line's own button label, the shake leaving `Sim` untouched, Handsel gone after the Vault, the strap, both people's recordings, every recorded line reachable, and no letter in the Before view.
- **Arriving in Skykeep** now loads three people at once. No frame should be late. If one is, bring them in one at a time.
- **Everything in the first design's list** still holds: levels and recorded runs untouched, four round trips with no leaks, the seven screens, larger text, and a late save.
- **For the owner:** does it run smoothly on a phone, in the courtyard and in Meadow Rise? After the letter, do you go and find Gran?

## Measured

At 844×390, against what's live now, which has Pell only. These are counts, not speeds.

| | Live now | With everybody | More |
|---|---:|---:|---:|
| Skykeep, Balanced, triangles | 146,178 | 169,938 | 16% |
| Skykeep, Balanced, draw calls | 123 | 127 | |
| Skykeep, Performance, triangles | 134,118 | 157,878 | 18% |
| Meadow Rise, Balanced, triangles | 114,010 | 154,672 | 36% |
| Meadow Rise, Balanced, draw calls | 75 | 86 | |
| Meadow Rise, Performance, triangles | 84,904 | 125,566 | 48% |

- With everybody, Meadow Rise draws about what the courtyard draws today: 6% more on Balanced, and 6% less on Performance.
- The courtyard ends up the heavier of the two. The table is the view from the start. Beside Quince, looking toward Handsel, it's 23% more on Balanced and 25% more on Performance.
- Models add 0.7 MB in Skykeep and 1.0 MB in Meadow Rise. Handsel's 0.4 MB is in both, so most players download it once.
- The voices add 0.85 MB, loaded as Pip gets near.

## What changed before building

Written on December 23, 2026, after trying the kit on `main` at `a7a9686`. That commit has the four fixes from playing Pell through: introductions come first, a line can go out of date, a sign floats over somebody with news, and the picture turns so Pip doesn't hide them. The kit was tried without those, so they had to be looked at again with four more people.

### Found by trying it

- **The sign sits on Handsel's head, and touches Quince's.** It floats 1.6 up, which is right for Pell. Handsel is 1.47 tall.
- **The picture jumps beside anybody who stands near something solid.** Pip was stood around each person at 24 angles and four distances, on four screens. The picture jumped by 28° beside Burr, 31° beside Gran, 19° beside Handsel in Meadow Rise and 60° beside Handsel in Skykeep, all in one frame. It never does beside Pell or Quince. The picture turns whichever way is shorter. With something solid part of the way round it stops there, then jumps past it.
- **The turn can lose Burr.** From 7 or 8 of 56 places on Burr's own step, the picture turns until the corner of the next step hides Burr.
- **From the ledge above, Burr can be spoken to but not seen.** The rule allows 1.5 up or down, and the ledge is 1.1 up.
- **Three people at once cost a slow processor a run of late frames.** At full speed nothing is late. Slowed six times, the frames around their arrival take 100 to 180 ms, against 70 to 115 for Pell alone.

### Calls made while planning

These are open to correction too.

- **Gran and Burr introduce themselves first, as Pell does.** Going straight for the crest used to lose Gran's apple and Burr's "Halt." for good. Once Top of the Rise is found, Gran leaves out "The crest's at the top of the Rise." No word changes.
- **Every sign floats as far above its owner's head as Pell's does,** and is hidden while the game is asking a question.
- **The picture checks the way round before it turns.** If the short way is blocked, or would lose the person, it goes the other way. If both are blocked it goes as far as it can. Burr stays where the design puts Burr.
- **Up or down, somebody has to be within 1 unit** to count as beside Pip, not 1.5.
- **The letter comes however the crest card closes.** In the kit it opened from the card's two buttons. Escape, a locked phone or lost graphics also close the card, and the letter can't be had again. It's a page of its own, like the credits, so the shade covers the whole screen, and Escape and a controller work on it.
- **Gran's hands go on peeling while she looks up.** `look_up` has no hands in it.
- **Files download side by side, and people are stood up one at a time.**
- **A line that's left out doesn't have its recording fetched.**
