# Story Opening Implementation Plan, Part 1: Pell

> **Historical record only.** Results and decisions apply to the named revision. Retired programs and commands are archived in Git. Use [current integrated checks](../../../scripts/README.md) for all development and testing.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Postmaster Pell stands at his desk in Skykeep and talks out loud, on keyboard, controller and touch, and remembers what he has said.

**Architecture:** A layer in `src/game/story/` reads `Sim` after each fixed step and writes one small store, `useStory`. The HUD draws from that store where it already draws gate prompts. `World` stands Pell up beside the other illustrated finishes, and `audio.ts` gives a voice its place under Effects. The layer never writes to `Sim`, the save or the level.

**Tech Stack:** TypeScript, React 19, zustand, three.js r187, Web Audio, `node --test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-story-opening-design.md`

**Stop after this part.** The owner plays Pell first. Quince, Handsel, Gran Russet, Burr, the title line, the parcel notes and the letter get their own part once they have.

## Global Constraints

- Nothing pauses while somebody talks. Walking away ends it. People aren't solid. The words don't change.
- Don't edit `sim.ts`, `input.ts`, `save-v2.ts`, `save-events.ts`, the levels, the campaign, the camera, or any list in `review-context.ts`. `freeze-diff.mjs` must keep listing the same 8 lines as untouched `main` at `f0860cd`: `sim.ts` 3295 and 3296, `save-events.ts` 3330 and 3331, `ring.ts` 3385 and 3386, `crown.ts` 3395 and 3396.
- Everything is behind `story` in `src/game/production.ts`. Before is today's game with only the story missing.
- The M2 and Ember builds keep the same files: 62 and 71.
- The story's memory is its own key, `starstep-story-v1`. Leave `RAW_RECORD_KEYS` alone.
- No asset URL in a module that a test imports. No new dependency.
- One test file: `node --experimental-strip-types --import ./scripts/game-test-register.mjs --test <file>`.
- Commit on `story-opening` only. Never push, open a pull request or deploy.

## Where this differs from the design

These change items in "Calls made in this design", which is open to correction.

- **On touch, the words go at the top of the screen.** Only the button stays in the strip. On an upright phone the strip has 58 to 95 px between Pip's boots and the stick, and a full line needs about 95. The words sit between the status cards and Pip's cap, clear of the unsaved-crest card. The button never moves, so one thumb can go from "Talk to Pell" to "Done".
- **On a computer the bubble uses the strip,** as designed.
- **Jumping on the spot doesn't end a conversation.** Distance is measured along the ground.
- **A damaged record is replaced** the next time somebody is heard. Otherwise Pell would forget Pip on every visit.
- **Shadows stay on the usual side,** where the kit's preview used both. The title has linked the shaders for that side only. Using both sides, and joint numbers in bytes, stopped play for 50 to 70 ms as Pell appeared.

## Files

| File | Holds |
|---|---|
| `src/game/story/script.ts` | Pell's words, his name and where he stands |
| `src/game/story/talk-rule.ts` | Who says what next, from the kit's `talk-rule.mjs` |
| `src/game/story/record.ts` | What has been heard |
| `src/game/story/layer.ts` | Offer, bubbles, interruptions, and `useStory` |
| `src/game/story/voice.ts` | One recorded line at a time |
| `src/game/story/people.ts` | Pell and his desk in the scene |
| `src/game/story/files.ts`, `shelf.ts` | Asset URLs, and the guarded import that keeps them out of other builds |
| `src/game/story/open.ts` | Joins the layer to `World` and the sound |
| `src/game/story/models/`, `voices/pell/` | Two models and ten recordings, copied from the kit |
| `src/game/story/clearing.ts` | Where words fit at the top of a touch screen |
| `src/components/game/speech-bubble.tsx`, `.css` | The bubble and its screen-reader line |

## Review Focus

1. A press while something else owns the button: a gate prompt, a pause, a crest card. Only that thing acts. (Task 3)
2. A model or recording that arrives late, after Pip has left, or never. Nobody half-appears, and the words still work. (Tasks 4, 5)
3. Sound that is off, blocked or cut mid-line, then back. No old line resumes, and the music returns to its level. (Task 4)
4. A record that is missing, damaged, blocked, or shared by two tabs. (Task 2)
5. A small phone with the unsaved-crest card showing, or with larger text. Every word can be read. (Task 7)

