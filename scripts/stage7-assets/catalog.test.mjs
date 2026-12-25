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
import { artReviewPending, livePath, loadInventoryInputs, pins, repo, verifyGame } from "./catalog.mjs";
import { inventoryReport } from "./inventory.mjs";

const path = "package-lock.json";
const menu = "src/components/game/game-menu.tsx";
const renderer = "src/game/render.ts";
// Preview-only inputs. The signed comparison below must continue to report
// every changed baseline file, including those used by the camera trial.
const previewRuntime = [
  "src/components/game/menu-action.tsx",
  "src/components/game-overlay.tsx",
  "src/components/game/camera-views.css",
  "src/components/game/camera-views.tsx",
  "src/components/game/recovery-tap.ts",
  "src/components/game/touch-icon.tsx",
  "src/components/game/touch-layer.tsx",
  "src/components/game/touch-layer.css",
  "src/styles.css",
  "src/components/game/hud.tsx",
  "src/components/game/graphics.tsx",
  "src/components/game/graphics.css",
  "src/components/game/skykeep-hud.css",
  "src/components/game/dialog-menu.ts",
  "src/components/game/panels.tsx",
  "src/components/game/rewards.tsx",
  "src/game/audio.ts",
  "src/game/cues.ts",
  "src/game/foley.ts",
  "src/game/music.ts",
  "src/game/sound-mix.ts",
  "src/game/soundscape.ts",
  "src/game/music/skykeep.mp3",
  "src/game/music/meadow.mp3",
  "src/game/music/foley.mp3",
  "src/game/bridge.ts",
  "src/game/camera-control.ts",
  "src/game/camera-cover.ts",
  "src/game/camera-visibility.ts",
  "src/game/climb.ts",
  "src/game/contact.ts",
  "src/game/diagnostics.ts",
  "src/game/game.ts",
  "src/game/graphics.ts",
  "src/game/graphics-store.ts",
  "src/game/hud-model.ts",
  "src/game/input.ts",
  "src/game/journal.ts",
  "src/game/lessons.ts",
  "src/game/levels.ts",
  "src/game/objectives.ts",
  "src/game/photo-camera.ts",
  "src/game/presentation.ts",
  "src/game/replay-recording.ts",
  "src/game/restoration.ts",
  "src/game/scenery.ts",
  "src/game/sim.ts",
  "src/game/store.ts",
  "src/game/touch-moves.ts",
  "src/game/view-clip.ts",
  "src/game/view-director.ts",
  "src/game/viewing.ts",
  "src/game/catalog.ts",
  "src/game/course-rules.ts",
  "src/game/course-validation.ts",
  "src/game/graybox-freeze.ts",
  "src/game/m2-test-fixture.ts",
];
const integratedRuntime = [
  "src/components/game/typography.css",
  "src/components/game/type/baloo-2-latin-wght-normal.woff2",
  "src/components/game/type/outfit-latin-wght-normal.woff2",
  "src/routes/__root.tsx",
  "src/game/m3-persistence.ts",
  "src/game/campaign-tour.ts",
  "src/game/course-framing.ts",
  "src/game/landing-cue.ts",
  "src/game/content/m2-context.ts",
  "src/game/save-events.ts",
  "src/game/m3-route-runner.ts",
  "src/game/m3-routes.ts",
  "src/components/game/campaign-journal.css",
  "src/components/game/campaign-journal.tsx",
  "src/components/game/compare-panel.tsx",
  "src/components/game/comparison.css",
  "src/components/game/insignia.tsx",
  "src/components/game/production.css",
  "src/components/game/victory.css",
  "src/components/game/victory.tsx",
  "src/game/comparison.ts",
  "src/game/production.ts",
  "src/game/content/campaign.ts",
  "src/game/content/credits.ts",
  "src/game/content/crown.ts",
  "src/game/content/ember.ts",
  "src/game/content/keep-m3.ts",
  "src/game/content/review-context.ts",
  "src/game/content/ring.ts",
  "src/game/progression.ts",
  "src/game/review-boot.ts",
  "src/game/save-v2.ts",
  "src/game/victory.ts",
];
const reviewed = "c0213f023db4a928549c7b7ec1634a315dba8fd7f240119b9061e6281980fc1c";
const skip = artReviewPending();

