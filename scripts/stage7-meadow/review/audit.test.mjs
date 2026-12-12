import { test } from "node:test";
import assert from "node:assert/strict";
import { panels } from "./audit.mjs";

function pair() {
  const a = { route: "timber", variant: "held", tick: 585, sha: "upper" };
  const b = { ...a, route: "miss", sha: "lower" };
  const sources = new Map([
    ["timber/585/held", { sha: "upper", motion: true }],
    ["miss/585/held", { sha: "lower", motion: true }],
  ]);
  const ledger = {
    media: { nb_frames: "60", duration: "1.000" },
    frames: [{ frames60: 60, tick: 585, panels: [a, b] }],
  };
  return { ledger, sources, a, b };
}
test("film evidence ties each treatment to its source at the same tick", () => {
  const { ledger, sources, a, b } = pair();
  assert.deepEqual(panels(ledger, sources), { frames: 60, cuts: 1, panels: 2 });
  b.sha = a.sha;
  assert.throws(() => panels(ledger, sources), /digest/);
  b.sha = "lower";
  b.tick = 586;
  sources.set("miss/586/held", { sha: "lower" });
  assert.throws(() => panels(ledger, sources), /comparison tick/);
});
test("missing branch, dropped sample and incorrect duration invalidate motion proof", () => {
  const { ledger, sources } = pair();
  ledger.frames[0].panels.pop();
  assert.throws(() => panels(ledger, sources), /Unpaired/);
  const intact = pair();
  intact.ledger.frames[0].frames60 = 61;
  assert.throws(() => panels(intact.ledger, intact.sources));
  intact.ledger.frames[0].frames60 = 60;
  intact.sources.set("miss/588/held", { sha: "next", motion: true });
  assert.throws(() => panels(intact.ledger, intact.sources), /Missing motion/);
});