---

### Task 1: The switch

**Files:** Modify `src/game/production.ts`. Test `src/game/production.test.ts`.

**Produces:** `worldArt.story`, so `produced("story")` and `useTreatment("story")`.

- [x] Failing test "The story leaves the finished world alone, so Before is that same world with nobody in it": with `?p5=story`, After selects every key and Before selects every key but `story`; `?p5=village` leaves `story` out of both views; `?p5=breeze&view=before` still has `story`. Leave `story` out of the kingdom series' list, as `breeze` and `living` are.
- [x] Run it. Expect a failure on `after.focus`.
- [x] Add the entry after `living`, and `story` to the condition in `selected()`. Run the file. Commit.

### Task 2: Words, rule and memory

**Files:** Create `script.ts`, `talk-rule.ts`, `record.ts`, `voices/pell/*.mp3`. Test `talk-rule.test.ts`, `record.test.ts`.

**Produces:**

```ts
type Who = "pell";
type Line = { text: string; audio: string };           // audio: "pell/start-1.mp3"
type Moment = "start" | "first-crest" | "summit";
type Talk = { id: string; who: Who; land: CourseId; when: Moment; until?: string; lines: readonly Line[]; again: Line };
const NAMES: Record<Who, { full: string; short: string }>;
const PLACES: readonly { who: Who; land: CourseId; at: readonly [number, number, number]; toward: readonly [number, number] }[];
const TALKS: readonly Talk[];
function nextTalk(talks, who, land, crests: ReadonlySet<string>, heard: ReadonlySet<string>): { talk: Talk; again: boolean } | null;
const STORY_KEY = "starstep-story-v1";
function openRecord(storage?: StorageAccess): { heard: ReadonlySet<string>; hear(id: string): void };
```

- [x] Copy the ten recordings. Generate `script.ts` from `script.json` with a script, never by hand.
- [x] Failing rule tests: a new game gives `pell/start`, then its `again`. One crest gives `pell/first-crest` whether or not `pell/start` was heard, then its `again`. Fifteen crests and nothing heard gives `pell/first-crest`. With made-up talks: two for one moment come in order, `until` removes a talk, the Vault counts as the summit, and nobody in this land gives `null`. Every line has its recording on disk and is at most 90 characters.
- [x] Failing record tests: missing, `{`, `null`, `[]`, `{"v":2,"heard":["x"]}` and `{"v":1,"heard":"x"}` all start empty. Storage that is absent, throws on read or throws on write never throws out, and the page still remembers. What is written is `{"v":1,"heard":[...]}`. A damaged record is replaced. Two open records keep both ids.
- [x] Implement. Run both files. Commit.

### Task 3: The conversation

**Files:** Create `layer.ts`. Test `layer.test.ts`, with the real `Sim` on the integrated campaign.

**Consumes:** Task 2. **Produces:**

```ts
type Stage = {
  standing(who: Who): boolean;                 // false while loading, after a failure, and in Before
  prepare(clips: readonly string[]): void;
  say(clip: string): void;
  hush(): void;
};
const useStory: StoreApi<{ button: string | null; line: { id: string; name: string; text: string } | null }>;
function createStory(stage: Stage, record?: ReturnType<typeof openRecord>): { tick(sim: Sim, pressed: boolean): void; interrupt(): void };
```

- [x] Failing tests:
  - At 2.1 units, on the ground, the button is "Talk to Pell". At 2.3 it is empty. In the air it is empty. With nobody standing it is empty.
  - Five presses show the five lines in order, with "Next" four times and then "Done". Each says its own recording. `pell/start` is heard on the fifth, not before. The sixth press closes it, hushes, and offers again at once without opening.
  - Leaving at line 3 hushes, and coming back starts at line 1. At 2.9 it goes on, and at 3.1 it ends. A jump on the spot goes on.
  - Each of these closes it and hushes once: pause, crest, a pending confirmation, a gate prompt, `hurt`, a new `effectEpoch`, another land, a person who stops standing, `interrupt()`. The press of that same tick does nothing.
  - Clips are asked for once within 8 units: the lines and the `again` line.
  - The same 600 ticks of walking up, talking, jumping and leaving give equal `snapshot()` and `replayState()` on every tick with and without the layer.
