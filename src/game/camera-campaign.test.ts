import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { cameraCampaign } from "@/game/camera-campaign";
import type { CameraMode } from "@/game/camera-control";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { ChaseView, pipInView } from "@/game/camera-visibility";
import { M2_CREST_MANIFEST } from "@/game/catalog";
import { Input, LookDrag, setTouchButton, setTouchMove } from "@/game/input";
import { applyRecordedCommand, checkRecording } from "@/game/replay-recording";
import { type Aabb, type Sim, TUNE } from "@/game/sim";
import { nearPlaneRect, nearRectIntersectsAabb, sightlineClear, visualSolidBoxes, type Vec3 } from "@/game/view-clip";

Object.assign(globalThis, { window: new EventTarget(), document: new EventTarget() });

const earnedAt = [583, 1463, 1941, 2682, 3809, 4200, 5077, 5389, 5587, 5868, 6505];

for (const mode of ["smart", "free"] as const) {
  test("roof through touchdown, " + mode, () => {
    // Branch from the airborne pickup. The canonical campaign goes Home
    // before landing, so its successful replay cannot establish contact.
    const stop = new Error("roof branch");
    let landing: Sim | undefined;
    assert.throws(() => cameraCampaign(mode, (sim, tick) => {
      if (!sim.found.has("keep-roof")) return;
      assert.equal(tick, 1941);
      assert.ok(!sim.player.grounded);
      landing = sim;
      throw stop;
    }), (error: unknown) => error === stop);
    assert.ok(landing);
    const input = new Input();
    try {
      input.cancelAll();
      let firstSupport7 = 0;
      for (let tick = 1942; tick <= 2115; tick++) {
        if (tick === 2011) assert.ok(applyRecordedCommand(landing, "continue"));
        input.beginFrame();
        landing.step(1 / 60, true, input);
        input.clearEdges();
        const contact = landing.player.grounded && landing.player.support === 7;
        if (contact && !firstSupport7) firstSupport7 = tick;
        if (tick >= 2016) assert.ok(contact, "K07 contact lost at " + tick);
      }
      assert.equal(firstSupport7, 2016);
    } finally {
      input.dispose();
    }
  });
}

// WASD can only steer in eight directions. These fixed drags, in whole
// pixels on one-based ticks, line up the next gesture in both campaigns.
const mouse = new Map<number, number>([
  [931, 5], [933, 5], [935, 4], [937, 5], [1010, 5], [1018, 9], [1021, 5], [1024, 5],
  [1027, 5], [1032, 4], [1035, 5], [1176, -9], [1179, -5], [1182, -5], [1185, -5],
  [1188, -4], [1193, -5], [1444, -5], [1447, -9], [1462, -5], [1550, -5], [1553, -5],
  [1581, -4], [1769, -5], [1772, -5], [1775, -5], [1778, -4], [1781, -5], [1788, -5],
  [1792, -5], [1796, -4], [1799, -5], [1802, -5], [1804, -5], [1810, -4], [1815, -5],
  [1818, -5], [2354, -28], [2428, 18], [2472, 20], [2492, 14], [2519, 4], [2621, 24],
  [2657, -4], [2774, -19], [2778, -14], [2781, -5], [2784, -5], [2789, -5], [2792, -4],
  [2799, -5], [2802, -5], [2808, -5], [2815, -4], [3074, 4], [3077, 5], [3080, 5],
  [3083, 5], [3086, 4], [3091, 5], [3096, 5], [3356, -48], [3400, 5], [3499, 62],
  [3758, 5], [3809, -5], [3990, 9], [4111, 39], [4139, -154], [4182, 14], [4737, -15],
  [4819, 107], [4911, -182], [4975, 4], [5011, -4], [5042, 4], [5263, 169], [5314, -30],
  [5365, -76], [5794, 52], [6372, 52],
]);
const compass = [["KeyW"], ["KeyW", "KeyD"], ["KeyD"], ["KeyS", "KeyD"],
  ["KeyS"], ["KeyS", "KeyA"], ["KeyA"], ["KeyW", "KeyA"]];

