// From the repository root, run this with node and Chromium available.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import {
  findQaPort,
  qaServerCommand,
  QA_ID_PATH,
  stopProcessTree,
} from "../../../../scripts/qa-port.mjs";
import { checkPipExports } from "../../../../scripts/art02-mesh.mjs";
import { parseSpecimenObj, PALETTE } from "../art-02/source/build-pip.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../../..");
const out = resolve(process.argv[2] || "artifacts/game-qa/field-" + Date.now());
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const hashes = {};
function source(file) {
  const bytes = readFileSync(join(here, file));
  hashes[file] = digest(bytes);
  return bytes;
}
const meshData = parseSpecimenObj(source("../art-02/source/pip-specimen.obj").toString());
const glb = source("../art-02/export/pip-specimen.glb");
const pip = await checkPipExports(meshData, glb);
const { colors } = JSON.parse(source("../../pip-v0.3/data/pip-palette.json"));
for (const { role } of meshData) {
  assert.ok(colors[role]);
  assert.equal(colors[role], PALETTE[role]);
}
const historical = JSON.parse(source("../art-02/evidence/specimen-report.json"));
assert.equal(digest(glb), historical.hashes.glb);
assert.equal(hashes["../art-02/source/pip-specimen.obj"], historical.hashes.obj);
for (const file of [
  "capture.mjs",
  "forms.mjs",
  "studio.mjs",
  "paint.mjs",
  "../../../../package-lock.json",
  ...["render", "sim", "levels", "view-clip", "course-rules"].map(
    (name) => "../../../../src/game/" + name + ".ts",
  ),
])
  source(file);
const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();

const pose = (name, x, y, z, extra = {}) => ({ name, x, y, z, w: 1920, h: 1080, ...extra });
const entry = (suffix, w, h) => pose("ART-MR-V01-" + suffix, 0, 0.58, 18, { w, h });
const plans = [
  [
    "meadow",
    [
      { ...entry("entry", 1920, 1080), overlay: true },
      pose("ART-MR-V02-crown", 0, 0.58, 5.4, { yaw: 0.05, overlay: true }),
      pose("ART-MR-V02-air", 0, 1.9, 4, { air: true }),
      pose("ART-PIP-V04-wall", -6.32, 0.58, -2, { yaw: -Math.PI / 2 }),
      pose("ART-MR-V03-deck", -8, 2.08, 14, { yaw: 0.58, pitch: 0.67, overlay: true }),
      pose("ART-MR-V08-launch", 15.3, 2.83, 11, { overlay: true }),
      pose("ART-MR-V08-landing", 15.3, 2.83, 7.4),
      pose("ART-MR-V08-brake", 15.3, 2.83, 4.8),
    ],
  ],
  ["keep", [pose("ART-SK-V04-G1", -8, 0.58, -6)]],
  ["meadow", [entry("portrait", 390, 844), entry("landscape", 844, 390)], true],
];

mkdirSync(dirname(out), { recursive: true });
mkdirSync(out);
const report = {
  head,
  hashes,
  pip,
  outputs: {},
  runs: [],
  scope:
    "Unfrozen visual study. Only the proxies change shaders. No hardware timings or acceptance.",
};
const id = randomUUID();
const port = await findQaPort();
const origin = "http://127.0.0.1:" + port;
const launch = qaServerCommand("dev", port);
const server = spawn(launch.command, launch.args, {
  cwd: root,
  detached: process.platform !== "win32",
  stdio: ["ignore", "ignore", "inherit"],
  env: {
    ...process.env,
    PATH:
      join(root, "node_modules/.bin") +
      (process.platform === "win32" ? ";" : ":") +
      process.env.PATH,
    STARSTEP_QA_ID: id,
    DATABASE_URL: "",
    VITE_AUTH_ENABLED: "false",
  },
});
let browser;
try {
  for (let i = 0; ; i++) {
    if (i >= 90 || server.exitCode !== null) throw new Error("QA server unavailable");
    const res = await fetch(origin + QA_ID_PATH, { signal: AbortSignal.timeout(2000) }).catch(
      () => null,
    );
    if (res?.ok && (await res.text()) === id) break;
    await new Promise((done) => setTimeout(done, 500));
  }
  browser = await chromium.launch({
    executablePath: process.env.STARSTEP_CHROMIUM || undefined,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  report.browser = browser.version();
  for (const [course, poses, mobile = false] of plans) {
    const page = await browser.newPage({
      viewport: { width: poses[0].w, height: poses[0].h },
      deviceScaleFactor: mobile ? 2 : 1,
      isMobile: mobile,
      hasTouch: mobile,
    });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.route(origin + "/study", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: '<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0">',
      }),
    );
    await page.goto(origin + "/study");
    await page.exposeFunction("savePlate", (name, url) => {
      assert.match(name, /^[\w-]+$/);
      assert.ok(url.startsWith("data:image/png;base64,"));
      const bytes = Buffer.from(url.split(",")[1], "base64");
      const filename = name + ".png";
      assert.ok(bytes.length > 4096, filename);
      if (report.outputs[filename]) assert.equal(digest(bytes), report.outputs[filename]);
      writeFileSync(join(out, filename), bytes);
      report.outputs[filename] = digest(bytes);
    });
    const run = await page.evaluate(
      async (input) => {
        const study = await import("/docs/preproduction/specimens/field-study/studio.mjs");
        return study.renderStudy(input);
      },
      { meshData, colors, poses, course, savePaint: !mobile },
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(run.afterDispose, { geometries: 0, textures: 0 });
    if (run.orthographic) {
      const turns = run.orthographic.views.map(({ name }) => report.outputs[name + ".png"]);
      assert.equal(turns.length, 24);
      assert.equal(new Set(turns).size, 24);
    }
    assert.equal(run.bounds.length, course === "meadow" ? 20 : 1);
    for (const frame of run.frames) {
      const { name } = frame.pose;
      assert.equal(frame.A.calls, frame.B.calls);
      assert.equal(frame.A.triangles, frame.B.triangles);
      assert.notEqual(report.outputs[name + "-A.png"], report.outputs[name + "-B.png"]);
      if (name.startsWith("ART-MR-V01") || name.startsWith("ART-MR-V08")) {
        const original = [...historical.desktop.shots, ...historical.mobile.shots].find(
          (s) =>
            s.id ===
            "GEOM-MR-" +
              (name.includes("V08") ? "V06" : "V01") +
              "-" +
              name.split("-").at(-1).replace("entry", "arrival") +
              "-A",
        );
        assert.deepEqual(frame.eye, original.eye);
        assert.deepEqual(frame.look, original.look);
        assert.deepEqual(frame.buffer, [
          original.drawingBuffer.width,
          original.drawingBuffer.height,
        ]);
        assert.equal(frame.fov, 52);
        assert.ok(Math.abs(frame.eyeDist - 5.7) < 1e-6);
      }
      console.log(name, frame.A.calls, frame.A.triangles, frame.me1X);
    }
    report.runs.push(run);
    await page.close();
  }
  writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(out);
} finally {
  await browser?.close();
  await stopProcessTree(server);
}
