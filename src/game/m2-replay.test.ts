import assert from "node:assert/strict";
import { test } from "node:test";
import { LEGACY_M1_CREST_IDS, M2_CREST_MANIFEST } from "@/game/catalog";
import { contextCue } from "@/game/hud-model";
import { lessonText } from "@/game/lessons";
import { checkReplay, runReplay, type ReplayV2, type Snapshot } from "@/game/diagnostics";
import { signedM2 } from "@/game/graybox-freeze";
import { LEVELS } from "@/game/levels";
import {
  m2Campaign, m2Courtyard, m2Entry, m2LongPractice, m2Lookout, m2SummitPortal, m2TimberTrail, m2WallPractice,
} from "@/game/m2-routes";
import { memoryStorage } from "@/game/m2-test-fixture";
import { SAVE_KEY, Sim } from "@/game/sim";
import { useHud } from "@/game/store";

const memory = new Map<string, string>();
Object.assign(globalThis, {
  window: new EventTarget(),
  document: new EventTarget(),
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, value); },
    removeItem: (key: string) => { memory.delete(key); },
  },
});

test("SK-R01: a new player sees the direction cue, walks the west fountain bypass and enters at zero crests", () => {
  let cue = false;
  let west = false;
  const end = runReplay(m2Entry, (s) => {
    if (useHud.getState().tip === "Meadow Rise · look for the green gate with leaves." && s.z < 8) cue = true;
    if (s.course === "keep" && s.x < -2 && s.z >= 8.3 && s.z <= 11.7) west = true;
  });
  assert.ok(cue && west);
  assert.equal(end.course, "meadow");
  assert.deepEqual(end.found, []);
});

test("SK-R02, SK-R04 and MR-R02: input-only routes earn the three new crests from empty saves", () => {
  const cases = [
    [m2Courtyard, "keep-courtyard", []], [m2Lookout, "keep-lookout", [8, 9, 10]],
    [m2TimberTrail, "meadow-mastery", [15, 17, 18, 19, 20]],
  ] as const;
  for (const [route, id, supports] of cases) {
    const visited = new Set<number>();
    const end = runReplay(route, ({ support, course }) => {
      if (course === route.expected.course) visited.add(support);
    });
    assert.deepEqual(end.found, [id]);
    assert.deepEqual(end.durableFound, [id]);
    assert.ok(supports.every((support) => visited.has(support)), id);
    assert.deepEqual(new Sim().snapshot().durableFound, [id]);
  }
});

test("SK-R05 and SK-R06 are reachable from the title without any pose or progress injection", () => {
  const cases: [ReplayV2, string][] = [
    [m2LongPractice, "Long-jump practice complete"], [m2WallPractice, "Wall-kick practice complete"],
  ];
  for (const [route, expectedCue] of cases) {
    let previous: string | null = null;
    let times = 0;
    const end = runReplay(route, (_s, _n, sim) => {
      if (sim.practiceCue === expectedCue && previous !== expectedCue) times++;
      previous = sim.practiceCue;
    });
    assert.equal(times, 1, expectedCue);
    assert.deepEqual(end.found, []);
    assert.equal(memory.has(SAVE_KEY), false);
  }
});

test("two walls, two pads and three lookout steps have the signed contacts in order", () => {
  const contacts: number[] = [];
  runReplay(m2WallPractice, (state, tick) => {
    const jump = m2WallPractice.tickInputs[tick - 1].keys.includes("Space");
    if (jump && state.action === "wall" && contacts.at(-1) !== state.wall) contacts.push(state.wall);
  });
  assert.deepEqual(contacts, [13, 14]);
  const supports = (route: ReplayV2) => {
    const ground = new Set<number>();
    runReplay(route, ({ grounded, support }) => {
      if (grounded) ground.add(support);
    });
    return [...ground];
  };
  assert.deepEqual(supports(m2Lookout), [0, 8, 9, 10]);
  assert.deepEqual(supports(m2LongPractice), [0, 11, 12]);
  const launch = m2LongPractice.tickInputs.findIndex((t) => t.keys.includes("ShiftLeft"));
  assert.ok(launch > 0);
  const miss = runReplay({
    ...m2LongPractice,
    tickInputs: [
      ...m2LongPractice.tickInputs.slice(0, launch), { keys: ["KeyW"] },
      ...Array.from({ length: 80 }, () => ({ keys: [] })),
    ],
  });
  assert.equal(miss.support, 0);
  assert.ok(miss.grounded && miss.z > 14.1 && miss.z < 15.9);
  assert.equal(memory.has(SAVE_KEY), false);
});

