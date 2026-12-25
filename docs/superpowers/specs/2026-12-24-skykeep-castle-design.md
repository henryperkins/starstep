# Skykeep: a castle, a courtyard and a training ground

**Status:** Proposed on December 24, 2026. The owner hasn't approved it, and nothing is built.

**Merges:** the proposal given in chat on December 24, and "STARSTEP-Skykeep-Citadel-Redesign-v0.4.zip", called the Citadel plan here.

**Evidence:** Scratch scripts ran both layouts through the game's own simulation, layout rules and camera on `main` at `15ca0d6`. A follow-up checked the proposed pieces with the live terrain, movement and reveal code, and ran 25 baseline tests. These are not passes on the revised build checks.

**Size:** Skykeep in the 16-crest game only. The tested layout adds 70 pieces beside today's 17, in three builds. The level, the first camera view, Skykeep's haze, the place of the ending's stars and three standing rules change. Movement, control bindings, the save format, the campaign, the recorded words, the 11-crest game and the review builds don't.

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
| Walls to walk on, gatehouse, lattice as a way up | First proposal | Ground trimmed so no corner traps Pip |
| A stamp for each move | First proposal | The stamp checks the move, because a gap or height can't |
| Match the title screen's five towers | Citadel | Colours matched too |
| Show all three gates on an upright phone | Citadel | Done with the camera. The gates stay where they are |
| "Courier School" | Citadel | |
| Backflip up, then pound a wax seal below | Citadel | Balcony raised to 3.9, out of reach of one plain jump |
| Wall kicks up a shaft to a belfry | Citadel | A bell at the top, not a crest |
| Three marks on the ground for three jumps | Citadel | Ledge raised to 5.0. Two jumps can reach its 3.65 |
| A longer long-jump gap | Citadel | 3.8 wide, not 4.6 |
| Mail ferry back to the castle roof | Citadel | Runs over the lawn behind the tower, with a way out underneath |
| Low, widely spaced battlements | Citadel | Lower still, so Pip steps over them |
| Camera looks only at nearby pieces, old version kept to compare, small art budget | Citadel | Nearby check matched on the tested routes |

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
- Edges away from practice and its return routes can stay open, as on today's lawn. An off-island fall still costs two hearts. A missed practice move isn't an island exit.
- Keep the original lawn (0, K00) in its own illustrated batch. The opening replaces that batch with a lawn cut to K00's bounds, so the new grass tops (17 to 20) must be in a separate batch that survives the swap. Reuse the grass paint, not K00's fountain contact map. Soften the old cliff shadow only where grass or sand now joins K00; keep it on exposed edges. Don't fill the whole outer rectangle with grass.

### Castle

- The great door is at x −19.6, z −13.5, left of the crates. The porch turns the player right, into the hall.
- Pell's recorded line sends the player to the "Green gate, far left", and the great door is further left still. It mustn't look like a gate: plain wood, no green, no glow, no sign.
- From the start, 61% of the door's opening is in plain view. The crates hide most of its lower half. Hang a lantern over the arch, so it shows above them.
- The hall is 26 by 17 inside and 10.4 to the eaves. The gate wall is its south wall. The great tower's face, on Pip's left coming in, carries the pigeonholes.
- A pigeonhole fills when its crest is saved, by the same rule as the seals outside.
- The shelves are on the east side. The door at the top opens on to the gate wall's roof at 8.0.
- Shelf 59 leaves a 0.6-wide seam behind it next to the northeast turret (58), narrower than Pip's body. It's not a demonstrated trap. Close the visible gap in the art, or extend shelf 59 north to z −35.5 if the graybox still passes the hall route and recovery checks.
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
- Keep the shaft a wall-kick lesson. A descending jump can grab an inner rim, but a wall kick cannot turn into a ledge hang. A higher contact can attempt the ordinary step-up instead. Neither getting onto a rim nor entering the belfry substitutes for the two alternating kicks the stamp requires.
- Start with the ferry deck at 7.2. At the west stop the gap to the roof is 0.8 and the rise is 0.8. Three aligned run-offs at and within 0.25 seconds of that stop reached the roof without Jump, both at 7.2 and at the suggested 7.55. Don't raise it just to fix a supposed mandatory hop: the higher deck also raises boarding from the east wall from 0.8 to 1.15. Test both transfers with real inputs before changing the height.
- Missed attempts must land somewhere Pip can retry or walk back to the court without losing hearts or respawning. This includes jumps that fall short, overshoot or go sideways from the station approaches, falls from the shaft or school wall along the lap, and missed ferry boarding or exits in either direction. An arch under the ferry stop leads back into the school.
- The tested east wall (31) and yard floor (21) both end at x 49.4. The outer drop has no catch. Before opening that wall to walkers in Build 1, add a guard or catch ledge on the outer side and prove that a slip there is safe. Keep any intentionally open island edge distinct from the practice and recovery routes. Recheck reachability and replay parity after adjusting the blockout.

