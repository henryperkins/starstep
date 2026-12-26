#!/usr/bin/env node
// Offline. No browser data is accessed and the simulated storage is process-local.
import { readFileSync, statSync } from "node:fs";
import { MAX_RECORD_BYTES } from "@/game/replay-recording";
import { journeys, recordJourney, replayM3 } from "@/game/m3-replay";
import { gameEntry } from "./game-entry.mjs";

gameEntry(process.env, { command: "serve", mode: "development" });
const [command, path, extra] = process.argv.slice(2);
if (!["check", "inspect"].includes(command) || extra || path?.startsWith("-")) {
  throw Error("Use npm run replay:check or replay:inspect [-- <integrated recording.json>].");
}
async function check(trace, name) {
  const result = await replayM3(trace);
  const { tickHz, manifestVersion, fingerprint, digest, events, interruptions } = result;
  console.log(JSON.stringify({ name, tickHz, manifestVersion, fingerprint, digest, result: result.result,
    events: events.length, interruptions: interruptions.length,
    ...(command === "inspect" && { actions: Object.fromEntries([...new Set(events.map(e => e.action.type))]
      .map(type => [type, events.filter(e => e.action.type === type).length])) }) }));
}
if (path) {
  const file = statSync(path);
  if (!file.isFile() || file.size > MAX_RECORD_BYTES + 1) throw Error("Invalid replay file or too large");
  await check(JSON.parse(readFileSync(path, "utf8")), path);
} else {
  for (const name of journeys) await check(await recordJourney(name), name);
}
