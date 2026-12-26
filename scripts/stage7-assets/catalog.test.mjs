import test from "node:test";
import assert from "node:assert/strict";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { artReviewPending, livePath, loadInventoryInputs, pins, repo, reviewedFiles } from "./catalog.mjs";
import { inventoryReport } from "./inventory.mjs";

const path = "package-lock.json";
const menu = "src/components/game/game-menu.tsx";
const renderer = "src/game/render.ts";
const reviewed = "c0213f023db4a928549c7b7ec1634a315dba8fd7f240119b9061e6281980fc1c";

test("check every integrated source, artwork and reviewed lock without using a fallback renderer", () => {
  const result = inventoryReport({ gate: true });
  const lock = result.provenance.find((p) => p.path === path);
  assert.equal(lock.source, "reviewed_successor");
  assert.equal(lock.expectedSha256, reviewed);
  assert.equal(lock.signedSha256, pins.gameFiles[path]);
  assert.equal(lock.lucide.version, "0.510.0");
  const originalTitle = result.provenance.find(p => p.path === "docs/preproduction/stage7/source/title-shell-before-production.tsx.txt");
  assert.ok(originalTitle.verified);
  assert.equal(originalTitle.expectedSha256, pins.required["src/routes/__root.tsx"]);
  const byPath = new Map(result.provenance.map(row => [row.path, row]));
  const meadow = byPath.get("docs/preproduction/stage7/source/meadow-art-reference.mjs.txt");
  assert.ok(meadow.verified);
  assert.equal(meadow.expectedSha256, pins.references["docs/preproduction/specimens/meadow-pass/studio.mjs"]);
  for (const [file, expected] of Object.entries(reviewedFiles)) {
    if (file !== path) assert.equal(byPath.get(file)?.expectedSha256, expected, file);
  }
  for (const file of readdirSync(join(repo, "src/game/art/assets"))) {
    assert.ok(byPath.has("src/game/art/assets/" + file), file);
  }
  const mismatches = result.provenance.filter(f => !f.verified).map(f => f.path);
  assert.deepEqual(result.findings.filter(f => f.code === "drift").map(f => f.location), mismatches);
  assert.deepEqual(result.findings.filter(f => !["drift", "implementation"].includes(f.code)), []);
  assert.equal(result.ok, !artReviewPending());
  assert.equal(result.ok, mismatches.length === 0);
  assert.ok(result.provenance.filter(f => f.path.startsWith("docs/")).every(f => f.verified));
});

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "starstep-catalog-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const opts = { root, reviewPath: join(repo, livePath), gate: true, checkArchives: false };
  for (const file of loadInventoryInputs({ checkArchives: false }).provenance) {
    if (file.availability !== "local") continue;
    const target = join(root, file.path);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(repo, file.path), target);
  }
  for (const file of ["src/game/geometry.ts", "docs/verification/m3-campaign-freeze.json"]) {
    const target = join(root, file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(repo, file), target);
  }
  return opts;
}

test("the integrated inventory rejects drift in the renderer, menu, runtime modules or artwork", (t) => {
  const opts = fixture(t);
  for (const file of [
    renderer,
    menu,
    ...Object.keys(reviewedFiles).filter(f => f !== path),
    "docs/preproduction/stage7/source/title-shell-before-production.tsx.txt",
    "docs/preproduction/stage7/source/meadow-art-reference.mjs.txt",
    "src/game/art/courier.ts",
    "src/game/art/production-hero.ts",
    "src/game/art/skykeep.ts",
    "src/game/art/collectibles.ts",
    "src/game/art/wildflowers.ts",
    "src/game/art/pip-motion.ts",
    "src/game/art/assets/basin.glb",
    "src/game/art/assets/greensward.webp",
    "src/game/art/assets/stonework.webp",
    "docs/preproduction/specimens/moss-study/carvings.mjs",
    "docs/preproduction/specimens/pip-craft/pip-craft.glb",
  ]) {
    const target = join(opts.root, file);
    const original = readFileSync(target);
    writeFileSync(target, Buffer.concat([original, Buffer.from("\n")]));
    const report = inventoryReport(opts);
    assert.equal(report.ok, false, file);
    assert.ok(
      report.findings.some((f) => f.code === "drift" && f.location === file),
      file,
    );
    writeFileSync(target, original);
  }
  for (const file of [renderer, menu, "src/game/art/pip-motion.ts"]) {
    const target = join(opts.root, file);
    writeFileSync(target, readFileSync(target, "utf8").replace(/\r?\n/g, "\r\n"));
  }
  assert.deepEqual(inventoryReport(opts).findings, inventoryReport({ gate: true, checkArchives: false }).findings);
});

test("the previous reviewed lock still verifies, but a partial semver update does not", (t) => {
  const opts = fixture(t);
  const target = join(opts.root, path);
  const lock = JSON.parse(readFileSync(target, "utf8"));
  const semver = lock.packages["node_modules/semver"];
  assert.equal(semver.version, "6.3.2");
  semver.version = "6.3.1";
  writeFileSync(target, JSON.stringify(lock, null, 2) + "\n");
  const partial = inventoryReport(opts);
  assert.equal(partial.ok, false);
  assert.ok(partial.findings.some((f) => f.code === "drift" && f.location === path));

  semver.resolved = "https://registry.npmjs.org/semver/-/semver-6.3.1.tgz";
  semver.integrity =
    "sha512-BR7VvDCVHO+q2xBEWskxS6DJE1qRnb7DxzUrogb71CWoSficBxYsiAGd+Kl0mmq/MprG9yArRkyrQxTO6XjMzA==";
  writeFileSync(target, JSON.stringify(lock, null, 2) + "\n");
  const previous = inventoryReport(opts);
  assert.deepEqual(previous.findings, inventoryReport({ gate: true, checkArchives: false }).findings);
  const entry = previous.provenance.find((p) => p.path === path);
  assert.equal(entry.source, "reviewed_successor");
  assert.equal(
    entry.expectedSha256,
    "da419e2c2a4c28d0f0e0d34d933d3565349bef4bb15e29c7a8c1a4fc2eb3f803",
  );
  assert.equal(entry.signedSha256, pins.gameFiles[path]);
});

test("the inventory tolerates checkout line endings but rejects unreviewed locks and Lucide drift", (t) => {
  const opts = fixture(t);
  const { root } = opts;
  const inspect = (text) => {
    writeFileSync(join(root, path), text);
    return inventoryReport(opts);
  };
  const lf = readFileSync(join(repo, path), "utf8").replaceAll("\r\n", "\n");
  for (const text of [lf, lf.replaceAll("\n", "\r\n")]) {
    const result = inspect(text);
    assert.deepEqual(result.findings, inventoryReport({ gate: true, checkArchives: false }).findings);
  }

  const rejected = (text) => {
    const { ok, findings } = inspect(text);
    assert.equal(ok, false);
    assert.ok(findings.some((f) => f.code === "drift" && f.location === path));
    assert.ok(findings.some((f) => f.code === "implementation" && f.location === "library.lucide"));
    return findings.some((f) => f.code === "binding" && f.location === "library.lucide");
  };
  assert.equal(rejected(lf + "\n"), false);
  for (const change of [{ version: "0.510.1" }, { integrity: "sha512-changed" }]) {
    const lock = JSON.parse(lf);
    Object.assign(lock.packages["node_modules/lucide-react"], change);
    assert.equal(rejected(JSON.stringify(lock, null, 2) + "\n"), true);
  }
});
