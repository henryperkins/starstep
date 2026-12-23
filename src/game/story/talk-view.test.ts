import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { ChaseView, pipInView } from "@/game/camera-visibility";
import { buildIntegratedContext } from "@/game/content/review-context";
import { CourseFraming } from "@/game/course-framing";
import { courseFixture } from "@/game/m2-test-fixture";
import { RouteView } from "@/game/route-view";
import type { Aabb } from "@/game/sim";
import { visualSolidBoxes } from "@/game/view-clip";
import { PLACES } from "./script.ts";
import { compose, TalkView } from "./talk-view.ts";

const context = buildIntegratedContext(), pell = PLACES[0].at;
const screens = { "1280x800": 1280 / 800, "844x390": 844 / 390, "390x844": 390 / 844, "360x640": 360 / 640 };
const degree = Math.PI / 180, half = Math.tan(CAMERA_LENS.fov / 2 * degree);
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
type View = ReturnType<ChaseView["frame"]>;
type Spot = { at: number; far: number };

/** Half as wide as Pip, and as Pell. */
const pipWide = 0.45, pellWide = 0.35;
/** Where somebody lands across the picture, for a camera at x, z that faces away from `heading`. */
const across = (x: number, z: number, heading: number): Spot => {
  const far = -(x * Math.sin(heading) + z * Math.cos(heading));
  return { at: (x * Math.cos(heading) - z * Math.sin(heading)) / far, far };
};
/** Pip can't hide him, and neither of them is cut off by the edge. */
const beside = (pip: Spot, him: Spot, aperture: number) =>
  (him.far <= pip.far || Math.abs(him.at - pip.at) >= pipWide / pip.far + pellWide / him.far) &&
  Math.abs(pip.at) + pipWide / pip.far <= aperture && Math.abs(him.at) + pellWide / him.far <= aperture;

test("anywhere Pip can stand to talk, the two end up side by side on every screen, with no more turn than that takes", () => {
  const { distance: reach, restPitch: pitch } = CHASE_CAMERA, flat = reach * Math.cos(pitch);
  for (const [screen, aspect] of Object.entries(screens)) for (let tenths = 10; tenths <= 22; tenths++) for (let angle = -180; angle < 180; angle += 3) {
    const gap = tenths / 10, x = gap * Math.sin(angle * degree), z = -gap * Math.cos(angle * degree), where = `${screen}, ${gap} away at ${angle}`;
    const { turn, side, along, pull } = compose(0, pitch, reach, aspect * half, x, z, false);
    const boom = flat * (reach + pull) / reach, sin = Math.sin(turn), cos = Math.cos(turn);
    const eye = { x: side * cos - along * sin + boom * sin, z: -side * sin - along * cos + boom * cos };
    assert.ok(beside(across(-eye.x, -eye.z, turn), across(x - eye.x, z - eye.z, turn), aspect * half), where);
    assert.ok(Math.abs(turn) < 67 * degree, where);
    const before = across(x, z - flat, 0);
    if (before.far <= flat || Math.abs(before.at) > 0.177) assert.equal(turn, 0, where + " was clear already");
  }
});

