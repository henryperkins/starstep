import assert from "node:assert/strict";
import test from "node:test";
import { createRecoveryTapGuard } from "@/components/game/recovery-tap";

const portrait = { clientX: 280, clientY: 512, pointerType: "touch" };
const landscape = { clientX: 525, clientY: 275, pointerType: "touch" };

test("a delayed first paint after graphics recovery cannot turn a repeated tap into a discard", () => {
  for (const [tap, delay] of [[portrait, 559], [landscape, 682]] as const) {
    const guard = createRecoveryTapGuard();
    let painted!: (time: number) => void;
    guard.open();
    guard.remember(tap);
    guard.restore(7, 1000, ready => { painted = ready; });
    assert.equal(guard.press(7, "confirm", tap, 1000 + delay), true);
    assert.equal(guard.blockClick(7, "confirm", { detail: 1 }), true);
    painted(1800);
    assert.equal(guard.press(7, "confirm", tap, 2290), true);
    assert.equal(guard.press(7, "confirm", tap, 2791), false);
  }
});

test("a stale paint cannot end or prolong protection for a later recovery", () => {
  const guard = createRecoveryTapGuard();
  const paint: ((time: number) => void)[] = [];
  for (const time of [1000, 1500]) {
    guard.open();
    guard.remember(portrait);
    guard.restore(3, time, ready => paint.push(ready));
  }
  paint[0](1600);
  assert.equal(guard.press(3, "confirm", portrait, 2450), true);
  paint[1](2500);
  paint[0](3200);
  assert.equal(guard.press(3, "confirm", portrait, 3300), false);
});

test("a rapid contact on a restored Return button cannot activate its delayed click", () => {
  for (const tap of [portrait, landscape]) {
    const guard = createRecoveryTapGuard();
    guard.open();
    guard.remember(tap);
    guard.restore(7, 1000);
    assert.equal(guard.press(7, "confirm", tap, 900), true, "a queued touch can predate the new menu");
    assert.equal(guard.blockClick(7, "confirm", { detail: 0 }), false, "keyboard and controller clicks remain available");
    assert.equal(guard.blockClick(7, "confirm", { detail: 0, pointerType: "touch" }), true);
    assert.equal(guard.blockClick(7, "confirm", { detail: 1 }), true, "touch click can be a separate event");
    assert.equal(guard.press(7, "confirm", { ...tap, clientX: tap.clientX + 12 }, 1440), true);
    assert.equal(guard.press(7, "confirm", tap, 1700), true, "rapid repeat stays guarded");
    assert.equal(guard.press(7, "confirm", tap, 2201), false, "a new deliberate tap can proceed");
    assert.equal(guard.blockClick(7, "confirm", { detail: 1 }), false);
  }
});

test("only the same restored choice near a recovery press is guarded", () => {
  const guard = createRecoveryTapGuard();
  guard.open();
  guard.remember(portrait);
  guard.restore(3, 1000);
  assert.equal(guard.press(3, "confirm", portrait, 1010), true);
  assert.equal(guard.blockClick(4, "confirm", { detail: 1 }), false);
  assert.equal(guard.blockClick(3, "stay", { detail: 1 }), false);
  assert.equal(guard.press(3, "retry-save", portrait, 1010), false);
  assert.equal(guard.press(3, "stay", portrait, 1010), false);
  assert.equal(guard.press(3, "confirm", { ...portrait, pointerType: "mouse" }, 1010), false);
  assert.equal(guard.press(3, "confirm", { ...portrait, clientX: 120 }, 1010), false);
  assert.equal(guard.press(4, "confirm", portrait, 1010), false);
  guard.open();
  guard.restore(3, 1020);
  assert.equal(guard.press(3, "confirm", portrait, 1030), false, "no contact on this recovery screen");
  guard.open();
  guard.remember(portrait);
  guard.restore(undefined, 1040);
  assert.equal(guard.press(undefined, "resume", portrait, 1050), false);
  assert.equal(guard.press(5, "confirm", portrait, 1050), false);
});
