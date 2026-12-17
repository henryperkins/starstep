#!/usr/bin/env node
// Stage 6 graybox freeze. Without --write: diff the live graybox against the committed
// baseline and exit 1 on any difference. With --write: regenerate the baseline. Only
// regenerate after owner sign-off or a reopened, justified row; never hand-edit the JSON.
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { freezeManifest, signedM2 } from "../src/game/graybox-freeze.ts";
import { compareSignedBlobs, SIGNED_FREEZE_COMMIT, SIGNED_ROUTE_FILES } from "./signed-route-blobs.mjs";

Object.assign(globalThis, {
  window: { addEventListener() {}, removeEventListener() {} },
  document: { addEventListener() {}, removeEventListener() {} },
});
const file = new URL("../docs/verification/m2-graybox-freeze.json", import.meta.url);
const live = freezeManifest(signedM2);
const encoded = JSON.stringify(live, null, 2) + "\n";

if (process.argv.includes("--write")) {
  writeFileSync(file, encoded);
  console.log(JSON.stringify({ freeze: "written", courses: live.courses.length, legalReplays: live.legalReplays.length }));
  process.exit(0);
}

let committed, committedText;
try {
  committedText = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  committed = JSON.parse(committedText);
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
// Equal values can still differ in key order or formatting, which the signed bytes fix.
if (!differences.length && encoded !== committedText) differences.push({ path: "freeze", committed: "signed bytes", live: "same values, different serialization" });
if (differences.length) {
  console.error(JSON.stringify({ freeze: "changed", differences }, null, 2));
  process.exit(1);
}
// The manifest's eight-hex route digests are diagnostic; the signed blobs fix every input.
let routes;
try {
  routes = compareSignedBlobs(SIGNED_FREEZE_COMMIT, SIGNED_ROUTE_FILES);
} catch (error) {
  console.error(JSON.stringify({ freeze: "unverified", routes: `cannot read signed route blobs: ${error.message}` }));
  process.exit(1);
}
const changedRoutes = routes.filter(({ same }) => !same);
if (changedRoutes.length) {
  console.error(JSON.stringify({ freeze: "changed", routes: changedRoutes }, null, 2));
  process.exit(1);
}
console.log(JSON.stringify({ freeze: "unchanged", courses: live.courses.length, legalReplays: live.legalReplays.length, routes: "unchanged" }));
