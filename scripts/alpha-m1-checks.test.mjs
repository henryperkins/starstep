import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { checkOrbit, orbitProbe } from "./alpha-m1-checks.mjs";
import { classifyRenderer } from "./webgl-renderer.mjs";

test("M1 labels actual renderer reports, leaving unknown, masked or missing identities inconclusive", () => {
  assert.equal(classifyRenderer("ANGLE (NVIDIA, NVIDIA GeForce GTX 1070, D3D11)"), false);
  assert.equal(classifyRenderer("ANGLE (Google, Vulkan SwiftShader Device (Subzero))"), true);
  for (const name of ["WebKit WebGL", "unknown", "NVIDIA", "withheld", "", null]) {
    assert.equal(classifyRenderer(name), null);
  }
});

// Drive the page-side sampler with real 60 Hz step counts and a variable number
// of simulated steps per rendered frame. No movement until the input arrives.
async function run(delay, steps) {
  const frames = [];
  const state = { x: 0, y: .58, z: 16, vx: 0, vy: 0, vz: 0, grounded: true, support: 0, course: "keep", mode: "play" };
  let ticks = 100;
  const clock = {
    __controlsTest: {
      snapshot: () => ({ ...state, tick: ticks / 60 }),
      project: () => ({ x: 195 - 3 * state.x }),
    },
    __starstepQA: { status: () => ({ ticks }) },
    innerWidth: 390,
    requestAnimationFrame: (callback) => frames.push(callback),
  };
  const { measurement } = orbitProbe(true, clock);
  for (let i = 0; i < delay; i++) {
    ticks++;
    frames.shift()();
  }
  while (frames.length) {
    ticks += steps;
    state.vx = -6;
    state.x -= steps / 10;
    frames.shift()();
    assert.ok(ticks < delay + 150, "sampler did not stop at 30 steps");
  }
  return measurement;
}

test("Smart Follow starts at movement, irrespective of input delay or rendered frame cadence", async () => {
  for (const [delay, steps] of [[0, 1], [90, 2], [12, 3], [125, 4]]) {
    const { start, followed } = await run(delay, steps);
    assert.equal(start.step, 100 + delay);
    assert.equal(start.support, 0);
    assert.equal(start.z, 16);
    assert.equal(followed.step - start.step, Math.ceil(30 / steps) * steps);
    assert.ok(followed.x <= -2.99);
    assert.ok(followed.offset > start.offset + 5);
  }
});

function pausedSampler() {
  let frame;
  let cancelled = false;
  let samples = 0;
  const surface = {
    __controlsTest: {
      snapshot: () => ({ x: 0, y: 0.58, z: 16 }),
      project: () => { samples++; return { x: 195 }; },
    },
    __starstepQA: { status: () => ({ ticks: 24 }) },
    innerWidth: 390,
    requestAnimationFrame(callback) { frame = callback; return 3; },
    cancelAnimationFrame(id) { assert.equal(id, 3); cancelled = true; },
  };
  return { ...orbitProbe(true, surface), surface, frame, cancelled: () => cancelled, samples: () => samples };
}

test("Smart Follow reports a thrown frame sample and stops scheduling work", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const probe = pausedSampler();
  probe.surface.__controlsTest.project = () => { throw new Error("lost projection"); };
  probe.frame();
  const result = await probe.measurement;
  assert.equal(result.followed, null);
  assert.equal(result.start.step, 24);
  assert.match(result.error, /lost projection/);
  t.mock.timers.tick(90000);
  assert.equal(probe.cancelled(), false, "a failed callback leaves no queued frame");
});

test("Smart Follow times out independently of frames and ignores a late callback", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const probe = pausedSampler();
  t.mock.timers.tick(89999);
  assert.equal(probe.cancelled(), false);
  t.mock.timers.tick(1);
  assert.equal(probe.cancelled(), true, "the stalled frame is cancelled at the deadline");
  const result = await probe.measurement;
  assert.equal(result.followed, null);
  assert.equal(result.start.step, 24);
  assert.match(result.error, /timed out/);
  probe.frame();
  assert.equal(probe.samples(), 1, "a stale frame cannot sample or restart the watch");
});

