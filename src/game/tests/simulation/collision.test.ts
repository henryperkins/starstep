import assert from "node:assert/strict";
import { before, test } from "node:test";
import { emberRoute } from "@/game/ember-route";
import { Input } from "@/game/input";
import { TUNE, type Sim } from "@/game/sim";

const memory = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, value); },
    removeItem: (key: string) => { memory.delete(key); },
    clear: () => memory.clear(),
    key: () => null,
    length: 0,
  },
  window: { addEventListener() {}, removeEventListener() {} },
  document: { addEventListener() {}, removeEventListener() {} },
});

let runReplay: typeof import("@/game/diagnostics").runReplay;
let SimClass: typeof import("@/game/sim").Sim;

before(async () => {
  runReplay = (await import("@/game/diagnostics")).runReplay;
  SimClass = (await import("@/game/sim")).Sim;
});

type Box = { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };

function bodyOf(sim: Sim): Box {
  const p = sim.player.pos;
  return {
    minX: p.x - TUNE.halfX, maxX: p.x + TUNE.halfX,
    minY: p.y - TUNE.halfY, maxY: p.y + TUNE.halfY,
    minZ: p.z - TUNE.halfX, maxZ: p.z + TUNE.halfX,
  };
}

function penetration(b: Box, a: Box) {
  const px = Math.min(b.maxX, a.maxX) - Math.max(b.minX, a.minX);
  const py = Math.min(b.maxY, a.maxY) - Math.max(b.minY, a.minY);
  const pz = Math.min(b.maxZ, a.maxZ) - Math.max(b.minZ, a.minZ);
  if (px <= 0 || py <= 0 || pz <= 0) return null;
  const depth = Math.min(px, py, pz);
  const axis = px <= py && px <= pz ? "x" : py <= pz ? "y" : "z";
  return { depth, axis };
}

function centerInside(sim: Sim, a: Box) {
  const p = sim.player.pos;
  return p.x > a.minX && p.x < a.maxX && p.y > a.minY && p.y < a.maxY && p.z > a.minZ && p.z < a.maxZ;
}

type Sample = {
  tick: number; course: string; solid: number; depth: number; axis: string;
  action: string; grounded: boolean; support: number; wall: number;
  centerInside: boolean;
};

function campaignContacts() {
  const samples: Sample[] = [];
  runReplay(emberRoute, (snapshot, tick, sim) => {
    if (snapshot.mode !== "play") return;
    const body = bodyOf(sim);
    sim.colliders.forEach((solid, index) => {
      const hit = penetration(body, solid);
      if (!hit || hit.depth <= 0.05) return;
      samples.push({
        tick, course: snapshot.course, solid: index, depth: hit.depth, axis: hit.axis,
        action: sim.player.action, grounded: sim.player.grounded, support: snapshot.support,
        wall: snapshot.wall, centerInside: centerInside(sim, solid),
      });
    });
  });
  const episodes: Sample[][] = [];
  for (const sample of samples) {
    const open = episodes.at(-1);
    const prev = open?.at(-1);
    if (open && prev && prev.course === sample.course && prev.solid === sample.solid && sample.tick === prev.tick + 1) {
      open.push(sample);
    } else episodes.push([sample]);
  }
  return episodes.map((ticks) => {
    const first = ticks[0];
    const peak = Math.max(...ticks.map((tick) => tick.depth));
    const center = ticks.some((tick) => tick.centerInside);
    let kind = "harmless numerical contact";
    if (center) kind = "embedding";
    else if (ticks.length > 2) kind = "persistent overlap";
    else if (peak > 0.25) kind = "deep overlap";
    return {
      course: first.course, solid: first.solid, first: first.tick, last: ticks.at(-1)!.tick,
      ticks: ticks.length, peak, axis: first.axis, action: first.action,
      grounded: first.grounded, support: first.support, wall: first.wall, kind,
    };
  });
}

test("recorded campaign overlaps are brief numerical contacts, not embeddings", () => {
  const episodes = campaignContacts();
  assert.equal(episodes.length, 13, JSON.stringify(episodes, null, 2));
  for (const episode of episodes) {
    assert.equal(episode.kind, "harmless numerical contact", JSON.stringify(episode));
    assert.ok(episode.ticks <= 2);
    assert.ok(episode.peak <= 0.22);
  }
  const deepest = episodes.reduce((best, episode) => episode.peak > best.peak ? episode : best);
  assert.ok(Math.abs(deepest.peak - 0.21218466059201724) < 1e-9);
  assert.equal(deepest.course, "meadow");
  assert.equal(deepest.solid, 6);
});

function play(course: "keep" | "meadow" | "clouds" | "ember" = "keep") {
  memory.clear();
  const sim = new SimClass();
  const input = new Input();
  sim.start();
  if (course !== "keep") sim.load(course, false);
  const tick = (keys: string[] = [], count = 1) => {
    for (let n = 0; n < count; n++) {
      input.setOverride(keys);
      input.beginFrame();
      sim.step(1 / 60, true, input);
      input.clearEdges();
    }
  };
  return { sim, input, tick };
}

