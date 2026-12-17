#!/usr/bin/env node
// Offline geometry inspection. Never writes level definitions or user saves.
import { readFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { m2Context } from "../src/game/content/m2-context.ts";
import {
  assertNoReviewFlags, buildReviewContext, reviewSelection, reviewSummary,
} from "../src/game/content/review-context.ts";
import { levelFor, validateCampaign } from "../src/game/progression.ts";
import { Sim } from "../src/game/sim.ts";
import { validateCatalog, validateBlueprint, validateBlueprintOverlays } from "../src/game/course-validation.ts";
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
    // The existing blueprint and replay checks are M2 checks: bind the signed M2 context explicitly.
    const snapshot = runReplay(emberRoute, (s, n) => {
      tick = n;
      for (const id of s.found) if (!previous.includes(id)) acquisitions.push({ id, tick: n });
      previous = s.found;
    }, m2Context);
    const reloaded = new Sim(undefined, undefined, m2Context).snapshot();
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
  const checkoutDirty = Boolean(execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim());
  let report;
  if (args[0] === "--review") {
    // Stage-aware review check. The build, device and soak runners must receive the same inputs.
    if (args.length !== 4 || args[2] !== "--art") {
      throw new Error("Usage: course:check -- --review <ring|ember|crown> --art <graybox|illustrated>");
    }
    const selected = reviewSelection({ VITE_STARSTEP_REVIEW_STAGE: args[1], VITE_STARSTEP_REVIEW_ART: args[3] });
    for (const [name, value] of [["VITE_STARSTEP_REVIEW_STAGE", selected.stage], ["VITE_STARSTEP_REVIEW_ART", selected.treatment]]) {
      if (process.env[name] && process.env[name] !== value) throw new Error(`${name}=${process.env[name]} disagrees with the ${value} review flag`);
    }
    const context = buildReviewContext(selected.stage, selected.treatment);
    const catalog = validateCatalog(context);
    const campaign = validateCampaign(context.campaign);
    report = { revision, checkoutDirty, review: reviewSummary(context, selected.treatment), ...catalog, campaign, ok: catalog.ok && !campaign.length };
  } else if (!args.length) {
    // The default check is the signed M2 check; review inputs belong to a --review run.
    assertNoReviewFlags(process.env);
    report = { revision, checkoutDirty, ...validateCatalog(m2Context) };
  } else if (args.length === 2 && ["keep", "meadow"].includes(args[0])) {
    const [course, file] = args;
    if (statSync(file).size > 4_000_000) throw new Error("blueprint exceeds byte limit");
    const { solids, ...validation } = validateBlueprint(course, JSON.parse(readFileSync(file, "utf8")));
    if (!validation.ok) report = { revision, checkoutDirty, ...validation, replay: "blocked by static validation" };
    else {
      const level = levelFor(m2Context, course);
      const original = level.solids;
      const baseline = replay();
      let candidate;
      try {
        level.solids = solids;
        candidate = replay();
      } finally {
        level.solids = original;
      }
      const identical = baseline.ok && candidate.ok && JSON.stringify(baseline) === JSON.stringify(candidate);
      report = { revision, checkoutDirty, ...validation, ok: validation.ok && identical, originalReplayUnchanged: identical, baseline, candidate };
    }
  } else {
    if (args.length < 4 || args.length % 2 !== 0) {
      throw new Error("Usage: course:check [keep|meadow <v0.3-blueprint.json> ...]");
    }
    const entries = [];
    for (let i = 0; i < args.length; i += 2) {
      const course = args[i];
      const file = args[i + 1];
      if (!["keep", "meadow"].includes(course)) {
        throw new Error("Usage: course:check [keep|meadow <v0.3-blueprint.json> ...]");
      }
      if (statSync(file).size > 4_000_000) throw new Error("blueprint exceeds byte limit: " + file);
      entries.push({ course, file, value: JSON.parse(readFileSync(file, "utf8")) });
    }
    const { solidsByCourse, overlays, ...validation } = validateBlueprintOverlays(entries);
    const overlaysWithFiles = overlays.map((overlay, index) => ({ ...overlay, file: entries[index].file }));
    if (!validation.ok) {
      report = { revision, checkoutDirty, overlays: overlaysWithFiles, ...validation, replay: "blocked by static validation" };
    } else {
      const originals = Object.fromEntries(Object.keys(solidsByCourse).map((c) => [c, levelFor(m2Context, c).solids]));
      const baseline = replay();
      let candidate;
      try {
        for (const [course, solids] of Object.entries(solidsByCourse)) levelFor(m2Context, course).solids = solids;
        candidate = replay();
      } finally {
        for (const [course, solids] of Object.entries(originals)) levelFor(m2Context, course).solids = solids;
      }
      const acquisitionsMatch =
        baseline.ok && candidate.ok && JSON.stringify(baseline.acquisitions) === JSON.stringify(candidate.acquisitions);
      const terminalSnapshotMatch =
        baseline.ok && candidate.ok && JSON.stringify(baseline.snapshot) === JSON.stringify(candidate.snapshot);
      const reloadFoundMatch =
        baseline.ok && candidate.ok && JSON.stringify(baseline.reloadFound) === JSON.stringify(candidate.reloadFound);
      const identical = baseline.ok && candidate.ok && JSON.stringify(baseline) === JSON.stringify(candidate);
      report = {
        revision,
        checkoutDirty,
        overlays: overlaysWithFiles,
        ...validation,
        ok: validation.ok && identical,
        originalReplayUnchanged: identical,
        acquisitionsMatch,
        terminalSnapshotMatch,
        reloadFoundMatch,
        baseline,
        candidate,
      };
    }
  }
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.ok ? 0 : 1;
} catch (err) {
  console.error(String(err));
  process.exitCode = 1;
}
