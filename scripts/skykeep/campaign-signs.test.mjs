import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { gameImports } from "./test-imports.mjs";

const hooks = gameImports();
const { addCrownGate, addSkykeep } = await import("../../src/game/art/skykeep.ts");
const { shadeSurfaces } = await import("../../src/game/art/surface-shading.ts");
const { CameraCover } = await import("../../src/game/camera-cover.ts");
const { buildIntegratedContext } = await import("../../src/game/content/integrated.ts");
const { projectRestoreSeals } = await import("../../src/game/course-rules.ts");
const { Sim } = await import("../../src/game/sim.ts");
const { memoryCampaign, v2Record } = await import("../../src/game/test-fixture.ts");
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
  const sim = new Sim(memoryCampaign(record), "smart", context);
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
  const { seals } = projectRestoreSeals(sim.manifest, sim.found, sim.durableFound, sim.context.campaign.facade);
  const batches = facade.children.filter(part => part.name !== "restoration-beacon");
  assert.equal(batches.length, 3);
  const byRow = new Map();
  for (const [name, material, expected] of [
    ["seals-stone", "skykeep-tile", seals.filter(({ id }) => !sim.durableFound.has(id))],
    ["seals-lit", "skykeep-brass", seals.filter(({ id }) => sim.durableFound.has(id))],
    ["seals-pending", "skykeep-corners", seals.filter(({ id }) => sim.found.has(id) && !sim.durableFound.has(id))],
  ]) {
    const mesh = batches.find(part => part.name === name);
    assert.ok(mesh instanceof T.InstancedMesh, name);
    assert.equal(mesh.material.name, material);
    assert.equal(mesh.count, expected.length, name);
    assert.equal(mesh.visible, expected.length > 0, name);
    for (const [i, { id, x, y, z }] of expected.entries()) {
      const matrix = new T.Matrix4();
      mesh.getMatrixAt(i, matrix);
      const overlay = name === "seals-pending";
      const pose = new T.Matrix4().makeTranslation(x, y, z + (overlay ? 0.032 : 0));
      assert.deepEqual(matrix.elements, pose.elements.map(Math.fround), name + " " + id);
      const point = new T.Vector3().setFromMatrixPosition(matrix);
      assert.ok(mesh.boundingSphere.containsPoint(point), id);
      if (overlay) continue;
      const xs = byRow.get(point.y) ?? new Set();
      xs.add(point.x);
      byRow.set(point.y, xs);
    }
  }
  assert.deepEqual([...byRow.values()].map(xs => xs.size), layout);
}

test("crest batches move the lit tile and pending outline independently on an equal-count swap", t => {
  const board = mount(t, integrated, v2Record([]));
  const { root, sim, advance } = board;
  checkTiles(board, [8, 8]);
  const a = sim.manifest[0], b = sim.manifest[14];
  sim.found.add(a).add(b);
  advance();
  checkTiles(board, [8, 8]);
  sim.durableFound.add(a);
  advance();
  checkTiles(board, [8, 8]);

  const facade = root.getObjectByName("crest-restoration");
  const batches = facade.children.filter(part => part.isInstancedMesh);
  const cover = new CameraCover();
  facade.traverse(part => cover.add(part));
  cover.update(new T.PerspectiveCamera(), sim.player.pos);
  for (const mesh of batches) {
    const shader = { ...T.ShaderLib.toon, uniforms: {} };
    mesh.material.onBeforeCompile(shader);
    assert.match(shader.vertexShader, /toEye \*= instanceMatrix/);
    assert.deepEqual(shader.uniforms.coverCenter.value.toArray(), [0, 0, 0]);
  }
  cover.clear();

  const versions = batches.map(mesh => mesh.instanceMatrix.version);
  advance();
  assert.deepEqual(batches.map(mesh => mesh.instanceMatrix.version), versions, "unchanged frames keep the instance buffers");
  sim.durableFound.delete(a);
  sim.durableFound.add(b);
  advance();
  checkTiles(board, [8, 8]);
  batches.forEach((mesh, i) => assert.ok(mesh.instanceMatrix.version > versions[i], mesh.name));
  for (const id of sim.manifest) {
    sim.found.add(id);
    sim.durableFound.add(id);
  }
  advance();
  checkTiles(board, [8, 8]);
});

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

test("a return reuses gate masonry without carrying over shading, camera cover or a previous layout", t => {
  const world = { ramp: new T.Texture(), finishes: new Map() };
  const names = ["skykeep-arches", "gate-frame-crown", "gate-backing-crown",
    "gate-backing-meadow", "gate-backing-clouds", "gate-backing-ember"];
  const masonry = root => names.map(name => root.getObjectByName(name));
  const first = mount(t, integrated, v2Record([]), world);
  const before = masonry(first.root);
  const unshaded = before.map(mesh => mesh.geometry.attributes.color.array.slice());
  shadeSurfaces(first.root, first.sim.level, { contacts: true, filtering: 4 });
  assert.notDeepEqual(before[0].geometry.attributes.color.array, unshaded[0]);
  for (const mesh of before) {
    mesh.visible = false;
    mesh.geometry.dispose();
  }
  const again = mount(t, buildIntegratedContext(), v2Record(order), world);
  const returned = masonry(again.root);
  for (const [i, mesh] of returned.entries()) {
    const prior = before[i];
    assert.notEqual(mesh, prior);
    assert.notEqual(mesh.geometry, prior.geometry);
    assert.ok(mesh.visible && mesh.castShadow && mesh.receiveShadow);
    for (const key of ["position", "normal", "uv"]) {
      assert.ok(mesh.geometry.attributes[key].array === prior.geometry.attributes[key].array, mesh.name + " " + key);
    }
    assert.notEqual(mesh.geometry.attributes.color.array, prior.geometry.attributes.color.array);
    assert.deepEqual(mesh.geometry.attributes.color.array, unshaded[i]);
  }
  assert.ok(again.words("crown").includes("Open"));
  const cover = new CameraCover(), stone = returned.map(mesh => mesh.material);
  cover.add(...returned);
  cover.update(new T.PerspectiveCamera(), null);
  returned.forEach((mesh, i) => assert.notEqual(mesh.material, stone[i]));
  cover.clear();
  returned.forEach((mesh, i) => assert.equal(mesh.material, stone[i]));

  const shifted = buildIntegratedContext(), keep = shifted.levels.keep;
  for (const anchor of [...keep.doors, ...keep.props.filter(p => p.k === "arch")]) {
    anchor.x += 0.25;
    anchor.z += 0.5;
  }
  const moved = masonry(mount(t, shifted, v2Record([]), world).root);
  const other = masonry(mount(t, shifted, v2Record([])).root);
  for (const [i, mesh] of moved.entries()) {
    const p = mesh.geometry.attributes.position, base = before[i].geometry.attributes.position;
    assert.ok(Math.abs(p.getX(0) - base.getX(0) - 0.25) < 0.00001, mesh.name);
    assert.ok(Math.abs(p.getZ(0) - base.getZ(0) - 0.5) < 0.00001, mesh.name);
    assert.notEqual(p.array, other[i].geometry.attributes.position.array, mesh.name);
  }
});

test("Each visit gets one castle and registers its own trim with camera cover", t => {
  const visits = [integrated, buildIntegratedContext()].map(context => {
    const { root, covered } = mount(t, context, v2Record([]));
    const castles = root.children.filter(part => part.name === "skykeep-castle");
    assert.equal(castles.length, 1);
    assert.deepEqual(covered.filter(part => part.name === "skykeep-castle"), castles);
    return castles[0];
  });
  assert.notEqual(visits[0], visits[1]);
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
