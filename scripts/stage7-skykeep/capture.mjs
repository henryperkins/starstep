// Usage and signed checkout requirements are in docs/preproduction/stage7/skykeep.
import { chromium } from "playwright";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, join, dirname } from "node:path";
import { mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { createServer } from "node:net";
import assert from "node:assert/strict";
import { captureWorld } from "./scene.mjs";
import { captureUi } from "./ui.mjs";
import { mountInlay } from "./inlay.mjs";
import { profiles, states, checkScene, verifyHud, freezeSha, pipSha, signed } from "./checks.mjs";
const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, "../..");
const sha = (b) => createHash("sha256").update(b).digest("hex");
const game = resolve(process.env.STARSTEP_GAME ?? "");
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
function guard() {
  assert.equal(
    git(game, "rev-parse", "HEAD"),
    signed,
    "Capture requires the exact signed checkout",
  );
  assert.equal(git(game, "status", "--porcelain"), "", "Signed checkout is dirty");
  assert.equal(
    sha(readFileSync(join(game, "docs/verification/m2-graybox-freeze.json"))),
    freezeSha,
  );
}
guard();
assert.ok(process.argv[2], "Supply a new evidence folder");
const out = resolve(process.argv[2]);
assert.ok(!existsSync(out), "Evidence folder already exists");
const reference = "docs/preproduction/specimens/pip-craft/pip-craft.glb";
const model = readFileSync(join(root, reference));
assert.equal(sha(model), pipSha);
const { mountCameraFixture } = await import(
  pathToFileURL(join(game, "scripts/alpha-camera-check.mjs"))
);
const record = {
  shot: "ART/SK-V05",
  revision: signed,
  freezeSha,
  studyBase: git(root, "rev-parse", "HEAD"),
  reference,
  pipSha,
  method:
    "Signed keyboard replays, then deterministic rest projection. Independent signed HUD workflow with QA pickup positions, real menus and rejected Storage writes. Isolated design study only.",
  inputHashes: {},
  harness: {},
  files: {},
  profiles: {},
};
for (const f of [
  "package-lock.json",
  "src/game/render.ts",
  "src/game/sim.ts",
  "src/game/m2-routes.ts",
  "src/game/catalog.ts",
  "src/game/course-rules.ts",
  "src/game/journal.ts",
  "src/game/game.ts",
  "src/game/save.ts",
  "src/components/game/hud.tsx",
  "src/components/game/panels.tsx",
  "src/components/game/rewards.tsx",
  "src/styles.css",
  "scripts/alpha-camera-check.mjs",
])
  record.inputHashes[f] = sha(readFileSync(join(game, f)));
for (const f of ["capture.mjs", "scene.mjs", "checks.mjs", "ui.mjs", "inlay.mjs", "pixels.mjs"])
  record.harness[f] = sha(readFileSync(join(here, f)));
const manifest = readFileSync(join(game, "src/game/catalog.ts"), "utf8").match(
  /M2_CREST_MANIFEST = (\[[^\]]+\])/,
)[1];
record.ids = Array.from(manifest.matchAll(/"([^"]+)"/g), (m) => m[1]);
assert.equal(record.ids.length, 11);
const { comparePixels } = await import("./pixels.mjs");
const write = (name, raw) =>
  writeFileSync(join(out, name), Buffer.from(raw.slice(raw.indexOf(",") + 1), "base64"));
