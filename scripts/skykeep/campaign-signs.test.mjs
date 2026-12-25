import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { gameImports } from "./test-imports.mjs";

const hooks = gameImports();
const { addCrownGate, addSkykeep } = await import("../../src/game/art/skykeep.ts");
const { buildIntegratedContext, buildReviewContext } = await import("../../src/game/content/review-context.ts");
const { m2Context } = await import("../../src/game/content/m2-context.ts");
const { Sim } = await import("../../src/game/sim.ts");
const { memoryCampaign, memoryStorage, v2Record } = await import("../../src/game/m2-test-fixture.ts");
const { useHud } = await import("../../src/game/store.ts");
const { Input } = await import("../../src/game/input.ts");
const { buildJournal } = await import("../../src/game/journal.ts");
hooks.deregister();

const integrated = buildIntegratedContext();
const order = ["meadow-summit", "keep-courtyard", "keep-roof", "clouds-far", "clouds-secret", "meadow-reds",
  "ember-vault", "keep-lookout", "ember-secret", "ember-reds", "meadow-secret", "clouds-reds"];
const required = { "meadow-summit": "Top of the Rise", "clouds-far": "Last Isle", "ember-vault": "The Vault" };

// Synthetic save states for UI boundaries only. Observe actual Three scene
// objects and paint commands. No browser navigation or legal route uses this.
function mount(t, context, record, world = { ramp: new T.Texture(), finishes: new Map() }) {
  t.mock.method(globalThis, "fetch", (_, { signal }) => new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  }));
  const gradient = () => ({ addColorStop() {} });
  globalThis.Path2D = class {};
  globalThis.Image = class { decode() { return new Promise(() => {}); } };
  document.createElement = () => {
    const words = [], paper = { words, paints: 0 };
    const brush = new Proxy({ createLinearGradient: gradient, createRadialGradient: gradient,
      drawImage: from => { words.splice(0, words.length, ...from.words ?? []); paper.paints++; },
      fillText: (word, _x, y) => { if (y < 500) words.length = 0; words.push(word); paper.paints++; } },
    { get: (object, key) => object[key] ?? (() => {}) });
    return Object.assign(paper, { getContext: () => brush });
  };
  const sim = new Sim(context === m2Context ? memoryStorage() : memoryCampaign(record), "smart", context);
  sim.start();
  const root = new T.Group(), { ramp, finishes } = world;
  const door = sim.level.doors.find(d => d.course === "crown");
  const crown = door && addCrownGate(root, sim, door, ramp);
  const covered = [], illustration = addSkykeep(root, sim, ramp, finishes, 4, { dataset: {} }, parts => covered.push(...parts));
  const input = new Input();
  t.after(() => {
    input.dispose();
    illustration.dispose();
    delete document.createElement;
    delete globalThis.Path2D;
    delete globalThis.Image;
  });
  function advance(keys = []) {
    input.setOverride(keys);
    input.beginFrame();
    sim.step(1 / 60, true, input);
    input.clearEdges();
    if (sim.level.id === "keep") {
      illustration.sync(sim, sim.time);
      crown?.(sim);
    }
  }
  function approach(destination) {
    const { x, z } = sim.level.doors.find(d => d.course === destination);
    Object.assign(sim.player.pos, { x, y: .65, z: z + 1.2 });
    for (let i = 0; i < 4; i++) advance();
  }
  const sign = gate => root.getObjectByName("gate-" + gate).material.map;
  const words = gate => sign(gate).image.words;
  return { root, sim, covered, advance, approach, words, sign };
}

function checkTiles({ root, sim }, layout) {
  const facade = root.getObjectByName("crest-restoration");
  const byRow = new Map();
  for (const id of sim.manifest) {
    const tile = facade.getObjectByName(id);
    const xs = byRow.get(tile.position.y) ?? new Set();
    xs.add(tile.position.x);
    byRow.set(tile.position.y, xs);
    assert.equal(tile.material.name, sim.durableFound.has(id) ? "skykeep-brass" : "skykeep-tile", id);
    assert.equal(facade.getObjectByName("pending-" + id).visible, sim.found.has(id) && !sim.durableFound.has(id), id);
  }
  assert.deepEqual([...byRow.values()].map(xs => xs.size), layout);
}

function checkDoor({ sim, words }, gate, open, detail) {
  const text = words(gate);
  const hud = useHud.getState();
  const entry = buildJournal(hud).find(item => item.courseId === gate);
  assert.equal(sim.gateFor(gate).open, open);
  assert.equal(text.includes("Open"), open, text.join(" / "));
  assert.equal(entry.locked, !open);
  assert.equal(hud.promptLocked, !open);
  if (detail) {
    assert.ok(text.some(line => line.includes(detail)), text.join(" / "));
    if (open) {
      assert.equal(entry.legacy, true);
      assert.equal(hud.gateDetail, detail);
    } else {
      assert.ok(entry.requirement.includes(detail));
      assert.ok(hud.prompt.includes(detail));
    }
  }
}

