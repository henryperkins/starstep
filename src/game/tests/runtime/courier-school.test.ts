import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { ALL_STAMPS, COURIER_KEY, stampBit } from "@/game/courier-record";
import { BELL, CourierSchool } from "@/game/courier-school";
import { type MovementFact, type Stamp, STAMPS, stampNames } from "@/game/courier-moves";
import { V2_KEY } from "@/game/save-v2";
import { cueVisible } from "@/game/hud-model";
import { useHud } from "@/game/store";
import { memoryStorage } from "@/game/test-fixture";
import { A, C, D, F, J, S, W, kicks, longJump, runway, station, support, type Station } from "@/game/tests/simulation/courier-inputs";

function open(q: Station, storage = memoryStorage()) {
  const calls: string[] = [];
  const school = new CourierSchool(q.sim, storage, {
    bell: () => calls.push("bell"), ferry: kind => calls.push(kind), stamp: () => calls.push("stamp"),
  });
  let practice = q.sim.practiceInstance;
  const seen: Stamp[] = [], live: string[] = [];
  let last = useHud.getState().stamp, before = q.sim.announcement;
  const observe = () => {
    school.afterStep(q.sim, practice);
    practice = q.sim.practiceInstance;
    const { stamp, announcement } = useHud.getState();
    if (stamp && stamp !== last) seen.push(stamp.id);
    if (announcement && announcement !== before && /stamped|practice complete/i.test(announcement.text)) live.push(announcement.text);
    last = stamp;
    before = announcement;
  };
  q.observers.push(observe);
  const supply = (...facts: MovementFact[]) => {
    q.sim.motionLog!.push(...facts);
    observe();
  };
  return { ...q, school, calls, seen, live, supply };
}

function begin(t: TestContext, ...args: Parameters<typeof station>) {
  const q = open(station(...args));
  t.after(() => q.input.dispose());
  return q;
}

const actual: Record<Stamp, (alternate: boolean) => [Station, (q: Station) => void]> = {
  high: () => [station(9, 14, 14.5), q => { q.tick([W], 8); q.tick([W, J], 6); q.until(() => q.p.grounded, [W]); }],
  long: alt => [alt ? station(83, 28.6, 24.5) : station(11, 19.5, 17), q => longJump(q, alt)],
  wall: alt => [alt ? station(21, 44, -6) : station(0, 19.8, 1.5), q => kicks(q, alt, alt ? D : A)],
  triple: () => [station(21, 37.6, 10.6), q => runway(q, 3)],
  back: () => [station(75, 33.6, -3.8), q => {
    q.tick([S], 10); q.tick([], 10); q.tick([C, J]); q.until(() => q.p.grounded, [W, J]);
  }],
  pound: () => [station(75, 33.6, -3.8), q => {
    q.tick([J], 6); q.until(() => q.p.vel.y < 0 && q.p.pos.y < 1.24); q.tick([C]);
  }],
  dive: () => [station(84, 28.6, 17), q => {
    q.tick([W], 38); q.tick([J, W], 21); q.tick([W, F]); q.until(() => q.p.grounded, [W]);
  }],
  ledge: alt => [alt ? station(21, 25.7, -2.4) : station(0, -20.2, 22.7), q => {
    if (alt) q.tick([W], 15);
    q.tick([W, J], 32); q.until(() => q.p.grounded, [W]);
  }],
  climb: alt => [alt ? station(21, 29.5, -5) : station(0, -21, 7.4), q => {
    q.until(() => q.p.action === "climb", [W]); q.until(() => q.p.grounded, [W]);
  }],
};

