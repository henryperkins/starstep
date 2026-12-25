# Skykeep: a castle, a courtyard and a training ground

**Status:** Proposed on December 24, 2026. The owner hasn't approved it, and nothing is built.

**Merges:** the proposal given in chat on December 24, and "STARSTEP-Skykeep-Citadel-Redesign-v0.4.zip", called the Citadel plan here.

**Checked on:** `main` at `15ca0d6`. Scratch scripts ran both layouts through the game's own simulation, layout rules and camera. No project file was changed. A separate reader then checked this document against the code, and what they found is worked in.

**Size:** Skykeep in the 16-crest game only. 70 new pieces beside today's 17, in three builds. The level, the first camera view, Skykeep's haze, the place of the ending's stars and three standing rules change. Movement, control bindings, the save format, the campaign, the recorded words, the 11-crest game and the review builds don't.

## Why

The title screen shows Skykeep as a castle with five towers. Press Start and it's a lawn with a wall. The owner asked for "an actual Castle, a courtyard and complete training grounds".

The reading behind this design is that Skykeep should feel like the home the story says it is. That's the writer's reading, not something the owner has said.

It works if a player presses Start, sees the castle from the title screen, walks into it without being told to, and can practise every move without leaving home.

## What the player gets

1. **The first view.** The title screen's castle, with the same five towers in the same colours: a tall teal one in the middle, a red and a teal one beside it, and a red one at each front corner.
2. **The courtyard.** Today's lawn, walled in. The walls are low where the sky and mountains show, and high beside the castle. Pip can walk along the top. The lattice is a way up.
3. **The great hall.** An open door left of the Meadow gate leads through a porch to the sorting hall behind the gates. Sixteen pigeonholes fill as crests come home. A seventeenth stays empty. Six shelves climb to a door on to the roof above the gates.
4. **Courier School.** A walled yard on the east side, with a place for every move. Today's steps, pads and low walls are its first three.
5. **A lap.** Out through the school, up to the bell, along the wall, over on the mail ferry, across the castle roof and down through the hall.
6. **A stamp board** by the school's entrance. Each move stamps it once. The ninth stamp rings the bell.

None of it is required, timed or counted. There are no new crests: the story fixes them at sixteen.

**It has failed, even if it works, when** the castle is only scenery, a returning player takes longer to reach a gate, training gets between a player and a crest, or a phone runs worse than it does now.

## Approaches

| Approach | Trade-off | Result |
|---|---|---|
| Build the Citadel plan as written | One tidy, compact layout with the gates in the castle's own doorways. It moves the start, all four gates, all three Skykeep crests and all three people, so the recorded game stops working in Skykeep | Not recommended |
| **Build around today's court, and bring in the Citadel plan's best ideas** | Everything the game relies on stays put, and every recorded run still plays the same. The castle has to fit round what's there, so it isn't symmetrical | **Recommended** |
| Scenery only: draw a castle behind the wall | Least work. Nothing to walk into, and no training ground | Not recommended |

### What came from where

| Idea | From | What testing changed |
|---|---|---|
| Nothing that's there now moves | First proposal | |
| Hall with sixteen pigeonholes and an empty seventeenth | First proposal | Shelves lowered from 1.6 to 1.35 a step |
| Walls to walk on, gatehouse, lattice as a way up | First proposal | Ground trimmed so no corner traps Pip |
| A stamp for each move | First proposal | The stamp checks the move, because a gap or height can't |
| Match the title screen's five towers | Citadel | Colours matched too |
| Show all three gates on an upright phone | Citadel | Done with the camera. The gates stay where they are |
| "Courier School" | Citadel | |
| Backflip up, then pound a wax seal below | Citadel | Balcony raised to 3.9, out of reach of one plain jump |
| Wall kicks up a shaft to a belfry | Citadel | A bell at the top, not a crest |
| Three marks on the ground for three jumps | Citadel | Ledge raised to 5.0. Two jumps can reach its 3.65 |
| A second, longer gap | Citadel | 3.8 wide, not 4.6 |
| Mail ferry back to the castle roof | Citadel | Runs over the lawn behind the tower, with a way out underneath |
| Low, widely spaced battlements | Citadel | Lower still, so Pip steps over them |
| Camera looks only at nearby pieces, old version kept to compare, small art budget | Citadel | Nearby check tested: the picture is identical |