### The roof crest

The castle opens two more ways to Over the Gate. The crates are still the quickest, and still what the hint suggests.

| Way | Time on autopilot |
|---|---|
| Crates, as today | 7 s |
| Lattice, wall and castle roof | 13 s |
| Great hall and shelves | 25 s |

## The stamp board

Nine stamps, one for each move. A stamp needs both the move and the right station. Getting to the same place another way doesn't count.

| Stamp | Lands when Pip |
|---|---|
| High jump | jumps from step 9 and lands directly on step 10, holding Jump for at least six rising ticks (0.1 s at 60 Hz). A normal, second or third jump in a chain can count; a tap, backflip, walk-on or pull-up can't |
| Long jump | takes off with a long jump and lands without changing moves, from 11 to 12 or from 83 to 84 |
| Wall kick | kicks off both walls of the same pair in either order (13/14 or 77/78), without landing or changing moves between them |
| Three jumps | takes off from the marked runway on the third jump and lands on ledge 76 or pulls up after grabbing that ledge on the same attempt |
| Backflip | gets on to balcony 74 from a backflip, by landing or by pulling up after grabbing it on that attempt |
| Pound | hits wax seal 75 with a pound, even if the pound starts and lands in the same tick |
| Dive | leaves pad 84 and lands on pad 85 with a dive, started on pad 84 or in the air from it, without touching down elsewhere |
| Ledge | pulls up on to ledge block 72 or the catch block by the courtyard lattice (15), after a ledge grab |
| Climb | climbs lattice 16 or 73 and gets on top from that climb; climbing down is taught but isn't needed for the stamp |

- Capture movement events where the sim resolves them, not by polling the final `player.action`: takeoff or departure support, held jump, the wall actually kicked, any change of move or recovery, landing support and action before `onLand`, and the start and finish of a grab or climb. Preserve the originating move through a pull-up only for the same grab and target.
- The board reads those facts after each fixed step in integrated Skykeep. It doesn't write gameplay state, change input, or add fields to the replay or campaign save. A scratch reader matched the scripted successes and rejected the alternate routes it tried; the final event reader still needs the checks below.
- When a stamp lands, give one visible notice and one screen-reader announcement. If the same move also fires the matching practice cue on that tick, reuse that text and the existing visible cue rather than adding a second notice. Skykeep's `showPractice` doesn't publish to the live region, so announce the reused text once if it wasn't already announced. A cue left over from an earlier tick or a different move must not suppress a new stamp notice.
- It's kept in its own small record, apart from the save, as the story's is. Lost or damaged, it starts blank and never blocks play.
- The ninth stamp rings the bell and raises the belfry's pennants. They stay up after a reload without ringing the bell again. Pip can ring the bell at any time by jumping into it.
- No crest, coin or unlock comes of it, and the game's own suggestions never send a player here.

## The first view

| Screen | Now | New |
|---|---|---|
| Wide, and phones held sideways | 52° lens, looking about 17° down | 60° lens, looking 12° down |
| Upright phones | 52° lens, looking about 17° down. The outer gates are 41% visible at 390×844 | 68° lens, looking 16° down. All three gates are fully visible |