type Sample = { tick: number; support: number; frame: ReturnType<ChaseView["frame"]>; boxes: Aabb[] };

function aheadAtTakeoff({ frame: { look, shown } }: Sample, landing: Vec3) {
  const fx = look.x - shown.x, fz = look.z - shown.z;
  const dx = landing.x - look.x, dz = landing.z - look.z;
  const scale = Math.hypot(fx, fz) * Math.hypot(dx, dz);
  return scale > 0 && fx * dx + fz * dz >= scale * Math.cos(Math.PI / 6);
}

// Check the actual touchdown point against earlier frames. The camera never
// gets this future position. Use Three's projection, independent of its solver.
function checkLanding(sample: Sample, pos: Vec3, label: string, afterDrag?: Aabb) {
  const { shown, look, lens } = sample.frame;
  const camera = new PerspectiveCamera(lens.fovDeg, lens.aspect, lens.near, CAMERA_LENS.far);
  camera.position.copy(shown);
  camera.lookAt(look.x, look.y, look.z);
  camera.updateMatrixWorld();
  const floor = pos.y - TUNE.halfY;
  function inFrame(p: Vec3) {
    const point = new Vector3(p.x, p.y, p.z).project(camera);
    return shown.y > p.y && Math.abs(point.z) < 1 && Math.abs(point.x) < 0.95 && Math.abs(point.y) < 0.95;
  }
  if (inFrame({ x: pos.x, y: floor, z: pos.z })) return;
  // A midair drag can face away from the exact footfall. Until the final
  // approach require a clear, Pip-sized patch on the same landing within
  // two body widths of that point. Test all four corners against the scene.
  const message = `landing outside frame at ${sample.tick} for ${label}`;
  assert.ok(afterDrag, message);
  const h = TUNE.halfX;
  const toward = (d: number) => Math.max(-4 * h, Math.min(4 * h, d));
  for (const dx of [-h, h]) for (const dz of [-h, h]) {
    const x = pos.x + toward(look.x - pos.x) + dx;
    const z = pos.z + toward(look.z - pos.z) + dz;
    const corner = { x, y: afterDrag.maxY + 0.01, z };
    assert.ok(x >= afterDrag.minX && x <= afterDrag.maxX && z >= afterDrag.minZ && z <= afterDrag.maxZ &&
      inFrame(corner) && sightlineClear(shown, corner, sample.boxes), message);
  }
}

