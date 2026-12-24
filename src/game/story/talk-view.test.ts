import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { CAMERA_LENS, CHASE_CAMERA } from "@/game/camera-lens";
import { ChaseView, pipInView } from "@/game/camera-visibility";
import { buildIntegratedContext } from "@/game/content/review-context";
import { CourseFraming } from "@/game/course-framing";
import { courseFixture } from "@/game/m2-test-fixture";
import { RouteView } from "@/game/route-view";
import type { Aabb } from "@/game/sim";
import { sightlineClear, visualSolidBoxes } from "@/game/view-clip";
import { PLACES } from "./script.ts";
import { compose, TalkView } from "./talk-view.ts";

const context = buildIntegratedContext(), pell = PLACES[0].at;
const screens = { "1280x800": 1280 / 800, "844x390": 844 / 390, "390x844": 390 / 844, "360x640": 360 / 640 };
const phones = { "390x844": 390 / 844, "412x915": 412 / 915, "360x800": 360 / 800 };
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

/** The game's own cameras. Pip stands `away` from somebody, Pell unless it says, and the view looks from behind Pip straight at them, or `aside`. */
function court(t: TestContext, from: number, { away = 1.6, aspect = 1.6, wall = [] as Aabb[], place = PLACES[0], aside = 0 } = {}) {
  const [px, py, pz] = place.at;
  const { sim, input, tick } = courseFixture(place.land as "keep", { x: px + away * Math.sin(from), y: py + 0.58, z: pz + away * Math.cos(from) }, context);
  t.after(() => input.dispose());
  tick([], 3);
  sim.camYaw = sim.moveYaw = from + aside;
  const lens = { fovDeg: CAMERA_LENS.fov, aspect, near: CAMERA_LENS.near, pad: CHASE_CAMERA.nearPlanePad };
  let boxes = [...visualSolidBoxes(sim.solids), ...wall];
  const still = { x: 0, y: 0, z: 0 };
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
  const spots = ({ shown, look }: View) => [sim.player.pos, { x: px, z: pz }].map(({ x, z }) => across(x - shown.x, z - shown.z, heading({ shown, look })));
  const clear = (view: View) => { const [pip, him] = spots(view); return beside(pip, him, aspect * half); };
  const pipSeen = ({ shown, look }: View) => pipInView(shown, look, sim.player.pos, boxes, lens);
  /** Runs a frame at a time, and says how far the picture turned in the quickest of them. */
  const quickest = (frames: number, each = (_: number) => {}) => {
    let most = 0;
    for (let i = 0; i < frames; i++) {
      const before = heading(now.view);
      each(i); run(1);
      most = Math.max(most, Math.abs(wrap(heading(now.view) - before)));
    }
    return most;
  };
  /** A real step of the game, with these keys held. */
  const step = (keys: string[]) => { tick(keys, 1); boxes = [...visualSolidBoxes(sim.solids), ...wall]; };
  /**
   * Runs a frame at a time, and says how much faster than the game's own view the picture turned
   * and moved in the worst of them, and for how many in a row Pip was out of sight in it alone.
   */
  const beyond = (frames: number, each: (i: number) => void) => {
    const most = { turn: 0, move: 0, hidden: 0 }, head = () => ({ ...sim.player.pos, y: sim.player.pos.y + 0.26 });
    const far = (a: View["shown"], b: View["shown"]) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    let hidden = 0;
    for (let i = 0; i < frames; i++) {
      const { own, view } = now;
      each(i); run(1);
      const turn = Math.abs(wrap(heading(now.view) - heading(view))) - Math.abs(wrap(heading(now.own) - heading(own)));
      hidden = sightlineClear(now.own.shown, head(), boxes) && !sightlineClear(now.view.shown, head(), boxes) ? hidden + 1 : 0;
      most.turn = Math.max(most.turn, turn / degree);
      most.move = Math.max(most.move, far(now.view.shown, view.shown) - far(now.own.shown, own.shown));
      most.hidden = Math.max(most.hidden, hidden);
    }
    return most;
  };
  /** Whether anything solid is between the picture and them, at the waist or at the eyes. */
  const theySeen = ({ shown }: View) => [0.35, 0.75].every(up => sightlineClear(shown, { x: px, y: py + up, z: pz }, boxes));
  run(30);
  return { sim, talk, now, run, step, quickest, beyond, clear, pipSeen, theySeen };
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

test("on a phone the first touch of the view during a talk turns it by that touch alone", t => {
  for (const [screen, aspect] of Object.entries(phones)) for (let from = 0; from < 360; from += 30) {
    const { sim, talk, now, run } = court(t, from * degree, { aspect }), drag = 3 * degree;
    talk.face(pell); run(60);
    const settled = heading(now.view);
    sim.camYaw += drag; sim.camManual = 1;
    for (let i = 0; i < 40; i++) { run(1); assert.ok(Math.abs(wrap(heading(now.view) - settled - drag)) < degree, `${screen} from ${from}, frame ${i}`); }
  }
});

test("a camera turn made between two bubbles counts as the player's own, and Smart Follow's doesn't", t => {
  for (const camManual of [1, 0]) {
    const { sim, talk, now, run, clear } = court(t, 0);
    talk.face(pell); run(60);
    sim.player.vel.x = 2; run(40);
    sim.camYaw += 10 * degree; sim.camManual = camManual; run(5);
    sim.player.vel.x = 0; run(60);
    talk.face(pell); run(60);
    if (camManual) assert.equal(now.view, now.own); else assert.ok(clear(now.view));
  }
});

test("Reset camera goes straight behind Pip, and the rest of the talk leaves it there", t => {
  const { talk, now, run, clear } = court(t, 0);
  talk.reset(); talk.face(pell); run(60);
  assert.ok(clear(now.view), "a reset before the talk doesn't count");
  talk.reset(); run(1);
  assert.equal(now.view, now.own);
  talk.face(pell); run(60);
  assert.equal(now.view, now.own, "nor does the next bubble turn it");
  talk.face(null); talk.face(pell); run(60);
  assert.ok(clear(now.view), "a new talk starts afresh");
});

test("on a tall phone, looking all the way up at the wall and back never makes the picture jump", t => {
  for (const [screen, aspect] of Object.entries(phones)) for (let from = 0; from < 360; from += 30) {
    const { sim, talk, run, quickest, pipSeen, now } = court(t, from * degree, { aspect }), swipe = CHASE_CAMERA.restPitch - CHASE_CAMERA.minPitch;
    talk.face(pell); run(60);
    const tilt = (by: number) => quickest(30, () => { sim.camPitch += by / 30; sim.camManual = 1; });
    const most = Math.max(tilt(-swipe), quickest(20), tilt(swipe), quickest(20));
    assert.ok(most < 2.5 * degree, `${screen} from ${from}: ${(most / degree).toFixed(1)} degrees in a frame`);
    assert.ok(pipSeen(now.view));
  }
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

test("with a wall where the picture would be taken from it goes round the other way, and with one on each side it turns less", t => {
  const open = court(t, 0), left = { minX: pell[0] - 7, maxX: pell[0] - 2.4, minY: 0, maxY: 7, minZ: 4.5, maxZ: 9 };
  const right = { ...left, minX: pell[0] + 2.4, maxX: pell[0] + 7 };
  open.talk.face(pell); open.run(60);
  for (const walls of [[left], [left, right]]) {
    const { talk, now, run, quickest, clear, pipSeen } = court(t, 0, { wall: walls });
    talk.face(pell);
    let most = 0;
    for (let i = 0; i < 90; i++) {
      most = Math.max(most, quickest(1));
      const { shown } = now.view;
      assert.ok(pipSeen(now.view), "frame " + i);
      for (const wall of walls) assert.ok(shown.x > wall.maxX || shown.x < wall.minX || shown.z < wall.minZ || shown.z > wall.maxZ, "outside the wall, frame " + i);
    }
    if (walls.length === 1) {
      assert.ok(clear(now.view), "side by side, seen from the other side");
      assert.ok(turned(now) * turned(open.now) < 0);
    } else assert.ok(Math.abs(turned(now)) < Math.abs(turned(open.now)) - 5 * degree);
    talk.face(null);
    most = Math.max(most, quickest(60));
    assert.ok(most < 2.5 * degree, `no faster than usual, there or back: ${(most / degree).toFixed(1)} degrees in a frame`);
    run(60);
    assert.equal(now.view, now.own);
  }
});

test("part way round the longer way, the player's camera, a step away and Before all still win, and nothing jumps", t => {
  const wall = { minX: pell[0] - 7, maxX: pell[0] - 2.4, minY: 0, maxY: 7, minZ: 4.5, maxZ: 9 };
  const part = () => {
    const v = court(t, 0, { wall: [wall] });
    v.talk.face(pell); v.run(14);
    assert.ok(turned(v.now) > 8 * degree && turned(v.now) < 40 * degree, `still on the way: ${turned(v.now) / degree}`);
    return v;
  };
  const drag = part(), before = heading(drag.now.view);
  drag.sim.camYaw -= 25 * degree; drag.sim.camManual = 1; drag.run(1);
  assert.ok(Math.abs(wrap(heading(drag.now.view) - before + 25 * degree)) < 2.5 * degree, "as quick as any other drag");
  assert.ok(drag.quickest(60) < 2.5 * degree);
  const step = part();
  step.sim.player.vel.x = 2;
  assert.ok(step.quickest(100) < 2.5 * degree);
  assert.equal(step.now.view, step.now.own);
  const today = part();
  today.now.on = false; today.run(1);
  assert.equal(today.now.view, today.now.own);
});

test("beside anybody in the opening, however Pip stands, the picture never jumps, and a wall never comes between it and them", t => {
  // From one spot behind Burr the game's own view can't see Pip either.
  let lost = 0;
  for (const place of PLACES) for (const aspect of [screens["390x844"], screens["1280x800"]]) for (const away of [1.2, 2.1]) for (let from = 15; from < 360; from += 30) {
    const { sim, talk, now, quickest, pipSeen, theySeen } = court(t, from * degree, { place, aspect, away });
    const where = `${place.who} in ${place.land}, ${away} away at ${from}, ${aspect > 1 ? "wide" : "tall"}`;
    // Some of these spots are off the edge of the step that Burr stands on.
    if (!sim.player.grounded || Math.abs(sim.player.pos.y - 0.58 - place.at[1]) > 0.1) continue;
    const before = { pip: pipSeen(now.own), they: theySeen(now.own) };
    talk.face(place.at);
    const coming = quickest(60);
    if (before.pip) assert.ok(pipSeen(now.view), where + ": Pip can't be seen"); else lost++;
    if (before.they) assert.ok(theySeen(now.view), where + ": they can't be seen any more");
    talk.face(null);
    const most = Math.max(coming, quickest(45)) / degree;
    assert.ok(most < 2.7, `${where}: ${most.toFixed(1)} degrees in a frame`);
  }
  assert.ok(lost <= 2, `${lost} spots`);
});

/** Somebody, how far away Pip stands and on which side, how far aside the camera looks, and what the player does then. */
type Try = [who: string, land: string, away: number, from: number, aside: number, how: string];
/** Has a talk settle on a wide and on a tall screen, and hands each over with a name for it. */
const each = (t: TestContext, tries: Try[], play: (v: ReturnType<typeof court>, how: string, at: readonly [number, number, number], where: string) => void) => {
  for (const [who, land, away, from, aside, how] of tries) for (const aspect of [screens["1280x800"], screens["390x844"]]) {
    const place = PLACES.find(at => at.who === who && at.land === land)!, v = court(t, from * degree, { place, away, aspect, aside: aside * degree });
    v.talk.face(place.at); v.run(75);
    play(v, how, place.at, `${who} in ${land}, ${away} away at ${from}, ${aside} aside, ${how}, ${aspect > 1 ? "wide" : "tall"}`);
  }
};
/** The game's own camera goes round things at 4.8 radians a second. */
const round = 4.8 / 60 / degree + 0.01;

// In each of these something solid stands between the picture of the two and the game's own.
test("walking off past a wall, a block or a step, the picture comes home with Pip and never cuts", t => each(t, [
  ["pell", "keep", 1.6, 0, 0, "S"], ["quince", "keep", 1.1, 100, 0, "SA"], ["quince", "keep", 1.1, 300, 0, "S"],
  ["handsel", "keep", 1.1, 60, 25, "SA"], ["handsel", "keep", 1.6, 80, 0, "SA"], ["handsel", "keep", 1.1, 60, 0, "SD"],
  ["gran", "meadow", 1.6, 200, 0, "SA"], ["gran", "meadow", 1.1, 180, 0, "SD"], ["handsel", "meadow", 1.1, 260, 0, "SA"], ["handsel", "meadow", 1.6, 240, 0, "SD"],
  ["burr", "meadow", 1.1, 20, 25, "SA"], ["burr", "meadow", 2.1, 340, 25, "S"], ["burr", "meadow", 1.6, 40, 25, "WA"],
], ({ sim, talk, now, step, beyond }, how, [x, , z], where) => {
  const most = beyond(90, i => {
    step(i < 60 ? [...how].map(key => "Key" + key) : []);
    if (Math.hypot(sim.player.pos.x - x, sim.player.pos.z - z) > 3) talk.face(null);
  });
  assert.ok(most.turn < round, `${where}: ${most.turn.toFixed(1)} degrees in a frame`);
  assert.ok(most.move < 1, `${where}: ${most.move.toFixed(1)} units in a frame`);
  assert.ok(most.hidden <= 6, `${where}: Pip out of sight for ${most.hidden} frames`);
  assert.equal(now.view, now.own, where);
}));

test("turning or tilting the camera into something during a talk never cuts the picture either", t => each(t, [
  ["handsel", "keep", 1.1, 140, -25, "drag left"], ["handsel", "keep", 1.1, 220, 0, "flick right"], ["quince", "keep", 1.6, 320, 0, "tilt down"],
  ["gran", "meadow", 2.1, 180, 0, "drag left"], ["gran", "meadow", 1.1, 220, 0, "tilt down"], ["handsel", "meadow", 2.1, 220, 0, "drag left"], ["handsel", "meadow", 1.6, 200, 25, "tilt down"],
  ["burr", "meadow", 2.1, 20, 0, "drag left"], ["burr", "meadow", 1.1, 100, 0, "flick left"], ["burr", "meadow", 1.6, 80, 0, "tilt up"],
], ({ sim, beyond }, how, _, where) => {
  const [what, way] = how.split(" "), sign = way === "left" || way === "up" ? 1 : -1, hand = { drag: 2, flick: 7, tilt: 0 }[what]!;
  const most = beyond(90, i => {
    if (what === "tilt" && i < 30) sim.camPitch = Math.max(CHASE_CAMERA.minPitch, Math.min(CHASE_CAMERA.maxPitch, sim.camPitch + sign * 0.03));
    else if (hand && i < (what === "drag" ? 25 : 12)) sim.camYaw += sign * hand * degree;
    else return;
    sim.camManual = 1;
  });
  assert.ok(most.turn < round + hand, `${where}: ${most.turn.toFixed(1)} degrees in a frame`);
  assert.ok(most.move < 1, `${where}: ${most.move.toFixed(1)} units in a frame`);
  assert.ok(most.hidden <= 6, `${where}: Pip out of sight for ${most.hidden} frames`);
}));

test("a post or a waist-high rail close to Pip on a phone never hides Pip", t => {
  const aspect = screens["390x844"], open = court(t, 0, { aspect });
  open.talk.face(pell); open.run(60);
  const { shown } = open.now.view, { pos } = open.sim.player;
  // A quarter of the way from Pip to where the picture would be taken from.
  const [x, y, z] = [pos.x + 0.25 * (shown.x - pos.x), pos.y + 0.25 * (shown.y - pos.y), pos.z + 0.25 * (shown.z - pos.z)];
  for (const [what, minY, maxY] of [["post", 0, 7], ["rail", y - 0.12, y + 0.12]] as const) {
    const { talk, now, run, pipSeen } = court(t, 0, { aspect, wall: [{ minX: x - 0.12, maxX: x + 0.12, minY, maxY, minZ: z - 0.12, maxZ: z + 0.12 }] });
    assert.ok(pipSeen(now.view), "before he talks");
    talk.face(pell);
    for (let i = 0; i < 90; i++) { run(1); assert.ok(pipSeen(now.view), `${what}, frame ${i}`); }
  }
});
