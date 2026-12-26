# The story's opening: Skykeep to the first trip home

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../../scripts/README.md) for all development and testing.

**Status:** Scope approved by the owner on December 22, 2026. Nothing is built yet. For a new branch, `story-opening`, from `main` at `9ae4508`.

**Goes with:** "STARSTEP opening kit.zip", which has the models, the voices, `script.json` and the `reference/` files named below.

**Size:** One story layer beside the game, one speech bubble, eight models and 44 voice clips. No change to levels, collision, movement, control bindings, the game's own camera, the save format or the campaign. While somebody talks, the picture alone turns a little. The owner approved that on 2026-12-23.

## Why

STARSTEP has a story, models for its characters and recorded voices. None of it is in the game. This puts in the first stretch, so the owner can find out by playing whether it earns its place. It works if a player gets curious about the seventeenth parcel and doesn't feel interrupted.

The owner plays it first, on a computer and on a phone. Whether anybody else gets a build is a later decision.

## What the player sees

1. A new line under the logo on the title screen.
2. Pell, Quince and Handsel in Skykeep. Gran Russet, Burr and Handsel again in Meadow Rise.
3. "Talk to Pell" beside somebody, on the button that already opens gates. Each press shows the next bubble and plays its recording. If Pip is in the way, the view turns a little so the two stand side by side. Walking away ends it, and the view turns back.
4. Handsel offers a bag. The button says "Shake head", and Pip does.
5. A parcel note on six crest cards, and a letter that opens after the Top of the Rise card.
6. People who remember. They have something new to say when something has happened, and a short line when it hasn't. A small speech bubble floats over them until you've heard the new thing.

It ends at the first trip home after Top of the Rise.

## Who stands where

| Who | Land | x | y | z | Looks toward x, z | Model, movement | With them |
|---|---|---|---|---|---|---|---|
| Pell | Skykeep, `keep` | −10.6 | 0 | 1.6 | −4, 12 | `pell`, `idle` | `pell-desk`, `PipPrint` hidden |
| Quince | Skykeep, `keep` | 5.8 | 0 | 8.4 | 1, 16 | `quince`, `edge` | |
| Handsel | Skykeep, `keep` | 12.0 | 0 | −3.2 | 6, 6 | `handsel-winter`, `idle` | `handsel-bag`, `Strap` hidden |
| Gran Russet | Meadow Rise, `meadow` | 4.6 | 0 | 15.2 | 0, 18 | `gran`, `peel`, and `look_up` when Pip is near | `gran-orchard` |
| Handsel | Meadow Rise, `meadow` | −3.2 | 0 | 17.4 | 0, 18 | `handsel-winter`, `idle` | `handsel-bag`, `Strap` hidden until he says "This one has a strap." |
| Burr | Meadow Rise, `meadow` | −4.7 | 1.05 | −4.7 | −2, 6 | `burr`, `salute` | |

- These spots were checked on the integrated campaign's levels. Each is on solid ground and at least three units from every coin, crest, gate, checkpoint, starting point and patrol.
- Models stand on their own zero, face +Z and share Pip's scale. `reference/npc-preview.ts` has the desk's and bag's offsets and the material they need. It stood them in the real game for pictures. It's a starting point, not finished code.
- Pell is beside the path that the first hint already points to.

## What they say

`script.json` has every line, its recording, and when it applies. **The words are fixed.** Each line matches its recording word for word. Audio paths start from the kit's `voices/` folder.

| When | Skykeep | Meadow Rise |
|---|---|---|
| From the start | `pell/start`, `quince/start`, `handsel/skykeep` | `gran/start`, `handsel/meadow-rise`, `burr/start` |
| Any crest found | `pell/first-crest` | |
| `meadow-summit` found | | `gran/rise-crate`, then `gran/rise-plate`. `burr/top-of-the-rise` |
| `ember-vault` found | Handsel has gone | Handsel has gone |

- **Newest first.** Whatever just happened comes first, and older small talk drops out. When everything current has been heard, they repeat their `again` line.
- **Except the introduction.** A talk marked `introduction` comes before anything newer until there's a crest from beyond Meadow Rise. The nearest crest is about two seconds from the start, and taking it first used to lose Pell's introduction for good.
- **A line can go out of date.** Once the Crown is home, Pell leaves out "Look up at the wall…" and starts with the ledger.
- **Older saves.** The Vault also counts as Top of the Rise, because an old save can reach it first.
- `reference/talk-rule.mjs` is the rule without those two exceptions, as a small pure function with tests that pass. `src/game/story/talk-rule.ts` has both.