test("the reviewed lock and playable art support the inventory but cannot attest the signed game", { skip }, () => {
  const result = inventoryReport({ gate: true });
  assert.ok(result.ok, JSON.stringify(result.findings));
  const lock = result.provenance.find((p) => p.path === path);
  assert.equal(lock.source, "reviewed_successor");
  assert.equal(lock.expectedSha256, reviewed);
  assert.equal(lock.signedSha256, pins.gameFiles[path]);
  assert.equal(lock.lucide.version, "0.510.0");
  const originalTitle = result.provenance.find(p => p.path === "docs/preproduction/stage7/source/title-shell-before-production.tsx.txt");
  assert.ok(originalTitle.verified);
  assert.equal(originalTitle.expectedSha256, pins.required["src/routes/__root.tsx"]);
  const art = result.provenance.filter((p) => p.source === "integrated_candidate");
  const modules = readdirSync(join(repo, "src/game/art"))
    .filter((name) => name.endsWith(".ts") && !/\.(test|d)\.ts$/.test(name))
    .map((name) => "src/game/art/" + name);
  const paintings = readdirSync(join(repo, "src/game/art/assets")).map(
    (name) => "src/game/art/assets/" + name,
  );
  assert.deepEqual(
    art.map((p) => p.path).sort(),
    [
      menu,
      renderer,
      ...previewRuntime,
      ...integratedRuntime,
      ...modules,
      ...paintings,
      "docs/preproduction/specimens/moss-study/carvings.mjs",
    ].sort(),
  );
  for (const p of art) {
    assert.ok(p.verified);
    assert.equal(p.signedSha256, pins.gameFiles[p.path] ?? null);
    assert.notEqual(p.expectedSha256, p.signedSha256);
  }
  assert.equal(result.summary.readyForProduction, false);
  const mismatches = verifyGame(repo).filter((p) => !p.verified);
  assert.deepEqual(
    mismatches.map((p) => p.path).sort(),
    [
      path,
      menu,
      renderer,
      ...previewRuntime.filter((file) => Object.hasOwn(pins.gameFiles, file)),
    ].sort(),
  );
  for (const p of mismatches) assert.equal(p.expectedSha256, pins.gameFiles[p.path]);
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
  return opts;
}

test("the playable inventory rejects drift in the renderer, menu, runtime modules or artwork", { skip }, (t) => {
  const opts = fixture(t);
  for (const file of [
    renderer,
    menu,
    ...previewRuntime,
    ...integratedRuntime,
    "docs/preproduction/stage7/source/title-shell-before-production.tsx.txt",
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
  assert.ok(inventoryReport(opts).ok);
});

test("the previous reviewed lock still verifies, but a partial semver update does not", { skip }, (t) => {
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
  assert.ok(previous.ok, JSON.stringify(previous.findings));
  const entry = previous.provenance.find((p) => p.path === path);
  assert.equal(entry.source, "reviewed_successor");
  assert.equal(
    entry.expectedSha256,
    "da419e2c2a4c28d0f0e0d34d933d3565349bef4bb15e29c7a8c1a4fc2eb3f803",
  );
  assert.equal(entry.signedSha256, pins.gameFiles[path]);
});

test("the inventory tolerates checkout line endings but rejects unreviewed locks and Lucide drift", { skip }, (t) => {
  const opts = fixture(t);
  const { root } = opts;
  const inspect = (text) => {
    writeFileSync(join(root, path), text);
    return inventoryReport(opts);
  };
  const lf = readFileSync(join(repo, path), "utf8").replaceAll("\r\n", "\n");
  for (const text of [lf, lf.replaceAll("\n", "\r\n")]) {
    const result = inspect(text);
    assert.ok(result.ok, JSON.stringify(result.findings));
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
