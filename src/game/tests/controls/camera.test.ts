import { memoryCampaign } from "@/game/test-fixture";
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { castleSupport } from "@/game/content/castle";
import {
  cameraFrame,
  clipView,
  landingSurface,
  nearPlaneCorners,
  nearPlaneRect,
  nearRectFromCorners,
  nearRectIntersectsAabb,
  sightlineClear,
  visualSolidBoxes,
  type CameraFrustum,
  type Vec3,
} from "@/game/view-clip";
import { Input } from "@/game/input";
import { ChaseView, pipInView } from "@/game/camera-visibility";
import { TUNE, type Aabb } from "@/game/sim";

const memory = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
    clear: () => memory.clear(),
    key: () => null,
    length: 0,
  },
  window: { addEventListener() {}, removeEventListener() {} },
  document: { addEventListener() {}, removeEventListener() {} },
});

let SimClass: typeof import("@/game/sim").Sim;
before(async () => {
  SimClass = (await import("@/game/sim")).Sim;
});

const DESKTOP: CameraFrustum = { fovDeg: 52, aspect: 1280 / 800, near: 0.12, pad: 0.03 };
const LANDSCAPE: CameraFrustum = { fovDeg: 52, aspect: 844 / 390, near: 0.12, pad: 0.03 };
const PORTRAIT: CameraFrustum = { fovDeg: 52, aspect: 390 / 844, near: 0.12, pad: 0.03 };

function inside(point: Vec3, box: Aabb) {
  return (
    point.x >= box.minX &&
    point.x <= box.maxX &&
    point.y >= box.minY &&
    point.y <= box.maxY &&
    point.z >= box.minZ &&
    point.z <= box.maxZ
  );
}

function assertFiniteVec(v: Vec3) {
  assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), JSON.stringify(v));
}

function assertCameraClear(eye: Vec3, target: Vec3, boxes: readonly Aabb[], frustum: CameraFrustum, fallbackDir?: Vec3) {
  assertFiniteVec(eye);
  for (const box of boxes) {
    assert.equal(inside(eye, box), false, `eye ${JSON.stringify(eye)} inside ${JSON.stringify(box)}`);
  }
  const rect = nearPlaneRect(eye, target, { ...frustum, pad: 0 }, fallbackDir);
  for (const c of rect.corners) assertFiniteVec(c);
  for (const box of boxes) {
    assert.equal(
      nearRectIntersectsAabb(rect, box),
      false,
      `near rect at eye ${JSON.stringify(eye)} intersected ${JSON.stringify(box)}`,
    );
  }
}

const wall = { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: 0, maxZ: 1 };

const still = { x: 0, y: 0, z: 0 };
const arc = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

test("stepping off the Timber Trail reveals the grass landing before touchdown", () => {
  for (const mode of ["smart", "free"] as const) for (const lens of [PORTRAIT, LANDSCAPE, DESKTOP]) {
    const sim = new SimClass(memoryCampaign());
    sim.start();
    sim.load("meadow", false);
    sim.setCameraMode(mode);
    const p = sim.player;
    Object.assign(p.pos, { x: 15.3, y: 2.83, z: 3.6 });
    p.grounded = true;
    p.support = 20;
    sim.camYaw = sim.moveYaw = 0;
    sim.camPitch = 0.32;
    sim.snapCam = true;
    const chase = new ChaseView();
    const input = new Input();
    const descent: boolean[] = [];
    let prior = 0.32;
    try {
      for (let tick = 0; tick < 60; tick++) {
        const boxes = visualSolidBoxes(sim.solids);
        const { shown, look, lens: active } = chase.frame(sim, boxes, lens, still, 1 / 60);
        sim.snapCam = false;
        assertCameraClear(shown, look, boxes, active);
        assert.ok(pipInView(shown, look, p.pos, boxes, active));
        const pitch = Math.atan2(shown.y - look.y, Math.hypot(shown.z - look.z, shown.x - look.x));
        assert.ok(Math.abs(pitch - prior) < 0.1, "avoid snapping on the drop");
        assert.ok(Math.abs(shown.x - look.x) < 1e-6, "do not steer around the platform");
        prior = pitch;
        if (!p.grounded) {
          const hit = landingSurface(p.pos, TUNE.halfY, sim.colliders);
          assert.equal(hit?.y, 0);
          descent.push(sightlineClear(shown, { ...p.pos, y: 0.04 }, boxes));
        } else if (descent.length) break;
        input.setOverride(descent.length ? [] : ["KeyW"]);
        input.beginFrame();
        sim.step(1 / 60, true, input);
        input.clearEdges();
      }
      assert.equal(p.support, 16);
      assert.ok(descent.length >= 6 && descent.slice(-6).every(Boolean), `${mode}: the deck hid the grass in the last 100 ms`);
    } finally {
      input.dispose();
    }
  }
});

