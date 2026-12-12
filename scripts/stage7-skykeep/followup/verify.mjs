import assert from "node:assert/strict";
import { join } from "node:path";
import { evidence } from "./evidence.mjs";
import { read, save } from "./common.mjs";
const [path, output] = process.argv.slice(2);
assert.ok(path, "Expected an evidence directory with finish, hud and touch subfolders");
const result = evidence(join(path, "finish"), join(path, "hud"), join(path, "touch"));
if (output) save(output, result);
else assert.deepEqual(result, read(join(path, "measurements.json")));
console.log(result.gray, result.touch);
console.table(
  Object.entries(result.views).map(([view, v]) => ({
    view,
    before: v.intersections[0],
    after: v.intersections[1],
    gap: v.clearance,
  })),
);
console.log(Object.keys(result.files).length, "files checked");
