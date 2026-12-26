# STARSTEP · Wall climb and ledge grab

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../../scripts/README.md) for all development and testing.

**Status** · Approved by the owner on 2026-12-19 with the wall-kick change below and revised the same day after an independent review. PR #11 implements the [plan](../plans/2026-12-19-pip-wall-climb-ledge-grab.md). See the [verification record](../../verification/m3-climb-ledge-grab.md) for results and review changes. Line numbers are as of `db63b5e`. Unless a longer path is given, files are under `src/game/` and the two touch files are under `src/components/game/`.

**First playable goal** · In an M3 review build, walk Pip to the practice corner of Skykeep. Jump a little short of the low block and watch him catch its edge and pull himself up. Then push into the trellis wall, climb to the top without letting go of the stick, and climb back down. Do it on keyboard, gamepad and touch.

Run a review build by setting `VITE_STARSTEP_REVIEW_STAGE` (`ring` or `ember`) and `VITE_STARSTEP_REVIEW_ART` (`graybox` or `illustrated`) before `npm run dev`. The ordinary build is the signed M2 game and must show no difference at all.

## Why

The owner asked for two abilities "in addition to his current abilities": climbing up and down large vertical surfaces, and grabbing edges when jumping toward them. The reason was not stated. This design assumes it is to give the M3 courses more vertical play and to make a near miss less punishing. The owner approved the design without stating the reason, so the plan keeps this assumption.

## Decided by the owner

1. Wall climbing works only on surfaces marked climbable.
2. Ledge grab works on every ledge, when a jump comes up slightly short.
3. Both abilities are on only in M3 campaign contexts. The signed M2 game is untouched.
4. This design, approved on 2026-12-19 with the wall-kick change, which narrows decision 2: after a wall kick Pip does not catch an edge until he lands, and wall-kick practice walls never catch.

Everything else below was the builder's proposal and was approved with the design. The table under "Calls made in this design" lists each call with its reason.

## Goals

- Every ledge in an M3 context can catch a jump that falls slightly short.
- Marked faces can be climbed up, down and sideways, and entered from the ground, the air and the top.
- No new button on any device.
- Wall kicks play exactly as they do today: every kick in a chain, and every kick at a practice wall.
- One practice corner in M3 Skykeep where both moves can be learned and tested by hand.
- Neither move is needed for any crest. Every mandatory route stays passable without them.
- The signed M2 game stays byte-identical: content fingerprints, graybox freeze, the 14 signed routes, the pinned capture digest and all 502 current game tests (`npm run test:game`), with no M2 expectation edited. Two existing expectations change: the lesson count at `src/game/tests/interface/lessons.test.ts:27`, from 10 to 13, and the M3 Skykeep solids check at `src/game/tests/simulation/review-context.test.ts:31`, which gains the two practice pieces. Neither is part of a signed M2 artifact.

## Not in this version

- Stamina or any grip limit.
- Climbing unmarked walls, ceilings or overhangs.
- Moving sideways while hanging from a plain ledge.
- Climbable faces on moving solids. (Catching the edge of a moving platform is in.)
- Camera auto-rotation while Pip is attached.
- Production art for climbable surfaces. A procedural marking is enough.
- Climb walls in Meadow, Ring, Ember or Crown. That is later course work. Crown is not built yet, so D15 is the first chance to design one in.
- Retuning any existing jump number.

## Failure even if it works

- Any M2 hash, route or freeze value changes.
- A grab takes over from something that works today: a rising jump, the 1.15 midair step-up, a wall kick pressed slightly early, a kick in a wall-kick chain, or a kick at a practice wall.
- Pip hangs with his boots just above the ground.
- A mastery attempt qualifies despite a grab or climb during the qualifying sequence.
- Pip ends a pull-up inside or behind geometry.

## How it plays

### Ledge grab

Pip catches an edge when all of these hold on the same tick:

