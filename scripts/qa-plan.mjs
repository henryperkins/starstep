import assert from "node:assert/strict";
import { basename } from "node:path";

// Keep a small progression/save floor even with a clean checkout. Include new
// tests, direct companions and focused regressions for shared gameplay systems.
export function quickTests(changed, available) {
  const files = new Set(["src/game/tests/simulation/campaign.test.ts",
    "src/game/tests/runtime/save-v2.test.ts", "scripts/course-check.test.mjs"]);
  const stems = new Set(changed.map(file => basename(file).replace(/(?:\.test)?\.[^.]+$/, "")));
  const touches = pattern => changed.some(path => pattern.test(path));
  for (const path of available) {
    // The soak fixture generates a complete mounted tour before its first test.
    if (!/\.test\.(?:mjs|ts)$/.test(path) || path.endsWith("/m3-replay.test.ts") ||
        path === "scripts/desktop-soak/checks.test.mjs") continue;
    if (stems.has(basename(path).split(".test.")[0])) files.add(path);
  }
  const add = (...tests) => tests.forEach(name => files.add("src/game/tests/" + name + ".test.ts"));
  if (touches(/^src\/.*(camera|input|controls|touch)/)) add("controls/camera", "controls/input", "controls/touch-moves");
  if (touches(/sim\.|collision|climb|movement|geometry|levels|game\/content/)) add("simulation/collision", "controls/movement");
  if (touches(/save|persistence|replay|session/)) add("runtime/m3-persistence", "runtime/save-events");
  if (touches(/\.tsx$|\.css$|hud|menu|journal/)) add("interface/hud-model", "interface/menu");
  if (touches(/render|graphics|game\/art/)) add("runtime/graphics", "runtime/resources");
  if (touches(/game\/art\/|scripts\/skykeep\/|art-contract|asset-contract/)) {
    files.add("scripts/skykeep/review.test.mjs");
    files.add("scripts/skykeep/pack.test.mjs");
  }
  if (touches(/art-contract|device-harness\/(server|budget|transfer-budget)|m3-traversal|m3-browser\/webgl/)) {
    files.add("scripts/art-contract.test.mjs");
    files.add("scripts/device-harness/transfer-budget.test.mjs");
  }
  if (touches(/pip|assets|hero|asset-contract/)) files.add("scripts/stage7-assets/hero-profile.test.mjs");
  if (touches(/build|preview|game-entry/)) files.add("scripts/integrated-build.test.mjs");
  if (touches(/game-verify|qa-plan|evidence-gate/)) files.add("scripts/evidence-gate.test.mjs");
  return [...files].sort();
}

export function verificationPlan(script, args) {
  const release = script === "verify:release";
  const quick = script === "qa:quick";
  assert.ok(release || quick || ["qa:standard", "verify:game", "verify:m3"].includes(script));
  assert.deepEqual(args, release ? ["--release"] : quick ? ["--quick"] : [], "Use the named npm command");
  const checks = ["typecheck", "lint"];
  if (quick) return { checks: [...checks, "targeted"], browser: null, certification: [] };
  // course-check.test and m3-replay.test already run the CLI and all four legal
  // record/replay checks. The evidence gate requires each by name.
  return {
    checks: [...checks, "test:scripts", "test:lib", "test:game", "test:assets", "asset:check", "build"],
    browser: release ? "verify:browser" : "smoke:game",
    certification: release ? ["test:release", "release:art", "freeze:m3"] : [],
  };
}
