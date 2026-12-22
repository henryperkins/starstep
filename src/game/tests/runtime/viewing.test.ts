import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera } from "three";
import { courseFixture } from "@/game/m2-test-fixture";
import type { CourseId } from "@/game/levels";
import type { World } from "@/game/render";
import { directViews } from "@/game/view-director";
import { useViewing } from "@/game/viewing";
import { originalScenery, useScenery } from "@/game/scenery";
import { visualSolidBoxes } from "@/game/view-clip";

function viewing(course: CourseId) {
  const fixture = courseFixture(course);
  const { sim, input } = fixture;
  const camera = new PerspectiveCamera(52, 1.6, 0.12, 240);
  const { x, y, z } = sim.player.pos;
  camera.position.set(x, y + 2, z + 5);
  camera.lookAt(x, y, z);
  const copies: number[][] = [];
  const world = {
    linger: () => assert.fail("A photo or an introduction moved the scenery"),
    camera, viewBounds: () => visualSolidBoxes(sim.solids),
    sync: (_: unknown, dt: number) => assert.equal(dt, 0),
    render: (_: unknown, lens: PerspectiveCamera) => {
      assert.notEqual(lens, camera);
      copies.push([...lens.matrixWorld.elements]);
    },
  };
  const views = directViews(world as unknown as World, sim, () => input.cancelAll(), () => false);
  const controls = useViewing.getState().controls!;
  const dispose = () => {
    views.dispose();
    input.dispose();
    useScenery.setState(originalScenery);
  };
  return { ...fixture, views, controls, copies, camera, dispose };
}

function route(course: CourseId, frames: number, still: boolean) {
  const { sim, tick, controls, views, copies, camera, dispose } = viewing(course);
  try {
    sim.setSystemReducedMotion(still);
    const snapshot = () => JSON.stringify({
      replay: sim.replayState(), lesson: [sim.tipT, sim.bannerT], camera: camera.toJSON().object.matrix,
    });
    const before = snapshot();
    useScenery.setState({ introductions: frames >= 0 });
    views.intro();
    if (frames >= 0) assert.equal(useViewing.getState().mode, "intro");
    for (let i = 0; i < frames && views.active(); i++) views.render(1 / 60);
    if (frames > 170) {
      assert.ok(!views.active());
      assert.ok(copies.length >= 168 && copies.length <= 169);
      if (still) assert.ok(copies.every(v => JSON.stringify(v) === JSON.stringify(copies[0])));
      else assert.notDeepEqual(copies[0], copies.at(-1));
    } else if (frames >= 0) controls.exit();
    assert.equal(useViewing.getState().mode, null);
    assert.equal(snapshot(), before);
    const path = [];
    for (let i = 0; i < 90; i++) {
      tick(i < 40 ? ["KeyW"] : i < 55 ? ["Space"] : []);
      path.push(snapshot());
    }
    return path;
  } finally { dispose(); }
}

for (const course of ["keep", "meadow", "clouds", "ember"] as const) {
  test(course + " introduction, early and late skip have the same first 90 ticks, including moving supports and enemies", () => {
    for (const still of [false, true]) {
      const reference = route(course, -1, still);
      for (const frames of [0, 1, 165, 200]) assert.deepEqual(route(course, frames, still), reference);
    }
  });
}

test("checkpoint skips, interruptions and photo mode preserve the correct overlay", () => {
  const { sim, views, controls, dispose } = viewing("meadow");
  try {
    useScenery.setState({ introductions: true });
    controls.open();
    assert.equal(useViewing.getState().mode, null);
    sim.checkpointRank = 1;
    views.intro();
    assert.ok(!views.active());
    sim.checkpointRank = 0;
    views.intro();
    views.interrupt();
    assert.ok(!views.active());
    sim.pause();
    const original = JSON.stringify(sim.replayState());
    controls.open();
    controls.adjust("orbit", 1, 2);
    views.interrupt();
    assert.equal(useViewing.getState().mode, "photo");
    views.render(1 / 60);
    controls.exit();
    assert.equal(useViewing.getState().mode, null);
    assert.equal(JSON.stringify(sim.replayState()), original);
  } finally { dispose(); }
  assert.equal(useViewing.getState().controls, null);
});