1. The context has the move switched on, and at least 0.22 s has passed since he last let go or kicked.
2. He is airborne in a plain jump: `jump`, `double`, `triple`, `long` or `back`. Not after a wall kick, until he has landed. Not after walking off a ledge or letting go, and not while diving, pounding, hurt or stunned.
3. He is falling or at the top of his arc (`vel.y <= 0`).
4. No jump press is still buffered. A buffered press becomes today's wall kick on the next tick.
5. The horizontal sweep has just resolved a contact against a solid, so he is moving into it. The solid is not one of the level's wall-kick practice walls (`wallPracticeSupports`).
6. That solid's top is more than 1.15 and at most 1.65 above his feet. At 1.15 or less, today's step-up has already popped him onto it.
7. The hang pose fits: with his feet 1.40 below the edge and his body flush against the face, he overlaps nothing.
8. There is at least 0.60 of clear air under the hanging feet.
9. The pull-up is possible: the column above the hang pose and the standing spot just inside the edge are clear, and the standing spot has ground under its centre.

Conditions 7 and 8 together mean an edge can be hung from only when it is at least 2.0 above the ground beside it. The top Lookout step and the Timber Trail deck, both 2.25 up, qualify. The lower Lookout steps and the Meadow terrace rises do not.

The two exclusions in conditions 2 and 5 keep wall kicks as they are. Both come from replaying today's game and recording where the other catch conditions would have been met:

- **After a kick.** At the Twin Chimneys, 334 of a grid of 672 timings for the two kicks earn the mastery today. With catches allowed after a kick, 120 of those would end in a hang on the unmarked chimney: every one whose first kick comes 16 ticks or more after takeoff and whose second comes 28 ticks or more after the first.
- **Practice walls.** Skykeep's are 2.4 tall, so a hop's catch height covers the lip. Over 36 approaches, 149 of the 373 ticks on which Jump kicks today fell inside a hang, where the taught input, Jump while pushing in, would pull Pip up.

When all nine hold, he snaps to the hang pose, faces the wall, stops moving and stays there until the player acts. A moving platform carries him. If the carry squeezes him into another solid, he lets go.

**PR #11 exit clarification.** A squeeze returns Pip to his position before the carry if it is clear. Otherwise he moves to the nearest clear face on his original side of the obstruction, up to one body height (1.16 units) away. If no such exit is within reach, Pip returns to the last safe checkpoint or the course entrance without losing health. The same distance limit applies if a moving obstacle keeps pushing him during the release window. A release clears the wall-kick contact window, so a later Jump requires a fresh wall contact.

| While hanging | Result |
| --- | --- |
| Press Jump | Pull up. With the stick pushed away from the wall, an ordinary wall kick instead. |
| Keep pushing into the wall for 0.18 s | Pull up. Holding forward through a short jump therefore catches, pauses a beat and climbs up. |
| Stick neutral | Rest. |
| Tap Dive, or press Crouch | Let go and fall. That press never starts a pound or a dive. |
| Get hurt | Let go. |

After letting go or kicking away, Pip cannot catch an edge again until he has landed.

The pull-up takes 0.24 s and cannot be cancelled. Pip rises until his feet clear the edge, then moves forward to stand 0.05 inside it. It ends as an ordinary arrival on the surface supporting his standing centre, without the landing thud or camera shake. The kick contact window clears on arrival, and Pip lets go if the standing surface has moved away.

### Wall climb

Pip attaches to a marked face:

- **From the air:** by touching it, at any vertical speed, in any state except diving, pounding, hurt or stunned. That includes after a wall kick or after letting go.
- **From the ground:** by pushing into it, within about 50° of straight in.
- **From the top:** stand at the edge above the face, hold Crouch and push out over the edge. Pip lowers onto the wall in 0.24 s, the pull-up in reverse.

If the top of the face is 1.15 or less above his feet when he touches it, today's step-up wins and he pops onto the top.

**PR #11 review clarification.** A buffered Jump also takes priority on a climbable face. It uses the existing wall-kick window and availability rules. Once the press is consumed or expires, contact can take hold as usual.

