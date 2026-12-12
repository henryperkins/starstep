import { runReplay } from "../../../../src/game/diagnostics.ts";
import { m2Entry, m2TimberTrail } from "../../../../src/game/m2-routes.ts";

const released = (n) => Array.from({ length: n }, () => ({ keys: [] }));
const input = m2TimberTrail.tickInputs;
// All routes start at the title with an empty disposable save. Only the
// actual mastery route dismisses a crest. No checkpoint or player injection.
const routes = {
  success: [...input, { command: "continue", keys: [] }, ...released(50)],
  miss: [...input.slice(0, 585), { keys: ["KeyW", "Space"] }, ...released(68)],
  idle: [...m2Entry.tickInputs, ...released(390)],
  coins: [
    ...m2Entry.tickInputs,
    ...released(46),
    ...Array.from({ length: 55 }, () => ({ keys: ["KeyW"] })),
    ...released(22),
  ],
};
export function play(name, observe) {
  const path = routes[name];
  const trace = [],
    pickups = [];
  let last;
  const end = runReplay({ ...m2TimberTrail, tickInputs: path }, (s, tick, sim) => {
    if (s.course !== "meadow") return;
    const { x, y, z, vz, support, action, mode, masteryQualified } = s;
    if (s.coins > pickups.length) pickups.push({ tick, z, coins: s.coins });
    if (last !== support || [585, 596, 606, 609, 629].includes(tick)) {
      trace.push({ tick, x, y, z, vz, support, action, mode, masteryQualified });
    }
    last = support;
    observe(sim, s, tick);
  });
  const expect = name === "success" ? 20 : name === "miss" ? 15 : 0;
  if (
    end.support !== expect ||
    end.vz !== 0 ||
    end.mode !== "play" ||
    (name === "success"
      ? !end.durableFound.includes("meadow-mastery") || !end.masteryQualified
      : end.found.length !== 0 || end.masteryQualified)
  )
    throw Error("Unexpected " + name + " result " + JSON.stringify(end));
  if (name === "coins" && (pickups[0]?.tick !== 319 || pickups[1]?.tick !== 347))
    throw Error("pickup route");
  return { trace, ticks: path.length, end, pickups };
}