for (const [name, course, body] of [
  ["Lookout steps", "keep", { x: 12.179, y: 0.58, z: 16 }],
  ["flush wall", "keep", { x: 0, y: 0.58, z: -11.67 }],
  ["stacked crates", "keep", { x: -15, y: 0.58, z: -8.56 }],
  ["practice walls", "keep", { x: 19.8, y: 0.58, z: 1.5 }],
  ["Ember shaft", "ember", { x: -0.82, y: 4.28, z: -41 }],
] as const) {
  test(`continuous manual orbit at ${name}: both directions, full turn and clear near plane`, () => {
    const sim = new SimClass(memoryCampaign());
    sim.start();
    sim.load(course, false);
    const boxes = visualSolidBoxes(sim.solids);
    for (const lens of [DESKTOP, PORTRAIT]) {
      for (const sign of [-1, 1]) {
        const camera = new ChaseView();
        let previous: Vec3 | undefined, previousYaw = 0, travel = 0;
        for (let tick = 0; tick <= 480; tick++) {
          // Turn by one degree per tick, release, then let manual priority expire.
          const yaw = Math.min(360, tick) * sign * Math.PI / 180;
          const { shown, look, lens: active } = camera.frame({
            player: { pos: body, vel: still, grounded: true }, colliders: sim.colliders, camYaw: yaw, camPitch: 0.32,
            snapCam: tick === 0, camManual: tick < 420 ? 1 : 0, cameraMode: "free",
          }, boxes, lens, still, 1 / 60);
          const label = `${name}, turn ${sign}, tick ${tick}, aspect ${lens.aspect}`;
          const angle = Math.atan2(shown.x - look.x, shown.z - look.z);
          if (previous) {
            const turn = arc(angle - previousYaw);
            travel += turn;
            assert.ok(Math.abs(turn) <= 0.1, "abrupt camera reversal at " + label);
            const shift = Math.hypot(shown.x - previous.x, shown.y - previous.y, shown.z - previous.z);
            assert.ok(shift < (tick > 440 ? 0.01 : 0.8), "unstable view at " + label);
          }
          const rect = nearPlaneRect(shown, look, { ...active, pad: 0 });
          assert.ok(!boxes.some((b) => inside(shown, b) || nearRectIntersectsAabb(rect, b)), label);
          assert.ok(pipInView(shown, look, body, boxes, active), label);
          if (tick === 480) assert.equal(active.fovDeg, lens.fovDeg, "restore normal framing");
          previous = shown;
          previousYaw = angle;
        }
        assert.ok(Math.abs(travel - sign * 2 * Math.PI) < 0.01, "camera got stuck during the turn");
      }
    }
  });
}

test("an unobstructed view follows a fast drag immediately, including across the angle seam", () => {
  const camera = new ChaseView();
  for (const yaw of [0, 3, -3, -3.6, -6.8, -12]) {
    const { shown, look } = camera.frame({
      player: { pos: still, vel: still, grounded: true }, camYaw: yaw, camPitch: 0.45,
      snapCam: false, camManual: 1, cameraMode: "smart", colliders: [],
    }, [], DESKTOP, still, 1 / 60);
    assert.ok(Math.abs(arc(Math.atan2(shown.x, shown.z) - yaw)) < 1e-8);
    assert.ok(Math.abs(Math.atan2(shown.y - look.y, Math.hypot(shown.x, shown.z)) - 0.45) < 1e-8);
  }
});

test("target inside or at a wall escapes to a camera position outside every solid", () => {
  const boxes = [wall, { ...wall, minZ: -0.2, maxZ: 0.2 }];
  for (const z of [0, 0.1, 0.5]) {
    const point = clipView({ x: 0, y: 1, z }, { x: 0, y: 1, z: 0.8 }, boxes);
    assert.equal(boxes.some((b) => inside(point, b)), false);
  }
});