Every wall kick in an enabled movement context starts the same 0.22 s regrip window. A kick from a grip processes the ordered Jump press and release transitions, including a tap completed inside one tick. Normal motion resumes on the following tick. Reaching the floor clears the previous grip's kick window.

On the wall the stick works as it does on the ground, laid onto the wall. Pushing into the wall climbs up, pulling away climbs down, sideways moves sideways. This uses the same camera-relative direction the run uses, so a gesture that starts as a run continues as a climb, a pull-up and a run again, and the lowering gesture continues as a climb down.

| On the wall | Result |
| --- | --- |
| Push in at the top | Pull up onto the top, exactly as from a hang. |
| Reach the floor | Stand. |
| Climb down past the bottom of the face | Drop. |
| Reach a side of the face | Stop. |
| Press Jump | Wall kick away, when a kick is available under today's rules. |
| Tap Dive, or press Crouch | Let go. |
| Get hurt | Let go. |

Starting speeds are 3.0 up, 3.6 down and 2.4 sideways, against a run speed of 6.5.

### Controls

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Pull up | Space, or hold toward the wall | A, or hold toward the wall | Jump, or hold the stick toward the wall |
| Kick away | Away + Space | Away + A | Stick away + Jump |
| Let go | F, K, Shift or C | B or X | Dive, tap or hold |
| Climb | WASD | Left stick | Stick |
| Lower from the top | Hold Shift or C, push over the edge | Hold X, push over the edge | Hold Dive, push over the edge |

### What the player sees and hears

- **Marking:** every climbable face carries a lattice that reads at a glance from the chase camera, in both treatments. It has no collision.
- **Poses:** climbing, hanging and pulling up. Pip faces the wall in all three.
- **Touch buttons:** while attached, Jump shows a pull-up or kick glyph and Dive shows a let-go glyph.
- **Sound:** a catch, a pull-up, and climb steps that follow the wall's material.
- **Lessons:** three short prompts, worded per device like the existing ones. They follow what Pip is doing, not a place: how to pull up and let go while he hangs, how to climb while he is on or beside a climbable face, and how to lower himself while he stands at the top of one.
- **Camera:** while Pip is attached the chase camera frames him as it does when he stands. It does not turn by itself.

### Practice corner

M3 Skykeep only. Two pieces, both appended after the existing solids so no index changes:

- **Catch block:** its top is about 3.2 above the ground. A held jump from the ground rises 1.77, which leaves the edge about 1.4 above Pip's feet.
- **Trellis wall:** free-standing, at least 6 tall, 3 wide and 1.2 thick, with one climbable face.

The block must not work as a step up to the wall top. Nothing new may be reachable from either top except the ground. Both sit clear of the paths of the recorded M3 routes, which stay within x -16.1 to 13.9 and z -10.5 to 16.0 in Skykeep. The west lawn beyond x -17 has no solids. Two trees stand there, at (-18, 8) and (-18, 16). Props have no collision, but keep the pieces clear of them. The stretch from z -4 to 5 is open.

D15 plans a hub check that M3 Skykeep keeps M2's 15 solids, in order. With the two pieces it has 17, the first 15 unchanged. Update that step, and list both pieces in D15's Skykeep delta record when it is written.

## How it is built

### Scope switch

`CampaignContext` gains an optional `moves: { ledgeGrab: boolean; climb: boolean }`. `buildReviewContext` sets both, and so must any later M3 context builder, such as the integrated candidate. `m2Context` has none, and `Sim` treats a missing value as both off. Tests switch the moves on by copying a context, the way `crossing-envelope.test.ts` swaps levels.

### State