The opening pullback stays where it is now, 8.55 from Pip, or 10 on an upright phone. Only the lens and the aim change. The cost is a smaller Pip in that first moment: 86 pixels tall instead of 98 at 1280×800, and 65 instead of 90 at 390×844.

It keeps the three rules that the game's own test already sets for this view. The nearest coin sits below the Ring gate's sign, the restored crown has room above it, and Pip's feet stay out of the bottom quarter of the screen, or the bottom third on an upright phone.

It applies where today's start framing does, and eases back to the usual camera in the same way. In between, it blends by the measure the game already uses for upright screens. Free camera and the player's own camera moves are treated as they are now.

The picture closes in a little as Pip walks from the start to the fountain, because the lens is returning to 52°. Judge that by playing it, on a phone most of all. With reduced motion on, skip only the castle's extra field of view and look-point lift. Keep today's pullback, tilt, lift and reduced-motion easing. The new castle is still there, but full gate or spire visibility isn't required in that view.

### The haze

Skykeep's haze starts 25 units from the camera and is complete at 64. In the first view that would take 83% of the great tower's colour, and about 90% of the hall's corner towers'. Three of the five towers would fade into the sky. Start it at 32 and finish at 120, and they lose 16% and 19%. Both settings were looked at in the game itself, with the bare pieces loaded in memory.

The gates come out a little clearer too: haze takes 17% of their wall's colour now, and almost none after. The Performance setting uses one pair of numbers, 28 and 78, for every land. Skykeep needs the new ones there as well. The sky and mountains are painted separately and don't change.

### The ending's stars

The finale leaves sixteen stars in the sky over the gates, and the castle goes up right where they hang. Left alone, four of them would be fully hidden in the ending's last picture on a computer screen, and two on an upright phone.

In integrated Skykeep, shrink the whole star group to 80% of its existing aspect-fitted size around y = 13.3, then lift it by 2.2. With today's `fit`, use `s = 0.8 * fit`, `sky.scale.set(s, s, 1)` and `sky.position.y = 13.3 * (1 - s) + 2.2`. Using `1 - fit` with the smaller scale drops the inner stars behind the hall roof on wide screens.

The illustrated `SunwingStars`, fallback outlines and connecting thread share this parent transform. Leave their local coordinates and reveal timing alone, and leave `SunwingDiadem` on the gate. The middle pairs shine in front of the great tower, not open sky. In the first build, check that windows and bright trim don't compete with those stars.

## Rules this changes

Approving this design approves these.

1. **"Levels stay as they are"**, settled during the story work. Lifted for Skykeep in the 16-crest game.
2. **"The camera stays as it is."** The first view gets a wider lens and a higher aim. The camera also looks only at nearby pieces; that optimization must not change the view compared with checking all pieces.
3. **"Nothing new may be reachable from either top except the ground"**, from the wall-climb design of December 19. The lattice now leads to the wall, and from there to the roof crest.

Approval of this design does not approve a new campaign freeze. That is still the owner's decision (O09); see [Replay parity and freeze](#replay-parity-and-freeze).

## What stays exactly as it is

The start, the fountain, the paths, the four gates, the seals, the three crests, the coins, the people and everything they say, today's 17 pieces and their order, the hints, the other lands, the 11-crest game, and the review builds for the Ring Isles, the Ember Stair and the Crown.

## Limits

