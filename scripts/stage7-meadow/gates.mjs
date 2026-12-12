// Run the project's signed verification commands on a detached checkout.
// Keep GEOM images outside ART, including when repeating a capture.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  clean,
  runtime,
  checkedInput,
  freezeHash,
  checkGateLogs,
  checkCameraEvidence,
} from "../stage7-arrival/checks.mjs";
const [gameArg, outArg] = process.argv.slice(2);
assert.ok(gameArg && outArg, "gates.mjs SIGNED NEW_GATE_DIR");
const game = resolve(gameArg),
  out = resolve(outArg),
  geometry = join(out, "geometry");
clean(game, runtime);
checkedInput(game, "docs/verification/m2-graybox-freeze.json", freezeHash);
mkdirSync(out);
function run(name, command, args) {
  const result = execFileSync(command, args, {
    cwd: game,
    encoding: "utf8",
    env: { ...process.env, STARSTEP_QA_SHA: runtime, STARSTEP_QA_DIR: geometry },
  });
  writeFileSync(join(out, name + ".log"), result, { flag: "wx" });
  console.log(name, result.trim().slice(-150));
  return result;
}
assert.match(
  run("freeze", "npm", ["run", "freeze:graybox"]),
  /"freeze":"unchanged","courses":4,"legalReplays":14/,
);
checkGateLogs(
  run("course", "npm", ["run", "course:check"]),
  run("asset", "npm", ["run", "asset:check"]),
  run("focused", process.execPath, [
    "--experimental-strip-types",
    "--import",
    "./scripts/game-test-register.mjs",
    "--test",
    "src/game/graybox-freeze.test.ts",
    "src/game/m2-replay.test.ts",
  ]),
);
assert.ok(run("camera", "npm", ["run", "camera:m2"]).includes(runtime));
checkCameraEvidence(
  ...["summary.json", "m2-camera-hud.json", "crest-browser-summary.json"].map((f) =>
    JSON.parse(readFileSync(join(geometry, f), "utf8")),
  ),
);
clean(game, runtime);
console.log("Signed checks passed. 13 GEOM sightlines at two sizes.");