- `Action` gains `climb`, `ledge` and `mantle`.
- `Sim` gains two private fields: the gripped collider index (or -1) and the re-grip timer.
- Nothing is added to `player`. `replayState()` serializes `player` whole (`sim.ts:593`), and one extra field there fails the pinned capture test at `src/game/tests/runtime/replay-recording.test.ts:197`.
- The new fields enter `replayState()` only when the context has `moves`, with the same conditional spread that `attempts` uses (`sim.ts:611`).
- The rest is derived, not stored: the hang pose from the gripped collider, `wallX`/`wallZ` and Pip's position along the wall; pull-up progress from `actionT`; climb cadence from `runPhase`. The rig sees `player` but no private `Sim` state (`art/pip-motion.ts:8`), and these fields are already there.
- Invariant: a collider is gripped exactly while the action is `climb`, `ledge` or `mantle`. Any other action clears the grip, as do `placeAt()` and a course load.
- Letting go, being squeezed off and dropping past the bottom of a face all leave Pip airborne in `idle`, like a walk-off. That is what keeps him from catching an edge again before he lands.

### Where it runs in the tick

- While attached, one attached step replaces the block from the air-pound check through `snapGround()` (`sim.ts:1003` to `1078`).
- Everything before that block is unchanged and still runs: platform motion, camera input, timers and `runCamera.steer()`. `steer()` must keep running every tick, because its state is hashed (`sim.ts:599`) and skipping it would leave a stale direction on release.
- Everything after is unchanged: landing bookkeeping, pickups, checkpoints, hazards and enemies.
- The platform carry at `sim.ts:906` also applies to the gripped collider.
- Attachment is tested where `moveAxis()` resolves a wall contact (`sim.ts:1445` to `1462`), after `tryLedge()` has declined. A contact with a climbable face is tested before the ledge grab. `settleWall()` still runs on that tick so kick availability stays correct.

### Course rules

- Grabbing a ledge or starting a climb emits `override` and cancels an incomplete mastery attempt, as a pound or dive does. Once Pip qualifies, a later grab, climb or pull-up preserves that qualification. The usual course rules still apply on damage or respawn.
- A kick from a hang or a climb goes through the existing wall-kick branch of `tryJump()` (`sim.ts:1251`). The `kick` event, wall-practice credit and `wallReady` then behave as today.
- A finished pull-up runs the normal landing bookkeeping with `mantle` as the preceding action. No rule accepts that action, so it cannot complete a mastery attempt.

### Authoring and integrity

- `Solid` gains an optional `climb`, a list of faces named by outward normal: `"+x"`, `"-x"`, `"+z"`, `"-z"`.
- `course-validation.ts` rejects a climbable face unless the names are valid, the solid does not move, the solid is at least 0.7 thick behind the face, and the face is exposed for at least 2.4. Exposed height is the solid's top minus the highest surface directly in front of the face. It also rejects a climbable face on a practice wall or on a wall that an attempt rule kicks.
- While lowering can take priority over a long jump, validation rejects climb markings on any solid used to launch a long jump in a practice or mastery rule. An ordinary jump launch is allowed.
- Use one solid for a continuous climb wall. Sideways climbing stops at the edge of the gripped solid. Validation rejects side-by-side marked faces that point the same way, lie in the same plane and overlap in height.
- `contentFingerprint()` binds `moves`, `CLIMB_TUNE` and each level's `wallPracticeSupports` when the context has `moves`, and binds `climb` on a solid when present. The practice walls are bound because they now change the physics. M2's two pinned fingerprints must not change (`src/game/tests/runtime/replay-recording.test.ts:266`).
- The graybox freeze describes the signed M2 game and does not change.
- New numbers live in one `CLIMB_TUNE` object, separate from `TUNE`, `MOVEMENT_RULES` and `CONTACT_TUNE`.

| `CLIMB_TUNE` name | Starting value | Meaning |
| --- | --- | --- |
| `grabMaxRise` | 1.65 | Highest edge above the feet that can be caught. The lower bound is `CONTACT_TUNE.ledgeAirMaxRise`. |
| `hangFeet` | 1.40 | Edge height above the feet while hanging. |
| `grabMinDrop` | 0.60 | Clear air needed under the hanging feet. |
| `hangHoldSeconds` | 0.18 | How long the stick must push into the wall before an automatic pull-up. |
| `mantleSeconds` | 0.24 | Length of the pull-up and of the lowering move. |
| `standInset` | 0.05 | Gap between the edge and Pip after a pull-up. |
| `regripSeconds` | 0.22 | No new grab or climb after letting go or kicking. |
| `climbUp`, `climbDown`, `climbSide` | 3.0, 3.6, 2.4 | Units per second. |
| `pushThreshold` | 0.6 | Share of the stick that must point into or away from the wall. |
| `axisDeadband` | 0.35 | Smaller stick components are ignored while climbing. |
| `minClimbHeight` | 2.4 | Smallest exposed height of a climbable face. |