for (const id of STAMPS) test(`one visible ${stampNames[id]} award and one live update across both routes and reload`, () => {
  for (const first of [false, true]) {
    const storage = memoryStorage();
    for (const [order, route] of [first, !first, first].entries()) {
      const [station, play] = actual[id](route);
      const q = open(station, storage);
      try {
        play(q);
        const hud = useHud.getState();
        assert.equal(q.school.view.mask, stampBit(id), q.position());
        assert.deepEqual(q.seen, order === 0 ? [id] : []);
        assert.equal(q.live.length, order === 0 ? 1 : 0);
        assert.equal(q.calls.includes("bell"), false);
        if (id === "wall") assert.ok(!cueVisible(hud), "the regular cue lane is hidden in flight");
        if (id === "long" && route && !order) assert.equal(hud.stamp?.text, "Long jump stamped");
        if (!route && (id === "wall" || id === "long")) {
          const message = id === "long" ? "Long-jump practice complete" : "Wall-kick practice complete";
          if (order) assert.equal(hud.practiceCue, message);
          else {
            assert.equal(hud.stamp?.text, message);
            assert.equal(hud.practiceCue, null);
            assert.ok(q.live[0].includes(message));
            q.tick([], 140);
            assert.ok(q.p.grounded);
            assert.equal(useHud.getState().practiceCue, null);
            assert.equal(useHud.getState().stamp, null);
            assert.equal(q.live.length, 1);
          }
        }
      } finally {
        q.input.dispose();
      }
    }
  }
});

test("same-text stale practice and unrelated simultaneous practice both survive", t => {
  for (const simultaneous of [false, true]) {
    const q = begin(t, 21, 44, -6);
    if (simultaneous) {
      q.sim.practiceCue = "Long-jump practice complete";
      q.sim.practiceInstance++;
    } else q.sim.practiceCue = "Wall-kick practice complete";
    q.supply({ kind: "kick", support: support(77) }, { kind: "kick", support: support(78) });
    assert.equal(q.seen.length, 1);
    assert.equal(q.live.length, 1);
    assert.equal(useHud.getState().stamp?.text, "Wall kick stamped");
    assert.equal(q.sim.practiceCue, simultaneous ? "Long-jump practice complete" : "Wall-kick practice complete");
  }
});

test("a ninth stamp rings once, then a reload keeps the flag state in silence", () => {
  const storage = memoryStorage();
  for (const [i, id] of STAMPS.entries()) {
    const [start, play] = actual[id](false);
    const q = open(start, storage);
    play(q);
    assert.equal(q.school.view.mask, (1 << (i + 1)) - 1);
    assert.equal(q.calls.filter(c => c === "bell").length, i === 8 ? 1 : 0);
    assert.equal(q.school.view.graduation < 2, i === 8);
    q.input.dispose();
  }
  const again = open(station(21, 36, 8), storage);
  again.tick([], 90);
  assert.equal(again.school.view.mask, ALL_STAMPS);
  assert.ok(again.school.view.graduation > 2);
  assert.deepEqual(again.calls, []);
  assert.deepEqual(again.live, []);
  again.input.dispose();
});

test("a reduced-motion ninth stamp still sounds once and goes straight to the standing result", t => {
  const storage = memoryStorage();
  storage()!.setItem(COURIER_KEY, JSON.stringify({ v: 1, mask: ALL_STAMPS ^ stampBit("long") }));
  const q = open(station(83, 28.6, 24.5), storage);
  t.after(() => q.input.dispose());
  q.sim.setSystemReducedMotion(true);
  longJump(q, true);
  assert.equal(q.school.view.mask, ALL_STAMPS);
  assert.deepEqual(q.calls, ["bell"]);
  assert.ok(q.school.view.graduation > 2 && q.school.view.bell > 2);
});

test("the bell requires a jump into its mouth, once per contact. A ferry ride can sound without an award", t => {
  const q = begin(t, 79, BELL.x, BELL.z);
  q.tick([], 80);
  assert.deepEqual(q.calls, []);
  for (let i = 1; i <= 2; i++) {
    q.tick([J], 18);
    q.until(() => q.p.grounded);
    q.tick([], 32);
    assert.equal(q.calls.length, i);
    q.on(79);
  }
  assert.deepEqual(q.calls, ["bell", "bell"]);
  assert.deepEqual(q.seen, []);
  const f = begin(t, 33, 21.2, -9.6, "free", 1.55);
  f.tick([W], 11);
  f.tick([W, J], 13);
  f.until(() => f.p.grounded, [W]);
  f.tick([], 300);
  f.on(86);
  assert.equal(f.calls.filter(c => c === "board").length, 1);
  assert.ok(f.calls.includes("turn"));
  assert.deepEqual(f.seen, []);
});