- **Frame time:** p95 at or below 20 ms on a computer and 40 ms on the owner's phone. Repeat matched foreground runs on the existing courtyard path, and measure the new routes separately as they open. The candidate must not show a repeatable slowdown on the phone on the matched path.
- **Coming home:** the pause stays under 150 ms. Time both routes from the last displayed frame before the return to the first rendered, playable Skykeep frame, not just the world-load call. Measure the pause-menu return and the slower portal return separately; record the first return and warmed repeats. The old portal result of 109 to 137 ms was before the story went in, so measure the baseline again.
- **Build under test:** use the isolated **integrated** production QA build, via `scripts/study-build.mjs`, for both the pinned `main` baseline (`15ca0d6`) and each candidate. Before timing, check the served revision, all 16 objective IDs, and the active Skykeep layout (17 pieces on the baseline, the expected pieces and any temporary closures on the candidate). The ordinary production build is the 11-crest game and doesn't test the castle.
- **Art:** no new downloads. Aim for 4 more draw calls and 18,000 more triangles than today, the Citadel plan's budget. That's a target. Finished castle art hasn't been measured.
- Skykeep is already the heaviest land to draw. Measure before and after each build on the same computer and phone. Keep the browser, viewport, graphics settings and starting save the same across each pair: Chrome on Balanced on the idle computer, and the same phone browser and preset for both phone runs. Note the effective quality if a preset falls back.
- If a build misses a limit, stop and tell the owner before going on.

The extra pieces cost little by themselves. With all 87, the camera's work rises from about 0.02 to 0.10 ms a frame on this computer. Looking only at pieces within 16 units of Pip brings it back to 0.03, with an identical camera on all 2,720 recorded Skykeep frames and on 5,961 more through the hall, along the walls and on the ferry. It first goes wrong between 6 and 4 units. Stay well above that, because the first view puts the camera 10 units away on an upright phone.

## Builds

Each ends with the owner playing it on a computer and a phone. The scratch pass checked the stages in isolation for sampled return paths, unchanged recorded routes and room for the first view. Each implemented build must pass the checks for what's available in it.

1. **Castle front and walls.** Pieces 17 to 58, 66 to 71 and 79 to 82: all the ground, walls, gatehouse, towers, the hall's outside and the belfry, which closes the corner of the wall. Two temporary pieces shut the great door (x −21.4 to −17.8, y 0 to 4.6, z −14 to −13) and the roof door (x 7 to 10, y 8 to 10.4, z −20.8 to −20). The first view, the haze, the ending's stars, the nearby camera check, the layout rules and their tests. Resolve the east-wall recovery edge in this build. The yard has no new stations yet.
2. **Courier School.** Pieces 72 to 78 and 83 to 86: the stations and the ferry. The bell and the stamp board. Keep both hall doors shut.
3. **The great hall.** Pieces 59 to 65: the shelves and the sorting table. The pigeonholes. The two temporary pieces come out, and both doors stand open.

Today's 0 to 16 keep their numbers throughout. Use the appendix numbers to identify new pieces in the design; the stage order doesn't have to match. Bind the new station rules to the actual support indices for the build, and pin the final order before making the new record.

Work on one branch. Make the baseline and candidate QA builds from separate, clean isolated checkouts. The game doesn't need a switch between the two. Merge only after the owner approves the third build and the freeze decision and checks below are resolved.

## Checks

Already run in scratch on the tested layout:

| Check | Result |
|---|---|
| Inputs from the whole 16-crest run, step by step against today | Same gameplay route over 14,868 steps, ends with 16 crests. This is not a matching replay fingerprint or hash |
| Other recorded inputs: three campaign sections, four journeys (up to the first finale), the practice corner and the wall kicks | Same gameplay routes in the scratch comparison |
| New pieces overlapping today's 17 | None, including the ferry's full x sweep. The static gate approaches and Crown semicircle pass the live validator |
| School lattice (73) | The south face is 1.2 deep and 6.4 exposed above the yard. Both lattices' bars merge into one geometry; the second adds 180 triangles, not a separate lattice mesh |
| Places Pip can reach with no way back | None in 17,738. The Citadel plan has 1,301 in 13,808. The count leaves out climbs that need three jumps in a row. Those add the tops of the west tower and the gatehouse, and Pip can walk back down from both |
| Court, great door, hall, shelves, roof, walls, lattice, court | Works, 32 s |
| School lattice, bell, wall, ferry, castle roof | Works, 16 s |
| Camera on both of those, wide and upright | Pip is never hidden, indoors or out. Never closer than 3.8 |
| First view, in a scratch copy of the game's framing code | Passes the game's own opening test in both camera modes on eleven screen shapes, with all three gates in full and the tallest spire on screen. The one exception is its rule that the lens never changes. The story's 20 tests for turning the picture toward somebody pass too |
| The game's own layout rules | One finding, the expected one: Skykeep no longer matches its fixed layout |
| The ending's stars, moved as above | The decoded `SunwingStars`, fallback outlines and thread showed no blocked or cropped sampled vertices against the blockout at 65 reveal samples per aspect, on the game's nine test aspects plus three others. This is a ray and projection check, not an illustrated playtest |
| Roofs Pip can reach | All but the great tower's and the belfry's. The west tower and the gatehouse take three jumps in a row |

