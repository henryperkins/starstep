import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { buildIntegratedContext } from "@/game/content/review-context";
import { letters, parcelSlips } from "@/game/content/story-words";
import { courseFixture } from "@/game/m2-test-fixture";
import { fromLastVisit, letterTaps, nextPost, noPost, openLetter, parcel } from "./letter.ts";

const context = buildIntegratedContext(), summit = "meadow-summit", letter = letters[summit];

/** Pip takes a crest in Meadow Rise. `post` follows the game the way the screen does. */
function take(t: TestContext, id: string) {
  const { sim, input, tick } = courseFixture("meadow", undefined, context);
  t.after(() => input.dispose());
  tick();
  let post = nextPost(noPost, sim);
  assert.equal(post, noPost, "nothing has been found yet");
  const { x, y, z } = sim.stars.find(star => star.id === id)!;
  Object.assign(sim.player.pos, { x, y, z });
  tick();
  assert.equal(sim.mode, "crest");
  const follow = () => post = nextPost(post, sim);
  follow();
  return { sim, tick, follow, read: () => { post = { ...post, read: true }; },
    letter: (pressed = false, on = true) => openLetter(on, post, sim.mode, pressed) };
}

test("a parcel brings its note or its letter, and nothing in the Before view", () => {
  assert.deepEqual(parcel(true, "keep-roof"), { note: parcelSlips["keep-roof"], letter: undefined });
  assert.deepEqual(parcel(true, summit), { note: undefined, letter });
  for (const nothing of [parcel(false, "keep-roof"), parcel(false, summit), parcel(true, "crown-finale"), parcel(true, null)]) {
    assert.equal(nothing.note ?? nothing.letter, undefined);
  }
});

test("the letter opens once a button on the crest card is pressed, and only once", t => {
  const { sim, tick, follow, read, letter: open } = take(t, summit);
  assert.equal(open(), undefined, "the card comes first");
  assert.equal(open(true), letter);
  assert.equal(open(true, false), undefined, "Before has no letter");
  const kept = follow();
  tick([], 3);
  assert.equal(follow(), kept, "the same card is the same letter");
  read();
  // Going home with run progress asks first. Staying returns to the card, and the letter has been read.
  sim.reds = 3;
  assert.ok(sim.returnFromCrest());
  assert.ok(sim.pendingConfirm);
  follow();
  assert.ok(sim.cancelConfirm());
  follow();
  assert.equal(sim.mode, "crest");
  assert.equal(open(true), undefined);
  assert.ok(sim.continueFromCrest());
  assert.equal(follow(), noPost);
  sim.pause();
  follow();
  assert.equal(open(), undefined, "nor does it come back in Pause");
});

test("if the card closes any other way, the letter opens in Pause", t => {
  const { sim, follow, read, letter: open } = take(t, summit);
  sim.pause();
  follow();
  assert.equal(sim.mode, "pause");
  assert.equal(open(), letter);
  read();
  assert.equal(open(), undefined);
  sim.resume();
  assert.equal(follow(), noPost);
});

test("a crest with a note has no letter to open", t => {
  const { sim, follow, letter: open } = take(t, "meadow-secret");
  assert.equal(open(true), undefined);
  sim.pause();
  follow();
  assert.equal(open(), undefined);
});

test("a letter nobody has read opens with Start on the next visit, and only then", () => {
  const title = { mode: "title", crestId: null } as const, post = fromLastVisit([summit], ["keep-roof", summit]);
  assert.equal(openLetter(true, post, "title", false), undefined, "the title comes first");
  assert.equal(openLetter(true, post, "title", true), letter);
  assert.equal(openLetter(false, post, "title", true), undefined, "Before has no letter");
  assert.equal(nextPost(post, title), post, "it stays open");
  assert.equal(openLetter(true, { ...post, read: true }, "title", true), undefined);
  assert.equal(nextPost(post, { ...title, mode: "play" }), noPost);
});

test("nothing opens with Start if the crest wasn't saved, or if the letter was read or never kept", () => {
  assert.equal(fromLastVisit([summit], ["keep-roof"]), noPost);
  assert.equal(fromLastVisit([], ["keep-roof", summit]), noPost);
  assert.equal(fromLastVisit(["keep-roof", "nothing"], ["keep-roof", "nothing"]), noPost, "they have no letter");
  assert.equal(fromLastVisit(["keep-roof", summit], ["keep-roof", summit]).crest, summit);
});

test("somebody still tapping jump can't close the letter, however long they go on, and their first press after a pause does", () => {
  for (const every of [100, 160, 260, 390]) {
    const opened = 5000, counts = letterTaps(opened);
    let now = opened;
    for (; now < opened + 4000; now += every) assert.equal(counts(now), false, `tapping every ${every}, after ${now - opened}`);
    assert.equal(counts(now - every + 400), true, `after tapping every ${every}`);
  }
});

test("a press in the letter's first second is a leftover from the crest, and anybody who has read it needs only one", () => {
  const early = letterTaps(0);
  assert.equal(early(700), false, "a second jump, 0.7 seconds after the first");
  assert.equal(early(1400), true);
  assert.equal(letterTaps(0)(1000), true);
});