test("shake is presentation-only and the final position remains clipped", () => {
  const from = { x: 0, y: 1, z: -2 };
  const base = { x: 0, y: 1, z: -1 };
  let current = base;
  for (let i = 0; i < 100; i++) {
    const frame = cameraFrame(from, current, { x: 0.1, y: 0.15, z: 0 }, [wall]);
    assert.deepEqual(frame.base, base);
    current = frame.base;
    assert.notDeepEqual(frame.shown, frame.base);
  }
  const near = cameraFrame(from, { x: 0, y: 1, z: -0.05 }, { x: 0, y: 0, z: 0.5 }, [wall]);
  assert.ok(near.shown.z < 0);
});

test("close walls (0.003..0.45) clip strictly in front with non-zero floor and no false escape", () => {
  const from = { x: 0, y: 1, z: 0 };
  const to = { x: 0, y: 1, z: 6 };
  for (const gap of [0.003, 0.05, 0.15, 0.2, 0.21, 0.45]) {
    const boxes = [{ minX: -2, maxX: 2, minY: 0, maxY: 3, minZ: gap, maxZ: gap + 0.5 }];
    for (const frustum of [undefined, DESKTOP, LANDSCAPE]) {
      const eye = clipView(from, to, boxes, frustum);
      assertFiniteVec(eye);
      assert.ok(eye.z > 0, `gap=${gap} collapsed onto origin: z=${eye.z}`);
      assert.ok(eye.z < gap, `gap=${gap} entered wall: z=${eye.z}`);
      assert.ok(Math.abs(eye.x) < 1e-6, `gap=${gap} falsely escaped in x=${eye.x}`);
      assert.ok(Math.abs(eye.y - 1) < 1e-6, `gap=${gap} falsely escaped in y=${eye.y}`);
      assert.equal(inside(eye, boxes[0]), false);
    }
  }
});

test("near-plane rectangle SAT catches a thin pillar piercing its center while all four corners pass", () => {
  const eye = { x: 0, y: 1, z: 2 };
  const target = { x: 0, y: 1, z: 0 };
  const rect = nearPlaneRect(eye, target, { ...LANDSCAPE, pad: 0 });
  // Thin vertical needle centered directly on the near plane (z = 2 - 0.12 = 1.88),
  // far narrower than halfW (~0.127) and halfH (~0.058), so all 4 corners lie outside it.
  const needle: Aabb = { minX: -0.015, maxX: 0.015, minY: 0.985, maxY: 1.015, minZ: 1.86, maxZ: 1.9 };
  for (const corner of rect.corners) {
    assert.equal(inside(corner, needle), false, "all four corners should be outside the thin needle");
  }
  assert.equal(nearRectIntersectsAabb(rect, needle), true);
  // Derive rectangle back from its 4 corners (mirroring Three.js unproject) and verify identical SAT verdict.
  const rebuilt = nearRectFromCorners(rect.corners);
  assert.equal(nearRectIntersectsAabb(rebuilt, needle), true);
  const clipped = clipView(target, eye, [needle], LANDSCAPE);
  assertCameraClear(clipped, target, [needle], LANDSCAPE);
});

test("near-plane grazing on side wall, ceiling overhang, 90-degree corner, and moving solid stays clear", () => {
  const from = { x: 0, y: 1, z: 0 };
  const to = { x: 0, y: 1, z: 5 };
  // Side wall starts at x = 0.06 (center ray at x=0 misses it, but desktop hw=0.094 & landscape hw=0.127 enter it).
  const sideWall: Aabb = { minX: 0.06, maxX: 1, minY: 0, maxY: 3, minZ: 1.5, maxZ: 4.5 };
  // Ceiling overhang starts at y = 1.045 (center ray at y=1 misses it, near hh=0.0585 enters it).
  const overhang: Aabb = { minX: -2, maxX: 2, minY: 1.045, maxY: 2.5, minZ: 1.5, maxZ: 4.5 };
  // 90-degree corner combining a back wall and side wall.
  const corner: Aabb[] = [
    { minX: 0.06, maxX: 1, minY: 0, maxY: 3, minZ: 1, maxZ: 3.5 },
    { minX: -2, maxX: 1, minY: 0, maxY: 3, minZ: 3.2, maxZ: 4.2 },
  ];
  for (const frustum of [DESKTOP, LANDSCAPE]) {
    assertCameraClear(clipView(from, to, [sideWall], frustum), from, [sideWall], frustum);
    assertCameraClear(clipView(from, to, [overhang], frustum), from, [overhang], frustum);
    assertCameraClear(clipView(from, to, corner, frustum), from, corner, frustum);
  }
  // Moving solid with 1.02x visual top cap sweeping beside the camera.
  const moving = visualSolidBoxes([
    { min: [0.08, 0.2, 1.5], max: [3.48, 1.4, 4.9], move: { axis: "x" }, ox: -0.04, oy: 0, oz: 0 },
  ]);
  assertCameraClear(clipView(from, to, moving, LANDSCAPE), from, moving, LANDSCAPE);
});

