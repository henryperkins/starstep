// Standalone equivalent of the UI portion of verify:m2. Never reuse preview output.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { buildInventory } from "./device-harness/server.mjs";
import { findQaPort } from "./qa-port.mjs";
import { expectedHero } from "./stage7-assets/hero-profile.mjs";

export function claimRun(dir) {
  mkdirSync(dirname(dir), { recursive: true });
  mkdirSync(dir);
  return dir;
}

// Independent case register. The two runners could otherwise omit the same case.
export const commonCases = [
  "meadow-c2-damage-respawn", "loading-and-title", "continue", "controller-continue-after-save-recovery",
  "protected-corrupt", "protected-future", "boot-retry", "graphics-loss-pending-crest",
  "graphics-loss-during-return", "graphics-loss-discard", "graphics-gate-performance-clouds",
  "graphics-gate-balanced-clouds", "graphics-gate-high-ember", "graphics-gate-high-clouds",
  "panel-input-and-focus", "graphics-presets", "graphics-storage-denied", "graphics-limited-fallback",
  "controller-scrolls-read-only-panels", "session-camera-modes", "camera-reduced-motion", "prefs-commit", "sound-settings-reload",
  "crest-confirm-and-retry", "in-play-retry-returns-keyboard-control", "pending-reload", "muted-reduced-motion",
  "meadow-compass-smart", "meadow-compass-free", "rotate-with-held-touch",
  ...["1280x800", "1280x720", "320x568", "360x800", "375x667", "390x844", "393x852", "430x932",
    "844x390", "640x360"].map(size => "layout-" + size),
];
export const devCases = [
  "graphics-repeat-across-restore-390x844", "graphics-repeat-across-restore-844x390",
  "graphics-loss-meadow-run", "graphics-loss-meadow-retry", "touch-locked-gate-refusal",
  "meadow-touch-guidance", "locked-gate-announcement",
];

export function checkUiPair(dev, prod, model = "craft") {
  assert.ok(model === "craft" || model === "production", "unknown hero profile");
  const keep = { course: "keep", model, skykeep: "illustrated" };
  const names = [dev, prod].map((result, index) => {
    assert.equal(result.mode, index ? "production" : "dev");
    assert.ok(result.complete && result.passed && result.journeys === false && !result.studies && !result.only, "incomplete UI run");
    const cases = new Set();
    for (const item of result.scenarios) {
      assert.ok(item.name && item.passed && !cases.has(item.name), item.name);
      if (item.name.startsWith("layout-") || item.name === "loading-and-title") {
        assert.deepEqual(item.titleArt, keep, item.name + " title artwork");
      }
      if (item.name.startsWith("layout-")) {
        const meadow = result.mode === "dev" && item.name.startsWith("layout-1280x");
        assert.deepEqual(item.hudArt, meadow ? { course: "meadow", model, skykeep: null } : keep,
          item.name + " HUD artwork");
      }
      cases.add(item.name);
    }
    for (const required of index ? commonCases : [...commonCases, ...devCases])
      assert.ok(cases.has(required), "missing " + required);
    return cases;
  });
  assert.deepEqual([...names[0]].filter(name => !devCases.includes(name)).sort(), [...names[1]].sort());
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
export function sourceDigest(root) {
  const hash = createHash("sha256");
  // Vite imports the specimen GLB, rig and artists' painters directly from docs.
  const files = new Set(git("-C", root, "ls-files", "-co", "--exclude-standard", "-z", "--",
    "src", "scripts", "public", "server", "docs/preproduction", "package*.json",
    "*.config.*", "tsconfig.json", ".grok/app-env.json").split("\0").filter(Boolean));
  for (const path of ["qa/pip-import.json", "assets/manifest.json"])
    if (existsSync(join(root, path))) files.add(path);
  for (const file of [...files].sort()) {
    const bytes = readFileSync(join(root, file));
    hash.update(file + "\0" + bytes.length + "\0").update(bytes);
  }
  return hash.digest("hex");
}

export function sourceIdentity() {
  return { sha: git("rev-parse", "HEAD"), tree: git("rev-parse", "HEAD^{tree}"),
    sourceDigest: sourceDigest(process.cwd()) };
}

async function main() {
  const root = git("rev-parse", "--show-toplevel");
  process.chdir(root);
  assert.ok(!readdirSync(root).some(f => f === ".env" || (f.startsWith(".env.") && f !== ".env.example")),
    "Use an isolated QA checkout without local environment files");
  const source = sourceIdentity();
  const dir = claimRun(resolve(process.env.STARSTEP_QA_DIR || join("artifacts/game-qa/m2",
    "ui-" + source.sha.slice(0, 8) + "-" + Date.now())));
  const env = { ...process.env, STARSTEP_GAME_ENTRY: "m2", DATABASE_URL: "", VITE_AUTH_ENABLED: "false", VITE_GROK_EXTENSIONS: "1",
    STARSTEP_QA_SHA: source.sha, VITE_STARSTEP_REVISION: source.sha };
  const accelerated = process.argv.includes("--accelerated");
  const report = { source, accelerated, node: process.version, passed: false, runs: [] };
  const save = () => writeFileSync(join(dir, "pair.json"), JSON.stringify(report, null, 2) + "\n");
  const run = (name, cmd, args, overrides = {}) => {
    const fd = openSync(join(dir, name + ".log"), "wx");
    console.log(name, dir);
    try {
      const result = spawnSync(cmd, args, { env: { ...env, ...overrides }, stdio: ["ignore", fd, fd],
        shell: cmd === "npm.cmd" });
      report.runs.push({ name, status: result.status, error: result.error?.message });
      save();
      return result.status === 0;
    } finally {
      closeSync(fd);
    }
  };

  save();
  assert.ok(run("build", process.platform === "win32" ? "npm.cmd" : "npm", ["run", "build"]), "fresh build failed");
  report.outputDigest = buildInventory(root).digest;
  save();
  const summaries = [];
  const ports = new Set();
  for (const mode of ["dev", "production"]) {
    assert.deepEqual(sourceIdentity(), source, "source changed after the build");
    const name = "ui-" + mode;
    const childDir = join(dir, name);
    let port = await findQaPort();
    while (ports.has(port)) port = await findQaPort();
    ports.add(port);
    const flags = ["scripts/alpha-browser.mjs", "--m2-ui"];
    if (mode === "production") flags.push("--production");
    if (accelerated) flags.push("--accelerated");
    const ok = run(name, process.execPath, flags, {
      VITE_GROK_EXTENSIONS: "0", STARSTEP_QA_DIR: childDir, STARSTEP_QA_PORT: String(port),
    });
    if (ok) summaries.push(JSON.parse(readFileSync(join(childDir, "m2-ui-summary.json"), "utf8")));
  }
  assert.deepEqual(sourceIdentity(), source, "source changed during UI checks");
  assert.equal(buildInventory(root).digest, report.outputDigest, "preview output changed");
  assert.equal(summaries.length, 2, "review the child logs in " + dir);
  checkUiPair(...summaries, expectedHero().model);
  report.passed = true;
  save();
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
