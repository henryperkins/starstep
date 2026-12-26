# Skykeep: a castle, a courtyard and a training ground

**Status:** Proposed on December 24, 2026. Revised on December 25. Henry authorized Build 1 with “Begin build 1.” Work is in progress. Acceptance awaits Henry’s playtests on a computer and a phone.

**Merges:** the proposal given in chat on December 24, and "STARSTEP-Skykeep-Citadel-Redesign-v0.4.zip", called the Citadel plan here.

**Evidence.** Scratch runs used the game at `15ca0d6`. The [checks](#checks) distinguish the original 87-piece study from the revised 95-piece proposal below. The latter has simulation evidence for specific routes and misses. It still needs the builds, rendered checks and owner playtests.

**Scope.** Change only integrated Skykeep in the 16-crest game. Keep the first 17 pieces and add 78 over three builds. Change the opening view, haze, ending stars, practice text and the three rules below. Keep movement, bindings, campaign progress, save format, recorded words, the 11-crest game and all review builds unchanged.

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

None of it is required or timed, and stamps don't count toward the campaign. There are no new crests: the story fixes them at sixteen.

**It has failed, even if it works, when** the castle is only scenery, a returning player takes longer to reach a gate, training gets between a player and a crest, or a phone runs worse than it does now.

## Visual references

These six AI-generated mockups show how Skykeep could look at different points in play. The gate plaques use shorter labels and the school stations sit closer together for the view. Use the [layout](#layout) for distances and the [first view](#the-first-view) for camera framing.

### Courtyard arrival

![Pip faces the fountain, five towers and four gates. A lantern marks the open hall entrance to the left of Meadow Rise.](2026-12-24-skykeep-castle/01-courtyard.webp)

The lantern above the wooden door on the far left marks the way into the hall. The three front gates sit beneath the castle, with the purple Crown gate on its own tower to the right.

### Phone arrival

![The five spires and three front gates fit above Pip, with the joystick, Dive and Jump below.](2026-12-24-skykeep-castle/05-portrait.webp)

The portrait view keeps all three front gates and the tallest spire in sight. Pip stands clear of the touch controls.

### Courier School

![Pip runs past the nine-slot stamp board toward the jump pads, climbing lattice, wax seal, ledge and bell.](2026-12-24-skykeep-castle/02-courier-school.webp)

The three white marks lead to the triple-jump ledge. The shaft to its right gives Pip room to kick between the walls on the way up to the bell.

### Mail ferry

![Pip jumps from the east wall onto the timber ferry. A path under the arch leads back to the lawn.](2026-12-24-skykeep-castle/03-mail-ferry.webp)

The ferry carries Pip west toward the roof above the gates. A missed transfer leaves a way back on foot under the arch.

### Great hall

![Sixteen filled pigeonholes and one empty one face a sorting table. Seven timber platforms rise to an open arch.](2026-12-24-skykeep-castle/04-sorting-hall.webp)

The shelves climb to the roof door. The mockup shows seven. The [layout](#appendix-proposed-layout) has six (59–64). With all sixteen crests saved, the seventeenth pigeonhole stays empty.

### Skykeep restored

![Two wings of eight stars frame the castle above the gold diadem and fourteen lit seals.](2026-12-24-skykeep-castle/06-restored.webp)

This ending shows fourteen crests saved. The mockup spreads the stars into open sky. The [ending design](#the-endings-stars) places the inner pairs against the great tower.

## Approaches

| Approach | Trade-off | Result |
|---|---|---|
| Build the Citadel plan as written | One tidy, compact layout with the gates in the castle's own doorways. It moves the start, all four gates, all three Skykeep crests and all three people, so the recorded inputs stop working in Skykeep | Not recommended |
| **Build around today's court, and bring in the Citadel plan's best ideas** | Everything the game relies on stays put. The scratch runs followed the same routes on the same inputs, though the level fingerprint changes. The castle has to fit round what's there, so it isn't symmetrical | **Recommended** |
| Scenery only: draw a castle behind the wall | Least work. Nothing to walk into, and no training ground | Not recommended |

### What came from where

| Idea | From | What testing changed |
|---|---|---|
| Nothing that's there now moves | First proposal | |
| Hall with sixteen pigeonholes and an empty seventeenth | First proposal | Shelves lowered from 1.6 to 1.35 a step |
| Walkable walls, gatehouse and lattice | First proposal | Add parapets and a walk back under the ferry for missed moves |
| A stamp for each move | First proposal | The stamp checks the move, because a gap or height can't |
| Match the title screen's five towers | Citadel | Colours matched too |
| Show all three gates on an upright phone | Citadel | Done with the camera. The gates stay where they are |
| "Courier School" | Citadel | |
| Backflip up, then pound a wax seal below | Citadel | A plain jump fell short of the raised balcony at 3.9 |
| Wall kicks up a shaft to a belfry | Citadel | A bell at the top, not a crest |
| Three marks on the ground for three jumps | Citadel | Raise the ledge from 3.65 to 5.0. Two jumps reached the lower one |
| A longer long-jump gap | Citadel | 3.8 wide, not 4.6 |
| Mail ferry back to the castle roof | Citadel | Extend the landing ground beyond the lawn and leave the arch open below |
| Low, widely spaced battlements | Citadel | Keep decorative teeth low. Give the two exposed school walls solid outer parapets |
| Full camera checks, a nearby check to compare and a small art budget | Citadel | The nearby check matched on the sampled routes. Start with the full check |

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

Units are the game's own. North is −z, east is +x. Pip is 0.64 wide and 1.16 tall. The [appendix](#appendix-proposed-layout) gives the starting dimensions. A change needs fresh [checks](#checks) for every affected build.

### Courtyard

- Low walls, 3.2 high, on the south, the east and the south-west. High walls, 6.4, beside the castle and along the school's north side.
- A gatehouse faces the start, with a landing outside it over the sky. Keep its walkable roof (37 to 39) flat with low battlements, like the porch and hall roofs.
- The lattice's top joins the west wall by a short bridge.
- Leave deliberate island exits beyond the practice routes. An off-island fall still costs two hearts. Protect every station and its return path from the first build that exposes it.
- Keep the original lawn (0, K00) in its own illustrated batch. The opening replaces that batch with a lawn cut to K00's bounds, so the new grass tops (17 to 20) must be in a separate batch that survives the swap. Reuse the grass paint, not K00's fountain contact map. Soften the old cliff shadow only where new ground meets K00. Keep it on exposed edges. Don't fill the whole outer rectangle with grass.

### Castle

- The great door is at x −19.6, z −13.5, left of the crates. The porch turns the player right, into the hall.
- Pell's recorded line sends the player to the "Green gate, far left", and the great door is further left still. It mustn't look like a gate: plain wood, no green, no glow, no sign.
- From the start, 61% of the door's opening is in plain view. The crates hide most of its lower half. Hang a lantern over the arch, so it shows above them.
- The hall is 26 by 17 inside and 10.4 to the eaves. The gate wall is its south wall. The great tower's face, on Pip's left coming in, carries the pigeonholes.
- A pigeonhole fills when its crest is saved, by the same rule as the seals outside.
- The shelves are on the east side. The door at the top opens on to the gate wall's roof at 8.0.
- Build 3 must close the seam between shelf 59 and turret 58. Extend the shelf north from z −34.9 to −35.5 so the two faces meet. If that blocks the route, try the original bounds with non-colliding trim over the 0.6 gap. The chosen option must pass the visibility, traversal and recovery checks before acceptance.
- Keep the porch (46–47), hall (55) and belfry (82) roofs flat and walkable like the gatehouse. Keep the hall ceiling solid. The courtyard and finale cameras need a clear view of the ending stars over the roof. Pip can also reach the great tower (56), so its spire needs the same camera treatment as the other pitched roofs.
- Pell stays in the court. The player meets Pell on the way from the great door to the start, which suits "I set out to meet you on Tuesday."

### Courier School

| Station | Move | Piece | Tried | Easier ways in |
|---|---|---|---|---|
| Steps, today | Jump, hold to go higher | 8 to 10 | Unchanged | |
| Pads, today | Long jump, 1.8 gap | 11, 12 | Unchanged | |
| Low walls, today | Wall kick | 13, 14 | Unchanged | |
| Lane, first gap | Longer long jump, 3.8 | 83 to 84 | 65% | A running jump, 53% |
| Lane, second gap | Run, jump, then dive in midair, 6.4 | 84 to 85 | See [timing trials](#what-changed-after-review) | A dive from the ground fell short |
| Runway | Three jumps in a row, 5.0 up | 76 | 100% in the original sample | One and two jumps fell short from the runway |
| Balcony | Backflip, 3.9 up | 74 | 95% | Two jumps in a row, 8%. One fell short |
| Wax seal | Pound | 75 | 86% | |
| Ledge block | Hang and pull up, 3.2 | 72 | 35% | |
| Lattice | Climb, and climb down | 73 | Up in 2.1 s | |
| Shaft | Wall kicks one after another, 8.0 up | 77, 78 | 81% | Up the lattice and along the wall |
| Mail ferry | Riding something that moves | 86 | Ride of 3.8 s | |

The percentages come from scripted attempts on the original layout with varied positions and timings. They describe those samples only. Across twelve stations there are nine stamps. The original pads (11–12) and first lane gap (83–84) share Long jump. Both wall pairs share Wall kick. The ferry is a ride without a stamp.

- Paint three takeoff marks on the yard floor (21), in northbound order with `(x, z)` at `(38.6, 7.7)`, `(38.6, 3.4)` and `(38.6, −2.0)`. They line up with the centre of ledge 76 (x 36.8 to 40.4). The last is 2.8 short of its south face at z −4.8. The marks teach the timing. Any launch position on 21 can qualify. Allow a grab and pull-up from the third jump.
- Two footprints on the wax seal show where to stand for the backflip: back to the balcony, 1.5 to 3 from its face.
- Use the existing lessons except on 84. Show “Run, jump, then dive in midair” with the current controls (Space then F on the default keyboard, A then B on a standard pad). On touch show “Run, tap Jump, then tap Dive in the air.” Holding Dive in midair triggers a pound. Sliding from Dive to Jump belongs to the first gap. Keep the instruction readable while Pip stands on 84 and bring it back on each retry. Leave the general dive lesson unchanged.
- Keep the shaft a wall-kick lesson. A descending jump can grab an inner rim, but a wall kick cannot turn into a ledge hang. A higher contact can attempt the ordinary step-up instead. Neither getting onto a rim nor entering the belfry substitutes for the two alternating kicks the stamp requires.
- Start with the ferry deck at 7.2. At the west stop the gap to the roof is 0.8 and the rise is 0.8. Three aligned run-offs at and within 0.25 seconds of that stop reached the roof without Jump, both at 7.2 and at the suggested 7.55. Don't raise it just to fix a supposed mandatory hop: the higher deck also raises boarding from the east wall from 0.8 to 1.15. Test both transfers with real inputs before changing the height.

### A walk back from a miss

- Open the recovery route in Build 1, before the lessons. On 31 and 34, solid outer parapets 90 and 91 rise 0.75. The grounded step limit is 0.63 (0.55 plus 0.08 slack). Pip walked over 0.60 in the trial. Keep the clear walk along the tops, the descent into the yard and the approach to the ferry over arch 33.
- A jump can clear a parapet. Lay a stone walk at lawn height along the east (88), around the belfry (87) and behind the ferry (89). Give it low outer walls (92–94) to stop a slide. From 88 go north onto 87, west across x 24 to 89, then south near x 21 onto the original lawn (K00) and under 33. Keep these joins flush, lit and free of props. Show the way back with the paving and the arch. Leave the other island edges open.
- Count a miss from a station, wall, shaft, belfry or ferry approach through the end of the coast or slide, even when Pip briefly touches a safe surface. Short, long and sideways misses must allow a retry or a walk back without a lost heart, respawn, special move or menu. Keep testing through both ferry stops and both directions of travel. Choosing to jump off the outside of the return walk is an island exit.

**December 25, 2026.** A late dive after a long or triple jump from the belfry roof (82) could carry Pip beyond the walk and cost two hearts. Henry approved enlarging the walk as needed. For Build 1 we chose outer edges at x 76 and z −42.8, giving 29.2 units of clearance east and north of the roof, including the low walls. Henry also approved deepening only wall 30 east of the gatehouse by 4 units so Pip can slide to a stop after diving from wall 31.

### The roof crest

The castle opens two more ways to Over the Gate. The crates are still the quickest, and still what the hint suggests.

| Way | Time on autopilot |
|---|---|
| Crates, as today | 7 s |
| Lattice, wall and castle roof | 13 s |
| Great hall and shelves | 25 s |

## The stamp board

The original steps award High jump, the original pads award Long jump and the original low walls award Wall kick. Each move fills one slot, whichever qualifying station Pip completes first. A ferry ride or simply reaching a destination adds nothing.

| Stamp | Lands when Pip |
|---|---|
| High jump | takes off from step 9 with `jump`, `double` or `triple`, holds Jump for at least six rising ticks (0.1 s at 60 Hz) and lands directly on step 10. A dive at any point before landing cancels the attempt |
| Long jump | takes off with a long jump and lands without changing moves, from 11 to 12 or from 83 to 84 |
| Wall kick | kicks off both walls of the same pair in either order (13/14 or 77/78), without landing or changing moves between them |
| Three jumps | launches the third jump (`triple`) from anywhere on yard support 21 and lands on 76 or grabs 76 and pulls up onto it on the same attempt |
| Backflip | gets on to balcony 74 from a backflip, by landing or by pulling up after grabbing it on that attempt |
| Pound | hits wax seal 75 with a pound, even if the pound starts and lands in the same tick |
| Dive | jumps from 84, starts a dive while airborne on that jump and lands on 85 still diving. A ground dive, interruption, grab or other touchdown ends the attempt |
| Ledge | pulls up on to ledge block 72 or the catch block by the courtyard lattice (15), after a ledge grab |
| Climb | attaches to lattice 16 or 73 from below its top, moves upward while climbing and reaches the top of that same lattice by mantle or landing. Count the rise before the mantle. Lowering from the top and immediately pulling back up earns nothing |

- Capture takeoff support and move, jump hold, actual wall kicked, interruptions, grabs, climb entry, height gained while climbing and the landing support and action before `onLand`. Carry a qualifying move through a pull-up only for the same grab and target. Track the two kicks separately from the old practice counter. Clear the first on landing, an intervening move, another pair, damage, reset or leaving Skykeep. A repeat on the same wall cannot complete the pair.
- Read those facts after each fixed step in integrated Skykeep. Keep stamp state out of gameplay, inputs, replays and the campaign save. An earlier scratch reader separated some scripted successes from shortcuts. Verify the final rules below against the actual events.
- Queue one small completion toast for the next rendered HUD update, clear of Pip and the controls. It must show during a wall kick while `CueLane` is hidden. If the same step raises the matching practice cue, reuse its text in the toast and consume just that cue instance for its whole lifetime, including after landing. Send one announcement through the existing live region. Earlier and unrelated cues keep their normal behaviour and cannot suppress a stamp. A repeat earns no toast or announcement from the board.
- It's kept in its own small record, apart from the save, as the story's is. Lost or damaged, it starts blank and never blocks play.
- The ninth stamp rings the bell and raises the belfry's pennants. They stay up after a reload without ringing the bell again. Pip can ring the bell at any time by jumping into it.
- No crest, coin or unlock comes of it, and the game's own suggestions never send a player here.

## The first view

| Screen | Now | New |
|---|---|---|
| Wide, and phones held sideways | 52° lens, looking about 17° down | 60° lens, looking 12° down |
| Upright phones | 52° lens, looking about 17° down. The outer gates are 41% visible at 390×844 | 68° lens, looking 16° down. All three gates are fully visible |

Use the current opening blend and portrait weight. At intermediate aspects the lens and look angle fall between the table values. Preserve Free Camera and manual control.

It keeps the three rules that the game's own test already sets for this view. The nearest coin sits below the Ring gate's sign, the restored crown has room above it, and Pip's feet stay out of the bottom quarter of the screen, or the bottom third on an upright phone.

It applies where today's start framing does, and eases back to the usual camera in the same way. In between, it blends by the measure the game already uses for upright screens. Free camera and the player's own camera moves are treated as they are now.

The picture closes in a little as Pip walks from the start to the fountain, because the lens is returning to 52°. Judge that by playing it, on a phone most of all. With reduced motion on, skip only the castle's extra field of view and look-point lift. Keep today's pullback, tilt, lift and reduced-motion easing. The new castle is still there, but full gate or spire visibility isn't required in that view.

### The haze

Skykeep's haze starts 25 units from the camera and is complete at 64. In the first view that would take 83% of the great tower's colour, and about 90% of the hall's corner towers'. Three of the five towers would fade into the sky. Start it at 32 and finish at 120, and they lose 16% and 19%. Both settings were looked at in the game itself, with the bare pieces loaded in memory.

The gates come out a little clearer too. Haze takes 17% of their wall's colour now, and almost none after. In the active integrated castle, use the **Distant haze** switch in both illustrated play and graybox on every preset.

- **Haze on:** start at 32 and finish at 120.
- **Haze off:** start at 48 and finish at 160. This lighter setting gives the towers more of their own colour. At a sample depth of 56 units the fog curve gives about 1.5% fog with Haze off and 18.3% with it on. Check the difference in the rendered arrival.

Keep the title skyline, the sky and the mountains as they are.

### The ending's stars

The finale leaves sixteen stars in the sky over the gates, and the castle goes up right where they hang. Left alone, four of them would be fully hidden in the ending's last picture on a computer screen, and two on an upright phone.

In integrated Skykeep, take `fit = constellationFit(camera.aspect)` and `s = 0.8 * fit`. Set `sky.scale.set(s, s, 1)` and `sky.position.y = 13.3 * (1 - s) + 2.2`. That gives `y′ = 15.5 + s * (y - 13.3)`. The pivot at 13.3 always lands at 15.5. Fit is 1 at 844×390 and 1280×800, about 0.557 at 390×844. Substituting `1 - fit` for `1 - s` loses part of the lift and hides inner stars behind the hall.

Apply that transform to each path's sky parent, including the illustrated `SunwingStars`, its outlines during loading or failure, the connecting thread and the separate graybox outlines. Use the camera drawing that frame, including the finale camera, and set absolute values again after resize or a camera change. Preserve local coordinates, reveal timing and the gate-mounted `SunwingDiadem`. The middle pairs shine against the great tower. Keep bright windows and trim clear of them.

## Rules this changes

These are the proposed exceptions to earlier decisions. Each takes effect only in its approved build.

1. **"Levels stay as they are"**, settled during the story work. Lifted for Skykeep in the 16-crest game.
2. **"The camera stays as it is."** The first view gets a wider lens and a higher aim. Keep full collision checks by default.
3. **"Nothing new may be reachable from either top except the ground"**, from the wall-climb design of December 19. The lattice now leads to the wall, and from there to the roof crest.

Approval of this design does not approve a new campaign freeze. That is still the owner's decision (O09); see [Replay parity and freeze](#replay-parity-and-freeze).

## What stays exactly as it is

The start, the fountain, the paths, the four gates, the seals, the three crests, the coins, the people and everything they say, today's 17 pieces and their order, the hints, the other lands, the 11-crest game, and the review builds for the Ring Isles, the Ember Stair and the Crown.

## Limits

- **Frame time:** p95 at or below 20 ms on a computer and 40 ms on the owner's phone. Repeat matched foreground runs on the existing courtyard path, and measure the new routes separately as they open. The candidate must not show a repeatable slowdown on the phone on the matched path.
- **Coming home:** the pause stays under 150 ms. Time both routes from the last displayed frame before the return to the first rendered, playable Skykeep frame, not just the world-load call. Measure the pause-menu return and the slower portal return separately; record the first return and warmed repeats. The old portal result of 109 to 137 ms was before the story went in, so measure the baseline again.
- **Build under test:** use the isolated **integrated** production QA build, via `scripts/study-build.mjs`, for both the pinned `main` baseline (`15ca0d6`) and each candidate. Before timing, check the served revision, all 16 objective IDs, and the active Skykeep layout (17 pieces on the baseline, the expected pieces, castle flag and temporary closures on the candidate). The ordinary production build is the 11-crest game and doesn't test the castle.
- **Production comparison.** For each exact integrated build, play the illustrated arrival from Start past the fountain and back from a gate with the normal production treatments on. Use the actual characters, foliage, wind, lighting and route camera. Verify `courtyardView`, `breeze`, `living` and `story` are active. Record the served commit, build profile, URL, treatment flags, save, device, browser, viewport, effective preset, scenery settings and motion mode. Pair the footage, camera traces and frame times with the same run on the baseline. Check phone framing separately and label emulated results as such. Phone performance and owner acceptance require the owner's phone.
- **Historical comparison.** Keep the integrated study soak. Its `--hero study` path adds `p5=before` (`scripts/desktop-soak/run.mjs`), which disables the treatments above. Run the production comparison separately on the isolated integrated build with the default treatments, even when the freeze check blocks the soak.
- **Art:** no new downloads. Aim for 4 more draw calls and 18,000 more triangles than today, the Citadel plan's budget. That's a target. Finished castle art hasn't been measured.
- Skykeep is already the heaviest land to draw. Measure before and after each build on the same computer and phone. Keep the browser, viewport, graphics settings and starting save the same across each pair: Chrome on Balanced on the idle computer, and the same phone browser and preset for both phone runs. Note the effective quality if a preset falls back.
- If a build misses a limit, stop and tell the owner before going on.

In the original 87-piece study, the live camera's work rose from about 0.02 to 0.10 ms a frame on this computer. Filtering to 16 units from Pip gave 0.03 ms and identical views on 2,720 recorded Skykeep frames plus 5,961 through the hall, walls and ferry. Differences appeared between 6 and 4 units.

Keep the full check unless matched runs on the actual stage show a repeatable, meaningful frame-time benefit from filtering. Include the cost of building the candidate list. If the two checks disagree, use the full result and keep the full check for that build.

## Builds

Henry must explicitly approve Build 1 before work starts. Each build ends with a separate owner playtest on a computer and a phone. Get acceptance before starting the next build. The freeze, merge and production release require separate decisions. The counts include today's 17 and any temporary closures. Run the checks on the actual pieces present in that build.

1. **Castle front and walls, 79 pieces.** Add 17–58, 66–71, 79–82 and 87–94. Include the belfry, both parapets and the whole return walk. Temporarily close the great door (x −21.4 to −17.8, y 0 to 4.6, z −14 to −13) and roof door (x 7 to 10, y 8 to 10.4, z −20.8 to −20) with two solids. Include the first view, haze, stars, camera checks and layout rules. No new stations yet.
2. **Courier School, 90 pieces.** Add 72–78 and 83–86, the lessons, bell and stamp board. Keep both doors shut and repeat the recovery checks with the ferry moving.
3. **The great hall, 95 pieces.** Add 59–65 and the pigeonholes, close the shelf seam and remove both temporary doors. Check the full lap.

Keep 0–16 in order throughout. The other numbers identify pieces in this design. Map them to the actual support indices in each build, including the moving ferry. Use appendix order in the final build and pin it before recording.

Work on one branch. Make the baseline and candidate QA builds from separate, clean isolated checkouts. The game doesn't need a switch between the two. Merge only after the owner approves the third build and the freeze decision and checks below are resolved.

## Checks

The original 87-piece study used the old bounds for 59 and ended at 86. Its results below describe sampled routes. The correction tests that follow supersede its recovery and roof conclusions.

| Check | Result |
|---|---|
| Inputs from the whole 16-crest run, step by step against today | Same gameplay route over 14,868 steps, ends with 16 crests. This is not a matching replay fingerprint or hash |
| Other recorded inputs: three campaign sections, four journeys (up to the first finale), the practice corner and the wall kicks | Same gameplay routes in the scratch comparison |
| New pieces overlapping today's 17 | None, including the ferry's full x sweep. The static gate approaches and Crown semicircle pass the live validator |
| School lattice (73) | The south face is 1.2 deep and 6.4 exposed above the yard. Both lattices' bars merge into one geometry; the second adds 180 triangles, not a separate lattice mesh |
| Return search | The 17,738 sampled positions excluded triple jumps and failed to expose the losses on the north wall and ferry. Test through a full stop |
| Court, great door, hall, shelves, roof, walls, lattice, court | Works, 32 s |
| School lattice, bell, wall, ferry, castle roof | Works, 16 s |
| Camera on both of those, wide and upright | Pip is never hidden, indoors or out. Never closer than 3.8 |
| First view, in a scratch copy of the game's framing code | Passes the game's own opening test in both camera modes on eleven screen shapes, with all three gates in full and the tallest spire on screen. The one exception is its rule that the lens never changes. The story's 20 tests for turning the picture toward somebody pass too |
| The game's own layout rules | One finding, the expected one: Skykeep no longer matches its fixed layout |
| The ending's stars, moved as above | The decoded `SunwingStars`, fallback outlines and thread showed no blocked or cropped sampled vertices against the blockout at 65 reveal samples per aspect, on the game's nine test aspects plus three others. This is a ray and projection check, not an illustrated playtest |
| Graybox finale outlines | Without the shared transform, the hall roof blocked points in both landscape sizes checked, and the outer stars cropped at 390×844 and 320×568. The shared transform cleared the sampled points at all four sizes |
| Roof access | The study reached the west tower and gatehouse with three jumps. Later routes also reached the great tower and belfry |

### What changed after review

These historical checks used the earlier return walk bounds (x 62.4, z −30.4) in memory on the game code at `15ca0d6`. The Free Camera routes start at spawn unless a starting support is given. A tick is 1/60 s. None of the proposed art, camera logic, lessons or stamps was implemented in that study.

| Test | Result |
|---|---|
| Climb 73, run north on 34 and release at speed near z −11.01 in the original | Pip coasted past the 1.8 strip behind the wall and respawned with six hearts. With the same inputs, 91 stopped Pip on 34 at z −10.78. Pip walked back over 33 with eight hearts |
| Jump north from 33 onto 86 near the east stop, then release while aboard or jump again | Both original runs lost two hearts. One touched K00 before sliding off. On the revision Pip stopped on 89 near (21, −19.4) and (21, −19.9), then walked south across K00 and under 33 with eight hearts |
| From 31 at (47, 0), run east 12 ticks, hold Jump and east 20 ticks, dive and release | Stopped on 88 at x 60.92. Walked north, west and south via 87, 89 and 33 to the court with eight hearts |
| Wall and shaft departures | In 360 fixed starts on 31, 33, 34, 77, 78 and 82 with different run-ups, jumps and dive timings, Pip finished grounded with eight hearts. This checks the stop only |
| Great tower and belfry | A triple jump into a dive from 57 reached 56. A standing jump on 77 and a northbound second jump reached 82. Both worked in the original and revised layouts. On the revision Pip returned via 55 → 1 → K00 and 77 → 21 → K00 respectively, with eight hearts, including with the hall shut |
| Shelf 59 extended to z −35.5 | Entered from the court, jumped onto 59, dropped behind it by 58, jumped back, climbed 60–64 and returned through the roof door to K00 with eight hearts. The visible join still needs inspection |
| Runway on 21 at x 38.6 | Three northbound launches near the marks reached 76 via a grab and pull-up. Short holds also produced misses |
| Running north on 84 at x 28.57 | At z 13.08 a ground dive landed on 21. Holding Jump and adding Dive after 20 ticks landed on 85 near z 6.30. From z 13.08, 13.30 and 13.52 every delay tested from 4 to 39 ticks gave a diving landing. From z 13.95 the successful delays were 17–39 ticks. These keyboard samples guide playtesting |
| Revised geometry against the unchanged campaign | The 14,868-tick first clear and four complete journeys matched at every event after omitting only the extra solid rows. Each journey included two reloads and ended with identical save bytes and 16 crests. Strict playback rejected the old mixed recording and accepted all four newly recorded journeys |
| Opening calculation | Across all three stage layouts, both camera modes and five screen sizes, the existing eye with the proposed aim and lens cleared Pip, the boot ray, coin, tablet and crown checks. The projected heights were 85.52 px at 1280×800 and 65.11 px at 390×844 |
| Revised star placement | At the five sizes below, 65 samples per size found no cropped or obstructed revealed vertices in the decoded stars, outline and thread against the solid boxes. Rendered contrast, art swaps and live graybox framing still need checking |

In all three stages, the revised pieces cleared the original 17 including the ferry sweep where present. The only layout finding was the expected rejection of the changed Keep by the current fixed-layout check. All 60 focused tests passed on unchanged game code. The proposed game changes still need a build, typecheck, lint, browser checks and finished-art timing on hardware.

### Replay parity and freeze

- **Compare each build to `15ca0d6`.** Drive both revisions independently with the same legal inputs, commands, starting bytes and save deliveries. Cover all 14,868 first-clear ticks, the three sections, practice and wall-kick fixtures and all four journeys (`mixed`, `no-reds`, `no-mastery`, `completionist`). Continue past the first finale through both reloads per journey, postgame, any optional crests and the Crown revisit. Require the same victory points and the same final 16/16 readback.
- Compare each event and step, including position, velocity, action, health, controls, supports and wall contacts, course and gate transitions, award times, pending and confirmed saves, reload outcomes and final bytes. Keep candidate collisions live. Compare the original 17 solid rows in Skykeep and omit only the appended rows from that comparison. Any changed contact, even with a new piece, counts. Report the first difference.
- **Keep strict replay validation.** The loader must still reject an old layout fingerprint. Per-step hashes also include every solid. Use each revision's own recorder and validate its own recordings. Never edit stored hashes or weaken the loader to make a cross-revision comparison pass. Keep the M2 and review checks intact.
- **Report blocked checks accurately.** Run the regular checks and identify where they stop. The existing `freeze:m3` comparison already fails at line 3295 of the proposal (`src/game/sim.ts` byte count) on the baseline code. Separate that drift from changed layout, source and recording identities in the candidate. A stale proposal leaves the affected checks failed or blocked. Independent input comparison and integrated QA can inform iteration, but neither clears D18.

Follow [D18 and O09 in the campaign plan](../plans/2026-12-15-m2-and-16-crest-m3.md) in this order.

1. After Build 3, generate a proposal from the candidate with `node --experimental-strip-types --import ./scripts/game-test-register.mjs scripts/campaign-proposal.mjs <fresh-directory>`. Choose a new directory outside the checkout. Review the complete diff, including existing drift, layout, source and asset digests, starts, routes and outcomes. Investigate any unexpected change.
2. **Before O09**, obtain permission to include the reviewed proposal in the isolated verification candidate. Commit it there at `docs/verification/m3-campaign-freeze.json` as `proposed`, `O09 pending`, `study-pip`. Record the clean candidate SHA and proposal digest. The read-only comparison and integrated soak read that exact path. Leave the signed M2 record untouched.
3. On that exact candidate, validate fresh strict replays and run `npm run freeze:m3`, `npm run verify:m3 -- --m2 <isolated-pre-M3-checkout> --profile study` and the integrated soak and remaining gates. Use `818a15d` for the study runner's pre-M3 checkout. Preserve the separate signed M2 compatibility checks. Record results, skipped production work and open physical checks separately.
4. **O09 belongs to the owner.** Present D11–D18, all O08 entries, P04 and P06 on the integrated build, including the 13-crest victories, 16/16, migration, rollback, credits and postgame. Resolve performance findings and retest every P0/P1 fix. Only the owner's decision can lock the reviewed baseline. If inputs change, repeat proposal review and affected verification on the new identity. Keep this design approval, candidate verification and permission to merge separate.

### Acceptance by build

- **All builds.** Run the layout, replay, camera and performance comparisons. Check the first 17 pieces and their order, the gates, Crown approach, full mover sweep and every temporary closure. Reject overlaps with the original 17. From each reachable standing area and the landing side of each one-way drop, demonstrate a route back to the court without damage or reset. Include chained jumps, grabs and midair dives. Record inputs and the first failure. Test each route as soon as its pieces exist.
- **All builds, camera.** Check both camera modes on recorded and new routes, including approaches to both ends of long walls, roof edges, corners and temporary doors. Check for missed obstructions, clipping and sudden cuts. If testing a filter, compare against full checks frame by frame from the same camera state and inputs. Require identical collision decisions, eye, aim and lens throughout.
- **Build 1 onward, illustrated ground.** Capture matched views of all four new grass tops before and after the illustrated lawn takes over, including when art is ready at Start and on return to Skykeep. Check the west and south grass joins, the east grass-to-sand join and the north stone-to-lawn join for holes, a false cliff stripe, mismatched cloud shadows or doubled ground. Compare the K00 tuft positions to baseline. Record the added terrain and foliage draws, triangles, cover materials and frame cost. The new jetty and bridge should read as timber, not jump targets. Keep the original outline and art in the 11-crest and review contexts.
- **Build 1 onward, walls and roofs.** Walk and run into 90 and 91, around their ends and across 33. Release at speed before the lip. Test airborne departures separately, including jumps and dives from both walls and the belfry. Come back from 87–89 on foot via 33. Reach 37–39, 40 and 57 → 56 with the hall shut, repeat with it open, and check 77 → 82 from Build 2. Include both camera modes and reduced motion. Verify cover fading, flat roofs, visible landings and recovery down to the court.
- **Build 1 onward, scope.** Check both art treatments. Only the integrated Keep gets the castle. Compare M2 and Ring, Ember and Crown reviews against their own baselines, including the original supports, camera, lessons, lawn, haze and restoration. Create a review after an integrated run to catch shared mutations.
- **Build 1 onward, haze.** In illustrated and graybox play, test Performance, Balanced and High with both motion settings. Check the preset default on load. At the same arrival pose, switch Distant haze to the other setting and back without reloading. On the first rendered frame after each change, require 32–120 when on and 48–160 when off. Capture matched views with the same camera and lighting. The towers in frame must stay legible in both settings, with visibly lighter fog when off. Switching back must restore the first view. Return to Skykeep with each setting and check that it still applies. Compare the title, ordinary Keep and each other land against their own baseline distances and shots, including after leaving the castle.
- **Build 1 onward, first view.** At 1280×800, 844×390, 390×844, 360×800 and 320×568, check both camera modes with no look input. With the new framing active, the three front gates and the tallest spire must be fully in view. Keep the coin/tablet and crown margins, and Pip clear of touch controls. With reduced motion on, compare the opening lens, position and aim to the baseline and verify there's no new zoom. Exempt that view from the wider gate and spire coverage requirement. Check that manual looks still take over and that the new geometry doesn't clip or hide Pip.
- **Build 1 onward, ending.** At the same five sizes, sample 65 points including both ends of the reveal. Check the courtyard and finale camera views over the intact hall roof. Check projection and obstruction of visible stars and thread, then all sixteen stars in the last picture, including reduced motion. Run illustrated, loading or failed GLB and integrated graybox (`?p4-art=graybox`) separately. Rotate during the reveal, switch cameras and return to the court. Check the rendered middle stars' contrast, thread timing and unchanged diadem. Repeat at other supported aspect ratios, including the widest and narrowest. Include Firefox and WebKit for opening and ending.
- **Build 2 onward, lessons.** Complete every station with its taught move. From 84, follow only the local prompt with keys, a controller and touch, including a retry and several takeoff positions and dive timings. Require a usable window on each. Check a ground dive, a touch hold, a cancelled dive and a touchdown on 21 before 85. None earns Dive. From the marked approaches, test one and two jumps at 76, a plain jump at 74, and running and long jumps across the second gap. Record any shortcut and verify the correct move is still required to stamp.
- **Build 2 onward, stamps.** Start blank. Earn the three original stamps at 9 → 10, 11 → 12 and 13/14. Test each shared stamp in both orders, including 15/72 and 16/73. Reject a tap or backflip to 10, a running jump to 84, a non-backflip route to 74, a plain landing on 75, two kicks on one wall, a landing between kicks, a mixed pair or a rim grab alone. Verify the two alternating kicks up the shaft without a forced grab, and the same-tick pound. The ferry adds nothing. Ring once on stamp nine. Reload with all nine and the pennants up, in silence.
- **Build 2 onward, action tests.** Start each negative case with its slot empty. Award Three jumps from different positions on 21, including outside the painted line. Cover a direct landing and a grab followed by a pull-up on 76. Reject a third jump from another support and a normal or double jump that reaches 76. On each lattice, compare an ascent from below with lowering from the top and immediately mantling back up. Only the ascent earns Climb. Test all three allowed High jump launches from 9 to 10, including the six-tick boundary. Reject five rising held ticks and the same held jump followed by a dive onto 10. For each success, verify one toast and announcement, then reload and repeat without a second award.
- **Build 2 onward, feedback.** Record the HUD and live-region updates for 11 → 12 and the second qualifying kick on both pairs. Require one visible notice and one announcement, even while airborne, with no repeat on landing. Test a stale cue, an unrelated simultaneous cue and repeated practice after stamping. Ordinary practice feedback must still work without a stamp.
- **Build 2 onward, misses and ferry.** Repeat the north-wall release after climbing 73. Miss short, long and sideways at each station. Ride both ways and board, leave and miss at and around both stops and in motion. Include running off 86 after touching it, jumping past it and sliding past K00. Follow through to rest, then walk back or retry with the same hearts and no respawn. Count ferry meshes and check for duplicates after a return.
- **Build 3, hall and lap.** Approach the 59/58 join from both sides, jump and drop against it, traverse the shelves both ways and finish the lap through both doors. Require no visible slit, clipping, snag or trapped landing and a free return to the court. If both seam options fail, revise and retest before acceptance. Check the two new routes to Over the Gate and the still-quicker crates. Keep indoor timber free of pad paint and drifting shadows. Check that only saved crests fill pigeonholes after reload and the seventeenth stays empty.

## Calls made in this design

The owner hasn't ruled on these. They're open to correction.

- **Pip can go inside,** and the great door stands open from the third build on.
- **The two extra ways to the roof crest stay open.** Neither is quicker than the crates.
- **Stamps, not rewards.** Practice earns a bell, not a crest.
- **Written additions.** The “Courier School” sign, the pad 84 jump-and-dive instruction and a short notice for each stamp. No new recording.
- **Nobody new indoors.** The hall is empty of people for now. The card in the corner still says "The courtyard", and the music doesn't change.
- **Reduced motion keeps today's first view.** Those players see less of the castle on arrival.
- **The ending's stars move up and shrink a little,** so the castle doesn't hide them. The other way is a lower hall and no great tower.
- **Skykeep's haze moves back,** so the towers show in their own colours.
- **The empty pigeonhole just sits there.** It says nothing, and can't be used.

## Left to the builder

- How the stone, roofs, windows, furniture, pennants and pigeonholes look, within the title castle's shapes and colours.
- Where the stamp board stands, clear of every recorded path.
- How battlements along the walls are drawn. They mustn't hide Pip or stop an intended drop to safety.
- How the art is batched. Register pitched covers on the great tower (56), west tower (40), hall turrets (57–58) and south turrets (35–36) with `CameraCover`. Keep the gatehouse (37–39), porch (46–47), hall (55) and belfry (82) flat. Ensure no trim hides Pip on approach, on top or on descent.
- How the hall is lit. With its roof on, the bare hall is dim and blue inside. Paint the warm light on where possible, because real lamps cost frame time.
- The bell's and ferry's sounds, made with the game's own sound code.
- Whether the hall's corner towers, which overhang the island, sit on brackets or on rock.

## Not in this round

New crests, coins, enemies, people or recorded lines. Reading a crest's note again at its pigeonhole. Any other land. A release or a deployment.

## What the code says

Line numbers are for `15ca0d6`.

- **The level.** `buildM3Keep` (`src/game/content/keep-m3.ts:31`) is shared by reviews and integrated play. Keep it unchanged, along with `LEVELS.keep`. Append to the fresh bound level in `bindCampaign` (`src/game/content/review-context.ts:148`) after the factory returns.
- **Castle presence.** Set an explicit flag alongside the append only when `stage === "integrated" && id === "keep"`. Leave `keepArea` and `m3AreaBindings.keep` alone. Carry the same decision to validation, lessons, stamps, camera, ground and lawn handoff, haze, regalia, trim and wildlife. Never infer it from piece count, art mode or crest count. The Crown review also has sixteen crests.
- **The fixed layout.** `validateCourtyard` (`src/game/course-validation.ts:99`) compares Skykeep with an exact copy. Check the complete ordered castle layout for each stage including closures, preserve the old expectation elsewhere and retain the gate and Crown tests.
- **Regression tests.** Preserve `keep-practice.test.ts` and `review-context.test.ts:32` for the shared builder. Update only the integrated lattice expectation in `campaign-shortcuts.test.ts:42` and retain the gate check. `route-view.test.ts:51` currently checks lens identity on the integrated context. Assert the blended lens and separate aim there for the castle. Add new tests for reduced motion and non-castle contexts, including `after.lens === original.lens`, baseline eyes, aim, pullback, tilt and easing. Cover manual takeover, a partially blocked view and fallback to the original frame.
- **The fingerprint.** `contentFingerprint` (`src/game/replay-recording.ts:71`) covers every piece. The M3 recorder also hashes the levels and includes `Sim.replayState()` in its per-step hash (`src/game/m3-replay.ts:95,207,253`; `src/game/sim.ts:700`). The proposed record is checked by `npm run freeze:m3` and the integrated soak binding (`scripts/desktop-soak/checks.mjs:77`), among other QA gates. The freeze also checks source hashes that already drifted on `main`, including `sim.ts`. Confirm which tests fail on each revision; don't treat a fixed count of failures as a pass.
- **The production QA entry.** `scripts/game-entry.mjs:7–42` selects integrated for normal local dev, but M2 for ordinary production. The `integrated` profile in `scripts/study-build.mjs:36–68` builds and serves the full campaign locally without changing the publishing entry.
- **The first view.** In `RouteView.frame` (`src/game/route-view.ts:81–100`), keep the `0.79` pivot lift, tilt and boom calculation. Compute the eye first. For each candidate let `a = this.amount * fraction` and `p` be the existing portrait weight. With normal motion, add `a * lerp(0.73, 0.15, p)` to a separate copy of the pivot's y for the aim, and blend from the original 52° to `lerp(60, 68, p)` by `a` on a copy of the lens. Use that aim and lens in `cameraFrame` and `pipInView`, keep the sightline and boot checks, and return the pair only for an accepted frame. With reduced motion omit both additions. The renderer takes the lens from each frame (`src/game/render.ts:2060`).
- **Camera collision.** `src/game/render.ts:2054` passes every piece to the live camera. For a measured optimization, keep a solid when the distance from `sim.player.pos` to the nearest point on its current axis-aligned box is at most 16 units. Clamp each coordinate to the box bounds and compare squared distance with 256. Include long pieces even when their centres are far away. Keep full bounds in `viewBounds` for photo and introduction cameras.
- **The haze.** For the active castle, select the pair from the current `haze` setting in `World.load` (`src/game/render.ts:961–998`) and update it in `World.render` before the art check. Graybox skips daylight. Use the same selection in `src/game/art/daylight.ts:167–168` so illustrated frames keep the chosen pair. Performance starts with Haze off, Balanced and High with it on. Honour the player's choice on every preset. Keep 28–78 for the early title and the existing fallback elsewhere. Leave the shared `mist` table at `:18` intact.
- **The stars.** `restoredSky.frame` (`src/game/art/court-trim.ts:150`) handles illustrated art. `World.syncRestoration` (`src/game/render.ts:1478–1483`) uses `simpleRegalia` directly for graybox and skips that frame hook. Retain the graybox sky and give both paths the same transform helper before drawing with the active camera in `World.render`. Apply it once per parent, without compounding. Add castle cases alongside the original `home-sky.test.ts` coverage. The GLB reveal cutoff follows parent x scale (`src/game/art/restored-sky.ts:16–28`) and `starThread` uses local x. Keep them in step.
- **Lawn handoff.** `terrainGeometry` (`src/game/art/terrain.ts:192`) currently combines the K00 and extension grass tops in `terrain-courtyard`. `mountOpening` (`src/game/art/skykeep-opening.ts:254–285`) replaces it with the 48 × 42 `lawnGeometry()`. Split the grass caps by role before the handoff and keep `shadeLawn`'s contact UVs on K00; clamping them wouldn't make those edge samples neutral.
- **Ground lighting and cover.** Give 17–20 their own material with the same grass map and colour grade as K00 after the swap. Register the batch in `daylight.ts`'s `floorNames` so cloud shadows move across both together. Exclude the extra grass caps from the `terrain-*` cover registration in `render.ts:1160` like K00. Check the new stone and sand slabs separately and count any cover materials they need.
- **Grass tufts.** In `meadowTufts` (`src/game/art/wind.ts:37–54`), sample K00 first with its original seed, area and rejection rules. Run its overlap test (`:51`) against original pieces 0–16 only. In a scratch run, counting the new walls too changed the tufts after the 13th at every preset. Keep its deterministic prefix at each preset. Sample the extensions separately, against every piece, within the art budget. Pooling all five areas at the start would move and thin the original tufts.
- **Wood and light.** `paintFor` (`src/game/art/terrain.ts:130`) currently treats every static Keep wood top as a pad. Keep the original 0–16 paint, and use pad paint on new jump pads 83–85 only. Use plain timber or end grain on the new jetty, bridge and lattice. Give the hall shelves and table their own warm vertex-lit batch and material outside `daylight.ts`'s outdoor floor list. A different mesh name isn't enough if it shares the patched outdoor material.
- **Ferry art.** The static terrain pass skips movers. The generic ferry would use a separate top and body mesh (`src/game/render.ts:1028–1038`) with cached plank and bark maps. Budget two base draws when both meshes are visible, plus any shadow pass; two new texture allocations aren't guaranteed. If finished art replaces them, retire both fallback meshes, keep the replacement in sync with support 86, and check returns for resource growth.
- **Fading roofs.** `CameraCover` (`src/game/camera-cover.ts`), through `registerCover` in `src/game/art/skykeep.ts`.
- **The title castle.** `belfries()` (`src/game/art/title-garden.ts:77`).
- **Lesson lines.** `src/game/lessons.ts:103–105` teaches a running dive. A one-shot cue goes into `shownCues` (`src/game/sim.ts:2176–2185`). For integrated pad 84, use a repeatable support check like the timber lesson in `playTip` (`:2269`). Use `bindingLabel("jump", device)` then `bindingLabel("attack", device)` for keys and pad. Touch needs a tap released before `TOUCH_HOLD_MS` (170 ms). Keep other cues intact. The M3 recorder hashes the full level, including cues.
- **Reading the moves.** Capture launches and kicks (`src/game/sim.ts:1667,1713`) and landing facts at `:1234` before `onLand` turns a pound into idle or a dive into a slide. Pair a grab or climb with its completed landing. Read events after the fixed step (`src/game/game.ts:556`). The old `recordWallKick` can retain a kick across a landing. Keep its drill separate from stamp eligibility. `showPractice` sets cue text without an announcement. `cueVisible` (`src/game/hud-model.ts:94`) normally hides it in midair, so the toast must render independently of `CueLane` (`src/components/game/hud.tsx:123`).
- **A record beside the save.** `src/game/story/record.ts` is the pattern. The save itself rejects fields it doesn't know.
- **Shaft rims.** Actual contacts on 77 and 78 at 7.1 feet-height entered `ledge` from `jump` but not from `wall`: `CATCHES` at `src/game/sim.ts:137` excludes `wall`, and `tryAttach` checks it before `grabPose`. The separate `tryLedge` step-up can run at higher contacts and isn't affected by the grab filter. Keep `wallPracticeSupports` at `[13, 14]`; `recordWallKick` also uses that pair, and widening it would change the existing drill. If the real kick route needs a rim change, adjust the shaft blockout and rerun the station checks.
- **Gaps reach further than they look.** A far edge catches Pip from about 0.9 below. A long jump covers 3.9 on flat ground but clears a gap of 6.25, and a running jump clears 5.5.
- **Scenery that reads the 11-crest level directly:** `skykeep-garden.ts` and `skykeep-paving.ts`. Nothing on its list of props stands in the school's yard. The nearest is a tree at x 22.5, z 8.
- **Trim.** `src/game/art/skykeep-finish.ts:48` puts the practice corner's brass trim on every piece from 7 up. Stop it at 16, or all 78 new ones get it.
- **Birds.** From the third stage of the restoration they circle at x ±31, 11.6 to 14 high, between z −33 and −21 (`src/game/art/wildlife.ts:123`). That's just over the hall roof and up to the great tower's face. Move the circle clear.

## Appendix: proposed layout

Numbers follow today's 0 to 16. The revision extends shelf 59 and adds 87–94. Some towers and walls intentionally meet or overlap, as today's roof ledge overlaps its wall. Pieces 17–20 are grass and 21 is sand. Pieces 24, 28, 59–65, 73 and 83–86 are wood. The rest are stone. Materials don't change movement.

| # | Piece | x | y | z | Notes |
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
| 30 | south wall, east | 5.4 to 46 | 0 to 3.2 | 27.4 to 34.4 | |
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
| 59 | shelf 1 | 10 to 13 | 0 to 1.35 | −35.5 to −32.55 | flush with 58, subject to Build 3 checks |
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
| 87 | north return walk | 24 to 76 | −0.6 to 0 | −42.8 to −13.2 | joins 21, 88 and 89 |
| 88 | east return walk | 49.4 to 76 | −0.6 to 0 | −13.2 to 30.4 | leads north around the belfry |
| 89 | ferry landing ground | 14 to 24 | −0.6 to 0 | −42.8 to −19 | walk south onto K00 under 33 |
| 90 | east parapet | 49.1 to 49.4 | 3.2 to 3.95 | −8.4 to 26.4 | on 31 |
| 91 | north parapet | 23.4 to 41.6 | 6.4 to 7.15 | −11.4 to −11.1 | on 34, clear of 33 |
| 92 | north outer wall | 14 to 76 | 0 to 1 | −42.8 to −42.5 | |
| 93 | east outer wall | 75.7 to 76 | 0 to 1 | −42.5 to 30.4 | |
| 94 | south end of return walk | 50 to 75.7 | 0 to 1 | 30.1 to 30.4 | meets turret 36 |