### Presentation

- `render.ts` draws the lattice from `solid.climb`. Pip's facing comes from `player.yaw`, which the attached step sets. In the illustrated treatment Skykeep's static solids are drawn by `art/terrain.ts`, not as boxes, so check the two practice pieces there as well.
- `art/pip-motion.ts` gains three poses selected from the action.
- `touch-layer.tsx` and `touch-icon.tsx` gain the two glyphs.
- `cues.ts` gains the catch and pull-up sounds.
- `lessons.ts` gains the three lessons in the existing catalog, so the placeholder test covers them. The tip chooser in `sim.ts` shows them from Pip's state, the way it already picks the Lookout and Timber lessons. No level gains a cue.
- `camera-visibility.ts` treats an attached Pip as settled: no jump lift and no fall look-ahead. Its subject type reads only `pos`, `vel` and `grounded` today, so it needs `action` as well.

### Documents

Four documents rule out new movement verbs. Record the exception once, as a dated note in the M3 plan beside its December 16 O07 note, and link the other three to it. The GDD (`:153`) and the roadmap (`:33`) already point at the O07 override this way. The note says that on December 19, 2026 the owner approved wall climb and ledge grab for M3 contexts, that no crest requires them, and that M2 is unchanged.

- `docs/superpowers/plans/2026-12-15-integrated-campaign-history.md#campaign-and-saves`: the dated note, a pointer to it from "No new movement verb" at `:23`, and the new solid count in D15's hub check.
- `docs/STARSTEP-GDD.md`: the verb table and the "No new core verb is required for 1.0" sentence in §4, and the scope-creep row in §12.
- `docs/STARSTEP M3 Complete Campaign.md`, §17: "new core movement mechanics".
- `docs/STARSTEP-Roadmap.md:247`: "No boss/new mechanics" for the Crown finale.

Earlier verification records stay as written. This work adds its own.

## Try it as Pip

| Try | Watch for |
| --- | --- |
| Stand beside the catch block and jump at it. | Pip catches the edge, faces the block and stays. Nothing happens until you act. |
| Hang, then push toward the block. Repeat and press Jump instead. | He pulls up after a short beat, or at once on Jump, and stands just inside the edge. |
| Hang, then tap Dive. Repeat with Crouch. | He lets go and falls. No pound and no dive. |
| Hang, push away and press Jump. | A normal wall kick. Pip does not catch another edge until he lands. |
| Run at the block and jump early, so Pip is still rising when he touches it. | No catch on the way up. He catches as he starts to fall. |
| Hop against a lower Lookout step, or up a Meadow terrace from the one below. | Never a hang. Today's behaviour. |
| From the ground, tap Jump beside the top Lookout step. | A short hop catches its edge, with Pip's boots well clear of the ground. A full jump pops onto the top as today. |
| While hanging there, press Jump with the stick still pushed in. | He pulls up. Today the same press kicks him away. Push away and press Jump to kick. |
| Take a short run-up and jump at the top crate of the stack beside the gate. | Pip catches the crate's edge at the top of his jump and can pull up, skipping the two lower crates. |
| Do the wall-kick drill at Skykeep's practice walls, in Ember's court and at the Twin Chimneys. Press each kick early, on time and late. | Exactly as in the ordinary build. Pip never hangs from a practice wall and never catches an edge after a kick. |
| Run into the trellis and keep holding the stick. | He climbs straight up, pulls onto the top and keeps running. |
| On the top, hold Crouch and push over the trellis edge. Keep holding the direction. | He lowers onto the wall and climbs down to the ground. |
| On the wall, go sideways, then press Jump, then climb again and tap Dive. | Sideways stops at the trellis edge. Jump kicks away. Dive lets go. |
| Turn the camera to the side while climbing with the stick held. | The held direction keeps its meaning until you release it. |
| From the grass beside the Timber Trail deck, hop at its edge and pull up. | Pip reaches the deck without the long jump. The mastery crest stays locked. |
| Miss the Ring Isles shuttle by a little. | He catches the moving edge and rides with it. |
| Play the ordinary build. | None of this ever happens. |

