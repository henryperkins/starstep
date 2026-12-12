import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer } from "vite";
import tailwindcss from "@tailwindcss/vite";

const dir = fileURLToPath(new URL(".", import.meta.url));
const output = resolve(process.argv[2] || "artifacts/game-qa/meadow-" + Date.now());
const hashes = {},
  outputs = {};
const hash = (b) => createHash("sha256").update(b).digest("hex");
function source(name) {
  const data = readFileSync(resolve(dir, name));
  hashes[name] = hash(data);
  return data;
}
const hero = source("../pip-craft/pip-craft.glb");
assert.equal(hash(hero), "86d08a71090f9425b5207c2b23a6b5cb1c59f65d79d6a19a2d6eccb99888fc81");
for (const file of [
  "materials.mjs",
  "trails.mjs",
  "capture.mjs",
  "studio.mjs",
  "../field-study/forms.mjs",
  "../field-study/paint.mjs",
  "../../../../package-lock.json",
  "../../../../src/components/game-overlay.tsx",
  "../../../../src/styles.css",
  ...["render", "view-clip", "sim", "course-rules", "levels", "diagnostics", "m2-routes"].map(
    (s) => "../../../../src/game/" + s + ".ts",
  ),
])
  source(file);
const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim();
mkdirSync(dirname(output), { recursive: true });
mkdirSync(output);
const server = await createServer({
  configFile: false,
  resolve: { alias: { "@": resolve("src") } },
  cacheDir: "node_modules/.vite-meadow",
  plugins: [
    tailwindcss(),
    {
      name: "study-document",
      configureServer(s) {
        s.middlewares.use("/meadow-study", (_, res) => {
          res.setHeader("Content-Type", "text/html");
          res.end(
            '<!doctype html><html lang="en"><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"></body></html>',
          );
        });
      },
    },
  ],
  logLevel: "error",
  optimizeDeps: {
    include: [
      "react",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "react-dom",
      "react-dom/client",
      "lucide-react",
      "three",
      "three/addons/loaders/GLTFLoader.js",
      "three/addons/utils/BufferGeometryUtils.js",
      "zustand",
    ],
  },
  server: { host: "127.0.0.1", port: 0, hmr: false },
});
let browser;
function save(name, bytes) {
  assert.match(name, /^[\w-]+\.png$/);
  if (name === "tile-meadow.png" && outputs[name]) {
    assert.equal(hash(bytes), outputs[name], "grass changed between courses");
    return;
  }
  assert(!outputs[name], name);
  outputs[name] = hash(bytes);
  writeFileSync(join(output, name), bytes);
}
try {
  await server.listen();
  browser = await chromium.launch({
    executablePath: process.env.STARSTEP_CHROMIUM || undefined,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const report = {
    head,
    hashes,
    outputs,
    browser: browser.version(),
    runs: [],
    scope:
      "ART-01 reference. Software rendering, no hardware performance claim. Stage 6 and D8 open.",
  };
  for (const [course, orientation, width, height] of [
    ["meadow", "portrait", 390, 844],
    ["meadow", "desktop", 1920, 1080],
    ["keep", "desktop", 1920, 1080],
    ["meadow", "landscape", 844, 390],
  ]) {
    const mobile = orientation !== "desktop";
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") {
        console.error(m.text(), m.location().url);
        errors.push(m.text());
      }
    });
    const url = server.resolvedUrls.local[0] + "meadow-study";

    await page.goto(url);
    await page.exposeFunction("record", (name, uri) =>
      save(name, Buffer.from(uri.split(",")[1], "base64")),
    );
    const run = await page.evaluate(
      async (input) => {
        const { capture } = await import("/docs/preproduction/specimens/meadow-pass/studio.mjs");
        return capture(input);
      },
      { model: hero.toString("base64"), course, orientation, saveMaps: !mobile },
    );
    for (const name of run.overlays) {
      const frame = readFileSync(join(output, name + ".png"));
      await page.evaluate(
        async ([file, src]) => window.mountShot(file, src),
        [name, "data:image/png;base64," + frame.toString("base64")],
      );
      save(name + "-HUD.png", await page.screenshot({ animations: "disabled", scale: "css" }));
    }
    assert.deepEqual(errors, []);
    assert.equal(run.bounds.length, course === "keep" ? 1 : 20);
    console.log(course, orientation, run.frames.length, run.patrol);
    report.runs.push(run);
    await page.close();
  }
  writeFileSync(join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
} finally {
  await browser?.close();
  await server.close();
}
