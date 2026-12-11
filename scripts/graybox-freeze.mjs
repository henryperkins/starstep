#!/usr/bin/env node
// Stage 6 graybox freeze. Without --write: diff the live graybox against the committed
// baseline and exit 1 on any difference. With --write: regenerate the baseline. Only
// regenerate after owner sign-off or a reopened, justified row; never hand-edit the JSON.
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { freezeManifest } from "../src/game/graybox-freeze.ts";

Object.assign(globalThis, {
  window: { addEventListener() {}, removeEventListener() {} },
  document: { addEventListener() {}, removeEventListener() {} },
});
const file = new URL("../docs/verification/m2-graybox-freeze.json", import.meta.url);
const live = freezeManifest();

if (process.argv.includes("--write")) {
  writeFileSync(file, JSON.stringify(live, null, 2) + "\n");
  console.log(JSON.stringify({ freeze: "written", courses: live.courses.length, legalReplays: live.legalReplays.length }));
  process.exit(0);
}

let committed;
try {
  committed = JSON.parse(readFileSync(file, "utf8"));
} catch (error) {
  console.error(`No readable freeze baseline: ${error.message}`);
  process.exit(1);
}

const differences = [];
function diff(path, a, b) {
  if (differences.length >= 50 || isDeepStrictEqual(a, b)) return;
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) diff(`${path}.${key}`, a[key], b[key]);
    return;
  }
  differences.push({ path, committed: a, live: b });
}
diff("freeze", committed, live);
if (differences.length) {
  console.error(JSON.stringify({ freeze: "changed", differences }, null, 2));
  process.exit(1);
}
console.log(JSON.stringify({ freeze: "unchanged", courses: live.courses.length, legalReplays: live.legalReplays.length }));
