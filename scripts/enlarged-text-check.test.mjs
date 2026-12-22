import assert from "node:assert/strict";
import test from "node:test";
import { faults } from "./enlarged-text-check.mjs";
import { contrastWith } from "./enlarged-text/cards.mjs";

const button = { action: "continue", shown: 100, width: 200, height: 48 };
const good = { crowded: null, title: true, lost: [], spilled: [], overlaps: [], pinned: true, buttons: [button],
  focused: { action: "continue", shown: 100 } };
const rules = ["normal", "held", "reach", "opened", "focus"];

test("a card with everything in place has no faults", () => {
  for (const rule of rules) assert.deepEqual(faults(good, rule), []);
});

test("normal text must leave the card in its usual arrangement", () => {
  assert.match(faults({ ...good, crowded: "words" }, "normal").join(), /compact at normal text/);
  assert.deepEqual(faults({ ...good, crowded: "words" }, "held"), []);
});

test("enlarged text keeps the title and the pinned buttons on screen", () => {
  const below = { ...good, buttons: [{ ...button, shown: 60 }] };
  assert.match(faults(below, "held").join(), /continue is 60% on screen/);
  assert.deepEqual(faults({ ...below, pinned: false }, "held"), [], "journal buttons may scroll");
  assert.deepEqual(faults(below, "reach"), [], "at 200% it only has to be reachable");
  assert.match(faults({ ...good, title: false }, "held").join(), /opens past its title/);
});

test("a card that was just opened, closed or turned shows the button that has the focus", () => {
  const hidden = { ...good, pinned: false, focused: { action: "journal-crown", shown: 37 } };
  for (const rule of ["opened", "focus"]) {
    assert.match(faults(hidden, rule).join(), /journal-crown has the focus but is 37% on screen/);
    assert.match(faults({ ...good, focused: null }, rule).join(), /no button has the focus/);
  }
  assert.deepEqual(faults(hidden, "held"), [], "a reader may scroll away from it");
  assert.deepEqual(faults({ ...good, title: false, lost: ["Paused"] }, "focus"), [], "the menu underneath is not this check's subject");
});

test("words that are lost, outside their button or on top of each other are faults at every size", () => {
  for (const rule of rules.filter((name) => name !== "focus")) {
    assert.match(faults({ ...good, lost: ["Try next"] }, rule).join(), /lost: Try next/);
    assert.match(faults({ ...good, spilled: ["Meadow"] }, rule).join(), /outside its button: Meadow/);
    assert.match(faults({ ...good, overlaps: ["a x b"] }, rule).join(), /overlap: a x b/);
  }
});

test("larger text never moves the reward card further over Pip", () => {
  for (const rule of ["held", "reach"]) {
    assert.match(faults({ ...good, overPip: 39 }, rule).join(), /39 px further over Pip than at normal text/);
    assert.deepEqual(faults({ ...good, overPip: 1 }, rule), [], "one pixel is rounding");
  }
});

test("buttons stay big enough to tap", () => {
  assert.match(faults({ ...good, buttons: [{ ...button, height: 40 }] }, "held").join(), /continue is 200x40/);
});

test("a card must have its actions and fit horizontally, including at the largest text size", () => {
  for (const rule of ["normal", "held", "reach", "opened"]) {
    assert.match(faults({ ...good, buttons: [] }, rule).join(), /no buttons on the card/);
    assert.match(faults({ ...good, horizontal: 37 }, rule).join(), /overflows horizontally by 37 px/);
    assert.deepEqual(faults({ ...good, horizontal: 1 }, rule), []);
  }
});

test("words are compared with everything behind them, not only with the middle", () => {
  const white = [255, 255, 255, 255], black = [0, 0, 0, 255];
  // Two thirds of this row are as white as the words. Against its middle alone they would read 21.
  assert.equal(contrastWith([255, 255, 255], [...white, ...black, ...white]).toFixed(2), "1.47");
  assert.equal(contrastWith([255, 255, 255], [...black, ...black, ...black]).toFixed(2), "21.00");
});