function deepest(sim: Sim) {
  const body = bodyOf(sim);
  let depth = 0;
  let inside = false;
  for (const solid of sim.colliders) {
    const hit = penetration(body, solid);
    if (hit) depth = Math.max(depth, hit.depth);
    if (centerInside(sim, solid)) inside = true;
  }
  return { depth, inside };
}

test("a fast dive into the keep fountain stops and bonks", () => {
  const { sim, tick } = play();
  sim.player.pos.x = 0;
  sim.player.pos.y = 0.58;
  sim.player.pos.z = 6.2;
  sim.player.vel.z = TUNE.diveSpeed;
  sim.player.grounded = true;
  sim.player.action = "dive";
  let bonked = false;
  const action = () => sim.player.action as string;
  for (let n = 0; n < 20; n++) {
    tick([]);
    if (action() === "bonk") bonked = true;
    const contact = deepest(sim);
    assert.equal(contact.inside, false);
    assert.ok(contact.depth < 0.25, String(contact.depth));
  }
  assert.equal(bonked, true);
  assert.ok(sim.player.pos.z > 7.2, String(sim.player.pos.z));
  assert.ok(sim.player.pos.z < 8.2, String(sim.player.pos.z));
});

test("a ground pound onto the keep floor does not remain embedded", () => {
  const { sim, tick } = play();
  sim.player.pos.x = 7;
  sim.player.pos.y = 4;
  sim.player.pos.z = 18;
  sim.player.vel.y = TUNE.poundV;
  sim.player.grounded = false;
  sim.player.action = "pound";
  tick([], 40);
  const contact = deepest(sim);
  assert.equal(contact.inside, false);
  assert.ok(contact.depth <= 0.05, String(contact.depth));
  assert.equal(sim.player.grounded, true);
});

test("a diagonal approach into the fountain corner does not embed or tunnel", () => {
  const { sim, tick } = play();
  sim.player.pos.x = 2.4;
  sim.player.pos.y = 0.58;
  sim.player.pos.z = 7.2;
  sim.player.vel.x = -4.3;
  sim.player.vel.z = 6.8;
  sim.player.grounded = true;
  let flips = 0;
  let prevX = Math.sign(sim.player.vel.x);
  let prevZ = Math.sign(sim.player.vel.z);
  for (let n = 0; n < 24; n++) {
    tick([]);
    assert.equal(deepest(sim).inside, false);
    const sx = Math.sign(sim.player.vel.x);
    const sz = Math.sign(sim.player.vel.z);
    if (sx !== 0 && sx !== prevX) flips++;
    if (sz !== 0 && sz !== prevZ) flips++;
    if (sx !== 0) prevX = sx;
    if (sz !== 0) prevZ = sz;
  }
  assert.ok(flips <= 2, String(flips));
  assert.ok(sim.player.pos.x > -1.7, String(sim.player.pos.x));
  assert.ok(sim.player.pos.z < 11.7, String(sim.player.pos.z));
  assert.ok(sim.player.pos.z > 7.2, String(sim.player.pos.z));
});

test("a jump into the ember vault lip stops upward", () => {
  const { sim, tick } = play("ember");
  sim.player.pos.x = 0;
  sim.player.pos.y = 4.5;
  sim.player.pos.z = -34.2;
  sim.player.vel.y = 12;
  sim.player.grounded = false;
  sim.player.action = "jump";
  let rising = false;
  let stopped = false;
  for (let n = 0; n < 20; n++) {
    const before = sim.player.vel.y;
    tick([]);
    if (before > 1) rising = true;
    if (rising && sim.player.vel.y <= 0) stopped = true;
    assert.equal(deepest(sim).inside, false);
  }
  assert.equal(rising, true);
  assert.equal(stopped, true);
  assert.ok(sim.player.pos.y < 5.5, String(sim.player.pos.y));
});

test("a fatal fall and a course restart clear velocity and do not leave an overlap", () => {
  const { sim, tick } = play();
  sim.player.pos.y = sim.level.killY - 1;
  sim.player.vel.y = -26;
  sim.player.vel.x = 4;
  sim.player.health = 2;
  sim.player.grounded = false;
  tick([]);
  assert.equal(sim.player.health, 8);
  assert.equal(sim.player.vel.x, 0);
  assert.equal(sim.player.vel.z, 0);
  assert.equal(deepest(sim).inside, false);
  sim.player.pos.x = 0;
  sim.player.pos.y = 0.5;
  sim.player.pos.z = 10;
  sim.player.vel.x = 5;
  sim.player.vel.y = 3;
  assert.equal(deepest(sim).inside, true);
  sim.restart();
  assert.equal(sim.player.vel.x, 0);
  assert.equal(sim.player.vel.y, 0);
  assert.equal(sim.player.action, "idle");
  assert.equal(deepest(sim).inside, false);
  assert.equal(sim.level.id, "keep");
});
