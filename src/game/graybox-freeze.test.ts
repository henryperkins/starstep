import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { freezeManifest, REST_PITCH } from "@/game/graybox-freeze";
import { courseFixture } from "@/game/m2-test-fixture";

const FREEZE = new URL("../../docs/verification/m2-graybox-freeze.json", import.meta.url);

// A failure here means graybox geometry, camera or a legal route changed. Do not
// edit the JSON to pass: reopen the affected row in m2-graybox-freeze.md, rerun its
// fixtures and human rows, then regenerate with `npm run freeze:graybox -- --write`.
test("the committed freeze matches the live graybox", () => {
  assert.deepEqual(freezeManifest(), JSON.parse(readFileSync(FREEZE, "utf8")));
});

test("rest pitch is the Sim's spawn pitch", (t) => {
  const f = courseFixture("keep");
  t.after(() => f.input.dispose());
  assert.equal(f.sim.camPitch, REST_PITCH);
  f.sim.load("meadow", false);
  assert.equal(f.sim.camPitch, REST_PITCH);
});

test("the freeze covers every course, crest and legal route", () => {
  const freeze = freezeManifest();
  assert.deepEqual(freeze.courses.map(({ id }) => id), ["keep", "meadow", "clouds", "ember"]);
  assert.equal(freeze.courses.flatMap(({ stars }) => stars).length, 11);
  assert.ok(freeze.courses.every(({ solids }) => solids.every((solid, index) => solid.index === index)));
  const names = freeze.legalReplays.map(({ name }) => name);
  for (const name of ["alphaRoute", "emberRoute", "m2Campaign", "m2LegacyCampaign"]) assert.ok(names.includes(name), name);
  assert.equal(freeze.legalReplays.find(({ name }) => name === "emberRoute")?.ticks, 5460);
});