## How talking works

These five points come from the story doc, and the owner approved them.

- Nothing pauses. The game keeps running under a conversation.
- It uses the interact button on keyboard, controller and touch.
- Each press shows the next bubble. Walking away closes it.
- Characters aren't solid.
- Who has said what is kept in its own small record, apart from the save.

## Calls made in this design

The owner hasn't ruled on these. They're open to correction.

- **Reach.** Offer Talk within about 2.2 units, and close at about 3. Keep the first number under 3.2, or Handsel's prompt shows the moment Pip arrives in Meadow Rise.
- **Gates win.** Offer Talk only when Pip is on the ground and there's no gate or portal prompt.
- **The button** reads "Talk to Pell", then "Next", then "Done" on the last bubble. Where a line in `script.json` has a `button`, it reads that instead.
- **Heard** means the last bubble was shown. Walk off early and it starts again from the top.
- **Interruptions** close the conversation and stop the voice: pausing, a crest card, a gate, being hurt, a respawn, a hidden tab, lost graphics.
- **Bubbles never move on by themselves.** Pressing on cuts the voice short. With sound off, or a clip that fails, the words still work.
- **Voices** follow the Effects level, master volume and Mute. The music dips while somebody talks, less than the crest card's dip.
- **The bubble** uses the strip where directions show now, above the touch controls, and never covers Pip, the stick or the buttons. Directions step aside while somebody's talking. Screen readers hear each line.
- **The shake** goes in Pip's existing motion code. No new clip.
- **Reduced motion.** Characters hold still, and the shake is one small turn of the head.
- **Loading.** Models load when Pip is in their land and play has begun, never before the title. A conversation's clips load as Pip gets near. If a model fails, that person isn't there, and nothing else changes.
- **Quince stays in Skykeep** for this stretch. In the full story he moves on when Ring Isles opens.

Added after playing Pell through, and approved by the owner on 2026-12-23. The plan is `docs/superpowers/plans/2026-12-23-pell-playtest-fixes.md`.

- **The sign** is the speech bubble from the Talk button. An envelope got lost against the crates near Pell, which have envelopes painted on them. It's hidden while they say the new thing, and over menus, cards and the title.
- **The turn** changes the picture and nothing else. Pip still runs the way the game's own camera points, so the recorded runs still match. It waits until Pip stands still, lets go when Pip moves off, and gives way to the player's own camera moves. In Free camera, which reduced motion also uses, the heading never changes, and an upright phone's picture only slides over.
- **Before** drops the sign and the turn at once.

## What the code says

Line numbers are for `9ae4508`.

- **The save rejects extra fields.** `validateV2` calls them damage (`src/game/save-v2.ts:104`). Use a separate key such as `starstep-story-v1`. A lost or damaged record starts empty and never blocks play. Leave it out of `RAW_RECORD_KEYS`, because the replay tools expect those to be empty.
- **Recorded runs depend on solids, coins, enemies, doors and checkpoints** (`src/game/replay-recording.ts:71`). That's why nobody is solid. Don't change `Sim` or the levels. Read them.
- **Where to listen.** The fixed step is `src/game/game.ts:554`. `input.sample()` only reads, and presses are cleared at line 565, so the layer can look at the same press in between. Introductions, photos and endings skip the step (line 528).
- **Prompts.** `hud.prompt` comes from the simulation, and gates own it (`src/game/sim.ts:2326`). The story needs a source of its own, shown only when that one is empty. The strip is `CueLane` (`src/components/game/hud.tsx:123`). The touch button is `InteractButton` (`src/components/game/touch-layer.tsx:142`). `src/components/game-overlay.tsx:101` chooses between them.
- **Standing people up.** Next to `accents(...)` at `src/game/render.ts:1239`, which runs only for the illustrated 16-crest game. Clean up when the land changes, as its neighbours do.
- **Sound.** Buses are made in `connect()` (`src/game/audio.ts:32`) and torn down in `detach()` (line 50), so a voice has to stop there too. The crest card's dip is line 75.
- **Pip's head** is set every frame at `src/game/art/pip-motion.ts:107`.
- **The switch.** New art goes behind a named choice in `worldArt` in `src/game/production.ts`. Add `story`, and treat it like `breeze` and `living` in `selected()` (line 141), so Before is today's game with only the story missing. `production.test.ts` lists those two by name.
- **Only local.** The 16-crest game runs in local development alone (`scripts/game-entry.mjs:28`). The models and voices must not end up in the M2 or Ember builds.
- **Tests run in plain Node.** Keep asset URLs out of the modules they import.

