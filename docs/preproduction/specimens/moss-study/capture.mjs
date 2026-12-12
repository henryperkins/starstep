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
const output = resolve(process.argv[2] || "artifacts/game-qa/moss-" + Date.now());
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
  "field.mjs",
  "landscape.mjs",
  "atlas.mjs",
  "carvings.mjs",
  "../meadow-pass/materials.mjs",
  "../meadow-pass/trails.mjs",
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
  cacheDir: "node_modules/.vite-moss",
  plugins: [
    tailwindcss(),
    {
      name: "study-document",
      configureServer(s) {
        s.middlewares.use("/moss-study", (_, res) => {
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
      "three/addons/exporters/GLTFExporter.js",
      "three/addons/utils/BufferGeometryUtils.js",
      "zustand",
    ],
  },
  server: { host: "127.0.0.1", port: 0, hmr: false },
});
let browser;
function save(name, bytes) {
  assert.match(name, /^[\w-]+\.(png|glb|jpg)$/);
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
      "Moss critter and foliage with the accepted ART-01 reference. Software rendering, no hardware performance claim. Stage 6 and D8 open.",
  };
  const quick = process.argv.includes("--quick"),
    url = server.resolvedUrls.local[0] + "moss-study";
  async function open(width, height, mobile = false) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: mobile ? 2 : 1,
      isMobile: mobile,
      hasTouch: mobile,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") {
        console.log(m.text());
        errors.push(m.text());
      }
    });
    await page.goto(url);
    await page.exposeFunction("record", (name, data) =>
      save(name, Buffer.from(data.split(",")[1], "base64")),
    );
    return {
      page,
      async close() {
        assert.deepEqual(errors, []);
        await page.close();
      },
    };
  }
  const study = await open(1200, 800);
  report.studio = await study.page.evaluate(async (quick) => {
    const { studio } = await import("/docs/preproduction/specimens/moss-study/studio.mjs");
    return studio(quick);
  }, quick);
  console.log("Studio", report.studio.MossCritter, report.studio.Orchard);
  await study.close();
  // Field captures
  if (!process.argv.includes("--studio")) {
    const modelsData = readFileSync(join(output, "Orchard.glb")).toString("base64");
    const runs = [
      ["desktop", 1920, 1080],
      ["portrait", 390, 844],
      ["landscape", 844, 390],
      ["motion", 848, 476],
    ];
    for (const [orientation, width, height] of runs.slice(0, quick ? 1 : 4)) {
      const { page, close } = await open(
        width,
        height,
        ["portrait", "landscape"].includes(orientation),
      );
      const run = await page.evaluate(
        async (input) => {
          const { field } = await import("/docs/preproduction/specimens/moss-study/field.mjs");
          return field(input);
        },
        { modelsData, heroData: hero.toString("base64"), orientation, quick },
      );
      for (const name of run.overlays) {
        const frame = readFileSync(join(output, name + ".png"));
        await page.evaluate(
          async ([file, src]) => window.mountShot(file, src),
          [name, "data:image/png;base64," + frame.toString("base64")],
        );
        save(name + "-HUD.png", await page.screenshot({ animations: "disabled", scale: "css" }));
      }
      console.log(orientation, run.frames.length, run.samples);
      await close();
      report.runs.push(run);
    }
  }
  writeFileSync(join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
} finally {
  await browser?.close();
  await server.close();
}
