#!/usr/bin/env node
// Offline geometry inspection. Never writes level definitions or user saves.
import { readFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { m2Context } from "../src/game/content/m2-context.ts";
import {
  assertNoReviewFlags, buildIntegratedContext, buildReviewContext, reviewSelection, reviewSummary,
} from "../src/game/content/review-context.ts";
import { exploreCampaign, levelFor, validateCampaign } from "../src/game/progression.ts";
import { Sim } from "../src/game/sim.ts";
import { validateCatalog, validateBlueprint, validateBlueprintOverlays } from "../src/game/course-validation.ts";
import { runReplay } from "../src/game/diagnostics.ts";
import { emberRoute } from "../src/game/ember-route.ts";

const memory = new Map();

// Resolve actual files relative to the checkout. The campaign's own asset
// digest identifies the binding list. These hashes independently identify bytes.
function integratedAssets(context) {
  const files = new Set([...context.boundOrder.flatMap(id => context.assets[id]),
    "docs/preproduction/specimens/pip-craft/pip-craft.glb", "src/game/music/foley.mp3"]);
  return [...files].map(file => {
    const data = readFileSync(new URL("../" + file, import.meta.url));
    const header = data.toString("ascii", 0, 12);
    if (!data.length ||
        (file.endsWith(".glb") && (header.slice(0, 4) !== "glTF" || data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length)) ||
        (file.endsWith(".webp") && (!header.startsWith("RIFF") || !header.endsWith("WEBP") || data.readUInt32LE(4) + 8 !== data.length)) ||
        (file.endsWith(".mp3") && !(header.startsWith("ID3") || (data[0] === 255 && (data[1] & 224) === 224))) ||
        (file.endsWith(".ts") && !/export (?:async )?function build(?:Ring|Ember|Crown)Art\b/.test(data.toString()))) {
      throw new Error("Unrecognized campaign asset: " + file);
    }
    return { file, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") };
  });
}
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
  if (args[0] === "--campaign") {
    if (args.length !== 2 || args[1] !== "m3") throw new Error("Usage: course:check -- --campaign m3");
    assertNoReviewFlags(process.env);
    if (process.env.STARSTEP_GAME_ENTRY && process.env.STARSTEP_GAME_ENTRY !== "integrated")
      throw new Error("Conflicting STARSTEP_GAME_ENTRY for integrated M3");
    const context = buildIntegratedContext();
    const catalog = validateCatalog(context);
    const { minVictory, maxCollection } = exploreCampaign(context.campaign);
    const assets = integratedAssets(context);
    report = { revision, checkoutDirty, campaign: reviewSummary(context, "illustrated"),
      ...catalog, minVictory, maxCollection, assets,
      ok: catalog.ok && catalog.reachable.length === 5 && catalog.totalReds === 24 && catalog.returns.length === 4 &&
        catalog.totalCrests === 16 && minVictory === 13 && maxCollection === 16 };
  } else if (args[0] === "--review") {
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
  } else if (args[0]?.startsWith("-")) {
    throw new Error("Unknown mode. Choose --campaign m3 or --review <stage> --art <treatment>.");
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