test("no-clear-ray fallback clears a parallel side wall spanning the full ray and stays eye-safe in an impossible slit", () => {
  const from = { x: 0, y: 1, z: 0 };
  const to = { x: 0, y: 1, z: 5 };
  // Parallel side wall runs from z=-2 to z=8 at x=0.05: pulling along Z alone can never clear landscape hw (~0.127).
  const fullRayWall: Aabb = { minX: 0.05, maxX: 1, minY: 0, maxY: 3, minZ: -2, maxZ: 8 };
  const deflected = clipView(from, to, [fullRayWall], LANDSCAPE);
  assertCameraClear(deflected, from, [fullRayWall], LANDSCAPE);

  // Impossible slit: left wall at maxX=-0.04 and right wall at minX=+0.04 (0.08 wide < 2 * 0.127 landscape width).
  const slit: Aabb[] = [
    { minX: -1, maxX: -0.04, minY: 0, maxY: 3, minZ: -2, maxZ: 8 },
    { minX: 0.04, maxX: 1, minY: 0, maxY: 3, minZ: -2, maxZ: 8 },
  ];
  const fallback = clipView(from, to, slit, LANDSCAPE);
  assertFiniteVec(fallback);
  for (const box of slit) {
    assert.equal(inside(fallback, box), false, "impossible slit fallback must never put eye inside a solid");
  }
});

test("wall within (0, 1e-4] of origin escapes instead of tunneling behind the wall", () => {
  const from = { x: 0, y: 1, z: 0 };
  const to = { x: 0, y: 1, z: 6 };
  const ultraClose: Aabb[] = [{ minX: -2, maxX: 2, minY: 0, maxY: 3, minZ: 0.00005, maxZ: 0.5 }];
  for (const frustum of [undefined, DESKTOP, LANDSCAPE]) {
    const eye = clipView(from, to, ultraClose, frustum);
    assertFiniteVec(eye);
    assert.equal(inside(eye, ultraClose[0]), false);
    assert.ok(eye.z < 0.00005, `camera tunneled behind ultra-close wall: z=${eye.z}`);
  }
});

test("resolveNoClearRay settles in a solvable 0.28-wide landscape corridor and never collapses onto origin", () => {
  // Exact landscape width is ~0.253 (< 0.28), whereas padded width is ~0.313 (> 0.28).
  // Starting off-center at x=0.04 must still settle cleanly inside [-0.14, 0.14] without collapsing onto `from`.
  const from = { x: 0.04, y: 1, z: 0 };
  const to = { x: 0.04, y: 1, z: 4 };
  const tightCorridor: Aabb[] = [
    { minX: -2, maxX: -0.14, minY: 0, maxY: 3, minZ: -2, maxZ: 6 },
    { minX: 0.14, maxX: 2, minY: 0, maxY: 3, minZ: -2, maxZ: 6 },
  ];
  const eye = clipView(from, to, tightCorridor, LANDSCAPE);
  assertCameraClear(eye, from, tightCorridor, LANDSCAPE);
  assert.ok(Math.hypot(eye.x - from.x, eye.y - from.y, eye.z - from.z) >= 1e-3, "eye collapsed onto look target");

  // Push-out along Z toward `from` must also never land directly on `from`.
  const cornerPin: Aabb[] = [
    { minX: 0.05, maxX: 1, minY: 0, maxY: 3, minZ: -2, maxZ: 6 },
    { minX: -1, maxX: 1, minY: 0, maxY: 3, minZ: 0.04, maxZ: 1 },
  ];
  const pinned = clipView({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 5 }, cornerPin, LANDSCAPE);
  assertFiniteVec(pinned);
  assert.ok(Math.hypot(pinned.x, pinned.y - 1, pinned.z) >= 1e-3, "corner push-out collapsed onto origin");
  for (const box of cornerPin) assert.equal(inside(pinned, box), false);
});