- [x] Implement. Offer within 2.2, close past 3, prepare within 8, and ignore anybody more than 1.5 above or below Pip's feet when Pip is on the ground. Set the store only when something changed.
- [x] Run the file. Commit.

### Task 4: The voice

**Files:** Create `voice.ts`. Modify `src/game/audio.ts`. Test `voice.test.ts`.

**Produces:** `createVoice(context, output, talking: (on: boolean) => void): { say(clip: Promise<ArrayBuffer>): Promise<void>; stop(): void }`, `createClips(load: (name: string) => Promise<ArrayBuffer>): (name: string) => Promise<ArrayBuffer>`, and from `audio.ts` `speak(clip: Promise<ArrayBuffer>): void` and `hush(): void`.

- [x] Failing tests: a new line stops the last one. A line stopped while loading never starts. A failed clip starts nothing and is fetched again next time. The same clip can be said twice. `talking` turns on when sound starts and off once, at the end or at a stop. Through `audio.ts`: the voice runs into Effects. Nothing starts while muted, at zero Effects, or in the background. Hiding the page stops it. The music target is 0.5 of its level while somebody talks, 0.24 for a crest card, and back to 1 after.
- [x] Implement. `connect()` may only call `createGain`, which is all the present stand-in devices have. Stop the voice first in `detach()`. Dip over 0.12 s and return over 0.4 s.
- [x] Run it with `audio.test.ts` and `crest-sound.test.ts`. Commit.

### Task 5: Pell in the courtyard

**Files:** Create `people.ts`, `files.ts`, `shelf.ts`, `models/pell.glb`, `models/pell-desk.glb`. Modify `src/game/render.ts`. Test `people.test.ts`, with the real models, and `shelf.test.ts`, which builds the story's files for each entry.

**Consumes:** `PLACES`. **Produces:** `people(root: T.Group, land: CourseId, ramp: T.Texture, warm: (person: T.Object3D) => Promise<unknown>, read?: (file: string, signal: AbortSignal) => Promise<ArrayBuffer>)`, which gives `{ standing(who): boolean; sync(on: boolean, playing: boolean, time: number): void; dispose(): void } | undefined`; and `World.standing(who: Who): boolean`.

- [x] Failing tests: nothing is read until `on` and `playing`. Pell stands at (−10.6, 0, 1.6) facing (−4, 12), with the desk at offset (0.40, 0.62), turned −0.38, and `PipPrint` hidden. The same `time` gives the same joints, and 0 is the first frame. Turning `on` off hides him and he isn't standing. A failed read of either file leaves nobody. Leaving mid-load adds nothing. `dispose()` releases every geometry, material, texture and skeleton. A land with nobody gives `undefined`.
- [x] Implement with the material and rim from `npc-preview.ts`, but the usual shadow side. `warm` compiles him before he is added. Store his joint numbers as floats. Cull him by the bound his file gives, which holds every movement.
- [x] In `render.ts`: make it beside `accents(...)`, call `sync(produced("story"), sim.mode !== "title", time)` in `pose()`, and dispose it in `disposeLevel()` before the tree.
- [x] Run the file and `npm run typecheck`. Commit.

### Task 6: Into the game

**Files:** Create `open.ts`. Modify `src/game/game.ts`.

**Consumes:** Tasks 3 to 5. **Produces:** `openStory(world: Pick<World, "standing">): ReturnType<typeof createStory>`.

- [x] Make it only when `reviewBuild`. Call `tick(this.sim, sample().interactPressed)` straight after `sim.step`, before `cancelContext()` and `clearEdges()`. Call `interrupt()` when the page hides, when graphics are lost, and on dispose.
- [x] Build M2 and Ember. Expect 62 and 71 files, and none from the story.
- [x] Run `npm run check:game`. Commit.

### Task 7: The bubble and its button

**Files:** Create `speech-bubble.tsx`, `speech-bubble.css`, `src/game/story/clearing.ts`. Modify `src/components/game-overlay.tsx`, `src/components/game/touch-layer.tsx`.