async function serve() {
  const free = createServer();
  await new Promise((res, rej) => free.once("error", rej).listen(0, "127.0.0.1", res));
  const { port } = free.address();
  await new Promise((res) => free.close(res));
  const origin = "http://127.0.0.1:" + port;
  const child = spawn(
    process.execPath,
    [
      "scripts/with-app-env.mjs",
      process.execPath,
      "node_modules/vite/bin/vite.js",
      "dev",
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "--strictPort",
    ],
    {
      cwd: game,
      stdio: "inherit",
      detached: true,
      env: {
        ...process.env,
        DATABASE_URL: "",
        VITE_AUTH_ENABLED: "false",
        VITE_GROK_EXTENSIONS: "0",
      },
    },
  );
  const close = () => {
    if (child.exitCode === null)
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {
        /* already closed */
      }
  };
  try {
    for (let i = 0; i < 180; i++) {
      if (child.exitCode !== null) throw Error("Vite stopped");
      const response = await fetch(origin).catch(() => null);
      if (response?.ok && (await response.text()).includes("<title>STARSTEP</title>"))
        return { origin, close };
      await delay(350);
    }
    throw Error("Signed server did not start");
  } catch (e) {
    close();
    throw e;
  }
}
mkdirSync(out, { recursive: true });
const server = await serve();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.STARSTEP_CHROMIUM || "/usr/bin/chromium",
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  record.browser = browser.version();
  for (const [profile, [width, height]] of Object.entries(profiles)) {
    const touch = profile !== "desktop";
    const opts = {
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: 1,
    };
    const dir = join(out, profile);
    mkdirSync(dir);
    const errors = [];
    const page = await browser.newPage(opts);
    const uiPage = await browser.newPage(opts);
    for (const p of [page, uiPage]) {
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(0, 220));
      });
    }
    const worlds = {};
    await mountCameraFixture(page, server.origin);
    const maps = await page.evaluate(mountInlay, model.toString("base64"));
    if (!touch) for (const [k, data] of Object.entries(maps)) write("inlay-" + k + ".png", data);
    for (const key of Object.keys(states)) {
      const { png, data } = await page.evaluate(captureWorld, { key, width, height });
      worlds[key] = data;
      checkScene(data, worlds.empty, record.ids);
      assert.equal(data.mobile, touch);
      assert.deepEqual(data.profile.buffer, [width, height]);
      const {
        png: study,
        restored,
        ...look
      } = await page.evaluate((d) => window.renderInlay(d), data);
      assert.ok(restored === png, "Study altered original pixels");
      data.inlay = { ...look, reversionMatched: true };
      data.images = {};
      data.deltas = {};
      for (const [mode, url] of Object.entries({ signed: png, study })) {
        const { gray, ...diff } = await page.evaluate(comparePixels, { mode, url, data });
        const file = "ART-SK-V05-" + key + "-" + mode;
        write(profile + "/" + file + ".png", url);
        write(profile + "/" + file + "-gray.png", gray);
        data.images[mode] = file + ".png";
        data.deltas[mode] = diff;
        console.log(profile, key, mode, diff.changed, "changed pixels,", diff.outside, "outside");
        assert.equal(diff.outside, 0, "Non-restoration pixels changed");
        assert.deepEqual(diff.targets, diff.observed);
      }
    }
    await page.evaluate(() => {
      window.disposeInlay();
      window.__camQa.dispose();
    });
    await page.close();
    const ui = await captureUi(uiPage, server.origin, dir);
    for (const [k, h] of Object.entries(ui.outcomes)) {
      h.visibility = verifyHud(worlds[k === "reload" ? "saved" : k], h);
      console.log(profile, k, "covered centers", h.visibility.covered.length);
      assert.deepEqual(h.fonts, ["Baloo 2", "Outfit"]);
    }
    await uiPage.close();
    assert.deepEqual(errors, []);
    record.profiles[profile] = { worlds, ui, errors };
    writeFileSync(
      join(dir, "observations.json"),
      JSON.stringify({ worlds, ui, errors }, null, 2) + "\n",
    );
  }
  guard();
  for (const f of readdirSync(out, { recursive: true }).sort())
    if (f.endsWith(".png") || f.endsWith(".json"))
      record.files[f] = sha(readFileSync(join(out, f)));
  writeFileSync(join(out, "manifest.json"), JSON.stringify(record, null, 2) + "\n");
  console.log("Verified " + Object.keys(record.files).length + " files");
} finally {
  await browser?.close();
  server.close();
}