test("Ember shaft resize pose clears landscape near plane", () => {
  const sim = new SimClass(memoryCampaign());
  sim.start();
  sim.load("ember", false);
  const look = { x: -1.25, y: 4.7, z: -41 };
  const yaw = -0.17;
  const pitch = 0.2;
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const dist = 5.7;
  const desired = {
    x: look.x - fx * dist * Math.cos(pitch),
    y: look.y + dist * Math.sin(pitch),
    z: look.z - fz * dist * Math.cos(pitch),
  };
  const boxes = visualSolidBoxes(sim.solids);
  // Prove the single-ray camera clips the shaft in landscape while clearing portrait.
  const singleRay = clipView(look, desired, boxes);
  assert.equal(
    boxes.some((b) => nearRectIntersectsAabb(nearPlaneRect(singleRay, look, { ...PORTRAIT, pad: 0 }), b)),
    false,
  );
  assert.equal(
    boxes.some((b) => nearRectIntersectsAabb(nearPlaneRect(singleRay, look, { ...LANDSCAPE, pad: 0 }), b)),
    true,
  );
  // Frustum-aware clipView clears landscape completely.
  const safe = clipView(look, desired, boxes, LANDSCAPE);
  assertCameraClear(safe, look, boxes, LANDSCAPE);
});

test("vertical look vector computes finite nearPlaneCorners and clipView without NaN", () => {
  const from = { x: 0, y: 1, z: 0 };
  const to = { x: 0, y: 6, z: 0 };
  const eye = clipView(from, to, [], DESKTOP);
  assertFiniteVec(eye);
  const corners = nearPlaneCorners(eye, from, { ...DESKTOP, pad: 0 });
  assert.equal(corners.length, 4);
  const hh = DESKTOP.near * Math.tan((DESKTOP.fovDeg * Math.PI) / 360);
  const hw = hh * DESKTOP.aspect;
  const expectedDist = Math.hypot(DESKTOP.near, hw, hh);
  for (const c of corners) {
    assertFiniteVec(c);
    const d = Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z);
    assert.ok(Math.abs(d - expectedDist) < 1e-6, `corner distance ${d} != ${expectedDist}`);
  }
  assert.ok(Math.hypot(corners[0].x - corners[2].x, corners[0].z - corners[2].z) > hw);
});

test("visualSolidBoxes emits body and 1.012x/1.02x top cap including live mover offsets", () => {
  const staticBoxes = visualSolidBoxes([{ min: [-13, 0, -20], max: [13, 8, -12], ox: 0, oy: 0, oz: 0 }]);
  assert.equal(staticBoxes.length, 2);
  assert.deepEqual(staticBoxes[0], { minX: -13, minY: 0, minZ: -20, maxX: 13, maxY: 8, maxZ: -12 });
  assert.ok(Math.abs(staticBoxes[1].maxX - staticBoxes[1].minX - 26 * 1.012) < 1e-9);
  assert.ok(Math.abs(staticBoxes[1].minY - (8 - 0.22)) < 1e-9);
  assert.equal(staticBoxes[1].maxY, 8);

  const moverBoxes = visualSolidBoxes([
    { min: [-1.7, 0.1, -39.7], max: [1.7, 1.3, -36.3], move: { axis: "x" }, ox: 2.5, oy: 0, oz: 0 },
  ]);
  assert.equal(moverBoxes.length, 2);
  assert.ok(Math.abs(moverBoxes[0].minX - 0.8) < 1e-9);
  assert.ok(Math.abs(moverBoxes[1].maxX - moverBoxes[1].minX - 3.4 * 1.02) < 1e-9);
  assert.ok(Math.abs((moverBoxes[1].minX + moverBoxes[1].maxX) / 2 - 2.5) < 1e-9);
});

