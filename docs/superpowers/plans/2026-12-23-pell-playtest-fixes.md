# Pell Playtest Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new player notices Pell, always gets his introduction, hears nothing out of date, and can see him while he talks.

**Architecture:** All four fixes stay in the story layer. Two change the rule that picks what he says. The third draws a small sign over his head. The fourth turns the picture while he talks, as one more step after `CourseFraming` and `RouteView`, which already reframe the picture without steering Pip. The layer still never writes to `Sim`.

**Tech Stack:** TypeScript, three.js r187, `node --test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-story-opening-design.md`

**From:** the playtest of `90e30e8` on 2026-12-23. Line numbers here are for that commit.

| Finding | Fix | Task |
|---|---|---|
| Taking a crest before hearing Pell out loses his introduction for good | The introduction comes first until the player has a crest from beyond Meadow Rise | 1 |
| With all 16 crests home he still says "First time in three hundred years." | He leaves that line out after the Crown | 2 |
| You can walk right past him, and nothing shows when he has something new to say | A small speech bubble over his head | 3 |
| Pip hides him while he talks | The picture turns a little, so they stand side by side | 4 |

## The owner has to agree to one thing

The approved design says "No change to … the camera" in its Size line. Task 4 changes the picture while somebody talks. The game's own camera, the controls, movement and the recorded runs stay exactly as they are, and no frozen file changes. If the owner says no, leave Task 4 out. The other three don't depend on it.

## Global Constraints

- The words and recordings don't change. The fingerprints in `script.test.ts` stay as they are.
- Nothing pauses while somebody talks. Walking away ends it. People aren't solid. Pell stays where he stands, and Talk still reaches 2.2 units.
- Don't edit `sim.ts`, `input.ts`, `camera-control.ts`, `camera-lens.ts`, `save-v2.ts`, `save-events.ts`, the levels, the campaign or `review-context.ts`. `freeze-diff.mjs` must keep listing the same 8 lines.
- The story never writes to `Sim`. The test "the game ends every tick in the same state with the story on and off" stays as it is and passes.
- Everything is behind `story` in `src/game/production.ts`. Before is today's game.
- No new dependency, and no new asset file.
- One test file: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test <file>`.
- Commit on `story-opening` only. Never push, open a pull request or deploy.

## Where this differs from the design

- **"Newest first" gets one exception.** The design also says nothing in this stretch can be missed. With "newest first" alone, the introduction can be.
- **A single line can go out of date,** not only a whole talk.
- **There is a sign over his head,** which the design doesn't mention.
- **The picture turns while somebody talks.** See above.

## Tried first

The sign and the turn were tried in a scratch copy of the game before this was written.

- Raising the view instead of turning it does show Pell over Pip's cap. It also points the view at the grass and loses the wall as he says "Look up at the wall."
- With the turn, Pell was in clear view from all five directions tried, on 1280×800, 844×390, 390×844, 360×640 and 320×568. It turned 32, 21 and 22 degrees for the three where Pip was in the way, and not at all for the other two. Straight across from the start, on 1280×800, the lit seal comes into view.
- All 1,616 planned steps matched on every screen, so the turn doesn't move Pip.
- By calculation, Pip never hides him from 1 unit out to 2.2, at any angle, on any of these shapes of screen. Closer than that he can still be partly hidden. The turn is never more than 66 degrees.
- An envelope over his head gets lost against the crates behind him, which have envelopes painted on them. A speech bubble doesn't, and it matches the icon on the touch button.
- For a player following the path, a sign over his head is in view for the whole 3.4 seconds before they pass him on 1280×800 and 844×390, and for 1.4 seconds on 390×844.

## Files

| File in `src/game/` | Change |
|---|---|
| `story/script.ts` | Marks for the introduction and for a line that goes out of date |
| `story/talk-rule.ts` | Both rules |
| `story/layer.ts` | Says the lines the rule gives, and tells the stage who has news and who is talking |
| `story/people.ts` | The sign |
| `story/talk-view.ts` (new) | Where the picture is taken from while somebody talks |
| `story/open.ts`, `render.ts` | Join them up |

## Review Focus

1. A player who walks off or turns the camera while the picture is turning. Their own move wins, and nothing swings back and forth. (Task 4)
2. The sign on a pause, a photo, an introduction, an ending, the title or Before. It shows only in play. (Task 3)
3. A record made before this change, with the ledger heard and the introduction not. He introduces himself once, then goes back to his last line. (Task 1)
4. A wall or crate where the picture would be taken from. It turns less, or not at all, and Pip is never hidden. (Task 4)
5. Two people in one land with something new to say. Each has their own sign. (Task 3)

---

### Task 0: Bring the branch up to date

- [ ] In the `story-opening` worktree, `git merge main`. It brings in the fix for the pause on returning to Skykeep.
- [ ] The owner's play address serves this folder and reloads when it changes. On the Wi-Fi address a reload loses crests, so say so before starting.

### Task 1: The introduction comes first

**Files:** Modify `script.ts:12`, `talk-rule.ts:15-27`. Test `talk-rule.test.ts:17-26`, `layer.test.ts:93`.

**Produces:**

```ts
type Talk = { /* as now */ introduction?: true };   // set on pell/start
function nextTalk(/* as now */): { talk: Talk; lines: readonly Line[]; again: boolean } | null;
```

`lines` is what to say now: the talk's own lines, or only its `again` line.

- [ ] Failing rule tests:

```ts
const opening = ["keep-roof", "keep-courtyard", "keep-lookout", "meadow-summit", "meadow-secret", "meadow-reds", "meadow-mastery"];