test("D18 the ordinary illustrated scene keeps 6+5 and no Crown entrance", t => {
  const board = mount(t, m2Context);
  checkTiles(board, [6, 5]);
  assert.equal(board.root.getObjectByName("gate-crown"), undefined);
});

for (const [gate, count, routes] of [
  ["meadow", 0, []], ["clouds", 3, ["meadow-summit"]], ["ember", 6, ["clouds-far"]],
  ["crown", 12, Object.keys(required)],
]) {
  for (const missing of [null, ...routes]) {
    test("D18 assembled tablet, prompt, journal, entry and 8+8 seals · " + gate + " · " + (missing ?? "threshold"), t => {
      const ids = order.slice(0, count);
      if (missing) ids[ids.indexOf(missing)] = "ember-mastery";
      else if (count) ids.pop();
      const board = mount(t, integrated, v2Record(ids));
      const { sim, advance, approach } = board;
      approach(gate);
      checkTiles(board, [8, 8]);
      if (count) {
        checkDoor(board, gate, false, required[missing]);
        if (!missing) assert.ok(board.words(gate).includes("1 more"));
        advance(["KeyG"]);
        assert.equal(sim.level.id, "keep");
        if (missing) {
          sim.durableFound.delete("ember-mastery");
          sim.found.delete("ember-mastery");
        }
        // A pending route can open a gate, but must only outline its seal.
        const id = missing ?? order[count - 1];
        sim.found.add(id);
        advance();
        assert.equal(sim.found.size, count);
        checkTiles(board, [8, 8]);
        checkDoor(board, gate, true);
        sim.durableFound.add(id);
        advance();
        checkTiles(board, [8, 8]);
      }
      checkDoor(board, gate, true);
      advance(["KeyG"]);
      assert.equal(sim.level.id, gate);
    });
  }
}

test("D18 legacy signs and journal grant Ring and Ember without unlocking Crown", t => {
  const ids = ["keep-roof", "keep-courtyard", "keep-lookout"];
  const board = mount(t, integrated, v2Record(ids, { legacyAccess: ["clouds", "ember"],
    migration: { watchV1: true, confirmedV1Ids: ids } }));
  for (const gate of ["clouds", "ember"]) {
    board.approach(gate);
    checkDoor(board, gate, true, "Previously unlocked");
  }
  board.approach("crown");
  checkDoor(board, "crown", false, "The Vault");
  checkTiles(board, [8, 8]);
});

test("a return leaves an unchanged sign as it was painted and repaints one whose gate has opened", t => {
  const world = { ramp: new T.Texture(), finishes: new Map() };
  const gates = ["meadow", "clouds", "ember", "crown"];
  const paints = board => gates.map(gate => board.sign(gate).image.paints);
  const first = mount(t, integrated, v2Record(["meadow-summit", "keep-courtyard"]), world);
  first.advance();
  assert.ok(first.words("clouds").includes("1 more"), first.words("clouds").join(" / "));
  const before = paints(first), text = gates.map(gate => [...first.words(gate)]);
  const again = mount(t, integrated, v2Record(["meadow-summit", "keep-courtyard"]), world);
  again.advance();
  assert.deepEqual(gates.map(gate => again.words(gate)), text);
  assert.deepEqual(paints(again), before);
  assert.notEqual(again.sign("crown"), first.sign("crown"), "Each visit owns its Crown texture");
  const opened = mount(t, integrated, v2Record(["meadow-summit", "keep-courtyard", "keep-roof"]), world);
  opened.advance();
  assert.ok(opened.words("clouds").includes("Open"), opened.words("clouds").join(" / "));
  assert.equal(opened.sign("meadow").image.paints, before[0], "Meadow's sign has not changed");
});

test("Only the integrated Skykeep is dressed as a castle, and its trim joins the camera's cover", t => {
  const reviews = ["ring", "ember", "crown"].map(stage => buildReviewContext(stage, "illustrated"));
  for (const context of [integrated, m2Context, ...reviews, integrated]) {
    const { root, covered } = mount(t, context, v2Record([])), castle = root.getObjectByName("skykeep-castle");
    assert.equal(!!castle, context === integrated);
    assert.equal(covered.filter(part => part.name === "skykeep-castle").length, castle ? 1 : 0);
  }
});

// The graphics card fixes a texture's size at its first upload.
test("a picture still waiting to be painted already has its final size", t => {
  const { sim } = mount(t, integrated, v2Record([]));
  const root = new T.Group(), queue = [], maps = new Set();
  addCrownGate(root, sim, sim.level.doors.find(d => d.course === "crown"), new T.Texture(), queue);
  root.traverse(({ material }) => { if (material?.map) maps.add(material.map); });
  const sizes = () => [...maps].map(({ image }) => [image.width, image.height]);
  const waiting = sizes();
  assert.ok(queue.length && maps.size);
  for (const paint of queue) paint();
  assert.deepEqual(waiting, sizes());
});
