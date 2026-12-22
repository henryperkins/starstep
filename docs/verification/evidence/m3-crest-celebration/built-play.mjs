// Serve a built bundle of the changed worktree and check that its title
// finishes loading and that play runs with a clean console. With "build",
// first builds the ordinary M2 bundle with the same guarded local environment
// that scripts/study-build.mjs uses, and runs scripts/browser-smoke.mjs on it.
//
//   node built-play.mjs <checkout> <outDir> <ember|integrated|m2> [build]
import { closeSync, mkdirSync, openSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const [checkout, out, kind, build] = process.argv.slice(2);
if (!checkout || !out || !["ember", "integrated", "m2"].includes(kind) || (build && kind !== "m2")) {
  throw new Error("usage: node built-play.mjs <checkout> <outDir> <ember|integrated|m2> [build]");
}
mkdirSync(out, { recursive: true });
const { localEnv, serve } = await import(pathToFileURL(join(checkout, "scripts/study-build.mjs")).href);
const { chromium } = createRequire(join(checkout, "package.json"))("playwright");
// browser-smoke.mjs only writes under /workspace on Linux.
const shots = "/workspace/screenshots/crest-celebration";
mkdirSync(shots, { recursive: true });
const candidate = { sha: "a70436f55a7914e579802cc7f906771c7939d7f5", checkout };
const report = { kind, tree: "a70436f + crest celebration working tree", views: [] };

if (build) {
  const fd = openSync(join(out, "m2-build.log"), "wx");
  const started = Date.now();
  const child = spawnSync("npm", ["run", "build"], { cwd: checkout, env: localEnv(candidate), stdio: ["ignore", fd, fd],
    timeout: 600000 });
  closeSync(fd);
  if (child.status !== 0) throw new Error("ordinary build failed; see m2-build.log");
  report.build = { command: "npm run build", env: "localEnv()", seconds: (Date.now() - started) / 1000 };
}

const server = await serve(candidate, kind, out);
try {
  if (kind === "m2") {
    const smoke = spawnSync(process.execPath, [join(checkout, "scripts/browser-smoke.mjs"), server.origin + "/",
      join(shots, "m2-built.png")], { cwd: checkout, env: { ...localEnv(candidate), BROWSER_SMOKE_TIMEOUT_MS: "90000" },
      encoding: "utf8", timeout: 240000 });
    writeFileSync(join(out, "m2-smoke.log"), [smoke.stdout, smoke.stderr].join("\n"));
    report.smoke = { exit: smoke.status, verdict: join(shots, "m2-built.json") };
  }
  const browser = await chromium.launch();
  try {
    for (const view of [{ name: "desktop", width: 1280, height: 800 }, { name: "portrait", width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport: { width: view.width, height: view.height } });
      const consoleErrors = [], pageErrors = [];
      page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
      page.on("pageerror", (e) => pageErrors.push(String(e?.message ?? e)));
      const started = Date.now();
      const response = await page.goto(server.origin + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
      const start = page.locator('[data-pause-action="start"]:enabled');
      await start.waitFor({ timeout: 90000 });
      const loadedSeconds = (Date.now() - started) / 1000;
      const { pipModel, skykeep } = await page.locator("canvas").first().evaluate((c) => ({ ...c.dataset }));
      await page.waitForTimeout(1000);
      await page.screenshot({ path: join(shots, `${kind}-${view.name}-title.png`) });
      await start.click();
      await page.waitForTimeout(4000);
      await page.screenshot({ path: join(shots, `${kind}-${view.name}-play.png`) });
      const pipPose = await page.locator("canvas").first().evaluate((c) => c.dataset.pipPose ?? null);
      report.views.push({ ...view, status: response?.status() ?? 0, loadedSeconds, pipModel: pipModel ?? null,
        skykeep: skykeep ?? null, pipPoseInPlay: pipPose, consoleErrors, pageErrors });
      await page.close();
    }
  } finally { await browser.close(); }
} finally { await server.stop(); }
writeFileSync(join(out, kind + "-play.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