/** The game's own cameras in Skykeep. Pip stands `away` from Pell, and the view looks from behind Pip straight at him. */
function court(t: TestContext, from: number, { away = 1.6, aspect = 1.6, wall = [] as Aabb[] } = {}) {
  const { sim, input, tick } = courseFixture("keep", { x: pell[0] + away * Math.sin(from), y: 0.58, z: pell[2] + away * Math.cos(from) }, context);
  t.after(() => input.dispose());
  tick([], 3);
  sim.camYaw = sim.moveYaw = from;
  const lens = { fovDeg: CAMERA_LENS.fov, aspect, near: CAMERA_LENS.near, pad: CHASE_CAMERA.nearPlanePad };
  const boxes = [...visualSolidBoxes(sim.solids), ...wall], still = { x: 0, y: 0, z: 0 };
  const chase = new ChaseView(), framing = new CourseFraming(), route = new RouteView(), talk = new TalkView();
  const now = { on: true } as { on: boolean; own: View; view: View };
  const run = (frames: number, dt = 1 / 60) => {
    for (let i = 0; i < frames; i++) {
      const framed = framing.frame(sim, chase.frame(sim, boxes, lens, still, dt), boxes, dt, () => true, true);
      now.own = route.frame(sim, framed, boxes, dt, () => true);
      now.view = talk.frame(sim, now.own, boxes, dt, now.on);
      sim.snapCam = false;
    }
    return now.view;
  };
  const spots = ({ shown, look }: View) => [sim.player.pos, { x: pell[0], z: pell[2] }].map(({ x, z }) => across(x - shown.x, z - shown.z, heading({ shown, look })));
  const clear = (view: View) => { const [pip, him] = spots(view); return beside(pip, him, aspect * half); };
  const pipSeen = ({ shown, look }: View) => pipInView(shown, look, sim.player.pos, boxes, lens);
  run(30);
  return { sim, talk, now, run, clear, pipSeen };
}
const heading = ({ shown, look }: Pick<View, "shown" | "look">) => Math.atan2(shown.x - look.x, shown.z - look.z);
const turned = ({ own, view }: { own: View; view: View }) => wrap(heading(view) - heading(own));

test("with Pip right in the way, a second after he starts talking Pell is in view, and the game itself hasn't changed", t => {
  for (const [screen, aspect] of Object.entries(screens)) for (let from = 0; from < 360; from += 30) {
    const { sim, talk, now, run, clear, pipSeen } = court(t, from * degree, { aspect }), before = sim.snapshot(), where = `${screen} from ${from}`;
    assert.equal(now.view, now.own, "nobody is talking");
    if (aspect > 1) assert.equal(clear(now.own), false, where + " hidden at first");
    talk.face(pell);
    run(60);
    assert.ok(clear(now.view), where);
    assert.ok(pipSeen(now.view), where);
    assert.equal(now.view.lens, now.own.lens);
    assert.deepEqual(sim.snapshot(), before);
  }
});

test("it turns the shorter way, and with him dead ahead it turns toward the wall", t => {
  const ahead = court(t, 0);
  ahead.talk.face(pell); ahead.run(60);
  assert.ok(turned(ahead.now) < -30 * degree, "his left, so the wall comes in from the right");
  for (const side of [-1, 1]) {
    const v = court(t, 0);
    v.sim.camYaw += side * 20 * degree; v.run(30);
    v.talk.face(pell); v.run(60);
    assert.ok(side * turned(v.now) > 10 * degree && side * turned(v.now) < 35 * degree, `${side}: ${turned(v.now) / degree}`);
  }
});

test("it waits until Pip stands still, and lets go when he moves off", t => {
  const { sim, talk, now, run, clear } = court(t, 0);
  sim.player.vel.x = 2;
  talk.face(pell); run(30);
  assert.equal(now.view, now.own, "still running");
  sim.player.vel.x = 0; run(60);
  assert.ok(clear(now.view));
  sim.player.vel.x = 2; run(42);
  assert.ok(Math.abs(turned(now)) < 2 * degree, "back in 0.7 seconds");
  run(60);
  assert.equal(now.view, now.own);
  sim.player.vel.x = 0; run(60);
  assert.equal(now.view, now.own, "stopping again isn't enough");
  talk.face(pell); run(60);
  assert.ok(clear(now.view), "the next bubble is");
});

test("when the talk ends it goes back to the game's own view", t => {
  const { talk, now, run } = court(t, 0);
  talk.face(pell); run(60);
  assert.ok(Math.abs(turned(now)) > 30 * degree);
  talk.face(null); run(42);
  assert.ok(Math.abs(turned(now)) < 2 * degree);
  run(60);
  assert.equal(now.view, now.own);
});

