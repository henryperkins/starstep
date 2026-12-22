import assert from "node:assert/strict";
import test from "node:test";
import { faults } from "./enlarged-text-check.mjs";

const button = { action: "continue", shown: 100, width: 200, height: 48 };
const good = { crowded: null, title: true, lost: [], spilled: [], overlaps: [], pinned: true, buttons: [button] };
const rules = ["normal", "held", "reach"];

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

test("words that are lost, outside their button or on top of each other are faults at every size", () => {
  for (const rule of rules) {
    assert.match(faults({ ...good, lost: ["Try next"] }, rule).join(), /lost: Try next/);
    assert.match(faults({ ...good, spilled: ["Meadow"] }, rule).join(), /outside its button: Meadow/);
    assert.match(faults({ ...good, overlaps: ["a x b"] }, rule).join(), /overlap: a x b/);
  }
});

test("buttons stay big enough to tap", () => {
  assert.match(faults({ ...good, buttons: [{ ...button, height: 40 }] }, "held").join(), /continue is 200x40/);
});