test("restart and a visit to another course both clear a half pair", t => {
  for (const mode of ["restart", "leave"]) {
    const q = begin(t, 21, 44, -6);
    q.supply({ kind: "kick", support: support(77) });
    q.sim.load(mode === "leave" ? "meadow" : "keep");
    q.tick();
    if (mode === "leave") { q.sim.load("keep"); q.tick(); }
    q.supply({ kind: "kick", support: support(78) });
    assert.equal(q.school.view.mask, 0);
  }
});

test("with and without the observer, the same inputs give byte-identical replay state and campaign writes at each tick", () => {
  function run(id: Stamp, alternate: boolean, observe: boolean) {
    const [q, play] = actual[id](alternate);
    const { sim, storage } = q;
    q.observers.length = 0;
    sim.motionLog = undefined;
    // Deliberately share the campaign's origin so any cross-write is observable.
    const school = observe ? new CourierSchool(sim, () => ({
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => { storage.set(key, value); },
    })) : null;
    const frames: string[] = [];
    let practice = sim.practiceInstance;
    q.observers.push(() => {
      school?.afterStep(sim, practice);
      practice = sim.practiceInstance;
      frames.push(JSON.stringify([sim.replayState(), storage.get(V2_KEY)]));
    });
    try {
      play(q);
      if (id === "high") {
        // Continue up the step to collect and save the real Lookout crest.
        q.tick([W], 13);
        assert.ok(storage.has(V2_KEY));
      }
      assert.equal(storage.has(COURIER_KEY), observe);
      assert.ok([...storage.keys()].every(key => key === V2_KEY || key === COURIER_KEY));
      if (school) assert.equal(school.view.mask, stampBit(id));
      return frames;
    } finally { q.input.dispose(); }
  }

  for (const id of STAMPS) for (const alternate of [false, true]) {
    const expected = run(id, alternate, false), withSchool = run(id, alternate, true);
    assert.equal(expected.length, withSchool.length);
    for (const [i, state] of expected.entries()) {
      assert.ok(state === withSchool[i], `${id} diverged at tick ${i + 1}`);
    }
  }
});

test("a fast Pound followed by Backflip rings and announces the ninth stamp before an immediate restart", t => {
  const storage = memoryStorage();
  const mask = ALL_STAMPS ^ stampBit("pound") ^ stampBit("back");
  storage()!.setItem(COURIER_KEY, JSON.stringify({ v: 1, mask }));
  const q = open(station(75, 33.6, -3.8), storage);
  t.after(() => q.input.dispose());
  q.tick([J], 12);
  q.tick([C]);
  q.until(() => q.p.grounded);
  assert.deepEqual(q.seen, ["pound"]);
  q.tick([], 32);
  q.tick([S], 10);
  q.tick([], 10);
  q.tick([C, J]);
  q.until(() => q.p.grounded, [W, J]);
  q.on(74);
  assert.equal(q.school.view.mask, ALL_STAMPS);
  assert.deepEqual(q.seen, ["pound", "back"]);
  assert.equal(q.live.length, 2);
  assert.deepEqual(q.calls, ["stamp", "bell"]);
  assert.equal(q.school.view.graduation, 0);
  q.sim.restart();
  q.school.visit(q.sim);
  q.tick([], 130);
  assert.equal(q.school.view.mask, ALL_STAMPS);
  assert.deepEqual(q.calls, ["stamp", "bell"]);
  assert.deepEqual(q.seen, ["pound", "back"]);
});
