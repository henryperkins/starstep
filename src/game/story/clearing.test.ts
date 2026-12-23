import assert from "node:assert/strict";
import { test } from "node:test";
import { clearings, type Box } from "./clearing.ts";

const box = (left: number, top: number, right: number, bottom: number): Box => ({ left, top, right, bottom });
const height = ({ top, bottom }: Box) => bottom - top;
const width = ({ left, right }: Box) => right - left;

// The status cards as measured on each screen: place, score, Pause, and the unsaved-crest card in Skykeep.
const keep = {
  "390x844": [box(10, 12, 98, 102), box(238, 12, 326, 39), box(334, 12, 378, 56), box(263, 283, 380, 407)],
  "360x640": [box(10, 12, 100, 102), box(208, 12, 296, 39), box(304, 12, 348, 56), box(242, 214, 350, 353)],
  "320x568": [box(10, 12, 94, 102), box(168, 12, 256, 39), box(264, 12, 308, 56), box(214, 190, 310, 344)],
  "844x390": [box(12, 12, 142, 101), box(672, 12, 780, 48), box(788, 12, 832, 56), box(558, 127, 832, 181)],
  "667x375": [box(12, 12, 142, 101), box(495, 12, 603, 48), box(611, 12, 655, 56), box(381, 122, 655, 176)],
  "640x360": [box(12, 12, 142, 101), box(468, 12, 576, 48), box(584, 12, 628, 56), box(362, 117, 628, 171)],
};
const meadow = {
  "390x844": [box(12, 12, 152, 82), box(224, 12, 326, 48), box(334, 12, 378, 56)],
  "320x568": [box(12, 12, 146, 102), box(154, 12, 256, 48), box(264, 12, 308, 56)],
  "640x360": [box(12, 12, 142, 75), box(401, 12, 576, 48), box(584, 12, 628, 56)],
};
/** The top of the screen, 12 pixels in, as far down as Pip's cap. */
const space = (name: string) => { const [w, h] = name.split("x").map(Number); return box(12, 12, w - 12, h * 0.385); };
/** A phone with a notch, held upright as an installed app, with the unsaved-crest card. */
const notched = { space: box(12, 59, 381, 328), cards: [box(10, 59, 99, 149), box(214, 59, 329, 102), box(337, 59, 381, 103), box(265, 285, 383, 409)] };

test("held sideways, the words go between the status cards", () => {
  const [between] = clearings(space("640x360"), keep["640x360"].slice(0, 3));
  assert.deepEqual([between.left, between.top, between.right], [150, 12, 460]);
  assert.ok(height(between) > 120);
});

test("held upright, they go under the cards with the whole width", () => {
  const [, under] = clearings(space("390x844"), keep["390x844"].slice(0, 3));
  assert.deepEqual([under.left, under.top, under.right], [10, 110, 378]);
  assert.ok(height(under) > 200);
});

test("the unsaved-crest card keeps its place, and the words can go above it or beside it", () => {
  const [, above, , beside] = clearings(space("320x568"), keep["320x568"]);
  assert.deepEqual([above.right, above.bottom], [308, 182]);
  assert.deepEqual([beside.left, beside.right], [10, 206]);
  assert.ok(height(beside) > 100);
});

test("the comparison switch hangs just under Pause, and the words go under that too", () => {
  const [, , lower] = clearings(space("390x844"), [...meadow["390x844"], box(321, 64, 378, 108)]);
  assert.deepEqual([lower.left, lower.top, lower.right], [12, 116, 378]);
});

test("below a notch the cards sit lower, and the words still go under them", () => {
  const [between, under] = clearings(notched.space, notched.cards);
  assert.ok(between.top >= 59, "nothing goes behind the notch");
  assert.deepEqual(under, box(10, 157, 381, 277));
});

test("no clearing touches a card or reaches Pip's cap or a notch, on any screen in either land", () => {
  const screens = [keep, meadow].flatMap(cards => Object.entries(cards).map(([name, all]) => ({ name, space: space(name), all })));
  for (const { name, space, all } of [...screens, { name: "notched", space: notched.space, all: notched.cards }]) {
    for (const shown of [all, all.slice(0, 3)]) {
      const real = clearings(space, shown).filter(place => width(place) > 0 && height(place) > 0);
      assert.ok(real.some(place => width(place) >= 190 && height(place) >= 70), name);
      for (const place of real) {
        assert.ok(place.top >= space.top && place.bottom <= space.bottom, name);
        for (const card of shown) {
          assert.ok(place.right <= card.left || place.left >= card.right || place.bottom <= card.top || place.top >= card.bottom, name);
        }
      }
    }
  }
});

test("with only Pause and the button to miss, the words can cover the other cards but not reach a notch", () => {
  const [over] = clearings(space("320x454"), [box(264, 12, 308, 56), box(76, 120, 244, 166)]);
  assert.deepEqual(over, box(12, 12, 256, 112));
  const [sideways] = clearings(box(59, 12, 793, 151), [box(705, 24, 793, 112), box(286, 314, 622, 364)]);
  assert.deepEqual(sideways, box(59, 12, 697, 151));
});

test("with no cards on screen there is still somewhere to go", () => {
  const places = clearings(box(0, 0, 400, 300), []);
  assert.ok(places.every(place => width(place) > 300 && height(place) > 200));
});