Follow-up baseline: 25 focused terrain, lattice, finale, camera and practice tests passed on `15ca0d6`. No candidate build, type check, lint, rendered-art check or timing with finished art has been run.

### Replay parity and freeze

- **Prove gameplay parity in every build.** Drive the pinned baseline and the candidate with the same legal input and command sequences, initial saves, and save deliveries. Include the full 14,868-step run and the section, journey and practice fixtures above. Compare the gameplay state at each step: Pip's position, velocity, action, health and controls, contact with the original supports and walls, course and gate transitions, crest awards at the same steps, and pending and confirmed save outcomes, including the final save readback. Report the first mismatch. Added solids stay live for the candidate's collision and movement; omit only their extra rows when comparing the solid state arrays. Do not omit a changed player support or wall contact.
- **Keep strict recording validation.** A changed layout is a new recording identity. The M3 replay loader rejects the old fingerprint before playback, and the per-step replay hash includes a state row for every solid. The parity check drives the recorded inputs independently in each revision; it doesn't rewrite the old hashes or bypass the loader. The unchanged 11-crest and review contexts must still pass their normal checks.
- **Track freeze failures separately.** Run the usual gates at both revisions. Record the existing baseline `freeze:m3` drift and any specific candidate failures caused by comparing the new layout to the old proposed record. While approval is pending those documented mismatches may be expected; don't skip the checks or excuse gameplay differences or other failures. Use the independent parity check and the integrated QA artifact for the interim evidence.
- **Refresh once, after Build 3.** Prepare a fresh proposal outside the checked-in record for owner review. Don't replace `docs/verification/m3-campaign-freeze.json` without the owner's O09 decision. Once approved, rerun strict replay and the affected freeze-dependent gates against the approved record before merging.

### Acceptance by build