function campaignViews(mode: CameraMode, withMouse = false) {
  const previous = new Map<number, { tick: number; pitch: number; eye: Vec3 }>();
  const views = [[1280, 800], [390, 844], [844, 390]].map(([width, height]) => ({
    width, camera: new ChaseView(), flight: [] as Sample[], landings: 0, fromLaunch: [] as number[],
    lens: { aspect: width / height, near: CAMERA_LENS.near, fovDeg: CAMERA_LENS.fov, pad: CHASE_CAMERA.nearPlanePad },
  }));
  let roofChecks = 0, playing = 0;

  function observe(sim: Sim, tick: number) {
    if (sim.mode !== "play") return;
    playing++;
    if (tick === 120) {
      // Both tracks approach the first gate diagonally. Only Smart rotates.
      assert.ok(mode === "smart" ? sim.camYaw > 0.65 : sim.camYaw === 0);
    }
    const boxes = visualSolidBoxes(sim.solids);
    const { pos } = sim.player;
    for (const view of views) {
      const { width, camera, lens, flight } = view;
      const frame = camera.frame(sim, boxes, lens, { x: 0, y: 0, z: 0 }, 1 / 60);
      const { look, shown, lens: active } = frame;
      const label = `${sim.level.id}, width ${width}, tick ${tick}`;
      // Follow the rendered orbit too. A clear view can still snap from
      // below a ledge to above it in one frame, especially on a wall kick.
      const pitch = Math.atan2(shown.y - look.y, Math.hypot(shown.x - look.x, shown.z - look.z));
      const prior = previous.get(width);
      if (!sim.snapCam && prior?.tick === tick - 1) {
        const eye = prior.eye;
        assert.ok(Math.abs(pitch - prior.pitch) < 0.1, "sudden tilt at " + label);
        // A fast horizontal drag should move immediately. Account only for
        // the requested yaw, keeping the tilt and clearance bounds intact.
        const dx = withMouse ? mouse.get(tick) ?? 0 : 0;
        const drag = Math.abs(dx * CHASE_CAMERA.mouseYawScale) * CHASE_CAMERA.distance;
        assert.ok(Math.hypot(shown.x - eye.x, shown.y - eye.y, shown.z - eye.z) < 0.9 + drag, "camera cut at " + label);
      } else {
        flight.length = 0;
      }
      if (sim.player.grounded) {
        const launch = flight[0];
        if (flight.length > 1 && launch.support !== sim.player.support) {
          view.landings++;
          // Track every landing within 30° of the starting view and the
          // oblique roof jump throughout flight. For sideways and backward
          // jumps, check the last 100 ms without demanding a forced turn.
          const full = launch.tick === 1892 || aheadAtTakeoff(launch, pos);
          if (full) view.fromLaunch.push(launch.tick);
          let dragged = false;
          for (const sample of full ? flight : flight.slice(-6)) {
            if (withMouse && sample !== launch && mouse.has(sample.tick)) dragged = true;
            const support = dragged && sample.tick < tick - 6 ? sim.solids[sim.player.support] : undefined;
            checkLanding(sample, pos, label, support && !support.move ? visualSolidBoxes([support])[0] : undefined);
          }
        }
        flight.length = 0;
      }
      if (sim.player.grounded || flight.length) flight.push({ tick, support: sim.player.support, frame, boxes });
      previous.set(width, { tick, pitch, eye: shown });
      const rect = nearPlaneRect(shown, look, { ...active, pad: 0 });
      assert.ok(!boxes.some((box) => nearRectIntersectsAabb(rect, box)), "near-plane hit at " + label);
      assert.ok(pipInView(shown, look, pos, boxes, active), "obscured at " + label);
      assert.ok(Math.hypot(shown.x - look.x, shown.y - look.y, shown.z - look.z) > 2.5, "close-up at " + label);
      if (tick >= 1884 && tick <= 1909) {
        assert.equal(sim.level.id, "keep");
        roofChecks++;
      }
    }
    sim.snapCam = false; // World consumes this presentation flag on the first frame after placement.
  }

  function finish() {
    assert.equal(playing, 5891);
    assert.equal(roofChecks, 26 * views.length);
    // Whole-pixel steering adds a short gap in Meadow at ticks 1424–1427.
    const minimum = withMouse ? { smart: 19, free: 22 } : { smart: 17, free: 19 };
    for (const view of views) {
      assert.equal(view.landings, withMouse ? 51 : 50);
      if (withMouse) assert.ok(view.fromLaunch.includes(1424));
      assert.ok(view.fromLaunch.length >= minimum[mode]);
      for (const tick of [394, 1892, 3212, 4589]) assert.ok(view.fromLaunch.includes(tick));
    }
  }
  return { observe, finish };
}