test("a different starting support, late frame or exactly five pixels cannot pass the orbit check", async () => {
  const { start, followed } = await run(50, 1);
  const manual = { ...followed, offset: -10, x: -4 };
  const reset = { ...manual, offset: 20 };
  const check = (before, after) => checkOrbit(before, after, manual, reset);
  assert.doesNotThrow(() => check(start, followed));
  assert.throws(() => check({ ...start, support: 3 }, followed), /spawn/);
  assert.throws(() => check({ ...start, vx: -1 }, followed), /spawn/);
  assert.throws(() => check(start, { ...followed, grounded: false }), /support/);
  assert.throws(() => check(start, { ...followed, step: start.step + 34 }), /30/);
  assert.throws(() => check(start, { ...followed, offset: start.offset + 5 }), /following/);
});

test("real jump and restart leave the fountain and start the same 30-step run on either touch layout", async () => {
  await import("./game-test-register.mjs");
  const { courseFixture } = await import("../src/game/m2-test-fixture.ts");
  const { ChaseView } = await import("../src/game/camera-visibility.ts");
  const { visualSolidBoxes } = await import("../src/game/view-clip.ts");
  const { setTouchMove } = await import("../src/game/input.ts");
  for (const [width, height] of [[390, 844], [844, 390]]) {
    const offsets = [];
    for (const hold of [2, 32]) {
      const { sim, input, tick } = courseFixture("keep");
      try {
        tick([], 30);
        tick(["KeyW"], 36);
        tick(["KeyW", "Space"], hold);
        tick([], 60);
        assert.equal(sim.snapshot().support, 3);
        if (hold === 2) assert.ok(Math.abs(sim.snapshot().z - 11.046) < .001);
        sim.pause();
        assert.ok(sim.pauseAction("restart"));
        input.cancelAll();
        const chase = new ChaseView();
        const camera = new PerspectiveCamera(52, width / height, .12, 240);
        const lens = { fovDeg: 52, aspect: camera.aspect, near: .12, pad: .03 };
        const frames = [];
        const surface = {
          innerWidth: width, requestAnimationFrame: (callback) => frames.push(callback),
          __starstepQA: { status: () => ({ ticks: Math.round(sim.time * 60) }) },
          __controlsTest: {
            snapshot: () => sim.snapshot(),
            project: (point) => ({ x: (new Vector3(...point).project(camera).x + 1) * width / 2 }),
          },
        };
        function render() {
          input.beginFrame();
          sim.step(1 / 60, true, input);
          input.clearEdges();
          const { shown, look } = chase.frame(sim, visualSolidBoxes(sim.solids), lens, { x: 0, y: 0, z: 0 }, 1 / 60);
          sim.snapCam = false;
          camera.position.copy(shown);
          camera.lookAt(look.x, look.y, look.z);
          camera.updateMatrixWorld(true);
          for (const callback of frames.splice(0)) callback();
        }
        for (let i = 0; i < 30; i++) render();
        const { measurement } = orbitProbe(true, surface);
        setTouchMove(-1, 0);
        for (let i = 0; i < 30; i++) render();
        assert.equal(frames.length, 0, "expected a rendered follow sample after half a second");
        const { start, followed } = await measurement;
        assert.deepEqual([start.x, start.z, start.support, followed.support], [0, 16, 0, 0]);
        assert.equal(followed.step - start.step, 30);
        assert.ok(followed.offset > start.offset + 5);
        offsets.push(followed.offset);
      } finally {
        setTouchMove(0, 0);
        input.dispose();
      }
    }
    assert.equal(offsets[0], offsets[1]);
  }
});
