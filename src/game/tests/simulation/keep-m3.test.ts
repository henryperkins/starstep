import assert from "node:assert/strict";
import test from "node:test";
import { m3Campaign } from "@/game/content/campaign";
import { buildM3Keep } from "@/game/content/keep-m3";
import { buildReviewContext } from "@/game/content/review-context";
import { buildJournal } from "@/game/journal";
import { LEVELS, type Level } from "@/game/levels";
import { courseFixture, v2Record } from "@/game/m2-test-fixture";
import { useHud } from "@/game/store";

const counts = (level: Level) => [
  level.solids.length, level.stars.length, level.coins.length,
  level.props.filter(p => p.k === "marker").length, level.cues?.length,
  level.doors.length, level.props.filter(p => p.k === "tree" || p.k === "bush").length,
];

test("G4 fits K02 without changing the signed lawn, its anchors or practice walls", () => {
  const original = structuredClone(LEVELS.keep);
  const keep = buildM3Keep(LEVELS.keep, m3Campaign);
  assert.deepEqual(LEVELS.keep, original);
  assert.notEqual(keep.solids[0], LEVELS.keep.solids[0]);
  assert.deepEqual(counts(original), [15, 3, 7, 5, 3, 3, 7]);
  assert.deepEqual(counts(keep), [17, 3, 7, 6, 3, 4, 7]);
  assert.deepEqual(keep.solids.slice(0, 15), original.solids);
  assert.deepEqual(keep.solids[16].climb, ["+z"]);
  assert.deepEqual(keep.stars, original.stars);
  assert.deepEqual(keep.coins, original.coins);
  assert.deepEqual(keep.cues, original.cues);
  assert.deepEqual(keep.props.slice(0, original.props.length), original.props);
  assert.deepEqual(keep.doors.slice(0, 3), original.doors.map((d, i) => ({ ...d, need: [0, 3, 6][i] })));
  const g4 = keep.doors[3];
  assert.deepEqual(g4, { course: "crown", x: 16.2, y: 1, z: -5.4, need: 12, label: "Crown of Skykeep" });
  assert.equal(g4.z, keep.solids[2].max[2]);
  const extra = keep.props.slice(original.props.length);
  assert.equal(extra.length, 2);
  const [arch, marker] = extra;
  assert.ok(arch.k === "arch" && arch.x === g4.x && arch.y === 0 && arch.z === g4.z);
  assert.ok(marker.k === "marker" && marker.kind === "crown" && marker.x === g4.x && marker.y === 0.015 && marker.z === -4.2);
  for (const d of keep.doors.slice(0, 3)) assert.ok(Math.hypot(g4.x - d.x, g4.z - d.z) > 3.7);
  // Walkable approach and the front interaction semicircle, including Pip's half-width.
  for (const { min, max } of keep.solids.slice(1)) {
    assert.ok(min[0] > g4.x + 0.32 || max[0] < g4.x - 0.32 || max[2] <= g4.z || min[2] > 8);
    assert.ok(max[2] <= g4.z || Math.hypot(Math.max(min[0] - g4.x, 0, g4.x - max[0]),
      Math.max(min[2] - g4.z, 0, g4.z - max[2])) > 1.85 + 0.32);
  }
});

test("the G4 inlay and arch are absent when the stage omits Crown", () => {
  for (const stage of ["ring", "ember"] as const) {
    const keep = buildReviewContext(stage, "illustrated").levels.keep!;
    assert.ok(!keep.doors.some(d => d.course === "crown"));
    assert.ok(!keep.props.some(p => p.k === "marker" && p.kind === "crown" || p.k === "arch" && p.x === 16.2));
  }
});

test("a physical G4 approach refuses 11, and 12 missing each route, even with inherited access", (t) => {
  const context = buildReviewContext("crown", "graybox");
  const ids = m3Campaign.objectives.filter(o => o.kind !== "finale").map(o => o.id);
  const routes = m3Campaign.gates.find(g => g.destination === "crown")!.requires;
  for (const missing of [null, ...routes]) {
    const { sim, input, tick } = courseFixture("keep", { x: 16.2, y: 0.65, z: -4.2 }, context);
    t.after(() => input.dispose());
    const held = [...routes, ...ids.filter(id => !routes.includes(id))].filter(id => id !== missing);
    for (const id of held.slice(0, missing ? 12 : 11)) sim.found.add(id);
    const durable = v2Record([...sim.found], {
      legacyAccess: ["clouds", "ember"],
      migration: { confirmedV1Ids: ["keep-roof", "keep-courtyard", "keep-lookout"], watchV1: true },
    });
    sim.applySave({ durable, pending: {}, warnings: [] });
    tick([], 4);
    tick(["KeyG"]);
    const hud = useHud.getState();
    const gate = sim.gateFor("crown");
    assert.equal(sim.level.id, "keep");
    assert.equal(sim.near?.course, "crown");
    assert.equal(gate.open, false);
    assert.equal(gate.missingCount, missing ? 0 : 1);
    assert.deepEqual(gate.missingIds, missing ? [missing] : []);
    const name = missing ? m3Campaign.objectives.find(o => o.id === missing)!.name : "12 crests";
    assert.ok(hud.promptLocked && hud.prompt?.includes(name));
    const journal = buildJournal(hud).find(row => row.courseId === "crown")!;
    assert.ok(journal.locked && journal.requirement?.includes(name));
    assert.equal(journal.rows[0].name, "Skykeep Restored");
    sim.found.add(missing ?? held[11]); // A session-only crest counts, including a pending Vault.
    tick();
    assert.equal(useHud.getState().prompt, "Enter Crown of Skykeep");
    tick(["KeyG"]);
    assert.equal(sim.level.id, "crown");
    assert.equal(sim.near, null);
  }
});