## Approaches

| Approach | Trade-off | Result |
|---|---|---|
| **A layer beside the game** that reads where Pip is and draws over the top | People can be walked through | **Chosen** |
| People in the level data, like gates | Solid, and recorded with the run. Breaks the frozen levels and the 16-crest recordings | Not chosen |
| Full-screen conversation cards | Easier to fit on a phone. Stops play every time somebody speaks | Not chosen |

## Not in this round

- Ring Isles, Ember Stair, the Crown, the ending form and the ledger.
- A Course Journal page. Nothing in this stretch can be missed, so there's nothing for it to keep yet.
- Pip's nod, holding out a letter and paw print. Handsel's blink. A separate voice volume.
- A build for other people, a release, or any deployment.

## Order of work

1. **Pell, end to end.** The switch, the layer, his model and desk, both his conversations, the bubble on all three kinds of controls, his voice, and the memory. **Then stop, so the owner can play it.**
2. The other four, and refusing Handsel.
3. The title line, the parcel notes and the letter. `reference/cards.patch` has them working. It applies to `9ae4508` and type-checks. The title, the letter and the longest note fit the seven screens below at normal text size. It isn't behind the `story` switch and has no tests.
4. The full checks, `docs/verification/m3-story-opening.md`, and the records below.

## How we will know it works

- **Tests** for the rule, the record (missing, damaged, unwritable) and the bubble's steps. One more shows the game ends up in the same state with the story on and off, given the same input.
- **Levels and recorded runs** are untouched. `npm run freeze:m3` already stops on main, because `ring.ts` and `crown.ts` were repainted after the freeze. `reference/freeze-diff.mjs` lists every line that differs. It should list the same four as before, and no others.
- **Nothing new fails.** `reference/failing-before.txt` is what an untouched main did. Don't update pinned copies to make a check pass.
- **Before** draws today's game. The M2 and Ember builds have the same files as before.
- **In a browser:** keyboard, controller and touch, walking away mid-line, pausing mid-line, going through a gate mid-line, and coming back after a reload.
- **A late save** with 15 crests that has met nobody. Pell goes straight to the ledger and line seventeen, Gran tells the crate and then the plate, and Handsel is gone.
- **Screens:** 390×844, 360×640, 320×568, 844×390, 667×375, 640×360 and 1280×800, and `npm run check:text` for larger text.
- **Four round trips** between Skykeep and Meadow Rise leave the same number of geometries, textures and programs.
- **Only the owner can check** speed, sound balance and thumb reach on a real phone.

## Records to add

The design document allows no new major mechanics without an exception (`docs/STARSTEP-GDD.md:265`), and says story framing waits for its own gate (line 270). The current production scope leaves out gameplay redesign (`docs/verification/priority-5-production.md`). The owner's approval on December 22, 2026 covers the scope in this document, for local play only. Add it to `docs/preproduction/stage7/owner-decisions.md` and to that row in the design document. It isn't approval of the finished work, or of a release.

## Measured so far

| | Without | With |
|---|---:|---:|
| Skykeep, at the start, triangles | 135,441 | 180,579 |
| Skykeep, draw calls | 115 | 127 |
| Meadow Rise, near the start, triangles | 114,826 | 157,572 |
| Meadow Rise, draw calls | 76 | 87 |

- An 844×390 window on Balanced, with software drawing. These are counts, not speeds.
- The models are 1.65 MB for both lands, and Handsel is shared. The voices are 1.2 MB. Startup was last measured at 1.42 MB, against a limit of 3 MB.
- The voices sit near −18 LUFS. The music is about 7 dB quieter, before its own volume setting.