test("Pell introduces himself before anything newer, to anybody still in the first two lands", () => {
  for (const crests of [["keep-courtyard"], ["meadow-summit"], opening]) {
    assert.equal(ask(crests), "pell/start");
    assert.equal(ask(crests, ["pell/start"]), "pell/first-crest");
    assert.equal(ask(crests, ["pell/first-crest"]), "pell/start");
    assert.equal(ask(crests, ["pell/start", "pell/first-crest"]), "again:pell/first-crest");
  }
});

test("a crest from further on means the introduction has had its day", () => {
  for (const crests of [["clouds-far"], [...opening, "clouds-secret"], ["ember-vault"]]) assert.equal(ask(crests), "pell/first-crest");
});

test("a crest's name starts with its land, which is how the rule tells", () => {
  for (const { id, course } of m3Campaign.objectives) assert.ok(id.startsWith(course + "-"), id);
});
```

- [ ] These replace "any crest moves Pell on to the ledger, whether or not he has been met". The late-save test stays as it is.
- [ ] Failing layer test, in place of "a first crest moves him on to the ledger, met or not": hear two lines, leave, take `keep-courtyard`, come back. The next press shows line 1 of `pell/start`. After "Done", the next press shows line 1 of `pell/first-crest`.
- [ ] Implement. An unheard introduction wins while every crest starts with `keep-` or `meadow-`. Otherwise today's rule applies.
- [ ] Run both files. Commit.

### Task 2: Leave out the line that has gone out of date

**Files:** Modify `script.ts:5`, `talk-rule.ts`, `layer.ts:83-88`. Test `talk-rule.test.ts`, `script.test.ts`, `layer.test.ts`.

**Consumes:** `lines` from Task 1. **Produces:** `type Line = { text: string; audio: string; until?: string }`, with the same meaning as a talk's `until`. Set `until: "crown-finale"` on "Look up at the wall…" and nowhere else.

- [ ] Failing tests:
  - With all 16 crests and nothing heard, `lines` is `first-crest-2` then `first-crest-3`. With 15 and no `crown-finale`, it is all three.
  - In the layer, with all 16, the first press shows "The ledger says seventeen parcels went out that night. Sixteen were crests." with "Next". The second shows "Done", and only then is the talk heard.
  - No talk's last line has an `until`, so there is always something to say.
- [ ] Implement in `nextTalk`. `layer.ts` opens a talk with the `lines` it is given, and no longer chooses between them and `again`.
- [ ] Run the three files. Commit.

### Task 3: A sign over his head

**Files:** Modify `people.ts`, `layer.ts`, `open.ts`, `render.ts:1762` and `:1880`. Test `people.test.ts`, `layer.test.ts`.

**Produces:** `Stage.news(who: Who, on: boolean): void`, passed through `World.news` to `people().news`. `people().sync(on, playing, time, yaw)` takes `sim.camYaw`.

**The sign:** made with `Inlay` (`src/game/art/inlay.ts`), like the mark over a return portal. A rounded speech bubble 0.72 by 0.5 with its tail pointing down, edge `0x1f3342`, paper `0xfff5cc`, three dots `0x197d76`. Its middle is 1.6 above his feet. It faces the camera and drifts 0.05 up and down on the scene's clock, so it holds still with reduced motion. It casts no shadow.

- [ ] Failing layer tests. News is on exactly when `nextTalk` gives `again: false` for somebody in this land and the game is in play. It goes off when his talk opens, comes back if he is left early, stays off once he has been heard, and comes back when a crest gives him something new. A pause, a crest card, the title and `interrupt()` all turn it off. Photos open only from a pause, and introductions and endings call `interrupt()`.
- [ ] Failing people tests. The sign shows only with news on and the story on. It is one mesh with `castShadow` false. It faces the given `yaw` whichever way he faces. The same time gives the same height. It is there when `warm` runs, so its shader is ready before he is drawn. Leaving the land disposes it.
- [ ] Implement. Call `news` for each person in this land, each tick.
- [ ] Run both files. Commit.

### Task 4: Turn the picture while he talks

**Files:** Create `talk-view.ts`, `talk-view.test.ts`. Modify `layer.ts`, `open.ts`, `render.ts:585` and `:2030`.

**Produces:**

```ts
type Composition = { turn: number; side: number; along: number; pull: number };
/** dx, dz: from Pip to the person. aperture: half the picture's width at a distance of one. */
function compose(yaw: number, pitch: number, reach: number, aperture: number, dx: number, dz: number, free: boolean): Composition;
class TalkView {
  face(at: readonly [number, number, number] | null): void;
  frame(sim: Sim, view: View, boxes: readonly Aabb[], dt: number): View;   // View is what ChaseView.frame returns
}
```

`Stage.face(at | null)` calls it through `World`: with the person's place each time a bubble opens, and with null when the talk closes.

`compose`, as tried. `smooth` is the one in `route-view.ts`:

```ts
const apart = 0.176; // about ten degrees on screen
const gap = Math.max(0.8, Math.hypot(dx, dz)), flat = reach * Math.cos(pitch);
const at = Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -(dx * Math.sin(yaw) + dz * Math.cos(yaw)));
// How far round he must be for the two not to touch.
const need = Math.min(1.05, Math.asin(Math.min(1, apart * flat / gap / Math.hypot(1, apart))) + Math.atan(apart));
// Dead ahead, put him on Pip's left, which turns the view toward the wall.
const turn = free || Math.abs(at) >= need ? 0 : (at > 0.12 ? need : -need) - at;
const narrow = 1 - smooth(0.23, 0.69, aperture), right = gap * Math.sin(at + turn), ahead = gap * Math.cos(at + turn);
const room = (Math.abs(right) / 2 + 0.62) / (0.9 * aperture) + Math.abs(ahead) / 2 * Math.cos(pitch);
return { turn, side: narrow * right / 2, along: Math.min(0, ahead) / 2, pull: narrow * Math.max(0, Math.min(9.5, room) - reach) };
```

**How it behaves:**

- When a bubble opens and Pip is standing still (0.9 units a second or less), work it out once and ease to it.
- When Pip moves off, or the talk ends, ease back to the game's own view. If he stops again within reach, the next bubble works it out again.
- The player's own camera moves add to the turn. After one, don't work it out again in that talk.
- Ease at 8 a second, or 6 with reduced motion, and turn no faster than 1.9 radians a second. The game's other views do the same. It takes about half a second.
- In Free camera, don't turn (`free`). The other views don't either.
- If something is in the way, try three quarters, half and a quarter of it, as `route-view.ts` does. Then leave the view alone.
- `sim.snapCam` goes straight back to the game's own view. A redraw with `dt` 0 changes nothing.

- [ ] Failing tests:
  - At 1280×800, 844×390, 390×844 and 360×640, for every 0.1 from 1 to 2.2 units and every 3 degrees, the two don't overlap when Pell is the further away, and neither is past the edge. `turn` is 0 when he was already clear.
  - With the real `Sim`, `ChaseView`, `CourseFraming` and `RouteView`, one second after a bubble opens at the five spots from the playtest: `pipInView` holds, he is clear of Pip, and `sim.snapshot()` is what it was.
  - It doesn't start while Pip is moving. Moving off lets go, and it is back within 0.7 seconds.
  - A drag during the talk moves the view by the drag alone, and the next bubble doesn't turn it again.
  - Free camera keeps its heading. `snapCam` and `dt` 0 do as described above.
- [ ] Implement. In `frameCamera`, run it on the result of `routeView`. Build it only when `reviewBuild` is set, like the other two.
- [ ] Run the file. Commit.

### Task 5: Check it briefly, then hand it over

- [ ] Side by side: `tsc`, ESLint on the changed files, `check:game`, `test:lib` and `freeze-diff.mjs`. Before this, 936 game tests passed and the freeze list had 8 lines.
- [ ] Replay the playtest's short sessions in a browser:

| Session | Should now say |
|---|---|
| First visit, no crests | The same words as today |
| Nearest crest first | The introduction, then the ledger |
| Two lines, leave, take the crest, come back | The introduction from the top, then the ledger |
| Top of the Rise only | The introduction, then the ledger |
| 11 crests, never met | "Look up at the wall…", as today |
| 16 crests, never met | "The ledger says seventeen parcels went out that night…" |

- [ ] The five approaches and the walk along the path, on 1280×800, 390×844, 320×568 and 844×390. Look at the pictures.
- [ ] Before draws the same picture as `90e30e8`, beside Pell and mid-talk. He appears with no new pause.
- [ ] Update the design: "What the player sees", "What they say", the Size line and "Calls made in this design".
- [ ] Tell the owner how to try it, then stop.

## For the owner to judge

- **Walking off mid-sentence.** The controls follow the game's own camera, so for about half a second Pip runs slightly to one side of where the picture is pointing.
- **The size of the sign,** on a real phone.

## What this doesn't fix

- The seventeenth parcel stays unexplained until Pell's later talks are built. Until then he repeats his last line after every big moment.
- Coming from the crates on an upright phone, the button covers his desk. His face is clear.
- `gran/start` can be lost the same way as Pell's introduction. Give it the same mark when Gran is built.
- The status card's Meadow Rise arrow follows the controls, not the picture, so it can point up to 50° off while he talks. It's right again as soon as Pip moves.
- Turning a phone upright in the middle of a talk can leave Pell out of the picture until Pip moves.

## Found in review, for the characters after Pell

- **A question over play.** At a return portal the game asks before it takes Pip home, without leaving play. The sign stays up behind that question, so turn it off while `sim.pendingConfirm` is set. Skykeep has no return portal.
- **Two people in one land.** Tried by hand, and each had their own sign. Add a test with the second character.
- **Burr's planned spot, on an upright phone.** The picture can still jump, by up to 28.5° in 24 of 768 positions tried. In about 20 of them Burr ends up behind a wall, because the view checks only that Pip can be seen. Look at this when choosing where Burr stands.
- **A line left out** still has its recording fetched. `layer.ts` could ask for `soon.lines` instead.
