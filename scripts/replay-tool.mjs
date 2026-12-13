#!/usr/bin/env node
// Offline only. All save writes use process-local memory, never a browser profile.
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { checkRecording, contentFingerprint, MAX_RECORD_BYTES, replayDigest } from "../src/game/replay-recording.ts";
import { createRouteTrace } from "../src/game/session-diagnostics.ts";
import { runReplay, checkReplay } from "../src/game/diagnostics.ts";
import { emberRoute } from "../src/game/ember-route.ts";

const memory = new Map();
Object.assign(globalThis, {
  window: { addEventListener() {}, removeEventListener() {} },
  document: { addEventListener() {}, removeEventListener() {} },
  localStorage: {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key),
  },
});
const [command, ...args] = process.argv.slice(2);
function provenance(initialCamera) {
  const content = contentFingerprint(initialCamera === "legacy");
  try {
    return {
      revision: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
      clean: !execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { encoding: "utf8" }).trim(),
      node: process.version,
      content, initialCamera,
    };
  } catch {
    return { revision: null, clean: null, node: process.version, content, initialCamera };
  }
}
function input(path) {
  if (!path) throw new Error("Provide a version-2 recording JSON path");
  if (statSync(path).size > MAX_RECORD_BYTES) throw new Error("Recording exceeds byte limit");
  return JSON.parse(readFileSync(path, "utf8"));
}
try {
  if (!["check", "inspect"].includes(command)) throw new Error("Usage: replay-tool.mjs check <recording.json> | inspect [recording.json] [--out <new-file.json>]");
  let file = null, out = null, range = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out") {
      if (!args[i + 1] || out !== null) throw new Error("Invalid --out argument");
      out = args[++i];
    } else if (args[i] === "--ticks") {
      const match = /^([0-9]+):([0-9]+)$/.exec(args[++i] ?? "");
      if (range || command !== "inspect" || !match) throw new Error("Use --ticks START:END with inspect");
      const from = Number(match[1]), to = Number(match[2]);
      if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from < 1 || to < from || to - from > 299) throw new Error("tick window must contain at most 300 consecutive ticks");
      range = { from, to };
    } else if (args[i].startsWith("-") || file !== null) throw new Error("Unexpected argument: " + args[i]);
    else file = args[i];
  }
  const trace = command === "inspect" ? createRouteTrace() : null;
  let result, format, recordedRevision = null, initialCamera = "legacy";
  const windowRows = [];
  let windowTruncated = false;
  function observe(sim, tick, event, input) {
    trace?.observe(sim, tick);
    if (range && tick >= range.from && tick <= range.to) {
      if (windowRows.length >= 1000) { windowTruncated = true; return; }
      windowRows.push({ tick, event, input, snapshot: sim.snapshot(), player: structuredClone(sim.player),
        cameraMode: sim.legacyCamera ? "legacy" : sim.cameraMode,
        camYaw: sim.camYaw, moveYaw: sim.moveYaw, camPitch: sim.camPitch, colliders: structuredClone(sim.colliders) });
    }
  }
  if (!file && command === "inspect") {
    format = "built-in version-1 eight-crest campaign";
    try {
      runReplay(emberRoute, (_snapshot, tick, sim) => observe(sim, tick, null, emberRoute.tickInputs[tick - 1]));
      result = checkReplay(emberRoute);
    } catch (error) {
      result = { ok: false, reason: String(error), lastCompletedTick: trace.report().lastTick };
    }
  } else {
    const recording = input(file);
    recordedRevision = recording?.sourceRevision ?? null;
    initialCamera = recording?.cameraMode ?? "legacy";
    format = "version-2 resolved-input recording";
    result = checkRecording(recording, trace ? (sim, tick, event) => observe(sim, tick, event, recording.events[event - 1]) : undefined);
    // Independently repeat the complete run; no shared browser or save state.
    if (result.ok) {
      const second = checkRecording(recording);
      if (!second.ok || replayDigest(second.snapshot) !== replayDigest(result.snapshot)) {
        result = { ok: false, reason: "second isolated execution diverged", first: result, second };
      }
    }
  }
  const rangeCovered = !range || (windowRows.some((row) => row.tick === range.from) && windowRows.some((row) => row.tick === range.to));
  const verifiedProvenance = provenance(initialCamera);
  const report = {
    format, provenance: verifiedProvenance, recordedRevision,
    revisionMatch: recordedRevision ? recordedRevision === verifiedProvenance.revision : null,
    inputFile: file ? resolve(file) : null,
    result, route: trace?.report() ?? null,
    tickWindow: range ? { ...range, complete: rangeCovered && !windowTruncated, truncated: windowTruncated, rows: windowRows } : null,
    evidenceBoundary: "Deterministic simulation verification only; not physical input, rendered camera, hardware performance or source-authenticity proof.",
  };
  const json = JSON.stringify(report, null, 2) + "\n";
  if (out) writeFileSync(out, json, { flag: "wx" });
  console.log(json);
  process.exitCode = result.ok && !report.route?.truncated && !windowTruncated && rangeCovered ? 0 : 1;
} catch (error) {
  console.error(String(error));
  process.exitCode = 1;
}