**Consumes:** `useStory`. **Produces:** `<SpeechBubble line button device touch still />`, `<SpeechAnnouncer line />`, and `clearings(space: Box, all: readonly Box[]): Box[]`, tested in `clearing.test.ts`.

- [x] While there is a line, the bubble replaces `CueLane`. With only a button, both controls get the HUD with `prompt` set to it, so it looks like a gate's. A gate's own prompt always wins.
- [x] The touch button's accessible name is its words, not "Enter". The visible words are hidden from screen readers, which hear them from a status region that is always present.
- [x] Browser check at 390×844, 360×640, 320×568, 844×390, 667×375, 640×360 and 1280×800, for every one of Pell's lines: all words visible, nothing over Pip, the stick, the buttons, the status cards or the unsaved-crest card, and the button in the same place from "Talk to Pell" to "Done".
- [x] The same at 12, 20, 24 and 32 px text: every word on screen and the button in reach. The same below a notch, upright and sideways, and with text the phone enlarges itself.
- [x] Known limit: with very large text on a small phone, or on an upright screen 555 px tall or less, no clear place is left above Pip. The words then cover the hearts and the score, but never Pause, Pip or a control.
- [x] Commit.

### Task 8: Check it, then stop

- [x] Play in a real browser with keyboard, controller and touch: both conversations, walking away, pausing and going through a gate mid-line, hurt, a hidden tab, lost graphics, sound off, a missing model, a missing recording, reload.
- [x] A late save with 15 crests that has met nobody goes straight to the ledger and line seventeen.
- [x] Before against `f0860cd` in the same poses, pixel for pixel. Four round trips to Meadow Rise leave geometries, textures and programs unchanged. Firefox and WebKit open with a clean console.
- [x] `check:game`, `test:lib`, `test:scripts`, `course:check` for both campaigns, `asset:check`, `freeze:graybox`, `freeze-diff.mjs` and `check:text`, against the lists taken before the work.
- [x] A review by fresh reviewers. Fix what is real.
- The owner plays Pell on a computer and a phone. Nothing else starts before that.

**Results on 2026-12-23, at `c4ddf41`:**

- 936 game tests, 59 library tests, both `course:check` runs and `freeze:graybox` pass. `check:text` has no faults in 956 checks.
- `test:scripts` fails the same 20 tests as before, `asset:check` prints the same faults, and `freeze-diff.mjs` lists the same 8 lines.
- M2 has 62 files and Ember 71, none from the story. The ordinary game's pictures match `f0860cd` exactly.
- Before matches `f0860cd` in all five lands on Balanced, and in four on Performance. Skykeep comes out in one of two versions from load to load, depending on when its finer textures finish painting. `f0860cd` draws both too. On Performance and Balanced they differ by one step of 255 in at most 28 of 100,000 pixels. On High both versions turn up in the same proportion, but the difference wasn't measured.
- Pell adds 6 draw calls and 12,370 triangles, 9 to 11% more triangles. His first frame is on time in Chromium. Firefox pauses for about 0.12 s, because it links shaders on the main thread.
- Just after Start, `f0860cd` has two pauses of its own, about 0.3 s each on the test computer. They aren't his.
- Not tested: a real phone, a physical controller, and sound in Firefox or WebKit.

## For the parts after this one

- **Handsel's head shake** goes in `perform` in `src/game/art/courier.ts`, which poses the finished Pip. The line the design names, `pip-motion.ts:107`, only poses the earlier study of Pip.
- **No project test notices if the story is unplugged** from `game.ts`, `render.ts` or the overlay. Only a browser can. Add a script that walks up to somebody and talks, along with `docs/verification/m3-story-opening.md`.
- `script.test.ts` holds a fingerprint of each talk's words and recordings. Add one for each new talk, taken from the kit. That test and three in `people.test.ts` name Pell alone.
- **Gran and Handsel both stand within 8 units of where Pip arrives in Meadow Rise,** and `layer.ts` gets only the first person's recordings ready. Get everybody's within reach, or Handsel's first line can be late on a slow connection.
- **Nothing tells the scene that somebody has gone.** Once `until` removes Handsel's talks, `people.ts` has to hide him too, or he stands there and doesn't answer.