test("the player's own camera moves add to the turn, and after one it isn't worked out again in that talk", t => {
  const { sim, talk, now, run, clear } = court(t, 0);
  talk.face(pell); run(60);
  const settled = heading(now.view), drag = 25 * degree;
  assert.ok(Math.abs(turned(now)) > 30 * degree);
  sim.camYaw += drag; sim.camManual = 1; run(1);
  assert.ok(Math.abs(wrap(heading(now.view) - settled - drag)) < degree, "as quick as any other drag");
  assert.ok(Math.abs(turned(now)) > 30 * degree, "on top of the turn");
  talk.face(pell); run(60);
  assert.ok(Math.abs(wrap(heading(now.view) - settled - drag)) < degree, "the next bubble leaves it alone");
  sim.player.vel.x = 2; run(110); sim.player.vel.x = 0;
  talk.face(pell); run(60);
  assert.equal(now.view, now.own, "and so does one after a step");
  sim.camYaw -= drag; talk.face(null); run(30); talk.face(pell); run(60);
  assert.ok(clear(now.view), "a new talk starts afresh");
});

test("Free camera keeps the heading the player chose, and still brings somebody at the side into a phone's picture", t => {
  const { sim, talk, now, run, clear } = court(t, 0, { aspect: screens["390x844"] });
  sim.setCameraMode("free"); sim.camYaw += 80 * degree; run(60);
  assert.equal(clear(now.own), false, "cut off by the edge");
  talk.face(pell); run(60);
  assert.ok(clear(now.view));
  assert.ok(Math.abs(turned(now)) < 1e-9);
  sim.camYaw = 0; run(60); talk.face(null); run(150); talk.face(pell); run(60);
  assert.ok(Math.abs(turned(now)) < 1e-9, "even with Pip in the way");
});

test("a cut goes straight back to the game's own view, and drawing the same moment again changes nothing", t => {
  const { sim, talk, now, run } = court(t, 0);
  talk.face(pell); run(12);
  const partway = heading(now.view);
  assert.ok(Math.abs(turned(now)) > 5 * degree);
  run(3, 0);
  assert.equal(heading(now.view), partway);
  sim.snapCam = true; run(1);
  assert.equal(now.view, now.own);
});

test("Before is the game's own view at once, paused or not, and coming back to After doesn't swing", t => {
  for (const dt of [0, 1 / 60]) {
    const { talk, now, run } = court(t, 0);
    talk.face(pell); run(60);
    assert.ok(Math.abs(turned(now)) > 30 * degree);
    now.on = false; run(1, dt);
    assert.equal(now.view, now.own);
    now.on = true; run(5);
    assert.equal(now.view, now.own);
  }
});

test("reduced motion keeps the heading too, and moves a phone's picture over more gently", t => {
  const part = (reduced: boolean) => {
    const { sim, talk, now, run, clear } = court(t, 0, { aspect: screens["390x844"] });
    sim.setCameraMode("free"); sim.setSystemReducedMotion(reduced); sim.camYaw += 80 * degree; run(60);
    talk.face(pell); run(10);
    const over = Math.hypot(now.view.look.x - now.own.look.x, now.view.look.z - now.own.look.z);
    run(80);
    assert.ok(clear(now.view));
    assert.ok(Math.abs(turned(now)) < 1e-9);
    return over;
  };
  const gently = part(true);
  assert.ok(gently > 0.1 && gently < part(false) - 0.05);
});

test("with a wall where the picture would be taken from it turns less, and never loses Pip", t => {
  const open = court(t, 0), wall = { minX: pell[0] - 7, maxX: pell[0] - 2.4, minY: 0, maxY: 7, minZ: 4.5, maxZ: 9 };
  open.talk.face(pell); open.run(60);
  const { talk, now, run, pipSeen } = court(t, 0, { wall: [wall] });
  talk.face(pell);
  for (let i = 0; i < 90; i++) {
    const { shown } = run(1);
    assert.ok(pipSeen(now.view), "frame " + i);
    assert.ok(shown.x > wall.maxX || shown.z < wall.minZ || shown.z > wall.maxZ, "outside the wall, frame " + i);
  }
  assert.ok(Math.abs(turned(now)) < Math.abs(turned(open.now)) - 5 * degree);
});