test("post-smoothing and shake loop preserves base, clips shown with frustum, and matches base at zero shake", () => {
  const from = { x: 0, y: 1, z: 0 };
  const capWall = visualSolidBoxes([{ min: [0.1, 0, 1], max: [2, 2, 4], ox: 0, oy: 0, oz: 0 }]);
  const zero = cameraFrame(from, { x: -0.3, y: 1, z: 2.5 }, { x: 0, y: 0, z: 0 }, capWall, LANDSCAPE);
  assert.deepEqual(zero.shown, zero.base);
  assertCameraClear(zero.shown, from, capWall, LANDSCAPE);

  let current = zero.base;
  for (let i = 0; i < 100; i++) {
    const offset = { x: (i % 2 === 0 ? 1 : -1) * 0.25, y: 0.08 * Math.sin(i), z: 0 };
    const frame = cameraFrame(from, current, offset, capWall, LANDSCAPE);
    assert.deepEqual(frame.base, zero.base);
    current = frame.base;
    assertCameraClear(frame.shown, from, capWall, LANDSCAPE);
  }
});

test("sim camera coupling: pitch clamp, look-drag moveYaw isolation, KeyR reset without snap, and load/restart/respawn snap", () => {
  memory.clear();
  const sim = new SimClass(memoryCampaign());
  const input = new Input();
  try {
    sim.start();
    const step = (keys: string[] = []) => {
      input.setOverride(keys);
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
    };
    step();
    sim.snapCam = false;

    // Pitch clamp via mouse look delta and real gamepad right stick.
    input.addLook(0, -10000);
    step();
    assert.equal(sim.camPitch, 1.05);
    input.addLook(0, 10000);
    step();
    assert.equal(sim.camPitch, -0.15);

    const prevNav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
    let stickY = -1;
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        getGamepads: () => [
          {
            index: 0,
            connected: true,
            mapping: "standard",
            axes: [0, 0, 0, stickY],
            buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
          },
        ],
      },
    });
    try {
      for (let i = 0; i < 90; i++) step();
      assert.equal(sim.camPitch, 1.05);
      stickY = 1;
      for (let i = 0; i < 90; i++) step();
      assert.equal(sim.camPitch, -0.15);
    } finally {
      if (prevNav) Object.defineProperty(globalThis, "navigator", prevNav);
      else delete (globalThis as { navigator?: unknown }).navigator;
    }

    // Look-drag isolates moveYaw while input.looking is true, then syncs on release.
    const initialMoveYaw = sim.moveYaw;
    input.setLooking(true);
    for (let i = 0; i < 6; i++) {
      input.addLook(40, 0);
      step(["KeyW"]);
      assert.equal(sim.moveYaw, initialMoveYaw, "moveYaw must not rotate during active look-drag");
    }
    assert.ok(Math.abs(sim.camYaw - initialMoveYaw) > 0.5, "camYaw should have rotated during look-drag");
    input.setLooking(false);
    step();
    assert.ok(Math.abs(sim.moveYaw - sim.camYaw) < 1e-9, "moveYaw should sync once look-drag ends");

    // KeyR resets camYaw and moveYaw to player.yaw, camPitch to 0.32, camManual to 0, leaving snapCam unchanged.
    sim.player.yaw = 0.75;
    sim.camYaw = -1.2;
    sim.camPitch = 0.9;
    sim.camManual = 0.6;
    sim.snapCam = false;
    step(["KeyR"]);
    assert.equal(sim.camYaw, 0.75);
    assert.equal(sim.moveYaw, 0.75);
    assert.equal(sim.camPitch, 0.32);
    assert.equal(sim.camManual, 0);
    assert.equal(sim.snapCam, false, "KeyR should ease smoothly and leave snapCam as-is");

    // load, restart, and fall respawn reset yaw/pitch and snap camera.
    sim.load("meadow", false);
    assert.equal(sim.camPitch, 0.32);
    assert.equal(sim.camYaw, sim.checkpoint.yaw);
    assert.equal(sim.snapCam, true);

    sim.snapCam = false;
    sim.camPitch = 0.8;
    sim.restart();
    assert.equal(sim.camPitch, 0.32);
    assert.equal(sim.camYaw, sim.checkpoint.yaw);
    assert.equal(sim.snapCam, true);

    sim.snapCam = false;
    sim.camPitch = 0.8;
    sim.player.pos.y = sim.level.killY - 1;
    step();
    assert.equal(sim.camPitch, 0.32);
    assert.equal(sim.camYaw, sim.checkpoint.yaw);
    assert.equal(sim.snapCam, true);
  } finally {
    input.dispose();
  }
});