Try each on desktop and on a 390 by 844 touch layout.

## Tests that must exist

- **M2 unchanged:** the full suite passes with no M2 expectation edited; the two pinned fingerprints hold; the freeze matches; the M2 replay state has no new key.
- **Ledge grab:** catches between 1.15 and 1.65 while falling. Does not catch while rising, on an edge less than 2.0 above the ground, after a walk-off, with a buffered jump, or with the top blocked. Does not catch after a wall kick until Pip lands, or on a practice wall. The step-up still wins at 1.15 or less.
- **Hang:** rests on a neutral stick; pulls up after the hold and on Jump; away and Jump kicks and emits `kick`; Dive and Crouch let go without a pound; damage lets go; a moving platform carries him. After letting go or kicking, no catch until he lands.
- **Wall kicks unchanged:** with the moves on, the signed wall-practice inputs finish the drill at M3 Skykeep's practice walls exactly as with them off. So does a sweep of early, on-time and late kicks at the Twin Chimneys and at Ember's practice pair: the same position and action on every tick.
- **Mastery:** a grab on the Timber Trail deck and on a Ring mastery landing leaves the crest locked. A long jump from the Timber runway always reaches the deck, so these tests place Pip in mid-air to produce the miss.
- **Climb:** attaches from air, ground and top; obeys the face's bounds; pulls up at the top; stands at the bottom; kicks and lets go.
- **Determinism:** a recording that includes grabs and climbs verifies; the M3 fingerprint changes when a `CLIMB_TUNE` value or a climbable face changes. The recorder accepts only the `m2` campaign id (`replay-recording.ts:140`), so this recording runs on a copy of `m2Context` with `moves` on and a test level.
- **M3 routes:** every existing Ring and Ember route earns the same crests at the same ticks. No test pins those ticks today, so capture them before the first change; `docs/verification/m3-d13-grayboxes.md` lists the D13 values.
- **M3 tests:** a test of an M3 review context may be updated where this design changes M3 on purpose, such as its fingerprint or replay state shape. M2 expectations may not.
- **New route:** one M3 Skykeep input route, in the style of `m3-routes.ts`, that catches the block, pulls up, climbs the trellis and climbs down.
- **Browser:** the practice corner on desktop and touch, in dev and in the built output.

## Approaches considered

1. **Attached states inside the existing fixed-step controller (chosen).** Three new actions in `sim.ts`, switched on per campaign context. It reuses the collision sweep, the wall-kick rules and the course rules, and it keeps M2 identical because the new code never runs there.
2. **Raise the midair step-up from 1.15 to 1.65 and add an animation.** One constant and no new state. It gives no hang, so there is nothing to rest on, drop from or kick from, and it pops Pip upward instantly at high falling speeds. Climbing would still need an attached state. Dropped.
3. **Climb any tall wall, with opt-outs.** Dropped by owner decision 1. It would also flatten the wall-kick shafts.
4. **Switch the moves on in M2 as well.** Dropped by owner decision 3. It would mean re-recording `m2WallPractice`, re-measuring the jump envelopes and re-signing the M2 freeze.

## Calls made in this design

