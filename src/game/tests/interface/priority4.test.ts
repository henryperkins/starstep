import assert from "node:assert/strict";
import test from "node:test";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { ChaseView, pipInView } from "@/game/camera-visibility";
import { changes, includesChange, type Change } from "@/game/comparison";
import { buildIntegratedContext } from "@/game/content/review-context";
import { CourseFraming } from "@/game/course-framing";
import { pendingCrests, postgame } from "@/game/hud-model";
import { receivingPatch } from "@/game/landing-cue";
import { gateDirection, meadowBearing, roofApproach } from "@/game/lessons";
import { courseFixture } from "@/game/m2-test-fixture";
import { SAVE_WARNINGS } from "@/game/save-v2";
import { TUNE } from "@/game/sim";
import { useHud } from "@/game/store";
import { visualSolidBoxes } from "@/game/view-clip";

const context = buildIntegratedContext();
const controls = Object.keys(changes) as Change[];

test("Every comparison can be switched independently, together or back to the integrated baseline", () => {
  assert.equal(context.campaign.id, "m3-16");
  assert.equal(context.campaign.objectives.length, 16);
  for (const focus of [...controls, "all" as const]) {
    for (const name of controls) {
      const choice = { focus, quick: false };
      assert.equal(includesChange({ ...choice, after: false }, name), false);
      assert.equal(includesChange({ ...choice, after: true }, name), focus === "all" || focus === name);
    }
  }
});

test("The Meadow prompt names the gate without relying on color", () => {
  const position = { x: 0, z: 4.2 };
  const angle = meadowBearing(position, 0);
  assert.notEqual(angle, null);
  assert.match(gateDirection(angle!), /left/);
  assert.match(gateDirection(90), /right/);
  assert.match(gateDirection(180), /Turn around/);
  assert.match(gateDirection(270), /left/);
  assert.equal(meadowBearing({ x: 14, z: 11 }, 0), null);
});

test("The next action preserves Ring's requirement and more urgent cues", () => {
  assert.equal(roofApproach("2 more crests for Ring Isles. Try Over the Gate in Skykeep."),
    "2 more crests for Ring Isles. Over the Gate · climb the crates left of Meadow.");
  assert.equal(roofApproach("Retry save"), "Retry save");
  assert.equal(roofApproach("Enter Meadow Rise"), "Enter Meadow Rise");
});

test("The Retry summary names only outstanding M3 rewards and retains stronger storage warnings", (t) => {
  const { input, tick } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  tick([], 25);
  const review = useHud.getState().review;
  assert.equal(review?.context.stage, "integrated");
  const saved = "keep-lookout", earned = "meadow-summit";
  const one = { review, saveWarning: SAVE_WARNINGS.unavailable, found: [saved, earned], durableFound: [saved] };
  const summary = pendingCrests(one);
  assert.deepEqual(summary, {
    count: 1, short: "Top of the Rise", label: "Not saved yet", names: "Top of the Rise", saved: 1, safe: "Lookout Lesson",
  });
  const none = { ...one, durableFound: [] };
  assert.equal(pendingCrests(none)?.count, 2);
  assert.equal(pendingCrests(none)?.saved, 0);
  assert.equal(pendingCrests({ ...one, found: [saved] }), null);
  assert.equal(pendingCrests({ ...one, review: undefined }), null);
  for (const saveWarning of Object.values(SAVE_WARNINGS)) {
    if (saveWarning !== SAVE_WARNINGS.unavailable && saveWarning !== SAVE_WARNINGS.uncertain) {
      assert.equal(pendingCrests({ ...one, saveWarning }), null);
    }
  }
  for (const { id, name } of context.campaign.objectives) {
    const expected = id === context.campaign.finale ? "Crown of Skykeep’s final crest" : name;
    assert.equal(pendingCrests({ ...none, found: [id] })?.short, expected);
  }
  assert.deepEqual(one.found, [saved, earned]);
  assert.deepEqual(one.durableFound, [saved]);
});

test("A failed readback distinguishes an unconfirmed crest from a rejected write until verification", (t) => {
  const { input, tick } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  tick([], 25);
  const review = useHud.getState().review;
  const durableFound = ["keep-lookout", "meadow-summit", "keep-roof"];
  const found = [...durableFound, "clouds-far"];
  const view = { review, found, durableFound, saveWarning: SAVE_WARNINGS.uncertain };
  const waiting = pendingCrests(view);
  assert.equal(waiting?.label, "Save unconfirmed");
  assert.equal(waiting?.names, "Last Isle");
  assert.equal(waiting?.saved, 3);
  assert.equal(waiting?.count, 1);
  assert.equal(pendingCrests({ ...view, found: durableFound }), null);
  assert.equal(pendingCrests({ ...view, durableFound: found }), null);
  assert.equal(pendingCrests({ ...view, saveWarning: SAVE_WARNINGS.unavailable })?.label, "Not saved yet");
  assert.equal(pendingCrests({ ...view, saveWarning: SAVE_WARNINGS.conflict }), null);
  assert.equal(pendingCrests({ ...view, review: undefined }), null);
});

test("A denied Crown finale cannot announce restoration until the save succeeds", (t) => {
  const { input, tick } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  tick([], 25);
  const review = useHud.getState().review;
  const id = "crown-finale";
  const prior = context.campaign.objectives.slice(0, 12).map((o) => o.id);
  const denied = { review, saveWarning: SAVE_WARNINGS.unavailable, found: [...prior, id], durableFound: prior };
  const pending = pendingCrests(denied);
  assert.equal(pending?.saved, 12);
  assert.equal(pending?.short, "Crown of Skykeep’s final crest");
  assert.equal(pending?.names, pending?.short);
  const multiple = pendingCrests({ ...denied, durableFound: prior.slice(0, 11) });
  assert.equal(multiple?.count, 2);
  assert.match(multiple!.names, /Crown of Skykeep’s final crest/);
  assert.doesNotMatch(multiple!.names, /Skykeep restored/i);
  assert.equal(postgame(denied), null);
  const retried = { ...denied, saveWarning: null, durableFound: denied.found };
  assert.equal(pendingCrests(retried), null);
  assert.equal(postgame(retried)?.saved, 13);
  assert.equal(context.campaign.objectives.find((o) => o.id === id)?.name, "Skykeep Restored");
});

