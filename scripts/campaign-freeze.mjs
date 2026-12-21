import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildIntegratedContext } from "@/game/content/review-context";
import { campaignFreeze, compareFreeze, encodeFreeze, firstClear, routeIdentity } from "@/game/campaign-freeze";
import { journeys, recordJourney, replayM3 } from "@/game/m3-replay";
import { isMainModule } from "./with-app-env.mjs";

const file = "m3-campaign-freeze.json";
const proposal = new URL("../docs/verification/" + file, import.meta.url);
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

export async function collect(out) {
  const context = buildIntegratedContext();
  const catalogue = [];
  for (const name of journeys) {
    const trace = await recordJourney(name);
    const bytes = JSON.stringify(trace) + "\n";
    if (out) {
      writeFileSync(join(out, name + ".json"), bytes, { flag: "wx" });
      await replayM3(JSON.parse(readFileSync(join(out, name + ".json"), "utf8")));
    }
    const entry = routeIdentity(name, trace);
    assert.equal(entry.outcome.result, "resolved");
    assert.equal(entry.outcome.outstanding.length, 0);
    assert.equal(entry.outcome.save?.stars.length, 16);
    catalogue.push(entry);
    console.log(JSON.stringify({ name, ticks: entry.ticks, recording: entry.recording, fileSHA256: digest(bytes) }));
  }
  return campaignFreeze(context, catalogue, await firstClear());
}

// An explicit, separate proposal command writes only into a new directory.
// Comparing the checked-in proposal below has no update or write switch.
export async function propose(directory) {
  const out = resolve(directory);
  mkdirSync(out);
  const manifest = await collect(out);
  const text = encodeFreeze(manifest);
  writeFileSync(join(out, file), text, { flag: "wx" });
  console.log(JSON.stringify({ status: manifest.status, directory: out, sha256: digest(text) }));
}

if (isMainModule(import.meta.url)) {
  assert.equal(process.argv.length, 2, "freeze:m3 is read-only and takes no options");
  const recorded = readFileSync(proposal, "utf8");
  const live = await collect();
  compareFreeze(live, recorded);
  assert.equal(readFileSync(proposal, "utf8"), recorded);
  console.log(JSON.stringify({ matched: true, sha256: digest(encodeFreeze(live)), profile: live.profile,
    definition: live.definitionSHA256, courses: live.courses.length, routes: live.routes.length }));
}