| Call | Reason |
| --- | --- |
| Only jumps can catch an edge. | The owner's wording is "when jumping toward them". It also stops Pip crossing the Timber Trail gap by walking off the runway. |
| After a wall kick, Pip does not catch until he lands. | With catches after a kick, 120 of the 334 kick timings that earn the Twin Chimneys mastery today would hang on the unmarked chimney instead. A missed kick can already be saved by kicking again. This narrows owner decision 2. |
| Practice walls never catch. | Skykeep's are 2.4 tall, inside a hop's catch height. The taught input, Jump while pushing in, would pull Pip onto the wall where it should kick. |
| Catch only while falling. | A rising Pip either reaches the 1.15 step-up, as today, or catches at the top of his arc. Nothing that works today is interrupted, and no speed constant is needed. |
| A buffered jump press blocks the catch. | Players press Jump slightly early for wall kicks. That must keep working exactly as it does. |
| 0.60 of air is required under the feet. | Otherwise Pip hangs a few centimetres off the ground beside any block between 1.2 and 1.7 tall. |
| Pull up on Jump, or after 0.18 s of pushing in. | The player is pushing in at the moment of the catch. Without the delay the hang would last zero ticks. |
| Let go on Dive as well as Crouch. | On touch, Crouch is a 170 ms hold on Dive. A tap should work at once. |
| Pulling the stick away does not let go. | Away and Jump is the wall kick. Letting go on "away" would eat the kick. |
| On the wall, into the wall means up. | It reuses the run direction and its held-direction rule, and it makes run, climb, pull-up and run one continuous gesture. |
| Lowering from the top needs Crouch held. | Walking off an edge must stay a fall, as it is today. |
| The kick from a wall uses today's kick. | Practice credit, mastery steps and the same-wall rule all keep working without new rules. |
| No climbable faces on moving solids. | Nothing planned needs it, and it doubles the cases to test. |
| A practice corner in M3 Skykeep. | Without at least one climbable wall the climb cannot be seen or tested by hand. Skykeep is where the other moves are taught. It adds two solids to the M3 hub, which D15's planned hub check must allow. |
| M3 gap rules stay tied to the measured no-grab reach. | Every mandatory gap then stays passable without a grab, so the grab is forgiveness and never a requirement. |
| Lessons follow Pip's state and add no level cue. | A catch can happen at any ledge, so a zone would teach it in one spot only. Skykeep's cue count also stays as D15 expects. The three lessons join the catalog, which changes one count in one test; no signed M2 artifact includes the catalog. |
| One dated exception note in the M3 plan, linked from the other three documents. | The GDD, the M3 plan, the M3 brief and the roadmap all rule out new movement verbs. The December 16 O07 override is recorded the same way. |

## Known consequences

- Do not use the top edge of a climbable face as a long-jump launch. Within 0.6 units of the edge, holding Crouch and pushing out starts lowering unless Jump is already buffered or pressed on that tick.
- Kicking off a climbable wall and taking hold of it again is faster than climbing. Accepted for this version.
- On an ordinary ledge, a late kick changes. Once Pip has caught the edge, Jump pulls him up, where today the same press kicks him away from it. An early press, or pushing away with Jump, still kicks. Wall-kick chains and practice walls are not affected.
- A near miss after a wall kick is not caught. In Ember's north shaft about 30 of 370 failing kick timings would have been caught at the top. Pip can still kick again, as today.
- A running jump from the ground now catches Skykeep's top crate, skipping the two lower ones.
- The content fingerprint and replay state shape of every M3 review context change. Records that quote the old M3 fingerprints describe the earlier content.
- With the grab, measured reach grows: a level long jump from 5.52 to about 5.92, a level held jump from 4.71 to about 4.93, and the highest ledge from a running jump from 2.92 to about 3.42. The other jumps gain the same 0.5 of height: a double jump reaches about 4.32 above its takeoff, a backflip 5.02 and a triple jump 5.46. Any M3 gap meant to need a long jump should be checked against the larger numbers.

## Left to the builder

- Final `CLIMB_TUNE` values, tuned by playing the practice corner.
- Coordinates and sizes of the two practice pieces within the limits above.
- How the attached step is factored. A small pure module for the geometry tests, in the style of `course-rules.ts`, is suggested.
- Whether the lowering move is a fourth action or a direction on `mantle`. If it is stored, it is private `Sim` state under the same conditional hashing.
- Pose details, glyph drawings, sound design, lattice look, lesson wording, and when each lesson stops appearing.