- **All builds:** Run replay parity, the layout checks and the performance comparison. Check that no new piece intrudes on the original 17. From each reachable standing area, including the roofs that need three chained jumps and the landing side of a one-way drop, prove a route back to the court without damage or a reset. Check only the routes and stations that are open in the build.
- **Build 1 onward, illustrated ground:** Check all four new grass tops before and after the illustrated lawn takes over, including when art is ready at Start and on return to Skykeep. Check the west and south grass joins and the east grass-to-sand join for holes or a false cliff stripe. The new jetty and bridge should read as timber, not jump targets. Keep the original outline and art in the 11-crest and review contexts.
- **Build 1 onward, first view:** At 1280×800, 844×390, 390×844, 360×800 and 320×568, check both camera modes with no look input. With the new framing active, the three front gates and the tallest spire must be fully in view; keep the coin/tablet and crown margins, and Pip clear of touch controls. With reduced motion on, compare the opening lens, position and aim to the baseline and verify there's no new zoom; don't require the wider gate or spire coverage. Check that manual looks still take over and that the new geometry doesn't clip or hide Pip.
- **Build 1 onward, ending:** On those same screen sizes check that all sixteen stars are visible and unoccluded in the last picture, including the reduced-motion ending. Check both illustrated and fallback versions, the moving reveal for clipping, and the middle stars' contrast against the finished tower. Check the opening and ending in Firefox and WebKit as well.
- **Build 2 onward, stations and stamps:** Complete every station with its taught move. Verify that a tap hop or backflip to step 10, the alternate routes to the balcony and first lane pad, repeated kicks against the same wall, grabbing a shaft rim without two kicks, and a plain landing on the wax seal don't earn stamps. Verify that alternating kicks can reach the belfry without an involuntary ledge hang. Prove that one or two jumps cannot reach the runway ledge, a running or long jump cannot cross the second gap, and a plain jump cannot reach the balcony. A same-tick pound must count; a cancelled or repeated attempt must not award a stamp again. Verify that the old 11-to-12 landing produces one visible cue and one announcement, and that a stale cue doesn't hide a different stamp. The ninth stamp must ring the bell once; reload must keep all nine stamps and the pennants without ringing again.
- **Build 2 onward, safe misses and ferry:** Miss each station on purpose. Ride the ferry and test the boarding and dismount window at both stops, then miss transfers at both stops and while it moves both ways. Pip must land without damage or a reset and be able to retry or return. Count the ferry meshes in the art comparison and check for duplicates after a return.
- **Build 3, hall and lap:** Walk the complete lap through the hall and back to the court. Check both doorways, the northeast shelf seam, the two new routes to Over the Gate and the still-quicker crates. Check that the indoor wood has no jump-pad paint or drifting outdoor shadows. Check that only saved crests fill pigeonholes, including after reload, and the seventeenth hole stays empty.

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
- How battlements along the walls are drawn. They mustn't hide Pip or stop an intended drop to safety.
- How the art is batched, and which roofs fade if they ever cover Pip. A pitched roof must, wherever Pip can get up to it: the west tower, the hall's two corner towers, and the two at the ends of the south wall.
- How the hall is lit. With its roof on, the bare hall is dim and blue inside. Paint the warm light on where possible, because real lamps cost frame time.
- The bell's and ferry's sounds, made with the game's own sound code.
- Whether the hall's corner towers, which overhang the island, sit on brackets or on rock.

## Not in this round

New crests, coins, enemies, people or recorded lines. Reading a crest's note again at its pigeonhole. Any other land. A release or a deployment.

## What the code says

Line numbers are for `15ca0d6`.

