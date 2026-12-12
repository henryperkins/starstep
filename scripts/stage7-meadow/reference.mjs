// Run with the SIGNED register hook. A different process from the WebGL client.
import { createHash } from "node:crypto";
import { runReplay } from "@/game/diagnostics";
import * as routes from "@/game/m2-routes";
import { replayDigest } from "@/game/replay-recording";
import { Sim, SAVE_KEY } from "@/game/sim";
import { paths, shots } from "./routes.mjs";

const storage = new Map();
Object.assign(globalThis, {
  window: new EventTarget(),
  document: new EventTarget(),
  localStorage: {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: (k) => storage.delete(k),
  },
});
const hash = (data) => createHash("sha256").update(data).digest("hex");
const result = {};
for (const [route, input] of Object.entries(paths(routes))) {
  let prior;
  const states = [],
    events = [],
    trace = [],
    frameHashes = {};
  const end = runReplay(input, (s, tick, sim) => {
    const serialized = JSON.stringify(sim.replayState());
    states.push(serialized);
    if (shots[route][tick]) frameHashes[tick] = hash(serialized);
    const row = {
      tick,
      support: s.support,
      x: s.x,
      y: s.y,
      z: s.z,
      vz: s.vz,
      action: s.action,
      grounded: s.grounded,
      health: s.health,
      course: s.course,
      mode: s.mode,
      coins: s.coins,
      mastery: s.masteryQualified,
      found: s.found,
      durable: s.durableFound,
    };
    const key = JSON.stringify([
      s.course,
      s.mode,
      s.support,
      s.health,
      s.coins,
      s.found,
      s.durableFound,
      s.masteryQualified,
    ]);
    if (key !== prior || tick === input.tickInputs.length) events.push(row);
    prior = key;
    if (s.course === "meadow" && (!["hedge", "west"].includes(route) || tick >= 911))
      trace.push(row);
  });
  const save = localStorage.getItem(SAVE_KEY);
  const reloaded = new Sim().snapshot().durableFound;
  const summary = {
    ticks: states.length,
    digest: replayDigest(input.tickInputs),
    stateHash: hash(states.join("\n")),
    end,
    save,
    reloaded,
    frameHashes,
  };
  result[route] = { input, events, trace, summary, states };
}
process.stdout.write(JSON.stringify(result));
