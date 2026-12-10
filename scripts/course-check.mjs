#!/usr/bin/env node
// Offline geometry inspection. Never writes level definitions or user saves.
import { readFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { LEVELS } from "../src/game/levels.ts";
import { Sim } from "../src/game/sim.ts";
import { validateCatalog, validateBlueprint } from "../src/game/course-validation.ts";
import { runReplay } from "../src/game/diagnostics.ts";
import { emberRoute } from "../src/game/ember-route.ts";

const memory = new Map();
Object.assign(globalThis, {
  window: { addEventListener() {}, removeEventListener() {} },
  document: { addEventListener() {}, removeEventListener() {} },
  localStorage: { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) },
});
function replay() {
  const acquisitions = [];
  let previous = [], tick = 0;
  try {
    const snapshot = runReplay(emberRoute, (s, n) => {
      tick = n;
      for (const id of s.found) if (!previous.includes(id)) acquisitions.push({ id, tick: n });
      previous = s.found;
    });
    const reloaded = new Sim().snapshot();
    return { ok: emberRoute.expected.found.every((id) => snapshot.found.includes(id)) &&
      snapshot.found.length === emberRoute.expected.found.length &&
      snapshot.course === "keep" && snapshot.mode === "play" && !snapshot.saveWarning &&
      reloaded.mode === "title" && reloaded.course === "keep" && !reloaded.saveWarning && JSON.stringify(reloaded.found) === JSON.stringify(snapshot.found),
      snapshot, acquisitions, tick, reloadFound: reloaded.found };
  } catch (err) {
    return { ok: false, tick, acquisitions, reason: String(err) };
  }
}
try {
  const args = process.argv.slice(2);
  const revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  let report;
  if (!args.length) {
    report = { revision, ...validateCatalog() };
  } else {
    if (args.length !== 2 || !["keep", "meadow"].includes(args[0])) throw new Error("Usage: course:check [keep|meadow <v0.3-blueprint.json>]");
    const [course, file] = args;
    if (statSync(file).size > 4_000_000) throw new Error("blueprint exceeds byte limit");
    const { solids, ...validation } = validateBlueprint(course, JSON.parse(readFileSync(file, "utf8")));
    if (!validation.ok) report = { revision, ...validation, replay: "blocked by static validation" };
    else {
      const original = LEVELS[course].solids;
      const baseline = replay();
      let candidate;
      try {
        LEVELS[course].solids = solids;
        candidate = replay();
      } finally {
        LEVELS[course].solids = original;
      }
      const identical = baseline.ok && candidate.ok && JSON.stringify(baseline) === JSON.stringify(candidate);
      report = { revision, ...validation, ok: validation.ok && identical, originalReplayUnchanged: identical, baseline, candidate };
    }
  }
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.ok ? 0 : 1;
} catch (err) {
  console.error(String(err));
  process.exitCode = 1;
}