test("At the west turn the experimental view leaves the lens and steering unchanged", (t) => {
  const { sim, tick, input } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  const lens = { fovDeg: CAMERA_LENS.fov, aspect: 390 / 844, near: CAMERA_LENS.near, pad: CHASE_CAMERA.nearPlanePad };
  const camera = new ChaseView();
  const framing = new CourseFraming();
  const boxes = visualSolidBoxes(sim.solids);
  const shake = { x: 0, y: 0, z: 0 };
  for (let step = 1; step <= 131; step++) {
    tick(step <= 25 ? [] : ["KeyW", "KeyA"]);
    const before = camera.frame(sim, boxes, lens, shake, 1 / 60);
    assert.equal(framing.frame(sim, before, boxes, 1 / 60, () => false), before);
    sim.snapCam = false;
    if (step !== 131) continue;
    const state = sim.snapshot(), heading = sim.camYaw;
    const after = framing.frame(sim, before, boxes, 0, (name) => name === "west");
    assert.notDeepEqual(after.base, before.base);
    assert.equal(after.lens, lens);
    assert.ok(pipInView(after.shown, after.look, sim.player.pos, boxes, lens));
    assert.equal(sim.camYaw, heading);
    assert.deepEqual(sim.snapshot(), state);
    assert.equal(framing.frame(sim, before, boxes, 0, () => false), before);
    assert.deepEqual(framing.frame(sim, before, boxes, 0, () => true), after);
    sim.setCameraMode("free");
    assert.equal(framing.frame(sim, before, boxes, 1 / 60, () => true), before);
  }
});

test("The open Meadow sign enters the portrait frame at the far bank after the coin jump", (t) => {
  const { sim, tick, input } = courseFixture("keep", undefined, context);
  t.after(() => input.dispose());
  const lens = { fovDeg: CAMERA_LENS.fov, aspect: 390 / 844, near: CAMERA_LENS.near, pad: CHASE_CAMERA.nearPlanePad };
  const camera = new ChaseView();
  const framing = new CourseFraming();
  const boxes = visualSolidBoxes(sim.solids);
  const gate = sim.level.doors.find(d => d.course === "meadow")!;
  const zero = { x: 0, y: 0, z: 0 };
  let prev: ReturnType<ChaseView["frame"]> | undefined;
  let drawn: typeof prev;
  for (let step = 1; step <= 143; step++) {
    tick(step <= 25 || step > 131 ? [] : step > 60 && step <= 97 ? ["KeyW", "Space"] : ["KeyW"]);
    prev = camera.frame(sim, boxes, lens, zero, 1 / 60);
    drawn = framing.frame(sim, prev, boxes, 1 / 60, () => true);
    sim.snapCam = false;
  }
  assert.ok(prev && drawn && sim.player.grounded);
  assert.equal(sim.player.coins, 1);
  assert.equal(sim.camYaw, 0);
  assert.equal(framing.frame(sim, prev, boxes, 0, () => false), prev);
  const visible = ({ shown, look }: ReturnType<ChaseView["frame"]>) => {
    const yaw = Math.atan2(shown.x - look.x, shown.z - look.z);
    const heading = Math.atan2(shown.x - gate.x, shown.z - gate.z);
    return Math.abs(Math.tan(yaw - heading)) < lens.aspect * Math.tan((lens.fovDeg * Math.PI) / 360);
  };
  assert.equal(visible(prev), false);
  assert.equal(visible(drawn), true);
  assert.deepEqual(drawn.lens, prev.lens);
});

test("A landing disc belongs to the current receiving surface and disappears on a miss", (t) => {
  for (const course of ["meadow", "clouds"] as const) {
    const { sim, input } = courseFixture(course, undefined, context);
    t.after(() => input.dispose());
    const index = course === "meadow" ? sim.level.longJump!.toSupport :
      sim.level.solids.findIndex((solid) => solid.move?.axis === "x");
    const target = sim.colliders[index];
    const p = sim.player;
    p.grounded = false;
    p.support = -1;
    Object.assign(p.pos, {
      x: (target.minX + target.maxX) / 2,
      y: target.maxY + TUNE.halfY + 0.35, z: target.maxZ + 0.35,
    });
    Object.assign(p.vel, { x: 0, y: -3, z: -6 });
    const initial = sim.snapshot();
    const mark = receivingPatch(sim);
    assert.ok(mark);
    assert.equal(mark.y, target.maxY);
    assert.ok(mark.z <= target.maxZ - 0.5 && mark.z >= target.minZ + 0.5);
    assert.ok(mark.x <= target.maxX - 0.5 && mark.x >= target.minX + 0.5);
    assert.deepEqual(sim.snapshot(), initial);
    p.vel.y = 1;
    assert.equal(receivingPatch(sim), null);
    p.vel.y = -3;
    p.pos.z += 3;
    assert.equal(receivingPatch(sim), null);
    p.grounded = true;
    p.pos.y = target.maxY + TUNE.halfY;
    p.pos.z = target.maxZ - 0.2;
    assert.equal(receivingPatch(sim), null);
    p.support = index;
    assert.ok(receivingPatch(sim));
  }
});