for (const mode of ["smart", "free"] as const) {
  for (const device of ["pad", "touch", "key"] as const) {
    test(`${mode}: all 11 crests using simulated ${device} controls, then offline replay`, (t) => {
      const pointer = new LookDrag();
      const camera = device === "key" ? campaignViews(mode, true) : null;
      const pad = { axes: new Float32Array(4), buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
      if (device === "pad") {
        const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
        Object.defineProperty(globalThis, "navigator", {
          configurable: true, value: { getGamepads: () => [pad] },
        });
        t.after(() => {
          if (original) Object.defineProperty(globalThis, "navigator", original);
          else Reflect.deleteProperty(globalThis, "navigator");
        });
      }
      const earned: number[] = [];
      const recorded = cameraCampaign(mode, (sim, tick) => {
        if (sim.found.size > earned.length) earned.push(tick);
        camera?.observe(sim, tick);
      }, (input, right, forward, keys, tick) => {
        if (device === "key") {
          const index = Math.round(Math.atan2(right, forward) * 4 / Math.PI);
          const move = right || forward ? compass[(index + 8) % 8] : [];
          input.applyReplayKeys([...keys, ...move]);
          const dx = mouse.get(tick);
          if (dx) {
            const start = { pointerId: 1, pointerType: "mouse", button: 0, clientX: 500, clientY: 300 };
            assert.ok(pointer.down(start, input));
            pointer.move({ ...start, clientX: start.clientX + dx }, input);
            pointer.up(start, input, "up");
          }
        } else if (device === "pad") {
          pad.axes[0] = right;
          pad.axes[1] = -forward;
          pad.buttons[0].pressed = keys.includes("Space");
          pad.buttons[1].pressed = keys.includes("KeyF");
          pad.buttons[2].pressed = keys.includes("ShiftLeft");
          pad.buttons[3].pressed = keys.includes("KeyG");
          pad.buttons[9].pressed = keys.includes("Escape");
          pad.buttons[14].pressed = keys.includes("KeyQ");
        } else {
          setTouchMove(right, forward);
          setTouchButton("jump", keys.includes("Space"));
          setTouchButton("attack", keys.includes("KeyF"));
          setTouchButton("crouch", keys.includes("ShiftLeft"));
          setTouchButton("interact", keys.includes("KeyG"));
          setTouchButton("pause", keys.includes("Escape"));
          const drag = keys.includes("KeyQ");
          input.setLooking(drag);
          if (drag) input.addLook(-CHASE_CAMERA.keyYawSpeed / 60 / CHASE_CAMERA.mouseYawScale, 0);
        }
      });
      camera?.finish();
      assert.deepEqual(earned, earnedAt);
      assert.deepEqual(recorded.saved?.stars, [...M2_CREST_MANIFEST].sort());
      const active = recorded.events.filter((e) => e.kind === "tick" &&
        (e.input.actions.moveX || e.input.actions.moveY || e.input.actions.jump || e.input.look.x));
      assert.ok(active.length > 1000);
      assert.ok(active.every((e) => e.kind === "tick" && e.input.device === device));
      if (device === "key") {
        assert.equal(active.filter((e) => e.kind === "tick" && e.input.look.x).length, mouse.size);
      }
      const result = checkRecording(recorded);
      if (!result.ok) assert.fail(result.reason);
      assert.equal(result.ticks, 6508);
    });
  }

  test(`${mode}: four courses, all 11 crests, camera clearance, recorded playback and reload`, () => {
    const checks = campaignViews(mode);
    const earned: number[] = [];
    const courses = new Set<string>();
    const recorded = cameraCampaign(mode, (sim, tick) => {
      courses.add(sim.level.id);
      if (sim.found.size > earned.length) {
        assert.equal(sim.mode, "crest");
        assert.equal(sim.durableFound.size, sim.found.size);
        earned.push(tick);
      }
      checks.observe(sim, tick);
    });
    checks.finish();
    assert.deepEqual([...courses], ["keep", "meadow", "clouds", "ember"]);
    assert.deepEqual(earned, earnedAt);
    assert.equal(recorded.cameraMode, mode);
    assert.equal(recorded.startSave, null);
    assert.deepEqual(recorded.saved?.stars, [...M2_CREST_MANIFEST].sort());
    assert.equal(recorded.expected.course, "keep");
    assert.equal(recorded.expected.mode, "play");
    assert.equal(recorded.expected.saveWarning, null);
    const result = checkRecording(recorded);
    if (!result.ok) assert.fail(result.reason);
    assert.equal(result.ticks, 6508);
  });
}
