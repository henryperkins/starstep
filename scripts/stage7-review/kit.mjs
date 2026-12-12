// Build an isolated local review kit. Copy only files in the pinned manifests.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkedInput, hash } from "../stage7-arrival/checks.mjs";
import { checkKits } from "./devices.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const [base, trial, out] = process.argv.slice(2).map((v) => resolve(v));
assert.ok(out, "Supply STAGE7 TOUCH_KIT NEW_DIR");
const device = join(base, "Materials/Device");
const { build } = checkKits(device, trial);
const sums = readFileSync(join(device, "SHA256SUMS"));
mkdirSync(out);
const manifest = [];
function save(name, bytes) {
  const f = join(out, name);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, bytes, { flag: "wx" });
  manifest.push(hash(bytes) + "  " + name);
}
save("Device/SHA256SUMS", sums);
for (const line of sums.toString().trim().split("\n")) {
  const [h, f] = line.split("  ");
  save("Device/" + f, checkedInput(device, f, h));
}
for (const [f, h] of Object.entries(build.outputs)) save("Touch/" + f, checkedInput(trial, f, h));
save("Touch/build.json", readFileSync(join(trial, "build.json")));
for (const f of [
  "stage7-arrival/checks.mjs",
  "stage7-materials/serve.mjs",
  "stage7-materials/protocol.mjs",
  "stage7-materials/debrief.mjs",
  "stage7-review/devices.mjs",
  "stage7-review/touch/observation.mjs",
])
  save("scripts/" + f, readFileSync(join(here, "..", f)));
const decision = readFileSync(join(here, "../../docs/preproduction/stage7/meadow-reference.json"));
save("meadow-reference.json", decision);
save(
  "material-profile.json",
  checkedInput(
    base,
    "Materials/reports/material-profile.json",
    JSON.parse(decision).material.profileStudySha256,
  ),
);
save("START-HERE.txt", readFileSync(join(here, "device.txt")));
save("Session.md", readFileSync(join(here, "session.md")));
save("review.mjs", readFileSync(join(here, "launcher.mjs")));
checkKits(join(out, "Device"), join(out, "Touch"));
writeFileSync(
  join(out, "SHA256SUMS"),
  manifest.sort((a, b) => a.slice(66).localeCompare(b.slice(66), "en")).join("\n") + "\n",
  { flag: "wx" },
);
console.log(manifest.length + " files verified for the two local reviews.");