test("MR-R05: the earned summit portal returns to the exact Skykeep spawn and resets only the run", () => {
  const ranks = new Set<number>();
  const end = runReplay(m2SummitPortal, (s, _, sim) => {
    if (s.course === "meadow") ranks.add(s.checkpointRank);
    if (s.course === "keep" && s.found.includes("meadow-summit")) assert.equal(sim.camYaw, 0);
  });
  assert.ok(ranks.has(1) && ranks.has(2));
  assert.deepEqual([end.x, end.y, end.z], [0, 2.1, 16]);
  assert.equal(end.course, "keep");
  assert.equal(end.checkpointRank, 0);
  assert.equal(end.coins, 0);
  assert.deepEqual(end.durableFound, ["meadow-summit"]);
});

test("the summit run teaches each jump before its landing and points home, then onward", () => {
  const visible = new Map<string, number>();
  const end = runReplay(m2SummitPortal, (s) => {
    if (s.course !== "meadow" || s.mode !== "play") return;
    const text = contextCue(useHud.getState())?.text;
    if (!text) return;
    if (s.checkpointRank === 0 && /summit/i.test(text)) visible.set("goal", 1);
    if (s.checkpointRank === 1 && s.z > 2 && text === lessonText("jump-hold", "key")) {
      visible.set("hop", (visible.get("hop") ?? 0) + 1);
    }
    if (s.checkpointRank >= 1 && s.z > -5 && text === lessonText("chain", "key")) {
      visible.set("chain", (visible.get("chain") ?? 0) + 1);
    }
    if (s.found.includes("meadow-summit") && /ring.*gem.*Skykeep/i.test(text)) visible.set("portal", 1);
  });
  assert.ok(visible.has("goal"), "Meadow entry gives the player a goal");
  assert.ok((visible.get("hop") ?? 0) >= 45, "the first checkpoint must leave the jump instruction readable");
  assert.ok((visible.get("chain") ?? 0) >= 25, "the chain instruction arrives before the next terrace");
  assert.ok(visible.has("portal"), "continuing at the summit explains the new return ring");
  assert.equal(end.course, "keep");
  assert.match(contextCue(useHud.getState())?.text ?? "", /Ring Isles/);
  const reopened = new Sim();
  reopened.start();
  assert.match(contextCue(useHud.getState())?.text ?? "", /Ring Isles/);
});

test("the deterministic M2 campaign earns and reloads all 11 unique crests through real gates", () => {
  const result = checkReplay(m2Campaign);
  assert.equal(result.ok, true, JSON.stringify(result));
  const earned = new Map<string, { n: number; reds: number }>();
  let previous: Snapshot | undefined;
  const visits: { course: string; count: number }[] = [];
  const end = runReplay(m2Campaign, (s, n) => {
    if (previous && previous.course === "keep" && s.course !== "keep") {
      const door = LEVELS.keep.doors.find((door) => door.course === s.course);
      assert.ok(door && previous.found.length >= door.need);
      visits.push({ course: s.course, count: previous.found.length });
    }
    for (const id of s.found) {
      if (earned.has(id)) continue;
      assert.equal(s.mode, "crest");
      assert.ok(s.durableFound.includes(id), id);
      earned.set(id, { n, reds: s.reds });
    }
    previous = s;
  });
  assert.deepEqual(visits, [
    { course: "meadow", count: 0 }, { course: "meadow", count: 1 }, { course: "meadow", count: 3 },
    { course: "clouds", count: 4 }, { course: "ember", count: 6 }, { course: "meadow", count: 10 },
  ]);
  assert.deepEqual(new Set(earned.keys()), new Set(M2_CREST_MANIFEST));
  assert.deepEqual([...earned].filter(([id]) => (LEGACY_M1_CREST_IDS as readonly string[]).includes(id)).map(([, e]) => e.n),
    [583, 1463, 1941, 2682, 3809, 4200, 5077, 5389]);
  for (const id of ["meadow-reds", "clouds-reds", "ember-reds"]) assert.equal(earned.get(id)?.reds, 8, id);
  assert.equal(end.saveWarning, null);
  assert.deepEqual(new Sim().snapshot().durableFound, end.found);
});

test("all 14 signed M2 fixtures pass on disposable storage and reload from the store they wrote", () => {
  const before = JSON.stringify([...memory]);
  for (const [name, route] of signedM2.routes) {
    const result = checkReplay(route, signedM2.context, memoryStorage);
    assert.ok(result.ok, `${name}: ${result.ok ? "" : result.reason}`);
    assert.ok(result.storage, `${name}: the run's store is returned for reload`);
    const reload = new Sim(result.storage, undefined, signedM2.context).snapshot();
    assert.equal(reload.mode, "title", name);
    assert.deepEqual(reload.durableFound, result.snapshot.durableFound, name);
  }
  assert.equal(JSON.stringify([...memory]), before, "no fixture touched the shared localStorage");
});
