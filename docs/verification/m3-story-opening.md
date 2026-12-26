# M3 · The story's opening

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../scripts/README.md) for all development and testing.

December 23, 2026 · branch `story-opening-2` from `a7a96867f7e3f6f0c2afb8c9096a1674e91cb747`. Pell came first, on `story-opening`, and is in that commit. [First design](../superpowers/specs/2026-12-22-story-opening-design.md) · [Second design](../superpowers/specs/2026-12-23-story-opening-part-2-design.md) · [Pell's plan](../superpowers/plans/2026-12-22-story-opening.md) · [His four fixes](../superpowers/plans/2026-12-23-pell-playtest-fixes.md) · [The plan for the rest](../superpowers/plans/2026-12-23-story-opening-part-2.md)

Five people stand in the first two lands and talk to Pip. The title has a new line, six parcels bring a note, and Top of the Rise brings a letter.

The owner has played Pell. **The owner hasn't played the rest yet.** The [approval](../preproduction/stage7/owner-decisions.md#story-opening) covers the scope, for local play. It isn't approval of the finished work, or of a release.

All of it belongs to the After path of the 16-crest game, under **The story opens** in Compare changes. Before shows the game without any of it. The 11-crest game and the Ember review ship none of its models or recordings. They do carry its written words and their styles, about 5 KB, and never show them.

![Pell, Quince, Handsel, Gran Russet, Handsel again and Burr, each beside Pip on a phone](evidence/m3-story-opening/people.jpg)

![The new line on the title, a note on a crest card, and the letter](evidence/m3-story-opening/cards.jpg)

## Who is there

| Who | Where | What they say |
| --- | --- | --- |
| Postmaster Pell | Skykeep | An introduction, then the ledger once Pip has a crest |
| Cousin Quince | Skykeep | One talk |
| Handsel | Skykeep and Meadow Rise | One talk in each. The button says "Shake head", and Pip does. Handsel is gone from both lands once the Vault's crest is found |
| Gran Russet | Meadow Rise | An introduction. After Top of the Rise, the crate and then the plate |
| Burr | Meadow Rise | An introduction, and another talk after Top of the Rise |

- The spoken words are in `src/game/story/script.ts`. They match their recordings, and `script.test.ts` holds a fingerprint of each talk. The written ones are in `src/game/content/story-words.ts`.
- Nothing pauses while somebody talks. Walking away ends it. People aren't solid.
- The story reads the game after each step and never writes to it. A test plays the same input with the story on and off, and compares every tick.
- What Pip has heard is kept under its own key, `starstep-story-v1`, and so is a letter nobody has read yet. The save format hasn't changed.
- A letter counts as read only when its own button, or Back, closes it. If the page closes before that, the letter opens with Start on the next visit, and then the game begins.

## Checking it again

`npm run check:story` walks up to everybody in a real browser and hears them out. It starts its own server and plays a new game, a save after Top of the Rise, an older save after the Vault, and Before. It checks who is there, their signs, every bubble and its recording, that Pip and whoever is talking can both be seen, Pip's answer, walking off, locking the phone, a reload, the title line, a note, that the letter stays open for somebody still tapping jump, that it comes back after a reload until it has been read, and what a screen reader is told.

Set `STARSTEP_QA_GPU=1` to draw with the graphics card. All seven screens then take under two minutes on the test computer. Without it, the check says when it's too slow to see Pip shake his head.

No other test notices if the story comes unplugged from the game, the scene or the screen. To see that this one does, 29 joins were broken one at a time. It noticed 28. The other can't be seen from outside: a locked phone ends the talk directly, and the next step would end it anyway.

## What the review changed

A fresh reviewer read the whole branch and played it. Four things it found were put right:

- **Whoever tapped jump through the crest card closed the letter unread,** in about a fifth of a second. Now it takes no press in its first second, or until the tapping stops.
- **The picture could cut when Pip walked off or the player turned the camera during a talk,** if a wall, a block or a step was in the way. It jumped by up to 160° in one frame. Now it goes past, no faster than the game's own camera goes round things.
- **With Course introductions on, somebody stood in Meadow Rise's opening shot without moving, and the others popped in as it ended.** That setting is off unless the player turns it on.
- **Compare changes said that each parcel brings a note.** Six do.

To measure the second one, 19,328 ways of walking off were played through the game's own steps, at everybody's place. No frame turned the picture more than 4.6° faster than the game's own view. In 66 of them something thin hid Pip on the way past, for 0.15 s at most. In the browser, 195 talks were left in ordinary ways. One turned more than 10° in a frame, because the game sent Pip back to the start.

## What the playtest changed

An independent playtest on December 24 covered `6c4619a` in a browser, at phone sizes and from fresh saves. It accepted the opening's flow provisionally, and asked for one fix before a merge:

- **Reloading before the letter was read lost it,** on the crest card or with the letter open. The crest was kept, so the letter could never come again. Now it's kept until it has been read, and opens with Start on the next visit. An older save still gets none, and Before neither shows it nor forgets it.

It also measured the picture beside Burr and Handsel, and advised leaving the camera as it is. Nothing there was changed.

## Results

The test computer has an i7-8700K and a GTX 1070, with Windows 11 and Node 24.16.

| Check | Result |
| --- | --- |
| Typecheck, lint, `npm run test:lib` | Passed. 59 of 59 |
| `npm run test:game` | Passed. 1,057 of 1,057, up from 971 |
| `npm run test:scripts` | Failed as before. The same 20 of 673 tests fail on an untouched `a7a9686` |
| `npm run asset:check`, `npm run freeze:m3` | Failed as before, with the same findings |
| `npm run course:check`, also with `--campaign m3`, and `npm run freeze:graybox` | Passed |
| Lines that differ from the frozen levels | The same 8 as on `a7a9686` |
| `npm run check:story` | All seven screens passed: 390×844, 360×640, 320×568, 844×390, 667×375, 640×360 and 1280×800 |
| `npm run check:text` | All 16 visits passed, 1,042 checks. One found a fault first, now fixed: once a retried save worked, the note left the card scrolled past its own title, at 640×360 and 150% text |
| Files in each build | 11 crests: 62. Ember: 71. Both as before, with none of the story's. 16 crests: 125, up from 85 |
| Before, against `a7a9686` | The title and ten places in five lands, on three quality settings and two screens. On Performance every picture is identical, and on Balanced so is every phone picture. The others differ in at most 0.1% of their pixels, by up to 11 steps of 255. Two loads of `a7a9686` differ from each other by about as much |
| Four round trips between Skykeep and Meadow Rise | Geometries, textures and programs stop growing after the first trip, as before |
| Firefox | A whole new game passed with sound off. All 44 recordings decode |
| WebKit | A whole new game passed, apart from sound |
| Also played | Emulated touch and controller, keyboard, reduced motion, sound off, 15 crests, a reload, and the finished 16-crest build |

### What it costs to draw

An 844×390 window, where Pip arrives in each land. Triangles, then draw calls. `a7a9686` already has Pell.

| | Setting | `a7a9686` | With everybody |
| --- | --- | ---: | ---: |
| Skykeep | Performance | 135,478 · 117 | 159,436 · 122 |
| | Balanced | 147,440 · 121 | 171,400 · 127 |
| | High | 152,517 · 125 | 176,479 · 131 |
| Meadow Rise | Performance | 85,744 · 68 | 129,654 · 83 |
| | Balanced | 114,706 · 74 | 158,616 · 89 |
| | High | 120,619 · 77 | 164,529 · 92 |

- Everybody keeps their shadows and their detail on every setting.
- On the test computer nobody's arrival makes a frame late in Chromium. People are stood up one at a time, so a slow processor doesn't get several late frames in a row. Slowed six times, the frames around an arrival take 65 to 135 ms, about what Pell alone costs.
- Firefox pauses for about 0.2 s as the first person in Skykeep arrives. `a7a9686` does the same with Pell. Nobody after that adds a pause.
- As a talk starts, working out which way to turn the picture takes about 1 ms, and a little over 3 ms at worst.
- The models are 1.65 MB and the recordings 1.2 MB, Pell's included. They load as Pip needs them.

## What this doesn't show

- **A real phone.** Speed, the balance of voices and music, and whether the buttons are in reach of a thumb are the owner's to judge.
- **A physical controller.** An emulated one was used.
- **Sound in Firefox and Safari.** The test build of Firefox plays none, and WebKit on Windows has no audio at all.
- **Two of the six notes,** for Meadow Reds and Timber Trail, aren't collected in the browser check, because they have to be earned first. A unit test holds which crest brings which note, and all six were looked at on nine screens.
- **The older save and Before** are played on one computer screen and one phone screen.

## Known limits

- A crest that was found before the story came can't be picked up again, so an older save never gets the letter. Gran still tells the crate story.
- A phone needs a secure address, or nothing is saved. `npm run dev:m3` gives a phone on the same Wi-Fi a plain one. There every crest card shows a save warning where its note would be. The live site is secure.
- The picture can swing up to 120° to find a clear side, where something solid blocks the short way round. That's mostly beside Burr, and beside Handsel in Skykeep.
- The game's own camera still cuts by more than 10° in a frame now and then, usually as Pip backs away near a wall. It did in 182 of the 19,328 walks. It does that with nobody talking too, and this branch leaves it as it is on `a7a9686`.
- With the browser's text at 200% on a sideways phone, the longer title line pushes the bottom of Start off the screen. The card scrolls.
- With reduced motion or the Free camera the picture doesn't turn during a talk. If somebody is straight ahead, Pip can hide them until the player moves the camera.