### What was left out of the Citadel plan

| Idea | Why |
|---|---|
| Moving the start, gates, crests and people | The recorded 16-crest run stops after 11 seconds with no crest, so it would need playing and recording again. The courtyard crest would sit on a porch roof, but its note says "Left in the grass" |
| The Crown gate at the top of a grand stair | The best idea not taken. The recorded finale walks to today's gate, so it would need playing and recording again |
| Walking into the hall through the gates | Today's gate wall is one solid piece, with the seals, the gates and the crates' landing on it. A door beside it leaves all of that alone |
| A sunken yard behind an arcade wall | Today's steps, pads and low walls stand in the court, and they're the school's first three stations. The wall would cut them off |
| Its first view | The south wall stops the camera pulling back. The picture ends below the top of the gate wall, so the spires don't show |
| A beam to slide under | Pip walks under it standing up. No move in the game needs a slide |
| The land behind its castle | Walk off the back of the roof and there's no way out except off the island. Its own checker looks for overlaps and never plays the layout |
| An astrolabe in the hall | It's the Ring Isles' landmark already |
| Its ready-made code | It doesn't type-check: it names three practice walls where the game takes two |

Its wall-kick shaft, backflip balcony, lattice and crate climb all work as it says.

## Layout

Units are the game's own. North is −z, east is +x. Pip is 0.64 wide and 1.16 tall. The full list is in the [appendix](#appendix-the-tested-layout). It's a tested starting point: pieces can move if the [checks](#checks) still pass.

### Courtyard

- Low walls, 3.2 high, on the south, the east and the south-west. High walls, 6.4, beside the castle and along the school's north side.
- A gatehouse faces the start, with a landing outside it over the sky.
- The lattice's top joins the west wall by a short bridge.
- The far edges stay open, as the lawn's are today. A fall costs two hearts, as it does now.

### Castle

- The great door is at x −19.6, z −13.5, left of the crates. The porch turns the player right, into the hall.
- Pell's recorded line sends the player to the "Green gate, far left", and the great door is further left still. It mustn't look like a gate: plain wood, no green, no glow, no sign.
- From the start, 61% of the door's opening is in plain view. The crates hide most of its lower half. Hang a lantern over the arch, so it shows above them.
- The hall is 26 by 17 inside and 10.4 to the eaves. The gate wall is its south wall. The great tower's face, on Pip's left coming in, carries the pigeonholes.
- A pigeonhole fills when its crest is saved, by the same rule as the seals outside.
- The shelves are on the east side. The door at the top opens on to the gate wall's roof at 8.0.
- Pip can walk on the porch roof and the hall roof, so draw both flat, with low battlements, as the title castle's are. A pitched roof there would swallow Pip, and would hide the ending's stars.
- Pell stays in the court. The player meets Pell on the way from the great door to the start, which suits "I set out to meet you on Tuesday."

### Courier School

| Station | Move | Piece | Tried | Easier ways in |
|---|---|---|---|---|
| Steps, today | Jump, hold to go higher | 8 to 10 | Unchanged | |
| Pads, today | Long jump, 1.8 gap | 11, 12 | Unchanged | |
| Low walls, today | Wall kick | 13, 14 | Unchanged | |
| Lane, first gap | Longer long jump, 3.8 | 83 to 84 | 65% | A running jump, 53% |
| Lane, second gap | Dive, 6.4 | 84 to 85 | 47% | None: no running or long jump crosses it |
| Runway | Three jumps in a row, 5.0 up | 76 | 100% from the first mark | None: one or two jumps never reach it |
| Balcony | Backflip, 3.9 up | 74 | 95% | Two jumps in a row, 8%. One never does |
| Wax seal | Pound | 75 | 86% | |
| Ledge block | Hang and pull up, 3.2 | 72 | 35% | |
| Lattice | Climb, and climb down | 73 | Up in 2.1 s | |
| Shaft | Wall kicks one after another, 8.0 up | 77, 78 | 81% | Up the lattice and along the wall |
| Mail ferry | Riding something that moves | 86 | Ride of 3.8 s | |

"Tried" is the share of scripted attempts that worked, over a spread of positions and timings. It compares stations with each other. It doesn't predict how players will do.

- The three marks are at x 38.6, z 7.7, 3.4 and −2.0. Each is where Pip should jump.
- Two footprints on the wax seal show where to stand for the backflip: back to the balcony, 1.5 to 3 from its face.
- Each station for one of the nine moves shows the lesson line the game already has for it. The ferry has none, and doesn't need one.
- A fall anywhere in the school lands on the ground, including off the ferry. An arch under the ferry stop leads back into the school.

### The roof crest

The castle opens two more ways to Over the Gate. The crates are still the quickest, and still what the hint suggests.

| Way | Time on autopilot |
|---|---|
| Crates, as today | 7 s |
| Lattice, wall and castle roof | 13 s |
| Great hall and shelves | 25 s |

## The stamp board

Nine stamps, one for each move. A stamp lands when Pip arrives at a station by its move, so the wrong move doesn't count.

| Stamp | Lands when Pip |
|---|---|
| High jump | reaches the top step |
| Long jump | goes from one pad to the next by a long jump, over either gap |
| Wall kick | makes two kicks in a row without landing, at the low walls or in the shaft |
| Three jumps | gets on to the runway's ledge from the third jump, with or without a pull-up |
| Backflip | gets on to the balcony from a backflip |
| Pound | hits the wax seal with a pound |
| Dive | lands on the lane's last pad from a dive |
| Ledge | pulls up on to a ledge block, here or by the lattice in the court |
| Climb | reaches the top of either lattice by climbing |

- It reads the game after each step and never writes to it, as the story does. Recorded runs can't tell it's there. A throwaway version was run on every scripted attempt: each success earned its own stamp, and the easier ways in earned none.
- When a stamp lands, a small notice says so, where the game already says "Long-jump practice complete". Screen readers get the same words. If today's notice shows for the same landing, that one is enough.
- It's kept in its own small record, apart from the save, as the story's is. Lost or damaged, it starts blank and never blocks play.
- The ninth stamp rings the bell and raises the belfry's pennants. They stay up. Pip can ring the bell at any time by jumping into it.
- No crest, coin or unlock comes of it, and the game's own suggestions never send a player here.

## The first view

| Screen | Now | New |
|---|---|---|
| Wide, and phones held sideways | 52° lens, looking about 17° down | 60° lens, looking 12° down |
| Upright phones | 52° lens, looking about 17° down. The outer gates are 41% visible at 390×844 | 68° lens, looking 16° down. All three gates are fully visible |

The camera stays where it is now, 8.55 from Pip, or 10 on an upright phone. Only the lens and the tilt change. The cost is a smaller Pip in that first moment: 86 pixels tall instead of 98 at 1280×800, and 65 instead of 90 at 390×844.

It keeps the three rules that the game's own test already sets for this view. The nearest coin sits below the Ring gate's sign, the restored crown has room above it, and Pip's feet stay out of the bottom quarter of the screen, or the bottom third on an upright phone.

It applies where today's start framing does, and eases back to the usual camera in the same way. In between, it blends by the measure the game already uses for upright screens. Free camera and the player's own camera moves are treated as they are now.

The picture closes in a little as Pip walks from the start to the fountain, because the lens is returning to 52°. Judge that by playing it, on a phone most of all. With reduced motion on, keep today's view exactly, so nothing zooms.

### The haze

Skykeep's haze starts 25 units from the camera and is complete at 64. In the first view that would take 83% of the great tower's colour, and about 90% of the hall's corner towers'. Three of the five towers would fade into the sky. Start it at 32 and finish at 120, and they lose 16% and 19%. Both settings were looked at in the game itself, with the bare pieces loaded in memory.

The gates come out a little clearer too: haze takes 17% of their wall's colour now, and almost none after. The Performance setting uses one pair of numbers, 28 and 78, for every land. Skykeep needs the new ones there as well. The sky and mountains are painted separately and don't change.

### The ending's stars

The finale leaves sixteen stars in the sky over the gates, and the castle goes up right where they hang. Left alone, four of them would be fully hidden in the ending's last picture on a computer screen, and two on an upright phone.

Draw the pattern at 80% of today's size at most, and 2.2 higher. The castle then hides none of them on the nine screen shapes the game tests, and by the game's own rule they all stay inside the picture as it pulls back. The middle three or four pairs shine in front of the great tower, not open sky. This was worked out from the stars' outlines and hasn't been looked at. Look at it in the first build.

## Rules this changes

Approving this design approves these.

1. **"Levels stay as they are"**, settled during the story work. Lifted for Skykeep in the 16-crest game.
2. **"The camera stays as it is."** The first view gets a wider lens and a higher aim. The camera also looks only at nearby pieces, which changes nothing on screen.
3. **"Nothing new may be reachable from either top except the ground"**, from the wall-climb design of December 19. The lattice now leads to the wall, and from there to the roof crest.

One thing stays with the owner. A saved record holds a fingerprint of the level, and the new pieces change it. The same buttons still give the same run, step for step, but the record has to be made again. It's still marked "proposed", and only the owner can approve a new one. Do that once, after the third build. Until then, two of the project's tests fail on the branch, as expected.

## What stays exactly as it is

The start, the fountain, the paths, the four gates, the seals, the three crests, the coins, the people and everything they say, today's 17 pieces and their order, the hints, the other lands, the 11-crest game, and the review builds for the Ring Isles, the Ember Stair and the Crown.

## Limits

- **Frame time:** no worse than 20 ms on a computer and 40 ms on a phone for 95 frames in 100.
- **Coming home:** the pause stays under 150 ms. Time both ways home, from the pause menu and through a portal, which is the slower one. Use a finished build in Chrome on Balanced, with the computer otherwise idle. The last timing, 109 to 137 ms through a portal, was before the story went in, so time `main` first.
- **Art:** no new downloads. Aim for 4 more draw calls and 18,000 more triangles than today, the Citadel plan's budget. That's a target. Finished castle art hasn't been measured.
- Skykeep is already the heaviest land to draw. Measure before and after each build, on the same computer and the owner's phone.
- If a build misses a limit, stop and tell the owner before going on.

The extra pieces cost little by themselves. With all 87, the camera's work rises from about 0.02 to 0.10 ms a frame on this computer. Looking only at pieces within 16 units of Pip brings it back to 0.03, with an identical camera on all 2,720 recorded Skykeep frames and on 5,961 more through the hall, along the walls and on the ferry. It first goes wrong between 6 and 4 units. Stay well above that, because the first view puts the camera 10 units away on an upright phone.

## Builds

Each ends with the owner playing it on a computer and a phone. Each was also checked by itself: no dead ends, the recorded game identical, and room for the first view.

1. **Castle front and walls.** Pieces 17 to 58, 66 to 71 and 79 to 82: all the ground, walls, gatehouse, towers, the hall's outside and the belfry, which closes the corner of the wall. Two temporary pieces shut the great door (x −21.4 to −17.8, y 0 to 4.6, z −14 to −13) and the roof door (x 7 to 10, y 8 to 10.4, z −20.8 to −20). The first view, the haze, the ending's stars, the nearby camera check, the layout rules and their tests. The yard is empty until the next build.
2. **Courier School.** Pieces 72 to 78 and 83 to 86: the stations and the ferry. The bell and the stamp board.
3. **The great hall.** Pieces 59 to 65: the shelves and the sorting table. The pigeonholes. The two temporary pieces come out, and both doors stand open.

Today's 0 to 16 keep their numbers throughout. The new ones can be in any order until the record is made again.

Work on one branch, and merge it after the owner approves the third build. To compare, run `main` from its own folder beside it. The game doesn't need a switch between the two.

## Checks

Already run on the tested layout:

| Check | Result |
|---|---|
| Whole 16-crest recording, step by step against today | Identical, 14,868 steps, ends with 16 crests |
| The other recorded runs: three campaign sections, four journeys (up to the first finale), the practice corner and the wall kicks | Identical |
| New pieces overlapping today's 17 | None |
| Places Pip can reach with no way back | None in 17,738. The Citadel plan has 1,301 in 13,808. The count leaves out climbs that need three jumps in a row. Those add the tops of the west tower and the gatehouse, and Pip can walk back down from both |
| Court, great door, hall, shelves, roof, walls, lattice, court | Works, 32 s |
| School lattice, bell, wall, ferry, castle roof | Works, 16 s |
| Camera on both of those, wide and upright | Pip is never hidden, indoors or out. Never closer than 3.8 |
| First view, in a scratch copy of the game's framing code | Passes the game's own opening test in both camera modes on eleven screen shapes, with all three gates in full and the tallest spire on screen. The one exception is its rule that the lens never changes. The story's 20 tests for turning the picture toward somebody pass too |
| The game's own layout rules | One finding, the expected one: Skykeep no longer matches its fixed layout |
| The ending's stars, moved as above | None hidden, and all inside the picture, on nine screen shapes |
| Roofs Pip can reach | All but the great tower's and the belfry's. The west tower and the gatehouse take three jumps in a row |

Not run: type check, lint, the test suites, a production build, or any timing with finished art.

Each build should run:

- The first four checks above, kept as tests. "From anywhere Pip can stand, there's a way back without falling off" becomes a layout rule.
- Every station by its own move, and the easier moves that must fail: one or two jumps at the runway, a running or long jump at the second gap, one plain jump at the balcony.
- The first view and the ending's last picture at 1280×800, 844×390, 390×844, 360×800 and 320×568. All three gates in full, the tallest spire on screen, Pip clear of the touch controls, and all sixteen stars showing.
- The project's usual gates, with the two record tests listed as expected failures, and the picture in Firefox and WebKit as well.

## Calls made in this design

The owner hasn't ruled on these. They're open to correction.

- **Pip can go inside,** and the great door stands open from the third build on.
- **The two extra ways to the roof crest stay open.** Neither is quicker than the crates.
- **Stamps, not rewards.** Practice earns a bell, not a crest.
- **New written words:** a sign that says "Courier School", and a short notice as each stamp lands. Nothing recorded.
- **Nobody new indoors.** The hall is empty of people for now. The card in the corner still says "The courtyard", and the music doesn't change.
- **Reduced motion keeps today's first view.** Those players see less of the castle on arrival.
- **The ending's stars move up and shrink a little,** so the castle doesn't hide them. The other way is a lower hall and no great tower.
- **Skykeep's haze moves back,** so the towers show in their own colours.
- **The empty pigeonhole just sits there.** It says nothing, and can't be used.

## Left to the builder

- How the stone, roofs, windows, furniture, pennants and pigeonholes look, within the title castle's shapes and colours.
- Where the stamp board stands, clear of every recorded path.
- How battlements along the walls are drawn. They mustn't hide Pip or stop a drop.
- How the art is batched, and which roofs fade if they ever cover Pip. A pitched roof must, wherever Pip can get up to it: the west tower, the hall's two corner towers, and the two at the ends of the south wall.
- How the hall is lit. With its roof on, the bare hall is dim and blue inside. Paint the warm light on where possible, because real lamps cost frame time.
- The bell's and ferry's sounds, made with the game's own sound code.
- Whether the hall's corner towers, which overhang the island, sit on brackets or on rock.

## Not in this round

New crests, coins, enemies, people or recorded lines. Reading a crest's note again at its pigeonhole. Any other land. A release or a deployment.

## What the code says

Line numbers are for `15ca0d6`.

- **The level.** `buildM3Keep` (`src/game/content/keep-m3.ts:31`) copies the 11-crest level and appends to it. The review builds use it too. So add the castle where the full game is put together: `bindCampaign`, at the stage called "integrated" (`src/game/content/review-context.ts:148`). Append, never insert: pieces are known by number. `LEVELS.keep` stays untouched.
- **Only where the castle stands.** The haze and the stars share their code with the 11-crest game, and the first view shares its code with the review builds. Neither has the castle, so both keep today's look.
- **The fixed layout.** `validateCourtyard` (`src/game/course-validation.ts:99`) compares Skykeep with an exact copy. Give it the new list for the full game, and keep its gate and Crown checks. They pass.
- **Tests that name today's layout:** `keep-practice.test.ts:21` and `:38`, `campaign-shortcuts.test.ts:42` (climbing only on piece 16) and `review-context.test.ts:32`, all in `src/game/tests/simulation`. In `src/game/tests/interface`, `route-view.test.ts:51` requires the opening lens never to change. Its other checks stay, and pass.
- **The fingerprint.** `contentFingerprint` (`src/game/replay-recording.ts:71`) covers every piece. The record is `docs/verification/m3-campaign-freeze.json`, marked "proposed", decision O09 pending. Two things compare it. `npm run freeze:m3` already fails on `main`, because it also covers source files that have changed since, `sim.ts` among them. Two tests in `scripts/desktop-soak/checks.test.mjs` (`:51` and `:90`), part of `npm test`, pass today and will fail from the first build. Until the record is made again, compare the runs step by step with `main`. Don't refresh the record on the owner's behalf.
- **The first view.** `RouteView` (`src/game/route-view.ts:86`) already handles it. Two things change for Skykeep: the lens it returns, and a look point 0.73 higher, or 0.15 on an upright phone. Both follow its own `amount`, so they ease in and out with the rest. It gives up if the camera would touch a wall, and the gatehouse is clear of it. The renderer already takes the lens from each frame (`src/game/render.ts:2060`).
- **The nearby check.** `src/game/render.ts:2054` and `:2110` pass every piece to the camera.
- **The haze.** `src/game/art/daylight.ts:18` has the pair for each land, and `:167` has the Performance pair.
- **The stars.** Their size and height are set at `src/game/art/court-trim.ts:151`. `src/game/art/home-sky.test.ts` has the same sum written out, so it changes with them.
- **Fading roofs.** `CameraCover` (`src/game/camera-cover.ts`), through `registerCover` in `src/game/art/skykeep.ts`.
- **The title castle.** `belfries()` (`src/game/art/title-garden.ts:77`).
- **Lesson lines.** `src/game/lessons.ts:87` has one for each of the nine moves, worded for keys, controllers and touch. A level shows them through its `cues` (`src/game/levels.ts:170`), which the fingerprint leaves out.
- **Reading the moves.** Each has its own name in `player.action` (`src/game/sim.ts:117`). A second wall kick shows as `actionT` dropping back to zero while the action is still `wall`. A pull-up changes the action, so remember the move that left the ground.
- **A record beside the save.** `src/game/story/record.ts` is the pattern. The save itself rejects fields it doesn't know.
- **Ledge grabs** can only be switched off for one pair of walls (`src/game/levels.ts:88`). Nothing here needs more.
- **Gaps reach further than they look.** A far edge catches Pip from about 0.9 below. A long jump covers 3.9 on flat ground but clears a gap of 6.25, and a running jump clears 5.5.
- **Scenery that reads the 11-crest level directly:** `skykeep-garden.ts` and `skykeep-paving.ts`. Nothing on its list of props stands in the school's yard. The nearest is a tree at x 22.5, z 8.
- **Trim.** `src/game/art/skykeep-finish.ts:48` puts the practice corner's brass trim on every piece from 7 up. Stop it at 16, or all 70 new ones get it.
- **Birds.** From the third stage of the restoration they circle at x ±31, 11.6 to 14 high, between z −33 and −21 (`src/game/art/wildlife.ts:123`). That's just over the hall roof and up to the great tower's face. Move the circle clear.

## Appendix: the tested layout

Numbers follow today's 0 to 16. Ground pieces are listed first. Some towers and walls overlap each other, as today's roof ledge overlaps its wall. Pieces 17 to 20 are grass and 21 is sand. 24, 28, 59 to 65, 73 and 83 to 86 are wood. The rest are stone. Materials don't change how Pip moves.

| # | Piece | x | y | z | |
|---|---|---|---|---|---|
| 17 | west tower ground | −30 to −24 | −4 to 0 | −18 to −12.8 | |
| 18 | west ground | −28 to −24 | −4 to 0 | −12.8 to −10 | |
| 19 | west strip | −28 to −24 | −4 to 0 | −10 to 30.4 | |
| 20 | south strip | −24 to 49.4 | −4 to 0 | 23 to 30.4 | |
| 21 | yard floor | 24 to 49.4 | −4 to 0 | −13.2 to 23 | |
| 22 | castle floor | −14 to 14 | −4 to 0 | −38 to −19 | |
| 23 | porch floor | −24.8 to −14 | −4 to 0 | −27 to −19 | |
| 24 | jetty | −2 to 2 | −0.6 to 0 | 30.4 to 36.4 | |
| 25 | west wall, low | −28 to −25 | 0 to 3.2 | 5 to 26.4 | |
| 26 | corner landing | −28 to −21.8 | 0 to 6.4 | −13 to −10.4 | |
| 27 | west wall, high | −28 to −25 | 0 to 6.4 | −10.4 to 5 | |
| 28 | lattice bridge | −25 to −22.5 | 5.9 to 6.4 | 2.9 to 4.7 | |
| 29 | south wall, west | −25 to −5.4 | 0 to 3.2 | 27.4 to 30.4 | |
| 30 | south wall, east | 5.4 to 46 | 0 to 3.2 | 27.4 to 30.4 | |
| 31 | east wall | 46.4 to 49.4 | 0 to 3.2 | −8.4 to 26.4 | |
| 32 | postern, left | 18.8 to 19.6 | 0 to 6.4 | −11.4 to −8.4 | |
| 33 | postern arch | 19.6 to 22.6 | 4 to 6.4 | −11.4 to −8.4 | |
| 34 | yard north wall | 22.6 to 41.6 | 0 to 6.4 | −11.4 to −8.4 | |
| 35 | south-west turret | −29 to −25 | 0 to 5.8 | 26.4 to 30.4 | |
| 36 | south-east turret | 46 to 50 | 0 to 5.8 | 26.4 to 30.4 | |
| 37 | gatehouse west | −5.4 to −2 | 0 to 7.4 | 26.8 to 30.4 | |
| 38 | gatehouse east | 2 to 5.4 | 0 to 7.4 | 26.8 to 30.4 | |
| 39 | gatehouse arch | −2 to 2 | 4.4 to 7.4 | 27.2 to 30 | |
| 40 | west tower | −30 to −24.8 | 0 to 11 | −18 to −12.8 | |
| 41 | porch front, left | −24.8 to −21.4 | 0 to 6.4 | −14 to −13 | |
| 42 | porch front, right | −17.8 to −13 | 0 to 6.4 | −14 to −13 | |
| 43 | over the door | −21.4 to −17.8 | 4.6 to 6.4 | −14 to −13 | |
| 44 | porch west | −24.8 to −23.8 | 0 to 6.4 | −27 to −18 | |
| 45 | porch north | −23.8 to −14 | 0 to 6.4 | −27 to −26 | |
| 46 | porch roof | −24.8 to −14 | 5.8 to 6.4 | −26 to −14 | |
| 47 | porch roof, step | −14 to −13 | 5.8 to 6.4 | −20 to −14 | |
| 48 | hall west, back | −14 to −13 | 0 to 10.4 | −38 to −25.4 | |
| 49 | hall west, front | −14 to −13 | 0 to 10.4 | −21 to −20 | |
| 50 | hall west, over the arch | −14 to −13 | 4.6 to 10.4 | −25.4 to −21 | |
| 51 | hall north | −13 to 13 | 0 to 10.4 | −38 to −37 | |
| 52 | hall east | 13 to 14 | 0 to 10.4 | −38 to −20 | |
| 53 | hall front, left | −13 to 7 | 8 to 10.4 | −20.8 to −20 | |
| 54 | hall front, right | 10 to 13 | 8 to 10.4 | −20.8 to −20 | |
| 55 | hall roof | −14 to 14 | 10.4 to 11 | −38 to −20 | |
| 56 | great tower | −4.5 to 4.5 | 0 to 16.5 | −39 to −33 | |
| 57 | hall turret, left | −16 to −12 | 0 to 14 | −39.5 to −35.5 | |
| 58 | hall turret, right | 12 to 16 | 0 to 14 | −39.5 to −35.5 | |
| 59 | shelf 1 | 10 to 13 | 0 to 1.35 | −34.9 to −32.55 | |
| 60 | shelf 2 | 10 to 13 | 0 to 2.7 | −32.55 to −30.2 | |
| 61 | shelf 3 | 10 to 13 | 0 to 4.05 | −30.2 to −27.85 | |
| 62 | shelf 4 | 10 to 13 | 0 to 5.4 | −27.85 to −25.5 | |
| 63 | shelf 5 | 10 to 13 | 0 to 6.7 | −25.5 to −23.15 | |
| 64 | terrace step | 7 to 13 | 0 to 8 | −23.15 to −20.8 | |
| 65 | sorting table | −3 to 3 | 0 to 0.9 | −28.6 to −27 | |
| 66 | battlement −11 | −11.8 to −10.2 | 8 to 8.5 | −12.8 to −12 | |
| 67 | battlement −6.6 | −7.4 to −5.8 | 8 to 8.5 | −12.8 to −12 | |
| 68 | battlement −2.2 | −3 to −1.4 | 8 to 8.5 | −12.8 to −12 | |
| 69 | battlement 2.2 | 1.4 to 3 | 8 to 8.5 | −12.8 to −12 | |
| 70 | battlement 6.6 | 5.8 to 7.4 | 8 to 8.5 | −12.8 to −12 | |
| 71 | battlement 11 | 10.2 to 11.8 | 8 to 8.5 | −12.8 to −12 | |
| 72 | ledge block | 24.6 to 27 | 0 to 3.2 | −8.4 to −6 | |
| 73 | lattice | 28 to 31 | 0 to 6.4 | −8.4 to −7.2 | climbs on its south face |
| 74 | balcony | 32 to 35.2 | 0 to 3.9 | −8.4 to −5.6 | |
| 75 | wax seal | 32.2 to 35 | 0 to 0.25 | −5.2 to −2.4 | |
| 76 | three-jump ledge | 36.8 to 40.4 | 0 to 5 | −8.4 to −4.8 | |
| 77 | shaft, left | 41.6 to 42.4 | 0 to 8.5 | −8.4 to −4.4 | |
| 78 | shaft, right | 45.6 to 46.4 | 0 to 8.5 | −8.4 to −4.4 | |
| 79 | belfry | 41.6 to 46.4 | 0 to 8 | −13.2 to −8.4 | |
| 80 | belfry back | 41.6 to 46.4 | 8 to 11.4 | −13.2 to −12.6 | |
| 81 | belfry side | 45.8 to 46.4 | 8 to 11.4 | −12.6 to −8.4 | |
| 82 | belfry roof | 41.2 to 46.8 | 11.4 to 11.9 | −13.6 to −8 | |
| 83 | lane pad 1 | 27 to 30.2 | 0 to 0.75 | 21.8 to 25 | |
| 84 | lane pad 2 | 27 to 30.2 | 0 to 0.75 | 13 to 18 | |
| 85 | lane pad 3 | 27 to 30.2 | 0 to 0.75 | 3.2 to 6.6 | |
| 86 | mail ferry | 17 to 19.8 | 6.7 to 7.2 | −15.3 to −12.5 | slides 3.2 either way in x, 9 s there and back |
