import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

/** Runs only against the candidate-verified, isolated QA browser. */
export async function verifyRecordedBrowserSession(page, dir, label, options = {}) {
  const { recording, trace } = await page.evaluate(() => ({
    recording: window.__starstepQA.finishRecording(),
    trace: window.__starstepQA.stopTrace(),
  }));
  const file = dir + "/" + label + "-replay-v2.json";
  writeFileSync(file, JSON.stringify(recording) + "\n");
  writeFileSync(dir + "/" + label + "-session.json", JSON.stringify(trace) + "\n");
  assert.equal(recording.invalidReason, null);
  if (process.env.STARSTEP_QA_SHA) assert.equal(recording.sourceRevision, process.env.STARSTEP_QA_SHA);
  if (options.explicitStart) assert.ok(recording.events.some((e) => e.kind === "command" && e.command === "start"));
  if (options.device) assert.ok(recording.events.some((e) => e.kind === "tick" && e.input.device === options.device && Math.hypot(e.input.actions.moveX, e.input.actions.moveY) > .1));
  assert.ok(trace.frames.length > 0 && trace.resources.length > 0);
  const verified = spawnSync(process.execPath, [
    "--experimental-strip-types", "--import", "./scripts/game-test-register.mjs",
    "scripts/replay-tool.mjs", "check", file,
  ], { encoding: "utf8", timeout: 90000 });
  writeFileSync(dir + "/" + label + "-replay-check.log", (verified.stdout ?? "") + (verified.stderr ?? ""));
  assert.equal(verified.status, 0, "live recording failed offline verification: " + (verified.error?.message ?? "") + (verified.stdout ?? "") + (verified.stderr ?? ""));
  return { replayVerified: true, recording: file, device: options.device ?? null, physicalDevices: false };
}