- **The level.** `buildM3Keep` (`src/game/content/keep-m3.ts:31`) copies the 11-crest level and appends to it. The review builds use it too. So add the castle where the full game is put together: `bindCampaign`, at the stage called "integrated" (`src/game/content/review-context.ts:148`). Append, never insert into the original 17: pieces are known by number. `LEVELS.keep` stays untouched.
- **Only where the castle stands.** Set one explicit castle-presence signal in the integrated Keep binding. Use it for the camera, terrain and lawn handoff, haze, regalia and wildlife. Don't infer it from the solid count, a level called `keep`, or sixteen crests. The 11-crest game and reviews keep today's look.
- **The fixed layout.** `validateCourtyard` (`src/game/course-validation.ts:99`) compares Skykeep with an exact copy. Give it the new list for the full game, and keep its gate and Crown checks. They pass in scratch.
- **Tests that name today's layout.** `keep-practice.test.ts` and the 17-solid check in `review-context.test.ts:32` use the base M3 builder or review contexts. Keep them unchanged as regression guards. Update the integrated-only lattice assertion in `campaign-shortcuts.test.ts:42` without weakening its gate check. In `route-view.test.ts:51`, keep the old framing assertion for reduced motion and the unchanged contexts, and add assertions for the integrated castle's new view.
- **The fingerprint.** `contentFingerprint` (`src/game/replay-recording.ts:71`) covers every piece. The M3 recorder also hashes the levels and includes `Sim.replayState()` in its per-step hash (`src/game/m3-replay.ts:95,207,253`; `src/game/sim.ts:700`). The proposed record is checked by `npm run freeze:m3` and the integrated soak binding (`scripts/desktop-soak/checks.mjs:77`), among other QA gates. The freeze also checks source hashes that already drifted on `main`, including `sim.ts`. Confirm which tests fail on each revision; don't treat a fixed count of failures as a pass.
- **The production QA entry.** `scripts/game-entry.mjs:7–42` selects integrated for normal local dev, but M2 for ordinary production. The `integrated` profile in `scripts/study-build.mjs:36–68` builds and serves the full campaign locally without changing the publishing entry.
- **The first view.** `RouteView` (`src/game/route-view.ts:86`) already handles it. Two things change for Skykeep: the lens it returns, and a look point 0.73 higher, or 0.15 on an upright phone. Both follow its own `amount`, so they ease in and out with the rest. It gives up if the camera would touch a wall, and the gatehouse is clear of it. The renderer already takes the lens from each frame (`src/game/render.ts:2060`).
- **The nearby check.** `src/game/render.ts:2054` passes every piece to the live camera; `viewBounds` at `:2110` serves the separate photo and introduction cameras. Keep their full bounds and compare the filtered live view against the unfiltered live view.
- **The haze.** `src/game/art/daylight.ts:18` has the pair for each land, and `:167` has the Performance pair.
- **The stars.** Apply the shared pivot transform at `src/game/art/court-trim.ts:151`. `src/game/art/home-sky.test.ts` reconstructs the old transform; keep that coverage for non-castle Skykeep and add the castle variant. `src/game/art/restored-sky.ts:16–28` uses the parent's x scale for the illustrated reveal cutoff, while `starThread` uses local x. Scaling the parent keeps them in step.
- **Lawn handoff.** `terrainGeometry` (`src/game/art/terrain.ts:192`) currently combines the K00 and extension grass tops in `terrain-courtyard`. `mountOpening` (`src/game/art/skykeep-opening.ts:254–285`) replaces it with the 48 × 42 `lawnGeometry()`. Split the grass caps by role before the handoff and keep `shadeLawn`'s contact UVs on K00; clamping them wouldn't make those edge samples neutral.
- **Wood and light.** `paintFor` (`src/game/art/terrain.ts:130`) currently treats every static Keep wood top as a pad. Keep the original 0–16 paint, and use pad paint on new jump pads 83–85 only. Use plain timber or end grain on the new jetty, bridge and lattice. Give the hall shelves and table their own warm vertex-lit batch and material outside `daylight.ts`'s outdoor floor list. A different mesh name isn't enough if it shares the patched outdoor material.
- **Ferry art.** The static terrain pass skips movers. The generic ferry would use a separate top and body mesh (`src/game/render.ts:1028–1038`) with cached plank and bark maps. Budget two base draws when both meshes are visible, plus any shadow pass; two new texture allocations aren't guaranteed. If finished art replaces them, retire both fallback meshes, keep the replacement in sync with support 86, and check returns for resource growth.
- **Fading roofs.** `CameraCover` (`src/game/camera-cover.ts`), through `registerCover` in `src/game/art/skykeep.ts`.
- **The title castle.** `belfries()` (`src/game/art/title-garden.ts:77`).
- **Lesson lines.** `src/game/lessons.ts:87` has one for each of the nine moves, worded for keys, controllers and touch. A level shows them through its `cues` (`src/game/levels.ts:170`). The content fingerprint leaves cues out, but the M3 recorder hashes the full level.
- **Reading the moves.** The sim already resolves launches and kicks with support indices (`src/game/sim.ts:1667,1713`). Take landing facts at `:1234`, before `onLand` (`:1726`) turns a pound into idle or a dive into a slide. A pull-up changes the action too; pair the grab or climb with its completed landing, not just with the last airborne action. The board can consume these facts at the same fixed-step boundary as the story (`src/game/game.ts:556`).
- **A record beside the save.** `src/game/story/record.ts` is the pattern. The save itself rejects fields it doesn't know.
- **Shaft rims.** Actual contacts on 77 and 78 at 7.1 feet-height entered `ledge` from `jump` but not from `wall`: `CATCHES` at `src/game/sim.ts:137` excludes `wall`, and `tryAttach` checks it before `grabPose`. The separate `tryLedge` step-up can run at higher contacts and isn't affected by the grab filter. Keep `wallPracticeSupports` at `[13, 14]`; `recordWallKick` also uses that pair, and widening it would change the existing drill. If the real kick route needs a rim change, adjust the shaft blockout and rerun the station checks.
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
