import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runtime, study, toolsBase, freezeHash } from "../stage7-arrival/checks.mjs";
import { shareInside } from "./footing.mjs";
import { checkChoice } from "./verify.mjs";

test("a trunk centered on the edge still overhangs a visually wider cap", () => {
  const box = { min: [-6, 0, -20.6], max: [6, 3.4, -12.6] };
  const base = [
    [-6.1, -19.1],
    [-5.9, -19.1],
    [-5.9, -18.9],
    [-6.1, -18.9],
  ];
  assert.equal(shareInside(base, box), 0.5);
  assert.ok(Math.abs(shareInside(base, box, 1.012) - 0.86) < 1e-12);
  assert.equal(
    shareInside(
      base.map(([x, z]) => [x - 1, z]),
      box,
    ),
    0,
  );
  assert.equal(shareInside(base.map(([x, z]) => [x + 1, z]).reverse(), box), 1);
  assert.throws(() => shareInside(base.slice(1, 3), box), /Degenerate/);
});
test("the December conditional acceptance refers to the standalone rest image, never a replay, HUD or older file", () => {
  const decision = JSON.parse(
    readFileSync(new URL("../../docs/preproduction/stage7/meadow-reference.json", import.meta.url)),
  );
  const reference = "ART-MR-V01-61adf95-rest-A-r2.png";
  const m = {
    schema: "starstep/meadow-reference/2",
    runtime,
    study,
    toolsBase,
    freezeHash,
    reference,
    outputs: { [reference]: "8717400bec81439d276dbbc67c23d234c9fcdea1b8cd7c255c249f357d87432a" },
    choices: {
      profile: "A",
      post: 0.58,
      ordinaryGold: "stamped",
      treesWestOfM05: "omit",
      M03: "in place",
      sky: "signed procedural",
      geometry: "signed",
    },
    runs: [
      {
        profile: { viewport: [1920, 1080] },
        frames: [{ tick: 0, variants: { A: { file: reference } } }],
      },
    ],
  };
  checkChoice(m, decision);
  assert.equal(decision.d8.status, "conditional");
  assert.equal(decision.d8.effectiveDate, null);
  assert.equal(decision.material.selectedProfile, null);
  assert.equal(decision.batch.authorized, false);
  assert.equal(decision.batch.assignees, null);
  for (const edit of [
    (x) => (x.reference = x.reference.replace("-r2", "")),
    (x) => (x.outputs[reference] = "0".repeat(64)),
    (x) => (x.runs[0].frames[0].tick = 305),
    (x) => (x.runs[0].frames[0].variants.A.file = reference.replace(".png", "-HUD.png")),
    (x) => (x.choices.sky = "painted"),
    (x) => (x.choices.post = 0.96),
    (x) => (x.runtime = study),
  ]) {
    const copy = structuredClone(m);
    edit(copy);
    assert.throws(() => checkChoice(copy, decision));
  }
});