test("landingSurface projects onto highest safe collider under feet, tracks movers, ignores overhangs/caps/void/lava", () => {
  const sim = new SimClass(memoryCampaign());
  sim.start();

  // The yard has its own floor just east of the lawn's boundary at x = 24.
  const yard = { x: 24.15, y: 2, z: 2 };
  assert.equal(landingSurface(yard, TUNE.halfY, [sim.colliders[0]]), null);
  assert.equal(landingSurface(yard, TUNE.halfY, sim.colliders)?.y, 0);
  const edge = sim.colliders[castleSupport(24)].maxZ;
  assert.equal(landingSurface({ x: 0, y: 2, z: edge + 0.15 }, TUNE.halfY, sim.colliders), null);
  const onKeep = landingSurface({ x: 0, y: 2.58, z: 16 }, TUNE.halfY, sim.colliders);
  assert.ok(onKeep && Math.abs(onKeep.y - 0) < 1e-6 && Math.abs(onKeep.drop - 2) < 1e-6);

  // Below and above a ceiling. Ember's actual shaft and lava gap are checked separately.
  const underRoof = [...sim.colliders, { minX: -2, maxX: 2, minY: 4, maxY: 5, minZ: 14, maxZ: 18 }];
  const below = landingSurface({ x: 0, y: 2.58, z: 16 }, TUNE.halfY, underRoof);
  const above = landingSurface({ x: 0, y: 6.58, z: 16 }, TUNE.halfY, underRoof);
  assert.equal(below?.y, 0);
  assert.equal(above?.y, 5);
  sim.load("ember", false);
  assert.equal(landingSurface({ x: 0, y: 5, z: -41 }, TUNE.halfY, sim.colliders)?.y, 3.7);
  assert.equal(landingSurface({ x: 0, y: 11, z: -47 }, TUNE.halfY, sim.colliders)?.y, 9.95);
  assert.equal(landingSurface({ x: 0, y: 4, z: -5.5 }, TUNE.halfY, sim.colliders), null);

  // The Ring Isles shuttle moves 3.9 units to either side over five seconds.
  sim.load("clouds", false);
  const input = new Input();
  try {
    // Advance 1.25s, a quarter period.
    for (let i = 0; i < 75; i++) {
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
    }
    const mover = sim.colliders[4];
    const cx = (mover.minX + mover.maxX) / 2;
    assert.ok(Math.abs(cx) > 2.5, `mover did not shift enough: cx=${cx}`);
    const hitMover = landingSurface({ x: cx, y: 3.6, z: -44.35 }, TUNE.halfY, sim.colliders);
    assert.ok(hitMover && Math.abs(hitMover.y - 0.5) < 1e-6);
    // Original center x=0 is now void once mover has shifted to x ≈ +3.9 (half width is 2.1).
    assert.equal(landingSurface({ x: 0, y: 3.6, z: -44.35 }, TUNE.halfY, sim.colliders), null);
  } finally {
    input.dispose();
  }
});

test("an attached Pip is framed as if standing: no jump lift and no fall look-ahead", () => {
  const looks = (speed: number, player: { grounded: boolean; action?: "climb" }) => {
    const camera = new ChaseView();
    let look = still;
    for (let tick = 0; tick < 60; tick++) {
      ({ look } = camera.frame({
        player: { pos: { x: 0, y: 4 + tick * speed / 60, z: 0 }, vel: { x: 0, y: speed, z: 0 }, ...player },
        colliders: [], camYaw: 0, camPitch: 0.32, snapCam: tick === 0, camManual: 0, cameraMode: "smart",
      }, [], DESKTOP, still, 1 / 60));
    }
    return look;
  };
  for (const speed of [3, -3.6]) {
    assert.deepEqual(looks(speed, { grounded: false, action: "climb" }), looks(speed, { grounded: true }));
  }
  assert.notDeepEqual(looks(3, { grounded: false }), looks(3, { grounded: true }), "a plain jump still lifts the view");
});
